import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Cpu,
  Flame,
  Gauge,
  Layers,
  Pause,
  Play,
  RotateCw,
  Zap,
} from 'lucide-react';
import { GpuPowerProfile, GpuStats } from '../../types/system';
import { processManager } from '../../system/process';
import {
  calculateWorkloadMetrics,
  generateParticleCloud,
  generateSubdividedMesh,
  generateTerrainGrid,
  GpuSceneId,
  MsaaLevel,
  normalizeVec3,
  projectPoint3D,
  RenderResolution,
  rotatePoint3D,
} from '../../utils/gpuRenderer';
import { sound } from '../../utils/audio';

export const GpuWorkbenchApp: React.FC = () => {
  const [scene, setScene] = useState<GpuSceneId>('pbr-crystal');
  const [resolution, setResolution] = useState<RenderResolution>('1440p');
  const [msaa, setMsaa] = useState<MsaaLevel>(4);
  const [powerProfile, setPowerProfile] = useState<GpuPowerProfile>(() =>
    processManager.getGpuPowerProfile()
  );
  const [isBenchmarking, setIsBenchmarking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [autoOrbit, setAutoOrbit] = useState(true);
  const [gpuStats, setGpuStats] = useState<GpuStats>(() => processManager.getGpuStats());

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const orbitRef = useRef({ yaw: 0.45, pitch: 0.35, dragging: false, lastX: 0, lastY: 0 });
  const autoOrbitRef = useRef(autoOrbit);
  autoOrbitRef.current = autoOrbit;

  const mesh = useMemo(() => generateSubdividedMesh(2), []);
  const particles = useMemo(() => generateParticleCloud(320), []);
  const terrain = useMemo(() => generateTerrainGrid(14), []);

  const workloadMetrics = useMemo(
    () =>
      calculateWorkloadMetrics({
        scene,
        resolution,
        msaa,
        powerProfile,
        isBenchmarking,
        isPaused,
      }),
    [scene, resolution, msaa, powerProfile, isBenchmarking, isPaused]
  );

  // Sync workload to ProcessManager hardware telemetry
  useEffect(() => {
    processManager.setActiveGpuWorkload(
      'gpu-studio',
      workloadMetrics.gpuLoadPct,
      workloadMetrics.vramMB
    );
    setGpuStats(processManager.getGpuStats());

    const timer = setInterval(() => {
      setGpuStats(processManager.getGpuStats());
    }, 900);

    return () => {
      clearInterval(timer);
    };
  }, [workloadMetrics]);

  // Clear GPU workload on unmount
  useEffect(() => {
    return () => {
      processManager.setActiveGpuWorkload('gpu-studio', 0, 0);
    };
  }, []);

  // 3D Hardware Rasterizer Viewport Loop (capped at ~30fps for snappy main-thread responsiveness)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastDraw = 0;
    let simTime = 0;
    const lightDir = normalizeVec3({ x: 0.55, y: 0.72, z: 0.65 });

    const drawFrame = (now: number) => {
      animId = requestAnimationFrame(drawFrame);

      if (now - lastDraw < 32) return;
      const dt = Math.min(0.05, lastDraw === 0 ? 0.032 : (now - lastDraw) / 1000);
      lastDraw = now;

      if (!isPaused) {
        const speedBoost = isBenchmarking ? 1.85 : 1.0;
        simTime += dt * speedBoost;
        if (autoOrbitRef.current && !orbitRef.current.dragging) {
          orbitRef.current.yaw += dt * 0.55 * speedBoost;
        }
      }

      const w = canvas.width;
      const h = canvas.height;
      const { yaw, pitch } = orbitRef.current;

      // Matte Dark Material Viewport Background
      ctx.fillStyle = '#121214';
      ctx.fillRect(0, 0, w, h);

      // Subtle calibration grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
      ctx.lineWidth = 1;
      for (let gx = 40; gx < w; gx += 48) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 40; gy < h; gy += 48) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      if (scene === 'pbr-crystal') {
        const pulseScale = 1.28 + Math.sin(simTime * 1.4) * 0.04;
        const transformed = mesh.vertices.map(v => {
          const disp = 1 + 0.07 * Math.sin(v.x * 4 + simTime * 2.2) * Math.cos(v.y * 4 - simTime * 1.6);
          return rotatePoint3D(
            { x: v.x * pulseScale * disp, y: v.y * pulseScale * disp, z: v.z * pulseScale * disp },
            yaw,
            pitch
          );
        });

        const drawTris: {
          ax: number;
          ay: number;
          bx: number;
          by: number;
          cx: number;
          cy: number;
          depth: number;
          shade: number;
          spec: number;
        }[] = [];

        for (const face of mesh.faces) {
          const vA = transformed[face.a];
          const vB = transformed[face.b];
          const vC = transformed[face.c];

          const ux = vB.x - vA.x;
          const uy = vB.y - vA.y;
          const uz = vB.z - vA.z;
          const vx = vC.x - vA.x;
          const vy = vC.y - vA.y;
          const vz = vC.z - vA.z;

          const nx = uy * vz - uz * vy;
          const ny = uz * vx - ux * vz;
          const nz = ux * vy - uy * vx;

          // Backface culling (camera looks along -Z toward origin at +4.2)
          if (nz <= 0) continue;

          const n = normalizeVec3({ x: nx, y: ny, z: nz });
          const pA = projectPoint3D(vA, w, h, 380, 4.1);
          const pB = projectPoint3D(vB, w, h, 380, 4.1);
          const pC = projectPoint3D(vC, w, h, 380, 4.1);
          if (!pA || !pB || !pC) continue;

          const diff = Math.max(0.14, n.x * lightDir.x + n.y * lightDir.y + n.z * lightDir.z);
          const halfVec = normalizeVec3({
            x: lightDir.x,
            y: lightDir.y,
            z: lightDir.z + 1,
          });
          const spec = Math.pow(Math.max(0, n.x * halfVec.x + n.y * halfVec.y + n.z * halfVec.z), 20);

          drawTris.push({
            ax: pA.x,
            ay: pA.y,
            bx: pB.x,
            by: pB.y,
            cx: pC.x,
            cy: pC.y,
            depth: (pA.z + pB.z + pC.z) / 3,
            shade: diff,
            spec,
          });
        }

        drawTris.sort((a, b) => b.depth - a.depth);

        for (const tri of drawTris) {
          const r = Math.min(240, Math.round(28 + tri.shade * 68 + tri.spec * 115));
          const g = Math.min(245, Math.round(42 + tri.shade * 112 + tri.spec * 120));
          const b = Math.min(255, Math.round(64 + tri.shade * 158 + tri.spec * 130));

          ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
          ctx.strokeStyle = 'rgba(18, 18, 22, 0.45)';
          ctx.lineWidth = msaa >= 4 ? 0.65 : 1;

          ctx.beginPath();
          ctx.moveTo(tri.ax, tri.ay);
          ctx.lineTo(tri.bx, tri.by);
          ctx.lineTo(tri.cx, tri.cy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (scene === 'compute-vortex') {
        const projected: { x: number; y: number; z: number; size: number; layer: number }[] = [];
        for (const pt of particles) {
          const theta = pt.angle + simTime * pt.speed;
          const radial = pt.radius * (0.85 + 0.15 * Math.sin(simTime * 1.5 + pt.height * 3));
          const pos = rotatePoint3D(
            {
              x: Math.cos(theta) * radial,
              y: pt.height + Math.sin(theta * 2 + simTime) * 0.12,
              z: Math.sin(theta) * radial,
            },
            yaw,
            pitch
          );
          const pr = projectPoint3D(pos, w, h, 380, 4.3);
          if (!pr) continue;
          projected.push({
            x: pr.x,
            y: pr.y,
            z: pr.z,
            size: Math.max(1.5, Math.min(5.2, pr.scale * 0.032)),
            layer: pt.layer,
          });
        }

        projected.sort((a, b) => b.z - a.z);
        for (const pt of projected) {
          const alpha = Math.max(0.25, Math.min(0.95, 1.35 - pt.z / 6));
          ctx.fillStyle =
            pt.layer === 0
              ? `rgba(126, 179, 237, ${alpha})`
              : pt.layer === 1
              ? `rgba(100, 155, 212, ${alpha})`
              : `rgba(212, 212, 216, ${alpha * 0.85})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Volumetric Wireframe Terrain
        const projectedRows = terrain.map(row =>
          row.map(pt => {
            const wave =
              Math.sin(pt.x * 2.2 + simTime * 1.9) * 0.28 +
              Math.cos(pt.z * 2.4 - simTime * 1.4) * 0.24;
            const rotated = rotatePoint3D({ x: pt.x, y: wave - 0.15, z: pt.z }, yaw, pitch);
            return projectPoint3D(rotated, w, h, 370, 4.6);
          })
        );

        ctx.lineWidth = 1.25;
        for (let z = 0; z < projectedRows.length; z++) {
          for (let x = 0; x < projectedRows[z].length; x++) {
            const cur = projectedRows[z][x];
            if (!cur) continue;
            const depthShade = Math.max(0.2, Math.min(0.95, 1.25 - cur.z / 7));
            ctx.strokeStyle = `rgba(126, 179, 237, ${depthShade})`;

            if (x + 1 < projectedRows[z].length && projectedRows[z][x + 1]) {
              const right = projectedRows[z][x + 1]!;
              ctx.beginPath();
              ctx.moveTo(cur.x, cur.y);
              ctx.lineTo(right.x, right.y);
              ctx.stroke();
            }
            if (z + 1 < projectedRows.length && projectedRows[z + 1][x]) {
              const down = projectedRows[z + 1][x]!;
              ctx.beginPath();
              ctx.moveTo(cur.x, cur.y);
              ctx.lineTo(down.x, down.y);
              ctx.stroke();
            }
          }
        }
      }
    };

    animId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(animId);
  }, [scene, msaa, isBenchmarking, isPaused, mesh, particles, terrain]);

  const handlePowerProfileChange = (next: GpuPowerProfile) => {
    sound.playClick();
    processManager.setGpuPowerProfile(next);
    setPowerProfile(next);
    setGpuStats(processManager.getGpuStats());
  };

  return (
    <div className="flex-1 flex flex-col bg-[#141416] text-zinc-100 select-none overflow-hidden font-sans text-xs">
      {/* Top Toolbar */}
      <div className="h-10 bg-[#1b1b1f] border-b border-white/[0.07] px-3 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Gauge size={15} className="text-[#7eb3ed] shrink-0" />
          <span className="font-semibold text-zinc-100 whitespace-nowrap">Vulkan GPU Studio</span>
          <span className="text-[11px] text-zinc-400 font-mono hidden md:inline truncate">
            · RX 7800 XT · {gpuStats.api}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setAutoOrbit(v => !v);
            }}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
              autoOrbit
                ? 'bg-[#27272c] border-[#649bd4]/50 text-[#7eb3ed]'
                : 'bg-[#1e1e22] border-white/[0.07] text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <RotateCw size={12} />
            <span>Auto-Orbit</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setIsPaused(p => !p);
            }}
            className="px-2.5 py-1 rounded-lg bg-[#27272c] hover:bg-[#323238] border border-white/[0.08] text-zinc-200 text-[11px] font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
          >
            {isPaused ? <Play size={12} /> : <Pause size={12} />}
            <span>{isPaused ? 'Resume' : 'Pause'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setIsPaused(false);
              setIsBenchmarking(b => !b);
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
              isBenchmarking
                ? 'bg-amber-500/20 border border-amber-400/50 text-amber-200'
                : 'bg-[#649bd4] hover:bg-[#77ace2] text-zinc-950'
            }`}
          >
            <Flame size={12} />
            <span>{isBenchmarking ? 'Stop Stress Test' : 'Run Stress Benchmark'}</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left: Interactive 3D Viewport */}
        <div className="flex-1 relative bg-[#121214] flex flex-col min-w-0">
          <canvas
            ref={canvasRef}
            width={640}
            height={420}
            onPointerDown={e => {
              orbitRef.current.dragging = true;
              orbitRef.current.lastX = e.clientX;
              orbitRef.current.lastY = e.clientY;
            }}
            onPointerMove={e => {
              if (!orbitRef.current.dragging) return;
              const dx = e.clientX - orbitRef.current.lastX;
              const dy = e.clientY - orbitRef.current.lastY;
              orbitRef.current.lastX = e.clientX;
              orbitRef.current.lastY = e.clientY;
              orbitRef.current.yaw += dx * 0.01;
              orbitRef.current.pitch = Math.max(-1.2, Math.min(1.2, orbitRef.current.pitch + dy * 0.01));
            }}
            onPointerUp={() => {
              orbitRef.current.dragging = false;
            }}
            onPointerLeave={() => {
              orbitRef.current.dragging = false;
            }}
            className="w-full h-full object-contain cursor-grab active:cursor-grabbing"
          />

          {/* Top-left subtle HUD readout */}
          <div className="absolute top-3 left-3 bg-[#1b1b1f]/90 border border-white/[0.08] rounded-xl px-3 py-1.5 font-mono text-[11px] text-zinc-300 flex items-center gap-3 pointer-events-none">
            <span className="text-[#7eb3ed] font-semibold tabular-nums">
              {workloadMetrics.estimatedFps} FPS
            </span>
            <span className="text-zinc-500">·</span>
            <span className="tabular-nums">{workloadMetrics.frameTimeMs.toFixed(1)} ms</span>
            <span className="text-zinc-500">·</span>
            <span className="tabular-nums">
              {(workloadMetrics.trianglesPerFrame / 1000).toFixed(0)}K tris/frame
            </span>
          </div>

          {/* Bottom-left hint & scene selector */}
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 bg-[#1b1b1f]/90 border border-white/[0.08] rounded-xl p-1">
              {(
                [
                  { id: 'pbr-crystal', label: 'PBR Polyhedron' },
                  { id: 'compute-vortex', label: 'Compute Vortex' },
                  { id: 'terrain-mesh', label: 'Wireframe Terrain' },
                ] as { id: GpuSceneId; label: string }[]
              ).map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setScene(item.id);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                    scene === item.id
                      ? 'bg-[#2b2b32] text-[#7eb3ed] border border-white/[0.1]'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <span className="hidden sm:inline text-[10px] font-mono text-zinc-500 bg-[#1b1b1f]/80 px-2.5 py-1 rounded-lg border border-white/[0.06]">
              Drag viewport to orbit camera
            </span>
          </div>
        </div>

        {/* Right: GPU Telemetry & Pipeline Settings */}
        <aside className="w-72 bg-[#18181b] border-l border-white/[0.07] p-2.5 flex flex-col gap-2 overflow-y-auto shrink-0">
          {/* Live Hardware Telemetry */}
          <div className="p-2.5 rounded-xl bg-[#222226] border border-white/[0.06] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#7eb3ed] flex items-center gap-1.5">
                <Activity size={13} />
                RDNA 3 Telemetry
              </span>
              <span className="text-[10px] font-mono text-amber-300 tabular-nums font-semibold">
                {gpuStats.tempC}°C
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-zinc-400">GPU Core Load</span>
                <span className="font-mono font-semibold text-zinc-100 tabular-nums">
                  {gpuStats.usage}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-[#2e2e34] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#649bd4] transition-all duration-300"
                  style={{ width: `${gpuStats.usage}%` }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-zinc-400">GDDR6 VRAM</span>
                <span className="font-mono font-semibold text-zinc-100 tabular-nums">
                  {gpuStats.vramUsedMB} / {gpuStats.vramTotalMB} MiB
                </span>
              </div>
              <div className="w-full h-1.5 bg-[#2e2e34] rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-400/80 transition-all duration-300"
                  style={{ width: `${Math.min(100, (gpuStats.vramUsedMB / gpuStats.vramTotalMB) * 100)}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-white/[0.06] text-[10px] font-mono">
              <div>
                <span className="text-zinc-500 block">Shader Clock</span>
                <span className="text-zinc-200 font-semibold tabular-nums">{gpuStats.coreClockMHz} MHz</span>
              </div>
              <div>
                <span className="text-zinc-500 block">Board Power</span>
                <span className="text-zinc-200 font-semibold tabular-nums">
                  {gpuStats.powerWatts}W / {gpuStats.maxPowerWatts}W
                </span>
              </div>
              <div>
                <span className="text-zinc-500 block">Compute Output</span>
                <span className="text-[#7eb3ed] font-semibold tabular-nums">
                  {(workloadMetrics.activeGflops / 1000).toFixed(1)} TFLOPS
                </span>
              </div>
              <div>
                <span className="text-zinc-500 block">Fan Speed</span>
                <span className="text-zinc-200 font-semibold tabular-nums">{gpuStats.fanRpm} RPM</span>
              </div>
            </div>
          </div>

          {/* Pipeline & Render Quality */}
          <div className="p-2.5 rounded-xl bg-[#222226] border border-white/[0.06] space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-200">
              <Layers size={13} className="text-[#7eb3ed]" />
              <span>Render Quality</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-[9px] text-zinc-400 uppercase tracking-wider font-mono block mb-1">
                  Resolution
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {(['1080p', '1440p', '4k'] as RenderResolution[]).map(res => (
                    <button
                      key={res}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setResolution(res);
                      }}
                      className={`py-1 rounded-lg text-[10px] font-mono uppercase border transition-colors cursor-pointer ${
                        resolution === res
                          ? 'bg-[#649bd4]/20 border-[#649bd4]/60 text-[#7eb3ed] font-semibold'
                          : 'bg-[#18181b] border-white/[0.06] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {res}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-[9px] text-zinc-400 uppercase tracking-wider font-mono block mb-1">
                  MSAA
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {([1, 4, 8] as MsaaLevel[]).map(lvl => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setMsaa(lvl);
                      }}
                      className={`py-1 rounded-lg text-[10px] font-mono border transition-colors cursor-pointer ${
                        msaa === lvl
                          ? 'bg-[#649bd4]/20 border-[#649bd4]/60 text-[#7eb3ed] font-semibold'
                          : 'bg-[#18181b] border-white/[0.06] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {lvl === 1 ? 'Off' : `${lvl}x`}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Power & Governor Profile */}
          <div className="p-2.5 rounded-xl bg-[#222226] border border-white/[0.06] space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-200">
              <Zap size={13} className="text-amber-300" />
              <span>GPU Power Governor</span>
            </div>

            <div className="flex flex-col gap-1">
              {(
                [
                  { id: 'balanced', label: 'Balanced · 200W', sub: '2124 MHz · Quiet Fan' },
                  { id: 'performance', label: 'Performance · 263W', sub: '2430 MHz · GameMode Boost' },
                  { id: 'overdrive', label: 'Overdrive · 315W', sub: '2740 MHz · 42.1 TFLOPS Peak' },
                ] as { id: GpuPowerProfile; label: string; sub: string }[]
              ).map(prof => (
                <button
                  key={prof.id}
                  type="button"
                  onClick={() => handlePowerProfileChange(prof.id)}
                  className={`px-2 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    powerProfile === prof.id
                      ? 'bg-[#2a2a32] border-[#649bd4]/60 text-zinc-100'
                      : 'bg-[#18181b] border-white/[0.06] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <div className="text-[11px] font-semibold flex items-center justify-between leading-tight">
                    <span>{prof.label}</span>
                    {powerProfile === prof.id && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#7eb3ed]" />
                    )}
                  </div>
                  <div className="text-[9px] font-mono text-zinc-500 mt-0.5 leading-tight">{prof.sub}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-auto text-[10px] font-mono text-zinc-500 flex items-center gap-1.5 px-1">
            <Cpu size={11} />
            <span>{gpuStats.driver} · {gpuStats.shaderUnits} Shaders</span>
          </div>
        </aside>
      </div>
    </div>
  );
};
