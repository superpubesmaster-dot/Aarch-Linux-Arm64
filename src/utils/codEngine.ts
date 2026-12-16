import { GamingPlatformId } from '../system/gameAuth';
import { BO2_OPERATORS, getBo2Operator, OperatorAppearance } from './bo2Operators';
import { canMoveTo, castRay, hasLineOfSight, normalizeAngleDiff } from './doomEngine';

export type BlackOpsId = 'bo1' | 'bo2' | 'bo3' | 'bo4' | 'bo6' | 'bo7';
export type CodPlayMode = 'local' | 'online';

export interface BlackOpsEntry {
  id: BlackOpsId;
  shortTitle: string;
  fullTitle: string;
  year: number;
  installDir: string;
  installSizeGiB: number;
  signatureMap: string;
  localModeLabel: string;
  onlineModeLabel: string;
  weaponName: string;
  magazineSize: number;
  fireInterval: number;
  damage: number;
  supportedPlatforms: GamingPlatformId[];
  accentHex: string;
  wallTint: [number, number, number];
  gpuLoadPct: number;
  vramMB: number;
  targetFps: number;
}

export const BLACK_OPS_CATALOG: BlackOpsEntry[] = [
  {
    id: 'bo1',
    shortTitle: 'Black Ops 1',
    fullTitle: 'Call of Duty: Black Ops',
    year: 2010,
    installDir: '/home/alarm/Games/Black_Ops_1',
    installSizeGiB: 11.8,
    signatureMap: 'Nuketown · Cold War (1968)',
    localModeLabel: 'Local Combat Training / Kino Solo',
    onlineModeLabel: 'Online TDM & Wager Matches',
    weaponName: 'Commando 5.56',
    magazineSize: 30,
    fireInterval: 0.14,
    damage: 34,
    supportedPlatforms: ['steam', 'xbox', 'psn', 'activision'],
    accentHex: '#d97706',
    wallTint: [96, 86, 74],
    gpuLoadPct: 38,
    vramMB: 1940,
    targetFps: 144,
  },
  {
    id: 'bo2',
    shortTitle: 'Black Ops 2',
    fullTitle: 'Call of Duty: Black Ops II',
    year: 2012,
    installDir: '/home/alarm/Games/Black_Ops_2',
    installSizeGiB: 16.4,
    signatureMap: 'Standoff · Cordis Die (2025)',
    localModeLabel: 'Local Bot Skirmish / 12 Operators',
    onlineModeLabel: 'Online League Play & 12 Operators',
    weaponName: 'AN-94 Custom',
    magazineSize: 30,
    fireInterval: 0.13,
    damage: 36,
    supportedPlatforms: ['steam', 'xbox', 'psn', 'activision'],
    accentHex: '#ea580c',
    wallTint: [88, 92, 102],
    gpuLoadPct: 44,
    vramMB: 2420,
    targetFps: 144,
  },
  {
    id: 'bo3',
    shortTitle: 'Black Ops 3',
    fullTitle: 'Call of Duty: Black Ops III',
    year: 2015,
    installDir: '/home/alarm/Games/Black_Ops_3',
    installSizeGiB: 48.2,
    signatureMap: 'Combine · DNI Sector (2065)',
    localModeLabel: 'Local LAN Bots / Shadows Solo',
    onlineModeLabel: 'Online Specialist Arena & Modded',
    weaponName: 'KN-44 Assault',
    magazineSize: 32,
    fireInterval: 0.125,
    damage: 35,
    supportedPlatforms: ['steam', 'xbox', 'psn', 'activision'],
    accentHex: '#649bd4',
    wallTint: [74, 96, 122],
    gpuLoadPct: 58,
    vramMB: 4120,
    targetFps: 144,
  },
  {
    id: 'bo4',
    shortTitle: 'Black Ops 4',
    fullTitle: 'Call of Duty: Black Ops 4',
    year: 2018,
    installDir: '/home/alarm/Games/Black_Ops_4',
    installSizeGiB: 68.5,
    signatureMap: 'Firing Range · Specialist Ops',
    localModeLabel: 'Local Bot Ops / IX Arena',
    onlineModeLabel: 'Online Multiplayer & Blackout',
    weaponName: 'ICR-7 Tactical',
    magazineSize: 35,
    fireInterval: 0.12,
    damage: 33,
    supportedPlatforms: ['battlenet', 'xbox', 'psn', 'activision'],
    accentHex: '#f59e0b',
    wallTint: [104, 88, 72],
    gpuLoadPct: 64,
    vramMB: 5280,
    targetFps: 140,
  },
  {
    id: 'bo6',
    shortTitle: 'Black Ops 6',
    fullTitle: 'Call of Duty: Black Ops 6',
    year: 2024,
    installDir: '/home/alarm/Games/Black_Ops_6',
    installSizeGiB: 84.0,
    signatureMap: 'Protocol · Pantheon Facility (1991)',
    localModeLabel: 'Local Private Match / Terminus Solo',
    onlineModeLabel: 'Online Ranked & Crossplay Moshpit',
    weaponName: 'XM4 Spec-Ops',
    magazineSize: 30,
    fireInterval: 0.115,
    damage: 38,
    supportedPlatforms: ['steam', 'battlenet', 'xbox', 'psn', 'activision'],
    accentHex: '#ea580c',
    wallTint: [82, 86, 94],
    gpuLoadPct: 76,
    vramMB: 7640,
    targetFps: 132,
  },
  {
    id: 'bo7',
    shortTitle: 'Black Ops 7',
    fullTitle: 'Call of Duty: Black Ops 7',
    year: 2025,
    installDir: '/home/alarm/Games/Black_Ops_7',
    installSizeGiB: 96.4,
    signatureMap: 'Colossus · The Guild (2035)',
    localModeLabel: 'Local Endgame Co-Op / Bot Sim',
    onlineModeLabel: 'Online Guild Skirmish & Crossplay',
    weaponName: 'VX-35 Pulse Carbine',
    magazineSize: 36,
    fireInterval: 0.11,
    damage: 40,
    supportedPlatforms: ['steam', 'battlenet', 'xbox', 'psn', 'activision'],
    accentHex: '#7eb3ed',
    wallTint: [64, 88, 124],
    gpuLoadPct: 84,
    vramMB: 9120,
    targetFps: 124,
  },
];

