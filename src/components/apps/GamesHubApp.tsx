import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Check,
  Crosshair,
  FolderOpen,
  Gamepad2,
  Globe,
  HardDrive,
  HeartPulse,
  Laptop,
  LogIn,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Shield,
  UserCheck,
  Wifi,
} from 'lucide-react';
import {
  BLACK_OPS_CATALOG,
  BlackOpsEntry,
  BlackOpsId,
  CodInput,
  CodMatchState,
  CodPlayMode,
  createInitialCodMatch,
  fireCodWeapon,
  getBlackOpsEntry,
  reloadCodWeapon,
  stepCodMatch,
  triggerSecondWindRevive,
} from '../../utils/codEngine';
import { DEFAULT_BO2_OPERATOR_ID, getBo2Operator } from '../../utils/bo2Operators';
import {
  drawFirstPersonOperatorWeapon,
  drawTacticalPerson3D,
} from '../../utils/codPersonRenderer';
import {
  GAMING_PLATFORMS,
  GamingPlatformId,
  PlatformAccountSession,
  gamePlatformAuth,
} from '../../system/gameAuth';
import { castRay, DOOM_MAP, normalizeAngleDiff } from '../../utils/doomEngine';
import { processManager } from '../../system/process';
import { GpuStats } from '../../types/system';
import { sound } from '../../utils/audio';
import { OperatorPortraitSvg } from './OperatorPortraitSvg';
import { OperatorSelectView } from './OperatorSelectView';

interface GamesHubAppProps {
  initialTitleId?: BlackOpsId;
  initialMode?: CodPlayMode;
  onOpenFolder?: (path: string) => void;
  onOpenDoom?: () => void;
}

const EMPTY_COD_INPUT: CodInput = {
  forward: false,
  backward: false,
  strafeLeft: false,
  strafeRight: false,
  turnLeft: false,
  turnRight: false,
  sprint: false,
  fire: false,
};

