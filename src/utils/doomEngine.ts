export type DoomEnemyKind = 'imp' | 'drone' | 'charger';
export type DoomGamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';
export type DoomQualityPreset = 'balanced' | 'ultra-radv';

export interface DoomEnemy {
  id: number;
  kind: DoomEnemyKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  attackCooldown: number;
  windupTimer: number;
  hitFlashTimer: number;
  alive: boolean;
}

export interface DoomProjectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  fromEnemy: boolean;
  life: number;
}

export interface DoomPickup {
  id: number;
  kind: 'health' | 'ammo' | 'armor';
  x: number;
  y: number;
  collected: boolean;
}

export interface DoomParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  color: string;
}

export interface DoomPlayer {
  x: number;
  y: number;
  angle: number;
  hp: number;
  armor: number;
  ammo: number;
  kills: number;
  score: number;
  fireCooldown: number;
  damageFlash: number;
}

export interface DoomInputState {
  forward: boolean;
  backward: boolean;
  strafeLeft: boolean;
  strafeRight: boolean;
  turnLeft: boolean;
  turnRight: boolean;
  sprint: boolean;
  fire: boolean;
}

export interface DoomWorldState {
  phase: DoomGamePhase;
  player: DoomPlayer;
  enemies: DoomEnemy[];
  projectiles: DoomProjectile[];
  pickups: DoomPickup[];
  particles: DoomParticle[];
  totalEnemies: number;
  waveTime: number;
  nextId: number;
  lastHitMessage: string;
}

// 16x16 E1M1 Hangar Sector (1 = concrete wall, 2 = tech pillar, 3 = reinforcement bulkhead)
export const DOOM_MAP: number[][] = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 3, 3, 0, 1],
  [1, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 1],
  [1, 0, 0, 0, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 2, 0, 0, 3, 0, 0, 0, 0, 0, 3, 3, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 3, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 3, 0, 0, 2, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 1],
  [1, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];

export function isWallAt(x: number, y: number): boolean {
  const gx = Math.floor(x);
  const gy = Math.floor(y);
  if (gy < 0 || gy >= DOOM_MAP.length || gx < 0 || gx >= DOOM_MAP[0].length) {
    return true;
  }
  return DOOM_MAP[gy][gx] !== 0;
}

export function canMoveTo(x: number, y: number, radius: number = 0.24): boolean {
  return (
    !isWallAt(x - radius, y - radius) &&
    !isWallAt(x + radius, y - radius) &&
    !isWallAt(x - radius, y + radius) &&
    !isWallAt(x + radius, y + radius)
  );
}

export function castRay(
  originX: number,
  originY: number,
  angle: number,
  maxDist: number = 22
): { distance: number; wallType: number; side: 'ns' | 'ew' } {
  const dirX = Math.cos(angle);
  const dirY = Math.sin(angle);

  let mapX = Math.floor(originX);
  let mapY = Math.floor(originY);

  const deltaDistX = Math.abs(1 / (dirX || 1e-6));
  const deltaDistY = Math.abs(1 / (dirY || 1e-6));

  let stepX = 0;
  let stepY = 0;
  let sideDistX = 0;
  let sideDistY = 0;

  if (dirX < 0) {
    stepX = -1;
    sideDistX = (originX - mapX) * deltaDistX;
  } else {
    stepX = 1;
    sideDistX = (mapX + 1.0 - originX) * deltaDistX;
  }

  if (dirY < 0) {
    stepY = -1;
    sideDistY = (originY - mapY) * deltaDistY;
  } else {
    stepY = 1;
    sideDistY = (mapY + 1.0 - originY) * deltaDistY;
  }

  let side: 'ns' | 'ew' = 'ew';
  let wallType = 1;

  for (let steps = 0; steps < 64; steps++) {
    if (sideDistX < sideDistY) {
      sideDistX += deltaDistX;
      mapX += stepX;
      side = 'ew';
    } else {
      sideDistY += deltaDistY;
      mapY += stepY;
      side = 'ns';
    }

    if (mapY < 0 || mapY >= DOOM_MAP.length || mapX < 0 || mapX >= DOOM_MAP[0].length) {
      return { distance: maxDist, wallType: 1, side };
    }

    if (DOOM_MAP[mapY][mapX] > 0) {
      wallType = DOOM_MAP[mapY][mapX];
      const dist =
        side === 'ew'
          ? (mapX - originX + (1 - stepX) / 2) / (dirX || 1e-6)
          : (mapY - originY + (1 - stepY) / 2) / (dirY || 1e-6);
      return {
        distance: Math.max(0.05, Math.min(maxDist, dist)),
        wallType,
        side,
      };
    }
  }

  return { distance: maxDist, wallType: 1, side };
}