export interface CodBot {
  id: number;
  callsign: string;
  role: 'rusher' | 'marksman' | 'heavy';
  appearance: OperatorAppearance;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  cooldown: number;
  hitFlash: number;
  fireFlash: number;
  walkPhase: number;
  koTimer: number;
  strafeDir: number;
  alive: boolean;
}

export interface CodMatchState {
  titleId: BlackOpsId;
  mode: CodPlayMode;
  phase: 'playing' | 'paused' | 'downed' | 'victory' | 'gameover';
  round: number;
  playerX: number;
  playerY: number;
  playerAngle: number;
  walkPhase: number;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  armorAbsorption: number;
  regenDelaySec: number;
  regenRatePerSec: number;
  timeSinceDamage: number;
  isRegenerating: boolean;
  reviveCharges: number;
  reviveTimeSec: number;
  revivingTimer: number;
  magAmmo: number;
  reserveAmmo: number;
  reloadingTimer: number;
  fireCooldown: number;
  damageFlash: number;
  hitstopTimer: number;
  kills: number;
  score: number;
  speedMult: number;
  turnMult: number;
  damageMult: number;
  reloadMult: number;
  fireIntervalMult: number;
  detectRangeMult: number;
  operatorId?: string;
  operatorName: string;
  operatorCallsign: string;
  specialtyTitle: string;
  weaponName: string;
  operatorAppearance: OperatorAppearance;
  bots: CodBot[];
  killFeed: string[];
  platformLabel: string;
}

export interface CodInput {
  forward: boolean;
  backward: boolean;
  strafeLeft: boolean;
  strafeRight: boolean;
  turnLeft: boolean;
  turnRight: boolean;
  sprint: boolean;
  fire: boolean;
}

