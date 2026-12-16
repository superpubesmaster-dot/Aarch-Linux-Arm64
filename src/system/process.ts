import { CpuCoreStats, GpuPowerProfile, GpuStats, HardwareInfo, SystemProcess } from '../types/system';

export class ProcessManager {
  private startTime: number = Date.now() - 3600 * 2.5 * 1000; // started 2.5 hours ago
  private processes: SystemProcess[] = [];
  private gpuPowerProfile: GpuPowerProfile = 'performance';
  private gameModeActive: boolean = true;
  private activeWorkloads: Map<string, { gpuPct: number; vramMB: number }> = new Map();

  constructor() {
    this.initProcesses();
  }

  private initProcesses(): void {
    this.processes = [
      { pid: 1, user: 'root', cpu: 0.1, mem: 0.2, vsz: 168240, rss: 14210, tty: '?', stat: 'Ss', start: '08:00', time: '0:03', command: '/sbin/init', name: 'systemd', isKillable: false },
      { pid: 2, user: 'root', cpu: 0.0, mem: 0.0, vsz: 0, rss: 0, tty: '?', stat: 'S', start: '08:00', time: '0:00', command: '[kthreadd]', name: 'kthreadd', isKillable: false },
      { pid: 3, user: 'root', cpu: 0.0, mem: 0.0, vsz: 0, rss: 0, tty: '?', stat: 'I<', start: '08:00', time: '0:00', command: '[rcu_gp]', name: 'rcu_gp', isKillable: false },
      { pid: 142, user: 'root', cpu: 0.2, mem: 0.4, vsz: 94120, rss: 22400, tty: '?', stat: 'Ss', start: '08:00', time: '0:01', command: '/usr/lib/systemd/systemd-journald', name: 'systemd-journald' },
      { pid: 210, user: 'root', cpu: 0.1, mem: 0.3, vsz: 68420, rss: 18900, tty: '?', stat: 'Ssl', start: '08:00', time: '0:01', command: '/usr/bin/NetworkManager --no-daemon', name: 'NetworkManager' },
      { pid: 324, user: 'root', cpu: 0.2, mem: 0.6, vsz: 212400, rss: 42100, tty: 'tty7', stat: 'Ssl+', start: '08:01', time: '0:02', command: '/usr/bin/sddm', name: 'sddm' },
      { pid: 388, user: 'root', cpu: 0.4, mem: 0.5, vsz: 184200, rss: 36800, tty: '?', stat: 'S<l', start: '08:01', time: '0:12', command: '/usr/bin/gamemoded -d', name: 'gamemoded' },
      { pid: 412, user: 'alarm', cpu: 1.8, mem: 2.1, vsz: 480200, rss: 148200, tty: '?', stat: 'Sl', start: '08:01', time: '0:42', command: '/usr/bin/kwin_wayland --drm --wayland-fd 28', name: 'kwin_wayland' },
      { pid: 450, user: 'alarm', cpu: 2.1, mem: 2.6, vsz: 620400, rss: 210400, tty: '?', stat: 'Sl', start: '08:01', time: '1:05', command: '/usr/bin/plasmashell --no-respawn', name: 'plasmashell' },
      { pid: 512, user: 'alarm', cpu: 0.4, mem: 0.5, vsz: 88400, rss: 28400, tty: '?', stat: 'S<l', start: '08:01', time: '0:08', command: '/usr/bin/pipewire', name: 'pipewire' },
      { pid: 610, user: 'alarm', cpu: 0.8, mem: 1.2, vsz: 245000, rss: 76000, tty: 'pts/0', stat: 'Sl+', start: '08:02', time: '0:14', command: '/usr/bin/alacritty', name: 'alacritty' },
      { pid: 615, user: 'alarm', cpu: 0.1, mem: 0.3, vsz: 32000, rss: 12000, tty: 'pts/0', stat: 'Ss', start: '08:02', time: '0:01', command: '-bash', name: 'bash' },
      { pid: 740, user: 'alarm', cpu: 1.2, mem: 1.6, vsz: 390000, rss: 120000, tty: '?', stat: 'Sl', start: '08:05', time: '0:18', command: '/usr/bin/dolphin', name: 'dolphin' },
    ];
  }

