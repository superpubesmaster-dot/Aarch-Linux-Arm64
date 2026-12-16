import 'dotenv/config';
import express from 'express';
import os from 'node:os';
import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  isPrivateOrReservedIp,
  parseHtmlToSafeDocument,
  sanitizeLinkHref,
  decodeHtmlEntities,
  validateHostnameOrIpTarget,
  validatePublicUrl,
} from './src/utils/networkSecurity.ts';
import {
  DEFAULT_NETWORK_POLICY,
  DnsResolverMode,
  FirewallMode,
  NetworkAuditEntry,
  NetworkPolicyState,
  NetworkTelemetryStats,
  TrafficSample,
  buildThroughputSeries,
  calculateDelayForChunkMs,
  evaluateOutboundPolicy,
  normalizeBlockedDomain,
} from './src/utils/networkControl.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAX_FETCH_BYTES = 768 * 1024;
const FETCH_TIMEOUT_MS = 15000;

interface ResolvedAddress {
  address: string;
  family: number;
}

class NetworkSecurityError extends Error {
  statusCode: number;
  matchedRule?: string;
  constructor(message: string, statusCode = 400, matchedRule?: string) {
    super(message);
    this.statusCode = statusCode;
    this.matchedRule = matchedRule;
  }
}

const networkPolicy: NetworkPolicyState = {
  ...DEFAULT_NETWORK_POLICY,
  blockedDomains: [...DEFAULT_NETWORK_POLICY.blockedDomains],
};

let bytesInTotal = 0;
let bytesOutTotal = 0;
let totalRequestsCount = 0;
let blockedRequestsCount = 0;
let throttledRequestsCount = 0;
let peakRxKbps = 0;

const trafficSamples: TrafficSample[] = [];
const auditLog: NetworkAuditEntry[] = [];

function recordTrafficSample(rxBytes: number, txBytes: number, latencyMs: number, blocked = 0) {
  trafficSamples.push({
    timestamp: Date.now(),
    rxBytes,
    txBytes,
    latencyMs,
    blocked,
  });
  if (trafficSamples.length > 240) {
    trafficSamples.splice(0, trafficSamples.length - 240);
  }

  // Update peak RX over 2-second bucket
  const recentSeries = buildThroughputSeries(trafficSamples, Date.now(), 4, 2);
  for (const pt of recentSeries) {
    if (pt.rxKbps > peakRxKbps) {
      peakRxKbps = pt.rxKbps;
    }
  }
}

