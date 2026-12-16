import { PacmanPackage } from '../types/system';
import { vfs } from './filesystem';

export const DEFAULT_PACKAGES: PacmanPackage[] = [
  // Core system
  {
    name: 'linux-aarch64',
    version: '6.12.4-arch1',
    description: 'Arch Linux ARM Kernel and modules for 64-bit ARM platforms',
    repo: 'alarm',
    architecture: 'aarch64',
    size: '86.4 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'System',
    icon: 'Cpu',
  },
  {
    name: 'bash',
    version: '5.2.37-1',
    description: 'The GNU Bourne Again shell',
    repo: 'core',
    architecture: 'aarch64',
    size: '8.2 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'System',
    commandName: 'bash',
    icon: 'Terminal',
  },
  {
    name: 'pacman',
    version: '6.1.0-4',
    description: 'A library-based package manager with dependency support',
    repo: 'core',
    architecture: 'aarch64',
    size: '4.8 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'System',
    commandName: 'pacman',
    icon: 'Package',
  },
  {
    name: 'systemd',
    version: '256.7-1',
    description: 'System and Service Manager for Linux',
    repo: 'core',
    architecture: 'aarch64',
    size: '28.1 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'System',
    commandName: 'systemctl',
    icon: 'Settings',
  },
  {
    name: 'sudo',
    version: '1.9.16-1',
    description: 'Give certain users the ability to run some commands as root',
    repo: 'core',
    architecture: 'aarch64',
    size: '4.2 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'System',
    commandName: 'sudo',
    icon: 'Shield',
  },
  {
    name: 'coreutils',
    version: '9.5-1',
    description: 'The basic file, shell and text manipulation utilities of the GNU operating system',
    repo: 'core',
    architecture: 'aarch64',
    size: '15.6 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'System',
    icon: 'Folder',
  },
  // Desktop environment & Applications
  {
    name: 'plasma-desktop',
    version: '6.2.4-1',
    description: 'KDE Plasma Desktop Shell and Workspace components',
    repo: 'extra',
    architecture: 'aarch64',
    size: '48.2 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'Desktop',
    icon: 'Layout',
  },
  {
    name: 'alacritty',
    version: '0.14.0-2',
    description: 'A cross-platform, GPU-accelerated terminal emulator',
    repo: 'extra',
    architecture: 'aarch64',
    size: '12.4 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'Utilities',
    commandName: 'alacritty',
    isApp: true,
    icon: 'Terminal',
  },
  {
    name: 'dolphin',
    version: '24.12.0-1',
    description: 'KDE File Manager with tabbed browsing and split views',
    repo: 'extra',
    architecture: 'aarch64',
    size: '18.9 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'Utilities',
    commandName: 'dolphin',
    isApp: true,
    icon: 'FolderTree',
  },
  {
    name: 'kate',
    version: '24.12.0-1',
    description: 'Advanced text editor with syntax highlighting and code editing',
    repo: 'extra',
    architecture: 'aarch64',
    size: '22.3 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'Utilities',
    commandName: 'kate',
    isApp: true,
    icon: 'FileCode',
  },
  {
    name: 'chromium',
    version: '131.0.6778.85-1',
    description: 'A web browser built for speed, simplicity, and security (ARM64 build)',
    repo: 'extra',
    architecture: 'aarch64',
    size: '215.0 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'Internet',
    commandName: 'chromium',
    isApp: true,
    icon: 'Globe',
  },
  {
    name: 'btop',
    version: '1.4.0-1',
    description: 'Resource monitor that shows usage and stats for processor, memory, disks, network and processes',
    repo: 'extra',
    architecture: 'aarch64',
    size: '3.1 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'System',
    commandName: 'btop',
    isApp: true,
    icon: 'Activity',
  },
  {
    name: 'fastfetch',
    version: '2.31.0-1',
    description: 'Like neofetch, but much faster because written mainly in C',
    repo: 'extra',
    architecture: 'aarch64',
    size: '1.8 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'Utilities',
    commandName: 'fastfetch',
    icon: 'Info',
  },
  {
    name: 'gwenview',
    version: '24.12.0-1',
    description: 'Fast and easy to use image viewer for KDE',
    repo: 'extra',
    architecture: 'aarch64',
    size: '14.2 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'Multimedia',
    commandName: 'gwenview',
    isApp: true,
    icon: 'Image',
  },
  {
    name: 'elisa',
    version: '24.12.0-1',
    description: 'Simple and elegant KDE music player',
    repo: 'extra',
    architecture: 'aarch64',
    size: '11.5 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'Multimedia',
    commandName: 'elisa',
    isApp: true,
    icon: 'Music',
  },
  {
    name: 'systemsettings',
    version: '6.2.4-1',
    description: 'KDE System Settings Control Center',
    repo: 'extra',
    architecture: 'aarch64',
    size: '9.8 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'System',
    commandName: 'systemsettings',
    isApp: true,
    icon: 'Sliders',
  },
  {
    name: 'pamac-aur',
    version: '11.7.2-1',
    description: 'A Graphical Package Manager using ALPM with AUR and Flatpak support',
    repo: 'extra',
    architecture: 'aarch64',
    size: '7.4 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'System',
    commandName: 'pamac',
    isApp: true,
    icon: 'Store',
  },
  // Available to install
  {
    name: 'cmatrix',
    version: '2.0-2',
    description: 'Matrix-like screensaver in the terminal with customizable colors',
    repo: 'extra',
    architecture: 'aarch64',
    size: '240 KiB',
    installed: false,
    category: 'Games',
    commandName: 'cmatrix',
    icon: 'TerminalSquare',
  },
  {
    name: 'git',
    version: '2.47.1-1',
    description: 'Fast, scalable, distributed revision control system',
    repo: 'extra',
    architecture: 'aarch64',
    size: '34.2 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'Development',
    commandName: 'git',
    icon: 'GitBranch',
  },
  {
    name: 'python',
    version: '3.13.1-1',
    description: 'Next generation of the python high-level scripting language',
    repo: 'extra',
    architecture: 'aarch64',
    size: '64.8 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'Development',
    commandName: 'python',
    icon: 'Code2',
  },
  {
    name: 'gcc',
    version: '14.2.1-3',
    description: 'The GNU Compiler Collection - C and C++ frontends for ARM64',
    repo: 'core',
    architecture: 'aarch64',
    size: '182.0 MiB',
    installed: false,
    category: 'Development',
    commandName: 'gcc',
    icon: 'Binary',
  },
  {
    name: 'android-studio',
    version: '2024.3.1-aarch64',
    description: 'Official Android Studio IDE ported for ARM64 desktop with Jetpack Compose & Virtual Device Emulator',
    repo: 'aur',
    architecture: 'aarch64',
    size: '1.18 GiB',
    installed: true,
    installDate: '2026-12-09',
    category: 'Development',
    commandName: 'android-studio',
    isApp: true,
    icon: 'Code2',
  },
  {
    name: 'android-sdk-platform-tools',
    version: '35.0.2-1',
    description: 'Android SDK Platform-Tools (adb, fastboot) compiled for aarch64',
    repo: 'extra',
    architecture: 'aarch64',
    size: '24.6 MiB',
    installed: true,
    installDate: '2026-12-09',
    category: 'Development',
    commandName: 'adb',
    icon: 'Smartphone',
  },
  {
    name: 'gradle',
    version: '8.11.1-1',
    description: 'Powerful build automation system for Android Kotlin/Compose ARM64 builds',
    repo: 'extra',
    architecture: 'any',
    size: '142.0 MiB',
    installed: true,
    installDate: '2026-12-09',
    category: 'Development',
    commandName: 'gradle',
    icon: 'Hammer',
  },
  {
    name: 'jdk21-openjdk',
    version: '21.0.5.u11-1',
    description: 'OpenJDK 21 Java Development Kit for ARM64 workstation',
    repo: 'extra',
    architecture: 'aarch64',
    size: '286.0 MiB',
    installed: true,
    installDate: '2026-12-09',
    category: 'Development',
    commandName: 'javac',
    icon: 'Coffee',
  },
  {
    name: 'rust',
    version: '1.83.0-1',
    description: 'Systems programming language focused on safety, speed, and concurrency',
    repo: 'extra',
    architecture: 'aarch64',
    size: '228.0 MiB',
    installed: false,
    category: 'Development',
    commandName: 'rustc',
    icon: 'Wrench',
  },
  {
    name: 'nano',
    version: '8.2-1',
    description: 'Pico editor clone with syntax highlighting and mouse support',
    repo: 'core',
    architecture: 'aarch64',
    size: '2.4 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'Utilities',
    commandName: 'nano',
    icon: 'FileEdit',
  },
  {
    name: 'htop',
    version: '3.3.0-1',
    description: 'Interactive process viewer with color-coded multi-core CPU meters',
    repo: 'extra',
    architecture: 'aarch64',
    size: '520 KiB',
    installed: false,
    category: 'System',
    commandName: 'htop',
    icon: 'Gauge',
  },
  {
    name: 'gimp',
    version: '3.0.0-1',
    description: 'GNU Image Manipulation Program for digital retouching and painting',
    repo: 'extra',
    architecture: 'aarch64',
    size: '112.5 MiB',
    installed: false,
    category: 'Multimedia',
    commandName: 'gimp',
    isApp: true,
    icon: 'Palette',
  },
  {
    name: 'vlc',
    version: '3.0.21-3',
    description: 'Multi-platform MPEG, VCD/DVD, and DivX player with hardware acceleration',
    repo: 'extra',
    architecture: 'aarch64',
    size: '68.0 MiB',
    installed: false,
    category: 'Multimedia',
    commandName: 'vlc',
    isApp: true,
    icon: 'Video',
  },
  {
    name: 'yay',
    version: '12.4.2-1',
    description: 'Yet another yogurt. Pacman wrapper and AUR helper written in Go',
    repo: 'aur',
    architecture: 'aarch64',
    size: '7.8 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'System',
    commandName: 'yay',
    icon: 'Box',
  },
  {
    name: 'doom-arm64',
    version: '1.12.0-1',
    description: 'Hardware-accelerated Vulkan/RADV DOOM arena engine compiled natively for ARM64',
    repo: 'aur',
    architecture: 'aarch64',
    size: '28.5 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'Games',
    commandName: 'doom',
    isApp: true,
    icon: 'Gamepad2',
  },
  {
    name: 'vulkan-radeon',
    version: '24.3.2-1',
    description: 'Open-source Vulkan RADV driver for AMD RDNA 3 Radeon RX discrete GPUs',
    repo: 'extra',
    architecture: 'aarch64',
    size: '42.6 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'System',
    commandName: 'vulkaninfo',
    icon: 'Cpu',
  },
  {
    name: 'mesa',
    version: '24.3.2-1',
    description: 'Open-source OpenGL 4.6 & Gallium3D graphics stack for Linux ARM64',
    repo: 'extra',
    architecture: 'aarch64',
    size: '56.4 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'System',
    commandName: 'glxinfo',
    icon: 'Layers',
  },
  {
    name: 'gamemode',
    version: '1.8.2-1',
    description: 'Daemon & library optimizing Linux CPU/GPU governors and I/O priority for gaming',
    repo: 'extra',
    architecture: 'aarch64',
    size: '1.4 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'Games',
    commandName: 'gamemoded',
    icon: 'Zap',
  },
  {
    name: 'mangohud',
    version: '0.7.2-1',
    description: 'Vulkan and OpenGL performance HUD overlay for FPS, VRAM, GPU power, and temps',
    repo: 'extra',
    architecture: 'aarch64',
    size: '4.1 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'Games',
    icon: 'Activity',
  },
  {
    name: 'vkmark',
    version: '2025.01-1',
    description: 'Vulkan GPU Studio & real-time 3D shader stress benchmark suite',
    repo: 'extra',
    architecture: 'aarch64',
    size: '16.2 MiB',
    installed: true,
    installDate: '2026-03-01',
    category: 'System',
    commandName: 'vkmark',
    isApp: true,
    icon: 'Box',
  },
  {
    name: 'blender',
    version: '4.3.0-1',
    description: '3D creation suite with HIP/Vulkan GPU cycles rendering support on ARM64',
    repo: 'extra',
    architecture: 'aarch64',
    size: '312.0 MiB',
    installed: false,
    category: 'Multimedia',
    commandName: 'blender',
    icon: 'Box',
  },
  {
    name: 'godot',
    version: '4.3-1',
    description: 'Cross-platform 2D and 3D Vulkan game engine compiled for aarch64',
    repo: 'extra',
    architecture: 'aarch64',
    size: '118.4 MiB',
    installed: false,
    category: 'Games',
    commandName: 'godot',
    icon: 'Gamepad2',
  },
  {
    name: 'cod-black-ops-1',
    version: '1.0-base',
    description: 'Call of Duty: Black Ops generic base game installation (/home/alarm/Games/Black_Ops_1)',
    repo: 'aur',
    architecture: 'aarch64',
    size: '11.8 GiB',
    installed: true,
    installDate: '2026-12-08',
    category: 'Games',
    commandName: 'games',
    isApp: true,
    icon: 'Gamepad2',
  },
  {
    name: 'cod-black-ops-2',
    version: '1.0-base',
    description: 'Call of Duty: Black Ops II generic base game installation (/home/alarm/Games/Black_Ops_2)',
    repo: 'aur',
    architecture: 'aarch64',
    size: '16.4 GiB',
    installed: true,
    installDate: '2026-12-08',
    category: 'Games',
    commandName: 'games',
    isApp: true,
    icon: 'Gamepad2',
  },
  {
    name: 'cod-black-ops-3',
    version: '1.0-base',
    description: 'Call of Duty: Black Ops III generic base game installation (/home/alarm/Games/Black_Ops_3)',
    repo: 'aur',
    architecture: 'aarch64',
    size: '48.2 GiB',
    installed: true,
    installDate: '2026-12-08',
    category: 'Games',
    commandName: 'games',
    isApp: true,
    icon: 'Gamepad2',
  },
  {
    name: 'cod-black-ops-4',
    version: '1.0-base',
    description: 'Call of Duty: Black Ops 4 generic base game installation (/home/alarm/Games/Black_Ops_4)',
    repo: 'aur',
    architecture: 'aarch64',
    size: '68.5 GiB',
    installed: true,
    installDate: '2026-12-08',
    category: 'Games',
    commandName: 'games',
    isApp: true,
    icon: 'Gamepad2',
  },
  {
    name: 'cod-black-ops-6',
    version: '1.0-base',
    description: 'Call of Duty: Black Ops 6 generic base game installation (/home/alarm/Games/Black_Ops_6)',
    repo: 'aur',
    architecture: 'aarch64',
    size: '84.0 GiB',
    installed: true,
    installDate: '2026-12-08',
    category: 'Games',
    commandName: 'games',
    isApp: true,
    icon: 'Gamepad2',
  },
  {
    name: 'cod-black-ops-7',
    version: '1.0-base',
    description: 'Call of Duty: Black Ops 7 generic base game installation (/home/alarm/Games/Black_Ops_7)',
    repo: 'aur',
    architecture: 'aarch64',
    size: '96.4 GiB',
    installed: true,
    installDate: '2026-12-08',
    category: 'Games',
    commandName: 'games',
    isApp: true,
    icon: 'Gamepad2',
  },
];

