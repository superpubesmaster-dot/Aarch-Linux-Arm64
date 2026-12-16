import React, { useState } from 'react';
import {
  Wifi,
  WifiOff,
  Volume2,
  VolumeX,
  Check,
  RefreshCw,
  Sliders,
  Radio,
  Globe,
  Server,
  ShieldCheck,
  Power,
} from 'lucide-react';
import { sound } from '../../utils/audio';
import { hostNetwork, useHostNetworkStatus } from '../../system/hostNetwork';

interface AudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  volume: number;
  isMuted: boolean;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
}

export const AudioModal: React.FC<AudioModalProps> = ({
  isOpen,
  onClose,
  volume,
  isMuted,
  onVolumeChange,
  onToggleMute,
}) => {
  if (!isOpen) return null;

  return (
    <div onClick={onClose} className="fixed inset-0 bottom-11 z-40 bg-black/20 select-none">
      <div
        onClick={e => e.stopPropagation()}
        className="absolute bottom-3 right-24 w-72 bg-[#1e1e22] border border-white/[0.1] rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.75)] p-4 flex flex-col gap-3 animate-in fade-in duration-150"
      >
        <div className="flex items-center justify-between pb-2 border-b border-white/[0.07]">
          <div className="flex items-center gap-2">
            <Sliders size={16} className="text-[#7eb3ed]" />
            <span className="text-xs font-semibold text-zinc-200">Audio Volume (PipeWire)</span>
          </div>
          <span className="text-xs font-mono text-zinc-300 font-semibold">{isMuted ? 'Muted' : `${volume}%`}</span>
        </div>

        <div className="flex items-center gap-3 py-1">
          <button
            onClick={() => {
              sound.playClick();
              onToggleMute();
            }}
            className="p-2 rounded-xl bg-[#27272c] border border-white/[0.06] hover:bg-[#323238] text-zinc-200 transition-colors"
          >
            {isMuted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>

          <input
            type="range"
            min="0"
            max="100"
            value={isMuted ? 0 : volume}
            onChange={e => {
              const val = parseInt(e.target.value, 10);
              onVolumeChange(val);
              if (val % 20 === 0) sound.playClick();
            }}
            className="flex-1 accent-[#649bd4] h-1.5 bg-[#2e2e34] rounded-lg cursor-pointer"
          />
        </div>

        <div className="bg-[#18181b] border border-white/[0.06] rounded-xl p-2.5 flex flex-col gap-1 text-[11px]">
          <span className="text-zinc-400 font-medium">Output Device:</span>
          <div className="flex items-center gap-2 text-zinc-200 font-medium">
            <Radio size={12} className="text-emerald-400" />
            <span>BCM2712 HDMI Audio / 3.5mm Analog</span>
          </div>
          <span className="text-[10px] text-zinc-500 font-mono">Backend: PipeWire 1.2.6 (ALSA/JACK)</span>
        </div>
      </div>
    </div>
  );
};

interface WifiModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenNetworkSuite?: () => void;
}