function recordAudit(entry: Omit<NetworkAuditEntry, 'id' | 'timestamp'>) {
  auditLog.unshift({
    id: `net-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    ...entry,
  });
  if (auditLog.length > 100) {
    auditLog.length = 100;
  }
}

function buildTelemetryStats(): NetworkTelemetryStats {
  const now = Date.now();
  const series = buildThroughputSeries(trafficSamples, now, 1, 2);
  const latest = series[0] || { rxKbps: 0, txKbps: 0, latencyMs: 0 };

  const recentSamples = trafficSamples.filter(s => s.timestamp >= now - 60000 && s.latencyMs > 0);
  const avgLatencyMs =
    recentSamples.length > 0
      ? Math.round(recentSamples.reduce((acc, s) => acc + s.latencyMs, 0) / recentSamples.length)
      : 0;

  return {
    bytesIn: bytesInTotal,
    bytesOut: bytesOutTotal,
    totalRequests: totalRequestsCount,
    blockedRequests: blockedRequestsCount,
    throttledRequests: throttledRequestsCount,
    currentRxKbps: latest.rxKbps,
    currentTxKbps: latest.txKbps,
    peakRxKbps,
    avgLatencyMs,
  };
}

function getHostInterfacesList() {
  const rawInterfaces = os.networkInterfaces();
  const interfaces: Array<{
    name: string;
    family: string;
    address: string;
    cidr: string | null;
    internal: boolean;
  }> = [];

  for (const [name, entries] of Object.entries(rawInterfaces)) {
    if (!entries) continue;
    for (const entry of entries) {
      interfaces.push({
        name,
        family: entry.family,
        address: entry.address,
        cidr: entry.cidr,
        internal: entry.internal,
      });
    }
  }
  return interfaces;
}

async function resolveAndVerifyPublicHost(hostname: string): Promise<ResolvedAddress[]> {
  const cleanHost = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (net.isIP(cleanHost)) {
    if (isPrivateOrReservedIp(cleanHost)) {
      throw new NetworkSecurityError('Access to private or local IP addresses is restricted.', 403, 'private-ip');
    }
    return [{ address: cleanHost, family: net.isIPv6(cleanHost) ? 6 : 4 }];
  }

  let records: ResolvedAddress[];
  try {
    records = await dns.lookup(cleanHost, { all: true, verbatim: true });
  } catch {
    throw new NetworkSecurityError(`Could not resolve host "${cleanHost}".`, 502, 'dns-fail');
  }

  if (!records || records.length === 0) {
    throw new NetworkSecurityError(`No DNS records found for "${cleanHost}".`, 502, 'dns-empty');
  }

  for (const rec of records) {
    if (isPrivateOrReservedIp(rec.address)) {
      throw new NetworkSecurityError(
        `Host "${cleanHost}" resolves to a private or restricted network address.`,
        403,
        'private-dns'
      );
    }
  }

  return records;
}

async function sleepMs(ms: number) {
  if (ms <= 0) return;
  await new Promise(resolve => setTimeout(resolve, ms));
}

async function readResponseWithLimit(
  res: Response,
  maxBytes: number,
  bandwidthCapKbps: number
): Promise<{ text: string; byteLength: number; truncated: boolean; wasThrottled: boolean }> {
  if (!res.body) {
    return { text: '', byteLength: 0, truncated: false, wasThrottled: false };
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  let truncated = false;
  let wasThrottled = false;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;

      let slice = value;
      if (total + value.byteLength > maxBytes) {
        const remaining = maxBytes - total;
        if (remaining > 0) {
          slice = value.subarray(0, remaining);
          chunks.push(slice);
          total += remaining;
        }
        truncated = true;
        await reader.cancel().catch(() => {});
        break;
      }

      chunks.push(slice);
      total += slice.byteLength;

      if (bandwidthCapKbps > 0) {
        const delayMs = calculateDelayForChunkMs(slice.byteLength, bandwidthCapKbps);
        if (delayMs > 0) {
          wasThrottled = true;
          await sleepMs(delayMs);
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const decoder = new TextDecoder('utf-8', { fatal: false });
  return {
    text: decoder.decode(combined),
    byteLength: total,
    truncated,
    wasThrottled,
  };
}

function parseToolSource(rawTool: unknown): NetworkAuditEntry['tool'] {
  const val = typeof rawTool === 'string' ? rawTool.toLowerCase() : '';
  if (val === 'chromium' || val === 'terminal' || val === 'speedtest' || val === 'dns' || val === 'ping') {
    return val;
  }
  return 'system';
}

async function safeFetchWithRedirects(
  rawUrl: string,
  method: 'GET' | 'HEAD' = 'GET',
  tool: NetworkAuditEntry['tool'] = 'system',
  maxHops = 4
) {
  let currentUrl = rawUrl;
  const startedAt = performance.now();
  totalRequestsCount++;

  for (let hop = 0; hop <= maxHops; hop++) {
    const check = validatePublicUrl(currentUrl);
    if (!check.valid || !check.url) {
      blockedRequestsCount++;
      recordTrafficSample(0, 0, 0, 1);
      recordAudit({
        tool,
        method,
        target: currentUrl.slice(0, 120),
        action: 'BLOCKED',
        statusCode: 400,
        bytes: 0,
        latencyMs: 0,
        reason: check.reason || 'Invalid URL',
      });
      throw new NetworkSecurityError(check.reason || 'Invalid URL.', 400, 'url-guard');
    }

    const policyEval = evaluateOutboundPolicy(check.url, networkPolicy, bytesInTotal + bytesOutTotal);
    if (!policyEval.allowed) {
      blockedRequestsCount++;
      recordTrafficSample(0, 0, 0, 1);
      recordAudit({
        tool,
        method,
        target: check.url.hostname,
        action: 'BLOCKED',
        statusCode: policyEval.statusCode || 403,
        bytes: 0,
        latencyMs: 0,
        reason: policyEval.reason,
      });
      throw new NetworkSecurityError(
        policyEval.reason || 'Blocked by network policy.',
        policyEval.statusCode || 403,
        policyEval.matchedRule
      );
    }

    try {
      await resolveAndVerifyPublicHost(check.url.hostname);
    } catch (err) {
      blockedRequestsCount++;
      recordTrafficSample(0, 0, 0, 1);
      recordAudit({
        tool,
        method,
        target: check.url.hostname,
        action: 'BLOCKED',
        statusCode: err instanceof NetworkSecurityError ? err.statusCode : 502,
        bytes: 0,
        latencyMs: 0,
        reason: err instanceof Error ? err.message : 'DNS resolution blocked',
      });
      throw err;
    }

    const txBytes = check.url.toString().length + 220;
    bytesOutTotal += txBytes;

    const response = await fetch(check.url.toString(), {
      method,
      redirect: 'manual',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux aarch64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });

    if (
      response.status === 301 ||
      response.status === 302 ||
      response.status === 303 ||
      response.status === 307 ||
      response.status === 308
    ) {
      const location = response.headers.get('location');
      if (!location) {
        throw new NetworkSecurityError('Redirect response missing Location header.', 502);
      }
      const nextUrl = new URL(location, check.url);
      if (networkPolicy.firewallMode === 'strict' && nextUrl.hostname !== check.url.hostname) {
        blockedRequestsCount++;
        recordTrafficSample(0, txBytes, 0, 1);
        recordAudit({
          tool,
          method,
          target: `${check.url.hostname} -> ${nextUrl.hostname}`,
          action: 'BLOCKED',
          statusCode: 403,
          bytes: txBytes,
          latencyMs: Math.round(performance.now() - startedAt),
          reason: 'Strict Firewall blocked cross-domain redirect.',
        });
        throw new NetworkSecurityError(
          `Strict Firewall blocked cross-origin redirect to "${nextUrl.hostname}".`,
          403,
          'strict-redirect'
        );
      }
      currentUrl = nextUrl.toString();
      continue;
    }

    const contentType = response.headers.get('content-type') || 'text/plain';
    const { text, byteLength, truncated, wasThrottled } =
      method === 'HEAD'
        ? { text: '', byteLength: 0, truncated: false, wasThrottled: false }
        : await readResponseWithLimit(response, MAX_FETCH_BYTES, networkPolicy.bandwidthCapKbps);

    const timingMs = Math.round(performance.now() - startedAt);
    bytesInTotal += byteLength;
    if (wasThrottled) throttledRequestsCount++;

    recordTrafficSample(byteLength, txBytes, timingMs, 0);
    recordAudit({
      tool,
      method,
      target: check.url.toString(),
      action: wasThrottled ? 'THROTTLED' : 'ALLOWED',
      statusCode: response.status,
      bytes: byteLength + txBytes,
      latencyMs: timingMs,
      reason: wasThrottled ? `Paced at ${networkPolicy.bandwidthCapKbps} KB/s cap` : undefined,
    });

    const headerSummary: Record<string, string> = {};
    for (const key of ['content-type', 'content-length', 'server', 'cache-control', 'date', 'last-modified']) {
      const val = response.headers.get(key);
      if (val) headerSummary[key] = val;
    }

    return {
      finalUrl: check.url.toString(),
      status: response.status,
      statusText: response.statusText,
      contentType,
      headers: headerSummary,
      bodyText: text,
      byteLength,
      truncated,
      wasThrottled,
      timingMs,
    };
  }

  throw new NetworkSecurityError('Too many redirects.', 502);
}

function measureTcpRtt(host: string, port: number, timeoutMs = 3500): Promise<number> {
  return new Promise((resolve, reject) => {
    const start = performance.now();
    const socket = net.createConnection({ host, port });
    let finished = false;

    const cleanup = () => {
      socket.removeAllListeners();
      if (!socket.destroyed) socket.destroy();
    };

    socket.setTimeout(timeoutMs);
    socket.once('connect', () => {
      if (finished) return;
      finished = true;
      const elapsed = Number((performance.now() - start).toFixed(2));
      cleanup();
      resolve(elapsed);
    });
    socket.once('timeout', () => {
      if (finished) return;
      finished = true;
      cleanup();
      reject(new Error('Connection timed out'));
    });
    socket.once('error', err => {
      if (finished) return;
      finished = true;
      cleanup();
      reject(err);
    });
  });
}

async function resolveWithSelectedDns(
  host: string,
  mode: DnsResolverMode
): Promise<{ a: string[]; aaaa: string[]; resolverLabel: string }> {
  if (mode === 'cloudflare' || mode === 'google' || mode === 'quad9') {
    const base =
      mode === 'cloudflare'
        ? 'https://cloudflare-dns.com/dns-query'
        : mode === 'quad9'
        ? 'https://dns.quad9.net:5053/dns-query'
        : 'https://dns.google/resolve';
    const resolverLabel =
      mode === 'cloudflare'
        ? 'Cloudflare DoH (1.1.1.1)'
        : mode === 'quad9'
        ? 'Quad9 DoH (9.9.9.9)'
        : 'Google DoH (8.8.8.8)';

    try {
      const [resA, resAAAA] = await Promise.all([
        fetch(`${base}?name=${encodeURIComponent(host)}&type=A`, {
          headers: { Accept: 'application/dns-json' },
          signal: AbortSignal.timeout(4000),
        }).then(r => r.json()),
        fetch(`${base}?name=${encodeURIComponent(host)}&type=AAAA`, {
          headers: { Accept: 'application/dns-json' },
          signal: AbortSignal.timeout(4000),
        }).then(r => r.json()),
      ]);

      const a = Array.isArray(resA?.Answer)
        ? resA.Answer.filter((x: { type?: number; data?: string }) => x.type === 1 && typeof x.data === 'string').map(
            (x: { data: string }) => x.data
          )
        : [];
      const aaaa = Array.isArray(resAAAA?.Answer)
        ? resAAAA.Answer.filter(
            (x: { type?: number; data?: string }) => x.type === 28 && typeof x.data === 'string'
          ).map((x: { data: string }) => x.data)
        : [];

      if (a.length > 0 || aaaa.length > 0) {
        return { a, aaaa, resolverLabel };
      }
    } catch {
      // Fallback to host OS resolver cleanly if external DoH fails
    }
  }

  const records = await resolveAndVerifyPublicHost(host);
  const [aRecords, aaaaRecords] = await Promise.all([
    dns.resolve4(host).catch(() => records.filter(r => r.family === 4).map(r => r.address)),
    dns.resolve6(host).catch(() => records.filter(r => r.family === 6).map(r => r.address)),
  ]);
  return {
    a: aRecords,
    aaaa: aaaaRecords,
    resolverLabel: 'Host System Resolver',
  };
}

async function checkHostInternetReachability(): Promise<{
  online: boolean;
  latencyMs: number | null;
  probeTarget: string;
}> {
  if (!networkPolicy.uplinkEnabled) {
    return { online: false, latencyMs: null, probeTarget: 'kill-switch' };
  }

  const probes = ['https://example.com', 'https://archlinux.org', 'https://en.wikipedia.org'];
  for (const target of probes) {
    const t0 = performance.now();
    try {
      const res = await fetch(target, {
        method: 'HEAD',
        redirect: 'manual',
        signal: AbortSignal.timeout(3500),
        headers: { 'User-Agent': 'ArchARM-NetProbe/1.0' },
      });
      if (res.status > 0 && res.status < 500) {
        return {
          online: true,
          latencyMs: Math.round(performance.now() - t0),
          probeTarget: new URL(target).hostname,
        };
      }
    } catch {
      // Try next probe
    }
  }
  return { online: false, latencyMs: null, probeTarget: 'unreachable' };
}

function parseDuckDuckGoResults(html: string): Array<{ title: string; url: string; snippet: string; source: string }> {
  const results: Array<{ title: string; url: string; snippet: string; source: string }> = [];
  const seen = new Set<string>();

  const anchorRegex = /<a[^>]+class=["'][^"']*result__a[^"']*["'][^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const snippetRegex =
    /<a[^>]+class=["'][^"']*result__snippet[^"']*["'][^>]*>([\s\S]*?)<\/a>|<div[^>]+class=["'][^"']*result__snippet[^"']*["'][^>]*>([\s\S]*?)<\/div>/gi;

  const snippets: string[] = [];
  let sMatch: RegExpExecArray | null;
  while ((sMatch = snippetRegex.exec(html)) !== null) {
    const raw = sMatch[1] || sMatch[2] || '';
    snippets.push(decodeHtmlEntities(raw.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim());
  }

  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = anchorRegex.exec(html)) !== null && results.length < 10) {
    let rawHref = match[1];
    try {
      const resolved = new URL(rawHref, 'https://html.duckduckgo.com');
      const uddg = resolved.searchParams.get('uddg');
      if (uddg) rawHref = uddg;
    } catch {
      // leave rawHref
    }

    const safeHref = sanitizeLinkHref(rawHref, 'https://duckduckgo.com');
    const title = decodeHtmlEntities(match[2].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
    const snippet = snippets[idx] || '';
    idx++;

    if (!safeHref || !title || seen.has(safeHref)) continue;
    if (safeHref.includes('duckduckgo.com/y.js')) continue;
    seen.add(safeHref);

    let source = 'Web';
    try {
      source = new URL(safeHref).hostname;
    } catch {
      // ignore
    }

    results.push({ title, url: safeHref, snippet, source });
  }

  return results;
}

async function createApp() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '64kb' }));

  // 1. Real Host Network Status & Interfaces
  app.get('/api/net/status', async (_req, res) => {
    try {
      const interfaces = getHostInterfacesList();
      const activeExternal =
        interfaces.find(i => !i.internal && i.family === 'IPv4') || interfaces.find(i => !i.internal);

      const reachability = await checkHostInternetReachability();
      const dnsServers = dns.getServers ? dns.getServers() : [];

      res.json({
        ok: true,
        bridgeMode: networkPolicy.uplinkEnabled ? 'Host Device Uplink' : 'Uplink Paused (Kill Switch)',
        hostname: os.hostname(),
        online: reachability.online,
        latencyMs: reachability.latencyMs,
        probeTarget: reachability.probeTarget,
        primaryInterface: activeExternal?.name || 'host0',
        primaryAddress: activeExternal?.address || 'host-bridge',
        dnsServers: dnsServers.slice(0, 3),
        interfaces: interfaces.slice(0, 12),
        policy: networkPolicy,
        stats: buildTelemetryStats(),
        checkedAt: new Date().toISOString(),
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        online: false,
        error: err instanceof Error ? err.message : 'Failed to inspect host network.',
      });
    }
  });

  // 2. Network Suite Telemetry Snapshot (Samples + Audit Ledger + Policy)
  app.get('/api/net/telemetry', (_req, res) => {
    res.json({
      ok: true,
      policy: networkPolicy,
      stats: buildTelemetryStats(),
      series: buildThroughputSeries(trafficSamples, Date.now(), 24, 2),
      auditLog: auditLog.slice(0, 60),
      interfaces: getHostInterfacesList().slice(0, 12),
      dnsServers: dns.getServers ? dns.getServers().slice(0, 4) : [],
    });
  });

  // 3. Policy & Bandwidth Control Mutation
  app.patch('/api/net/policy', (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};

    if (typeof body.uplinkEnabled === 'boolean') {
      networkPolicy.uplinkEnabled = body.uplinkEnabled;
      recordAudit({
        tool: 'system',
        method: 'POLICY',
        target: 'Host Uplink',
        action: body.uplinkEnabled ? 'ALLOWED' : 'BLOCKED',
        statusCode: 200,
        bytes: 0,
        latencyMs: 0,
        reason: body.uplinkEnabled ? 'Uplink enabled' : 'Kill switch activated',
      });
    }

    if (body.firewallMode === 'strict' || body.firewallMode === 'balanced' || body.firewallMode === 'audit') {
      networkPolicy.firewallMode = body.firewallMode as FirewallMode;
      if (body.firewallMode === 'strict') {
        networkPolicy.httpsOnly = true;
      }
    }

    if (typeof body.httpsOnly === 'boolean') {
      networkPolicy.httpsOnly = body.httpsOnly;
    }

    if (typeof body.bandwidthCapKbps === 'number' && Number.isFinite(body.bandwidthCapKbps)) {
      networkPolicy.bandwidthCapKbps = Math.max(0, Math.min(250000, Math.round(body.bandwidthCapKbps)));
    }

    if (typeof body.dailyDataQuotaMb === 'number' && Number.isFinite(body.dailyDataQuotaMb)) {
      networkPolicy.dailyDataQuotaMb = Math.max(0, Math.min(100000, Math.round(body.dailyDataQuotaMb)));
    }

    if (
      body.dnsMode === 'host' ||
      body.dnsMode === 'cloudflare' ||
      body.dnsMode === 'quad9' ||
      body.dnsMode === 'google'
    ) {
      networkPolicy.dnsMode = body.dnsMode as DnsResolverMode;
    }

    res.json({
      ok: true,
      policy: networkPolicy,
      stats: buildTelemetryStats(),
    });
  });

  // 4. Firewall Domain Blocklist Control
  app.post('/api/net/firewall/block', (req, res) => {
    const rawDomain = req.body && typeof req.body.domain === 'string' ? req.body.domain : '';
    const normalized = normalizeBlockedDomain(rawDomain);
    if (!normalized) {
      res.status(400).json({ ok: false, error: 'Enter a valid public domain (e.g. tracker.example.com).' });
      return;
    }
    if (!networkPolicy.blockedDomains.includes(normalized)) {
      networkPolicy.blockedDomains.push(normalized);
      recordAudit({
        tool: 'system',
        method: 'RULE+',
        target: normalized,
        action: 'BLOCKED',
        statusCode: 200,
        bytes: 0,
        latencyMs: 0,
        reason: 'Added to firewall blocklist',
      });
    }
    res.json({ ok: true, blockedDomains: networkPolicy.blockedDomains });
  });

  app.delete('/api/net/firewall/block', (req, res) => {
    const rawDomain =
      typeof req.query.domain === 'string'
        ? req.query.domain
        : req.body && typeof req.body.domain === 'string'
        ? req.body.domain
        : '';
    const normalized = normalizeBlockedDomain(rawDomain) || rawDomain.trim().toLowerCase();
    networkPolicy.blockedDomains = networkPolicy.blockedDomains.filter(d => d !== normalized);
    res.json({ ok: true, blockedDomains: networkPolicy.blockedDomains });
  });

  // 5. Reset Session Counters & Traffic Ledger
  app.post('/api/net/stats/reset', (_req, res) => {
    bytesInTotal = 0;
    bytesOutTotal = 0;
    totalRequestsCount = 0;
    blockedRequestsCount = 0;
    throttledRequestsCount = 0;
    peakRxKbps = 0;
    trafficSamples.length = 0;
    auditLog.length = 0;
    res.json({
      ok: true,
      stats: buildTelemetryStats(),
      series: buildThroughputSeries(trafficSamples, Date.now(), 24, 2),
      auditLog: [],
    });
  });

  // 6. Live Host Speed & Latency Benchmark (Respects Bandwidth Cap & Kill Switch)
  app.post('/api/net/speedtest', async (_req, res) => {
    if (!networkPolicy.uplinkEnabled) {
      res.status(503).json({
        ok: false,
        error: 'Host uplink is disabled by Network Suite Kill Switch.',
      });
      return;
    }

    const quotaBytes = networkPolicy.dailyDataQuotaMb * 1024 * 1024;
    if (networkPolicy.dailyDataQuotaMb > 0 && bytesInTotal + bytesOutTotal >= quotaBytes) {
      res.status(429).json({
        ok: false,
        error: `Data quota cap (${networkPolicy.dailyDataQuotaMb} MB) reached.`,
      });
      return;
    }

    try {
      // Measure DNS resolution time
      const dnsStart = performance.now();
      await resolveAndVerifyPublicHost('en.wikipedia.org');
      const dnsMs = Math.round(performance.now() - dnsStart);

      // Measure 3 TCP RTT probes for ping + jitter
      const rtts: number[] = [];
      const records = await resolveAndVerifyPublicHost('example.com');
      for (let i = 0; i < 3; i++) {
        try {
          rtts.push(await measureTcpRtt(records[0].address, 443, 2500));
        } catch {
          // ignore dropped probe
        }
      }
      const pingMs = rtts.length > 0 ? Number((rtts.reduce((a, b) => a + b, 0) / rtts.length).toFixed(1)) : 0;
      const jitterMs =
        rtts.length > 1 ? Number((Math.max(...rtts) - Math.min(...rtts)).toFixed(1)) : 0;

      // Live throughput fetch across real host connection (subject to active bandwidth cap)
      const targets = [
        'https://en.wikipedia.org/wiki/Arch_Linux',
        'https://archlinux.org/',
      ];
      let totalDownloaded = 0;
      const dlStart = performance.now();
      let wasThrottled = false;

      for (const target of targets) {
        try {
          const fetched = await safeFetchWithRedirects(target, 'GET', 'speedtest', 2);
          totalDownloaded += fetched.byteLength;
          if (fetched.wasThrottled) wasThrottled = true;
        } catch {
          // continue with remaining target
        }
      }

      const elapsedSec = Math.max(0.05, (performance.now() - dlStart) / 1000);
      const downloadKbps = Number((totalDownloaded / 1024 / elapsedSec).toFixed(1));
      const downloadMbps = Number(((downloadKbps * 8) / 1000).toFixed(2));

      res.json({
        ok: true,
        downloadKbps,
        downloadMbps,
        pingMs,
        jitterMs,
        dnsMs,
        bytesTransferred: totalDownloaded,
        elapsedMs: Math.round(elapsedSec * 1000),
        wasThrottled,
        cappedAtKbps: networkPolicy.bandwidthCapKbps,
        stats: buildTelemetryStats(),
      });
    } catch (err) {
      const status = err instanceof NetworkSecurityError ? err.statusCode : 502;
      res.status(status).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Speed test failed.',
      });
    }
  });

  // 7. Diagnostic Host Probe (DNS + TCP Port Check + HTTP HEAD)
  app.post('/api/net/probe', async (req, res) => {
    if (!networkPolicy.uplinkEnabled) {
      res.status(503).json({ ok: false, error: 'Host uplink disabled by Kill Switch.' });
      return;
    }

    const rawHost = req.body && typeof req.body.host === 'string' ? req.body.host : '';
    const check = validateHostnameOrIpTarget(rawHost);
    if (!check.valid || !check.host) {
      res.status(400).json({ ok: false, error: check.reason || 'Invalid target host.' });
      return;
    }

    try {
      const dnsStart = performance.now();
      const dnsInfo = await resolveWithSelectedDns(check.host, networkPolicy.dnsMode);
      const dnsMs = Math.round(performance.now() - dnsStart);
      const primaryIp = dnsInfo.a[0] || dnsInfo.aaaa[0];

      const [port443Ms, port80Ms] = await Promise.all([
        primaryIp ? measureTcpRtt(primaryIp, 443, 2500).catch(() => null) : Promise.resolve(null),
        primaryIp ? measureTcpRtt(primaryIp, 80, 2500).catch(() => null) : Promise.resolve(null),
      ]);

      let httpStatus: number | null = null;
      let serverHeader: string | null = null;
      try {
        const head = await safeFetchWithRedirects(`https://${check.host}/`, 'HEAD', 'ping', 2);
        httpStatus = head.status;
        serverHeader = head.headers.server || null;
      } catch {
        // optional HTTP HEAD probe
      }

      res.json({
        ok: true,
        host: check.host,
        resolver: dnsInfo.resolverLabel,
        dnsMs,
        a: dnsInfo.a,
        aaaa: dnsInfo.aaaa,
        ports: {
          https443Ms: port443Ms,
          http80Ms: port80Ms,
        },
        httpStatus,
        serverHeader,
      });
    } catch (err) {
      const status = err instanceof NetworkSecurityError ? err.statusCode : 502;
      res.status(status).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Host diagnostic probe failed.',
      });
    }
  });

  // 8. Real Host-Proxied Web Fetch (Chromium + curl)
  app.get('/api/net/fetch', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const mode = req.query.mode === 'head' ? 'HEAD' : 'GET';
    const tool = parseToolSource(req.query.tool);

    try {
      const fetched = await safeFetchWithRedirects(rawUrl, mode, tool);
      const lowerCt = fetched.contentType.toLowerCase();

      if (mode === 'HEAD') {
        res.json({
          ok: true,
          kind: 'head',
          url: fetched.finalUrl,
          status: fetched.status,
          statusText: fetched.statusText,
          contentType: fetched.contentType,
          headers: fetched.headers,
          timingMs: fetched.timingMs,
        });
        return;
      }

      if (lowerCt.includes('text/html') || lowerCt.includes('application/xhtml+xml')) {
        const doc = parseHtmlToSafeDocument(fetched.bodyText, fetched.finalUrl);
        res.json({
          ok: true,
          kind: 'html',
          url: fetched.finalUrl,
          status: fetched.status,
          statusText: fetched.statusText,
          contentType: fetched.contentType,
          headers: fetched.headers,
          byteLength: fetched.byteLength,
          truncated: fetched.truncated,
          timingMs: fetched.timingMs,
          document: doc,
        });
        return;
      }

      if (lowerCt.includes('application/json') || lowerCt.includes('+json')) {
        let formatted = fetched.bodyText;
        try {
          formatted = JSON.stringify(JSON.parse(fetched.bodyText), null, 2);
        } catch {
          // return raw text
        }
        res.json({
          ok: true,
          kind: 'json',
          url: fetched.finalUrl,
          status: fetched.status,
          statusText: fetched.statusText,
          contentType: fetched.contentType,
          headers: fetched.headers,
          byteLength: fetched.byteLength,
          truncated: fetched.truncated,
          timingMs: fetched.timingMs,
          text: formatted.slice(0, 60000),
        });
        return;
      }

      res.json({
        ok: true,
        kind: 'text',
        url: fetched.finalUrl,
        status: fetched.status,
        statusText: fetched.statusText,
        contentType: fetched.contentType,
        headers: fetched.headers,
        byteLength: fetched.byteLength,
        truncated: fetched.truncated,
        timingMs: fetched.timingMs,
        text: fetched.bodyText.slice(0, 60000),
      });
    } catch (err) {
      const status = err instanceof NetworkSecurityError ? err.statusCode : 502;
      res.status(status).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to reach remote host.',
      });
    }
  });

  // 9. Real Host-Backed Web Search
  app.get('/api/net/search', async (req, res) => {
    const query = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 200) : '';
    if (!query) {
      res.status(400).json({ ok: false, error: 'Missing search query.' });
      return;
    }

    if (!networkPolicy.uplinkEnabled) {
      res.status(503).json({
        ok: false,
        query,
        results: [],
        error: 'Host uplink disabled by Network Suite Kill Switch.',
      });
      return;
    }

    const startedAt = performance.now();
    const combinedResults: Array<{ title: string; url: string; snippet: string; source: string }> = [];
    const seenUrls = new Set<string>();

    const pushResult = (item: { title: string; url: string; snippet: string; source: string }) => {
      const check = validatePublicUrl(item.url);
      if (!check.valid || !check.url) return;
      const cleanUrl = check.url.toString();
      if (seenUrls.has(cleanUrl)) return;
      seenUrls.add(cleanUrl);
      combinedResults.push({ ...item, url: cleanUrl });
    };

    try {
      const ddgUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
      const ddgPromise = safeFetchWithRedirects(ddgUrl, 'GET', 'chromium', 2)
        .then(r => parseDuckDuckGoResults(r.bodyText))
        .catch(() => []);

      const wikiUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(query)}&limit=5&namespace=0&format=json`;
      const wikiPromise = safeFetchWithRedirects(wikiUrl, 'GET', 'chromium', 2)
        .then(r => {
          const data = JSON.parse(r.bodyText);
          if (!Array.isArray(data) || !Array.isArray(data[1]) || !Array.isArray(data[3])) return [];
          const titles: string[] = data[1];
          const snippets: string[] = Array.isArray(data[2]) ? data[2] : [];
          const urls: string[] = data[3];
          return titles.map((t, idx) => ({
            title: String(t),
            url: String(urls[idx] || ''),
            snippet: String(snippets[idx] || 'Wikipedia encyclopedia article'),
            source: 'en.wikipedia.org',
          }));
        })
        .catch(() => []);

      const [ddgResults, wikiResults] = await Promise.all([ddgPromise, wikiPromise]);

      for (const r of ddgResults) pushResult(r);
      for (const r of wikiResults) pushResult(r);

      res.json({
        ok: true,
        query,
        timingMs: Math.round(performance.now() - startedAt),
        results: combinedResults.slice(0, 12),
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        query,
        results: [],
        error: err instanceof Error ? err.message : 'Search request failed.',
      });
    }
  });

  // 10. Real Host TCP/HTTPS Ping
  app.get('/api/net/ping', async (req, res) => {
    if (!networkPolicy.uplinkEnabled) {
      res.status(503).json({ ok: false, error: 'Host uplink disabled by Network Suite Kill Switch.' });
      return;
    }

    const rawHost = typeof req.query.host === 'string' ? req.query.host : 'archlinuxarm.org';
    const check = validateHostnameOrIpTarget(rawHost);
    if (!check.valid || !check.host) {
      res.status(400).json({ ok: false, error: check.reason || 'Invalid target host.' });
      return;
    }

    try {
      const records = await resolveAndVerifyPublicHost(check.host);
      const resolvedIp = records[0].address;
      const samples: number[] = [];
      let received = 0;
      let usedPort = 443;

      for (let i = 0; i < 4; i++) {
        try {
          const rtt = await measureTcpRtt(resolvedIp, 443, 3000);
          samples.push(rtt);
          received++;
        } catch {
          try {
            const rtt80 = await measureTcpRtt(resolvedIp, 80, 3000);
            usedPort = 80;
            samples.push(rtt80);
            received++;
          } catch {
            // packet timeout
          }
        }
      }

      const minMs = samples.length ? Math.min(...samples) : 0;
      const maxMs = samples.length ? Math.max(...samples) : 0;
      const avgMs = samples.length ? Number((samples.reduce((a, b) => a + b, 0) / samples.length).toFixed(2)) : 0;

      totalRequestsCount++;
      bytesOutTotal += 256;
      bytesInTotal += 256;
      recordTrafficSample(256, 256, Math.round(avgMs), 0);
      recordAudit({
        tool: 'ping',
        method: 'TCP',
        target: `${check.host}:${usedPort}`,
        action: 'ALLOWED',
        statusCode: received > 0 ? 200 : 504,
        bytes: 512,
        latencyMs: Math.round(avgMs),
      });

      res.json({
        ok: received > 0,
        host: check.host,
        resolvedIp,
        port: usedPort,
        samples,
        stats: {
          transmitted: 4,
          received,
          lossPct: Math.round(((4 - received) / 4) * 100),
          minMs,
          avgMs,
          maxMs,
        },
      });
    } catch (err) {
      const status = err instanceof NetworkSecurityError ? err.statusCode : 502;
      res.status(status).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Ping failed.',
      });
    }
  });

  // 11. Real Host DNS Lookup (dig / nslookup)
  app.get('/api/net/dns', async (req, res) => {
    if (!networkPolicy.uplinkEnabled) {
      res.status(503).json({ ok: false, error: 'Host uplink disabled by Network Suite Kill Switch.' });
      return;
    }

    const rawHost = typeof req.query.host === 'string' ? req.query.host : 'archlinuxarm.org';
    const check = validateHostnameOrIpTarget(rawHost);
    if (!check.valid || !check.host) {
      res.status(400).json({ ok: false, error: check.reason || 'Invalid target host.' });
      return;
    }

    const startedAt = performance.now();
    try {
      const dnsInfo = await resolveWithSelectedDns(check.host, networkPolicy.dnsMode);
      const timingMs = Math.round(performance.now() - startedAt);

      totalRequestsCount++;
      bytesOutTotal += 128;
      bytesInTotal += 256;
      recordTrafficSample(256, 128, timingMs, 0);
      recordAudit({
        tool: 'dns',
        method: 'DNS',
        target: `${check.host} (${dnsInfo.resolverLabel})`,
        action: 'ALLOWED',
        statusCode: 200,
        bytes: 384,
        latencyMs: timingMs,
      });

      res.json({
        ok: true,
        host: check.host,
        resolver: dnsInfo.resolverLabel,
        a: dnsInfo.a,
        aaaa: dnsInfo.aaaa,
        timingMs,
      });
    } catch (err) {
      const status = err instanceof NetworkSecurityError ? err.statusCode : 502;
      res.status(status).json({
        ok: false,
        error: err instanceof Error ? err.message : 'DNS lookup failed.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        const template = fs.readFileSync(indexPath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      } catch (e) {
        next(e);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Arch Linux ARM desktop server running on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