  public getProcesses(): SystemProcess[] {
    return [...this.processes];
  }

  public killProcess(pid: number): { success: boolean; message: string } {
    const idx = this.processes.findIndex(p => p.pid === pid);
    if (idx === -1) {
      return { success: false, message: `kill: (${pid}) - No such process` };
    }
    const proc = this.processes[idx];
    if (proc.isKillable === false || proc.pid === 1) {
      return { success: false, message: `kill: (${pid}) - Operation not permitted` };
    }
    this.processes.splice(idx, 1);
    return { success: true, message: `Process ${pid} (${proc.name}) terminated.` };
  }

  public spawnProcess(name: string, command: string, user: string = 'alarm'): SystemProcess {
    const nextPid = Math.max(...this.processes.map(p => p.pid), 800) + Math.floor(Math.random() * 5) + 1;
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const proc: SystemProcess = {
      pid: nextPid,
      user,
      cpu: Number((Math.random() * 1.5 + 0.1).toFixed(1)),
      mem: Number((Math.random() * 2.0 + 0.5).toFixed(1)),
      vsz: Math.floor(Math.random() * 200000) + 50000,
      rss: Math.floor(Math.random() * 80000) + 15000,
      tty: '?',
      stat: 'Sl',
      start: timeStr,
      time: '0:01',
      command,
      name,
    };
    this.processes.push(proc);
    return proc;
  }

  public getGpuPowerProfile(): GpuPowerProfile {
    return this.gpuPowerProfile;
  }

  public setGpuPowerProfile(profile: GpuPowerProfile): void {
    this.gpuPowerProfile = profile;
  }

  public isGameModeActive(): boolean {
    return this.gameModeActive;
  }

  public setGameMode(enabled: boolean): void {
    this.gameModeActive = enabled;
  }

  public setActiveGpuWorkload(sourceId: string, gpuPct: number, vramMB: number): void {
    if (gpuPct <= 0 && vramMB <= 0) {
      this.activeWorkloads.delete(sourceId);
    } else {
      this.activeWorkloads.set(sourceId, {
        gpuPct: Math.max(0, Math.min(100, gpuPct)),
        vramMB: Math.max(0, vramMB),
      });
    }
  }

