export type GamingPlatformId = 'steam' | 'battlenet' | 'xbox' | 'psn' | 'activision';

export interface PlatformMetadata {
  id: GamingPlatformId;
  name: string;
  shortLabel: string;
  authLabel: string;
  placeholderHandle: string;
  regionSupport: boolean;
}

export interface PlatformAccountSession {
  platform: GamingPlatformId;
  gamertag: string;
  region: string;
  connectedAt: string;
  status: 'online' | 'in-game';
  pingMs: number;
  natType: 'Open' | 'Moderate';
}

export const GAMING_PLATFORMS: PlatformMetadata[] = [
  {
    id: 'steam',
    name: 'Steam',
    shortLabel: 'Steam',
    authLabel: 'Steam Account / Persona Name',
    placeholderHandle: 'ArchOperator_64',
    regionSupport: true,
  },
  {
    id: 'battlenet',
    name: 'Battle.net',
    shortLabel: 'Battle.net',
    authLabel: 'BattleTag (e.g. Operator#1337)',
    placeholderHandle: 'Operator#1337',
    regionSupport: true,
  },
  {
    id: 'xbox',
    name: 'Xbox Network',
    shortLabel: 'Xbox',
    authLabel: 'Xbox Gamertag',
    placeholderHandle: 'SierraARM64',
    regionSupport: true,
  },
  {
    id: 'psn',
    name: 'PlayStation Network',
    shortLabel: 'PSN',
    authLabel: 'PSN Online ID',
    placeholderHandle: 'Mason_ARM64',
    regionSupport: true,
  },
  {
    id: 'activision',
    name: 'Activision ID',
    shortLabel: 'Activision',
    authLabel: 'Activision Crossplay ID',
    placeholderHandle: 'Woods#884210',
    regionSupport: true,
  },
];

const AUTH_STORAGE_KEY = 'arch_arm_game_platforms_v1';

interface StoredPlatformState {
  activePlatform: GamingPlatformId | null;
  accounts: Partial<Record<GamingPlatformId, PlatformAccountSession>>;
}

export class GamePlatformAuthManager {
  private activePlatform: GamingPlatformId | null = null;
  private accounts: Partial<Record<GamingPlatformId, PlatformAccountSession>> = {};

  constructor() {
    this.load();
  }

  private load(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as StoredPlatformState;
          if (parsed && typeof parsed === 'object') {
            this.activePlatform = parsed.activePlatform ?? null;
            this.accounts = parsed.accounts ?? {};
          }
        }
      }
    } catch {
      // fallback to clean state
    }
  }

  private save(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const payload: StoredPlatformState = {
          activePlatform: this.activePlatform,
          accounts: this.accounts,
        };
        window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(payload));
      }
    } catch {
      // ignore storage errors
    }
  }

  public loginPlatform(params: {
    platform: GamingPlatformId;
    gamertag: string;
    password?: string;
    region?: string;
  }): { success: boolean; error?: string; session?: PlatformAccountSession } {
    const cleanTag = params.gamertag.trim();
    if (cleanTag.length < 3) {
      return { success: false, error: 'Please enter a valid gamertag or account handle (min 3 chars).' };
    }
    if (params.password !== undefined && params.password.trim().length > 0 && params.password.trim().length < 4) {
      return { success: false, error: 'Passkey must be at least 4 characters.' };
    }

    const region = params.region?.trim() || 'NA-West';
    const pingMap: Record<string, number> = {
      'NA-West': 18,
      'NA-East': 34,
      'EU-Central': 42,
      'APAC': 56,
    };

    const session: PlatformAccountSession = {
      platform: params.platform,
      gamertag: cleanTag,
      region,
      connectedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      status: 'online',
      pingMs: pingMap[region] ?? 24,
      natType: 'Open',
    };

    this.accounts[params.platform] = session;
    this.activePlatform = params.platform;
    this.save();
    return { success: true, session };
  }

  public switchActivePlatform(platform: GamingPlatformId): boolean {
    if (!this.accounts[platform]) return false;
    this.activePlatform = platform;
    this.save();
    return true;
  }

  public logoutPlatform(platform?: GamingPlatformId): void {
    const target = platform ?? this.activePlatform;
    if (!target) return;
    delete this.accounts[target];
    if (this.activePlatform === target) {
      const remaining = Object.keys(this.accounts) as GamingPlatformId[];
      this.activePlatform = remaining.length > 0 ? remaining[0] : null;
    }
    this.save();
  }

  public getActiveSession(): PlatformAccountSession | null {
    if (!this.activePlatform) return null;
    return this.accounts[this.activePlatform] ?? null;
  }

  public getLinkedAccounts(): PlatformAccountSession[] {
    return Object.values(this.accounts).filter(Boolean) as PlatformAccountSession[];
  }

  public getPlatformMeta(id: GamingPlatformId): PlatformMetadata {
    return GAMING_PLATFORMS.find(p => p.id === id) || GAMING_PLATFORMS[0];
  }

  public reset(): void {
    this.activePlatform = null;
    this.accounts = {};
    this.save();
  }
}

export const gamePlatformAuth = new GamePlatformAuthManager();
