export type Bo2Faction = 'JSOC' | 'Cordis Die' | 'Specialist';

export interface OperatorAppearance {
  skinHex: string;
  hairHex: string;
  armorHex: string;
  clothHex: string;
  trimHex: string;
  headgear:
    | 'none'
    | 'headset'
    | 'boonie'
    | 'helmet'
    | 'beret'
    | 'visor'
    | 'cap'
    | 'balaclava'
    | 'goggles';
  facialHair: 'none' | 'stubble' | 'beard' | 'goatee';
  scar?: boolean;
  eyepatch?: boolean;
  shades?: boolean;
}

export interface OperatorStats {
  /** Base movement speed multiplier (1.0 = 3.1 u/s) */
  speedMult: number;
  /** Turn responsiveness / agility multiplier */
  turnMult: number;
  /** Maximum HP (baseline 100) */
  maxHp: number;
  /** Maximum Armor (baseline 100) */
  maxArmor: number;
  /** Armor damage absorption ratio (baseline 0.5) */
  armorAbsorption: number;
  /** Seconds without damage before health regeneration starts (baseline 4.0) */
  regenDelaySec: number;
  /** HP regenerated per second once active (baseline 4.0) */
  regenRatePerSec: number;
  /** Tactical self-revive / stabilize channel duration in seconds (baseline 3.2) */
  reviveTimeSec: number;
  /** Weapon damage multiplier (baseline 1.0) */
  damageMult: number;
  /** Reload duration multiplier (lower = faster, baseline 1.0) */
  reloadMult: number;
  /** Fire interval multiplier (lower = faster ROF, baseline 1.0) */
  fireIntervalMult: number;
  /** Reserve ammo multiplier (baseline 1.0) */
  reserveMult: number;
  /** Enemy detection / aggro range multiplier (lower = stealthier, baseline 1.0) */
  detectRangeMult: number;
}

export interface Bo2Operator {
  id: string;
  index: number;
  name: string;
  callsign: string;
  faction: Bo2Faction;
  role: string;
  signatureWeapon: string;
  specialtyTitle: string;
  specialtySummary: string;
  tradeoffNote: string;
  stats: OperatorStats;
  appearance: OperatorAppearance;
}