  public getGpuStats(): GpuStats {
    const profileSpecs: Record<
      GpuPowerProfile,
      { maxClock: number; maxPower: number; tflops: number; clockFloor: number }
    > = {
      balanced: { maxClock: 2124, maxPower: 200, tflops: 32.6, clockFloor: 850 },
      performance: { maxClock: 2430, maxPower: 263, tflops: 37.3, clockFloor: 1350 },
      overdrive: { maxClock: 2740, maxPower: 315, tflops: 42.1, clockFloor: 1850 },
    };

    const spec = profileSpecs[this.gpuPowerProfile];
    let workloadGpu = 0;
    let workloadVram = 0;
    this.activeWorkloads.forEach(w => {
      workloadGpu += w.gpuPct;
      workloadVram += w.vramMB;
    });

    const idleWave = 8 + Math.sin(Date.now() / 1800) * 4;
    const rawUsage = idleWave + workloadGpu;
    const usage = Math.max(4, Math.min(99, Math.round(rawUsage)));

    const vramTotalMB = 16384; // 16 GiB GDDR6
    const baseCompositorVram = 640; // KWin Wayland + Plasma 6 Vulkan compositor
    const vramUsedMB = Math.min(vramTotalMB - 256, Math.round(baseCompositorVram + workloadVram + (usage / 100) * 280));

    const ratio = usage / 100;
    const gameBoost = this.gameModeActive ? 110 : 0;
    const coreClockMHz = Math.min(
      spec.maxClock,
      Math.round(spec.clockFloor + (spec.maxClock - spec.clockFloor) * ratio + gameBoost * 0.4)
    );
    const memClockMHz = this.gpuPowerProfile === 'overdrive' ? 2550 : this.gpuPowerProfile === 'performance' ? 2438 : 2250;
    const powerWatts = Math.round(32 + (spec.maxPower - 32) * Math.pow(ratio, 0.88));
    const tempC = Math.round(41 + ratio * (this.gpuPowerProfile === 'overdrive' ? 33 : 26));
    const fanRpm = Math.round(950 + ratio * 1750);

    return {
      model: 'AMD Radeon RX 7800 XT (PCIe Gen4 eGPU)',
      architecture: 'RDNA 3 (Navi 32 · aarch64 PCIe)',
      driver: 'amdgpu / Mesa 24.3.2 RADV',
      api: 'Vulkan 1.3.296 · OpenGL 4.6',
      bus: 'PCIe 4.0 x8 (0000:01:00.0)',
      usage,
      coreClockMHz,
      maxClockMHz: spec.maxClock,
      memClockMHz,
      vramUsedMB,
      vramTotalMB,
      powerWatts,
      maxPowerWatts: spec.maxPower,
      tempC,
      fanRpm,
      powerProfile: this.gpuPowerProfile,
      gameModeActive: this.gameModeActive,
      shaderUnits: 3840,
      tflops: spec.tflops,
    };
  }

  public getCpuCoreStats(): CpuCoreStats[] {
    const cores: CpuCoreStats[] = [];
    const baseFreq = this.gameModeActive ? 2600 : 2400; // Boosted Cortex-A76 governor under GameMode
    let workloadGpu = 0;
    this.activeWorkloads.forEach(w => {
      workloadGpu += w.gpuPct;
    });
    const loadBoost = Math.min(35, workloadGpu * 0.3);

    for (let i = 0; i < 8; i++) {
      const jitter = Math.sin(Date.now() / 1500 + i) * 10 + Math.random() * 6;
      const usage = Math.max(2, Math.min(98, Math.round(12 + loadBoost + jitter + (i % 2 === 0 ? 6 : 0))));
      const freq = Math.round(baseFreq * (0.65 + (usage / 100) * 0.35));
      const temp = Math.round(40 + (usage / 100) * 18);
      cores.push({
        id: i,
        usage,
        freqMHz: freq,
        tempC: temp,
      });
    }
    return cores;
  }

  public getHardwareInfo(): HardwareInfo {
    const uptimeSec = Math.floor((Date.now() - this.startTime) / 1000);
    const cores = this.getCpuCoreStats();
    const avgUsage = Math.round(cores.reduce((sum, c) => sum + c.usage, 0) / cores.length);
    const avgTemp = Math.round(cores.reduce((sum, c) => sum + c.tempC, 0) / cores.length);

    // 16 GiB LPDDR5X System RAM
    const totalRamMB = 16384;
    const usedRamMB = Math.round(2420 + (avgUsage / 100) * 1400 + Math.sin(Date.now() / 4000) * 180);

    // Storage stats
    const totalDiskGB = 64;
    const usedDiskGB = 15.6;

    return {
      architecture: 'aarch64 (ARMv8-A 64-bit)',
      cpuModel: 'Broadcom BCM2712 Cortex-A76 (8) @ 2.60GHz',
      cpuCores: 8,
      gpuModel: 'AMD Radeon RX 7800 XT [16 GiB GDDR6]',
      vramTotalMB: 16384,
      totalRamMB,
      usedRamMB,
      totalDiskGB,
      usedDiskGB,
      kernelVersion: '6.12.4-arch1-arm64',
      hostname: 'archlinux-arm',
      uptimeSeconds: uptimeSec,
      temperatureC: avgTemp,
    };
  }
}

export const processManager = new ProcessManager();
