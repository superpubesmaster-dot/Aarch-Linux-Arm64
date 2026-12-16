import React, { useState, useEffect } from 'react';
import { ArchWallpaper, WallpaperId } from './components/desktop/ArchWallpaper';
import { DesktopIcons } from './components/desktop/DesktopIcons';
import { DesktopPanel } from './components/desktop/DesktopPanel';
import { WindowFrame } from './components/desktop/WindowFrame';
import { AppLauncher, APP_DEFINITIONS } from './components/desktop/AppLauncher';
import { CalendarWidget } from './components/desktop/CalendarWidget';
import { AudioModal, WifiModal } from './components/desktop/WifiAudioModals';
import { NotificationCenter } from './components/desktop/NotificationCenter';
import { LockScreen } from './components/desktop/LockScreen';
import { PowerDialog } from './components/desktop/PowerDialog';

// Application Windows
import { TerminalApp } from './components/apps/TerminalApp';
import { FileManagerApp } from './components/apps/FileManagerApp';
import { PamacApp } from './components/apps/PamacApp';
import { BtopApp } from './components/apps/BtopApp';
import { TextEditorApp } from './components/apps/TextEditorApp';
import { BrowserApp } from './components/apps/BrowserApp';
import { SettingsApp } from './components/apps/SettingsApp';
import { ImageViewerApp } from './components/apps/ImageViewerApp';
import { MusicPlayerApp } from './components/apps/MusicPlayerApp';
import { DoomApp } from './components/apps/DoomApp';
import { GpuWorkbenchApp } from './components/apps/GpuWorkbenchApp';
import { GamesHubApp } from './components/apps/GamesHubApp';
import { NetworkSuiteApp } from './components/apps/NetworkSuiteApp';
import { AndroidStudioApp } from './components/apps/AndroidStudioApp';

import { DesktopWindow, SystemNotification } from './types/system';
import { vfs } from './system/filesystem';
import { packageManager } from './system/packages';
import { sound } from './utils/audio';
import {
  clampWindowToViewport,
  computeInitialWindowGeometry,
} from './utils/windowLayout';