export const BO2_OPERATORS: Bo2Operator[] = [
  {
    id: 'david-mason',
    index: 1,
    name: 'David Mason',
    callsign: 'Section',
    faction: 'JSOC',
    role: 'Strike Team Lead',
    signatureWeapon: 'AN-94 Custom',
    specialtyTitle: 'Deadeye Command',
    specialtySummary: '+10% weapon damage and crisp target acquisition with balanced mobility.',
    tradeoffNote: 'Balanced baseline durability; excels at accurate mid-range engagements.',
    stats: {
      speedMult: 1.02,
      turnMult: 1.04,
      maxHp: 100,
      maxArmor: 100,
      armorAbsorption: 0.52,
      regenDelaySec: 3.8,
      regenRatePerSec: 4.5,
      reviveTimeSec: 3.0,
      damageMult: 1.1,
      reloadMult: 0.96,
      fireIntervalMult: 1.0,
      reserveMult: 1.0,
      detectRangeMult: 1.0,
    },
    appearance: {
      skinHex: '#d9ad8b',
      hairHex: '#2b211a',
      armorHex: '#2e3a47',
      clothHex: '#20262e',
      trimHex: '#649bd4',
      headgear: 'headset',
      facialHair: 'stubble',
    },
  },
  {
    id: 'frank-woods',
    index: 2,
    name: 'Frank Woods',
    callsign: 'Woods',
    faction: 'JSOC',
    role: 'Veteran Enforcer',
    signatureWeapon: 'M8A1 Carbine',
    specialtyTitle: 'Iron Grit',
    specialtySummary: '+20 Armor plating and faster stabilize recovery under heavy fire.',
    tradeoffNote: '-6% sprint & strafe speed from heavier reinforced rig.',
    stats: {
      speedMult: 0.94,
      turnMult: 0.96,
      maxHp: 105,
      maxArmor: 120,
      armorAbsorption: 0.58,
      regenDelaySec: 3.6,
      regenRatePerSec: 5.0,
      reviveTimeSec: 2.6,
      damageMult: 1.04,
      reloadMult: 1.0,
      fireIntervalMult: 1.0,
      reserveMult: 1.1,
      detectRangeMult: 1.04,
    },
    appearance: {
      skinHex: '#cc9b78',
      hairHex: '#4b4642',
      armorHex: '#3c4234',
      clothHex: '#2b3026',
      trimHex: '#d97706',
      headgear: 'boonie',
      facialHair: 'beard',
      scar: true,
    },
  },
  {
    id: 'alex-mason',
    index: 3,
    name: 'Alex Mason',
    callsign: 'Mason',
    faction: 'JSOC',
    role: 'Recon Pointman',
    signatureWeapon: 'Commando MK-II',
    specialtyTitle: 'Lightweight Stride',
    specialtySummary: '+15% movement speed and +12% turn agility for aggressive flanking.',
    tradeoffNote: '-15 max Armor compared to standard tactical infantry.',
    stats: {
      speedMult: 1.15,
      turnMult: 1.12,
      maxHp: 100,
      maxArmor: 85,
      armorAbsorption: 0.48,
      regenDelaySec: 3.5,
      regenRatePerSec: 4.5,
      reviveTimeSec: 2.9,
      damageMult: 1.02,
      reloadMult: 0.94,
      fireIntervalMult: 0.98,
      reserveMult: 1.0,
      detectRangeMult: 0.94,
    },
    appearance: {
      skinHex: '#d8a684',
      hairHex: '#251e19',
      armorHex: '#353d38',
      clothHex: '#252b27',
      trimHex: '#84cc16',
      headgear: 'cap',
      facialHair: 'stubble',
    },
  },
  {
    id: 'mike-harper',
    index: 4,
    name: 'Mike Harper',
    callsign: 'Harper',
    faction: 'JSOC',
    role: 'Heavy Breacher',
    signatureWeapon: 'HAMR Tactical',
    specialtyTitle: 'Ballistic Juggernaut',
    specialtySummary: '+35 Armor, +15 Max HP, and 64% armor absorption on incoming hits.',
    tradeoffNote: '-12% movement speed and slightly heavier turn inertia.',
    stats: {
      speedMult: 0.88,
      turnMult: 0.92,
      maxHp: 115,
      maxArmor: 135,
      armorAbsorption: 0.64,
      regenDelaySec: 4.3,
      regenRatePerSec: 3.8,
      reviveTimeSec: 3.4,
      damageMult: 1.06,
      reloadMult: 1.08,
      fireIntervalMult: 1.02,
      reserveMult: 1.2,
      detectRangeMult: 1.08,
    },
    appearance: {
      skinHex: '#cfa07e',
      hairHex: '#3a2c22',
      armorHex: '#3f3f46',
      clothHex: '#27272a',
      trimHex: '#ea580c',
      headgear: 'helmet',
      facialHair: 'goatee',
    },
  },
  {
    id: 'javier-salazar',
    index: 5,
    name: 'Javier Salazar',
    callsign: 'Salazar',
    faction: 'JSOC',
    role: 'Combat Trauma Tech',
    signatureWeapon: 'SCAR-H Field',
    specialtyTitle: 'Rapid Triage',
    specialtySummary: 'Health regen starts 45% sooner (2.2s), heals at 9 HP/s, and revive takes 1.6s.',
    tradeoffNote: 'Standard 95 Armor plating; built around sustained survival.',
    stats: {
      speedMult: 1.03,
      turnMult: 1.02,
      maxHp: 100,
      maxArmor: 95,
      armorAbsorption: 0.5,
      regenDelaySec: 2.2,
      regenRatePerSec: 9.0,
      reviveTimeSec: 1.6,
      damageMult: 0.98,
      reloadMult: 0.95,
      fireIntervalMult: 1.0,
      reserveMult: 1.0,
      detectRangeMult: 1.0,
    },
    appearance: {
      skinHex: '#c28d6b',
      hairHex: '#1c1917',
      armorHex: '#2b3942',
      clothHex: '#1f2930',
      trimHex: '#22c55e',
      headgear: 'headset',
      facialHair: 'none',
    },
  },
  {
    id: 'raul-menendez',
    index: 6,
    name: 'Raul Menendez',
    callsign: 'Odysseus',
    faction: 'Cordis Die',
    role: 'Cordis Die Commander',
    signatureWeapon: 'Executioner Carbine',
    specialtyTitle: 'Unrelenting Fury',
    specialtySummary: '28% faster reloads and +12% higher fire rate for relentless pressure.',
    tradeoffNote: 'Slightly lower Max HP (92) and Armor (90) for high-risk aggression.',
    stats: {
      speedMult: 1.05,
      turnMult: 1.06,
      maxHp: 92,
      maxArmor: 90,
      armorAbsorption: 0.48,
      regenDelaySec: 3.9,
      regenRatePerSec: 4.5,
      reviveTimeSec: 3.0,
      damageMult: 1.08,
      reloadMult: 0.72,
      fireIntervalMult: 0.88,
      reserveMult: 1.15,
      detectRangeMult: 1.04,
    },
    appearance: {
      skinHex: '#c48f6c',
      hairHex: '#1f1d1d',
      armorHex: '#2c2527',
      clothHex: '#1a1617',
      trimHex: '#dc2626',
      headgear: 'none',
      facialHair: 'beard',
      eyepatch: true,
      scar: true,
    },
  },
  {
    id: 'chloe-karma',
    index: 7,
    name: 'Chloe Lynch',
    callsign: 'Karma',
    faction: 'Specialist',
    role: 'Cyber & Stealth Ops',
    signatureWeapon: 'MSMC Suppressed',
    specialtyTitle: 'Ghost Agility',
    specialtySummary: '+18% movement speed, +15% turn speed, and 18% shorter enemy detection radius.',
    tradeoffNote: 'Light recon vest (-20 Armor, -5 Max HP).',
    stats: {
      speedMult: 1.18,
      turnMult: 1.15,
      maxHp: 95,
      maxArmor: 80,
      armorAbsorption: 0.45,
      regenDelaySec: 3.2,
      regenRatePerSec: 5.5,
      reviveTimeSec: 2.5,
      damageMult: 0.98,
      reloadMult: 0.85,
      fireIntervalMult: 0.92,
      reserveMult: 1.0,
      detectRangeMult: 0.82,
    },
    appearance: {
      skinHex: '#dfbaa1',
      hairHex: '#33222b',
      armorHex: '#252936',
      clothHex: '#181a24',
      trimHex: '#38bdf8',
      headgear: 'visor',
      facialHair: 'none',
    },
  },
  {
    id: 'tommy-briggs',
    index: 8,
    name: 'Tommy Briggs',
    callsign: 'Admiral',
    faction: 'JSOC',
    role: 'Fleet Bastion',
    signatureWeapon: 'LSAT Defense',
    specialtyTitle: 'Armored Anchor',
    specialtySummary: '+25 Armor and 62% armor damage absorption when holding defensive angles.',
    tradeoffNote: '-8% sprint speed and slightly slower weapon swap.',
    stats: {
      speedMult: 0.92,
      turnMult: 0.95,
      maxHp: 110,
      maxArmor: 125,
      armorAbsorption: 0.62,
      regenDelaySec: 4.0,
      regenRatePerSec: 4.5,
      reviveTimeSec: 3.1,
      damageMult: 1.05,
      reloadMult: 1.05,
      fireIntervalMult: 1.0,
      reserveMult: 1.25,
      detectRangeMult: 1.05,
    },
    appearance: {
      skinHex: '#8d5d43',
      hairHex: '#3b3b3f',
      armorHex: '#2b3340',
      clothHex: '#1d222b',
      trimHex: '#eab308',
      headgear: 'beret',
      facialHair: 'stubble',
    },
  },
  {
    id: 'tian-zhao',
    index: 9,
    name: 'Tian Zhao',
    callsign: 'Vanguard',
    faction: 'Specialist',
    role: 'SDC Assault',
    signatureWeapon: 'Type 25 Spec',
    specialtyTitle: 'Armor Piercer',
    specialtySummary: '+14% round impact damage and +5% brisk tactical pace.',
    tradeoffNote: '-10 Max HP to offset high offensive lethality.',
    stats: {
      speedMult: 1.05,
      turnMult: 1.04,
      maxHp: 90,
      maxArmor: 95,
      armorAbsorption: 0.5,
      regenDelaySec: 3.8,
      regenRatePerSec: 4.5,
      reviveTimeSec: 3.0,
      damageMult: 1.14,
      reloadMult: 0.9,
      fireIntervalMult: 0.95,
      reserveMult: 1.0,
      detectRangeMult: 1.0,
    },
    appearance: {
      skinHex: '#d7aa86',
      hairHex: '#18181b',
      armorHex: '#323832',
      clothHex: '#222622',
      trimHex: '#ef4444',
      headgear: 'helmet',
      facialHair: 'none',
    },
  },
  {
    id: 'defalco',
    index: 10,
    name: 'DeFalco',
    callsign: 'DeFalco',
    faction: 'Cordis Die',
    role: 'Mercenary Striker',
    signatureWeapon: 'PDW-57 Assault',
    specialtyTitle: 'Sleight & Rush',
    specialtySummary: '22% faster magazine reloads and +11% movement speed in close quarters.',
    tradeoffNote: '-10 Armor plating compared to heavy troopers.',
    stats: {
      speedMult: 1.11,
      turnMult: 1.08,
      maxHp: 98,
      maxArmor: 90,
      armorAbsorption: 0.48,
      regenDelaySec: 3.9,
      regenRatePerSec: 4.2,
      reviveTimeSec: 2.9,
      damageMult: 1.04,
      reloadMult: 0.78,
      fireIntervalMult: 0.92,
      reserveMult: 1.05,
      detectRangeMult: 1.0,
    },
    appearance: {
      skinHex: '#cfa07f',
      hairHex: '#4f4a45',
      armorHex: '#2f2c33',
      clothHex: '#201e24',
      trimHex: '#f97316',
      headgear: 'none',
      facialHair: 'goatee',
      shades: true,
      scar: true,
    },
  },
  {
    id: 'farid',
    index: 11,
    name: 'Farid',
    callsign: 'Falcon',
    faction: 'JSOC',
    role: 'Undercover Operative',
    signatureWeapon: 'MTAR-X',
    specialtyTitle: 'Field Recovery',
    specialtySummary: '2.5s health regen delay, 7 HP/s recovery, and 2.0s Second Wind revive.',
    tradeoffNote: 'Modest armor (95) compensated by resilient self-recovery.',
    stats: {
      speedMult: 1.04,
      turnMult: 1.05,
      maxHp: 102,
      maxArmor: 95,
      armorAbsorption: 0.54,
      regenDelaySec: 2.5,
      regenRatePerSec: 7.0,
      reviveTimeSec: 2.0,
      damageMult: 1.0,
      reloadMult: 0.92,
      fireIntervalMult: 0.98,
      reserveMult: 1.05,
      detectRangeMult: 0.9,
    },
    appearance: {
      skinHex: '#b47c5b',
      hairHex: '#1c1917',
      armorHex: '#3b372e',
      clothHex: '#292620',
      trimHex: '#14b8a6',
      headgear: 'balaclava',
      facialHair: 'stubble',
    },
  },
  {
    id: 'samuel-stuhlinger',
    index: 12,
    name: 'Sam Stuhlinger',
    callsign: 'Survivor',
    faction: 'Specialist',
    role: 'Wasteland Scavenger',
    signatureWeapon: 'M27 Scavenger',
    specialtyTitle: 'Deep Reserves & Patch',
    specialtySummary: '+50% reserve ammo capacity, 6.5 HP/s health regen, and 2.2s quick patch.',
    tradeoffNote: 'Standard 90 Armor; thrives in prolonged multi-target firefights.',
    stats: {
      speedMult: 1.06,
      turnMult: 1.04,
      maxHp: 100,
      maxArmor: 90,
      armorAbsorption: 0.48,
      regenDelaySec: 2.8,
      regenRatePerSec: 6.5,
      reviveTimeSec: 2.2,
      damageMult: 1.0,
      reloadMult: 0.88,
      fireIntervalMult: 1.0,
      reserveMult: 1.5,
      detectRangeMult: 0.96,
    },
    appearance: {
      skinHex: '#dcb292',
      hairHex: '#574636',
      armorHex: '#3f3a31',
      clothHex: '#2b2721',
      trimHex: '#f59e0b',
      headgear: 'goggles',
      facialHair: 'stubble',
    },
  },
];

