import React, { useState } from 'react';
import {
  Sliders,
  Wallpaper,
  Monitor,
  Volume2,
  User,
  Info,
  Shield,
  RotateCcw,
  Sparkles,
  Check,
  Palette,
} from 'lucide-react';
import { WallpaperId, WALLPAPERS } from '../desktop/ArchWallpaper';
import { ArchLogo } from '../desktop/ArchIcons';
import { GpuPowerProfile } from '../../types/system';
import { processManager } from '../../system/process';
import { sound } from '../../utils/audio';

interface SettingsAppProps {
  currentWallpaper: WallpaperId;
  onSelectWallpaper: (wp: WallpaperId) => void;
  soundEnabled: boolean;
  onToggleSound: (enabled: boolean) => void;
  onResetSystem: () => void;
}

export const SettingsApp: React.FC<SettingsAppProps> = ({
  currentWallpaper,
  onSelectWallpaper,
  soundEnabled,
  onToggleSound,
  onResetSystem,
}) => {
  const [activeSection, setActiveSection] = useState<'wallpaper' | 'display' | 'sound' | 'user' | 'about'>('wallpaper');
  const [accentColor, setAccentColor] = useState('Material Slate (#649bd4)');
  const [scale, setScale] = useState('100%');
  const [gpuProfile, setGpuProfile] = useState<GpuPowerProfile>(() =>
    processManager.getGpuPowerProfile()
  );
  const [gameMode, setGameMode] = useState(() => processManager.isGameModeActive());

  const sections = [
    { id: 'wallpaper', label: 'Wallpaper & Theme', icon: Wallpaper },
    { id: 'display', label: 'Display & Wayland', icon: Monitor },
    { id: 'sound', label: 'Audio & Effects', icon: Volume2 },
    { id: 'user', label: 'Users & Accounts', icon: User },
    { id: 'about', label: 'About Arch ARM', icon: Info },
  ];

  return (
    <div className="flex-1 flex bg-[#18181b] text-zinc-100 select-none overflow-hidden">
      {/* Sidebar */}
      <div className="w-52 bg-[#141416] border-r border-white/[0.06] p-3 flex flex-col gap-1 shrink-0 overflow-y-auto">
        <div className="flex items-center gap-2 px-2 py-1.5 mb-2 text-[#7eb3ed] font-semibold text-xs">
          <Sliders size={16} />
          <span>System Settings</span>
        </div>

        {sections.map(s => {
          const Icon = s.icon;
          const isActive = activeSection === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                sound.playClick();
                setActiveSection(s.id as any);
              }}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-left transition-colors ${
                isActive
                  ? 'bg-white/10 text-zinc-100 border border-white/[0.08] font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05]'
              }`}
            >
              <Icon size={15} />
              <span>{s.label}</span>
            </button>
          );
        })}

        <div className="mt-auto p-2 border-t border-white/[0.06] text-[10px] text-zinc-500 font-mono">
          Plasma 6.2.4 Control<br />
          Arch Linux ARM aarch64
        </div>
      </div>

      {/* Main Settings Panel */}
      <div className="flex-1 p-6 overflow-y-auto bg-[#18181b]">
        {activeSection === 'wallpaper' && (
          <div className="space-y-6 max-w-2xl">
            <div>
              <h2 className="text-lg font-bold text-zinc-100">Desktop Wallpaper & Appearance</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Select your preferred Arch Linux ARM desktop artwork and matte style.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {WALLPAPERS.map(wp => {
                const isSelected = currentWallpaper === wp.id;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onSelectWallpaper(wp.id);
                    }}
                    className={`p-3 rounded-2xl border cursor-pointer transition-colors flex flex-col gap-2 text-left ${
                      isSelected
                        ? 'bg-[#222226] border-[#649bd4] ring-1 ring-[#649bd4]/40'
                        : 'bg-[#1e1e22] border-white/[0.07] hover:border-white/[0.14]'
                    }`}
                  >
                    <div
                      className="w-full h-24 rounded-xl flex items-center justify-center border border-white/[0.08]"
                      style={{ backgroundColor: wp.previewColor }}
                    >
                      <span className="text-xs font-semibold tracking-widest text-zinc-300 font-mono">ARCH ARM</span>
                    </div>

                    <div className="flex items-center justify-between text-xs font-medium w-full">
                      <span className={isSelected ? 'text-[#7eb3ed] font-semibold' : 'text-zinc-300'}>
                        {wp.name}
                      </span>
                      {isSelected && <Check size={14} className="text-[#7eb3ed]" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-white/[0.07] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-300">Accent Color:</span>
                <span className="text-[11px] font-mono text-zinc-400">{accentColor}</span>
              </div>
              <div className="flex items-center gap-2.5">
                {[
                  { name: 'Material Slate (#649bd4)', color: 'bg-[#649bd4]' },
                  { name: 'Sage Green', color: 'bg-emerald-600' },
                  { name: 'Muted Indigo', color: 'bg-indigo-500' },
                  { name: 'Warm Amber', color: 'bg-amber-500' },
                ].map(acc => (
                  <button
                    key={acc.name}
                    type="button"
                    aria-label={`Select accent color ${acc.name}`}
                    onClick={() => {
                      sound.playClick();
                      setAccentColor(acc.name);
                    }}
                    className={`w-7 h-7 rounded-full ${acc.color} flex items-center justify-center transition-transform hover:scale-105 ${
                      accentColor === acc.name ? 'ring-2 ring-zinc-100 ring-offset-2 ring-offset-[#18181b]' : ''
                    }`}
                  >
                    {accentColor === acc.name && <Check size={12} className="text-zinc-950" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeSection === 'display' && (
          <div className="space-y-6 max-w-2xl">
            <div>
              <h2 className="text-lg font-bold text-zinc-100">Display, GPU & Compositor</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Configured Wayland compositor, discrete PCIe GPU driver, and power governor.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#1e1e22] border border-white/[0.07] space-y-3 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-zinc-400">Compositor:</span>
                <span className="text-[#7eb3ed] font-mono font-semibold">KWin 6.2.4 (Wayland Native)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-400">Resolution:</span>
                <span className="text-zinc-100 font-mono">1920 × 1080 (16:9)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-400">Refresh Rate:</span>
                <span className="text-zinc-100 font-mono">144.00 Hz (Adaptive-Sync)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-400">Discrete GPU:</span>
                <span className="text-zinc-100 font-mono">AMD Radeon RX 7800 XT (16 GiB GDDR6)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-400">Vulkan / Mesa Driver:</span>
                <span className="text-[#7eb3ed] font-mono">RADV Navi32 · Mesa 24.3.2 · Vulkan 1.3</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-400">Display Scaling:</span>
                <select
                  aria-label="Display scaling"
                  value={scale}
                  onChange={e => setScale(e.target.value)}
                  className="bg-[#141416] border border-white/[0.1] rounded-lg px-2.5 py-1 text-zinc-100 text-xs focus:outline-none focus:border-[#7eb3ed]/60"
                >
                  <option value="100%">100% (Default)</option>
                  <option value="125%">125%</option>
                  <option value="150%">150%</option>
                </select>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#1e1e22] border border-white/[0.07] space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-semibold text-zinc-100">GPU Power Governor</span>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    Select RDNA 3 clock ceiling and thermal budget for heavy 3D tasks.
                  </p>
                </div>
                <div className="flex items-center gap-1 bg-[#141416] border border-white/[0.08] rounded-xl p-1">
                  {(['balanced', 'performance', 'overdrive'] as GpuPowerProfile[]).map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        processManager.setGpuPowerProfile(p);
                        setGpuProfile(p);
                      }}
                      className={`px-2.5 py-1 rounded-lg capitalize font-mono text-[11px] cursor-pointer transition-colors ${
                        gpuProfile === p
                          ? 'bg-[#649bd4] text-zinc-950 font-semibold'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
                <div>
                  <span className="font-semibold text-zinc-100">Feral GameMode (gamemoded)</span>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    Locks CPU/GPU schedulers for minimum latency during gaming
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={gameMode}
                  aria-label="Toggle GameMode"
                  onClick={() => {
                    sound.playClick();
                    const next = !gameMode;
                    processManager.setGameMode(next);
                    setGameMode(next);
                  }}
                  className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                    gameMode ? 'bg-[#649bd4]' : 'bg-[#2c2c32]'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-zinc-100 transition-transform ${
                      gameMode ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'sound' && (
          <div className="space-y-6 max-w-2xl">
            <div>
              <h2 className="text-lg font-bold text-zinc-100">Audio & Desktop Sound Effects</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Audio server powered by PipeWire with native Web Audio synthesis.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#1e1e22] border border-white/[0.07] space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-zinc-100">System Sound Effects</span>
                  <p className="text-[11px] text-zinc-400">Play chimes for notifications, startups, and window clicks</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={soundEnabled}
                  aria-label="Toggle system sound effects"
                  onClick={() => {
                    const next = !soundEnabled;
                    onToggleSound(next);
                    sound.setSoundEnabled(next);
                    if (next) sound.playStartup();
                  }}
                  className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                    soundEnabled ? 'bg-[#649bd4]' : 'bg-[#2c2c32]'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-zinc-100 transition-transform ${
                      soundEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between">
                <span className="text-xs text-zinc-400">Test Chimes:</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => sound.playStartup()}
                    className="px-3 py-1 rounded-xl bg-[#27272c] hover:bg-[#323238] border border-white/[0.07] text-xs text-[#7eb3ed] font-medium transition-colors"
                  >
                    Startup Chime
                  </button>
                  <button
                    type="button"
                    onClick={() => sound.playNotification()}
                    className="px-3 py-1 rounded-xl bg-[#27272c] hover:bg-[#323238] border border-white/[0.07] text-xs text-emerald-300 font-medium transition-colors"
                  >
                    Notification Alert
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'user' && (
          <div className="space-y-6 max-w-2xl">
            <div>
              <h2 className="text-lg font-bold text-zinc-100">User Accounts</h2>
              <p className="text-xs text-zinc-400 mt-0.5">Configured local user credentials and permissions.</p>
            </div>

            <div className="p-4 rounded-2xl bg-[#1e1e22] border border-white/[0.07] flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-[#27272c] border border-white/[0.1] flex items-center justify-center text-[#7eb3ed] text-xl font-bold">
                A
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-zinc-100">alarm</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#27272c] text-zinc-300 border border-white/[0.08] font-mono">
                    Administrator (wheel)
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-0.5 font-mono">UID: 1000 • Home: /home/alarm • Shell: /bin/bash</p>
                <p className="text-[11px] text-emerald-400 mt-1">Password-less sudo enabled</p>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'about' && (
          <div className="space-y-6 max-w-2xl">
            <div>
              <h2 className="text-lg font-bold text-zinc-100">About Arch Linux ARM (aarch64)</h2>
              <p className="text-xs text-zinc-400 mt-0.5">System specs, platform information, and maintenance.</p>
            </div>

            <div className="p-4 rounded-2xl bg-[#1e1e22] border border-white/[0.07] space-y-2.5 text-xs">
              <div className="flex justify-between py-1 border-b border-white/[0.06]">
                <span className="text-zinc-400">Distribution:</span>
                <span className="text-[#7eb3ed] font-semibold font-mono flex items-center gap-1.5">
                  <ArchLogo size={14} />
                  Arch Linux ARM (aarch64)
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/[0.06]">
                <span className="text-zinc-400">Kernel Version:</span>
                <span className="text-zinc-100 font-mono">6.12.4-arch1-arm64</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/[0.06]">
                <span className="text-zinc-400">Icon Theme:</span>
                <span className="text-zinc-200 font-mono">Papirus-Dark [Arch 64]</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/[0.06]">
                <span className="text-zinc-400">Desktop Theme:</span>
                <span className="text-[#7eb3ed] font-mono">Dark Material [Arch 64]</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/[0.06]">
                <span className="text-zinc-400">Hardware Architecture:</span>
                <span className="text-zinc-100 font-mono">aarch64 (ARMv8.2-A 64-bit)</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/[0.06]">
                <span className="text-zinc-400">Processor:</span>
                <span className="text-zinc-100 font-mono">Broadcom BCM2712 Cortex-A76 (8) @ 2.60GHz</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/[0.06]">
                <span className="text-zinc-400">Graphics Processor:</span>
                <span className="text-[#7eb3ed] font-mono">AMD Radeon RX 7800 XT [16 GiB GDDR6]</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/[0.06]">
                <span className="text-zinc-400">Installed Memory:</span>
                <span className="text-zinc-100 font-mono">16,384 MiB LPDDR5X</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-zinc-400">Desktop Environment:</span>
                <span className="text-zinc-100 font-mono">KDE Plasma 6.2.4 (Wayland)</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-rose-950/25 border border-rose-500/20 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-rose-300">Reset Arch Linux to Fresh Install</span>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Restores default filesystem, package database, and settings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onResetSystem();
                }}
                className="px-3 py-1.5 rounded-xl bg-rose-700/80 hover:bg-rose-600 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw size={13} />
                <span>Reset</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
