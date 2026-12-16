import { OperatorAppearance } from './bo2Operators';
import { CodBot } from './codEngine';

/**
 * Renders an articulated human tactical soldier/operator in the 3D Canvas2D viewport.
 * Scales cleanly by perspective height `sz` centered at (sx, halfH), with distance fog
 * shading, animated stride gait, distinct headgear/facial styling, weapon & muzzle flash,
 * and smooth KO collapse when downed.
 */
export function drawTacticalPerson3D(
  ctx: CanvasRenderingContext2D,
  bot: CodBot,
  sx: number,
  halfH: number,
  dist: number,
  sz: number,
  showLabel: boolean
): void {
  const app: OperatorAppearance = bot.appearance;
  const hitFlash = bot.hitFlash > 0;
  const isKo = !bot.alive;
  const koProgress = isKo ? 1 - Math.max(0, Math.min(1, bot.koTimer / 0.42)) : 0;

  // Distance attenuation toward dark slate fog
  const fog = Math.max(0.28, Math.min(1, 1.25 - dist / 14));
  const shadeHex = (hex: string, mult = 1): string => {
    if (hitFlash) return '#ffffff';
    const clean = hex.replace('#', '');
    const r = Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * fog * mult));
    const g = Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * fog * mult));
    const b = Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * fog * mult));
    return `rgb(${r}, ${g}, ${b})`;
  };

  const widthScale = bot.role === 'heavy' ? 1.18 : bot.role === 'marksman' ? 0.94 : 1.0;
  const stride = Math.sin(bot.walkPhase) * (isKo ? 0 : 1);
  const bob = Math.abs(Math.cos(bot.walkPhase)) * sz * 0.028 * (isKo ? 0 : 1);

  ctx.save();
  ctx.translate(sx, halfH + sz * 0.48);
  if (isKo) {
    ctx.globalAlpha = Math.max(0, 1 - koProgress * 0.95);
    ctx.rotate((bot.id % 2 === 0 ? 1 : -1) * koProgress * (Math.PI * 0.46));
  }

  // Ground contact shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, sz * 0.02, sz * 0.34 * widthScale, sz * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();

  const yBase = -bob;
  const legSpread = sz * 0.12 * widthScale;
  const leftFootLift = Math.max(0, stride) * sz * 0.06;
  const rightFootLift = Math.max(0, -stride) * sz * 0.06;

  // --- Legs & Tactical Boots ---
  const drawLeg = (side: -1 | 1, footLift: number, swingOffset: number) => {
    const lx = side * legSpread + swingOffset * sz * 0.04;
    const hipY = yBase - sz * 0.42;
    const footY = yBase - footLift;
    const legW = sz * 0.13 * widthScale;

    // Trousers
    ctx.fillStyle = shadeHex(app.clothHex, 0.95);
    ctx.beginPath();
    ctx.roundRect(lx - legW / 2, hipY, legW, footY - hipY - sz * 0.06, 3);
    ctx.fill();

    // Knee pad
    ctx.fillStyle = shadeHex('#18181b');
    ctx.beginPath();
    ctx.roundRect(lx - legW * 0.52, (hipY + footY) * 0.52, legW * 1.04, sz * 0.085, 2);
    ctx.fill();

    // Combat Boot
    ctx.fillStyle = shadeHex('#141416');
    ctx.beginPath();
    ctx.roundRect(lx - legW * 0.56, footY - sz * 0.08, legW * 1.15, sz * 0.085, 2);
    ctx.fill();
  };

  drawLeg(-1, leftFootLift, stride);
  drawLeg(1, rightFootLift, -stride);

  // --- Torso, Plate Carrier & Pouches ---
  const torsoW = sz * 0.48 * widthScale;
  const torsoH = sz * 0.42;
  const torsoTop = yBase - sz * 0.84;

  // Under-shirt sleeves / shoulders
  ctx.fillStyle = shadeHex(app.clothHex, 1.08);
  ctx.beginPath();
  ctx.roundRect(-torsoW * 0.58, torsoTop + sz * 0.02, torsoW * 1.16, torsoH * 0.88, 6);
  ctx.fill();

  // Ballistic Plate Carrier Vest
  ctx.fillStyle = shadeHex(app.armorHex, 1.05);
  ctx.beginPath();
  ctx.roundRect(-torsoW * 0.45, torsoTop + sz * 0.03, torsoW * 0.9, torsoH * 0.85, 5);
  ctx.fill();

  // Tactical Rig Collar & Shoulder Straps
  ctx.fillStyle = shadeHex(app.trimHex, 0.95);
  ctx.fillRect(-torsoW * 0.32, torsoTop + sz * 0.03, torsoW * 0.1, torsoH * 0.3);
  ctx.fillRect(torsoW * 0.22, torsoTop + sz * 0.03, torsoW * 0.1, torsoH * 0.3);

  // Chest Plate & Magazine Pouches
  ctx.fillStyle = shadeHex('#18181b', 1.1);
  ctx.fillRect(-torsoW * 0.32, torsoTop + torsoH * 0.45, torsoW * 0.18, torsoH * 0.26);
  ctx.fillRect(-torsoW * 0.09, torsoTop + torsoH * 0.45, torsoW * 0.18, torsoH * 0.26);
  ctx.fillRect(torsoW * 0.14, torsoTop + torsoH * 0.45, torsoW * 0.18, torsoH * 0.26);

  // Faction/Operator Trim Bar & Tactical Belt
  ctx.fillStyle = shadeHex(app.trimHex, 1.15);
  ctx.fillRect(-torsoW * 0.28, torsoTop + torsoH * 0.22, torsoW * 0.56, sz * 0.032);
  ctx.fillStyle = shadeHex('#141416');
  ctx.fillRect(-torsoW * 0.45, torsoTop + torsoH * 0.84, torsoW * 0.9, sz * 0.045);
  ctx.fillStyle = shadeHex('#52525b');
  ctx.fillRect(-sz * 0.04, torsoTop + torsoH * 0.84, sz * 0.08, sz * 0.045);

  // --- Weapon & Articulated Arms ---
  const shoulderY = torsoTop + sz * 0.09;
  const armW = sz * 0.1 * widthScale;

  // Left arm (supporting handguard)
  ctx.fillStyle = shadeHex(app.clothHex, 1.1);
  ctx.beginPath();
  ctx.roundRect(-torsoW * 0.62, shoulderY, armW, sz * 0.24, 4);
  ctx.fill();
  ctx.fillStyle = shadeHex(app.skinHex, 0.92);
  ctx.beginPath();
  ctx.roundRect(-torsoW * 0.52, shoulderY + sz * 0.18, sz * 0.12, sz * 0.07, 3);
  ctx.fill();

  // Tactical Carbine Rifle held across chest/hip
  const gunY = shoulderY + sz * 0.14;
  ctx.fillStyle = shadeHex('#18181b');
  ctx.fillRect(-torsoW * 0.36, gunY, torsoW * 0.92, sz * 0.068);
  // Barrel + Optic
  ctx.fillStyle = shadeHex('#3f3f46');
  ctx.fillRect(torsoW * 0.2, gunY + sz * 0.014, torsoW * 0.44, sz * 0.034);
  ctx.fillRect(-torsoW * 0.08, gunY - sz * 0.032, sz * 0.14, sz * 0.032);
  // Magazine
  ctx.fillStyle = shadeHex('#27272a');
  ctx.fillRect(torsoW * 0.05, gunY + sz * 0.06, sz * 0.065, sz * 0.09);

  // Right arm & grip hand
  ctx.fillStyle = shadeHex(app.clothHex, 1.1);
  ctx.beginPath();
  ctx.roundRect(torsoW * 0.45, shoulderY, armW, sz * 0.22, 4);
  ctx.fill();
  ctx.fillStyle = shadeHex('#1f1f23');
  ctx.beginPath();
  ctx.roundRect(torsoW * 0.28, gunY - sz * 0.01, sz * 0.1, sz * 0.075, 2);
  ctx.fill();

  // Enemy Weapon Muzzle Flash when firing
  if (bot.fireFlash > 0 && !isKo) {
    const mx = torsoW * 0.66;
    const my = gunY + sz * 0.03;
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(mx, my, sz * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(mx, my - sz * 0.11);
    ctx.lineTo(mx + sz * 0.14, my);
    ctx.lineTo(mx, my + sz * 0.11);
    ctx.lineTo(mx - sz * 0.04, my);
    ctx.closePath();
    ctx.fill();
  }

  // --- Neck, Head, Face & Distinctive Headgear ---
  const headR = sz * 0.135;
  const headCy = torsoTop - headR * 0.92;

  // Neck
  ctx.fillStyle = shadeHex(app.skinHex, 0.88);
  ctx.fillRect(-headR * 0.42, torsoTop - headR * 0.28, headR * 0.84, headR * 0.45);

  // Face / Head base
  ctx.fillStyle =
    app.headgear === 'balaclava' ? shadeHex('#1f2421') : shadeHex(app.skinHex);
  ctx.beginPath();
  ctx.roundRect(-headR * 0.86, headCy - headR * 0.95, headR * 1.72, headR * 1.95, headR * 0.68);
  ctx.fill();

  // Facial hair
  if (app.facialHair === 'beard' && app.headgear !== 'balaclava') {
    ctx.fillStyle = shadeHex(app.hairHex, 0.9);
    ctx.beginPath();
    ctx.roundRect(-headR * 0.82, headCy + headR * 0.18, headR * 1.64, headR * 0.82, headR * 0.45);
    ctx.fill();
  } else if (app.facialHair === 'goatee' && app.headgear !== 'balaclava') {
    ctx.fillStyle = shadeHex(app.hairHex, 0.9);
    ctx.beginPath();
    ctx.roundRect(-headR * 0.38, headCy + headR * 0.3, headR * 0.76, headR * 0.66, 3);
    ctx.fill();
  }

  // Eyes / Visor / Shades / Eyepatch
  const eyeY = headCy - headR * 0.12;
  if (app.headgear === 'visor') {
    ctx.fillStyle = hitFlash ? '#ffffff' : shadeHex(app.trimHex, 1.35);
    ctx.beginPath();
    ctx.roundRect(-headR * 0.72, eyeY - headR * 0.2, headR * 1.44, headR * 0.44, 3);
    ctx.fill();
  } else if (app.shades) {
    ctx.fillStyle = shadeHex('#141416');
    ctx.fillRect(-headR * 0.68, eyeY - headR * 0.18, headR * 0.56, headR * 0.34);
    ctx.fillRect(headR * 0.12, eyeY - headR * 0.18, headR * 0.56, headR * 0.34);
    ctx.fillRect(-headR * 0.15, eyeY - headR * 0.1, headR * 0.3, headR * 0.12);
  } else {
    ctx.fillStyle = shadeHex('#18181b');
    ctx.fillRect(-headR * 0.5, eyeY - headR * 0.08, headR * 0.24, headR * 0.16);
    if (app.eyepatch) {
      ctx.fillRect(headR * 0.12, eyeY - headR * 0.18, headR * 0.54, headR * 0.34);
      ctx.strokeStyle = shadeHex('#18181b');
      ctx.lineWidth = Math.max(1, sz * 0.015);
      ctx.beginPath();
      ctx.moveTo(-headR * 0.7, eyeY - headR * 0.4);
      ctx.lineTo(headR * 0.7, eyeY + headR * 0.18);
      ctx.stroke();
    } else {
      ctx.fillRect(headR * 0.26, eyeY - headR * 0.08, headR * 0.24, headR * 0.16);
    }
  }

  // Scar detail
  if (app.scar && sz > 38) {
    ctx.strokeStyle = shadeHex('#7f1d1d');
    ctx.lineWidth = Math.max(1, sz * 0.012);
    ctx.beginPath();
    ctx.moveTo(-headR * 0.36, eyeY - headR * 0.28);
    ctx.lineTo(-headR * 0.2, eyeY + headR * 0.35);
    ctx.stroke();
  }

  // Headgear
  if (app.headgear === 'helmet') {
    ctx.fillStyle = shadeHex(app.armorHex, 1.15);
    ctx.beginPath();
    ctx.arc(0, headCy - headR * 0.22, headR * 1.12, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = shadeHex('#18181b');
    ctx.fillRect(-headR * 0.25, headCy - headR * 1.18, headR * 0.5, headR * 0.32);
  } else if (app.headgear === 'boonie') {
    ctx.fillStyle = shadeHex(app.armorHex, 1.12);
    ctx.fillRect(-headR * 0.85, headCy - headR * 1.12, headR * 1.7, headR * 0.52);
    ctx.fillStyle = shadeHex(app.clothHex, 1.15);
    ctx.beginPath();
    ctx.roundRect(-headR * 1.45, headCy - headR * 0.65, headR * 2.9, headR * 0.24, 4);
    ctx.fill();
  } else if (app.headgear === 'beret') {
    ctx.fillStyle = shadeHex('#7f1d1d', 1.2);
    ctx.beginPath();
    ctx.ellipse(headR * 0.18, headCy - headR * 0.86, headR * 1.12, headR * 0.45, 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (app.headgear === 'cap') {
    ctx.fillStyle = shadeHex(app.armorHex, 1.15);
    ctx.beginPath();
    ctx.arc(0, headCy - headR * 0.32, headR * 0.98, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-headR * 0.9, headCy - headR * 0.42, headR * 2.1, headR * 0.2);
  } else if (app.headgear === 'goggles') {
    ctx.fillStyle = shadeHex(app.hairHex);
    ctx.beginPath();
    ctx.arc(0, headCy - headR * 0.38, headR * 0.94, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = shadeHex(app.trimHex, 1.25);
    ctx.fillRect(-headR * 0.72, headCy - headR * 0.78, headR * 0.58, headR * 0.34);
    ctx.fillRect(headR * 0.14, headCy - headR * 0.78, headR * 0.58, headR * 0.34);
  } else {
    // Hair
    ctx.fillStyle = shadeHex(app.hairHex);
    ctx.beginPath();
    ctx.arc(0, headCy - headR * 0.32, headR * 0.92, Math.PI, 0);
    ctx.fill();
    if (app.headgear === 'headset') {
      ctx.fillStyle = shadeHex('#18181b');
      ctx.fillRect(-headR * 1.05, headCy - headR * 0.4, headR * 0.26, headR * 0.65);
      ctx.fillRect(headR * 0.79, headCy - headR * 0.4, headR * 0.26, headR * 0.65);
    }
  }

  // --- Overhead Nameplate & HP Bar ---
  if (!isKo) {
    const barW = Math.max(24, sz * 0.72);
    const barY = headCy - headR * 1.68;

    ctx.fillStyle = 'rgba(18, 18, 22, 0.85)';
    ctx.fillRect(-barW / 2 - 1, barY - 1, barW + 2, 6);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-barW / 2, barY, barW * Math.max(0, bot.hp / bot.maxHp), 4);

    if (showLabel && sz > 44) {
      ctx.font = `600 ${Math.max(9, Math.min(12, Math.round(sz * 0.11)))}px ui-monospace, SFMono-Regular, monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(244, 244, 245, 0.92)';
      ctx.fillText(bot.callsign.replace(/^\[(BOT|ONLINE)\]\s*/, ''), 0, barY - 4);
    }
  }

  ctx.restore();
}

/**
 * Renders the player's own tactical gloved hands & signature carbine viewmodel
 * at the bottom-right of the 3D viewport, matching the selected operator's sleeves & trim.
 */
export function drawFirstPersonOperatorWeapon(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  appearance: OperatorAppearance,
  walkPhase: number,
  muzzleFlash: number,
  reloading: boolean
): void {
  const swayX = Math.sin(walkPhase * 0.85) * 6;
  const swayY = Math.abs(Math.cos(walkPhase * 0.85)) * 5;
  const recoil = muzzleFlash > 0 ? 11 : 0;
  const reloadDip = reloading ? 36 : 0;

  ctx.save();
  ctx.translate(w * 0.7 + swayX, h * 0.82 + swayY + recoil + reloadDip);

  // Forearm sleeve (operator cloth + trim cuff)
  ctx.fillStyle = appearance.clothHex;
  ctx.beginPath();
  ctx.moveTo(26, 76);
  ctx.lineTo(132, 76);
  ctx.lineTo(96, -16);
  ctx.lineTo(32, -6);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = appearance.trimHex;
  ctx.fillRect(36, -4, 52, 5);

  // Tactically gloved hand gripping pistol grip / stock
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.roundRect(12, -26, 36, 32, 6);
  ctx.fill();
  ctx.fillStyle = '#27272a';
  ctx.fillRect(16, -22, 24, 5);

  // Support arm / gloved hand along handguard
  ctx.fillStyle = appearance.armorHex;
  ctx.beginPath();
  ctx.moveTo(-114, 76);
  ctx.lineTo(-44, 76);
  ctx.lineTo(-26, -12);
  ctx.lineTo(-68, -2);
  ctx.closePath();
  ctx.fill();

  // Carbine Receiver & Shroud pointing toward crosshair center
  ctx.fillStyle = '#1f2024';
  ctx.beginPath();
  ctx.moveTo(-84, -58);
  ctx.lineTo(-32, -70);
  ctx.lineTo(50, 10);
  ctx.lineTo(14, 26);
  ctx.closePath();
  ctx.fill();

  // Barrel & Front Sight Post
  ctx.fillStyle = '#3f3f46';
  ctx.beginPath();
  ctx.moveTo(-98, -74);
  ctx.lineTo(-86, -80);
  ctx.lineTo(-42, -38);
  ctx.lineTo(-54, -32);
  ctx.closePath();
  ctx.fill();

  // Upper Rail & Holographic Optic Frame
  ctx.fillStyle = '#3f3f46';
  ctx.beginPath();
  ctx.moveTo(-58, -56);
  ctx.lineTo(-40, -68);
  ctx.lineTo(-8, -32);
  ctx.lineTo(-26, -24);
  ctx.closePath();
  ctx.fill();

  // Reticle housing & trim stripe
  ctx.fillStyle = appearance.trimHex;
  ctx.fillRect(-35, -57, 9, 4);
  ctx.fillStyle = '#18181b';
  ctx.fillRect(-54, -30, 14, 24);

  // Muzzle Flash at barrel tip
  if (muzzleFlash > 0) {
    ctx.fillStyle = 'rgba(253, 224, 71, 0.9)';
    ctx.beginPath();
    ctx.arc(-92, -82, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(249, 115, 22, 0.75)';
    ctx.beginPath();
    ctx.arc(-92, -82, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