export function hasLineOfSight(x1: number, y1: number, x2: number, y2: number): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  const hit = castRay(x1, y1, angle, dist + 0.5);
  return hit.distance >= dist - 0.15;
}

export function createInitialDoomState(startPhase: DoomGamePhase = 'title'): DoomWorldState {
  const enemies: DoomEnemy[] = [
    // Swarmer Imps (fast melee flankers)
    { id: 1, kind: 'imp', x: 5.5, y: 3.5, hp: 45, maxHp: 45, speed: 2.1, damage: 10, attackCooldown: 0.4, windupTimer: 0, hitFlashTimer: 0, alive: true },
    { id: 2, kind: 'imp', x: 7.5, y: 7.2, hp: 45, maxHp: 45, speed: 2.15, damage: 10, attackCooldown: 0.6, windupTimer: 0, hitFlashTimer: 0, alive: true },
    { id: 3, kind: 'imp', x: 3.5, y: 11.5, hp: 45, maxHp: 45, speed: 2.0, damage: 10, attackCooldown: 0.5, windupTimer: 0, hitFlashTimer: 0, alive: true },
    // Ranged Cyber-Drones (hold distance and fire plasma orbs)
    { id: 4, kind: 'drone', x: 11.5, y: 3.5, hp: 65, maxHp: 65, speed: 1.35, damage: 12, attackCooldown: 1.4, windupTimer: 0, hitFlashTimer: 0, alive: true },
    { id: 5, kind: 'drone', x: 13.5, y: 9.5, hp: 65, maxHp: 65, speed: 1.35, damage: 12, attackCooldown: 1.8, windupTimer: 0, hitFlashTimer: 0, alive: true },
    // Heavy Shielded Chargers (telegraphed rush)
    { id: 6, kind: 'charger', x: 12.5, y: 13.5, hp: 115, maxHp: 115, speed: 1.15, damage: 18, attackCooldown: 1.2, windupTimer: 0, hitFlashTimer: 0, alive: true },
    { id: 7, kind: 'charger', x: 9.5, y: 5.5, hp: 115, maxHp: 115, speed: 1.2, damage: 18, attackCooldown: 1.0, windupTimer: 0, hitFlashTimer: 0, alive: true },
  ];

  const pickups: DoomPickup[] = [
    { id: 101, kind: 'ammo', x: 3.2, y: 2.2, collected: false },
    { id: 102, kind: 'health', x: 7.5, y: 4.5, collected: false },
    { id: 103, kind: 'armor', x: 13.5, y: 5.5, collected: false },
    { id: 104, kind: 'ammo', x: 9.2, y: 13.5, collected: false },
    { id: 105, kind: 'health', x: 5.5, y: 13.5, collected: false },
  ];

  return {
    phase: startPhase,
    player: {
      x: 2.2,
      y: 2.2,
      angle: 0.35,
      hp: 100,
      armor: 50,
      ammo: 48,
      kills: 0,
      score: 0,
      fireCooldown: 0,
      damageFlash: 0,
    },
    enemies,
    projectiles: [],
    pickups,
    particles: [],
    totalEnemies: enemies.length,
    waveTime: 0,
    nextId: 200,
    lastHitMessage: 'E1M1 Hangar Active · Clear all 7 hostiles',
  };
}

