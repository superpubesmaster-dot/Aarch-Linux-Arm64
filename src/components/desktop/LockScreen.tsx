import React, { useState } from 'react';
import { ArrowRight, User, Lock, Power } from 'lucide-react';
import { sound } from '../../utils/audio';

interface LockScreenProps {
  isLocked: boolean;
  onUnlock: () => void;
  onPowerDialog: () => void;
}

export const LockScreen: React.FC<LockScreenProps> = ({ isLocked, onUnlock, onPowerDialog }) => {
  const [password, setPassword] = useState('');
  const [selectedSession, setSelectedSession] = useState('Plasma 6.2 (Wayland)');

  if (!isLocked) return null;

  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sound.playStartup();
    onUnlock();
    setPassword('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#121214] flex flex-col justify-between items-center p-8 select-none text-zinc-100 overflow-hidden">
      {/* Top Header: SDDM info & Power button */}
      <div className="w-full flex items-center justify-between z-10">
        <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>SDDM 0.20.0 • archlinux-arm (aarch64)</span>
        </div>

        <button
          onClick={() => {
            sound.playClick();
            onPowerDialog();
          }}
          className="p-2.5 rounded-xl bg-[#1e1e22] hover:bg-[#2a2a30] text-zinc-400 hover:text-white border border-white/[0.08] transition-colors"
          title="Power Options"
        >
          <Power size={18} />
        </button>
      </div>

      {/* Center: Time, Avatar, and Login form */}
      <div className="flex flex-col items-center gap-6 z-10 -mt-8 max-w-sm w-full">
        <div className="text-center">
          <h1 className="text-6xl font-light tracking-tight text-zinc-100 font-sans">{timeStr}</h1>
          <p className="text-sm text-zinc-400 mt-1">{dateStr}</p>
        </div>

        <div className="flex flex-col items-center gap-3">
          <div className="w-24 h-24 rounded-full bg-[#242429] border border-white/[0.12] flex items-center justify-center text-[#7eb3ed] shadow-lg">
            <User size={42} />
          </div>

          <div className="text-center">
            <h2 className="text-xl font-semibold tracking-wide text-zinc-100">alarm</h2>
            <p className="text-xs text-zinc-400 font-mono">Arch Linux ARM User (aarch64)</p>
          </div>
        </div>

        <form onSubmit={handleUnlockSubmit} className="w-full flex flex-col gap-3">
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="password"
              autoFocus
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter password (or press Enter)"
              className="w-full bg-[#1e1e22] border border-white/[0.1] focus:border-[#7eb3ed]/60 rounded-xl pl-10 pr-12 py-3 text-sm text-white placeholder-zinc-500 focus:outline-none transition-colors"
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-[#649bd4] hover:bg-[#77ace2] text-zinc-950 font-bold transition-colors cursor-pointer"
              title="Unlock session"
            >
              <ArrowRight size={16} />
            </button>
          </div>

          <div className="flex items-center justify-between text-xs text-zinc-400 px-1">
            <span>Session:</span>
            <select
              value={selectedSession}
              onChange={e => setSelectedSession(e.target.value)}
              className="bg-[#1e1e22] border border-white/[0.08] rounded-lg px-2.5 py-1 text-zinc-200 text-xs focus:outline-none focus:border-[#7eb3ed]/60"
            >
              <option value="Plasma 6.2 (Wayland)">Plasma 6.2 (Wayland)</option>
              <option value="Arch ARM Minimal">Arch ARM Minimal</option>
              <option value="Hyprland (ARM64)">Hyprland (ARM64)</option>
            </select>
          </div>
        </form>
      </div>

      <div className="text-center text-xs text-zinc-600 font-mono z-10">
        Linux 6.12.4-arch1-arm64 • Broadcom BCM2712 8x Cortex-A76
      </div>
    </div>
  );
};