export const GamesHubApp: React.FC<GamesHubAppProps> = ({
  initialTitleId,
  initialMode,
  onOpenFolder,
  onOpenDoom,
}) => {
  const [activeSession, setActiveSession] = useState<PlatformAccountSession | null>(() =>
    gamePlatformAuth.getActiveSession()
  );
  const [linkedAccounts, setLinkedAccounts] = useState<PlatformAccountSession[]>(() =>
    gamePlatformAuth.getLinkedAccounts()
  );

  // Platform Login Modal state
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<GamingPlatformId>('steam');
  const [gamertagInput, setGamertagInput] = useState('ArchOperator_64');
  const [passwordInput, setPasswordInput] = useState('');
  const [regionInput, setRegionInput] = useState('NA-West');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [pendingOnlineTitle, setPendingOnlineTitle] = useState<BlackOpsId | null>(null);

  // Library Filter & Black Ops 2 Operator Selection
  const [filterMode, setFilterMode] = useState<'all' | 'cod' | 'classic'>('all');
  const [selectedBo2OperatorId, setSelectedBo2OperatorId] = useState<string>(DEFAULT_BO2_OPERATOR_ID);
  const [pendingBo2Mode, setPendingBo2Mode] = useState<CodPlayMode | null>(null);

  // Active Match State (null = Games Folder library or Operator Select view)
  const [activeTitle, setActiveTitle] = useState<BlackOpsEntry | null>(() =>
    initialTitleId ? getBlackOpsEntry(initialTitleId) : null
  );
  const [activePlayMode, setActivePlayMode] = useState<CodPlayMode>(initialMode || 'local');
  const [showMangoHud, setShowMangoHud] = useState(true);
  const [gpuStats, setGpuStats] = useState<GpuStats>(() => processManager.getGpuStats());

  const matchRef = useRef<CodMatchState | null>(
    initialTitleId
      ? createInitialCodMatch({
          titleId: initialTitleId,
          mode: initialMode || 'local',
          operatorId: initialTitleId === 'bo2' ? DEFAULT_BO2_OPERATOR_ID : undefined,
        })
      : null
  );
  const inputRef = useRef<CodInput>({ ...EMPTY_COD_INPUT });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const arenaRef = useRef<HTMLDivElement>(null);
  const muzzleRef = useRef(0);
  const isLoginModalOpenRef = useRef(isLoginModalOpen);
  isLoginModalOpenRef.current = isLoginModalOpen;

  const [hud, setHud] = useState<{
    phase: CodMatchState['phase'];
    hp: number;
    maxHp: number;
    armor: number;
    maxArmor: number;
    isRegenerating: boolean;
    reviveCharges: number;
    revivingTimer: number;
    magAmmo: number;
    reserveAmmo: number;
    reloading: boolean;
    kills: number;
    totalBots: number;
    score: number;
    killFeed: string[];
    operatorId?: string;
    operatorCallsign: string;
    specialtyTitle: string;
    weaponName: string;
  }>(() => ({
    phase: 'playing',
    hp: 100,
    maxHp: 100,
    armor: 100,
    maxArmor: 100,
    isRegenerating: false,
    reviveCharges: 1,
    revivingTimer: 0,
    magAmmo: 30,
    reserveAmmo: 120,
    reloading: false,
    kills: 0,
    totalBots: 6,
    score: 0,
    killFeed: [],
    operatorId: initialTitleId === 'bo2' ? DEFAULT_BO2_OPERATOR_ID : undefined,
    operatorCallsign: initialTitleId === 'bo2' ? 'Section' : 'ARCH-64',
    specialtyTitle: initialTitleId === 'bo2' ? 'Deadeye Command' : 'Standard Issue',
    weaponName: initialTitleId ? getBlackOpsEntry(initialTitleId).weaponName : 'AN-94 Custom',
  }));

  const refreshAuthState = () => {
    setActiveSession(gamePlatformAuth.getActiveSession());
    setLinkedAccounts(gamePlatformAuth.getLinkedAccounts());
  };

  const syncMatchHud = useCallback(() => {
    const m = matchRef.current;
    if (!m) return;
    setHud(prev => {
      const reloading = m.reloadingTimer > 0;
      const hpRounded = Math.round(m.hp);
      const armorRounded = Math.round(m.armor);
      const revTimer = Number(m.revivingTimer.toFixed(1));
      if (
        prev.phase === m.phase &&
        prev.hp === hpRounded &&
        prev.maxHp === m.maxHp &&
        prev.armor === armorRounded &&
        prev.maxArmor === m.maxArmor &&
        prev.isRegenerating === m.isRegenerating &&
        prev.reviveCharges === m.reviveCharges &&
        prev.revivingTimer === revTimer &&
        prev.magAmmo === m.magAmmo &&
        prev.reserveAmmo === m.reserveAmmo &&
        prev.reloading === reloading &&
        prev.kills === m.kills &&
        prev.score === m.score &&
        prev.operatorId === m.operatorId &&
        prev.killFeed[0] === m.killFeed[0]
      ) {
        return prev;
      }
      return {
        phase: m.phase,
        hp: hpRounded,
        maxHp: m.maxHp,
        armor: armorRounded,
        maxArmor: m.maxArmor,
        isRegenerating: m.isRegenerating,
        reviveCharges: m.reviveCharges,
        revivingTimer: revTimer,
        magAmmo: m.magAmmo,
        reserveAmmo: m.reserveAmmo,
        reloading,
        kills: m.kills,
        totalBots: m.bots.length,
        score: m.score,
        killFeed: [...m.killFeed],
        operatorId: m.operatorId,
        operatorCallsign: m.operatorCallsign,
        specialtyTitle: m.specialtyTitle,
        weaponName: m.weaponName,
      };
    });
  }, []);

  const launchTitle = useCallback(
    (
      titleId: BlackOpsId,
      mode: CodPlayMode,
      overrideSession?: PlatformAccountSession | null,
      operatorIdOverride?: string
    ) => {
      const entry = getBlackOpsEntry(titleId);
      const session = overrideSession ?? gamePlatformAuth.getActiveSession();

      if (mode === 'online' && !session) {
        setPendingOnlineTitle(titleId);
        setSelectedPlatform(entry.supportedPlatforms[0]);
        setGamertagInput(gamePlatformAuth.getPlatformMeta(entry.supportedPlatforms[0]).placeholderHandle);
        setLoginError(null);
        setIsLoginModalOpen(true);
        return;
      }

      // Black Ops 2 routes through the 12-Operator Roster selection stage first
      if (titleId === 'bo2' && !operatorIdOverride) {
        sound.playClick();
        setPendingBo2Mode(mode);
        setActiveTitle(null);
        return;
      }

      sound.playWindowAction();
      const platformLabel =
        mode === 'online' && session
          ? `${gamePlatformAuth.getPlatformMeta(session.platform).shortLabel} · ${session.gamertag}`
          : 'LOCAL OFFLINE / LAN';

      const chosenOperatorId = titleId === 'bo2' ? operatorIdOverride || selectedBo2OperatorId : undefined;
      if (chosenOperatorId) {
        setSelectedBo2OperatorId(chosenOperatorId);
      }

      matchRef.current = createInitialCodMatch({
        titleId,
        mode,
        platformLabel,
        operatorId: chosenOperatorId,
      });
      inputRef.current = { ...EMPTY_COD_INPUT };
      muzzleRef.current = 0;
      setPendingBo2Mode(null);
      setActiveTitle(entry);
      setActivePlayMode(mode);
      syncMatchHud();
      setTimeout(() => arenaRef.current?.focus(), 40);
    },
    [selectedBo2OperatorId, syncMatchHud]
  );

  const exitToGamesFolder = useCallback(() => {
    sound.playClick();
    matchRef.current = null;
    inputRef.current = { ...EMPTY_COD_INPUT };
    setPendingBo2Mode(null);
    setActiveTitle(null);
    processManager.setActiveGpuWorkload('games-folder', 0, 0);
  }, []);

  // Drive RX 7800 XT GPU telemetry while playing a Black Ops title
  useEffect(() => {
    if (!activeTitle) {
      processManager.setActiveGpuWorkload('games-folder', 0, 0);
      setGpuStats(processManager.getGpuStats());
      return;
    }

    processManager.setActiveGpuWorkload('games-folder', activeTitle.gpuLoadPct, activeTitle.vramMB);
    setGpuStats(processManager.getGpuStats());

    const timer = setInterval(() => {
      setGpuStats(processManager.getGpuStats());
    }, 900);

    return () => clearInterval(timer);
  }, [activeTitle]);

  useEffect(() => {
    return () => {
      processManager.setActiveGpuWorkload('games-folder', 0, 0);
    };
  }, []);

  // Keyboard bindings when inside active Black Ops match
  useEffect(() => {
    if (!activeTitle) return;

    const clearHeld = () => {
      inputRef.current = { ...EMPTY_COD_INPUT };
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const m = matchRef.current;
      if (!m) return;
      const code = e.code;

      if (code === 'Escape' || code === 'KeyP') {
        e.preventDefault();
        if (m.phase === 'playing') {
          m.phase = 'paused';
          clearHeld();
        } else if (m.phase === 'paused') {
          m.phase = 'playing';
        }
        syncMatchHud();
        return;
      }

      if (code === 'F3') {
        e.preventDefault();
        setShowMangoHud(v => !v);
        return;
      }

      if (code === 'KeyF' && m.phase === 'downed') {
        e.preventDefault();
        if (triggerSecondWindRevive(m)) {
          sound.playNotification();
          syncMatchHud();
        }
        return;
      }

      if (m.phase !== 'playing') return;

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
      } else if (code === 'KeyR') {
        if (reloadCodWeapon(m)) {
          sound.playClick();
          syncMatchHud();
        }
      } else if (code === 'Space') {
        e.preventDefault();
        inputRef.current.fire = true;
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

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearHeld);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', clearHeld);
    };
  }, [activeTitle, syncMatchHud]);

  // 3D Tactical Arena Render Loop (30fps capped for crispness)
  useEffect(() => {
    if (!activeTitle) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTime = 0;

    const loop = (now: number) => {
      animId = requestAnimationFrame(loop);
      if (lastTime === 0) lastTime = now;
      const elapsed = (now - lastTime) / 1000;
      if (elapsed < 0.032) return;
      lastTime = now;

      const m = matchRef.current;
      if (!m) return;

      if ((m.phase === 'playing' || m.phase === 'downed') && !isLoginModalOpenRef.current) {
        const beforeMag = m.magAmmo;
        stepCodMatch(m, inputRef.current, elapsed);
        if (m.magAmmo < beforeMag) {
          muzzleRef.current = 0.08;
          sound.playBell();
        }
        muzzleRef.current = Math.max(0, muzzleRef.current - elapsed);
        syncMatchHud();
      }

      const w = canvas.width;
      const h = canvas.height;
      const halfH = h / 2;

      // Sky / Ceiling
      const ceil = ctx.createLinearGradient(0, 0, 0, halfH);
      ceil.addColorStop(0, '#0e1015');
      ceil.addColorStop(1, '#1b1d24');
      ctx.fillStyle = ceil;
      ctx.fillRect(0, 0, w, halfH);

      // Floor
      const floor = ctx.createLinearGradient(0, halfH, 0, h);
      floor.addColorStop(0, '#16171b');
      floor.addColorStop(1, '#26272e');
      ctx.fillStyle = floor;
      ctx.fillRect(0, halfH, w, halfH);

      const rays = 140;
      const colW = w / rays;
      const fov = Math.PI / 2.75;
      const zBuf = new Array<number>(rays);
      const [wr, wg, wb] = activeTitle.wallTint;

      for (let i = 0; i < rays; i++) {
        const camOff = (i / rays - 0.5) * fov;
        const hit = castRay(m.playerX, m.playerY, m.playerAngle + camOff, 22);
        const dist = Math.max(0.15, hit.distance * Math.cos(camOff));
        zBuf[i] = dist;

        const wallH = Math.min(h * 1.4, (h / dist) * 0.9);
        const top = halfH - wallH / 2;
        const shade = Math.max(0.18, Math.min(1, 1.3 - dist / 13)) * (hit.side === 'ns' ? 0.78 : 1);

        if (hit.wallType === 2) {
          ctx.fillStyle = `rgb(${Math.round(wr * 0.75 * shade)}, ${Math.round(wg * 1.05 * shade)}, ${Math.round(wb * 1.25 * shade)})`;
        } else if (hit.wallType === 3) {
          ctx.fillStyle = `rgb(${Math.round(wr * 1.15 * shade)}, ${Math.round(wg * 0.88 * shade)}, ${Math.round(wb * 0.78 * shade)})`;
        } else {
          ctx.fillStyle = `rgb(${Math.round(wr * shade)}, ${Math.round(wg * shade)}, ${Math.round(wb * shade)})`;
        }
        ctx.fillRect(i * colW, top, colW + 1, wallH);
      }

      // Draw Articulated Tactical People sorted back to front (including KO collapse)
      const visibleBots = m.bots
        .filter(b => b.alive || b.koTimer > 0)
        .map(b => {
          const dx = b.x - m.playerX;
          const dy = b.y - m.playerY;
          const dist = Math.hypot(dx, dy);
          const rel = normalizeAngleDiff(Math.atan2(dy, dx), m.playerAngle);
          return { bot: b, dist, rel };
        })
        .filter(v => v.dist > 0.25 && Math.abs(v.rel) < fov * 0.7)
        .sort((a, b) => b.dist - a.dist);

      for (const item of visibleBots) {
        const sx = (0.5 + item.rel / fov) * w;
        const rayIdx = Math.floor((sx / w) * rays);
        if (rayIdx >= 0 && rayIdx < rays && zBuf[rayIdx] < item.dist - 0.15) continue;

        const sz = (h / item.dist) * (item.bot.role === 'heavy' ? 0.78 : 0.65);
        drawTacticalPerson3D(ctx, item.bot, sx, halfH, item.dist, sz, item.bot.alive);
      }

      // Tactical Corner Minimap (compact 64x64px)
      const cell = 4.0;
      const mx0 = w - DOOM_MAP[0].length * cell - 12;
      const my0 = 12;
      ctx.fillStyle = 'rgba(18, 18, 22, 0.88)';
      ctx.fillRect(mx0 - 4, my0 - 4, DOOM_MAP[0].length * cell + 8, DOOM_MAP.length * cell + 8);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      ctx.strokeRect(mx0 - 4, my0 - 4, DOOM_MAP[0].length * cell + 8, DOOM_MAP.length * cell + 8);
      for (let my = 0; my < DOOM_MAP.length; my++) {
        for (let mx = 0; mx < DOOM_MAP[my].length; mx++) {
          if (DOOM_MAP[my][mx] > 0) {
            ctx.fillStyle = '#52525b';
            ctx.fillRect(mx0 + mx * cell, my0 + my * cell, cell - 0.5, cell - 0.5);
          }
        }
      }
      for (const b of m.bots) {
        if (!b.alive) continue;
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(mx0 + b.x * cell - 1.5, my0 + b.y * cell - 1.5, 3, 3);
      }
      ctx.fillStyle = '#7eb3ed';
      ctx.beginPath();
      ctx.arc(mx0 + m.playerX * cell, my0 + m.playerY * cell, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // First-person gloved operator weapon viewmodel
      if (m.phase === 'playing' || m.phase === 'paused' || m.phase === 'downed') {
        drawFirstPersonOperatorWeapon(
          ctx,
          w,
          h,
          m.operatorAppearance,
          m.walkPhase,
          muzzleRef.current,
          m.reloadingTimer > 0
        );
      }

      // Damage Vignette
      if (m.damageFlash > 0) {
        ctx.fillStyle = `rgba(220, 38, 38, ${Math.min(0.35, m.damageFlash * 1.4)})`;
        ctx.fillRect(0, 0, w, h);
      }

      // Tactical Crosshair
      if (m.phase === 'playing') {
        ctx.strokeStyle = muzzleRef.current > 0 ? '#fbbf24' : '#e4e4e7';
        ctx.lineWidth = 1.5;
        const cx = w / 2;
        const cy = h / 2;
        ctx.beginPath();
        ctx.moveTo(cx - 9, cy);
        ctx.lineTo(cx - 3, cy);
        ctx.moveTo(cx + 3, cy);
        ctx.lineTo(cx + 9, cy);
        ctx.moveTo(cx, cy - 9);
        ctx.lineTo(cx, cy - 3);
        ctx.moveTo(cx, cy + 3);
        ctx.lineTo(cx, cy + 9);
        ctx.stroke();
      }
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [activeTitle, syncMatchHud]);

  const handlePlatformSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = gamePlatformAuth.loginPlatform({
      platform: selectedPlatform,
      gamertag: gamertagInput,
      password: passwordInput,
      region: regionInput,
    });
    if (!res.success) {
      setLoginError(res.error || 'Authentication failed.');
      return;
    }
    sound.playNotification();
    refreshAuthState();
    setLoginError(null);
    setPasswordInput('');
    setIsLoginModalOpen(false);

    if (pendingOnlineTitle && res.session) {
      const target = pendingOnlineTitle;
      setPendingOnlineTitle(null);
      launchTitle(target, 'online', res.session);
    }
  };

  const handleArenaClickFire = () => {
    arenaRef.current?.focus();
    const m = matchRef.current;
    if (!m || m.phase !== 'playing') return;
    const res = fireCodWeapon(m);
    if (res.fired) {
      muzzleRef.current = 0.08;
      sound.playBell();
    }
    syncMatchHud();
  };

  const activePlatformMeta = activeSession ? gamePlatformAuth.getPlatformMeta(activeSession.platform) : null;

  return (
    <div className="flex-1 flex flex-col bg-[#141416] text-zinc-100 select-none overflow-hidden font-sans text-xs relative">
      {/* Top Bar */}
      <div className="h-11 bg-[#1b1b1f] border-b border-white/[0.07] px-3.5 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <Gamepad2 size={16} className="text-[#7eb3ed] shrink-0" />
          <span className="font-semibold text-zinc-100 whitespace-nowrap">
            {activeTitle
              ? activeTitle.fullTitle
              : pendingBo2Mode
              ? 'Call of Duty: Black Ops II'
              : 'Games Folder'}
          </span>
          <span className="text-[11px] font-mono text-zinc-400 hidden sm:inline truncate">
            ·{' '}
            {activeTitle
              ? activeTitle.installDir
              : pendingBo2Mode
              ? '/home/alarm/Games/Black_Ops_2'
              : '/home/alarm/Games'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!activeTitle && !pendingBo2Mode && onOpenFolder && (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onOpenFolder('/home/alarm/Games');
              }}
              className="px-2.5 py-1 rounded-lg bg-[#27272c] hover:bg-[#323238] border border-white/[0.08] text-zinc-200 text-[11px] flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <FolderOpen size={13} className="text-[#7eb3ed]" />
              <span>Browse Folder</span>
            </button>
          )}

          {activeSession && activePlatformMeta ? (
            <div className="flex items-center gap-1.5 bg-[#222226] border border-emerald-500/30 rounded-lg px-2.5 py-1">
              <UserCheck size={13} className="text-emerald-400 shrink-0" />
              <span className="text-[11px] font-mono text-zinc-200 whitespace-nowrap">
                {activePlatformMeta.shortLabel} · {activeSession.gamertag}
              </span>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSelectedPlatform(activeSession.platform);
                  setGamertagInput(activeSession.gamertag);
                  setLoginError(null);
                  setPendingOnlineTitle(null);
                  setIsLoginModalOpen(true);
                }}
                className="text-[10px] text-[#7eb3ed] hover:underline ml-1 cursor-pointer"
              >
                Switch
              </button>
              <button
                type="button"
                title="Sign Out"
                onClick={() => {
                  sound.playClick();
                  gamePlatformAuth.logoutPlatform(activeSession.platform);
                  refreshAuthState();
                }}
                className="text-zinc-400 hover:text-rose-300 ml-0.5 cursor-pointer"
              >
                <LogOut size={12} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setLoginError(null);
                setPendingOnlineTitle(null);
                setIsLoginModalOpen(true);
              }}
              className="px-2.5 py-1 rounded-lg bg-[#649bd4] hover:bg-[#77ace2] text-zinc-950 font-semibold text-[11px] flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <LogIn size={13} />
              <span>Platform Login</span>
            </button>
          )}

          {activeTitle && (
            <button
              type="button"
              onClick={exitToGamesFolder}
              className="px-2.5 py-1 rounded-lg bg-[#27272c] hover:bg-[#323238] border border-white/[0.08] text-zinc-200 text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors"
            >
              Exit to Games
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      {!activeTitle && pendingBo2Mode ? (
        <OperatorSelectView
          selectedOperatorId={selectedBo2OperatorId}
          onSelectOperator={id => {
            sound.playClick();
            setSelectedBo2OperatorId(id);
          }}
          mode={pendingBo2Mode}
          platformBadgeLabel={
            activeSession && activePlatformMeta
              ? `${activePlatformMeta.shortLabel} · ${activeSession.gamertag}`
              : undefined
          }
          onDeploy={opId => launchTitle('bo2', pendingBo2Mode, undefined, opId)}
          onBack={() => {
            sound.playClick();
            setPendingBo2Mode(null);
          }}
        />
      ) : !activeTitle ? (
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
          {/* Library Summary Banner */}
          <div className="p-3 rounded-2xl bg-[#1b1b1f] border border-white/[0.07] flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <div className="flex items-center gap-2">
                <HardDrive size={15} className="text-[#7eb3ed]" />
                <span className="font-semibold text-sm text-zinc-100">
                  Installed Base Games · /home/alarm/Games
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                6 Call of Duty Black Ops base installations ready for Local LAN/Offline play or Platform Online play via RX 7800 XT Vulkan RADV.
              </p>
            </div>

            <div className="flex items-center gap-1 bg-[#141416] border border-white/[0.07] rounded-xl p-1">
              {(
                [
                  { id: 'all', label: 'All Games (7)' },
                  { id: 'cod', label: 'Black Ops (6)' },
                  { id: 'classic', label: 'Native ARM64' },
                ] as const
              ).map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setFilterMode(tab.id);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                    filterMode === tab.id
                      ? 'bg-[#27272c] text-[#7eb3ed] font-semibold'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Black Ops 1, 2, 3, 4, 6, 7 Cards */}
          {filterMode !== 'classic' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {BLACK_OPS_CATALOG.map(game => (
                <div
                  key={game.id}
                  className="p-3 rounded-2xl bg-[#1b1b1f] border border-white/[0.07] hover:border-white/[0.14] transition-colors flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-sm text-zinc-100">{game.fullTitle}</h3>
                        <p className="text-[11px] font-mono text-zinc-400 mt-0.5">
                          Base Install · {game.year} · {game.installSizeGiB} GiB
                        </p>
                      </div>
                      <span
                        className="w-2.5 h-2.5 rounded-full mt-1 shrink-0"
                        style={{ backgroundColor: game.accentHex }}
                        title="Base Game Installed"
                      />
                    </div>

                    <div className="mt-2 p-2 rounded-xl bg-[#141416] border border-white/[0.06] space-y-0.5 text-[10px] font-mono text-zinc-400">
                      <div className="text-zinc-300 truncate">{game.installDir}</div>
                      <div className="truncate">Map: {game.signatureMap}</div>
                      <div className="text-zinc-500 leading-snug">
                        {game.supportedPlatforms.map(p => gamePlatformAuth.getPlatformMeta(p).shortLabel).join(' · ')}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => launchTitle(game.id, 'local')}
                      className="flex-1 py-1.5 px-2 rounded-xl bg-[#27272c] hover:bg-[#323238] border border-white/[0.08] text-zinc-100 font-semibold text-[11px] flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      <Laptop size={12} className="text-[#7eb3ed] shrink-0" />
                      <span>Play Local</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => launchTitle(game.id, 'online')}
                      className="flex-1 py-1.5 px-2 rounded-xl bg-[#649bd4] hover:bg-[#77ace2] text-zinc-950 font-semibold text-[11px] flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      <Globe size={12} className="shrink-0" />
                      <span>Play Online</span>
                    </button>

                    {onOpenFolder && (
                      <button
                        type="button"
                        title={`Open ${game.installDir} in Dolphin`}
                        onClick={() => {
                          sound.playClick();
                          onOpenFolder(game.installDir);
                        }}
                        className="p-1.5 rounded-xl bg-[#222226] hover:bg-[#2d2d33] border border-white/[0.07] text-zinc-400 hover:text-zinc-100 cursor-pointer transition-colors"
                      >
                        <FolderOpen size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Classic Native ARM64 Game Entry */}
          {filterMode !== 'cod' && (
            <div className="p-3.5 rounded-2xl bg-[#1b1b1f] border border-white/[0.07] flex items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-sm text-zinc-100">DOOM (ARM64 Native · E1M1 Hangar)</h3>
                <p className="text-[11px] font-mono text-zinc-400 mt-0.5">
                  /usr/bin/doom · Vulkan RADV 144Hz · 28.5 MiB
                </p>
              </div>
              {onOpenDoom && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playWindowAction();
                    onOpenDoom();
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-[#27272c] hover:bg-[#323238] border border-white/[0.08] text-zinc-100 font-semibold text-[11px] flex items-center gap-1.5 cursor-pointer"
                >
                  <Play size={12} className="text-rose-400" />
                  <span>Launch Doom</span>
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Active Black Ops Tactical Arena View */
        <div
          ref={arenaRef}
          tabIndex={0}
          className="flex-1 flex flex-col bg-[#121214] overflow-hidden focus:outline-none"
        >
          {/* Mode & Weapon Sub-bar */}
          <div className="h-8 bg-[#18181b] border-b border-white/[0.06] px-3 flex items-center justify-between text-[11px] font-mono shrink-0">
            <div className="flex items-center gap-2 truncate">
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                  activePlayMode === 'online'
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-[#27272c] text-[#7eb3ed] border border-white/[0.08]'
                }`}
              >
                {activePlayMode === 'online'
                  ? `ONLINE · ${activeSession ? `${gamePlatformAuth.getPlatformMeta(activeSession.platform).shortLabel}: ${activeSession.gamertag}` : 'CONNECTED'}`
                  : 'LOCAL PLAY · OFFLINE / LAN'}
              </span>
              <span className="text-zinc-400 truncate hidden sm:inline">
                {activeTitle.signatureMap} · {hud.weaponName}
                {hud.operatorId ? ` · ${hud.operatorCallsign} (${hud.specialtyTitle})` : ''}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {activePlayMode === 'online' && activeSession && (
                <span className="text-[10px] text-emerald-400 hidden md:inline">
                  {activeSession.pingMs} ms · NAT {activeSession.natType}
                </span>
              )}
              <button
                type="button"
                onClick={() => setShowMangoHud(v => !v)}
                className={`px-2 py-0.5 rounded border text-[10px] flex items-center gap-1 cursor-pointer ${
                  showMangoHud
                    ? 'bg-[#27272c] border-[#649bd4]/40 text-[#7eb3ed]'
                    : 'bg-[#141416] border-white/[0.07] text-zinc-400'
                }`}
              >
                <Activity size={10} />
                <span>MangoHud</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const m = matchRef.current;
                  if (!m) return;
                  m.phase = m.phase === 'playing' ? 'paused' : 'playing';
                  syncMatchHud();
                }}
                className="px-2 py-0.5 rounded bg-[#27272c] border border-white/[0.08] text-zinc-200 text-[10px] flex items-center gap-1 cursor-pointer"
              >
                <Pause size={10} />
                <span>{hud.phase === 'paused' ? 'Resume' : 'Pause'}</span>
              </button>
            </div>
          </div>

          {/* 3D Tactical Viewport */}
          <div
            onClick={handleArenaClickFire}
            className="relative flex-1 bg-black flex items-center justify-center overflow-hidden cursor-crosshair"
          >
            <canvas ref={canvasRef} width={640} height={360} className="w-full h-full object-cover" />

            {showMangoHud && (
              <div className="absolute top-2.5 left-2.5 bg-[#141416]/85 border border-white/[0.08] rounded-lg px-2.5 py-1.5 font-mono text-[10px] text-zinc-200 pointer-events-none tabular-nums">
                <div className="text-[#7eb3ed] font-semibold">
                  RX 7800 XT · Proton 9.0 + RADV
                </div>
                <div>
                  GPU {gpuStats.usage}% · {gpuStats.coreClockMHz} MHz · {gpuStats.tempC}°C
                </div>
                <div>
                  VRAM {gpuStats.vramUsedMB} MiB · {gpuStats.powerWatts}W · {activeTitle.targetFps} FPS
                </div>
              </div>
            )}

            {/* Killfeed */}
            <div className="absolute bottom-2 left-2.5 space-y-1 pointer-events-none">
              {hud.killFeed.map((line, i) => (
                <div
                  key={`${i}-${line}`}
                  className="bg-[#141416]/85 border border-white/[0.07] px-2.5 py-0.5 rounded text-[10px] font-mono text-zinc-200"
                >
                  {line}
                </div>
              ))}
            </div>

            {/* Bottom Controls Hint */}
            <div className="absolute bottom-2 right-2.5 bg-[#141416]/85 border border-white/[0.07] px-2.5 py-0.5 rounded text-[10px] font-mono text-zinc-400 pointer-events-none hidden sm:block">
              WASD Move · Q/E Turn · Space/Click Fire · R Reload
            </div>

            {/* Second Wind Field Revive Overlay (when downed with revive charge) */}
            {hud.phase === 'downed' && (
              <div className="absolute inset-0 bg-[#121214]/88 flex flex-col items-center justify-center p-6 text-center">
                <HeartPulse size={32} className="text-emerald-400 mb-2" />
                <h2 className="text-2xl font-extrabold text-zinc-100">
                  SECOND WIND · STABILIZING
                </h2>
                <p className="text-xs text-zinc-300 font-mono mt-1 tabular-nums">
                  {hud.operatorCallsign} ({hud.specialtyTitle}) · Auto-revive in {hud.revivingTimer.toFixed(1)}s
                </p>
                <div className="flex items-center gap-2.5 mt-4">
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      const m = matchRef.current;
                      if (m && triggerSecondWindRevive(m)) {
                        sound.playNotification();
                        syncMatchHud();
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <HeartPulse size={14} />
                    <span>Stabilize Now [F]</span>
                  </button>
                </div>
              </div>
            )}

            {/* Pause / Victory / GameOver Overlay */}
            {(hud.phase === 'paused' || hud.phase === 'victory' || hud.phase === 'gameover') && (
              <div className="absolute inset-0 bg-[#121214]/90 flex flex-col items-center justify-center p-6 text-center">
                <Shield
                  size={30}
                  className={hud.phase === 'victory' ? 'text-emerald-400 mb-2' : 'text-[#7eb3ed] mb-2'}
                />
                <h2 className="text-2xl font-extrabold text-zinc-100">
                  {hud.phase === 'paused'
                    ? 'MATCH PAUSED'
                    : hud.phase === 'victory'
                    ? 'VICTORY · SECTOR SECURED'
                    : 'ELIMINATED'}
                </h2>
                <p className="text-xs text-zinc-400 font-mono mt-1">
                  Eliminations: {hud.kills}/{hud.totalBots} · Score: {hud.score}
                </p>
                <div className="flex items-center gap-2.5 mt-4">
                  {hud.phase === 'paused' && (
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        if (matchRef.current) matchRef.current.phase = 'playing';
                        syncMatchHud();
                      }}
                      className="px-4 py-2 rounded-xl bg-[#649bd4] hover:bg-[#77ace2] text-zinc-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play size={13} />
                      <span>Resume</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      launchTitle(
                        activeTitle.id,
                        activePlayMode,
                        undefined,
                        activeTitle.id === 'bo2' ? selectedBo2OperatorId : undefined
                      );
                    }}
                    className="px-4 py-2 rounded-xl bg-[#27272c] hover:bg-[#323238] border border-white/[0.08] text-zinc-200 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw size={13} />
                    <span>Play Again</span>
                  </button>
                  {activeTitle.id === 'bo2' && (
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        launchTitle('bo2', activePlayMode);
                      }}
                      className="px-4 py-2 rounded-xl bg-[#222226] hover:bg-[#2d2d33] border border-white/[0.08] text-zinc-200 font-semibold text-xs cursor-pointer"
                    >
                      Change Operator
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      exitToGamesFolder();
                    }}
                    className="px-4 py-2 rounded-xl bg-[#1b1b1f] hover:bg-[#27272c] border border-white/[0.07] text-zinc-300 font-semibold text-xs cursor-pointer"
                  >
                    Games Folder
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Tactical Bottom HUD */}
          <div className="h-12 bg-[#18181b] border-t border-white/[0.08] px-4 flex items-center justify-between gap-3 font-mono tabular-nums shrink-0">
            {hud.operatorId && (
              <div className="flex items-center gap-2 min-w-0">
                <OperatorPortraitSvg
                  appearance={getBo2Operator(hud.operatorId).appearance}
                  className="w-8 h-8 rounded-md shrink-0"
                />
                <div className="min-w-0 leading-tight hidden sm:block">
                  <div className="text-[11px] font-bold text-zinc-100 truncate">
                    {hud.operatorCallsign}
                  </div>
                  <div className="text-[10px] text-zinc-400 truncate">
                    {hud.specialtyTitle}
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              <Crosshair size={14} className="text-amber-400" />
              <span className="text-zinc-400 text-[10px] uppercase">Ammo</span>
              <span className="text-sm font-bold text-zinc-100">
                {hud.reloading ? 'RELOADING' : `${hud.magAmmo} / ${hud.reserveAmmo}`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-zinc-400 text-[10px] uppercase">Health</span>
              <span className="text-sm font-bold text-rose-300">
                {hud.hp}/{hud.maxHp}
              </span>
              {hud.isRegenerating && (
                <span className="text-[10px] font-bold text-emerald-400">REGEN</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-zinc-400 text-[10px] uppercase">Armor</span>
              <span className="text-sm font-bold text-[#7eb3ed]">
                {hud.armor}/{hud.maxArmor}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-zinc-400 text-[10px] uppercase">Kills</span>
              <span className="text-sm font-bold text-emerald-300">
                {hud.kills}/{hud.totalBots}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Platform Login Modal */}
      {isLoginModalOpen && (
        <div
          onClick={() => setIsLoginModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-md bg-[#1e1e22] border border-white/[0.1] rounded-2xl p-5 shadow-[0_24px_60px_rgba(0,0,0,0.75)] space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                  <Wifi size={16} className="text-[#7eb3ed]" />
                  <span>Online Platform Login</span>
                </h2>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  {pendingOnlineTitle
                    ? `Sign in to launch ${getBlackOpsEntry(pendingOnlineTitle).shortTitle} online multiplayer.`
                    : 'Choose your preferred gaming network for online Black Ops play.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsLoginModalOpen(false)}
                className="text-xs text-zinc-400 hover:text-zinc-100 cursor-pointer"
              >
                Close
              </button>
            </div>

            {linkedAccounts.length > 0 && (
              <div className="p-2.5 rounded-xl bg-[#141416] border border-white/[0.06] space-y-1.5">
                <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider">
                  Linked Accounts (Click to Use)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {linkedAccounts.map(acc => {
                    const meta = gamePlatformAuth.getPlatformMeta(acc.platform);
                    const isCurr = activeSession?.platform === acc.platform;
                    return (
                      <button
                        key={acc.platform}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          gamePlatformAuth.switchActivePlatform(acc.platform);
                          refreshAuthState();
                          setIsLoginModalOpen(false);
                          if (pendingOnlineTitle) {
                            const t = pendingOnlineTitle;
                            setPendingOnlineTitle(null);
                            launchTitle(t, 'online', acc);
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono flex items-center gap-1.5 cursor-pointer ${
                          isCurr
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : 'bg-[#222226] border-white/[0.08] text-zinc-200 hover:border-white/20'
                        }`}
                      >
                        <Check size={11} />
                        <span>
                          {meta.shortLabel}: {acc.gamertag}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <form onSubmit={handlePlatformSubmit} className="space-y-3">
              <div>
                <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                  Select Platform
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {GAMING_PLATFORMS.map(plat => (
                    <button
                      key={plat.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setSelectedPlatform(plat.id);
                        setGamertagInput(plat.placeholderHandle);
                        setLoginError(null);
                      }}
                      className={`py-1.5 px-2 rounded-xl border text-[11px] font-medium cursor-pointer transition-colors ${
                        selectedPlatform === plat.id
                          ? 'bg-[#649bd4]/20 border-[#649bd4]/70 text-[#7eb3ed] font-semibold'
                          : 'bg-[#141416] border-white/[0.07] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {plat.shortLabel}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block mb-1">
                  {gamePlatformAuth.getPlatformMeta(selectedPlatform).authLabel}
                </label>
                <input
                  type="text"
                  value={gamertagInput}
                  onChange={e => setGamertagInput(e.target.value)}
                  placeholder={gamePlatformAuth.getPlatformMeta(selectedPlatform).placeholderHandle}
                  className="w-full bg-[#141416] border border-white/[0.1] focus:border-[#7eb3ed]/60 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block mb-1">
                    Passkey (Optional)
                  </label>
                  <input
                    type="password"
                    value={passwordInput}
                    onChange={e => setPasswordInput(e.target.value)}
                    placeholder="••••••"
                    className="w-full bg-[#141416] border border-white/[0.1] focus:border-[#7eb3ed]/60 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block mb-1">
                    Server Region
                  </label>
                  <select
                    aria-label="Server Region"
                    value={regionInput}
                    onChange={e => setRegionInput(e.target.value)}
                    className="w-full bg-[#141416] border border-white/[0.1] rounded-xl px-2.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-[#7eb3ed]/60"
                  >
                    <option value="NA-West">NA-West (18 ms)</option>
                    <option value="NA-East">NA-East (34 ms)</option>
                    <option value="EU-Central">EU-Central (42 ms)</option>
                    <option value="APAC">APAC (56 ms)</option>
                  </select>
                </div>
              </div>

              {loginError && (
                <p className="text-[11px] text-rose-400 font-medium">{loginError}</p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsLoginModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl bg-[#27272c] hover:bg-[#323238] text-zinc-300 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#649bd4] hover:bg-[#77ace2] text-zinc-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <LogIn size={13} />
                  <span>{pendingOnlineTitle ? 'Sign In & Play Online' : 'Connect Platform'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
