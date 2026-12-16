import React, { useState, useEffect } from 'react';
import {
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Bell,
  Cpu,
  X,
} from 'lucide-react';
import { DesktopWindow } from '../../types/system';
import { processManager } from '../../system/process';
import { useHostNetworkStatus } from '../../system/hostNetwork';
import { sound } from '../../utils/audio';
import {
  ArchLogo,
  ArchTerminalIcon,
  ArchHomeFolderIcon,
  ArchChromiumIcon,
  ArchKateIcon,
  ArchPamacIcon,
  ArchBtopIcon,
  ArchGpuIcon,
  ArchGamesFolderIcon,
  ArchNetworkSuiteIcon,
  ArchAndroidStudioIcon,
} from './ArchIcons';

interface DesktopPanelProps {
  windows: DesktopWindow[];
  activeWindowId: string | null;
  isLauncherOpen: boolean;
  onToggleLauncher: () => void;
  onSelectWindow: (id: string) => void;
  onCloseWindow: (id: string) => void;
  onLaunchApp: (appId: string) => void;
  onShowDesktop: () => void;
  isCalendarOpen: boolean;
  onToggleCalendar: () => void;
  isAudioOpen: boolean;
  onToggleAudio: () => void;
  isWifiOpen: boolean;
  onToggleWifi: () => void;
  isNotifOpen: boolean;
  onToggleNotif: () => void;
  unreadNotifsCount: number;
  volume: number;
  isMuted: boolean;
}

