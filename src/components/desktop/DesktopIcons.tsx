import React, { useState } from 'react';
import {
  FolderPlus,
  FilePlus,
  Wallpaper,
  Settings,
  RefreshCw,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import {
  ArchHomeFolderIcon,
  ArchRootDriveIcon,
  ArchTerminalIcon,
  ArchPamacIcon,
  ArchBtopIcon,
  ArchDocumentIcon,
  ArchGpuIcon,
  ArchDoomIcon,
  ArchGamesFolderIcon,
  ArchNetworkSuiteIcon,
  ArchAndroidStudioIcon,
} from './ArchIcons';
import { sound } from '../../utils/audio';

interface DesktopIconsProps {
  onOpenApp: (appId: string, customData?: Record<string, any>) => void;
  onRefresh: () => void;
  onOpenWallpaperModal: () => void;
  onResetSystem: () => void;
  onCreateFolder: () => void;
  onCreateFile: () => void;
}

export const DesktopIcons: React.FC<DesktopIconsProps> = ({
  onOpenApp,
  onRefresh,
  onOpenWallpaperModal,
  onResetSystem,
  onCreateFolder,
  onCreateFile,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);

  const icons = [
    {
      id: 'home',
      name: 'Home',
      icon: ArchHomeFolderIcon,
      action: () => onOpenApp('dolphin', { initialPath: '/home/alarm' }),
    },
    {
      id: 'games-folder',
      name: 'Games',
      icon: ArchGamesFolderIcon,
      action: () => onOpenApp('games-folder'),
    },
    {
      id: 'root',
      name: 'File System',
      icon: ArchRootDriveIcon,
      action: () => onOpenApp('dolphin', { initialPath: '/' }),
    },
    {
      id: 'terminal',
      name: 'Terminal',
      icon: ArchTerminalIcon,
      action: () => onOpenApp('alacritty'),
    },
    {
      id: 'gpu-studio',
      name: 'GPU Studio',
      icon: ArchGpuIcon,
      action: () => onOpenApp('gpu-studio'),
    },
    {
      id: 'doom',
      name: 'Doom ARM64',
      icon: ArchDoomIcon,
      action: () => onOpenApp('doom'),
    },
    {
      id: 'pamac',
      name: 'Add/Remove Software',
      icon: ArchPamacIcon,
      action: () => onOpenApp('pamac'),
    },
    {
      id: 'btop',
      name: 'System Monitor',
      icon: ArchBtopIcon,
      action: () => onOpenApp('btop'),
    },
    {
      id: 'net-suite',
      name: 'Network Suite',
      icon: ArchNetworkSuiteIcon,
      action: () => onOpenApp('net-suite'),
    },
    {
      id: 'android-studio',
      name: 'Android Studio',
      icon: ArchAndroidStudioIcon,
      action: () => onOpenApp('android-studio'),
    },
    {
      id: 'welcome',
      name: 'Welcome_Arch_ARM.txt',
      icon: ArchDocumentIcon,
      action: () => onOpenApp('kate', { filePath: '/home/alarm/Desktop/Welcome_Arch_ARM.txt' }),
    },
  ];

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    sound.playClick();
    setContextMenu({ x: e.clientX, y: e.clientY });
  };

  const closeContextMenu = () => {
    setContextMenu(null);
  };

  return (
    <div
      onContextMenu={handleContextMenu}
      onClick={() => {
        setSelectedId(null);
        closeContextMenu();
      }}
      className="absolute inset-0 p-2.5 pb-13 flex flex-col flex-wrap gap-1 items-start content-start z-0 select-none"
    >
      {/* Desktop Shortcuts Column */}
      {icons.map(item => {
        const IconComponent = item.icon;
        const isSelected = selectedId === item.id;

        return (
          <div
            key={item.id}
            onClick={e => {
              e.stopPropagation();
              sound.playClick();
              setSelectedId(item.id);
            }}
            onDoubleClick={e => {
              e.stopPropagation();
              sound.playWindowAction();
              item.action();
            }}
            className={`w-26 p-1 rounded-xl flex flex-col items-center text-center cursor-pointer transition-colors group ${
              isSelected
                ? 'bg-white/12 ring-1 ring-white/20'
                : 'hover:bg-white/[0.06] ring-1 ring-transparent'
            }`}
          >
            <div className="w-10 h-10 flex items-center justify-center drop-shadow-[0_4px_8px_rgba(0,0,0,0.45)] mb-0.5 group-hover:scale-105 transition-transform duration-150">
              <IconComponent size={36} />
            </div>
            <span className="max-w-full text-[10.5px] font-medium text-zinc-200 leading-tight line-clamp-2 break-all drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] px-1.5 py-0.5 rounded bg-black/35">
              {item.name}
            </span>
          </div>
        );
      })}

      {/* Right Click Desktop Context Menu (Dark Material Surface) */}
      {contextMenu && (
        <div
          onClick={e => e.stopPropagation()}
          style={{ top: `${contextMenu.y}px`, left: `${contextMenu.x}px` }}
          className="fixed z-50 w-58 bg-[#222226] border border-white/[0.1] rounded-xl shadow-[0_16px_40px_rgba(0,0,0,0.65)] p-1.5 flex flex-col gap-0.5 animate-in fade-in duration-100 text-xs text-zinc-200"
        >
          <div className="px-3 py-1.5 text-[10px] font-mono text-zinc-400 uppercase tracking-wider border-b border-white/[0.06] mb-0.5">
            Arch 64 Desktop
          </div>

          <button
            onClick={() => {
              closeContextMenu();
              onOpenApp('alacritty');
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-white/[0.08] text-left cursor-pointer transition-colors"
          >
            <Terminal size={14} className="text-[#7eb3ed]" />
            <span>Open Terminal Here</span>
          </button>

          <button
            onClick={() => {
              closeContextMenu();
              onCreateFolder();
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-white/[0.08] text-left cursor-pointer transition-colors"
          >
            <FolderPlus size={14} className="text-[#7eb3ed]" />
            <span>Create New Folder</span>
          </button>

          <button
            onClick={() => {
              closeContextMenu();
              onCreateFile();
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-white/[0.08] text-left cursor-pointer transition-colors"
          >
            <FilePlus size={14} className="text-amber-300/90" />
            <span>Create New Text File</span>
          </button>

          <div className="h-[1px] bg-white/[0.06] my-1" />

          <button
            onClick={() => {
              closeContextMenu();
              onOpenWallpaperModal();
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-white/[0.08] text-left cursor-pointer transition-colors"
          >
            <Wallpaper size={14} className="text-zinc-400" />
            <span>Change Wallpaper...</span>
          </button>

          <button
            onClick={() => {
              closeContextMenu();
              onOpenApp('systemsettings');
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-white/[0.08] text-left cursor-pointer transition-colors"
          >
            <Settings size={14} className="text-zinc-400" />
            <span>System Settings</span>
          </button>

          <button
            onClick={() => {
              closeContextMenu();
              sound.playClick();
              onRefresh();
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-white/[0.08] text-left cursor-pointer transition-colors"
          >
            <RefreshCw size={14} className="text-zinc-400" />
            <span>Refresh Desktop</span>
          </button>

          <div className="h-[1px] bg-white/[0.06] my-1" />

          <button
            onClick={() => {
              closeContextMenu();
              onResetSystem();
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-red-500/15 text-red-300 text-left cursor-pointer transition-colors"
          >
            <RotateCcw size={14} className="text-red-400" />
            <span>Reset to Fresh Arch Install</span>
          </button>
        </div>
      )}
    </div>
  );
};