const BOT_SPAWNS: {
  x: number;
  y: number;
  role: CodBot['role'];
  callsign: string;
  opIndex: number;
}[] = [
  { x: 5.5, y: 3.5, role: 'rusher', callsign: 'DeFalco', opIndex: 9 },
  { x: 11.5, y: 3.5, role: 'marksman', callsign: 'Menendez', opIndex: 5 },
  { x: 7.5, y: 7.2, role: 'rusher', callsign: 'Tian Zhao', opIndex: 8 },
  { x: 13.5, y: 9.5, role: 'marksman', callsign: 'Karma-AI', opIndex: 6 },
  { x: 12.5, y: 13.5, role: 'heavy', callsign: 'Harper-Tank', opIndex: 3 },
  { x: 3.5, y: 11.5, role: 'rusher', callsign: 'Farid-Spec', opIndex: 10 },
];

export function getBlackOpsEntry(id: BlackOpsId): BlackOpsEntry {
  return BLACK_OPS_CATALOG.find(item => item.id === id) || BLACK_OPS_CATALOG[0];
}

export function createInitialCodMatch(params: {
  titleId: BlackOpsId;
  mode: CodPlayMode;
  platformLabel?: string;
  operatorId?: string;
}): CodMatchState {
  const entry = getBlackOpsEntry(params.titleId);
  const selectedOp = getBo2Operator(params.operatorId);
  const useOperatorStats = params.titleId === 'bo2' || Boolean(params.operatorId);

  const stats = useOperatorStats
    ? selectedOp.stats
    : {
        speedMult: 1,
        turnMult: 1,
        maxHp: 100,
        maxArmor: 100,
        armorAbsorption: 0.5,
        regenDelaySec: 4.0,
        regenRatePerSec: 4.0,
        reviveTimeSec: 3.0,
        damageMult: 1,
        reloadMult: 1,
        fireIntervalMult: 1,
        reserveMult: 1,
        detectRangeMult: 1,
      };

  const bots: CodBot[] = BOT_SPAWNS.map((s, idx) => {
    const botOp = BO2_OPERATORS[s.opIndex % BO2_OPERATORS.length];
    return {
      id: idx + 1,
      callsign: params.mode === 'online' ? `[ONLINE] ${s.callsign}` : `[BOT] ${s.callsign}`,
      role: s.role,
      appearance: botOp.appearance,
      x: s.x,
      y: s.y,
      hp: s.role === 'heavy' ? 130 : s.role === 'marksman' ? 80 : 65,
      maxHp: s.role === 'heavy' ? 130 : s.role === 'marksman' ? 80 : 65,
      speed: s.role === 'rusher' ? 1.85 : s.role === 'marksman' ? 1.2 : 1.05,
      cooldown: 1.6 + idx * 0.45,
      hitFlash: 0,
      fireFlash: 0,
      walkPhase: idx * 1.1,
      koTimer: 0,
      strafeDir: idx % 2 === 0 ? 1 : -1,
      alive: true,
    };
  });

  const label = params.platformLabel || (params.mode === 'local' ? 'LOCAL OFFLINE / LAN' : 'ONLINE MATCH');
  const weaponName = useOperatorStats ? selectedOp.signatureWeapon : entry.weaponName;
  const reserveAmmo = Math.round(entry.magazineSize * 4 * stats.reserveMult);

  return {
    titleId: entry.id,
    mode: params.mode,
    phase: 'playing',
    round: 1,
    playerX: 2.2,
    playerY: 2.2,
    playerAngle: 0.35,
    walkPhase: 0,
    hp: stats.maxHp,
    maxHp: stats.maxHp,
    armor: stats.maxArmor,
    maxArmor: stats.maxArmor,
    armorAbsorption: stats.armorAbsorption,
    regenDelaySec: stats.regenDelaySec,
    regenRatePerSec: stats.regenRatePerSec,
    timeSinceDamage: 0,
    isRegenerating: false,
    reviveCharges: 1,
    reviveTimeSec: stats.reviveTimeSec,
    revivingTimer: 0,
    magAmmo: entry.magazineSize,
    reserveAmmo,
    reloadingTimer: 0,
    fireCooldown: 0,
    damageFlash: 0,
    hitstopTimer: 0,
    kills: 0,
    score: 0,
    speedMult: stats.speedMult,
    turnMult: stats.turnMult,
    damageMult: stats.damageMult,
    reloadMult: stats.reloadMult,
    fireIntervalMult: stats.fireIntervalMult,
    detectRangeMult: stats.detectRangeMult,
    operatorId: useOperatorStats ? selectedOp.id : undefined,
    operatorName: useOperatorStats ? selectedOp.name : 'Strike Operator',
    operatorCallsign: useOperatorStats ? selectedOp.callsign : 'ARCH-64',
    specialtyTitle: useOperatorStats ? selectedOp.specialtyTitle : 'Standard Issue',
    weaponName,
    operatorAppearance: selectedOp.appearance,
    bots,
    killFeed: [
      `${useOperatorStats ? selectedOp.callsign : entry.shortTitle} (${
        params.mode === 'local' ? 'Local LAN' : label
      }) deployed to ${entry.signatureMap}`,
    ],
    platformLabel: label,
  };
}

