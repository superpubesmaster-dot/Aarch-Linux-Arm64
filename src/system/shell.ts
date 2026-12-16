import { vfs } from './filesystem';
import { packageManager } from './packages';
import { processManager } from './process';
import { systemd } from './systemd';
import {
  ANDROID_PROJECTS_ROOT,
  compileAndroidProject,
  runAndroidUnitTests,
} from '../utils/androidIde';

export interface CommandResult {
  output: string;
  error?: boolean;
  clear?: boolean;
  action?:
    | 'cmatrix'
    | 'btop'
    | 'nano'
    | 'reboot'
    | 'poweroff'
    | 'open_app'
    | 'net_curl'
    | 'net_ping'
    | 'net_dns'
    | 'net_ip';
  actionArg?: string;
}

export const ARCH_ARM_ASCII = `
\x1b[38;2;100;155;212m                  -'\x1b[0m
\x1b[38;2;100;155;212m                 .---.\x1b[0m
\x1b[38;2;100;155;212m                /     \\\x1b[0m
\x1b[38;2;100;155;212m               /  A    \\\x1b[0m
\x1b[38;2;100;155;212m              /   R     \\\x1b[0m
\x1b[38;2;100;155;212m             /    M      \\\x1b[0m
\x1b[38;2;100;155;212m            /      6      \\\x1b[0m
\x1b[38;2;100;155;212m           /       4       \\\x1b[0m
\x1b[38;2;100;155;212m          /   __...__       \\\x1b[0m
\x1b[38;2;100;155;212m         /  .'       '.      \\\x1b[0m
\x1b[38;2;100;155;212m        /  /           \\      \\\x1b[0m
\x1b[38;2;100;155;212m       /  |             |      \\\x1b[0m
\x1b[38;2;100;155;212m      /    '-._______.-'        \\\x1b[0m
\x1b[38;2;100;155;212m     /                           \\\x1b[0m
\x1b[38;2;100;155;212m    '-----------------------------' \x1b[0m
`;

export class ShellSession {
  public currentDir: string = '/home/alarm';
  public user: string = 'alarm';
  public hostname: string = 'archlinux-arm';
  public history: string[] = [];
  public env: Record<string, string> = {
    USER: 'alarm',
    HOME: '/home/alarm',
    SHELL: '/bin/bash',
    TERM: 'xterm-256color',
    PATH: '/usr/local/sbin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin',
    ARCH: 'aarch64',
    LANG: 'en_US.UTF-8',
  };

  public getPrompt(): string {
    const symbol = this.user === 'root' ? '#' : '$';
    let displayDir = this.currentDir;
    if (displayDir === '/home/alarm') {
      displayDir = '~';
    } else if (displayDir.startsWith('/home/alarm/')) {
      displayDir = '~' + displayDir.substring(11);
    }
    return `[${this.user}@${this.hostname} ${displayDir}]${symbol} `;
  }

