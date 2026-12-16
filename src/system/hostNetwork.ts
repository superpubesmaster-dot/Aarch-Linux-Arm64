import { useEffect, useState } from 'react';
import type { SafeParsedDocument } from '../utils/networkSecurity';
import {
  DEFAULT_NETWORK_POLICY,
  DnsResolverMode,
  FirewallMode,
  NetworkAuditEntry,
  NetworkPolicyState,
  NetworkTelemetryStats,
  ThroughputPoint,
} from '../utils/networkControl';

export interface HostInterfaceInfo {
  name: string;
  family: string;
  address: string;
  cidr: string | null;
  internal: boolean;
}

export interface HostNetworkStatus {
  ok: boolean;
  checking: boolean;
  bridgeMode: string;
  browserOnline: boolean;
  online: boolean;
  latencyMs: number | null;
  probeTarget: string;
  primaryInterface: string;
  primaryAddress: string;
  dnsServers: string[];
  interfaces: HostInterfaceInfo[];
  policy: NetworkPolicyState;
  stats: NetworkTelemetryStats;
  checkedAt: string | null;
  error?: string;
}

export interface NetFetchResponse {
  ok: boolean;
  kind?: 'html' | 'json' | 'text' | 'head';
  url?: string;
  status?: number;
  statusText?: string;
  contentType?: string;
  headers?: Record<string, string>;
  byteLength?: number;
  truncated?: boolean;
  timingMs?: number;
  document?: SafeParsedDocument;
  text?: string;
  error?: string;
}

export interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
  source: string;
}

export interface NetSearchResponse {
  ok: boolean;
  query: string;
  timingMs?: number;
  results: WebSearchResult[];
  error?: string;
}

export interface NetPingResponse {
  ok: boolean;
  host?: string;
  resolvedIp?: string;
  port?: number;
  samples?: number[];
  stats?: {
    transmitted: number;
    received: number;
    lossPct: number;
    minMs: number;
    avgMs: number;
    maxMs: number;
  };
  error?: string;
}

export interface NetDnsResponse {
  ok: boolean;
  host?: string;
  resolver?: string;
  a?: string[];
  aaaa?: string[];
  timingMs?: number;
  error?: string;
}

export interface NetTelemetryResponse {
  ok: boolean;
  policy: NetworkPolicyState;
  stats: NetworkTelemetryStats;
  series: ThroughputPoint[];
  auditLog: NetworkAuditEntry[];
  interfaces: HostInterfaceInfo[];
  dnsServers: string[];
}

export interface NetSpeedTestResponse {
  ok: boolean;
  downloadKbps?: number;
  downloadMbps?: number;
  pingMs?: number;
  jitterMs?: number;
  dnsMs?: number;
  bytesTransferred?: number;
  elapsedMs?: number;
  wasThrottled?: boolean;
  cappedAtKbps?: number;
  error?: string;
}

export interface NetProbeResponse {
  ok: boolean;
  host?: string;
  resolver?: string;
  dnsMs?: number;
  a?: string[];
  aaaa?: string[];
  ports?: {
    https443Ms: number | null;
    http80Ms: number | null;
  };
  httpStatus?: number | null;
  serverHeader?: string | null;
  error?: string;
}

const EMPTY_STATS: NetworkTelemetryStats = {
  bytesIn: 0,
  bytesOut: 0,
  totalRequests: 0,
  blockedRequests: 0,
  throttledRequests: 0,
  currentRxKbps: 0,
  currentTxKbps: 0,
  peakRxKbps: 0,
  avgLatencyMs: 0,
};

class HostNetworkService {
  private status: HostNetworkStatus = {
    ok: false,
    checking: true,
    bridgeMode: 'Host Device Uplink',
    browserOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    online: typeof navigator !== 'undefined' ? navigator.onLine : true,
    latencyMs: null,
    probeTarget: 'checking...',
    primaryInterface: 'host0',
    primaryAddress: 'detecting...',
    dnsServers: [],
    interfaces: [],
    policy: { ...DEFAULT_NETWORK_POLICY, blockedDomains: [...DEFAULT_NETWORK_POLICY.blockedDomains] },
    stats: { ...EMPTY_STATS },
    checkedAt: null,
  };