export function normalizeAngleDiff(target: number, source: number): number {
  let diff = target - source;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function firePlayerWeapon(state: DoomWorldState): {
  hitEnemy: DoomEnemy | null;
  killed: boolean;
  fired: boolean;
} {
  if (state.phase !== 'playing') return { hitEnemy: null, killed: false, fired: false };
  if (state.player.fireCooldown > 0 || state.player.ammo <= 0) {
    return { hitEnemy: null, killed: false, fired: false };
  }

  state.player.ammo -= 1;
  state.player.fireCooldown = 0.24;

  const wallHit = castRay(state.player.x, state.player.y, state.player.angle);
  let bestEnemy: DoomEnemy | null = null;
  let bestDist = wallHit.distance;

  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    const dx = enemy.x - state.player.x;
    const dy = enemy.y - state.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist >= bestDist) continue;

    const ang = Math.atan2(dy, dx);
    const diff = Math.abs(normalizeAngleDiff(ang, state.player.angle));
    const hitCone = Math.atan2(0.45, Math.max(0.6, dist));
    if (diff <= hitCone && hasLineOfSight(state.player.x, state.player.y, enemy.x, enemy.y)) {
      bestDist = dist;
      bestEnemy = enemy;
    }
  }

  if (bestEnemy) {
    const dmg = bestDist < 3.5 ? 42 : 28;
    bestEnemy.hp -= dmg;
    bestEnemy.hitFlashTimer = 0.16;

    // Knockback along shot vector
    const kx = Math.cos(state.player.angle) * 0.24;
    const ky = Math.sin(state.player.angle) * 0.24;
    if (canMoveTo(bestEnemy.x + kx, bestEnemy.y + ky, 0.26)) {
      bestEnemy.x += kx;
      bestEnemy.y += ky;
    }

    for (let i = 0; i < 8; i++) {
      state.particles.push({
        x: bestEnemy.x,
        y: bestEnemy.y,
        z: 0.45,
        vx: (Math.random() - 0.5) * 3.0,
        vy: (Math.random() - 0.5) * 3.0,
        vz: 0.8 + Math.random() * 1.4,
        life: 0.35 + Math.random() * 0.2,
        color: bestEnemy.kind === 'drone' ? '#7eb3ed' : '#f87171',
      });
    }

    let killed = false;
    if (bestEnemy.hp <= 0) {
      bestEnemy.alive = false;
      killed = true;
      state.player.kills += 1;
      state.player.score += bestEnemy.kind === 'charger' ? 350 : bestEnemy.kind === 'drone' ? 220 : 150;
      state.lastHitMessage = `Eliminated ${bestEnemy.kind.toUpperCase()} (+${bestEnemy.kind === 'charger' ? 350 : bestEnemy.kind === 'drone' ? 220 : 150})`;
      if (state.player.kills >= state.totalEnemies) {
        state.phase = 'victory';
      }
    } else {
      state.lastHitMessage = `Hit ${bestEnemy.kind.toUpperCase()} (${bestEnemy.hp}/${bestEnemy.maxHp} HP)`;
    }

    return { hitEnemy: bestEnemy, killed, fired: true };
  }

  // Wall spark feedback
  const impactX = state.player.x + Math.cos(state.player.angle) * (wallHit.distance - 0.08);
  const impactY = state.player.y + Math.sin(state.player.angle) * (wallHit.distance - 0.08);
  for (let i = 0; i < 4; i++) {
    state.particles.push({
      x: impactX,
      y: impactY,
      z: 0.5,
      vx: (Math.random() - 0.5) * 2.2,
      vy: (Math.random() - 0.5) * 2.2,
      vz: 0.5 + Math.random(),
      life: 0.25,
      color: '#fbbf24',
    });
  }

  return { hitEnemy: null, killed: false, fired: true };
}

function damagePlayer(state: DoomWorldState, amount: number): void {
  const absorbed = Math.min(state.player.armor, Math.floor(amount * 0.45));
  state.player.armor -= absorbed;
  state.player.hp = Math.max(0, state.player.hp - (amount - absorbed));
  state.player.damageFlash = 0.25;
  if (state.player.hp <= 0) {
    state.phase = 'gameover';
  }
}