export const DEFAULT_BO2_OPERATOR_ID = 'david-mason';

export function getBo2Operator(id?: string): Bo2Operator {
  return BO2_OPERATORS.find(op => op.id === id) || BO2_OPERATORS[0];
}

export interface OperatorRatingBars {
  speedAgility: number;
  armorVitality: number;
  regenRevive: number;
  firepower: number;
}

/** Normalized 0..100 stat display scores for roster inspection */
export function getOperatorRatings(op: Bo2Operator): OperatorRatingBars {
  const s = op.stats;
  const clamp = (v: number) => Math.max(25, Math.min(99, Math.round(v)));

  const speedAgility = clamp(50 + (s.speedMult - 1) * 240 + (s.turnMult - 1) * 90);
  const armorVitality = clamp(
    45 + (s.maxArmor - 80) * 0.72 + (s.maxHp - 90) * 0.65 + (s.armorAbsorption - 0.45) * 95
  );
  const regenRevive = clamp(
    40 + (4.5 - s.regenDelaySec) * 14 + (s.regenRatePerSec - 3.5) * 4.5 + (3.6 - s.reviveTimeSec) * 14
  );
  const firepower = clamp(
    52 + (s.damageMult - 1) * 210 + (1 - s.reloadMult) * 95 + (1 - s.fireIntervalMult) * 110
  );

  return { speedAgility, armorVitality, regenRevive, firepower };
}