  public execute(commandLine: string): CommandResult {
    const trimmed = commandLine.trim();
    if (!trimmed) {
      return { output: '' };
    }

    this.history.push(trimmed);

    // Simple pipe handling or tokenization
    const args = this.parseArgs(trimmed);
    const cmd = args[0];

    switch (cmd) {
      case 'clear':
        return { output: '', clear: true };

      case 'fastfetch':
      case 'neofetch':
        return { output: this.renderFastfetch() };

      case 'uname':
        return { output: this.handleUname(args) };

      case 'lscpu':
        return { output: this.handleLscpu() };

      case 'arch-logo':
        return { output: ARCH_ARM_ASCII };

      case 'pwd':
        return { output: this.currentDir };

      case 'whoami':
        return { output: this.user };

      case 'id':
        return {
          output:
            this.user === 'root'
              ? 'uid=0(root) gid=0(root) groups=0(root)'
              : 'uid=1000(alarm) gid=1000(alarm) groups=1000(alarm),998(wheel),991(audio),986(video)',
        };

      case 'date':
        return { output: new Date().toUTCString() };

      case 'uptime':
        return { output: this.handleUptime() };

      case 'free':
        return { output: this.handleFree(args) };

      case 'df':
        return { output: this.handleDf(args) };

      case 'ls':
        return { output: this.handleLs(args) };

      case 'cd':
        return { output: this.handleCd(args) };

      case 'cat':
        return { output: this.handleCat(args) };

      case 'mkdir':
        return { output: this.handleMkdir(args) };

      case 'touch':
        return { output: this.handleTouch(args) };

      case 'rm':
        return { output: this.handleRm(args) };

      case 'cp':
        return { output: this.handleCp(args) };

      case 'mv':
        return { output: this.handleMv(args) };

      case 'echo':
        return { output: this.handleEcho(args) };

      case 'grep':
        return { output: this.handleGrep(args) };

      case 'head':
      case 'tail':
        return { output: this.handleHeadTail(cmd, args) };

      case 'wc':
        return { output: this.handleWc(args) };

      case 'pacman':
        return this.handlePacman(args);

      case 'yay':
      case 'paru':
        return this.handleYay(args);

      case 'systemctl':
        return this.handleSystemctl(args);

      case 'journalctl':
        return { output: this.handleJournalctl(args) };

      case 'ps':
        return { output: this.handlePs(args) };

      case 'kill':
        return this.handleKill(args);

      case 'pkill':
        return this.handlePkill(args);

      case 'top':
      case 'htop':
      case 'btop':
        return { output: '', action: 'btop' };

      case 'cmatrix':
        return { output: '', action: 'cmatrix' };

      case 'nano':
      case 'vim':
      case 'vi':
        return { output: '', action: 'nano', actionArg: args[1] };

      case 'dolphin':
      case 'thunar':
        return { output: 'Opening Dolphin File Manager...', action: 'open_app', actionArg: 'dolphin' };

      case 'chromium':
      case 'browser':
        return { output: 'Launching Chromium ARM64...', action: 'open_app', actionArg: 'chromium' };

      case 'netsuite':
      case 'nmtui':
      case 'firewall':
      case 'speedtest':
      case 'iftop':
        return {
          output: 'Opening Host Network & Security Suite...',
          action: 'open_app',
          actionArg: 'net-suite',
        };

      case 'kate':
        return { output: 'Opening Kate Advanced Editor...', action: 'open_app', actionArg: 'kate' };

      case 'pamac':
        return { output: 'Opening Pamac Software Center...', action: 'open_app', actionArg: 'pamac' };

      case 'vkmark':
      case 'gpu-studio':
      case 'gpu-bench':
      case 'glxgears':
        return { output: 'Launching Vulkan GPU Studio (RDNA 3 / 3D Shader Workbench)...', action: 'open_app', actionArg: 'gpu-studio' };

      case 'games':
      case 'cod':
      case 'blackops':
        return {
          output: 'Opening Games Folder (/home/alarm/Games — Call of Duty: Black Ops 1, 2, 3, 4, 6 & 7)...',
          action: 'open_app',
          actionArg: 'games-folder',
        };

      case 'doom':
        return { output: 'Launching DOOM ARM64 (RADV Vulkan + GameMode)...', action: 'open_app', actionArg: 'doom' };

      case 'android-studio':
      case 'studio':
        return {
          output: 'Launching Android Studio ARM64 IDE (/home/alarm/AndroidStudioProjects)...',
          action: 'open_app',
          actionArg: 'android-studio',
        };

      case 'adb':
        return {
          output: `Android Debug Bridge version 1.0.41 (aarch64-linux-gnu)
List of devices attached
emulator-5554          device product:tokay model:Pixel_9_Pro_ARM64 transport_id:1
emulator-5556          offline product:tangorpro model:Pixel_Tablet_11_ARM64`,
        };

      case 'gradle':
      case 'gradlew':
      case './gradlew':
        return this.handleGradleCommand(args);

      case 'vulkaninfo':
        return { output: this.handleVulkanInfo() };

      case 'glxinfo':
        return { output: this.handleGlxInfo() };

      case 'lspci':
        return { output: this.handleLspci() };

      case 'radeontop':
        return { output: this.handleRadeontop() };

      case 'gamemoded':
        return this.handleGamemoded(args);

      case 'reboot':
        return { output: 'Broadcast message from root@archlinux-arm (pts/0):\n\nThe system is going down for reboot NOW!', action: 'reboot' };

      case 'poweroff':
      case 'shutdown':
        return { output: 'Broadcast message from root@archlinux-arm (pts/0):\n\nThe system is going down for system halt NOW!', action: 'poweroff' };

      case 'sudo':
        return this.handleSudo(args);

      case 'su':
        this.user = 'root';
        return { output: 'Switched to user root.' };

      case 'exit':
        if (this.user === 'root') {
          this.user = 'alarm';
          return { output: 'exit\nLogged out as root.' };
        }
        return { output: 'exit\n(Terminal session active)' };

      case 'history':
        return { output: this.history.map((h, i) => `  ${i + 1}  ${h}`).join('\n') };

      case 'ping':
        return this.handlePing(args);

      case 'curl':
        return this.handleCurl(args);

      case 'dig':
      case 'nslookup':
        return this.handleDns(args);

      case 'ip':
      case 'ifconfig':
        return { output: this.handleIp(args), action: 'net_ip' };

      case 'help':
        return {
          output: `Arch Linux ARM (aarch64) Builtin Commands:
  fastfetch, neofetch  Display ARM64 hardware, GPU, kernel & distro banner
  curl [-I] <url>      Fetch live web resources via host internet connection
  ping <host>          Measure live TCP/HTTPS round-trip latency via host
  dig, nslookup <host> Query live DNS records (A / AAAA) via host uplink
  ip a                 Inspect local & bridged host network interfaces
  netsuite, nmtui      Launch Network & Security Suite (speed, quota, firewall)
  vulkaninfo, glxinfo  Inspect AMD RDNA 3 Vulkan 1.3 & OpenGL 4.6 stack
  lspci, radeontop     View PCIe Gen4 GPU topology & live shader telemetry
  gamemoded [status]   Control Feral GameMode & GPU performance profiles
  vkmark, gpu-studio   Launch 3D GPU shader stress workbench
  games, cod, blackops Open Games Folder (Black Ops 1, 2, 3, 4, 6 & 7)
  android-studio       Launch Android Studio ARM64 IDE (Kotlin/Compose/Gradle)
  adb, gradle          Android SDK Debug Bridge & Gradle 8.11 ARM64 CLI
  doom                 Launch Vulkan-accelerated Doom ARM64 arena
  pacman -S/Syu/Ss/Q/R Full Arch Linux ALPM package manager
  yay -S <pkg>         Arch User Repository (AUR) helper
  systemctl            Systemd service manager (status, start, stop, restart)
  ls, cd, pwd, cat     Filesystem navigation & inspections
  cmatrix, btop        Terminal digital matrix rain & CPU/GPU monitor
  uname -a, lscpu      Hardware & ARMv8-A architecture details
  sudo, su, whoami     Privilege control
`,
        };

      default:
        // Check if executable exists in /usr/bin or currentDir
        const execPath = cmd.startsWith('/')
          ? cmd
          : cmd.startsWith('./')
          ? vfs.resolvePath(this.currentDir, cmd.substring(2))
          : `/usr/bin/${cmd}`;

        if (vfs.exists(execPath)) {
          if (execPath.startsWith('/home/alarm/Games/Black_Ops_') && execPath.endsWith('.sh')) {
            return {
              output: `Launching ${execPath} via Games Hub (RADV Vulkan + GameMode)...`,
              action: 'open_app',
              actionArg: 'games-folder',
            };
          }
          const content = vfs.readFile(execPath);
          return { output: content || `Executed ${cmd}` };
        }

        return {
          output: `bash: ${cmd}: command not found\nTip: search packages with 'pacman -Ss ${cmd}'`,
          error: true,
        };
    }
  }

