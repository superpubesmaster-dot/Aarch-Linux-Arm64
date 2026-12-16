import { FSNode } from '../types/system';
import { ANDROID_PROJECTS_ROOT, createProjectFilesMap } from '../utils/androidIde';

export const INITIAL_ARCH_FS: Record<string, FSNode> = {
  '/': {
    path: '/',
    name: '/',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/bin': {
    path: '/bin',
    name: 'bin',
    type: 'dir',
    size: 4096,
    permissions: 'lrwxrwxrwx',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/boot': {
    path: '/boot',
    name: 'boot',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/boot/Image': {
    path: '/boot/Image',
    name: 'Image',
    type: 'file',
    content: '[ARM64 Linux Kernel Binary 6.12.4-arch1-arm64 (aarch64)]',
    size: 38459120,
    permissions: '-rwxr-xr-x',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/boot/initramfs-linux.img': {
    path: '/boot/initramfs-linux.img',
    name: 'initramfs-linux.img',
    type: 'file',
    content: '[initramfs CPIO archive for Arch Linux ARM]',
    size: 14205840,
    permissions: '-rw-r--r--',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/boot/dtbs': {
    path: '/boot/dtbs',
    name: 'dtbs',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/boot/dtbs/bcm2712-rpi-5-b.dtb': {
    path: '/boot/dtbs/bcm2712-rpi-5-b.dtb',
    name: 'bcm2712-rpi-5-b.dtb',
    type: 'file',
    content: '[Device Tree Blob: Broadcom BCM2712 Cortex-A76 8-core ARM64]',
    size: 89450,
    permissions: '-rw-r--r--',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/dev': {
    path: '/dev',
    name: 'dev',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/etc': {
    path: '/etc',
    name: 'etc',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/etc/hostname': {
    path: '/etc/hostname',
    name: 'hostname',
    type: 'file',
    content: 'archlinux-arm\n',
    size: 14,
    permissions: '-rw-r--r--',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/etc/issue': {
    path: '/etc/issue',
    name: 'issue',
    type: 'file',
    content: 'Arch Linux ARM (\\l) - aarch64\n\n',
    size: 32,
    permissions: '-rw-r--r--',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/etc/os-release': {
    path: '/etc/os-release',
    name: 'os-release',
    type: 'file',
    content: `NAME="Arch Linux ARM"
PRETTY_NAME="Arch Linux ARM (aarch64)"
ID=archarm
ID_LIKE=arch
BUILD_ID=rolling
ANSI_COLOR="38;2;23;147;209"
HOME_URL="https://archlinuxarm.org/"
SUPPORT_URL="https://archlinuxarm.org/forum"
BUG_REPORT_URL="https://github.com/archlinuxarm/PKGBUILDs/issues"
ARCHITECTURE="aarch64"
`,
    size: 260,
    permissions: '-rw-r--r--',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/etc/pacman.conf': {
    path: '/etc/pacman.conf',
    name: 'pacman.conf',
    type: 'file',
    content: `# /etc/pacman.conf
[options]
HoldPkg     = pacman glibc
Architecture = aarch64
Color
CheckSpace
VerbosePkgLists
ParallelDownloads = 5
ILoveCandy

[core]
Include = /etc/pacman.d/mirrorlist

[extra]
Include = /etc/pacman.d/mirrorlist

[alarm]
Include = /etc/pacman.d/mirrorlist

[aur]
SigLevel = Optional TrustAll
`,
    size: 290,
    permissions: '-rw-r--r--',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/etc/fstab': {
    path: '/etc/fstab',
    name: 'fstab',
    type: 'file',
    content: `# /etc/fstab: static file system information
UUID=7a8b9c0d-e1f2-4a3b-9c8d-7e6f5a4b3c2d  /          ext4    defaults,noatime,commit=60  0 1
UUID=1234-ABCD                             /boot      vfat    defaults                    0 2
tmpfs                                      /tmp       tmpfs   defaults,noatime,mode=1777  0 0
`,
    size: 280,
    permissions: '-rw-r--r--',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/home': {
    path: '/home',
    name: 'home',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/home/alarm': {
    path: '/home/alarm',
    name: 'alarm',
    type: 'dir',
    size: 4096,
    permissions: 'drwx------',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-03-01 08:00',
  },
  '/home/alarm/Desktop': {
    path: '/home/alarm/Desktop',
    name: 'Desktop',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-03-01 08:00',
  },
  '/home/alarm/Desktop/Welcome_Arch_ARM.txt': {
    path: '/home/alarm/Desktop/Welcome_Arch_ARM.txt',
    name: 'Welcome_Arch_ARM.txt',
    type: 'file',
    content: `==========================================================
 Welcome to Arch Linux ARM (aarch64) Workstation!
==========================================================

Architecture: 64-bit ARM (aarch64 / ARMv8.2-A)
Discrete GPU: AMD Radeon RX 7800 XT (16 GiB GDDR6 · PCIe Gen4 eGPU)
Vulkan / Mesa: Vulkan 1.3 RADV · Mesa 24.3.2 · GameMode Active
User: alarm (Password-less sudo configured)
Kernel: Linux 6.12.4-arch1-arm64
Package Manager: pacman & yay (AUR helper)
Desktop Environment: Plasma 6.2.4 / KWin Wayland Experience

Quick Commands to Try in Terminal:
- fastfetch          (display system architecture & RX 7800 XT GPU)
- vulkaninfo         (inspect Vulkan 1.3 RADV device & compute queues)
- vkmark             (launch Vulkan GPU Studio 3D stress workbench)
- doom               (play hardware-accelerated Doom ARM64)
- radeontop          (view live GPU clocks, VRAM, wattage & thermal telemetry)
- gamemoded on       (enable Feral GameMode performance governor)
- lspci              (inspect PCIe Gen4 devices)
- btop               (interactive CPU/GPU/VRAM system monitor)

Enjoy the purity, speed, and bleeding edge of Arch Linux ARM!
`,
    size: 1080,
    permissions: '-rw-r--r--',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-03-01 08:00',
  },
  '/home/alarm/Desktop/system_benchmark.sh': {
    path: '/home/alarm/Desktop/system_benchmark.sh',
    name: 'system_benchmark.sh',
    type: 'file',
    content: `#!/usr/bin/env bash
# Arch Linux aarch64 + Radeon RX 7800 XT Hardware Benchmark
echo "[*] Checking AArch64 CPU Cores..."
lscpu | grep "Model name\\|Architecture\\|CPU(s)"
echo "[*] Checking Discrete PCIe GPU..."
vulkaninfo --summary
echo "[*] Measuring Memory Bandwidth..."
free -h
echo "[*] Checking NVMe / Flash Disk I/O..."
df -h /
echo "[+] System performance optimal. 8x Cortex-A76 + RX 7800 XT (37.3 TFLOPS) ready."
`,
    size: 420,
    permissions: '-rwxr-xr-x',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-03-01 08:00',
  },
  '/home/alarm/Documents': {
    path: '/home/alarm/Documents',
    name: 'Documents',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-03-01 08:00',
  },
  '/home/alarm/Documents/arch_wiki_notes.md': {
    path: '/home/alarm/Documents/arch_wiki_notes.md',
    name: 'arch_wiki_notes.md',
    type: 'file',
    content: `# Arch Linux ARM Essentials

Arch Linux ARM is an unofficial port of Arch Linux for ARM-based computers.
Our motto: Simplicity, modernism, and pragmatism.

### Pacman Flags Cheat Sheet
- \`pacman -S <pkg>\`   : Install package
- \`pacman -Syu\`       : Synchronize repos & upgrade all packages
- \`pacman -Ss <query>\`: Search repositories
- \`pacman -Q\`         : Query local packages
- \`pacman -R <pkg>\`   : Remove package
- \`yay -S <pkg>\`      : Build and install from Arch User Repository (AUR)
`,
    size: 480,
    permissions: '-rw-r--r--',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-03-01 08:00',
  },
  '/home/alarm/Downloads': {
    path: '/home/alarm/Downloads',
    name: 'Downloads',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-03-01 08:00',
  },
  '/home/alarm/Pictures': {
    path: '/home/alarm/Pictures',
    name: 'Pictures',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-03-01 08:00',
  },
  '/home/alarm/Music': {
    path: '/home/alarm/Music',
    name: 'Music',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-03-01 08:00',
  },
  '/home/alarm/Games': {
    path: '/home/alarm/Games',
    name: 'Games',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-12-08 17:30',
  },
  '/home/alarm/Games/README_GAMES.txt': {
    path: '/home/alarm/Games/README_GAMES.txt',
    name: 'README_GAMES.txt',
    type: 'file',
    content: `Arch Linux ARM (aarch64) - Games Library (/home/alarm/Games)
GPU: AMD Radeon RX 7800 XT (Vulkan 1.3 RADV / DXVK 2.5 / Proton 9.0)

Installed Base Games (Local Play & Online Platform Auth Ready):
- Black_Ops_1  (Call of Duty: Black Ops · Base v1.0)
- Black_Ops_2  (Call of Duty: Black Ops II · Base v1.0)
- Black_Ops_3  (Call of Duty: Black Ops III · Base v1.0)
- Black_Ops_4  (Call of Duty: Black Ops 4 · Base v1.0)
- Black_Ops_6  (Call of Duty: Black Ops 6 · Base v1.0)
- Black_Ops_7  (Call of Duty: Black Ops 7 · Base v1.0)

Run 'games' in terminal or open the Games icon on the Desktop to play locally or log in with Steam, Battle.net, Xbox, PSN, or Activision ID for online play.
`,
    size: 640,
    permissions: '-rw-r--r--',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-12-08 17:30',
  },
  '/home/alarm/Games/Black_Ops_1': {
    path: '/home/alarm/Games/Black_Ops_1',
    name: 'Black_Ops_1',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-12-08 17:30',
  },
  '/home/alarm/Games/Black_Ops_1/launch_local.sh': {
    path: '/home/alarm/Games/Black_Ops_1/launch_local.sh',
    name: 'launch_local.sh',
    type: 'file',
    content: `#!/usr/bin/env bash
# Call of Duty: Black Ops (Base Install) - Local / LAN Launcher
export PROTON_ENABLE_NVAPI=0
export DXVK_HUD=compiler
echo "[CoD: Black Ops 1] Starting Base Build via Proton 9.0 + RADV Vulkan..."
exec games --title bo1 --mode local
`,
    size: 235,
    permissions: '-rwxr-xr-x',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-12-08 17:30',
  },
  '/home/alarm/Games/Black_Ops_1/base_manifest.json': {
    path: '/home/alarm/Games/Black_Ops_1/base_manifest.json',
    name: 'base_manifest.json',
    type: 'file',
    content: `{\n  "title": "Call of Duty: Black Ops",\n  "edition": "Generic Base Installation",\n  "build": "1.0-arm64-dxvk",\n  "installSizeGiB": 11.8,\n  "localPlay": true,\n  "onlinePlatforms": ["steam", "xbox", "psn", "activision"]\n}\n`,
    size: 218,
    permissions: '-rw-r--r--',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-12-08 17:30',
  },
  '/home/alarm/Games/Black_Ops_2': {
    path: '/home/alarm/Games/Black_Ops_2',
    name: 'Black_Ops_2',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-12-08 17:30',
  },
  '/home/alarm/Games/Black_Ops_2/launch_local.sh': {
    path: '/home/alarm/Games/Black_Ops_2/launch_local.sh',
    name: 'launch_local.sh',
    type: 'file',
    content: `#!/usr/bin/env bash
# Call of Duty: Black Ops II (Base Install) - Local / LAN Launcher
echo "[CoD: Black Ops 2] Starting Base Build via Proton 9.0 + RADV Vulkan..."
exec games --title bo2 --mode local
`,
    size: 185,
    permissions: '-rwxr-xr-x',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-12-08 17:30',
  },
  '/home/alarm/Games/Black_Ops_2/base_manifest.json': {
    path: '/home/alarm/Games/Black_Ops_2/base_manifest.json',
    name: 'base_manifest.json',
    type: 'file',
    content: `{\n  "title": "Call of Duty: Black Ops II",\n  "edition": "Generic Base Installation",\n  "build": "1.0-arm64-dxvk",\n  "installSizeGiB": 16.4,\n  "localPlay": true,\n  "onlinePlatforms": ["steam", "xbox", "psn", "activision"]\n}\n`,
    size: 221,
    permissions: '-rw-r--r--',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-12-08 17:30',
  },
  '/home/alarm/Games/Black_Ops_3': {
    path: '/home/alarm/Games/Black_Ops_3',
    name: 'Black_Ops_3',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-12-08 17:30',
  },
  '/home/alarm/Games/Black_Ops_3/launch_local.sh': {
    path: '/home/alarm/Games/Black_Ops_3/launch_local.sh',
    name: 'launch_local.sh',
    type: 'file',
    content: `#!/usr/bin/env bash
# Call of Duty: Black Ops III (Base Install) - Local / LAN Launcher
echo "[CoD: Black Ops 3] Starting Base Build via Proton 9.0 + RADV Vulkan..."
exec games --title bo3 --mode local
`,
    size: 186,
    permissions: '-rwxr-xr-x',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-12-08 17:30',
  },
  '/home/alarm/Games/Black_Ops_3/base_manifest.json': {
    path: '/home/alarm/Games/Black_Ops_3/base_manifest.json',
    name: 'base_manifest.json',
    type: 'file',
    content: `{\n  "title": "Call of Duty: Black Ops III",\n  "edition": "Generic Base Installation",\n  "build": "1.0-arm64-dxvk",\n  "installSizeGiB": 48.2,\n  "localPlay": true,\n  "onlinePlatforms": ["steam", "xbox", "psn", "activision"]\n}\n`,
    size: 222,
    permissions: '-rw-r--r--',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-12-08 17:30',
  },
  '/home/alarm/Games/Black_Ops_4': {
    path: '/home/alarm/Games/Black_Ops_4',
    name: 'Black_Ops_4',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-12-08 17:30',
  },
  '/home/alarm/Games/Black_Ops_4/launch_local.sh': {
    path: '/home/alarm/Games/Black_Ops_4/launch_local.sh',
    name: 'launch_local.sh',
    type: 'file',
    content: `#!/usr/bin/env bash
# Call of Duty: Black Ops 4 (Base Install) - Local / LAN Launcher
echo "[CoD: Black Ops 4] Starting Base Build via Proton 9.0 + RADV Vulkan..."
exec games --title bo4 --mode local
`,
    size: 184,
    permissions: '-rwxr-xr-x',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-12-08 17:30',
  },
  '/home/alarm/Games/Black_Ops_4/base_manifest.json': {
    path: '/home/alarm/Games/Black_Ops_4/base_manifest.json',
    name: 'base_manifest.json',
    type: 'file',
    content: `{\n  "title": "Call of Duty: Black Ops 4",\n  "edition": "Generic Base Installation",\n  "build": "1.0-arm64-dxvk",\n  "installSizeGiB": 68.5,\n  "localPlay": true,\n  "onlinePlatforms": ["battlenet", "xbox", "psn", "activision"]\n}\n`,
    size: 224,
    permissions: '-rw-r--r--',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-12-08 17:30',
  },
  '/home/alarm/Games/Black_Ops_6': {
    path: '/home/alarm/Games/Black_Ops_6',
    name: 'Black_Ops_6',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-12-08 17:30',
  },
  '/home/alarm/Games/Black_Ops_6/launch_local.sh': {
    path: '/home/alarm/Games/Black_Ops_6/launch_local.sh',
    name: 'launch_local.sh',
    type: 'file',
    content: `#!/usr/bin/env bash
# Call of Duty: Black Ops 6 (Base Install) - Local / LAN Launcher
echo "[CoD: Black Ops 6] Starting Base Build via Proton 9.0 + RADV Vulkan..."
exec games --title bo6 --mode local
`,
    size: 184,
    permissions: '-rwxr-xr-x',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-12-08 17:30',
  },
  '/home/alarm/Games/Black_Ops_6/base_manifest.json': {
    path: '/home/alarm/Games/Black_Ops_6/base_manifest.json',
    name: 'base_manifest.json',
    type: 'file',
    content: `{\n  "title": "Call of Duty: Black Ops 6",\n  "edition": "Generic Base Installation",\n  "build": "1.0-arm64-dxvk",\n  "installSizeGiB": 84.0,\n  "localPlay": true,\n  "onlinePlatforms": ["steam", "battlenet", "xbox", "psn", "activision"]\n}\n`,
    size: 233,
    permissions: '-rw-r--r--',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-12-08 17:30',
  },
  '/home/alarm/Games/Black_Ops_7': {
    path: '/home/alarm/Games/Black_Ops_7',
    name: 'Black_Ops_7',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-12-08 17:30',
  },
  '/home/alarm/Games/Black_Ops_7/launch_local.sh': {
    path: '/home/alarm/Games/Black_Ops_7/launch_local.sh',
    name: 'launch_local.sh',
    type: 'file',
    content: `#!/usr/bin/env bash
# Call of Duty: Black Ops 7 (Base Install) - Local / LAN Launcher
echo "[CoD: Black Ops 7] Starting Base Build via Proton 9.0 + RADV Vulkan..."
exec games --title bo7 --mode local
`,
    size: 184,
    permissions: '-rwxr-xr-x',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-12-08 17:30',
  },
  '/home/alarm/Games/Black_Ops_7/base_manifest.json': {
    path: '/home/alarm/Games/Black_Ops_7/base_manifest.json',
    name: 'base_manifest.json',
    type: 'file',
    content: `{\n  "title": "Call of Duty: Black Ops 7",\n  "edition": "Generic Base Installation",\n  "build": "1.0-arm64-dxvk",\n  "installSizeGiB": 96.4,\n  "localPlay": true,\n  "onlinePlatforms": ["steam", "battlenet", "xbox", "psn", "activision"]\n}\n`,
    size: 233,
    permissions: '-rw-r--r--',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-12-08 17:30',
  },
  '/home/alarm/.bashrc': {
    path: '/home/alarm/.bashrc',
    name: '.bashrc',
    type: 'file',
    content: `# ~/.bashrc for Arch Linux ARM
export PS1='\\[\\033[01;32m\\]\\u@\\h\\[\\033[00m\\]:\\[\\033[01;34m\\]\\w\\[\\033[00m\\]\\$ '
alias ls='ls --color=auto'
alias ll='ls -la'
alias update='sudo pacman -Syu'
alias neofetch='fastfetch'
alias grep='grep --color=auto'
`,
    size: 210,
    permissions: '-rw-r--r--',
    owner: 'alarm',
    group: 'alarm',
    modified: '2026-03-01 08:00',
  },
  '/proc': {
    path: '/proc',
    name: 'proc',
    type: 'dir',
    size: 4096,
    permissions: 'dr-xr-xr-x',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/proc/cpuinfo': {
    path: '/proc/cpuinfo',
    name: 'cpuinfo',
    type: 'file',
    content: `processor	: 0
BogoMIPS	: 108.00
Features	: fp asimd evtstrm aes pmull sha1 sha2 crc32 atomics fphp asimdhp cpuid asimdrdm jscvt fcma lrcpc dcpop sha3 sm3 sm4 asimddp sha512 sve sve2
CPU implementer	: 0x41
CPU architecture: 8
CPU variant	: 0x4
CPU part	: 0xd0b
CPU revision	: 1

Hardware	: Broadcom BCM2712 Cortex-A76 + PCIe Gen4 Radeon RX 7800 XT eGPU
Model		: Arch Linux ARM Workstation (aarch64)
`,
    size: 405,
    permissions: '-r--r--r--',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/proc/version': {
    path: '/proc/version',
    name: 'version',
    type: 'file',
    content: 'Linux version 6.12.4-arch1-arm64 (gcc 14.2.1 20260101, GNU ld 2.43) #1 SMP PREEMPT_DYNAMIC\n',
    size: 96,
    permissions: '-r--r--r--',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/proc/meminfo': {
    path: '/proc/meminfo',
    name: 'meminfo',
    type: 'file',
    content: `MemTotal:       16384000 kB
MemFree:        11428400 kB
MemAvailable:   13142000 kB
Buffers:          412400 kB
Cached:          2284192 kB
SwapTotal:       8388608 kB
SwapFree:        8388608 kB
`,
    size: 196,
    permissions: '-r--r--r--',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/root': {
    path: '/root',
    name: 'root',
    type: 'dir',
    size: 4096,
    permissions: 'drwx------',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/usr': {
    path: '/usr',
    name: 'usr',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/usr/bin': {
    path: '/usr/bin',
    name: 'bin',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/usr/share': {
    path: '/usr/share',
    name: 'share',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/var': {
    path: '/var',
    name: 'var',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/var/log': {
    path: '/var/log',
    name: 'log',
    type: 'dir',
    size: 4096,
    permissions: 'drwxr-xr-x',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
  '/var/log/pacman.log': {
    path: '/var/log/pacman.log',
    name: 'pacman.log',
    type: 'file',
    content: `[2026-03-01T08:00:10-0000] [PACMAN] Running 'pacman -S base linux-aarch64 linux-firmware'
[2026-03-01T08:00:12-0000] [ALPM] transaction started
[2026-03-01T08:00:14-0000] [ALPM] installed coreutils (9.5-1)
[2026-03-01T08:00:15-0000] [ALPM] installed bash (5.2.37-1)
[2026-03-01T08:00:18-0000] [ALPM] installed linux-aarch64 (6.12.4-arch1)
[2026-03-01T08:00:20-0000] [ALPM] installed plasma-desktop (6.2.4-1)
[2026-03-01T08:00:22-0000] [ALPM] transaction completed
`,
    size: 450,
    permissions: '-rw-r--r--',
    owner: 'root',
    group: 'root',
    modified: '2026-03-01 08:00',
  },
};

const FS_STORAGE_KEY = 'arch_linux_arm_fs_v1';

function buildInitialAndroidNodes(): Record<string, FSNode> {
  const nodes: Record<string, FSNode> = {};
  const timestamp = '2026-12-09 01:08';

  const ensureDir = (dirPath: string) => {
    const parts = dirPath.split('/').filter(Boolean);
    let cur = '';
    for (const part of parts) {
      cur += '/' + part;
      if (!nodes[cur]) {
        nodes[cur] = {
          path: cur,
          name: part,
          type: 'dir',
          size: 4096,
          permissions: 'drwxr-xr-x',
          owner: 'alarm',
          group: 'alarm',
          modified: timestamp,
        };
      }
    }
  };

  ensureDir(ANDROID_PROJECTS_ROOT);

  const starterProjects: Array<{ slug: string; template: 'compose-app' | 'vulkan-game'; pkg: string }> = [
    { slug: 'ArchComposeStarter', template: 'compose-app', pkg: 'org.archarm.portableapp' },
    { slug: 'VulkanArenaDemo', template: 'vulkan-game', pkg: 'org.archarm.vulkangame' },
  ];

  for (const proj of starterProjects) {
    const base = `${ANDROID_PROJECTS_ROOT}/${proj.slug}`;
    ensureDir(base);
    const fileMap = createProjectFilesMap(proj.slug, proj.template, proj.pkg);
    for (const [relPath, content] of Object.entries(fileMap)) {
      const fullPath = `${base}/${relPath}`;
      const parent = fullPath.substring(0, fullPath.lastIndexOf('/'));
      ensureDir(parent);
      const name = fullPath.split('/').pop() || relPath;
      nodes[fullPath] = {
        path: fullPath,
        name,
        type: 'file',
        content,
        size: content.length,
        permissions: '-rw-r--r--',
        owner: 'alarm',
        group: 'alarm',
        modified: timestamp,
      };
    }
  }

  return nodes;
}

const INITIAL_ANDROID_NODES = buildInitialAndroidNodes();

export class VirtualFileSystem {
  private tree: Record<string, FSNode>;

  constructor() {
    this.tree = this.loadFromStorage();
  }

  private loadFromStorage(): Record<string, FSNode> {
    const defaults: Record<string, FSNode> = {
      ...JSON.parse(JSON.stringify(INITIAL_ARCH_FS)),
      ...JSON.parse(JSON.stringify(INITIAL_ANDROID_NODES)),
    };
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(FS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object' && parsed['/']) {
            // Ensure newly shipped system directories/Games/AndroidStudioProjects exist for returning sessions
            for (const [key, node] of Object.entries(defaults)) {
              if (
                (key.startsWith('/home/alarm/Games') ||
                  key.startsWith(ANDROID_PROJECTS_ROOT)) &&
                !parsed[key]
              ) {
                parsed[key] = node;
              }
            }
            return parsed;
          }
        }
      }
    } catch {
      // Fallback to default
    }
    return defaults;
  }

  public saveToStorage(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(FS_STORAGE_KEY, JSON.stringify(this.tree));
      }
    } catch {
      // ignore storage error
    }
  }

  public resetToFreshInstall(): void {
    this.tree = {
      ...JSON.parse(JSON.stringify(INITIAL_ARCH_FS)),
      ...JSON.parse(JSON.stringify(INITIAL_ANDROID_NODES)),
    };
    this.saveToStorage();
  }

  public normalizePath(path: string): string {
    if (!path.startsWith('/')) {
      path = '/' + path;
    }
    const parts = path.split('/').filter(Boolean);
    const resolvedParts: string[] = [];
    for (const part of parts) {
      if (part === '.') continue;
      if (part === '..') {
        resolvedParts.pop();
      } else {
        resolvedParts.push(part);
      }
    }
    return '/' + resolvedParts.join('/');
  }

  public resolvePath(currentDir: string, targetPath: string): string {
    if (targetPath === '~' || targetPath.startsWith('~/')) {
      return this.normalizePath('/home/alarm' + targetPath.substring(1));
    }
    if (targetPath.startsWith('/')) {
      return this.normalizePath(targetPath);
    }
    const combined = currentDir === '/' ? `/${targetPath}` : `${currentDir}/${targetPath}`;
    return this.normalizePath(combined);
  }

  public getNode(path: string): FSNode | undefined {
    const normalized = this.normalizePath(path);
    return this.tree[normalized];
  }

  public exists(path: string): boolean {
    return !!this.getNode(path);
  }

  public isDir(path: string): boolean {
    const node = this.getNode(path);
    return !!node && node.type === 'dir';
  }

  public isFile(path: string): boolean {
    const node = this.getNode(path);
    return !!node && node.type === 'file';
  }

  public readFile(path: string): string | null {
    const node = this.getNode(path);
    if (!node || node.type !== 'file') return null;
    return node.content ?? '';
  }

  public writeFile(path: string, content: string, owner: string = 'alarm'): boolean {
    const normalized = this.normalizePath(path);
    const parts = normalized.split('/').filter(Boolean);
    if (parts.length === 0) return false;

    const fileName = parts[parts.length - 1];
    const parentDir = parts.length === 1 ? '/' : '/' + parts.slice(0, -1).join('/');

    if (!this.exists(parentDir)) {
      this.createDir(parentDir, true, owner);
    }

    const existing = this.tree[normalized];
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);

    this.tree[normalized] = {
      path: normalized,
      name: fileName,
      type: 'file',
      content,
      size: content.length,
      permissions: existing?.permissions || '-rw-r--r--',
      owner: existing?.owner || owner,
      group: existing?.group || owner,
      modified: now,
    };

    this.saveToStorage();
    return true;
  }

  public createDir(path: string, recursive: boolean = true, owner: string = 'alarm'): boolean {
    const normalized = this.normalizePath(path);
    if (normalized === '/') return true;

    const parts = normalized.split('/').filter(Boolean);
    let current = '';

    for (let i = 0; i < parts.length; i++) {
      current += '/' + parts[i];
      if (!this.tree[current]) {
        if (!recursive && i < parts.length - 1) {
          return false;
        }
        const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
        this.tree[current] = {
          path: current,
          name: parts[i],
          type: 'dir',
          size: 4096,
          permissions: 'drwxr-xr-x',
          owner,
          group: owner,
          modified: now,
        };
      } else if (this.tree[current].type !== 'dir') {
        return false;
      }
    }

    this.saveToStorage();
    return true;
  }

  public deleteNode(path: string, recursive: boolean = true): boolean {
    const normalized = this.normalizePath(path);
    if (normalized === '/') return false; // protect root

    if (!this.exists(normalized)) return false;

    // Delete exact node and all descendants if directory
    const toDelete: string[] = [];
    for (const key of Object.keys(this.tree)) {
      if (key === normalized || (recursive && key.startsWith(normalized + '/'))) {
        toDelete.push(key);
      }
    }

    if (!recursive && toDelete.length > 1) {
      return false; // directory not empty
    }

    for (const key of toDelete) {
      delete this.tree[key];
    }

    this.saveToStorage();
    return true;
  }

  public listDir(path: string): FSNode[] {
    const normalized = this.normalizePath(path);
    if (!this.isDir(normalized)) return [];

    const prefix = normalized === '/' ? '/' : normalized + '/';
    const items: FSNode[] = [];

    for (const [nodePath, node] of Object.entries(this.tree)) {
      if (nodePath === normalized) continue;
      if (nodePath.startsWith(prefix)) {
        const remaining = nodePath.substring(prefix.length);
        if (!remaining.includes('/')) {
          items.push(node);
        }
      }
    }

    return items.sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === 'dir' ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });
  }

  public getAllNodes(): Record<string, FSNode> {
    return { ...this.tree };
  }
}

export const vfs = new VirtualFileSystem();