  private listeners = new Set<(status: HostNetworkStatus) => void>();
  private inFlight: Promise<HostNetworkStatus> | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.status = { ...this.status, browserOnline: true };
        void this.refreshStatus();
      });
      window.addEventListener('offline', () => {
        this.status = { ...this.status, browserOnline: false, online: false };
        this.emit();
      });
    }
  }

  public getStatus(): HostNetworkStatus {
    return this.status;
  }

  public subscribe(listener: (status: HostNetworkStatus) => void): () => void {
    this.listeners.add(listener);
    listener(this.status);

    if (!this.pollTimer && typeof window !== 'undefined') {
      void this.refreshStatus();
      this.pollTimer = setInterval(() => {
        void this.refreshStatus();
      }, 15000);
    }

    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0 && this.pollTimer) {
        clearInterval(this.pollTimer);
        this.pollTimer = null;
      }
    };
  }

  private emit() {
    for (const listener of this.listeners) {
      listener(this.status);
    }
  }

  public async refreshStatus(): Promise<HostNetworkStatus> {
    if (this.inFlight) return this.inFlight;

    this.status = {
      ...this.status,
      checking: true,
      browserOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    };
    this.emit();

    this.inFlight = (async () => {
      try {
        const res = await fetch('/api/net/status', { cache: 'no-store' });
        const data = await res.json();
        const browserOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
        this.status = {
          ok: Boolean(data.ok),
          checking: false,
          bridgeMode: data.bridgeMode || 'Host Device Uplink',
          browserOnline,
          online: browserOnline && Boolean(data.online),
          latencyMs: typeof data.latencyMs === 'number' ? data.latencyMs : null,
          probeTarget: data.probeTarget || 'host-uplink',
          primaryInterface: data.primaryInterface || 'host0',
          primaryAddress: data.primaryAddress || 'host-bridge',
          dnsServers: Array.isArray(data.dnsServers) ? data.dnsServers : [],
          interfaces: Array.isArray(data.interfaces) ? data.interfaces : [],
          policy: data.policy || this.status.policy,
          stats: data.stats || this.status.stats,
          checkedAt: data.checkedAt || new Date().toISOString(),
          error: data.error,
        };
      } catch (err) {
        this.status = {
          ...this.status,
          ok: false,
          checking: false,
          online: false,
          error: err instanceof Error ? err.message : 'Host uplink unreachable.',
        };
      } finally {
        this.inFlight = null;
        this.emit();
      }
      return this.status;
    })();

    return this.inFlight;
  }

  public async fetchTelemetry(): Promise<NetTelemetryResponse> {
    const res = await fetch('/api/net/telemetry', { cache: 'no-store' });
    const data = (await res.json()) as NetTelemetryResponse;
    if (data.ok) {
      this.status = {
        ...this.status,
        policy: data.policy,
        stats: data.stats,
        online:
          this.status.browserOnline &&
          data.policy.uplinkEnabled &&
          (this.status.probeTarget !== 'kill-switch' ? this.status.online : true),
      };
      this.emit();
    }
    return data;
  }

  public async updatePolicy(patch: Partial<{
    uplinkEnabled: boolean;
    firewallMode: FirewallMode;
    httpsOnly: boolean;
    bandwidthCapKbps: number;
    dailyDataQuotaMb: number;
    dnsMode: DnsResolverMode;
  }>): Promise<{ ok: boolean; policy: NetworkPolicyState; stats: NetworkTelemetryStats }> {
    const res = await fetch('/api/net/policy', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (data.ok && data.policy) {
      this.status = {
        ...this.status,
        policy: data.policy,
        stats: data.stats || this.status.stats,
        bridgeMode: data.policy.uplinkEnabled
          ? 'Host Device Uplink'
          : 'Uplink Paused (Kill Switch)',
        online: data.policy.uplinkEnabled ? this.status.browserOnline : false,
      };
      this.emit();
      if (typeof patch.uplinkEnabled === 'boolean') {
        void this.refreshStatus();
      }
    }
    return data;
  }

  public async addBlockedDomain(domain: string): Promise<{ ok: boolean; blockedDomains?: string[]; error?: string }> {
    const res = await fetch('/api/net/firewall/block', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ domain }),
    });
    const data = await res.json();
    if (data.ok && Array.isArray(data.blockedDomains)) {
      this.status = {
        ...this.status,
        policy: { ...this.status.policy, blockedDomains: data.blockedDomains },
      };
      this.emit();
    }
    return data;
  }

  public async removeBlockedDomain(domain: string): Promise<{ ok: boolean; blockedDomains?: string[] }> {
    const res = await fetch(`/api/net/firewall/block?domain=${encodeURIComponent(domain)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (data.ok && Array.isArray(data.blockedDomains)) {
      this.status = {
        ...this.status,
        policy: { ...this.status.policy, blockedDomains: data.blockedDomains },
      };
      this.emit();
    }
    return data;
  }

  public async resetStats(): Promise<NetTelemetryResponse> {
    const res = await fetch('/api/net/stats/reset', { method: 'POST' });
    return (await res.json()) as NetTelemetryResponse;
  }

  public async runSpeedTest(): Promise<NetSpeedTestResponse> {
    const res = await fetch('/api/net/speedtest', { method: 'POST' });
    const data = (await res.json()) as NetSpeedTestResponse;
    void this.refreshStatus();
    return data;
  }

  public async runDiagnosticProbe(host: string): Promise<NetProbeResponse> {
    const res = await fetch('/api/net/probe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host }),
    });
    return (await res.json()) as NetProbeResponse;
  }

  public async fetchWebPage(
    url: string,
    mode: 'get' | 'head' = 'get',
    tool: 'chromium' | 'terminal' = 'chromium'
  ): Promise<NetFetchResponse> {
    const res = await fetch(
      `/api/net/fetch?url=${encodeURIComponent(url)}&tool=${tool}${mode === 'head' ? '&mode=head' : ''}`,
      { cache: 'no-store' }
    );
    return (await res.json()) as NetFetchResponse;
  }

  public async searchWeb(query: string): Promise<NetSearchResponse> {
    const res = await fetch(`/api/net/search?q=${encodeURIComponent(query)}`, { cache: 'no-store' });
    return (await res.json()) as NetSearchResponse;
  }

  public async pingHost(host: string): Promise<NetPingResponse> {
    const res = await fetch(`/api/net/ping?host=${encodeURIComponent(host)}`, { cache: 'no-store' });
    return (await res.json()) as NetPingResponse;
  }

  public async lookupDns(host: string): Promise<NetDnsResponse> {
    const res = await fetch(`/api/net/dns?host=${encodeURIComponent(host)}`, { cache: 'no-store' });
    return (await res.json()) as NetDnsResponse;
  }
}

export const hostNetwork = new HostNetworkService();

export function useHostNetworkStatus(): HostNetworkStatus {
  const [status, setStatus] = useState<HostNetworkStatus>(() => hostNetwork.getStatus());

  useEffect(() => {
    return hostNetwork.subscribe(setStatus);
  }, []);

  return status;
}
