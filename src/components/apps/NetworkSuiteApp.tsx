import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ShieldCheck,
  Gauge,
  Network,
  ListFilter,
  Power,
  RefreshCw,
  Trash2,
  Plus,
  Check,
  AlertTriangle,
  Search,
  Lock,
  Globe,
} from 'lucide-react';
import {
  hostNetwork,
  HostInterfaceInfo,
  NetProbeResponse,
  NetSpeedTestResponse,
  useHostNetworkStatus,
} from '../../system/hostNetwork';
import {
  DEFAULT_NETWORK_POLICY,
  DnsResolverMode,
  FirewallMode,
  NetworkAuditEntry,
  NetworkPolicyState,
  NetworkTelemetryStats,
  ThroughputPoint,
} from '../../utils/networkControl';
import { sound } from '../../utils/audio';

type SuiteModule = 'overview' | 'firewall' | 'speedtest' | 'diagnostics' | 'ledger';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatBandwidthLabel(kbps: number): string {
  if (kbps <= 0) return 'Unlimited';
  if (kbps >= 1024) return `${(kbps / 1024).toFixed(1)} MB/s`;
  return `${kbps} KB/s`;
}

export const NetworkSuiteApp: React.FC<{ initialTab?: SuiteModule }> = ({
  initialTab = 'overview',
}) => {
  const netStatus = useHostNetworkStatus();
  const [activeTab, setActiveTab] = useState<SuiteModule>(initialTab);
  const [policy, setPolicy] = useState<NetworkPolicyState>(netStatus.policy || DEFAULT_NETWORK_POLICY);
  const [stats, setStats] = useState<NetworkTelemetryStats>(netStatus.stats);
  const [series, setSeries] = useState<ThroughputPoint[]>([]);
  const [auditLog, setAuditLog] = useState<NetworkAuditEntry[]>([]);
  const [interfaces, setInterfaces] = useState<HostInterfaceInfo[]>(netStatus.interfaces || []);
  const [dnsServers, setDnsServers] = useState<string[]>(netStatus.dnsServers || []);
  const [isSaving, setIsSaving] = useState(false);

  // Firewall rule input
  const [domainInput, setDomainInput] = useState('');
  const [domainError, setDomainError] = useState<string | null>(null);

  // Speed test state
  const [speedTestLoading, setSpeedTestLoading] = useState(false);
  const [speedTestResult, setSpeedTestResult] = useState<NetSpeedTestResponse | null>(null);

  // Diagnostic host probe state
  const [probeHost, setProbeHost] = useState('archlinux.org');
  const [probeLoading, setProbeLoading] = useState(false);
  const [probeResult, setProbeResult] = useState<NetProbeResponse | null>(null);

  // Ledger filtering
  const [ledgerFilter, setLedgerFilter] = useState<'ALL' | 'ALLOWED' | 'THROTTLED' | 'BLOCKED'>('ALL');
  const [ledgerSearch, setLedgerSearch] = useState('');

  const syncTelemetry = async () => {
    try {
      const data = await hostNetwork.fetchTelemetry();
      if (data.ok) {
        setPolicy(data.policy);
        setStats(data.stats);
        setSeries(data.series || []);
        setAuditLog(data.auditLog || []);
        setInterfaces(data.interfaces || []);
        setDnsServers(data.dnsServers || []);
      }
    } catch {
      // keep last known telemetry cleanly
    }
  };

  useEffect(() => {
    void syncTelemetry();
    const id = setInterval(() => {
      void syncTelemetry();
    }, 1500);
    return () => clearInterval(id);
  }, []);

  const applyPolicyPatch = async (patch: Partial<NetworkPolicyState>) => {
    sound.playClick();
    setIsSaving(true);
    setPolicy(prev => ({ ...prev, ...patch }));
    try {
      const res = await hostNetwork.updatePolicy(patch);
      if (res.ok && res.policy) {
        setPolicy(res.policy);
        if (res.stats) setStats(res.stats);
      }
    } finally {
      setIsSaving(false);
      void syncTelemetry();
    }
  };

  const handleAddBlockedDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    setDomainError(null);
    const trimmed = domainInput.trim();
    if (!trimmed) return;
    sound.playClick();

    const res = await hostNetwork.addBlockedDomain(trimmed);
    if (!res.ok) {
      setDomainError(res.error || 'Could not add domain rule.');
      return;
    }
    setDomainInput('');
    if (res.blockedDomains) {
      setPolicy(prev => ({ ...prev, blockedDomains: res.blockedDomains! }));
    }
    void syncTelemetry();
  };

  const handleRemoveBlockedDomain = async (domain: string) => {
    sound.playClick();
    const res = await hostNetwork.removeBlockedDomain(domain);
    if (res.ok && res.blockedDomains) {
      setPolicy(prev => ({ ...prev, blockedDomains: res.blockedDomains! }));
    }
    void syncTelemetry();
  };

  const handleResetStats = async () => {
    sound.playClick();
    const res = await hostNetwork.resetStats();
    if (res.ok) {
      setStats(res.stats);
      setSeries(res.series || []);
      setAuditLog(res.auditLog || []);
    }
  };

  const handleRunSpeedTest = async () => {
    sound.playClick();
    setSpeedTestLoading(true);
    try {
      const res = await hostNetwork.runSpeedTest();
      setSpeedTestResult(res);
    } finally {
      setSpeedTestLoading(false);
      void syncTelemetry();
    }
  };

  const handleRunProbe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!probeHost.trim()) return;
    sound.playClick();
    setProbeLoading(true);
    try {
      const res = await hostNetwork.runDiagnosticProbe(probeHost.trim());
      setProbeResult(res);
    } finally {
      setProbeLoading(false);
      void syncTelemetry();
    }
  };

  const filteredLedger = useMemo(() => {
    return auditLog.filter(entry => {
      if (ledgerFilter !== 'ALL' && entry.action !== ledgerFilter) return false;
      if (ledgerSearch.trim()) {
        const q = ledgerSearch.toLowerCase();
        return (
          entry.target.toLowerCase().includes(q) ||
          entry.tool.toLowerCase().includes(q) ||
          (entry.reason || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [auditLog, ledgerFilter, ledgerSearch]);

  const totalUsedBytes = stats.bytesIn + stats.bytesOut;
  const quotaBytes = policy.dailyDataQuotaMb * 1024 * 1024;
  const quotaPct =
    quotaBytes > 0 ? Math.min(100, Math.round((totalUsedBytes / quotaBytes) * 100)) : 0;

  // Chart calculations (48s rolling RX & TX KB/s)
  const chartMaxKbps = useMemo(() => {
    const maxData = series.reduce((m, p) => Math.max(m, p.rxKbps, p.txKbps), 10);
    const capRef = policy.bandwidthCapKbps > 0 ? Math.min(maxData * 1.4, policy.bandwidthCapKbps * 1.15) : maxData;
    return Math.max(20, Math.ceil(Math.max(maxData, capRef) / 10) * 10);
  }, [series, policy.bandwidthCapKbps]);

  const rxPolyline = useMemo(() => {
    if (series.length === 0) return '';
    return series
      .map((pt, i) => {
        const x = (i / Math.max(1, series.length - 1)) * 600;
        const y = 140 - Math.min(134, (pt.rxKbps / chartMaxKbps) * 130);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [series, chartMaxKbps]);

  const rxAreaPath = useMemo(() => {
    if (!rxPolyline) return '';
    return `M0,140 L${rxPolyline.replace(/ /g, ' L')} L600,140 Z`;
  }, [rxPolyline]);

  const txPolyline = useMemo(() => {
    if (series.length === 0) return '';
    return series
      .map((pt, i) => {
        const x = (i / Math.max(1, series.length - 1)) * 600;
        const y = 140 - Math.min(134, (pt.txKbps / chartMaxKbps) * 130);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [series, chartMaxKbps]);

  const navItems: Array<{ id: SuiteModule; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }> = [
    { id: 'overview', label: 'Traffic & Speed', icon: Activity },
    { id: 'firewall', label: 'Firewall & Rules', icon: ShieldCheck },
    { id: 'speedtest', label: 'Speed Test', icon: Gauge },
    { id: 'diagnostics', label: 'DNS & Interfaces', icon: Network },
    { id: 'ledger', label: 'Traffic Ledger', icon: ListFilter },
  ];

  const activeNavLabel = navItems.find(n => n.id === activeTab)?.label || 'Overview';

  const bandwidthPresets = [
    { label: 'Unlimited', value: 0 },
    { label: '64 KB/s', value: 64 },
    { label: '256 KB/s', value: 256 },
    { label: '1 MB/s', value: 1024 },
    { label: '5 MB/s', value: 5120 },
    { label: '25 MB/s', value: 25600 },
  ];

  const quotaPresets = [
    { label: 'Unlimited', value: 0 },
    { label: '5 MB', value: 5 },
    { label: '25 MB', value: 25 },
    { label: '100 MB', value: 100 },
    { label: '500 MB', value: 500 },
    { label: '1 GB', value: 1024 },
  ];

  return (
    <div className="flex-1 flex bg-[#141416] text-zinc-100 select-none overflow-hidden">
      {/* Left Navigation Sidebar */}
      <aside className="w-56 shrink-0 bg-[#18181b] border-r border-white/[0.06] p-3 flex flex-col justify-between">
        <div className="space-y-1">
          <div className="px-2.5 py-2 mb-1">
            <h1 className="text-sm font-semibold tracking-tight text-zinc-100">Network Suite</h1>
            <p className="text-[11px] text-zinc-400 mt-0.5 truncate">
              {netStatus.primaryInterface} · {netStatus.primaryAddress}
            </p>
          </div>

          <nav aria-label="Network suite modules" className="space-y-1">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setActiveTab(item.id);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#649bd4]/18 text-[#93c5fd] border border-[#649bd4]/30'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05] border border-transparent'
                  }`}
                >
                  <Icon size={15} className="shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Host Uplink Readout */}
        <div className="border-t border-white/[0.06] pt-3 px-2 space-y-2 text-[11px]">
          <div className="flex items-center justify-between">
            <span className="text-zinc-400">Host Uplink</span>
            <span className={`font-medium ${policy.uplinkEnabled ? 'text-emerald-400' : 'text-rose-400'}`}>
              {policy.uplinkEnabled ? 'Active' : 'Disabled'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-400">Speed Cap</span>
            <span className="font-mono text-zinc-200 tabular-nums">
              {formatBandwidthLabel(policy.bandwidthCapKbps)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-400">Firewall</span>
            <span className="font-mono text-zinc-200 capitalize">{policy.firewallMode}</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Workspace Top Bar */}
        <header className="h-12 bg-[#1b1b1f] border-b border-white/[0.07] px-5 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2 text-xs text-zinc-400 min-w-0">
            <span className="truncate">Host Bridge</span>
            <span aria-hidden="true">/</span>
            <span className="text-zinc-100 font-semibold truncate">{activeNavLabel}</span>
            {isSaving && (
              <span className="text-[11px] text-[#7eb3ed] font-mono ml-2">Applying...</span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void applyPolicyPatch({ uplinkEnabled: !policy.uplinkEnabled })}
              aria-pressed={!policy.uplinkEnabled}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                policy.uplinkEnabled
                  ? 'bg-emerald-500/12 hover:bg-emerald-500/20 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/18 hover:bg-rose-500/25 border-rose-500/35 text-rose-200'
              }`}
            >
              <Power size={13} />
              <span>{policy.uplinkEnabled ? 'Uplink Enabled' : 'Kill Switch Active'}</span>
            </button>

            <button
              type="button"
              onClick={handleRunSpeedTest}
              disabled={speedTestLoading || !policy.uplinkEnabled}
              className="px-3 py-1.5 rounded-lg bg-[#649bd4] hover:bg-[#77ace2] disabled:opacity-50 text-zinc-950 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Gauge size={13} />
              <span>{speedTestLoading ? 'Testing...' : 'Speed Test'}</span>
            </button>
          </div>
        </header>

        {/* Module Viewport */}
        <main className="flex-1 overflow-y-auto p-4 space-y-4 select-text">
          {activeTab === 'overview' && (
            <>
              {/* 4-Column KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-[#1b1b1f] border border-white/[0.07] rounded-xl p-3.5 space-y-1">
                  <span className="block text-xs text-zinc-400 whitespace-nowrap">Live Throughput</span>
                  <div className="text-xl font-bold text-zinc-100 font-mono tabular-nums">
                    {stats.currentRxKbps.toFixed(1)} KB/s
                  </div>
                  <p className="text-[11px] text-zinc-400 font-mono tabular-nums truncate">
                    TX {stats.currentTxKbps.toFixed(1)} KB/s · Peak {stats.peakRxKbps.toFixed(1)} KB/s
                  </p>
                </div>

                <div className="bg-[#1b1b1f] border border-white/[0.07] rounded-xl p-3.5 space-y-1">
                  <span className="block text-xs text-zinc-400 whitespace-nowrap">Session Data Transfer</span>
                  <div className="text-xl font-bold text-zinc-100 font-mono tabular-nums">
                    {formatBytes(totalUsedBytes)}
                  </div>
                  <p className="text-[11px] text-zinc-400 font-mono tabular-nums truncate">
                    Down {formatBytes(stats.bytesIn)} · Up {formatBytes(stats.bytesOut)}
                  </p>
                </div>

                <div className="bg-[#1b1b1f] border border-white/[0.07] rounded-xl p-3.5 space-y-1">
                  <span className="block text-xs text-zinc-400 whitespace-nowrap">Host Latency</span>
                  <div className="text-xl font-bold text-zinc-100 font-mono tabular-nums">
                    {stats.avgLatencyMs || netStatus.latencyMs || 0} ms
                  </div>
                  <p className="text-[11px] text-zinc-400 font-mono truncate">
                    Target {netStatus.probeTarget}
                  </p>
                </div>

                <div className="bg-[#1b1b1f] border border-white/[0.07] rounded-xl p-3.5 space-y-1">
                  <span className="block text-xs text-zinc-400 whitespace-nowrap">Security Enforcement</span>
                  <div className="text-xl font-bold text-zinc-100 font-mono tabular-nums">
                    {stats.blockedRequests} blocked
                  </div>
                  <p className="text-[11px] text-zinc-400 font-mono tabular-nums truncate">
                    {stats.totalRequests} total · {stats.throttledRequests} paced
                  </p>
                </div>
              </div>

              {/* Real-Time RX / TX Throughput Chart */}
              <section className="bg-[#1b1b1f] border border-white/[0.07] rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-100">
                      Real-Time Throughput Monitor (48s Window)
                    </h2>
                    <p className="text-xs text-zinc-400">
                      Live host uplink RX / TX traffic across Chromium, Terminal, and Speed Benchmarks
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-300 shrink-0">
                    <span className="flex items-center gap-1.5 whitespace-nowrap">
                      <span className="w-2.5 h-0.5 bg-[#7eb3ed] inline-block" /> Download (RX)
                    </span>
                    <span className="flex items-center gap-1.5 whitespace-nowrap">
                      <span className="w-2.5 h-0.5 bg-emerald-400 inline-block" /> Upload (TX)
                    </span>
                    <button
                      type="button"
                      onClick={handleResetStats}
                      className="px-2.5 py-1 rounded-md bg-[#27272c] hover:bg-[#323238] border border-white/[0.08] text-zinc-200 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Reset Counters
                    </button>
                  </div>
                </div>

                <div className="bg-[#141416] border border-white/[0.06] rounded-lg p-2.5">
                  <svg viewBox="0 0 600 150" className="w-full h-32 overflow-visible">
                    {[35, 70, 105].map(y => (
                      <line
                        key={y}
                        x1="0"
                        y1={y}
                        x2="600"
                        y2={y}
                        stroke="rgba(255,255,255,0.06)"
                        strokeDasharray="3 3"
                      />
                    ))}

                    {policy.bandwidthCapKbps > 0 && policy.bandwidthCapKbps <= chartMaxKbps && (
                      <line
                        x1="0"
                        y1={140 - (policy.bandwidthCapKbps / chartMaxKbps) * 130}
                        x2="600"
                        y2={140 - (policy.bandwidthCapKbps / chartMaxKbps) * 130}
                        stroke="#f59e0b"
                        strokeWidth="1.2"
                        strokeDasharray="5 4"
                      />
                    )}

                    {rxAreaPath && <path d={rxAreaPath} fill="rgba(100, 155, 212, 0.16)" />}
                    {rxPolyline && (
                      <polyline
                        fill="none"
                        stroke="#7eb3ed"
                        strokeWidth="2"
                        strokeLinejoin="round"
                        points={rxPolyline}
                      />
                    )}
                    {txPolyline && (
                      <polyline
                        fill="none"
                        stroke="#4ade80"
                        strokeWidth="1.5"
                        strokeLinejoin="round"
                        points={txPolyline}
                      />
                    )}
                  </svg>
                  <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500 pt-1 tabular-nums">
                    <span>-48s</span>
                    <span>Scale max: {chartMaxKbps} KB/s</span>
                    <span>Live</span>
                  </div>
                </div>
              </section>

              {/* Speed Throttling & Data Quota Controls */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                <section className="bg-[#1b1b1f] border border-white/[0.07] rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-zinc-100">Bandwidth Speed Limiter</h2>
                      <p className="text-xs text-zinc-400">
                        Actively throttles outbound host downloads in real time
                      </p>
                    </div>
                    <span className="text-xs font-mono font-semibold text-[#7eb3ed] tabular-nums whitespace-nowrap">
                      {formatBandwidthLabel(policy.bandwidthCapKbps)}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {bandwidthPresets.map(preset => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => void applyPolicyPatch({ bandwidthCapKbps: preset.value })}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          policy.bandwidthCapKbps === preset.value
                            ? 'bg-[#649bd4] text-zinc-950 font-semibold'
                            : 'bg-[#27272c] hover:bg-[#323238] text-zinc-300 border border-white/[0.06]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono">
                      <span>Fine Limit (0 = Unlimited)</span>
                      <span className="tabular-nums">{policy.bandwidthCapKbps} KB/s</span>
                    </div>
                    <input
                      type="range"
                      aria-label="Bandwidth limit KB per second"
                      min={0}
                      max={10240}
                      step={64}
                      value={Math.min(10240, policy.bandwidthCapKbps)}
                      onChange={e =>
                        void applyPolicyPatch({ bandwidthCapKbps: Number(e.target.value) })
                      }
                      className="w-full accent-[#649bd4] h-1.5 bg-[#2e2e34] rounded-lg cursor-pointer"
                    />
                  </div>
                </section>

                <section className="bg-[#1b1b1f] border border-white/[0.07] rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-zinc-100">Session Data Quota Guard</h2>
                      <p className="text-xs text-zinc-400">
                        Automatically pauses new requests if session data exceeds cap
                      </p>
                    </div>
                    <span className="text-xs font-mono font-semibold text-zinc-200 tabular-nums">
                      {policy.dailyDataQuotaMb === 0 ? 'Unlimited' : `${policy.dailyDataQuotaMb} MB`}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {quotaPresets.map(preset => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => void applyPolicyPatch({ dailyDataQuotaMb: preset.value })}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          policy.dailyDataQuotaMb === preset.value
                            ? 'bg-[#649bd4] text-zinc-950 font-semibold'
                            : 'bg-[#27272c] hover:bg-[#323238] text-zinc-300 border border-white/[0.06]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 tabular-nums">
                      <span>Used: {formatBytes(totalUsedBytes)}</span>
                      <span>{policy.dailyDataQuotaMb > 0 ? `${quotaPct}% of cap` : 'No cap active'}</span>
                    </div>
                    <div className="h-2 w-full bg-[#141416] border border-white/[0.06] rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-200 ${
                          quotaPct >= 90 ? 'bg-rose-500' : quotaPct >= 70 ? 'bg-amber-400' : 'bg-[#649bd4]'
                        }`}
                        style={{ width: `${policy.dailyDataQuotaMb > 0 ? quotaPct : 4}%` }}
                      />
                    </div>
                  </div>
                </section>
              </div>
            </>
          )}

          {activeTab === 'firewall' && (
            <div className="space-y-5">
              {/* Firewall Mode & HTTPS-Only */}
              <section className="bg-[#1b1b1f] border border-white/[0.07] rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-100">Host Firewall & Protocol Policy</h2>
                    <p className="text-xs text-zinc-400">
                      Controls outbound protocol filtering, redirect boundaries, and domain rules
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void applyPolicyPatch({ httpsOnly: !policy.httpsOnly })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                      policy.httpsOnly
                        ? 'bg-[#649bd4]/20 border-[#649bd4]/40 text-[#93c5fd]'
                        : 'bg-[#27272c] border-white/[0.08] text-zinc-300'
                    }`}
                  >
                    <Lock size={12} />
                    <span>HTTPS-Only: {policy.httpsOnly ? 'On' : 'Off'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {(
                    [
                      {
                        mode: 'strict' as FirewallMode,
                        title: 'Strict Firewall',
                        desc: 'Requires HTTPS, blocks cross-domain redirects, and enforces domain rules.',
                      },
                      {
                        mode: 'balanced' as FirewallMode,
                        title: 'Balanced Guard',
                        desc: 'Enforces domain blocklist, speed limits, and private network isolation.',
                      },
                      {
                        mode: 'audit' as FirewallMode,
                        title: 'Audit Logging',
                        desc: 'Logs every outbound connection while bypassing custom domain blocks.',
                      },
                    ]
                  ).map(opt => {
                    const active = policy.firewallMode === opt.mode;
                    return (
                      <button
                        key={opt.mode}
                        type="button"
                        onClick={() => void applyPolicyPatch({ firewallMode: opt.mode })}
                        className={`p-3.5 rounded-xl text-left border transition-colors cursor-pointer space-y-1 ${
                          active
                            ? 'bg-[#649bd4]/15 border-[#649bd4]/45 text-zinc-100'
                            : 'bg-[#141416] border-white/[0.06] text-zinc-300 hover:bg-white/[0.03]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold">{opt.title}</span>
                          {active && <Check size={14} className="text-[#7eb3ed]" />}
                        </div>
                        <p className="text-[11px] text-zinc-400 leading-relaxed">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Built-in Always-On Safeguards */}
              <section className="bg-[#1b1b1f] border border-white/[0.07] rounded-xl p-5 space-y-3">
                <h2 className="text-sm font-semibold text-zinc-100">Core Host Safeguards</h2>
                <div className="divide-y divide-white/[0.06] text-xs">
                  {[
                    {
                      name: 'Private & Loopback Network Isolation',
                      detail: 'Blocks outbound access to local subnets, link-local ranges, and host loopback services.',
                    },
                    {
                      name: 'DNS Rebinding & Redirect Verification',
                      detail: 'Validates resolved public IP addresses on initial lookup and every redirect hop.',
                    },
                    {
                      name: 'Safe Document & Script Filtering',
                      detail: 'Strips executable scripts and unsafe links before displaying remote web content.',
                    },
                  ].map(guard => (
                    <div key={guard.name} className="py-2.5 flex items-center justify-between gap-4">
                      <div>
                        <div className="font-medium text-zinc-200">{guard.name}</div>
                        <div className="text-[11px] text-zinc-400">{guard.detail}</div>
                      </div>
                      <span className="text-[11px] font-medium text-emerald-400 shrink-0 whitespace-nowrap flex items-center gap-1">
                        <Check size={12} /> Active
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Domain Blocklist Manager */}
              <section className="bg-[#1b1b1f] border border-white/[0.07] rounded-xl p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-zinc-100">Custom Domain Blocklist</h2>
                  <p className="text-xs text-zinc-400">
                    Requests to listed domains and subdomains are immediately blocked across Chromium and Terminal
                  </p>
                </div>

                <form onSubmit={handleAddBlockedDomain} className="flex gap-2">
                  <input
                    type="text"
                    aria-label="Domain to block"
                    value={domainInput}
                    onChange={e => setDomainInput(e.target.value)}
                    placeholder="Enter domain to block (e.g. tracker.example.com)"
                    className="flex-1 bg-[#141416] border border-white/[0.08] focus:border-[#7eb3ed]/60 rounded-lg px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#649bd4] hover:bg-[#77ace2] text-zinc-950 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus size={14} />
                    <span>Block Domain</span>
                  </button>
                </form>

                {domainError && (
                  <p className="text-xs text-rose-400 flex items-center gap-1.5">
                    <AlertTriangle size={13} />
                    <span>{domainError}</span>
                  </p>
                )}

                <div className="divide-y divide-white/[0.06] border border-white/[0.06] rounded-lg bg-[#141416]">
                  {policy.blockedDomains.length === 0 ? (
                    <div className="p-4 text-xs text-zinc-400">
                      No custom domains blocked. Add a hostname above to enforce a rule.
                    </div>
                  ) : (
                    policy.blockedDomains.map(dom => (
                      <div key={dom} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                        <span className="font-mono text-zinc-200">{dom}</span>
                        <button
                          type="button"
                          onClick={() => void handleRemoveBlockedDomain(dom)}
                          className="text-zinc-400 hover:text-rose-400 flex items-center gap-1 text-[11px] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Trash2 size={12} />
                          <span>Remove</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          )}

          {activeTab === 'speedtest' && (
            <div className="space-y-5">
              <section className="bg-[#1b1b1f] border border-white/[0.07] rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-semibold text-zinc-100">
                      Live Host Connection Speed Benchmark
                    </h2>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Measures real throughput, DNS resolution, ping, and jitter using the active host uplink and speed limiter
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRunSpeedTest}
                    disabled={speedTestLoading || !policy.uplinkEnabled}
                    className="px-4 py-2 rounded-lg bg-[#649bd4] hover:bg-[#77ace2] disabled:opacity-50 text-zinc-950 font-semibold text-xs flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RefreshCw size={14} className={speedTestLoading ? 'animate-spin' : ''} />
                    <span>{speedTestLoading ? 'Running Benchmark...' : 'Run Live Speed Test'}</span>
                  </button>
                </div>

                {speedTestResult && !speedTestResult.ok && (
                  <div className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200">
                    {speedTestResult.error}
                  </div>
                )}

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="bg-[#141416] border border-white/[0.06] rounded-xl p-4 space-y-1">
                    <span className="text-xs text-zinc-400">Download Speed</span>
                    <div className="text-2xl font-bold text-[#7eb3ed] font-mono tabular-nums">
                      {speedTestResult?.ok ? `${speedTestResult.downloadMbps} Mbps` : '—'}
                    </div>
                    <p className="text-[11px] text-zinc-400 font-mono tabular-nums">
                      {speedTestResult?.ok ? `${speedTestResult.downloadKbps} KB/s` : 'Run test to measure'}
                    </p>
                  </div>

                  <div className="bg-[#141416] border border-white/[0.06] rounded-xl p-4 space-y-1">
                    <span className="text-xs text-zinc-400">Ping Latency</span>
                    <div className="text-2xl font-bold text-zinc-100 font-mono tabular-nums">
                      {speedTestResult?.ok ? `${speedTestResult.pingMs} ms` : '—'}
                    </div>
                    <p className="text-[11px] text-zinc-400 font-mono tabular-nums">
                      Jitter: {speedTestResult?.ok ? `${speedTestResult.jitterMs} ms` : '—'}
                    </p>
                  </div>

                  <div className="bg-[#141416] border border-white/[0.06] rounded-xl p-4 space-y-1">
                    <span className="text-xs text-zinc-400">DNS Lookup</span>
                    <div className="text-2xl font-bold text-zinc-100 font-mono tabular-nums">
                      {speedTestResult?.ok ? `${speedTestResult.dnsMs} ms` : '—'}
                    </div>
                    <p className="text-[11px] text-zinc-400 font-mono truncate">
                      Resolver: {policy.dnsMode}
                    </p>
                  </div>

                  <div className="bg-[#141416] border border-white/[0.06] rounded-xl p-4 space-y-1">
                    <span className="text-xs text-zinc-400">Speed Limit State</span>
                    <div className="text-2xl font-bold text-zinc-100 font-mono tabular-nums">
                      {policy.bandwidthCapKbps > 0 ? formatBandwidthLabel(policy.bandwidthCapKbps) : 'Uncapped'}
                    </div>
                    <p className="text-[11px] text-zinc-400 font-mono tabular-nums">
                      {speedTestResult?.ok
                        ? `${formatBytes(speedTestResult.bytesTransferred || 0)} in ${speedTestResult.elapsedMs}ms`
                        : 'Live host route'}
                    </p>
                  </div>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'diagnostics' && (
            <div className="space-y-5">
              {/* DNS Resolver Selection */}
              <section className="bg-[#1b1b1f] border border-white/[0.07] rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-100">DNS Resolver Configuration</h2>
                    <p className="text-xs text-zinc-400">
                      Host system resolvers: {dnsServers.length ? dnsServers.join(', ') : 'Auto'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'host' as DnsResolverMode, label: 'Host System DNS' },
                      { id: 'cloudflare' as DnsResolverMode, label: 'Cloudflare 1.1.1.1 DoH' },
                      { id: 'quad9' as DnsResolverMode, label: 'Quad9 9.9.9.9 DoH' },
                      { id: 'google' as DnsResolverMode, label: 'Google 8.8.8.8 DoH' },
                    ]
                  ).map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => void applyPolicyPatch({ dnsMode: opt.id })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        policy.dnsMode === opt.id
                          ? 'bg-[#649bd4] text-zinc-950 font-semibold'
                          : 'bg-[#27272c] hover:bg-[#323238] text-zinc-300 border border-white/[0.06]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Host Probe Utility */}
              <section className="bg-[#1b1b1f] border border-white/[0.07] rounded-xl p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-zinc-100">Host Diagnostic Probe</h2>
                  <p className="text-xs text-zinc-400">
                    Inspect DNS A/AAAA records, TCP port latency (80/443), and HTTP server headers
                  </p>
                </div>

                <form onSubmit={handleRunProbe} className="flex gap-2">
                  <input
                    type="text"
                    aria-label="Diagnostic target hostname"
                    value={probeHost}
                    onChange={e => setProbeHost(e.target.value)}
                    placeholder="Enter public hostname (e.g. archlinux.org)"
                    className="flex-1 bg-[#141416] border border-white/[0.08] focus:border-[#7eb3ed]/60 rounded-lg px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={probeLoading}
                    className="px-4 py-2 rounded-lg bg-[#649bd4] hover:bg-[#77ace2] text-zinc-950 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {probeLoading ? 'Probing...' : 'Probe Host'}
                  </button>
                </form>

                {probeResult && (
                  <div className="bg-[#141416] border border-white/[0.06] rounded-lg p-4 text-xs space-y-2 font-mono">
                    {!probeResult.ok ? (
                      <div className="text-rose-400">{probeResult.error}</div>
                    ) : (
                      <>
                        <div className="flex flex-wrap justify-between gap-2 text-zinc-200">
                          <span>Target: {probeResult.host}</span>
                          <span className="text-[#7eb3ed]">
                            {probeResult.resolver} ({probeResult.dnsMs}ms)
                          </span>
                        </div>
                        <div className="text-zinc-400">
                          IPv4 (A): {probeResult.a?.length ? probeResult.a.join(', ') : 'none'}
                        </div>
                        <div className="text-zinc-400">
                          IPv6 (AAAA): {probeResult.aaaa?.length ? probeResult.aaaa.join(', ') : 'none'}
                        </div>
                        <div className="text-zinc-300 tabular-nums pt-1">
                          TCP 443: {probeResult.ports?.https443Ms !== null ? `${probeResult.ports?.https443Ms}ms` : 'closed'} ·
                          TCP 80: {probeResult.ports?.http80Ms !== null ? `${probeResult.ports?.http80Ms}ms` : 'closed'} ·
                          HTTP: {probeResult.httpStatus || 'N/A'} {probeResult.serverHeader ? `(${probeResult.serverHeader})` : ''}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </section>

              {/* Host Network Interfaces Table */}
              <section className="bg-[#1b1b1f] border border-white/[0.07] rounded-xl p-5 space-y-3">
                <h2 className="text-sm font-semibold text-zinc-100">Detected Host Interfaces</h2>
                <div className="overflow-x-auto border border-white/[0.06] rounded-lg">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#141416] text-zinc-400 border-b border-white/[0.06]">
                      <tr>
                        <th className="px-3.5 py-2 font-medium">Interface</th>
                        <th className="px-3.5 py-2 font-medium">Family</th>
                        <th className="px-3.5 py-2 font-medium">Address / CIDR</th>
                        <th className="px-3.5 py-2 font-medium text-right">Scope</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05] font-mono tabular-nums">
                      {interfaces.map((iface, i) => (
                        <tr key={`${iface.name}-${iface.address}-${i}`} className="hover:bg-white/[0.02]">
                          <td className="px-3.5 py-2 text-zinc-100 flex items-center gap-2">
                            <Globe size={12} className="text-[#7eb3ed]" />
                            {iface.name}
                          </td>
                          <td className="px-3.5 py-2 text-zinc-400">{iface.family}</td>
                          <td className="px-3.5 py-2 text-zinc-200">{iface.cidr || iface.address}</td>
                          <td className="px-3.5 py-2 text-right text-zinc-400">
                            {iface.internal ? 'Loopback' : 'Host Uplink'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'ledger' && (
            <section className="bg-[#1b1b1f] border border-white/[0.07] rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 bg-[#141416] p-1 rounded-lg border border-white/[0.06]">
                  {(['ALL', 'ALLOWED', 'THROTTLED', 'BLOCKED'] as const).map(f => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setLedgerFilter(f)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        ledgerFilter === f
                          ? 'bg-[#27272c] text-zinc-100'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {f === 'ALL' ? 'All Events' : f[0] + f.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                    <input
                      type="text"
                      aria-label="Filter traffic ledger"
                      value={ledgerSearch}
                      onChange={e => setLedgerSearch(e.target.value)}
                      placeholder="Filter host or tool..."
                      className="bg-[#141416] border border-white/[0.08] rounded-lg pl-8 pr-3 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none w-52"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleResetStats}
                    className="px-3 py-1.5 rounded-lg bg-[#27272c] hover:bg-[#323238] border border-white/[0.08] text-xs text-zinc-200 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Clear Ledger
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto border border-white/[0.06] rounded-lg bg-[#141416]">
                {filteredLedger.length === 0 ? (
                  <div className="p-8 text-center text-xs text-zinc-400 space-y-1">
                    <p>No matching network events recorded yet.</p>
                    <p className="text-zinc-500">
                      Browse in Chromium, run a Speed Test, or execute curl/ping in Terminal to inspect live traffic.
                    </p>
                  </div>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/[0.06] text-zinc-400">
                      <tr>
                        <th className="px-2.5 py-2 font-medium whitespace-nowrap">Time</th>
                        <th className="px-2.5 py-2 font-medium whitespace-nowrap">Source</th>
                        <th className="px-2.5 py-2 font-medium whitespace-nowrap">Method</th>
                        <th className="px-2.5 py-2 font-medium">Target</th>
                        <th className="px-2.5 py-2 font-medium whitespace-nowrap">Action</th>
                        <th className="px-2.5 py-2 font-medium text-right whitespace-nowrap">Size</th>
                        <th className="px-2.5 py-2 font-medium text-right whitespace-nowrap">Latency</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05] font-mono tabular-nums">
                      {filteredLedger.map(entry => (
                        <tr key={entry.id} className="hover:bg-white/[0.02]">
                          <td className="px-2.5 py-2 text-zinc-400 whitespace-nowrap">{entry.timestamp}</td>
                          <td className="px-2.5 py-2 text-zinc-200 capitalize whitespace-nowrap">{entry.tool}</td>
                          <td className="px-2.5 py-2 text-[#7eb3ed] whitespace-nowrap">{entry.method}</td>
                          <td className="px-2.5 py-2 text-zinc-200 max-w-[200px] truncate" title={entry.reason || entry.target}>
                            {entry.target}
                          </td>
                          <td
                            className={`px-2.5 py-2 font-semibold whitespace-nowrap ${
                              entry.action === 'BLOCKED'
                                ? 'text-rose-400'
                                : entry.action === 'THROTTLED'
                                ? 'text-amber-300'
                                : 'text-emerald-400'
                            }`}
                          >
                            {entry.action}
                          </td>
                          <td className="px-2.5 py-2 text-right text-zinc-300 whitespace-nowrap">{formatBytes(entry.bytes)}</td>
                          <td className="px-2.5 py-2 text-right text-zinc-300 whitespace-nowrap">{entry.latencyMs}ms</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
};