export function stepDoomWorld(
  state: DoomWorldState,
  input: DoomInputState,
  rawDt: number
): { fired: boolean; killed: boolean; damaged: boolean; pickedUp: boolean } {
  if (state.phase !== 'playing') {
    return { fired: false, killed: false, damaged: false, pickedUp: false };
  }

  const dt = Math.min(0.05, Math.max(0.001, rawDt));
  state.waveTime += dt;

  const p = state.player;
  p.fireCooldown = Math.max(0, p.fireCooldown - dt);
  p.damageFlash = Math.max(0, p.damageFlash - dt);

  // Turning
  const turnSpeed = 2.45;
  if (input.turnLeft) p.angle -= turnSpeed * dt;
  if (input.turnRight) p.angle += turnSpeed * dt;

  // Movement
  const moveSpeed = input.sprint ? 4.4 : 3.05;
  let moveX = 0;
  let moveY = 0;
  const fwdX = Math.cos(p.angle);
  const fwdY = Math.sin(p.angle);
  const rightX = -fwdY;
  const rightY = fwdX;

  if (input.forward) {
    moveX += fwdX;
    moveY += fwdY;
  }
  if (input.backward) {
    moveX -= fwdX;
    moveY -= fwdY;
  }
  if (input.strafeLeft) {
    moveX -= rightX;
    moveY -= rightY;
  }
  if (input.strafeRight) {
    moveX += rightX;
    moveY += rightY;
  }

  const moveLen = Math.hypot(moveX, moveY);
  if (moveLen > 0) {
    const stepX = (moveX / moveLen) * moveSpeed * dt;
    const stepY = (moveY / moveLen) * moveSpeed * dt;
    if (canMoveTo(p.x + stepX, p.y)) p.x += stepX;
    if (canMoveTo(p.x, p.y + stepY)) p.y += stepY;
  }

  let fired = false;
  let killed = false;
  if (input.fire) {
    const res = firePlayerWeapon(state);
    fired = res.fired;
    killed = res.killed;
  }

  // Pickups
  let pickedUp = false;
  for (const item of state.pickups) {
    if (item.collected) continue;
    const d = Math.hypot(item.x - p.x, item.y - p.y);
    if (d < 0.72) {
      if (item.kind === 'health' && p.hp < 100) {
        p.hp = Math.min(100, p.hp + 25);
        item.collected = true;
        pickedUp = true;
        state.lastHitMessage = '+25 Health Medkit';
      } else if (item.kind === 'armor' && p.armor < 100) {
        p.armor = Math.min(100, p.armor + 35);
        item.collected = true;
        pickedUp = true;
        state.lastHitMessage = '+35 Combat Armor';
      } else if (item.kind === 'ammo') {
        p.ammo += 16;
        item.collected = true;
        pickedUp = true;
        state.lastHitMessage = '+16 Pulse Shells';
      }
    }
  }

  // Enemy AI (3 distinct behaviors)
  let damaged = false;
  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);
    enemy.attackCooldown = Math.max(0, enemy.attackCooldown - dt);

    const dx = p.x - enemy.x;
    const dy = p.y - enemy.y;
    const dist = Math.hypot(dx, dy);
    const seesPlayer = dist < 13 && hasLineOfSight(enemy.x, enemy.y, p.x, p.y);
    if (!seesPlayer) continue;

    const dirX = dx / (dist || 1);
    const dirY = dy / (dist || 1);

    if (enemy.kind === 'imp') {
      // Aggressive melee swarmer
      if (dist > 0.95) {
        const nx = enemy.x + dirX * enemy.speed * dt;
        const ny = enemy.y + dirY * enemy.speed * dt;
        if (canMoveTo(nx, enemy.y, 0.25)) enemy.x = nx;
        if (canMoveTo(enemy.x, ny, 0.25)) enemy.y = ny;
      } else if (enemy.attackCooldown <= 0) {
        damagePlayer(state, enemy.damage);
        damaged = true;
        enemy.attackCooldown = 1.1;
      }
    } else if (enemy.kind === 'drone') {
      // Ranged kiter: maintains 4.5-7m distance and fires plasma bolts
      const desiredMove = dist > 6.5 ? 1 : dist < 3.6 ? -0.75 : 0;
      if (desiredMove !== 0) {
        const nx = enemy.x + dirX * enemy.speed * desiredMove * dt;
        const ny = enemy.y + dirY * enemy.speed * desiredMove * dt;
        if (canMoveTo(nx, enemy.y, 0.25)) enemy.x = nx;
        if (canMoveTo(enemy.x, ny, 0.25)) enemy.y = ny;
      }
      if (enemy.attackCooldown <= 0) {
        state.projectiles.push({
          id: state.nextId++,
          x: enemy.x,
          y: enemy.y,
          vx: dirX * 5.2,
          vy: dirY * 5.2,
          damage: enemy.damage,
          fromEnemy: true,
          life: 3.0,
        });
        enemy.attackCooldown = 2.0;
      }
    } else if (enemy.kind === 'charger') {
      // Heavy Charger: telegraphs windup (windupTimer > 0) then lunges fast
      if (enemy.windupTimer > 0) {
        enemy.windupTimer -= dt;
        if (enemy.windupTimer <= 0) {
          enemy.attackCooldown = 2.2;
        }
      } else if (dist < 5.5 && dist > 1.2 && enemy.attackCooldown <= 0) {
        enemy.windupTimer = 0.55;
      } else {
        const speedMult = enemy.attackCooldown > 1.4 ? 2.5 : 1.0;
        if (dist > 0.95) {
          const nx = enemy.x + dirX * enemy.speed * speedMult * dt;
          const ny = enemy.y + dirY * enemy.speed * speedMult * dt;
          if (canMoveTo(nx, enemy.y, 0.28)) enemy.x = nx;
          if (canMoveTo(enemy.x, ny, 0.28)) enemy.y = ny;
        } else if (enemy.attackCooldown <= 0.4) {
          damagePlayer(state, enemy.damage);
          damaged = true;
          enemy.attackCooldown = 1.6;
        }
      }
    }
  }

  // Update projectiles
  const nextProjectiles: DoomProjectile[] = [];
  for (const proj of state.projectiles) {
    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;
    proj.life -= dt;
    if (proj.life <= 0 || isWallAt(proj.x, proj.y)) continue;

    if (proj.fromEnemy && Math.hypot(proj.x - p.x, proj.y - p.y) < 0.42) {
      damagePlayer(state, proj.damage);
      damaged = true;
      continue;
    }
    nextProjectiles.push(proj);
  }
  state.projectiles = nextProjectiles;

  // Update particles
  state.particles = state.particles
    .map(pt => ({
      ...pt,
      x: pt.x + pt.vx * dt,
      y: pt.y + pt.vy * dt,
      z: pt.z + pt.vz * dt,
      vz: pt.vz - 3.6 * dt,
      life: pt.life - dt,
    }))
    .filter(pt => pt.life > 0 && pt.z >= 0);

  return { fired, killed, damaged, pickedUp };
}