export function reloadCodWeapon(state: CodMatchState): boolean {
  const entry = getBlackOpsEntry(state.titleId);
  if (
    state.phase !== 'playing' ||
    state.reloadingTimer > 0 ||
    state.magAmmo >= entry.magazineSize ||
    state.reserveAmmo <= 0
  ) {
    return false;
  }
  state.reloadingTimer = Number((0.9 * state.reloadMult).toFixed(3));
  state.killFeed = [`Reloading ${state.weaponName}...`, ...state.killFeed].slice(0, 4);
  return true;
}

export function triggerSecondWindRevive(state: CodMatchState): boolean {
  if (state.phase !== 'downed' || state.reviveCharges <= 0) {
    return false;
  }
  state.reviveCharges -= 1;
  state.phase = 'playing';
  state.revivingTimer = 0;
  state.hp = Math.round(state.maxHp * 0.65);
  state.armor = Math.round(state.maxArmor * 0.35);
  state.timeSinceDamage = 0;
  state.isRegenerating = false;
  state.damageFlash = 0;
  // Push bots briefly back onto cooldown on revive
  for (const b of state.bots) {
    if (b.alive) b.cooldown = Math.max(b.cooldown, 1.4);
  }
  state.killFeed = [
    `${state.operatorCallsign} stabilized (${state.reviveTimeSec.toFixed(1)}s field revive)`,
    ...state.killFeed,
  ].slice(0, 4);
  return true;
}

export function fireCodWeapon(state: CodMatchState): {
  fired: boolean;
  hit: boolean;
  killed: boolean;
} {
  if (state.phase !== 'playing' || state.reloadingTimer > 0 || state.fireCooldown > 0) {
    return { fired: false, hit: false, killed: false };
  }
  if (state.magAmmo <= 0) {
    reloadCodWeapon(state);
    return { fired: false, hit: false, killed: false };
  }

  const entry = getBlackOpsEntry(state.titleId);
  state.magAmmo -= 1;
  state.fireCooldown = entry.fireInterval * state.fireIntervalMult;

  const wallHit = castRay(state.playerX, state.playerY, state.playerAngle);
  let bestBot: CodBot | null = null;
  let bestDist = wallHit.distance;

  for (const bot of state.bots) {
    if (!bot.alive) continue;
    const dx = bot.x - state.playerX;
    const dy = bot.y - state.playerY;
    const dist = Math.hypot(dx, dy);
    if (dist >= bestDist) continue;
    const diff = Math.abs(normalizeAngleDiff(Math.atan2(dy, dx), state.playerAngle));
    const cone = Math.atan2(0.45, Math.max(0.5, dist));
    if (diff <= cone && hasLineOfSight(state.playerX, state.playerY, bot.x, bot.y)) {
      bestDist = dist;
      bestBot = bot;
    }
  }

  if (bestBot) {
    const dealtDamage = Math.round(entry.damage * state.damageMult);
    bestBot.hp -= dealtDamage;
    bestBot.hitFlash = 0.14;
    if (bestBot.hp <= 0) {
      bestBot.alive = false;
      bestBot.koTimer = 0.42;
      state.hitstopTimer = 0.045;
      state.kills += 1;
      const pts = bestBot.role === 'heavy' ? 250 : 100;
      state.score += pts;
      state.killFeed = [
        `${state.mode === 'online' ? state.platformLabel : state.operatorCallsign} [${state.weaponName}] ${bestBot.callsign} (+${pts})`,
        ...state.killFeed,
      ].slice(0, 4);

      if (state.bots.every(b => !b.alive)) {
        state.phase = 'victory';
      }
      return { fired: true, hit: true, killed: true };
    }
    return { fired: true, hit: true, killed: false };
  }

  return { fired: true, hit: false, killed: false };
}

