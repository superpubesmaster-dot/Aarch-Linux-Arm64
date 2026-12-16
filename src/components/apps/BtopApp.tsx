import React, { useState, useEffect } from 'react';
import { Cpu, Flame, Gauge, Search, XCircle, Zap } from 'lucide-react';
import { CpuCoreStats, GpuPowerProfile, GpuStats, HardwareInfo, SystemProcess } from '../../types/system';
import { processManager } from '../../system/process';
import { sound } from '../../utils/audio';

export const BtopApp: React.FC = () => {
  const [hardware, setHardware] = useState<HardwareInfo>(() => processManager.getHardwareInfo());
  const [cores, setCores] = useState<CpuCoreStats[]>(() => processManager.getCpuCoreStats());
  const [gpu, setGpu] = useState<GpuStats>(() => processManager.getGpuStats());
  const [processes, setProcesses] = useState<SystemProcess[]>(() => processManager.getProcesses());
  const [filter, setFilter] = useState('');
  const [sortBy, setSortBy] = useState<'cpu' | 'mem' | 'pid'>('cpu');
  const [selectedPid, setSelectedPid] = useState<number | null>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setHardware(processManager.getHardwareInfo());
      setCores(processManager.getCpuCoreStats());
      setGpu(processManager.getGpuStats());
      setProcesses(processManager.getProcesses());
    }, 1200);
    return () => clearInterval(interval);
  }, []);

  const handleKill = (pid: number) => {
    sound.playClick();
    processManager.killProcess(pid);
    setProcesses(processManager.getProcesses());
    setSelectedPid(null);
  };

  const handleProfileChange = (profile: GpuPowerProfile) => {
    sound.playClick();
    processManager.setGpuPowerProfile(profile);
    setGpu(processManager.getGpuStats());
  };

  const handleToggleGameMode = () => {
    sound.playClick();
    processManager.setGameMode(!gpu.gameModeActive);
    setGpu(processManager.getGpuStats());
    setCores(processManager.getCpuCoreStats());
  };

  const avgCpu = Math.round(cores.reduce((sum, c) => sum + c.usage, 0) / cores.length);

  const filteredProcs = processes
    .filter(
      p =>
        p.name.toLowerCase().includes(filter.toLowerCase()) ||
        p.command.toLowerCase().includes(filter.toLowerCase()) ||
        String(p.pid).includes(filter)
    )
    .sort((a, b) => {
      if (sortBy === 'cpu') return b.cpu - a.cpu;
      if (sortBy === 'mem') return b.mem - a.mem;
      return a.pid - b.pid;
    });

  return (
    <div className="flex-1 flex flex-col bg-[#141416] text-zinc-100 select-none font-mono text-xs overflow-hidden">
      {/* Top Hardware Telemetry Grid */}
      <div className="p-3 bg-[#1b1b1f] border-b border-white/[0.07] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 shrink-0">
        {/* CPU Overall */}
        <div className="p-3 rounded-xl bg-[#222226] border border-white/[0.06] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[#7eb3ed] font-semibold">
              <Cpu size={14} />
              <span>Cortex-A76 (8C)</span>
            </div>
            <span className="text-amber-300/90 font-semibold tabular-nums">{hardware.temperatureC}°C</span>
          </div>

          <div className="my-2">
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-zinc-400">CPU Load:</span>
              <span className="text-zinc-100 font-semibold tabular-nums">{avgCpu}%</span>
            </div>
            <div className="w-full bg-[#2e2e34] rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[#649bd4] h-full transition-all duration-500"
                style={{ width: `${avgCpu}%` }}
              />
            </div>
          </div>

          <span className="text-[10px] text-zinc-500 truncate tabular-nums">
            {hardware.architecture} · {gpu.gameModeActive ? '2.60 GHz Boost' : '2.40 GHz'}
          </span>
        </div>

        {/* 8 ARM Cores */}
        <div className="p-3 rounded-xl bg-[#222226] border border-white/[0.06] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-zinc-300 font-semibold text-[11px]">Core Telemetry</span>
            <span className="text-[10px] text-zinc-500">ARMv8.2-A</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {cores.map(c => (
              <div key={c.id} className="flex flex-col gap-0.5">
                <div className="flex justify-between text-[9px] text-zinc-400 tabular-nums">
                  <span>C{c.id}</span>
                  <span className={c.usage > 70 ? 'text-amber-300' : 'text-zinc-200'}>{c.usage}%</span>
                </div>
                <div className="w-full bg-[#2e2e34] rounded-sm h-1.5 overflow-hidden">
                  <div
                    className="bg-[#649bd4] h-full transition-all duration-300"
                    style={{ width: `${c.usage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Discrete GPU & VRAM */}
        <div className="p-3 rounded-xl bg-[#222226] border border-white/[0.06] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[#7eb3ed] font-semibold truncate">
              <Gauge size={14} className="shrink-0" />
              <span className="truncate">RX 7800 XT</span>
            </div>
            <span className="text-amber-300/90 font-semibold tabular-nums">
              {gpu.tempC}°C · {gpu.powerWatts}W
            </span>
          </div>

          <div className="space-y-1.5 my-1.5">
            <div>
              <div className="flex justify-between text-[10px] mb-0.5 tabular-nums">
                <span className="text-zinc-400">GPU ({gpu.coreClockMHz} MHz)</span>
                <span className="text-zinc-100 font-semibold">{gpu.usage}%</span>
              </div>
              <div className="w-full bg-[#2e2e34] rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-[#7eb3ed] h-full transition-all duration-300"
                  style={{ width: `${gpu.usage}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[10px] mb-0.5 tabular-nums">
                <span className="text-zinc-400">VRAM GDDR6</span>
                <span className="text-zinc-300">{gpu.vramUsedMB} / {gpu.vramTotalMB} MiB</span>
              </div>
              <div className="w-full bg-[#2e2e34] rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-amber-400/80 h-full transition-all duration-300"
                  style={{ width: `${Math.min(100, (gpu.vramUsedMB / gpu.vramTotalMB) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          <span className="text-[10px] text-zinc-500 truncate tabular-nums">
            {gpu.tflops} TFLOPS · {gpu.api}
          </span>
        </div>

        {/* Memory & Disk */}
        <div className="p-3 rounded-xl bg-[#222226] border border-white/[0.06] flex flex-col justify-between">
          <div className="flex justify-between items-center gap-2">
            <span className="text-emerald-400/90 font-semibold text-[11px] truncate">Memory &amp; NVMe</span>
            <span className="text-[10px] text-zinc-400 tabular-nums shrink-0">
              {hardware.usedRamMB}/{hardware.totalRamMB} MiB
            </span>
          </div>

          <div className="space-y-1.5 my-1">
            <div>
              <div className="w-full bg-[#2e2e34] rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-emerald-400/80 h-full transition-all duration-500"
                  style={{ width: `${(hardware.usedRamMB / hardware.totalRamMB) * 100}%` }}
                />
              </div>
            </div>
            <div className="flex justify-between items-center gap-2 text-[10px] text-zinc-400 tabular-nums">
              <span className="truncate">Disk: {hardware.usedDiskGB}/{hardware.totalDiskGB} GB</span>
              <span className="text-emerald-400/90 shrink-0">Optimal</span>
            </div>
          </div>

          <span className="text-[10px] text-zinc-500 truncate tabular-nums">
            Swap: 0 / 8192 MiB · Kernel 6.12.4
          </span>
        </div>
      </div>

      {/* Power Governor & Process Table Controls */}
      <div className="p-2.5 bg-[#1e1e22] border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-zinc-200 font-semibold text-xs">Processes ({processes.length})</span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setSortBy('cpu')}
              className={`px-2 py-0.5 rounded text-[11px] cursor-pointer ${
                sortBy === 'cpu' ? 'bg-white/12 text-zinc-100 font-semibold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Sort CPU
            </button>
            <button
              onClick={() => setSortBy('mem')}
              className={`px-2 py-0.5 rounded text-[11px] cursor-pointer ${
                sortBy === 'mem' ? 'bg-white/12 text-zinc-100 font-semibold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Sort MEM
            </button>
            <button
              onClick={() => setSortBy('pid')}
              className={`px-2 py-0.5 rounded text-[11px] cursor-pointer ${
                sortBy === 'pid' ? 'bg-white/12 text-zinc-100 font-semibold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Sort PID
            </button>
          </div>

          <div className="h-4 w-[1px] bg-white/[0.08] hidden sm:block" />

          {/* GPU Power Profile Switcher */}
          <div className="flex items-center gap-1 bg-[#141416] border border-white/[0.06] rounded-lg p-0.5">
            <Zap size={11} className="text-amber-300 ml-1" />
            {(['balanced', 'performance', 'overdrive'] as GpuPowerProfile[]).map(prof => (
              <button
                key={prof}
                type="button"
                onClick={() => handleProfileChange(prof)}
                className={`px-2 py-0.5 rounded text-[10px] capitalize cursor-pointer transition-colors ${
                  gpu.powerProfile === prof
                    ? 'bg-[#649bd4]/25 text-[#7eb3ed] font-semibold'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {prof}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleToggleGameMode}
            className={`px-2 py-0.5 rounded-lg border text-[10px] flex items-center gap-1 cursor-pointer transition-colors ${
              gpu.gameModeActive
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-semibold'
                : 'bg-[#141416] border-white/[0.07] text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Flame size={11} />
            <span>GameMode {gpu.gameModeActive ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {selectedPid && (
            <button
              onClick={() => handleKill(selectedPid)}
              className="px-2.5 py-1 rounded bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 text-[11px] font-semibold flex items-center gap-1 transition-colors"
            >
              <XCircle size={13} />
              Kill PID {selectedPid}
            </button>
          )}

          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
            <input
              type="text"
              value={filter}
              onChange={e => setFilter(e.target.value)}
              placeholder="Filter process..."
              className="w-36 focus:w-48 bg-[#141416] border border-white/[0.08] rounded-lg pl-7 pr-2 py-1 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-[#7eb3ed]/60"
            />
          </div>
        </div>
      </div>

      {/* Process Table Viewport */}
      <div className="flex-1 overflow-y-auto bg-[#141416]">
        <table className="w-full text-left text-[11px]">
          <thead className="sticky top-0 bg-[#1b1b1f] border-b border-white/[0.07] text-zinc-500 uppercase">
            <tr>
              <th className="py-2 px-3">PID</th>
              <th className="py-2 px-3">User</th>
              <th className="py-2 px-3">CPU%</th>
              <th className="py-2 px-3">MEM%</th>
              <th className="py-2 px-3">VSZ</th>
              <th className="py-2 px-3">RSS</th>
              <th className="py-2 px-3">Stat</th>
              <th className="py-2 px-3">Command</th>
            </tr>
          </thead>
          <tbody>
            {filteredProcs.map(proc => {
              const isSelected = selectedPid === proc.pid;
              return (
                <tr
                  key={proc.pid}
                  onClick={() => {
                    sound.playClick();
                    setSelectedPid(proc.pid);
                  }}
                  className={`cursor-pointer transition-colors border-b border-white/[0.04] ${
                    isSelected
                      ? 'bg-white/10 text-zinc-100'
                      : 'hover:bg-white/[0.04] text-zinc-300'
                  }`}
                >
                  <td className="py-1.5 px-3 font-semibold text-[#7eb3ed]">{proc.pid}</td>
                  <td className="py-1.5 px-3 text-zinc-400">{proc.user}</td>
                  <td className="py-1.5 px-3 font-semibold text-zinc-100">{proc.cpu.toFixed(1)}%</td>
                  <td className="py-1.5 px-3 text-zinc-300">{proc.mem.toFixed(1)}%</td>
                  <td className="py-1.5 px-3 text-zinc-500">{proc.vsz}</td>
                  <td className="py-1.5 px-3 text-zinc-500">{proc.rss}</td>
                  <td className="py-1.5 px-3 text-zinc-400">{proc.stat}</td>
                  <td className="py-1.5 px-3 text-zinc-200 truncate max-w-xs">{proc.command}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
