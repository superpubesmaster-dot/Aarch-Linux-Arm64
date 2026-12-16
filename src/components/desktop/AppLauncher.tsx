import React, { useState } from 'react';
import {
  Search,
  Lock,
  RotateCcw,
  Power,
  Sparkles,
} from 'lucide-react';
import {
  ArchTerminalIcon,
  ArchHomeFolderIcon,
  ArchChromiumIcon,
  ArchKateIcon,
  ArchBtopIcon,
  ArchPamacIcon,
  ArchSettingsIcon,
  ArchDocumentIcon,
  ArchGpuIcon,
  ArchDoomIcon,
  ArchGamesFolderIcon,
  ArchNetworkSuiteIcon,
  ArchAndroidStudioIcon,
} from './ArchIcons';
import { sound } from '../../utils/audio';

interface AppLauncherProps {
  isOpen: boolean;
  onClose: () => void;
  onLaunchApp: (appId: string) => void;
  onPowerAction: (action: 'lock' | 'reboot' | 'poweroff') => void;
}

export const APP_DEFINITIONS: Record<
  string,
  {
    id: string;
    name: string;
    category: 'System' | 'Utilities' | 'Internet' | 'Multimedia' | 'Development' | 'Games';
    icon: any;
    desc: string;
    command: string;
    isFavorite?: boolean;
  }
> = {
  alacritty: {
    id: 'alacritty',
    name: 'Alacritty Terminal',
    category: 'Utilities',
    icon: ArchTerminalIcon,
    desc: 'GPU-accelerated terminal emulator for ARM64',
    command: 'alacritty',
    isFavorite: true,
  },
  dolphin: {
    id: 'dolphin',
    name: 'Dolphin File Manager',
    category: 'Utilities',
    icon: ArchHomeFolderIcon,
    desc: 'Browse, manage, and inspect filesystem',
    command: 'dolphin',
    isFavorite: true,
  },
  chromium: {
    id: 'chromium',
    name: 'Chromium Browser',
    category: 'Internet',
    icon: ArchChromiumIcon,
    desc: 'Fast and secure web browser (aarch64)',
    command: 'chromium',
    isFavorite: true,
  },
  'net-suite': {
    id: 'net-suite',
    name: 'Network & Security Suite',
    category: 'Internet',
    icon: ArchNetworkSuiteIcon,
    desc: 'Monitor traffic, throttle speed, enforce quotas & firewall rules',
    command: 'netsuite',
    isFavorite: true,
  },
  kate: {
    id: 'kate',
    name: 'Kate Text Editor',
    category: 'Utilities',
    icon: ArchKateIcon,
    desc: 'Advanced code & text editor with syntax highlighting',
    command: 'kate',
    isFavorite: true,
  },
  btop: {
    id: 'btop',
    name: 'Btop System Monitor',
    category: 'System',
    icon: ArchBtopIcon,
    desc: 'Resource monitor with 8-core ARM telemetry',
    command: 'btop',
    isFavorite: true,
  },
  pamac: {
    id: 'pamac',
    name: 'Add/Remove Software (Pamac)',
    category: 'System',
    icon: ArchPamacIcon,
    desc: 'Pacman & AUR Graphical Package Manager',
    command: 'pamac',
    isFavorite: true,
  },
  systemsettings: {
    id: 'systemsettings',
    name: 'System Settings',
    category: 'System',
    icon: ArchSettingsIcon,
    desc: 'Desktop configuration and personalization',
    command: 'systemsettings',
    isFavorite: true,
  },
  gwenview: {
    id: 'gwenview',
    name: 'Gwenview Image Viewer',
    category: 'Multimedia',
    icon: ArchDocumentIcon,
    desc: 'Photo and image viewer for KDE',
    command: 'gwenview',
  },
  elisa: {
    id: 'elisa',
    name: 'Elisa Music Player',
    category: 'Multimedia',
    icon: ArchBtopIcon,
    desc: 'Audio player with PipeWire synth engine',
    command: 'elisa',
  },
  'gpu-studio': {
    id: 'gpu-studio',
    name: 'Vulkan GPU Studio',
    category: 'System',
    icon: ArchGpuIcon,
    desc: '3D graphics benchmark & RDNA 3 compute workbench (vkmark)',
    command: 'vkmark',
    isFavorite: true,
  },
  'games-folder': {
    id: 'games-folder',
    name: 'Games Folder (Black Ops 1-7)',
    category: 'Games',
    icon: ArchGamesFolderIcon,
    desc: 'Call of Duty: Black Ops 1, 2, 3, 4, 6 & 7 local & online launcher',
    command: 'games',
    isFavorite: true,
  },
  doom: {
    id: 'doom',
    name: 'Doom (ARM64 Native)',
    category: 'Games',
    icon: ArchDoomIcon,
    desc: 'Vulkan RADV 3D arena shooter on ARM64 architecture',
    command: 'doom',
    isFavorite: true,
  },
  'android-studio': {
    id: 'android-studio',
    name: 'Android Studio ARM64',
    category: 'Development',
    icon: ArchAndroidStudioIcon,
    desc: 'Portable Jetpack Compose & Gradle IDE with live ARM64 Virtual Device',
    command: 'android-studio',
    isFavorite: true,
  },
};