export function stepCodMatch(state: CodMatchState, input: CodInput, rawDt: number): void {
  const dt = Math.min(0.05, Math.max(0.001, rawDt));

  // Always tick KO animations & visual timers cleanly
  for (const bot of state.bots) {
    if (!bot.alive && bot.koTimer > 0) {
      bot.koTimer = Math.max(0, bot.koTimer - dt);
    }
  }

  if (state.phase === 'downed') {
    state.damageFlash = Math.max(0, state.damageFlash - dt * 0.5);
    state.revivingTimer = Math.max(0, state.revivingTimer - dt);
    if (state.revivingTimer === 0) {
      triggerSecondWindRevive(state);
    }
    return;
  }

  if (state.phase !== 'playing') return;

  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    return;
  }

  state.fireCooldown = Math.max(0, state.fireCooldown - dt);
  state.damageFlash = Math.max(0, state.damageFlash - dt);
  state.timeSinceDamage += dt;

  // Out-of-combat Health Regeneration (uses Operator's regenDelaySec & regenRatePerSec)
  if (state.hp < state.maxHp && state.timeSinceDamage >= state.regenDelaySec) {
    state.isRegenerating = true;
    state.hp = Math.min(state.maxHp, state.hp + state.regenRatePerSec * dt);
  } else {
    state.isRegenerating = false;
  }

  if (state.reloadingTimer > 0) {
    state.reloadingTimer = Math.max(0, state.reloadingTimer - dt);
    if (state.reloadingTimer === 0) {
      const entry = getBlackOpsEntry(state.titleId);
      const needed = entry.magazineSize - state.magAmmo;
      const transfer = Math.min(needed, state.reserveAmmo);
      state.magAmmo += transfer;
      state.reserveAmmo -= transfer;
    }
  }

  const turnSpeed = 2.4 * state.turnMult;
  if (input.turnLeft) state.playerAngle -= turnSpeed * dt;
  if (input.turnRight) state.playerAngle += turnSpeed * dt;

  const baseSpeed = input.sprint ? 4.5 : 3.1;
  const moveSpeed = baseSpeed * state.speedMult;
  const fx = Math.cos(state.playerAngle);
  const fy = Math.sin(state.playerAngle);
  const rx = -fy;
  const ry = fx;

  let mx = 0;
  let my = 0;
  if (input.forward) { mx += fx; my += fy; }
  if (input.backward) { mx -= fx; my -= fy; }
  if (input.strafeLeft) { mx -= rx; my -= ry; }
  if (input.strafeRight) { mx += rx; my += ry; }

  const mLen = Math.hypot(mx, my);
  if (mLen > 0) {
    const sx = (mx / mLen) * moveSpeed * dt;
    const sy = (my / mLen) * moveSpeed * dt;
    const prevX = state.playerX;
    const prevY = state.playerY;
    if (canMoveTo(state.playerX + sx, state.playerY)) state.playerX += sx;
    if (canMoveTo(state.playerX, state.playerY + sy)) state.playerY += sy;
    const movedDist = Math.hypot(state.playerX - prevX, state.playerY - prevY);
    state.walkPhase += movedDist * 3.4;
  }

  if (input.fire) {
    fireCodWeapon(state);
  }

  const detectRadius = 13 * state.detectRangeMult;

  for (const bot of state.bots) {
    if (!bot.alive) continue;
    bot.hitFlash = Math.max(0, bot.hitFlash - dt);
    bot.fireFlash = Math.max(0, bot.fireFlash - dt);
    bot.cooldown = Math.max(0, bot.cooldown - dt);

    const dx = state.playerX - bot.x;
    const dy = state.playerY - bot.y;
    const dist = Math.hypot(dx, dy);
    if (dist > detectRadius || !hasLineOfSight(bot.x, bot.y, state.playerX, state.playerY)) continue;

    const nx = dx / (dist || 1);
    const ny = dy / (dist || 1);
    const px = -ny;
    const py = nx;
    const prevBx = bot.x;
    const prevBy = bot.y;

    if (bot.role === 'marksman') {
      // Marksman maintains mid-range and strafes sideways
      let bvx = 0;
      let bvy = 0;
      if (dist > 5.8) {
        bvx += nx;
        bvy += ny;
      } else if (dist < 3.6) {
        bvx -= nx;
        bvy -= ny;
      }
      bvx += px * bot.strafeDir * 0.75;
      bvy += py * bot.strafeDir * 0.75;
      const nextX = bot.x + bvx * bot.speed * dt;
      const nextY = bot.y + bvy * bot.speed * dt;
      if (canMoveTo(nextX, bot.y, 0.25)) bot.x = nextX;
      else bot.strafeDir *= -1;
      if (canMoveTo(bot.x, nextY, 0.25)) bot.y = nextY;
      else bot.strafeDir *= -1;
    } else if (bot.role === 'rusher') {
      // Rusher charges diagonally
      if (dist > 1.3) {
        const bvx = nx + px * bot.strafeDir * 0.35;
        const bvy = ny + py * bot.strafeDir * 0.35;
        const nextX = bot.x + bvx * bot.speed * dt;
        const nextY = bot.y + bvy * bot.speed * dt;
        if (canMoveTo(nextX, bot.y, 0.25)) bot.x = nextX;
        if (canMoveTo(bot.x, nextY, 0.25)) bot.y = nextY;
      }
    } else {
      // Heavy advances directly along sightline
      if (dist > 1.8) {
        const nextX = bot.x + nx * bot.speed * dt;
        const nextY = bot.y + ny * bot.speed * dt;
        if (canMoveTo(nextX, bot.y, 0.28)) bot.x = nextX;
        if (canMoveTo(bot.x, nextY, 0.28)) bot.y = nextY;
      }
    }

    const botMoved = Math.hypot(bot.x - prevBx, bot.y - prevBy);
    bot.walkPhase += botMoved * 3.8;

    if (bot.cooldown <= 0 && dist < 8.5 * state.detectRangeMult) {
      const dmg = bot.role === 'heavy' ? 12 : 8;
      const absorbed = Math.min(state.armor, Math.floor(dmg * state.armorAbsorption));
      state.armor -= absorbed;
      state.hp = Math.max(0, state.hp - (dmg - absorbed));
      state.timeSinceDamage = 0;
      state.isRegenerating = false;
      state.damageFlash = 0.22;
      bot.fireFlash = 0.14;
      bot.cooldown = bot.role === 'rusher' ? 1.35 : 1.75;

      if (state.hp <= 0) {
        if (state.reviveCharges > 0) {
          state.phase = 'downed';
          state.revivingTimer = state.reviveTimeSec;
          state.killFeed = [
            `${state.operatorCallsign} DOWNED · Field revive (${state.reviveTimeSec.toFixed(1)}s)`,
            ...state.killFeed,
          ].slice(0, 4);
        } else {
          state.phase = 'gameover';
        }
      }
    }
  }
}