export const DesktopPanel: React.FC<DesktopPanelProps> = ({
  windows,
  activeWindowId,
  isLauncherOpen,
  onToggleLauncher,
  onSelectWindow,
  onCloseWindow,
  onLaunchApp,
  onShowDesktop,
  isCalendarOpen,
  onToggleCalendar,
  isAudioOpen,
  onToggleAudio,
  isWifiOpen,
  onToggleWifi,
  isNotifOpen,
  onToggleNotif,
  unreadNotifsCount,
  volume,
  isMuted,
}) => {
  const [time, setTime] = useState('');
  const [date, setDate] = useState('');
  const [cpuUsage, setCpuUsage] = useState(18);
  const [gpuUsage, setGpuUsage] = useState(14);
  const [gpuTemp, setGpuTemp] = useState(44);
  const netStatus = useHostNetworkStatus();

  useEffect(() => {
    const updateStats = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      setDate(now.toLocaleDateString([], { month: 'short', day: 'numeric' }));

      const cores = processManager.getCpuCoreStats();
      const gpu = processManager.getGpuStats();
      const avg = Math.round(cores.reduce((sum, c) => sum + c.usage, 0) / cores.length);
      setCpuUsage(avg);
      setGpuUsage(gpu.usage);
      setGpuTemp(gpu.tempC);
    };

    updateStats();
    const timer = setInterval(updateStats, 1500);
    return () => clearInterval(timer);
  }, []);

  const pinnedApps = [
    { id: 'alacritty', title: 'Alacritty Terminal', icon: ArchTerminalIcon },
    { id: 'dolphin', title: 'Dolphin File Manager', icon: ArchHomeFolderIcon },
    { id: 'games-folder', title: 'Games Folder (Black Ops 1-7)', icon: ArchGamesFolderIcon },
    { id: 'chromium', title: 'Chromium Browser', icon: ArchChromiumIcon },
    { id: 'net-suite', title: 'Network & Security Suite', icon: ArchNetworkSuiteIcon },
    { id: 'android-studio', title: 'Android Studio ARM64', icon: ArchAndroidStudioIcon },
    { id: 'kate', title: 'Kate Text Editor', icon: ArchKateIcon },
    { id: 'pamac', title: 'Add/Remove Software (Pamac)', icon: ArchPamacIcon },
    { id: 'gpu-studio', title: 'Vulkan GPU Studio (vkmark)', icon: ArchGpuIcon },
    { id: 'btop', title: 'Btop System Monitor', icon: ArchBtopIcon },
  ];

  return (
    <footer
      aria-label="Desktop panel"
      className="fixed bottom-0 left-0 right-0 h-11 bg-[#1b1b1f]/95 border-t border-white/[0.08] backdrop-blur-md flex items-center justify-between px-2.5 z-40 select-none shadow-[0_-4px_20px_rgba(0,0,0,0.45)]"
    >
      {/* Left: Arch Launcher + Pinned & Open Apps */}
      <div className="flex items-center gap-1.5 h-full overflow-x-auto">
        <button
          onClick={() => {
            sound.playClick();
            onToggleLauncher();
          }}
          title="Arch Linux Application Menu"
          aria-label="Application launcher"
          aria-expanded={isLauncherOpen}
          className={`h-8 px-2.5 rounded-lg flex items-center gap-2 shrink-0 whitespace-nowrap transition-colors cursor-pointer ${
            isLauncherOpen
              ? 'bg-white/12 text-white border border-white/15'
              : 'hover:bg-white/[0.07] text-zinc-200 hover:text-white border border-transparent'
          }`}
        >
          <ArchLogo size={17} />
          <span className="text-xs font-semibold tracking-wider font-sans text-zinc-100 hidden sm:inline whitespace-nowrap">
            ARCH <span className="text-[#7eb3ed] text-[10px] font-mono">64</span>
          </span>
        </button>

        <div className="h-5 w-[1px] bg-white/[0.08] mx-1" />

        {/* Pinned Applications */}
        <div className="flex items-center gap-1">
          {pinnedApps.map(app => {
            const IconComponent = app.icon;
            const isOpen = windows.some(w => w.appId === app.id && w.isOpen);
            return (
              <button
                key={app.id}
                onClick={() => {
                  sound.playClick();
                  onLaunchApp(app.id);
                }}
                title={app.title}
                className={`relative w-8.5 h-8.5 rounded-lg flex items-center justify-center transition-colors cursor-pointer group ${
                  isOpen
                    ? 'bg-white/[0.09]'
                    : 'hover:bg-white/[0.06]'
                }`}
              >
                <div className="group-hover:scale-105 transition-transform duration-150">
                  <IconComponent size={21} />
                </div>
                {isOpen && (
                  <span className="absolute bottom-0.5 w-3 h-0.5 rounded-full bg-[#7eb3ed]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Running Windows Taskbar Tabs */}
        {windows.length > 0 && (
          <>
            <div className="h-5 w-[1px] bg-white/[0.08] mx-1" />
            <div className="flex items-center gap-1.5">
              {windows
                .filter(w => w.isOpen)
                .map(win => {
                  const isActive = activeWindowId === win.id && !win.isMinimized;
                  return (
                    <div
                      key={win.id}
                      onClick={() => {
                        sound.playClick();
                        onSelectWindow(win.id);
                      }}
                      className={`h-8 max-w-[180px] px-2.5 rounded-lg flex items-center gap-2 cursor-pointer transition-colors border group ${
                        isActive
                          ? 'bg-[#2a2a30] border-white/15 text-zinc-100'
                          : 'bg-[#212126] border-white/[0.05] text-zinc-400 hover:text-zinc-200 hover:bg-[#27272d]'
                      }`}
                    >
                      <ArchLogo size={12} className={isActive ? 'opacity-95' : 'opacity-50'} />
                      <span className="text-xs truncate font-medium">{win.title}</span>
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          sound.playWindowAction();
                          onCloseWindow(win.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-white/10 text-zinc-400 hover:text-white transition-opacity ml-auto"
                        title="Close window"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  );
                })}
            </div>
          </>
        )}
      </div>

      {/* Right: System Tray & Clock */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* CPU / GPU / Temp Telemetry Pill */}
        <button
          onClick={() => onLaunchApp('btop')}
          title="ARM64 Cortex-A76 + Radeon RX 7800 XT Telemetry (click to open Btop)"
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#25252b] hover:bg-[#2d2d34] border border-white/[0.07] text-[11px] font-mono text-zinc-300 transition-colors cursor-pointer tabular-nums"
        >
          <Cpu size={12} className="text-[#7eb3ed]" />
          <span className="text-zinc-200 font-semibold">CPU {cpuUsage}%</span>
          <span className="text-zinc-600">|</span>
          <span className="text-[#7eb3ed] font-semibold">GPU {gpuUsage}%</span>
          <span className="text-zinc-600">|</span>
          <span className="text-amber-300/90 font-semibold">{gpuTemp}°C</span>
        </button>

        {/* Audio Volume */}
        <button
          onClick={() => {
            sound.playClick();
            onToggleAudio();
          }}
          title={`Volume: ${isMuted ? 'Muted' : `${volume}%`}`}
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            isAudioOpen ? 'bg-white/12 text-white' : 'hover:bg-white/[0.07] text-zinc-400 hover:text-zinc-200'
          }`}
        >
          {isMuted || volume === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
        </button>

        {/* Host Network Status */}
        <button
          onClick={() => {
            sound.playClick();
            onToggleWifi();
          }}
          aria-label="Network status"
          title={
            netStatus.online
              ? `Host Uplink: Connected (${netStatus.primaryInterface}${netStatus.latencyMs !== null ? `, ${netStatus.latencyMs}ms` : ''} · ${netStatus.stats.currentRxKbps.toFixed(1)} KB/s)`
              : netStatus.policy?.uplinkEnabled === false
              ? 'Host Uplink: Kill Switch Active'
              : 'Host Uplink: Offline'
          }
          className={`relative p-1.5 rounded-lg transition-colors cursor-pointer ${
            isWifiOpen
              ? 'bg-white/12 text-white'
              : netStatus.online
              ? 'hover:bg-white/[0.07] text-zinc-300 hover:text-white'
              : 'hover:bg-white/[0.07] text-rose-400'
          }`}
        >
          {netStatus.online ? <Wifi size={15} /> : <WifiOff size={15} />}
          {netStatus.online && (
            <span className="absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-400" />
          )}
        </button>

        {/* Notifications */}
        <button
          onClick={() => {
            sound.playClick();
            onToggleNotif();
          }}
          title="Notifications"
          className={`relative p-1.5 rounded-lg transition-colors cursor-pointer ${
            isNotifOpen ? 'bg-white/12 text-white' : 'hover:bg-white/[0.07] text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Bell size={15} />
          {unreadNotifsCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#7eb3ed]" />
          )}
        </button>

        {/* Clock & Date */}
        <button
          onClick={() => {
            sound.playClick();
            onToggleCalendar();
          }}
          title="Calendar & Time"
          className={`px-2.5 py-1 rounded-lg flex flex-col items-end transition-colors cursor-pointer ${
            isCalendarOpen
              ? 'bg-white/12 text-white'
              : 'hover:bg-white/[0.07] text-zinc-200'
          }`}
        >
          <span className="text-xs font-semibold font-sans text-zinc-100 leading-tight">{time}</span>
          <span className="text-[10px] text-zinc-400 font-mono leading-tight">{date}</span>
        </button>

        {/* Show Desktop Peek */}
        <button
          onClick={() => {
            sound.playClick();
            onShowDesktop();
          }}
          title="Show Desktop"
          className="w-1.5 h-7 bg-white/10 hover:bg-white/30 rounded-sm transition-colors cursor-pointer ml-1"
        />
      </div>
    </footer>
  );
};