export default function App() {
  // Desktop wallpaper state
  const [wallpaper, setWallpaper] = useState<WallpaperId>('arch-carbon');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [volume, setVolume] = useState(85);
  const [isMuted, setIsMuted] = useState(false);

  // Shell State
  const [isLauncherOpen, setIsLauncherOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isAudioOpen, setIsAudioOpen] = useState(false);
  const [isWifiOpen, setIsWifiOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [isPowerDialogOpen, setIsPowerDialogOpen] = useState(false);
  const [isRebooting, setIsRebooting] = useState(false);

  // Notifications
  const [notifications, setNotifications] = useState<SystemNotification[]>([
    {
      id: 'n-1',
      title: 'Arch Linux ARM 64-bit Ready',
      message: 'Kernel 6.12.4-arch1-arm64 loaded. RX 7800 XT (Vulkan 1.3 RADV) active.',
      timestamp: '08:00',
      type: 'success',
      read: false,
    },
    {
      id: 'n-2',
      title: 'Pacman ALPM Mirrorlist',
      message: 'Synchronized with official Arch Linux ARM core and extra repositories.',
      timestamp: '08:01',
      type: 'info',
      read: false,
    },
  ]);

  // Window Manager State (viewport-aware initial size & placement)
  const [windows, setWindows] = useState<DesktopWindow[]>(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const geom = computeInitialWindowGeometry('alacritty', vw, vh, []);
    return [
      {
        id: 'term-main',
        appId: 'alacritty',
        title: 'Alacritty - [alarm@archlinux-arm ~]',
        icon: '⌨',
        isOpen: true,
        isMinimized: false,
        isMaximized: false,
        ...geom,
        zIndex: 10,
      },
    ];
  });
  const [activeWindowId, setActiveWindowId] = useState<string | null>('term-main');
  const [nextZIndex, setNextZIndex] = useState(12);

  // Keep open non-maximized windows inside visible bounds when viewport resizes
  useEffect(() => {
    const handleViewportResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setWindows(prev =>
        prev.map(w => {
          if (w.isMaximized) return w;
          const clamped = clampWindowToViewport(
            { x: w.x, y: w.y, width: w.width, height: w.height },
            vw,
            vh
          );
          if (
            clamped.x === w.x &&
            clamped.y === w.y &&
            clamped.width === w.width &&
            clamped.height === w.height
          ) {
            return w;
          }
          return { ...w, ...clamped };
        })
      );
    };

    window.addEventListener('resize', handleViewportResize);
    return () => window.removeEventListener('resize', handleViewportResize);
  }, []);

  // Play startup sound on first user interaction (browser autoplay compliance)
  useEffect(() => {
    const handleFirstGesture = () => {
      sound.playStartup();
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };

    window.addEventListener('pointerdown', handleFirstGesture, { once: true });
    window.addEventListener('keydown', handleFirstGesture, { once: true });

    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, []);

  const addNotification = (
    title: string,
    message: string,
    type: 'info' | 'success' | 'warning' | 'error' = 'info'
  ) => {
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const newNotif: SystemNotification = {
      id: `n-${Date.now()}`,
      title,
      message,
      timestamp: timeStr,
      type,
      read: false,
    };
    setNotifications(prev => [newNotif, ...prev]);
    sound.playNotification();
  };

  const bringToFront = (id: string) => {
    setWindows(prev =>
      prev.map(w => {
        if (w.id === id) {
          return { ...w, zIndex: nextZIndex, isMinimized: false };
        }
        return w;
      })
    );
    setActiveWindowId(id);
    setNextZIndex(z => z + 1);
  };

  const handleOpenApp = (appId: string, customData?: Record<string, any>) => {
    sound.playClick();
    const def = APP_DEFINITIONS[appId];
    const title = def ? def.name : appId;

    // Check if instance already exists
    const existing = windows.find(w => w.appId === appId);
    if (existing) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setWindows(prev =>
        prev.map(w => {
          if (w.id !== existing.id) return w;
          const clamped = clampWindowToViewport(
            { x: w.x, y: w.y, width: w.width, height: w.height },
            vw,
            vh
          );
          return {
            ...w,
            ...clamped,
            isOpen: true,
            isMinimized: false,
            zIndex: nextZIndex,
            customData: { ...w.customData, ...customData },
          };
        })
      );
      setActiveWindowId(existing.id);
      setNextZIndex(z => z + 1);
      return;
    }

    // Viewport-aware placement & sizing inside safe desktop area
    const geom = computeInitialWindowGeometry(
      appId,
      window.innerWidth,
      window.innerHeight,
      windows
    );
    const newWin: DesktopWindow = {
      id: `${appId}-${Date.now()}`,
      appId,
      title,
      icon: '◆',
      isOpen: true,
      isMinimized: false,
      isMaximized: false,
      ...geom,
      zIndex: nextZIndex,
      customData,
    };

    setWindows(prev => [...prev, newWin]);
    setActiveWindowId(newWin.id);
    setNextZIndex(z => z + 1);
  };

  const handleCloseWindow = (id: string) => {
    setWindows(prev => prev.filter(w => w.id !== id));
    if (activeWindowId === id) {
      const remaining = windows.filter(w => w.id !== id && w.isOpen && !w.isMinimized);
      setActiveWindowId(remaining.length > 0 ? remaining[remaining.length - 1].id : null);
    }
  };

  const handleMinimizeWindow = (id: string) => {
    setWindows(prev =>
      prev.map(w => (w.id === id ? { ...w, isMinimized: true } : w))
    );
    if (activeWindowId === id) {
      const remaining = windows.filter(w => w.id !== id && w.isOpen && !w.isMinimized);
      setActiveWindowId(remaining.length > 0 ? remaining[remaining.length - 1].id : null);
    }
  };

  const handleMaximizeWindow = (id: string) => {
    setWindows(prev =>
      prev.map(w => (w.id === id ? { ...w, isMaximized: !w.isMaximized } : w))
    );
  };

  const handleUpdatePosition = (id: string, x: number, y: number, width: number, height: number) => {
    setWindows(prev =>
      prev.map(w => (w.id === id ? { ...w, x, y, width, height } : w))
    );
  };

  const handleRestoreAndMove = (id: string, x: number, y: number, width: number, height: number) => {
    setWindows(prev =>
      prev.map(w => (w.id === id ? { ...w, isMaximized: false, x, y, width, height } : w))
    );
  };

  const handleShowDesktop = () => {
    // If all are minimized, restore them, else minimize all
    const anyVisible = windows.some(w => w.isOpen && !w.isMinimized);
    setWindows(prev =>
      prev.map(w => ({ ...w, isMinimized: anyVisible }))
    );
    if (anyVisible) setActiveWindowId(null);
  };

  const handleResetSystem = () => {
    vfs.resetToFreshInstall();
    packageManager.resetPackages();
    sound.playStartup();
    addNotification('Arch Linux Reinstalled', 'System restored to clean Arch Linux ARM base state.', 'success');
    setIsPowerDialogOpen(false);
  };

  const handlePowerAction = (action: 'lock' | 'reboot' | 'poweroff' | 'reset') => {
    if (action === 'lock') {
      setIsLocked(true);
      setIsPowerDialogOpen(false);
      setIsLauncherOpen(false);
    } else if (action === 'reboot') {
      setIsPowerDialogOpen(false);
      setIsRebooting(true);
      setTimeout(() => {
        setIsRebooting(false);
        sound.playStartup();
        addNotification('System Rebooted', 'Arch Linux ARM restarted successfully.', 'info');
      }, 2500);
    } else if (action === 'poweroff') {
      setIsPowerDialogOpen(false);
      setIsLocked(true);
      addNotification('System Halted', 'Arch Linux ARM reached target shutdown.', 'warning');
    } else if (action === 'reset') {
      handleResetSystem();
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#121214] font-sans select-none">
      {/* 1. Desktop Wallpaper Background */}
      <ArchWallpaper id={wallpaper} />

      {/* 2. Desktop Shortcut Icons Grid */}
      <DesktopIcons
        onOpenApp={handleOpenApp}
        onRefresh={() => {
          sound.playClick();
          addNotification('Desktop Refreshed', 'Desktop icon layouts refreshed.', 'info');
        }}
        onOpenWallpaperModal={() => handleOpenApp('systemsettings')}
        onResetSystem={() => setIsPowerDialogOpen(true)}
        onCreateFolder={() => {
          vfs.createDir(`/home/alarm/Desktop/New_Folder_${Date.now() % 1000}`);
          sound.playClick();
        }}
        onCreateFile={() => {
          vfs.writeFile(`/home/alarm/Desktop/new_file_${Date.now() % 1000}.sh`, '#!/bin/bash\n');
          sound.playClick();
        }}
      />

      {/* 3. Open Windows Container */}
      {windows.map(win => (
        <WindowFrame
          key={win.id}
          window={win}
          isActive={activeWindowId === win.id}
          onFocus={() => bringToFront(win.id)}
          onClose={() => handleCloseWindow(win.id)}
          onMinimize={() => handleMinimizeWindow(win.id)}
          onMaximize={() => handleMaximizeWindow(win.id)}
          onUpdatePosition={handleUpdatePosition}
          onRestoreAndMove={handleRestoreAndMove}
        >
          {win.appId === 'alacritty' && (
            <TerminalApp
              onOpenApp={handleOpenApp}
              onReboot={() => handlePowerAction('reboot')}
              onPoweroff={() => handlePowerAction('poweroff')}
            />
          )}

          {win.appId === 'dolphin' && (
            <FileManagerApp
              initialPath={win.customData?.initialPath || '/home/alarm'}
              onOpenFile={path => handleOpenApp('kate', { filePath: path })}
            />
          )}

          {win.appId === 'pamac' && <PamacApp onNotification={addNotification} />}

          {win.appId === 'btop' && <BtopApp />}

          {win.appId === 'kate' && (
            <TextEditorApp
              initialFilePath={win.customData?.filePath || '/home/alarm/Desktop/Welcome_Arch_ARM.txt'}
              onNotification={addNotification}
            />
          )}

          {win.appId === 'chromium' && <BrowserApp />}

          {win.appId === 'systemsettings' && (
            <SettingsApp
              currentWallpaper={wallpaper}
              onSelectWallpaper={setWallpaper}
              soundEnabled={soundEnabled}
              onToggleSound={setSoundEnabled}
              onResetSystem={() => setIsPowerDialogOpen(true)}
            />
          )}

          {win.appId === 'gwenview' && <ImageViewerApp />}

          {win.appId === 'elisa' && <MusicPlayerApp />}

          {win.appId === 'gpu-studio' && <GpuWorkbenchApp />}

          {win.appId === 'doom' && <DoomApp />}

          {win.appId === 'games-folder' && (
            <GamesHubApp
              initialTitleId={win.customData?.initialTitleId}
              initialMode={win.customData?.initialMode}
              onOpenFolder={path => handleOpenApp('dolphin', { initialPath: path })}
              onOpenDoom={() => handleOpenApp('doom')}
            />
          )}

          {win.appId === 'net-suite' && <NetworkSuiteApp />}

          {win.appId === 'android-studio' && <AndroidStudioApp onNotification={addNotification} />}
        </WindowFrame>
      ))}

      {/* 4. Bottom Taskbar Panel */}
      <DesktopPanel
        windows={windows}
        activeWindowId={activeWindowId}
        isLauncherOpen={isLauncherOpen}
        onToggleLauncher={() => setIsLauncherOpen(!isLauncherOpen)}
        onSelectWindow={id => {
          const win = windows.find(w => w.id === id);
          if (win && win.isMinimized) {
            bringToFront(id);
          } else if (activeWindowId === id) {
            handleMinimizeWindow(id);
          } else {
            bringToFront(id);
          }
        }}
        onCloseWindow={handleCloseWindow}
        onLaunchApp={handleOpenApp}
        onShowDesktop={handleShowDesktop}
        isCalendarOpen={isCalendarOpen}
        onToggleCalendar={() => setIsCalendarOpen(!isCalendarOpen)}
        isAudioOpen={isAudioOpen}
        onToggleAudio={() => setIsAudioOpen(!isAudioOpen)}
        isWifiOpen={isWifiOpen}
        onToggleWifi={() => setIsWifiOpen(!isWifiOpen)}
        isNotifOpen={isNotifOpen}
        onToggleNotif={() => setIsNotifOpen(!isNotifOpen)}
        unreadNotifsCount={notifications.filter(n => !n.read).length}
        volume={volume}
        isMuted={isMuted}
      />

      {/* 5. Application Launcher Popup */}
      <AppLauncher
        isOpen={isLauncherOpen}
        onClose={() => setIsLauncherOpen(false)}
        onLaunchApp={handleOpenApp}
        onPowerAction={action => {
          setIsLauncherOpen(false);
          handlePowerAction(action);
        }}
      />

      {/* 6. Calendar Popup */}
      <CalendarWidget
        isOpen={isCalendarOpen}
        onClose={() => setIsCalendarOpen(false)}
      />

      {/* 7. Audio & Wi-Fi Modals */}
      <AudioModal
        isOpen={isAudioOpen}
        onClose={() => setIsAudioOpen(false)}
        volume={volume}
        isMuted={isMuted}
        onVolumeChange={setVolume}
        onToggleMute={() => setIsMuted(!isMuted)}
      />

      <WifiModal
        isOpen={isWifiOpen}
        onClose={() => setIsWifiOpen(false)}
        onOpenNetworkSuite={() => handleOpenApp('net-suite')}
      />

      {/* 8. Notification Center */}
      <NotificationCenter
        isOpen={isNotifOpen}
        onClose={() => setIsNotifOpen(false)}
        notifications={notifications}
        onClearAll={() => setNotifications([])}
        onDismiss={id => setNotifications(prev => prev.filter(n => n.id !== id))}
      />

      {/* 9. Lock Screen (SDDM) */}
      <LockScreen
        isLocked={isLocked}
        onUnlock={() => setIsLocked(false)}
        onPowerDialog={() => setIsPowerDialogOpen(true)}
      />

      {/* 10. Power Action Modal */}
      <PowerDialog
        isOpen={isPowerDialogOpen}
        onClose={() => setIsPowerDialogOpen(false)}
        onConfirm={handlePowerAction}
      />

      {/* 11. Rebooting Screen Simulation */}
      {isRebooting && (
        <div className="fixed inset-0 z-50 bg-[#121214] flex flex-col items-center justify-center text-zinc-100 font-mono p-8 select-none">
          <div className="flex flex-col items-center gap-4">
            <svg className="w-16 h-16 animate-spin" viewBox="0 0 300 300" fill="none">
              <path
                d="M150 20 L35 265 L88 250 L150 135 L212 250 L265 265 Z"
                fill="#649bd4"
              />
            </svg>
            <div className="text-center space-y-1">
              <h3 className="text-lg font-semibold font-sans text-zinc-100">Rebooting Arch Linux ARM...</h3>
              <p className="text-xs text-zinc-500 font-mono">Kernel 6.12.4-arch1-arm64 • systemd restart</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