export const AppLauncher: React.FC<AppLauncherProps> = ({
  isOpen,
  onClose,
  onLaunchApp,
  onPowerAction,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  if (!isOpen) return null;

  const categories = ['All', 'Favorites', 'Development', 'System', 'Utilities', 'Internet', 'Multimedia', 'Games'];

  const allApps = Object.values(APP_DEFINITIONS);

  const filteredApps = allApps.filter(app => {
    const matchesSearch =
      app.name.toLowerCase().includes(search.toLowerCase()) ||
      app.desc.toLowerCase().includes(search.toLowerCase()) ||
      app.command.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;

    if (selectedCategory === 'All') return true;
    if (selectedCategory === 'Favorites') return app.isFavorite;
    return app.category === selectedCategory;
  });

  const handleLaunch = (appId: string) => {
    sound.playClick();
    onLaunchApp(appId);
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-40 bg-black/35 select-none"
    >
      <div
        onClick={e => e.stopPropagation()}
        className="absolute bottom-12 left-2.5 w-[550px] h-[530px] bg-[#1e1e22] border border-white/[0.1] rounded-2xl shadow-[0_24px_56px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-150"
      >
        {/* Header with Search and User Badge */}
        <div className="p-3.5 bg-[#242429] border-b border-white/[0.07] flex items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              autoFocus
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search Arch Linux packages and apps..."
              className="w-full bg-[#18181b] border border-white/[0.08] focus:border-[#7eb3ed]/60 rounded-xl pl-9 pr-4 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none transition-colors"
            />
          </div>

          <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#2a2a30] border border-white/[0.06] text-xs">
            <div className="w-6 h-6 rounded-lg bg-[#467eb8]/25 border border-[#649bd4]/40 flex items-center justify-center text-[#93c5fd] font-bold text-xs">
              A
            </div>
            <div className="flex flex-col">
              <span className="font-semibold text-zinc-100 leading-tight">alarm</span>
              <span className="text-[10px] text-zinc-400 font-mono">aarch64</span>
            </div>
          </div>
        </div>

        {/* Body: Left Categories + Right App Grid */}
        <div className="flex-1 flex overflow-hidden">
          {/* Categories Sidebar */}
          <div className="w-38 bg-[#18181b] border-r border-white/[0.06] p-2.5 flex flex-col gap-1 overflow-y-auto">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => {
                  sound.playClick();
                  setSelectedCategory(cat);
                }}
                className={`text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-between ${
                  selectedCategory === cat
                    ? 'bg-white/10 text-zinc-100 font-semibold'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05]'
                }`}
              >
                <span>{cat}</span>
                {cat === 'Favorites' && <Sparkles size={12} className="text-amber-300/80" />}
              </button>
            ))}

            <div className="mt-auto pt-3 border-t border-white/[0.06]">
              <div className="px-2 py-1 text-[10px] font-mono text-zinc-500 leading-tight">
                Arch Linux ARM<br />
                <span className="text-zinc-400">Rolling aarch64</span>
              </div>
            </div>
          </div>

          {/* Apps List */}
          <div className="flex-1 p-3 overflow-y-auto bg-[#1e1e22]">
            {filteredApps.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-zinc-500">
                <Search className="w-8 h-8 mb-2 opacity-40 text-zinc-400" />
                <p className="text-xs">No installed application found for &quot;{search}&quot;</p>
                <p className="text-[11px] text-zinc-400 mt-1">
                  Try searching packages with <span className="font-mono text-[#7eb3ed]">pacman -Ss</span> in Terminal
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-1">
                {filteredApps.map(app => {
                  const IconComponent = app.icon;
                  return (
                    <button
                      key={app.id}
                      onClick={() => handleLaunch(app.id)}
                      className="group flex items-center gap-3 p-2.5 rounded-xl text-left hover:bg-white/[0.06] transition-colors cursor-pointer"
                    >
                      <div className="w-9 h-9 flex items-center justify-center shrink-0">
                        <IconComponent size={32} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-zinc-100 group-hover:text-white truncate">
                            {app.name}
                          </span>
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-white/[0.06] text-zinc-400 font-mono">
                            {app.command}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 truncate mt-0.5">{app.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer: Quick Power & System Actions */}
        <div className="p-2.5 bg-[#242429] border-t border-white/[0.07] flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => handleLaunch('systemsettings')}
              title="System Settings"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-white/[0.07] text-zinc-300 hover:text-white transition-colors"
            >
              <ArchSettingsIcon size={15} />
              <span className="text-[11px]">Settings</span>
            </button>
            <button
              onClick={() => handleLaunch('alacritty')}
              title="Open Terminal"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-white/[0.07] text-zinc-300 hover:text-white transition-colors"
            >
              <ArchTerminalIcon size={15} />
              <span className="text-[11px]">Terminal</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                sound.playClick();
                onPowerAction('lock');
              }}
              title="Lock Screen"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2e2e34] hover:bg-[#383840] text-zinc-200 transition-colors"
            >
              <Lock size={12} />
              <span className="text-[11px]">Lock</span>
            </button>
            <button
              onClick={() => {
                sound.playClick();
                onPowerAction('reboot');
              }}
              title="Restart"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2e2e34] hover:bg-[#383840] text-zinc-200 transition-colors"
            >
              <RotateCcw size={12} />
              <span className="text-[11px]">Restart</span>
            </button>
            <button
              onClick={() => {
                sound.playClick();
                onPowerAction('poweroff');
              }}
              title="Shut Down"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-500/25 text-red-200 transition-colors"
            >
              <Power size={12} />
              <span className="text-[11px]">Power Off</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
