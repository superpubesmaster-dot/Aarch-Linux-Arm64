import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Crosshair,
  Pause,
  Play,
  RotateCcw,
  Shield,
  SlidersHorizontal,
} from 'lucide-react';
import {
  castRay,
  createInitialDoomState,
  DOOM_MAP,
  DoomGamePhase,
  DoomInputState,
  DoomQualityPreset,
  DoomWorldState,
  firePlayerWeapon,
  normalizeAngleDiff,
  stepDoomWorld,
} from '../../utils/doomEngine';
import { processManager } from '../../system/process';
import { GpuStats } from '../../types/system';
import { sound } from '../../utils/audio';

interface HudSnapshot {
  phase: DoomGamePhase;
  hp: number;
  armor: number;
  ammo: number;
  kills: number;
  totalEnemies: number;
  score: number;
  message: string;
}

const EMPTY_INPUT: DoomInputState = {
  forward: false,
  backward: false,
  strafeLeft: false,
  strafeRight: false,
  turnLeft: false,
  turnRight: false,
  sprint: false,
  fire: false,
};

export const DoomApp: React.FC = () => {
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const worldRef = useRef<DoomWorldState>(
    createInitialDoomState(autostart ? 'playing' : 'title')
  );
  const inputRef = useRef<DoomInputState>({ ...EMPTY_INPUT });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const muzzleFlashRef = useRef<number>(0);

  const [quality, setQuality] = useState<DoomQualityPreset>('ultra-radv');
  const [showMangoHud, setShowMangoHud] = useState(true);
  const [gpuStats, setGpuStats] = useState<GpuStats>(() => processManager.getGpuStats());
  const [fpsDisplay, setFpsDisplay] = useState(144);
  const [hud, setHud] = useState<HudSnapshot>(() => {
    const w = worldRef.current;
    return {
      phase: w.phase,
      hp: w.player.hp,
      armor: w.player.armor,
      ammo: w.player.ammo,
      kills: w.player.kills,
      totalEnemies: w.totalEnemies,
      score: w.player.score,
      message: w.lastHitMessage,
    };
  });

  const syncHudFromWorld = useCallback(() => {
    const w = worldRef.current;
    setHud(prev => {
      if (
        prev.phase === w.phase &&
        prev.hp === w.player.hp &&
        prev.armor === w.player.armor &&
        prev.ammo === w.player.ammo &&
        prev.kills === w.player.kills &&
        prev.score === w.player.score &&
        prev.message === w.lastHitMessage
      ) {
        return prev;
      }
      return {
        phase: w.phase,
        hp: w.player.hp,
        armor: w.player.armor,
        ammo: w.player.ammo,
        kills: w.player.kills,
        totalEnemies: w.totalEnemies,
        score: w.player.score,
        message: w.lastHitMessage,
      };
    });
  }, []);

  // Sync document.body.dataset.state for predictable game state lifecycle
  useEffect(() => {
    const mapped =
      hud.phase === 'victory' || hud.phase === 'gameover' ? 'gameover' : hud.phase;
    document.body.dataset.state = mapped;
    return () => {
      delete document.body.dataset.state;
    };
  }, [hud.phase]);

  // Drive RX 7800 XT GPU workload telemetry while Doom is active
  useEffect(() => {
    if (hud.phase === 'playing') {
      const load = quality === 'ultra-radv' ? 68 : 42;
      const vram = quality === 'ultra-radv' ? 3240 : 1850;
      processManager.setActiveGpuWorkload('doom', load, vram);
      setFpsDisplay(quality === 'ultra-radv' ? 144 : 118);
    } else {
      processManager.setActiveGpuWorkload('doom', 8, 640);
    }
    setGpuStats(processManager.getGpuStats());

    const timer = setInterval(() => {
      setGpuStats(processManager.getGpuStats());
    }, 900);

    return () => clearInterval(timer);
  }, [hud.phase, quality]);

  useEffect(() => {
    return () => {
      processManager.setActiveGpuWorkload('doom', 0, 0);
    };
  }, []);

  const startNewGame = useCallback(() => {
    sound.playClick();
    worldRef.current = createInitialDoomState('playing');
    inputRef.current = { ...EMPTY_INPUT };
    muzzleFlashRef.current = 0;
    syncHudFromWorld();
    containerRef.current?.focus();
  }, [syncHudFromWorld]);

  const togglePause = useCallback(() => {
    const w = worldRef.current;
    if (w.phase === 'playing') {
      w.phase = 'paused';
      inputRef.current = { ...EMPTY_INPUT };
      syncHudFromWorld();
    } else if (w.phase === 'paused') {
      w.phase = 'playing';
      syncHudFromWorld();
      containerRef.current?.focus();
    }
  }, [syncHudFromWorld]);

  const triggerFire = useCallback(() => {
    const w = worldRef.current;
    if (w.phase !== 'playing') return;
    const res = firePlayerWeapon(w);
    if (res.fired) {
      muzzleFlashRef.current = 0.1;
      sound.playBell();
      syncHudFromWorld();
    }
  }, [syncHudFromWorld]);

  // Keyboard & blur controls
  useEffect(() => {
    const clearHeld = () => {
      inputRef.current = { ...EMPTY_INPUT };
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const w = worldRef.current;

      if (w.phase === 'title' && (code === 'Enter' || code === 'Space')) {
        e.preventDefault();
        startNewGame();
        return;
      }

      if ((code === 'Escape' || code === 'KeyP') && (w.phase === 'playing' || w.phase === 'paused')) {
        e.preventDefault();
        togglePause();
        return;
      }

      if (code === 'F3') {
        e.preventDefault();
        setShowMangoHud(v => !v);
        return;
      }

      if (w.phase !== 'playing') return;

      if (code === 'KeyW' || code === 'ArrowUp') {
        e.preventDefault();
        inputRef.current.forward = true;
      } else if (code === 'KeyS' || code === 'ArrowDown') {
        e.preventDefault();
        inputRef.current.backward = true;
      } else if (code === 'KeyA') {
        inputRef.current.strafeLeft = true;
      } else if (code === 'KeyD') {
        inputRef.current.strafeRight = true;
      } else if (code === 'ArrowLeft' || code === 'KeyQ') {
        e.preventDefault();
        inputRef.current.turnLeft = true;
      } else if (code === 'ArrowRight' || code === 'KeyE') {
        e.preventDefault();
        inputRef.current.turnRight = true;
      } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
        inputRef.current.sprint = true;
      } else if (code === 'Space') {
        e.preventDefault();
        inputRef.current.fire = true;
        muzzleFlashRef.current = 0.1;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') inputRef.current.forward = false;
      else if (code === 'KeyS' || code === 'ArrowDown') inputRef.current.backward = false;
      else if (code === 'KeyA') inputRef.current.strafeLeft = false;
      else if (code === 'KeyD') inputRef.current.strafeRight = false;
      else if (code === 'ArrowLeft' || code === 'KeyQ') inputRef.current.turnLeft = false;
      else if (code === 'ArrowRight' || code === 'KeyE') inputRef.current.turnRight = false;
      else if (code === 'ShiftLeft' || code === 'ShiftRight') inputRef.current.sprint = false;
      else if (code === 'Space') inputRef.current.fire = false;
    };

    const handleVisibility = () => {
      if (document.hidden) clearHeld();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearHeld);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', clearHeld);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [startNewGame, togglePause]);

  // Real-time 3D Raycaster + Sprite Renderer Loop (capped ~30fps for smooth headless responsiveness)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTime = 0;

    const renderLoop = (now: number) => {
      animId = requestAnimationFrame(renderLoop);
      if (lastTime === 0) lastTime = now;
      const elapsed = (now - lastTime) / 1000;
      if (elapsed < 0.03) return; // ~33fps cap prevents Playwright stall
      lastTime = now;

      const world = worldRef.current;
      if (world.phase === 'playing') {
        const events = stepDoomWorld(world, inputRef.current, elapsed);
        if (events.fired) {
          muzzleFlashRef.current = 0.09;
          sound.playBell();
        }
        if (events.pickedUp || events.killed) {
          sound.playClick();
        }
        muzzleFlashRef.current = Math.max(0, muzzleFlashRef.current - elapsed);
        syncHudFromWorld();
      }

      const w = canvas.width;
      const h = canvas.height;
      const halfH = h / 2;
      const p = world.player;

      // Ceiling & Floor gradients
      const ceilGrad = ctx.createLinearGradient(0, 0, 0, halfH);
      ceilGrad.addColorStop(0, '#0f0f12');
      ceilGrad.addColorStop(1, '#1c1c22');
      ctx.fillStyle = ceilGrad;
      ctx.fillRect(0, 0, w, halfH);

      const floorGrad = ctx.createLinearGradient(0, halfH, 0, h);
      floorGrad.addColorStop(0, '#18181b');
      floorGrad.addColorStop(1, '#27272c');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, halfH, w, halfH);

      // Raycast Walls
      const rayCount = quality === 'ultra-radv' ? 160 : 96;
      const colW = w / rayCount;
      const fov = Math.PI / 2.8;
      const zBuffer = new Array<number>(rayCount);

      for (let i = 0; i < rayCount; i++) {
        const cameraOffset = (i / rayCount - 0.5) * fov;
        const rayAngle = p.angle + cameraOffset;
        const hit = castRay(p.x, p.y, rayAngle, 22);
        const perpDist = Math.max(0.12, hit.distance * Math.cos(cameraOffset));
        zBuffer[i] = perpDist;

        const wallH = Math.min(h * 1.4, (h / perpDist) * 0.92);
        const top = halfH - wallH / 2;
        const distFactor = Math.max(0.18, Math.min(1, 1.35 - perpDist / 13));
        const sideFactor = hit.side === 'ns' ? 0.78 : 1.0;
        const shade = distFactor * sideFactor;

        if (hit.wallType === 2) {
          // Tech slate column
          ctx.fillStyle = `rgb(${Math.round(54 * shade)}, ${Math.round(92 * shade)}, ${Math.round(138 * shade)})`;
        } else if (hit.wallType === 3) {
          // Reinforced bulkhead
          ctx.fillStyle = `rgb(${Math.round(115 * shade)}, ${Math.round(74 * shade)}, ${Math.round(62 * shade)})`;
        } else {
          // Concrete corridor
          ctx.fillStyle = `rgb(${Math.round(84 * shade)}, ${Math.round(86 * shade)}, ${Math.round(96 * shade)})`;
        }

        ctx.fillRect(i * colW, top, colW + 1, wallH);
      }

      // Billboards: Pickups, Enemies, Projectiles
      type SpriteDraw = {
        dist: number;
        screenX: number;
        size: number;
        draw: (sx: number, sy: number, size: number) => void;
      };
      const sprites: SpriteDraw[] = [];

      const projectSprite = (x: number, y: number, baseScale: number) => {
        const dx = x - p.x;
        const dy = y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.2 || dist > 18) return null;
        const relAngle = normalizeAngleDiff(Math.atan2(dy, dx), p.angle);
        if (Math.abs(relAngle) > fov * 0.7) return null;
        const screenX = (0.5 + relAngle / fov) * w;
        const size = (h / dist) * baseScale;
        const rayIdx = Math.floor((screenX / w) * rayCount);
        if (rayIdx >= 0 && rayIdx < rayCount && zBuffer[rayIdx] < dist - 0.15) {
          return null;
        }
        return { dist, screenX, size };
      };

      for (const item of world.pickups) {
        if (item.collected) continue;
        const proj = projectSprite(item.x, item.y, 0.34);
        if (!proj) continue;
        sprites.push({
          ...proj,
          draw: (sx, sy, sz) => {
            const boxY = sy + sz * 0.65;
            ctx.fillStyle =
              item.kind === 'health'
                ? '#22c55e'
                : item.kind === 'armor'
                ? '#649bd4'
                : '#f59e0b';
            ctx.fillRect(sx - sz * 0.35, boxY - sz * 0.35, sz * 0.7, sz * 0.55);
            ctx.strokeStyle = '#141416';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(sx - sz * 0.35, boxY - sz * 0.35, sz * 0.7, sz * 0.55);
          },
        });
      }

      for (const enemy of world.enemies) {
        if (!enemy.alive) continue;
        const scale = enemy.kind === 'charger' ? 0.78 : enemy.kind === 'drone' ? 0.58 : 0.64;
        const proj = projectSprite(enemy.x, enemy.y, scale);
        if (!proj) continue;
        sprites.push({
          ...proj,
          draw: (sx, sy, sz) => {
            const flashing = enemy.hitFlashTimer > 0;
            const winding = enemy.windupTimer > 0;
            // Torso & Shoulders
            const bodyCol = flashing
              ? '#ffffff'
              : winding
              ? '#fbbf24'
              : enemy.kind === 'charger'
              ? '#991b1b'
              : enemy.kind === 'drone'
              ? '#2563eb'
              : '#b91c1c';
            const trimCol = flashing ? '#ffffff' : '#18181b';

            // Pauldrons / Wings
            ctx.fillStyle = trimCol;
            ctx.beginPath();
            ctx.roundRect(sx - sz * 0.44, sy - sz * 0.34, sz * 0.88, sz * 0.28, 4);
            ctx.fill();

            // Main Armor Torso
            ctx.fillStyle = bodyCol;
            ctx.beginPath();
            ctx.roundRect(sx - sz * 0.32, sy - sz * 0.32, sz * 0.64, sz * 0.72, 6);
            ctx.fill();

            // Head / Helmet & Horns for Imp/Charger
            ctx.fillStyle = bodyCol;
            ctx.beginPath();
            ctx.roundRect(sx - sz * 0.18, sy - sz * 0.48, sz * 0.36, sz * 0.2, 4);
            ctx.fill();

            if (enemy.kind !== 'drone') {
              ctx.fillStyle = '#e4e4e7';
              ctx.beginPath();
              ctx.moveTo(sx - sz * 0.16, sy - sz * 0.46);
              ctx.lineTo(sx - sz * 0.25, sy - sz * 0.6);
              ctx.lineTo(sx - sz * 0.08, sy - sz * 0.48);
              ctx.fill();
              ctx.beginPath();
              ctx.moveTo(sx + sz * 0.16, sy - sz * 0.46);
              ctx.lineTo(sx + sz * 0.25, sy - sz * 0.6);
              ctx.lineTo(sx + sz * 0.08, sy - sz * 0.48);
              ctx.fill();
            }

            // Visor Eyes
            ctx.fillStyle = winding ? '#fef08a' : enemy.kind === 'drone' ? '#7eb3ed' : '#fca5a5';
            ctx.fillRect(sx - sz * 0.13, sy - sz * 0.41, sz * 0.09, sz * 0.05);
            ctx.fillRect(sx + sz * 0.04, sy - sz * 0.41, sz * 0.09, sz * 0.05);

            // Chest Core
            ctx.fillStyle = trimCol;
            ctx.fillRect(sx - sz * 0.12, sy - sz * 0.1, sz * 0.24, sz * 0.22);

            // Enemy Health Bar
            const barW = sz * 0.78;
            const hpPct = Math.max(0, enemy.hp / enemy.maxHp);
            ctx.fillStyle = '#18181b';
            ctx.fillRect(sx - barW / 2, sy - sz * 0.68, barW, 4);
            ctx.fillStyle = hpPct > 0.5 ? '#ef4444' : '#fbbf24';
            ctx.fillRect(sx - barW / 2, sy - sz * 0.68, barW * hpPct, 4);
          },
        });
      }

      for (const bolt of world.projectiles) {
        const proj = projectSprite(bolt.x, bolt.y, 0.24);
        if (!proj) continue;
        sprites.push({
          ...proj,
          draw: (sx, sy, sz) => {
            ctx.fillStyle = '#7eb3ed';
            ctx.beginPath();
            ctx.arc(sx, sy, Math.max(3, sz * 0.35), 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#e0f2fe';
            ctx.beginPath();
            ctx.arc(sx, sy, Math.max(1.5, sz * 0.18), 0, Math.PI * 2);
            ctx.fill();
          },
        });
      }

      sprites.sort((a, b) => b.dist - a.dist);
      for (const s of sprites) {
        s.draw(s.screenX, halfH, s.size);
      }

      // World particles
      for (const pt of world.particles) {
        const proj = projectSprite(pt.x, pt.y, 0.12);
        if (!proj) continue;
        ctx.fillStyle = pt.color;
        ctx.fillRect(proj.screenX - 2, halfH - (pt.z - 0.5) * proj.size * 3, 4, 4);
      }

      // Corner Compact Minimap
      const mapCell = 5.5;
      const mapX0 = w - DOOM_MAP[0].length * mapCell - 12;
      const mapY0 = 12;
      ctx.fillStyle = 'rgba(20, 20, 24, 0.82)';
      ctx.fillRect(
        mapX0 - 4,
        mapY0 - 4,
        DOOM_MAP[0].length * mapCell + 8,
        DOOM_MAP.length * mapCell + 8
      );
      for (let my = 0; my < DOOM_MAP.length; my++) {
        for (let mx = 0; mx < DOOM_MAP[my].length; mx++) {
          if (DOOM_MAP[my][mx] > 0) {
            ctx.fillStyle = '#52525b';
            ctx.fillRect(mapX0 + mx * mapCell, mapY0 + my * mapCell, mapCell - 0.5, mapCell - 0.5);
          }
        }
      }
      for (const enemy of world.enemies) {
        if (!enemy.alive) continue;
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(mapX0 + enemy.x * mapCell - 1.5, mapY0 + enemy.y * mapCell - 1.5, 3, 3);
      }
      ctx.fillStyle = '#7eb3ed';
      ctx.beginPath();
      ctx.arc(mapX0 + p.x * mapCell, mapY0 + p.y * mapCell, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7eb3ed';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(mapX0 + p.x * mapCell, mapY0 + p.y * mapCell);
      ctx.lineTo(
        mapX0 + (p.x + Math.cos(p.angle) * 1.4) * mapCell,
        mapY0 + (p.y + Math.sin(p.angle) * 1.4) * mapCell
      );
      ctx.stroke();

      // Player Damage Vignette
      if (p.damageFlash > 0) {
        ctx.fillStyle = `rgba(220, 38, 38, ${Math.min(0.38, p.damageFlash * 1.4)})`;
        ctx.fillRect(0, 0, w, h);
      }

      // Crosshair
      if (world.phase === 'playing') {
        ctx.strokeStyle = muzzleFlashRef.current > 0 ? '#fbbf24' : '#e4e4e7';
        ctx.lineWidth = 1.5;
        const cx = w / 2;
        const cy = h / 2;
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy);
        ctx.lineTo(cx - 3, cy);
        ctx.moveTo(cx + 3, cy);
        ctx.lineTo(cx + 8, cy);
        ctx.moveTo(cx, cy - 8);
        ctx.lineTo(cx, cy - 3);
        ctx.moveTo(cx, cy + 3);
        ctx.lineTo(cx, cy + 8);
        ctx.stroke();
      }
    };

    animId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(animId);
  }, [quality, syncHudFromWorld]);

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      className="flex-1 flex flex-col bg-[#141416] text-zinc-100 select-none overflow-hidden focus:outline-none"
    >
      {/* Top Bar: Graphics Preset & MangoHud Toggle */}
      <div className="h-9 bg-[#1b1b1f] border-b border-white/[0.07] px-3 flex items-center justify-between text-[11px] shrink-0">
        <div className="flex items-center gap-2">
          <Crosshair size={14} className="text-rose-400" />
          <span className="font-semibold text-zinc-100">DOOM ARM64 · E1M1 Hangar</span>
          <span className="text-zinc-500 hidden sm:inline font-mono">· Vulkan RADV</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-[#141416] border border-white/[0.07] rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setQuality('balanced');
              }}
              className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer transition-colors ${
                quality === 'balanced' ? 'bg-[#27272c] text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Balanced
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setQuality('ultra-radv');
              }}
              className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer transition-colors ${
                quality === 'ultra-radv' ? 'bg-[#649bd4]/25 text-[#7eb3ed] font-semibold' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Ultra RADV 144Hz
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowMangoHud(v => !v)}
            className={`px-2 py-0.5 rounded-lg border text-[10px] font-mono flex items-center gap-1 cursor-pointer transition-colors ${
              showMangoHud
                ? 'bg-[#27272c] border-[#649bd4]/40 text-[#7eb3ed]'
                : 'bg-[#141416] border-white/[0.07] text-zinc-400'
            }`}
          >
            <Activity size={11} />
            <span>MangoHud</span>
          </button>

          {hud.phase === 'playing' && (
            <button
              type="button"
              onClick={togglePause}
              className="px-2 py-0.5 rounded-lg bg-[#27272c] hover:bg-[#323238] border border-white/[0.08] text-zinc-200 text-[10px] flex items-center gap-1 cursor-pointer"
            >
              <Pause size={11} />
              <span>Pause</span>
            </button>
          )}
        </div>
      </div>

      {/* 3D Canvas Viewport */}
      <div
        onClick={() => {
          containerRef.current?.focus();
          if (hud.phase === 'playing') triggerFire();
        }}
        className="relative flex-1 bg-black flex items-center justify-center overflow-hidden cursor-crosshair"
      >
        <canvas ref={canvasRef} width={640} height={360} className="w-full h-full object-contain" />

        {/* MangoHud RDNA 3 Overlay (Zero backdrop-blur per game HUD hygiene) */}
        {showMangoHud && (
          <div className="absolute top-2.5 left-2.5 bg-[#141416]/85 border border-white/[0.08] rounded-lg px-2.5 py-1.5 font-mono text-[10px] leading-snug text-zinc-200 pointer-events-none tabular-nums">
            <div className="text-[#7eb3ed] font-semibold">RX 7800 XT · RADV</div>
            <div>
              GPU {gpuStats.usage}% · {gpuStats.coreClockMHz} MHz · {gpuStats.tempC}°C
            </div>
            <div>
              VRAM {gpuStats.vramUsedMB} MiB · {gpuStats.powerWatts}W · {fpsDisplay} FPS
            </div>
          </div>
        )}

        {/* Active Weapon Model */}
        {hud.phase === 'playing' && (
          <div
            className={`absolute bottom-0 left-1/2 -translate-x-1/2 pointer-events-none transition-transform duration-75 ${
              muzzleFlashRef.current > 0 ? '-translate-y-2 scale-105' : ''
            }`}
          >
            <div className="w-20 h-24 bg-[#222226] border-2 border-zinc-600 rounded-t-lg mx-auto flex flex-col items-center pt-2 relative">
              <div className="w-6 h-6 rounded-full bg-[#141416] border border-zinc-500 mb-1" />
              <div className="w-2.5 h-10 bg-zinc-700" />
              {muzzleFlashRef.current > 0 && (
                <div className="absolute -top-6 w-10 h-10 bg-amber-400/90 rounded-full" />
              )}
            </div>
          </div>
        )}

        {/* Controls Tip Banner */}
        {hud.phase === 'playing' && (
          <div className="absolute bottom-2 left-2.5 bg-[#141416]/85 border border-white/[0.07] px-2.5 py-1 rounded-lg font-mono text-[10px] text-zinc-300 pointer-events-none">
            {hud.message}
          </div>
        )}

        {/* Title Screen Overlay */}
        {hud.phase === 'title' && (
          <div className="absolute inset-0 bg-[#121214]/90 flex flex-col items-center justify-center p-6 text-center">
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#7eb3ed] mb-1">
              Vulkan RADV · RX 7800 XT Accelerated
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-zinc-100">
              DOOM ARM64 · HANGAR
            </h1>
            <p className="text-xs text-zinc-400 mt-2 max-w-md">
              Clear 7 hostiles across E1M1 sectors. Collect medkits, armor, and pulse shells while dodging drones and chargers.
            </p>
            <div className="mt-4 px-3.5 py-2 rounded-xl bg-[#1b1b1f] border border-white/[0.08] font-mono text-[11px] text-zinc-300">
              WASD / Arrows: Move · Q/E or Left/Right: Turn · Space / Click: Fire · Shift: Sprint · P: Pause
            </div>
            <button
              type="button"
              data-start="true"
              onClick={e => {
                e.stopPropagation();
                startNewGame();
              }}
              className="mt-5 px-6 py-2.5 rounded-xl bg-[#649bd4] hover:bg-[#77ace2] text-zinc-950 font-bold text-xs tracking-wide flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Play size={14} />
              <span>START MISSION</span>
            </button>
          </div>
        )}

        {/* Pause Overlay */}
        {hud.phase === 'paused' && (
          <div className="absolute inset-0 bg-[#121214]/88 flex flex-col items-center justify-center p-6 text-center">
            <SlidersHorizontal size={28} className="text-[#7eb3ed] mb-2" />
            <h2 className="text-xl font-bold text-zinc-100">MISSION PAUSED</h2>
            <p className="text-xs text-zinc-400 font-mono mt-1">
              Hostiles Remaining: {hud.totalEnemies - hud.kills} · Score: {hud.score}
            </p>
            <div className="flex items-center gap-2.5 mt-4">
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  togglePause();
                }}
                className="px-4 py-2 rounded-xl bg-[#649bd4] hover:bg-[#77ace2] text-zinc-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Play size={13} />
                <span>Resume</span>
              </button>
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  startNewGame();
                }}
                className="px-4 py-2 rounded-xl bg-[#27272c] hover:bg-[#323238] border border-white/[0.08] text-zinc-200 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>Restart</span>
              </button>
            </div>
          </div>
        )}

        {/* Victory / Game Over Overlay */}
        {(hud.phase === 'victory' || hud.phase === 'gameover') && (
          <div className="absolute inset-0 bg-[#121214]/92 flex flex-col items-center justify-center p-6 text-center">
            <Shield
              size={32}
              className={hud.phase === 'victory' ? 'text-emerald-400 mb-2' : 'text-rose-400 mb-2'}
            />
            <h2 className="text-2xl font-extrabold text-zinc-100">
              {hud.phase === 'victory' ? 'SECTOR CLEARED' : 'MARINE DOWN'}
            </h2>
            <p className="text-xs text-zinc-400 font-mono mt-1.5">
              Frags: {hud.kills}/{hud.totalEnemies} · Final Score: {hud.score}
            </p>
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                startNewGame();
              }}
              className="mt-5 px-5 py-2 rounded-xl bg-[#649bd4] hover:bg-[#77ace2] text-zinc-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw size={14} />
              <span>Play Again</span>
            </button>
          </div>
        )}
      </div>

      {/* Bottom Classic Status HUD */}
      <div className="h-14 bg-[#18181b] border-t border-white/[0.08] px-4 flex items-center justify-around font-mono text-center shrink-0 tabular-nums">
        <div className="flex flex-col items-center">
          <span className="text-[10px] text-amber-400 font-bold uppercase">Ammo</span>
          <span className="text-lg font-extrabold text-zinc-100">{hud.ammo}</span>
        </div>

        <div className="flex flex-col items-center">
          <span className="text-[10px] text-rose-400 font-bold uppercase">Health</span>
          <span className="text-lg font-extrabold text-rose-300">{hud.hp}%</span>
        </div>

        <div className="w-10 h-10 rounded-lg bg-[#222226] border border-white/[0.08] flex items-center justify-center text-xs font-bold text-zinc-200">
          {hud.hp > 60 ? '>_<' : hud.hp > 0 ? 'o_o' : 'x_x'}
        </div>

        <div className="flex flex-col items-center">
          <span className="text-[10px] text-[#7eb3ed] font-bold uppercase">Armor</span>
          <span className="text-lg font-extrabold text-zinc-200">{hud.armor}%</span>
        </div>

        <div className="flex flex-col items-center">
          <span className="text-[10px] text-emerald-400 font-bold uppercase">Frags</span>
          <span className="text-lg font-extrabold text-emerald-300">
            {hud.kills}/{hud.totalEnemies}
          </span>
        </div>
      </div>
    </div>
  );
};