const PACKAGES_STORAGE_KEY = 'arch_linux_arm_packages_v1';

export class PackageManager {
  private packages: PacmanPackage[];

  constructor() {
    this.packages = this.loadPackages();
  }

  private loadPackages(): PacmanPackage[] {
    const defaults: PacmanPackage[] = JSON.parse(JSON.stringify(DEFAULT_PACKAGES));
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(PACKAGES_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const existingNames = new Set(parsed.map((p: PacmanPackage) => p.name));
            for (const def of defaults) {
              if (!existingNames.has(def.name)) {
                parsed.push(def);
              }
            }
            return parsed;
          }
        }
      }
    } catch {
      // fallback
    }
    return defaults;
  }

  public savePackages(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(PACKAGES_STORAGE_KEY, JSON.stringify(this.packages));
      }
    } catch {
      // ignore
    }
  }

  public resetPackages(): void {
    this.packages = JSON.parse(JSON.stringify(DEFAULT_PACKAGES));
    this.savePackages();
  }

  public getAllPackages(): PacmanPackage[] {
    return [...this.packages];
  }

  public getInstalledPackages(): PacmanPackage[] {
    return this.packages.filter(p => p.installed);
  }

  public findPackage(name: string): PacmanPackage | undefined {
    return this.packages.find(p => p.name.toLowerCase() === name.toLowerCase());
  }

  public searchPackages(query: string): PacmanPackage[] {
    const q = query.toLowerCase().trim();
    if (!q) return this.packages;
    return this.packages.filter(
      p => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
    );
  }

  public installPackage(name: string): { success: boolean; message: string; pkg?: PacmanPackage } {
    const pkg = this.findPackage(name);
    if (!pkg) {
      return { success: false, message: `error: target not found: ${name}` };
    }
    if (pkg.installed) {
      return { success: true, message: `warning: ${pkg.name}-${pkg.version} is up to date -- reinstalling`, pkg };
    }

    pkg.installed = true;
    pkg.installDate = new Date().toISOString().substring(0, 10);
    this.savePackages();

    // Log to virtual pacman.log
    const logPath = '/var/log/pacman.log';
    const oldLog = vfs.readFile(logPath) || '';
    const now = new Date().toISOString();
    const newLog = `${oldLog}[${now}] [ALPM] installed ${pkg.name} (${pkg.version})\n`;
    vfs.writeFile(logPath, newLog, 'root');

    // Create binary link in /usr/bin if commandName exists
    if (pkg.commandName) {
      vfs.writeFile(`/usr/bin/${pkg.commandName}`, `#!/bin/sh\n# ${pkg.name} executable for aarch64\n`, 'root');
    }

    return { success: true, message: `installed ${pkg.name} (${pkg.version})`, pkg };
  }

  public removePackage(name: string): { success: boolean; message: string; pkg?: PacmanPackage } {
    const pkg = this.findPackage(name);
    if (!pkg) {
      return { success: false, message: `error: target not found: ${name}` };
    }
    if (!pkg.installed) {
      return { success: false, message: `error: package '${pkg.name}' is not installed` };
    }
    if (pkg.name === 'pacman' || pkg.name === 'bash' || pkg.name === 'linux-aarch64' || pkg.name === 'plasma-desktop') {
      return { success: false, message: `error: failed to prepare transaction (cannot remove essential package '${pkg.name}')` };
    }

    pkg.installed = false;
    this.savePackages();

    // Log to virtual pacman.log
    const logPath = '/var/log/pacman.log';
    const oldLog = vfs.readFile(logPath) || '';
    const now = new Date().toISOString();
    const newLog = `${oldLog}[${now}] [ALPM] removed ${pkg.name} (${pkg.version})\n`;
    vfs.writeFile(logPath, newLog, 'root');

    if (pkg.commandName) {
      vfs.deleteNode(`/usr/bin/${pkg.commandName}`);
    }

    return { success: true, message: `removed ${pkg.name} (${pkg.version})`, pkg };
  }
}

export const packageManager = new PackageManager();
