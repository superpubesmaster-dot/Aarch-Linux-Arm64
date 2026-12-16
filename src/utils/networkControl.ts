export type FirewallMode = 'strict' | 'balanced' | 'audit';
export type DnsResolverMode = 'host' | 'cloudflare' | 'quad9' | 'google';

export interface NetworkPolicyState {
  uplinkEnabled: boolean;
  firewallMode: FirewallMode;
  httpsOnly: boolean;
  bandwidthCapKbps: number; // 0 = unlimited
  dailyDataQuotaMb: number; // 0 = unlimited
  blockedDomains: string[];
  dnsMode: DnsResolverMode;
}

export interface TrafficSample {
  timestamp: number;
  rxBytes: number;
  txBytes: number;
  latencyMs: number;
  blocked: number;
}

export interface NetworkAuditEntry {
  id: string;
  timestamp: string;
  tool: 'chromium' | 'terminal' | 'speedtest' | 'dns' | 'ping' | 'system';
  method: string;
  target: string;
  action: 'ALLOWED' | 'BLOCKED' | 'THROTTLED';
  statusCode: number;
  bytes: number;
  latencyMs: number;
  reason?: string;
}

export interface NetworkTelemetryStats {
  bytesIn: number;
  bytesOut: number;
  totalRequests: number;
  blockedRequests: number;
  throttledRequests: number;
  currentRxKbps: number;
  currentTxKbps: number;
  peakRxKbps: number;
  avgLatencyMs: number;
}

export const DEFAULT_NETWORK_POLICY: NetworkPolicyState = {
  uplinkEnabled: true,
  firewallMode: 'balanced',
  httpsOnly: false,
  bandwidthCapKbps: 0,
  dailyDataQuotaMb: 0,
  blockedDomains: ['doubleclick.net', 'googlesyndication.com'],
  dnsMode: 'host',
};

export function normalizeBlockedDomain(raw: string): string | null {
  let candidate = raw.trim().toLowerCase();
  if (!candidate) return null;

  if (candidate.includes('://')) {
    try {
      candidate = new URL(candidate).hostname.toLowerCase();
    } catch {
      return null;
    }
  } else {
    candidate = candidate.split('/')[0].split(':')[0];
  }

  candidate = candidate.replace(/^\.+|\.+$/g, '').replace(/^\*\./, '');
  if (!candidate || candidate.length > 253 || !candidate.includes('.')) {
    return null;
  }

  const validHost = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/;
  return validHost.test(candidate) ? candidate : null;
}

export function isDomainBlocked(hostname: string, blockedDomains: string[]): string | null {
  const normalized = hostname.trim().toLowerCase().replace(/\.$/, '');
  for (const rule of blockedDomains) {
    const cleanRule = rule.trim().toLowerCase();
    if (!cleanRule) continue;
    if (normalized === cleanRule || normalized.endsWith(`.${cleanRule}`)) {
      return cleanRule;
    }
  }
  return null;
}

export interface PolicyEvaluation {
  allowed: boolean;
  statusCode?: number;
  reason?: string;
  matchedRule?: string;
}

export function evaluateOutboundPolicy(
  targetUrl: URL,
  policy: NetworkPolicyState,
  totalBytesUsed: number
): PolicyEvaluation {
  if (!policy.uplinkEnabled) {
    return {
      allowed: false,
      statusCode: 503,
      reason: 'Host uplink disabled by Network Suite Kill Switch.',
      matchedRule: 'kill-switch',
    };
  }

  const requiresHttps = policy.httpsOnly || policy.firewallMode === 'strict';
  if (requiresHttps && targetUrl.protocol !== 'https:') {
    return {
      allowed: false,
      statusCode: 403,
      reason: `Plain HTTP blocked by ${policy.firewallMode === 'strict' ? 'Strict Firewall' : 'HTTPS-Only'} policy.`,
      matchedRule: 'https-only',
    };
  }

  if (policy.firewallMode !== 'audit') {
    const matchedDomain = isDomainBlocked(targetUrl.hostname, policy.blockedDomains);
    if (matchedDomain) {
      return {
        allowed: false,
        statusCode: 403,
        reason: `Destination "${targetUrl.hostname}" blocked by firewall rule (${matchedDomain}).`,
        matchedRule: matchedDomain,
      };
    }
  }

  if (policy.dailyDataQuotaMb > 0) {
    const quotaBytes = policy.dailyDataQuotaMb * 1024 * 1024;
    if (totalBytesUsed >= quotaBytes) {
      return {
        allowed: false,
        statusCode: 429,
        reason: `Data quota cap (${policy.dailyDataQuotaMb} MB) reached. Raise or reset quota in Network Suite.`,
        matchedRule: 'data-quota',
      };
    }
  }

  return { allowed: true };
}

export function calculateDelayForChunkMs(chunkBytes: number, bandwidthCapKbps: number): number {
  if (bandwidthCapKbps <= 0 || chunkBytes <= 0) return 0;
  // Cap unit is KiB/s (KB/s)
  const expectedMs = (chunkBytes / 1024 / bandwidthCapKbps) * 1000;
  // Clamp single sleep burst so requests remain abortable & deterministic
  return Math.max(0, Math.min(1800, Math.round(expectedMs)));
}

export interface ThroughputPoint {
  label: string;
  rxKbps: number;
  txKbps: number;
  latencyMs: number;
  blocked: number;
}

export function buildThroughputSeries(
  samples: TrafficSample[],
  nowMs = Date.now(),
  buckets = 24,
  bucketSec = 2
): ThroughputPoint[] {
  const windowMs = buckets * bucketSec * 1000;
  const startMs = nowMs - windowMs;
  const result: ThroughputPoint[] = [];

  for (let i = 0; i < buckets; i++) {
    const bStart = startMs + i * bucketSec * 1000;
    const bEnd = bStart + bucketSec * 1000;
    let rx = 0;
    let tx = 0;
    let latSum = 0;
    let latCount = 0;
    let blocked = 0;

    for (const s of samples) {
      if (s.timestamp >= bStart && s.timestamp < bEnd) {
        rx += s.rxBytes;
        tx += s.txBytes;
        if (s.latencyMs > 0) {
          latSum += s.latencyMs;
          latCount++;
        }
        blocked += s.blocked;
      }
    }

    const rxKbps = Number((rx / 1024 / bucketSec).toFixed(1));
    const txKbps = Number((tx / 1024 / bucketSec).toFixed(1));
    const secAgo = Math.round((nowMs - bEnd) / 1000);
    result.push({
      label: secAgo <= 0 ? 'now' : `-${secAgo}s`,
      rxKbps,
      txKbps,
      latencyMs: latCount > 0 ? Math.round(latSum / latCount) : 0,
      blocked,
    });
  }

  return result;
}