export const WifiModal: React.FC<WifiModalProps> = ({ isOpen, onClose, onOpenNetworkSuite }) => {
  const netStatus = useHostNetworkStatus();

  if (!isOpen) return null;

  const externalInterfaces = netStatus.interfaces.filter(i => !i.internal);
  const displayedInterfaces =
    externalInterfaces.length > 0 ? externalInterfaces : netStatus.interfaces;

  const handleRefresh = () => {
    sound.playClick();
    void hostNetwork.refreshStatus();
  };

  return (
    <div onClick={onClose} className="fixed inset-0 bottom-11 z-40 bg-black/20 select-none">
      <div
        onClick={e => e.stopPropagation()}
        className="absolute bottom-3 right-16 w-84 bg-[#1e1e22] border border-white/[0.1] rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.75)] p-4 flex flex-col gap-3 animate-in fade-in duration-150"
      >
        <div className="flex items-center justify-between pb-2 border-b border-white/[0.07]">
          <div className="flex items-center gap-2">
            {netStatus.online ? (
              <Wifi size={16} className="text-emerald-400" />
            ) : (
              <WifiOff size={16} className="text-rose-400" />
            )}
            <span className="text-xs font-semibold text-zinc-200">Host Network Bridge</span>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            title="Test host connection"
            aria-label="Test host connection"
            className="p-1 rounded-lg hover:bg-white/[0.08] text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <RefreshCw size={13} className={netStatus.checking ? 'animate-spin text-[#7eb3ed]' : ''} />
          </button>
        </div>

        <div className="bg-[#25252b] border border-white/[0.06] rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
          <div className="flex flex-col min-w-0">
            <span className="text-[10px] text-zinc-400 font-mono">
              Uplink ({netStatus.primaryInterface})
            </span>
            <span className="font-semibold text-zinc-100 truncate">
              {netStatus.bridgeMode}
            </span>
            <span className="text-[10px] text-zinc-400 font-mono truncate tabular-nums">
              {netStatus.primaryAddress}
              {netStatus.latencyMs !== null ? ` • ${netStatus.latencyMs}ms (${netStatus.probeTarget})` : ''}
            </span>
          </div>
          <span
            className={`px-2 py-0.5 rounded-md text-[10px] font-medium border shrink-0 whitespace-nowrap ${
              netStatus.online
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25'
                : 'bg-rose-500/15 text-rose-300 border-rose-500/25'
            }`}
          >
            {netStatus.checking ? 'Checking' : netStatus.online ? 'Connected' : 'Offline'}
          </span>
        </div>

        {netStatus.dnsServers.length > 0 && (
          <div className="bg-[#18181b] border border-white/[0.06] rounded-xl px-2.5 py-2 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-1.5 text-zinc-400">
              <Server size={12} className="text-[#7eb3ed]" />
              <span>DNS Resolvers</span>
            </div>
            <span className="font-mono text-zinc-200 text-[10px] truncate max-w-[170px]">
              {netStatus.dnsServers.join(', ')}
            </span>
          </div>
        )}

        <div className="flex flex-col gap-1 max-h-48 overflow-y-auto">
          <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider px-1">
            Host Network Interfaces
          </span>
          {displayedInterfaces.length === 0 ? (
            <div className="p-2.5 rounded-xl bg-[#18181b] text-[11px] text-zinc-400">
              Using browser/host uplink transport.
            </div>
          ) : (
            displayedInterfaces.map((iface, idx) => (
              <div
                key={`${iface.name}-${iface.address}-${idx}`}
                className="flex items-center justify-between p-2 rounded-xl bg-white/[0.04] border border-white/[0.05] text-zinc-200"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Globe size={13} className="text-[#7eb3ed] shrink-0" />
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-medium truncate">
                      {iface.name} <span className="text-[10px] text-zinc-400 font-mono">({iface.family})</span>
                    </span>
                    <span className="text-[10px] text-zinc-400 font-mono truncate">
                      {iface.cidr || iface.address}
                    </span>
                  </div>
                </div>
                <Check size={13} className="text-emerald-400 shrink-0" />
              </div>
            ))
          )}
        </div>

        {/* Speed Cap, Kill Switch & Full Network Suite Trigger */}
        <div className="pt-2 border-t border-white/[0.07] space-y-2">
          <div className="flex items-center justify-between text-[11px] text-zinc-400 px-1">
            <span>
              Cap:{' '}
              <span className="text-zinc-200 font-mono">
                {netStatus.policy.bandwidthCapKbps > 0
                  ? `${netStatus.policy.bandwidthCapKbps} KB/s`
                  : 'Unlimited'}
              </span>
            </span>
            <span>
              Firewall:{' '}
              <span className="text-zinc-200 font-mono capitalize">
                {netStatus.policy.firewallMode}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                void hostNetwork.updatePolicy({ uplinkEnabled: !netStatus.policy.uplinkEnabled });
              }}
              className={`px-2.5 py-2 rounded-xl text-[11px] font-medium border flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                netStatus.policy.uplinkEnabled
                  ? 'bg-[#27272c] hover:bg-[#323238] border-white/[0.08] text-zinc-200'
                  : 'bg-rose-500/20 hover:bg-rose-500/30 border-rose-500/35 text-rose-200'
              }`}
            >
              <Power size={12} />
              <span>{netStatus.policy.uplinkEnabled ? 'Pause' : 'Resume'}</span>
            </button>

            {onOpenNetworkSuite && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onClose();
                  onOpenNetworkSuite();
                }}
                className="flex-1 px-3 py-2 rounded-xl bg-[#649bd4] hover:bg-[#77ace2] text-zinc-950 font-semibold text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck size={13} />
                <span>Open Network Suite</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