  private parseArgs(input: string): string[] {
    const regex = /[^\s"']+|"([^"]*)"|'([^']*)'/g;
    const matches: string[] = [];
    let match;
    while ((match = regex.exec(input)) !== null) {
      matches.push(match[1] || match[2] || match[0]);
    }
    return matches;
  }

  private renderFastfetch(): string {
    const hw = processManager.getHardwareInfo();
    const gpu = processManager.getGpuStats();
    const pkgs = packageManager.getInstalledPackages().length;
    const uptimeMins = Math.floor(hw.uptimeSeconds / 60);

    const logoLines = [
      '\x1b[38;2;100;155;212m          /\\          \x1b[0m',
      '\x1b[38;2;100;155;212m         /  \\         \x1b[0m',
      '\x1b[38;2;100;155;212m        /\\   \\        \x1b[0m',
      '\x1b[38;2;100;155;212m       /      \\       \x1b[0m',
      '\x1b[38;2;100;155;212m      /   ,,   \\      \x1b[0m',
      '\x1b[38;2;100;155;212m     /   |  |  -\\     \x1b[0m',
      '\x1b[38;2;100;155;212m    /_-""    ""-_\\    \x1b[0m',
      '\x1b[38;2;100;155;212m                      \x1b[0m',
      '\x1b[38;2;100;155;212m   [ ARCH ARM64 ]     \x1b[0m',
      '                      ',
      '                      ',
      '                      ',
      '                      ',
      '                      ',
    ];

    const infoLines = [
      '\x1b[1;34malarm@archlinux-arm\x1b[0m',
      '------------------',
      `\x1b[1;34mOS:\x1b[0m Arch Linux ARM aarch64`,
      `\x1b[1;34mHost:\x1b[0m Arch Linux ARM Workstation (PCIe Gen4)`,
      `\x1b[1;34mKernel:\x1b[0m 6.12.4-arch1-arm64`,
      `\x1b[1;34mUptime:\x1b[0m ${uptimeMins} mins`,
      `\x1b[1;34mPackages:\x1b[0m ${pkgs} (pacman)`,
      `\x1b[1;34mShell:\x1b[0m bash 5.2.37`,
      `\x1b[1;34mResolution:\x1b[0m 1920x1080 @ 144Hz`,
      `\x1b[1;34mDE:\x1b[0m Plasma 6.2.4 (Wayland)`,
      `\x1b[1;34mTheme:\x1b[0m Dark Material [Arch 64]`,
      `\x1b[1;34mCPU:\x1b[0m Cortex-A76 (8) @ 2.600GHz`,
      `\x1b[1;34mGPU:\x1b[0m AMD Radeon RX 7800 XT [16 GiB GDDR6]`,
      `\x1b[1;34mMemory:\x1b[0m ${hw.usedRamMB}MiB / ${hw.totalRamMB}MiB (VRAM: ${gpu.vramUsedMB}MiB / 16384MiB)`,
    ];

    const maxLines = Math.max(logoLines.length, infoLines.length);
    const combined: string[] = [];

    for (let i = 0; i < maxLines; i++) {
      const left = logoLines[i] || '                      ';
      const right = infoLines[i] || '';
      combined.push(`${left}   ${right}`);
    }

    return combined.join('\n');
  }

  private handleUname(args: string[]): string {
    if (args.includes('-a') || args.length === 1) {
      return 'Linux archlinux-arm 6.12.4-arch1-arm64 #1 SMP PREEMPT_DYNAMIC SMP 2026 aarch64 GNU/Linux';
    }
    if (args.includes('-r')) return '6.12.4-arch1-arm64';
    if (args.includes('-m')) return 'aarch64';
    if (args.includes('-s')) return 'Linux';
    return 'Linux';
  }

  private handleLscpu(): string {
    return `Architecture:                    aarch64
CPU op-mode(s):                  32-bit, 64-bit
Byte Order:                      Little Endian
CPU(s):                          8
On-line CPU(s) list:             0-7
Vendor ID:                       ARM
Model name:                      Cortex-A76
Model:                           1
Thread(s) per core:              1
Core(s) per cluster:             4
Socket(s):                       2
Stepping:                        r4p1
Frequency boost:                 enabled
CPU max MHz:                     2400.0000
CPU min MHz:                     600.0000
BogoMIPS:                        108.00
Flags:                           fp asimd evtstrm aes pmull sha1 sha2 crc32 atomics fphp asimdhp cpuid asimdrdm jscvt fcma lrcpc dcpop sha3 sm3 sm4 asimddp sha512 sve sve2
L1d cache:                       256 KiB (8 instances)
L1i cache:                       256 KiB (8 instances)
L2 cache:                        2 MiB (8 instances)
L3 cache:                        4 MiB (2 instances)
`;
  }

  private handleUptime(): string {
    const hw = processManager.getHardwareInfo();
    const mins = Math.floor(hw.uptimeSeconds / 60);
    const hours = Math.floor(mins / 60);
    return ` 16:15:30 up ${hours}h ${mins % 60}m, 1 user, load average: 0.28, 0.35, 0.41`;
  }

  private handleFree(args: string[]): string {
    const hw = processManager.getHardwareInfo();
    const used = hw.usedRamMB;
    const total = hw.totalRamMB;
    const free = total - used;
    const isHuman = args.includes('-h');

    if (isHuman) {
      return `               total        used        free      shared  buff/cache   available
Mem:          16.0Gi       ${(used / 1024).toFixed(1)}Gi      ${(free / 1024).toFixed(1)}Gi       256Mi       2.4Gi      13.1Gi
Swap:          8.0Gi          0B       8.0Gi`;
    }
    return `               total        used        free      shared  buff/cache   available
Mem:        16384000     ${used * 1000}    ${free * 1000}      262144     2457600    13421772
Swap:        8388608           0     8388608`;
  }

  private handleDf(args: string[]): string {
    return `Filesystem      Size  Used Avail Use% Mounted on
dev             3.9G     0  3.9G   0% /dev
run             4.0G  1.2M  4.0G   1% /run
/dev/nvme0n1p2   64G   15G   49G  24% /
tmpfs           4.0G  240M  3.8G   6% /tmp
/dev/nvme0n1p1  511M   88M  424M  18% /boot`;
  }

  private handleLs(args: string[]): string {
    const showAll = args.some(a => a.startsWith('-') && a.includes('a'));
    const isLong = args.some(a => a.startsWith('-') && a.includes('l'));

    // Find target path
    const pathArgs = args.filter(a => !a.startsWith('-')).slice(1);
    const target = pathArgs.length > 0 ? vfs.resolvePath(this.currentDir, pathArgs[0]) : this.currentDir;

    if (!vfs.exists(target)) {
      return `ls: cannot access '${pathArgs[0]}': No such file or directory`;
    }

    if (vfs.isFile(target)) {
      const node = vfs.getNode(target)!;
      return isLong ? `${node.permissions} 1 ${node.owner} ${node.group} ${node.size} ${node.modified} ${node.name}` : node.name;
    }

    let items = vfs.listDir(target);
    if (!showAll) {
      items = items.filter(i => !i.name.startsWith('.'));
    }

    if (isLong) {
      const lines = items.map(
        i => `${i.permissions} 1 ${i.owner} ${i.group} ${String(i.size).padStart(6, ' ')} ${i.modified} ${i.name}`
      );
      return `total ${items.length * 4}\n` + lines.join('\n');
    }

    return items.map(i => i.type === 'dir' ? `\x1b[1;34m${i.name}/\x1b[0m` : i.name).join('  ');
  }

  private handleCd(args: string[]): string {
    const target = args[1] || '~';
    const resolved = vfs.resolvePath(this.currentDir, target);

    if (!vfs.exists(resolved)) {
      return `bash: cd: ${target}: No such file or directory`;
    }
    if (!vfs.isDir(resolved)) {
      return `bash: cd: ${target}: Not a directory`;
    }

    this.currentDir = resolved;
    return '';
  }

  private handleCat(args: string[]): string {
    if (args.length < 2) {
      return 'cat: missing operand';
    }
    const resolved = vfs.resolvePath(this.currentDir, args[1]);
    const content = vfs.readFile(resolved);
    if (content === null) {
      if (vfs.isDir(resolved)) {
        return `cat: ${args[1]}: Is a directory`;
      }
      return `cat: ${args[1]}: No such file or directory`;
    }
    return content;
  }

  private handleMkdir(args: string[]): string {
    if (args.length < 2) return 'mkdir: missing operand';
    const target = args[1];
    const resolved = vfs.resolvePath(this.currentDir, target);
    if (vfs.exists(resolved)) {
      return `mkdir: cannot create directory '${target}': File exists`;
    }
    vfs.createDir(resolved, true, this.user);
    return '';
  }

  private handleTouch(args: string[]): string {
    if (args.length < 2) return 'touch: missing file operand';
    const resolved = vfs.resolvePath(this.currentDir, args[1]);
    if (!vfs.exists(resolved)) {
      vfs.writeFile(resolved, '', this.user);
    }
    return '';
  }

  private handleRm(args: string[]): string {
    if (args.length < 2) return 'rm: missing operand';
    const recursive = args.includes('-r') || args.includes('-rf');
    const targetArg = args.filter(a => !a.startsWith('-')).slice(1)[0];
    if (!targetArg) return 'rm: missing operand';

    const resolved = vfs.resolvePath(this.currentDir, targetArg);
    if (!vfs.exists(resolved)) {
      return `rm: cannot remove '${targetArg}': No such file or directory`;
    }

    const success = vfs.deleteNode(resolved, recursive);
    if (!success) {
      return `rm: cannot remove '${targetArg}': Is a directory (use -r)`;
    }
    return '';
  }

  private handleCp(args: string[]): string {
    if (args.length < 3) return 'cp: missing file operand';
    const src = vfs.resolvePath(this.currentDir, args[1]);
    const dest = vfs.resolvePath(this.currentDir, args[2]);
    const content = vfs.readFile(src);
    if (content === null) {
      return `cp: cannot stat '${args[1]}': No such file or directory`;
    }
    vfs.writeFile(dest, content, this.user);
    return '';
  }

  private handleMv(args: string[]): string {
    if (args.length < 3) return 'mv: missing file operand';
    const src = vfs.resolvePath(this.currentDir, args[1]);
    const dest = vfs.resolvePath(this.currentDir, args[2]);
    const content = vfs.readFile(src);
    if (content === null) {
      return `mv: cannot stat '${args[1]}': No such file or directory`;
    }
    vfs.writeFile(dest, content, this.user);
    vfs.deleteNode(src, true);
    return '';
  }

  private handleEcho(args: string[]): string {
    // support redirect e.g. echo "text" > file
    const full = args.slice(1).join(' ');
    if (full.includes('>')) {
      const parts = full.split('>');
      const text = parts[0].trim().replace(/^["']|["']$/g, '');
      const fileTarget = parts[1].trim();
      const resolved = vfs.resolvePath(this.currentDir, fileTarget);
      vfs.writeFile(resolved, text + '\n', this.user);
      return '';
    }
    return full.replace(/^["']|["']$/g, '');
  }

  private handleGrep(args: string[]): string {
    if (args.length < 3) return 'grep: usage: grep PATTERN FILE';
    const pattern = args[1];
    const resolved = vfs.resolvePath(this.currentDir, args[2]);
    const content = vfs.readFile(resolved);
    if (!content) return `grep: ${args[2]}: No such file`;
    const lines = content.split('\n');
    const matched = lines.filter(l => l.includes(pattern));
    return matched.join('\n');
  }

  private handleHeadTail(mode: 'head' | 'tail', args: string[]): string {
    if (args.length < 2) return `${mode}: missing operand`;
    const resolved = vfs.resolvePath(this.currentDir, args[1]);
    const content = vfs.readFile(resolved);
    if (!content) return `${mode}: ${args[1]}: No such file`;
    const lines = content.split('\n');
    return mode === 'head' ? lines.slice(0, 10).join('\n') : lines.slice(-10).join('\n');
  }

  private handleWc(args: string[]): string {
    if (args.length < 2) return 'wc: missing operand';
    const resolved = vfs.resolvePath(this.currentDir, args[1]);
    const content = vfs.readFile(resolved);
    if (content === null) return `wc: ${args[1]}: No such file`;
    const lines = content.split('\n').length;
    const words = content.trim().split(/\s+/).filter(Boolean).length;
    const chars = content.length;
    return ` ${lines}  ${words} ${chars} ${args[1]}`;
  }

  private handlePacman(args: string[]): CommandResult {
    const flag = args[1];
    if (!flag) {
      return { output: 'error: no operation specified (use -h for help)', error: true };
    }

    if (flag === '-Syu' || flag === '-Syyu') {
      return {
        output: `:: Synchronizing package databases...
 core-aarch64                                142.4 KiB   410 KiB/s 00:00 [########################################] 100%
 extra-aarch64                                 8.4 MiB  12.2 MiB/s 00:01 [########################################] 100%
 alarm-aarch64                                98.2 KiB   680 KiB/s 00:00 [########################################] 100%
:: Starting full system upgrade...
 there is nothing to do (system is bleeding edge Arch aarch64!)`,
      };
    }

    if (flag === '-Ss') {
      const q = args[2] || '';
      const results = packageManager.searchPackages(q);
      if (results.length === 0) {
        return { output: `error: no matches found for query '${q}'` };
      }
      const formatted = results
        .map(
          p =>
            `${p.repo}/${p.name} \x1b[1;32m${p.version}\x1b[0m (${p.size}) [${p.installed ? '\x1b[1;34minstalled\x1b[0m' : 'not installed'}]\n    ${p.description}`
        )
        .join('\n');
      return { output: formatted };
    }

    if (flag === '-S') {
      const pkgName = args[2];
      if (!pkgName) return { output: 'error: no targets specified', error: true };
      const res = packageManager.installPackage(pkgName);
      if (!res.success) return { output: res.message, error: true };
      return {
        output: `resolving dependencies...
looking for conflicting packages...

Packages (1) ${res.pkg?.name}-${res.pkg?.version}

Total Download Size:    ${res.pkg?.size}
Total Installed Size:   ${res.pkg?.size}

:: Proceed with installation? [Y/n] Y
(1/1) checking keys in keyring                     [########################################] 100%
(1/1) checking package integrity                   [########################################] 100%
(1/1) loading package files                        [########################################] 100%
(1/1) checking for file conflicts                  [########################################] 100%
(1/1) checking available disk space                [########################################] 100%
:: Processing package changes...
(1/1) installing ${res.pkg?.name}                             [########################################] 100%
:: Running post-transaction hooks...
(1/2) Arming ConditionNeedsUpdate...
(2/2) Updating Desktop Icon Database...
[✓] Installation successful!`,
      };
    }

    if (flag === '-Q') {
      const pkgs = packageManager.getInstalledPackages();
      return { output: pkgs.map(p => `${p.name} ${p.version}`).join('\n') };
    }

    if (flag === '-Qi') {
      const pkgName = args[2];
      const pkg = packageManager.findPackage(pkgName);
      if (!pkg) return { output: `error: package '${pkgName}' was not found`, error: true };
      return {
        output: `Name            : ${pkg.name}
Version         : ${pkg.version}
Description     : ${pkg.description}
Architecture    : ${pkg.architecture}
Installed Size  : ${pkg.size}
Packager        : Arch Linux ARM Build System <builder@archlinuxarm.org>
Build Date      : Mon 01 Mar 2026 08:00:00 UTC
Install Date    : ${pkg.installDate || 'Mon 01 Mar 2026'}
Install Reason  : Explicitly installed
Status          : ${pkg.installed ? 'Installed' : 'Available in repository'}`,
      };
    }

    if (flag === '-R') {
      const pkgName = args[2];
      if (!pkgName) return { output: 'error: no targets specified', error: true };
      const res = packageManager.removePackage(pkgName);
      if (!res.success) return { output: res.message, error: true };
      return {
        output: `checking dependencies...

Packages (1) ${pkgName}

Total Removed Size:  ${res.pkg?.size}

:: Do you want to remove these packages? [Y/n] Y
:: Processing package changes...
(1/1) removing ${pkgName}                                [########################################] 100%
:: Running post-transaction hooks...
(1/1) Arming ConditionNeedsUpdate...
[✓] Package '${pkgName}' removed successfully.`,
      };
    }

    return { output: `pacman: invalid option '${flag}'`, error: true };
  }

  private handleYay(args: string[]): CommandResult {
    if (args.length < 2) {
      return {
        output: `:: Synchronizing AUR package databases...
:: Searching AUR for updates...
 -> everything up to date!`,
      };
    }
    // delegate to pacman simulation with AUR badge
    const sub = this.handlePacman(args);
    return {
      output: `:: [AUR Helper - aarch64]\n${sub.output}`,
      error: sub.error,
    };
  }

  private handleSystemctl(args: string[]): CommandResult {
    const action = args[1] || 'status';
    const target = args[2];

    if (action === 'list-units' || (action === 'status' && !target)) {
      const units = systemd.getServices();
      const lines = units.map(
        u => `  ${u.name.padEnd(28)} ${u.loadState.padEnd(8)} ${u.activeState.padEnd(8)} ${u.subState.padEnd(10)} ${u.description}`
      );
      return {
        output: `UNIT                         LOAD     ACTIVE   SUB        DESCRIPTION\n` + lines.join('\n'),
      };
    }

    if (action === 'status') {
      const s = systemd.findService(target);
      if (!s) return { output: `Unit ${target}.service could not be found.`, error: true };
      return {
        output: `● ${s.name} - ${s.description}
     Loaded: ${s.loadState} (/usr/lib/systemd/system/${s.name}; ${s.enabled ? 'enabled' : 'disabled'})
     Active: ${s.activeState === 'active' ? '\x1b[1;32mactive (running)\x1b[0m' : '\x1b[1;31minactive (dead)\x1b[0m'}
       Main PID: ${s.pid || '-'}
      Tasks: 4 (limit: 9284)
     Memory: 18.4M (peak: 24.1M)
        CPU: 142ms
     CGroup: /system.slice/${s.name}`,
      };
    }

    if (action === 'start') {
      const res = systemd.startService(target);
      return { output: res.message, error: !res.success };
    }

    if (action === 'stop') {
      const res = systemd.stopService(target);
      return { output: res.message, error: !res.success };
    }

    if (action === 'restart') {
      const res = systemd.restartService(target);
      return { output: res.message, error: !res.success };
    }

    return { output: `Unknown systemctl command '${action}'`, error: true };
  }

  private handleJournalctl(args: string[]): string {
    return `-- Boot b14849204018449190248102840918402 --
Mar 01 08:00:01 archlinux-arm kernel: Linux version 6.12.4-arch1-arm64 (aarch64)
Mar 01 08:00:01 archlinux-arm kernel: CPU: ARMv8 Processor [414fd0b1] revision 1 (ARMv8.2-A)
Mar 01 08:00:01 archlinux-arm kernel: Detected 8 CPU cores (Broadcom BCM2712)
Mar 01 08:00:02 archlinux-arm systemd[1]: Reached target Basic System.
Mar 01 08:00:02 archlinux-arm systemd[1]: Started Network Manager.
Mar 01 08:00:03 archlinux-arm systemd[1]: Started PipeWire Multimedia Service.
Mar 01 08:00:04 archlinux-arm sddm[324]: Starting display manager on tty7...
Mar 01 08:00:05 archlinux-arm kwin_wayland[412]: Wayland compositor initialized.
Mar 01 08:00:06 archlinux-arm systemd[1]: Reached target Graphical Interface.`;
  }

  private handlePs(args: string[]): string {
    const procs = processManager.getProcesses();
    const header = 'USER       PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND';
    const lines = procs.map(
      p =>
        `${p.user.padEnd(8)} ${String(p.pid).padStart(5)} ${p.cpu.toFixed(1).padStart(4)} ${p.mem.toFixed(1).padStart(4)} ${String(p.vsz).padStart(7)} ${String(p.rss).padStart(5)} ${p.tty.padEnd(8)} ${p.stat.padEnd(4)} ${p.start.padEnd(7)} ${p.time.padStart(6)} ${p.command}`
    );
    return `${header}\n${lines.join('\n')}`;
  }

  private handleKill(args: string[]): CommandResult {
    if (args.length < 2) return { output: 'kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ...', error: true };
    const pid = parseInt(args[1], 10);
    if (isNaN(pid)) return { output: `kill: invalid pid: ${args[1]}`, error: true };
    const res = processManager.killProcess(pid);
    return { output: res.message, error: !res.success };
  }

  private handlePkill(args: string[]): CommandResult {
    if (args.length < 2) return { output: 'pkill: pattern missing', error: true };
    const name = args[1].toLowerCase();
    const procs = processManager.getProcesses().filter(p => p.name.toLowerCase().includes(name));
    if (procs.length === 0) return { output: `pkill: no matching processes for '${name}'`, error: true };
    for (const p of procs) {
      processManager.killProcess(p.pid);
    }
    return { output: `Terminated ${procs.length} process(es) matching '${name}'.` };
  }

  private handleSudo(args: string[]): CommandResult {
    if (args.length < 2) return { output: 'usage: sudo command [args...]' };
    // Password-less sudo configured by default for alarm in Arch Linux ARM
    const subCmd = args.slice(1).join(' ');
    const prevUser = this.user;
    this.user = 'root';
    const res = this.execute(subCmd);
    this.user = prevUser;
    return res;
  }

  private handlePing(args: string[]): CommandResult {
    const host = args[1] || 'archlinux.org';
    return {
      output: `Pinging ${host} via host device uplink...`,
      action: 'net_ping',
      actionArg: host,
    };
  }

  private handleCurl(args: string[]): CommandResult {
    const headOnly = args.includes('-I') || args.includes('--head');
    const urlArg = args.slice(1).find(a => !a.startsWith('-'));
    if (!urlArg) {
      return { output: 'curl: try \'curl https://example.com\' or \'curl -I https://archlinux.org\'', error: true };
    }
    const normalized = /^https?:\/\//i.test(urlArg) ? urlArg : `https://${urlArg}`;
    return {
      output: `Fetching ${normalized} via host internet bridge...`,
      action: 'net_curl',
      actionArg: JSON.stringify({ url: normalized, headOnly }),
    };
  }

  private handleDns(args: string[]): CommandResult {
    const host = args[1];
    if (!host) {
      return { output: 'usage: dig <hostname> | nslookup <hostname>', error: true };
    }
    return {
      output: `Resolving ${host} via host DNS resolver...`,
      action: 'net_dns',
      actionArg: host,
    };
  }

  private handleIp(args: string[]): string {
    return `1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN group default qlen 1000
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
    inet 127.0.0.1/8 scope host lo
2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc mq state UP group default qlen 1000
    link/ether dc:a6:32:8f:44:b1 brd ff:ff:ff:ff:ff:ff
    inet 192.168.1.142/24 scope global dynamic host-bridge eth0`;
  }

  private handleVulkanInfo(): string {
    const gpu = processManager.getGpuStats();
    return `==========
VULKANINFO (Arch Linux ARM aarch64)
==========
Vulkan Instance Version: 1.3.296

GPU0:
  deviceName        = ${gpu.model}
  driverName        = RADV (Mesa 24.3.2)
  deviceType        = PHYSICAL_DEVICE_TYPE_DISCRETE_GPU
  apiVersion        = 1.3.296
  shaderCores       = ${gpu.shaderUnits} Stream Processors (${gpu.tflops} TFLOPS FP32)
  vramHeap          = ${gpu.vramTotalMB} MiB GDDR6 (Used: ${gpu.vramUsedMB} MiB)
  powerProfile      = ${gpu.powerProfile.toUpperCase()} (${gpu.coreClockMHz} MHz / ${gpu.powerWatts}W)
  presentModes      = IMMEDIATE, MAILBOX, FIFO`;
  }

  private handleGlxInfo(): string {
    const gpu = processManager.getGpuStats();
    return `name of display: :0
direct rendering: Yes
OpenGL vendor string: AMD
OpenGL renderer string: ${gpu.model} (RDNA 3, DRM 3.59, 6.12.4-arch1-arm64)
OpenGL core profile version string: 4.6 (Core Profile) Mesa 24.3.2
OpenGL ES profile version string: OpenGL ES 3.2 Mesa 24.3.2
Dedicated video memory: ${gpu.vramTotalMB} MB`;
  }

  private handleLspci(): string {
    return `0000:00:00.0 PCI bridge: Broadcom Inc. BCM2712 PCIe Gen4 Root Complex (rev 21)
0000:01:00.0 VGA compatible controller: Advanced Micro Devices, Inc. [AMD/ATI] Navi 32 [Radeon RX 7800 XT] (rev c8)
0000:01:00.1 Audio device: Advanced Micro Devices, Inc. [AMD/ATI] Navi 31 HDMI/DP Audio
0000:02:00.0 Non-Volatile memory controller: Samsung Electronics Co Ltd NVMe SSD Controller PM9A1`;
  }

  private handleRadeontop(): string {
    const gpu = processManager.getGpuStats();
    return `amdgpu (0000:01:00.0) - ${gpu.model}
  Graphics Pipe:  ${String(gpu.usage).padStart(3)}% | Shader Clock: ${gpu.coreClockMHz} MHz (${gpu.maxClockMHz} MHz max)
  VRAM Allocated: ${gpu.vramUsedMB} MiB / ${gpu.vramTotalMB} MiB | Mem Clock: ${gpu.memClockMHz} MHz
  Power Draw:     ${gpu.powerWatts}W / ${gpu.maxPowerWatts}W | Temp: ${gpu.tempC}°C | Fan: ${gpu.fanRpm} RPM
  Profile:        ${gpu.powerProfile.toUpperCase()} | GameMode: ${gpu.gameModeActive ? 'ACTIVE' : 'OFF'}`;
  }

  private handleGamemoded(args: string[]): CommandResult {
    const sub = args[1];
    if (sub === 'on' || sub === 'enable') {
      processManager.setGameMode(true);
      return { output: 'gamemoded: GameMode performance governor ENABLED (CPU 2.60GHz + GPU boost active).' };
    }
    if (sub === 'off' || sub === 'disable') {
      processManager.setGameMode(false);
      return { output: 'gamemoded: GameMode performance governor DISABLED.' };
    }
    if (sub === 'overdrive') {
      processManager.setGpuPowerProfile('overdrive');
      processManager.setGameMode(true);
      return { output: 'gamemoded: GPU Power Profile switched to OVERDRIVE (2740 MHz / 315W max TDP).' };
    }
    const active = processManager.isGameModeActive();
    const profile = processManager.getGpuPowerProfile();
    return {
      output: `gamemoded is ${active ? 'active' : 'inactive'} (GPU Power Profile: ${profile})\nUsage: gamemoded [on|off|overdrive]`,
    };
  }

  private handleGradleCommand(args: string[]): CommandResult {
    const task = args[0] || '';
    if (!task) {
      return {
        output: `Welcome to Gradle 8.11.1 (OpenJDK 21.0.5 ARM64)!
Usage: ./gradlew [assembleDebug | assembleRelease | test]
Hint: Open Android Studio ('android-studio') for full visual editing & ARM64 emulator preview.`,
      };
    }

    // Resolve target project from cwd if inside AndroidStudioProjects, else ArchComposeStarter
    let slug = 'ArchComposeStarter';
    if (this.currentDir.startsWith(`${ANDROID_PROJECTS_ROOT}/`)) {
      const rest = this.currentDir.slice(ANDROID_PROJECTS_ROOT.length + 1);
      if (rest) slug = rest.split('/')[0];
    }
    const prefix = `${ANDROID_PROJECTS_ROOT}/${slug}/`;
    const allNodes = vfs.getAllNodes();
    const files: Record<string, string> = {};
    for (const [fullPath, node] of Object.entries(allNodes)) {
      if (node.type === 'file' && fullPath.startsWith(prefix) && !fullPath.endsWith('.apk')) {
        files[fullPath.slice(prefix.length)] = node.content ?? '';
      }
    }

    if (Object.keys(files).length === 0) {
      return {
        output: `FAILURE: No Android project found at ${ANDROID_PROJECTS_ROOT}/${slug}`,
        error: true,
      };
    }

    if (task === 'test' || task === 'check') {
      const tests = runAndroidUnitTests(files);
      const passed = tests.filter(t => t.passed).length;
      const lines = tests.map(
        t => `  [${t.passed ? 'PASS' : 'FAIL'}] ${t.suite}.${t.name} (${t.durationMs}ms)`
      );
      return {
        output: `> Task :app:testDebugUnitTest\n${lines.join('\n')}\n\n${
          passed === tests.length ? 'BUILD SUCCESSFUL' : 'BUILD FAILED'
        } (${passed}/${tests.length} tests passed)`,
        error: passed !== tests.length,
      };
    }

    const variant = task.toLowerCase().includes('release') ? 'release' : 'debug';
    const result = compileAndroidProject(slug, files, variant);
    const taskLines = result.tasks.map(t => `> Task ${t.name} (${t.status}, ${t.ms}ms)`);
    if (result.success && result.outputApkPath) {
      vfs.writeFile(
        result.outputApkPath,
        `PK\x03\x04 Arch ARM64 APK (${result.applicationId} v${result.versionName}, ${result.apkSizeKb} KB)`,
        'alarm'
      );
      return {
        output: `${taskLines.join('\n')}\nAPK: ${result.outputApkPath} (${result.apkSizeKb} KB)\n\nBUILD SUCCESSFUL in ${result.durationMs}ms`,
      };
    }

    const errLines = result.diagnostics
      .filter(d => d.severity === 'error')
      .map(d => `e: ${d.file}:${d.line}: ${d.message}`);
    return {
      output: `${taskLines.join('\n')}\n${errLines.join('\n')}\n\nBUILD FAILED in ${result.durationMs}ms`,
      error: true,
    };
  }

  public complete(input: string): string[] {
    const parts = input.split(' ');
    const current = parts[parts.length - 1];

    if (parts.length === 1) {
      // Complete commands
      const commands = [
        'fastfetch', 'neofetch', 'arch-logo', 'pacman', 'yay', 'systemctl',
        'curl', 'ping', 'dig', 'nslookup', 'ip', 'netsuite', 'nmtui', 'firewall', 'speedtest',
        'vulkaninfo', 'glxinfo', 'lspci', 'radeontop', 'gamemoded', 'vkmark', 'gpu-studio', 'games', 'cod', 'blackops', 'doom',
        'android-studio', 'studio', 'adb', 'gradle', 'gradlew',
        'cmatrix', 'btop', 'htop', 'dolphin', 'kate', 'chromium', 'pamac',
        'ls', 'cd', 'pwd', 'cat', 'mkdir', 'touch', 'rm', 'cp', 'mv', 'echo',
        'grep', 'head', 'tail', 'wc', 'clear', 'uname', 'lscpu', 'free', 'df',
        'uptime', 'whoami', 'id', 'date', 'sudo', 'su', 'history', 'reboot', 'poweroff'
      ];
      return commands.filter(c => c.startsWith(current));
    }

    // Complete file / directory path
    const targetDir = current.includes('/') ? vfs.resolvePath(this.currentDir, current.substring(0, current.lastIndexOf('/'))) : this.currentDir;
    const prefix = current.includes('/') ? current.substring(current.lastIndexOf('/') + 1) : current;

    if (vfs.isDir(targetDir)) {
      const items = vfs.listDir(targetDir);
      return items
        .filter(i => i.name.startsWith(prefix))
        .map(i => {
          const pre = current.includes('/') ? current.substring(0, current.lastIndexOf('/') + 1) : '';
          return pre + i.name + (i.type === 'dir' ? '/' : '');
        });
    }

    return [];
  }
}
