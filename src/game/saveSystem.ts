import {
  ABILITIES,
  getDefaultAbilityLoadout,
  getUnlockedAbilities,
  sanitizeAbilityLoadout,
  type AbilityId,
} from './abilitySystem';
import {
  getPlayerLevelInfo,
  type PlayerProfile,
} from './progression';
import type { UpgradeState } from './rules';
import {
  DEFAULT_VEHICLE_ID,
  VEHICLES,
  type VehicleId,
} from './vehicleSystem';

const PROFILE_SAVE_KEY = 'snowdrift_valley_profile_v2';
const LEGACY_SAVE_KEY = 'snowdrift_valley_save_v1';

interface YtGameSaveGlobal {
  game?: {
    saveData?: (data: string) => Promise<void>;
    loadData?: () => Promise<string>;
  };
}

function getYtGame(): YtGameSaveGlobal | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { ytgame?: YtGameSaveGlobal }).ytgame;
}

export function createDefaultProfile(): PlayerProfile {
  return {
    version: 2,
    xp: 0,
    playerLevel: 1,
    highestUnlockedLevel: 1,
    completedLevels: [],
    levelBestClear: {},
    coins: 0,
    ownedVehicles: [DEFAULT_VEHICLE_ID],
    selectedVehicle: DEFAULT_VEHICLE_ID,
    upgrades: { blade: 1, engine: 1, heater: 1, magnet: 1 },
    unlockedAbilities: getUnlockedAbilities(1).map((a) => a.id),
    abilityLoadout: getDefaultAbilityLoadout(1),
    totalSnowCleared: 0,
    totalMissionsCompleted: 0,
    bestScore: 0,
    achievements: [],
  };
}

function clampUpgradeTier(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(6, Math.round(n)));
}

/**
 * Safely migrates v1 saves ({ bestScore, bestShift, totalSnowCleared, coins?, upgrades? })
 * or sanitizes v2 saves so existing players never lose progress and malformed JSON never crashes.
 */
export function migrateAndValidateProfile(raw: unknown): PlayerProfile {
  const def = createDefaultProfile();
  if (!raw || typeof raw !== 'object') return def;

  const obj = raw as Record<string, unknown>;

  // Detect legacy v1 format (no version === 2)
  if (obj.version !== 2) {
    const bestScore = Math.max(0, Number(obj.bestScore) || 0);
    const bestShift = Math.max(1, Math.round(Number(obj.bestShift) || 1));
    const totalSnowCleared = Math.max(0, Math.round(Number(obj.totalSnowCleared) || 0));
    const legacyCoins = Math.max(0, Math.round(Number(obj.coins) || 0));
    const legacyUpgradesRaw = (obj.upgrades && typeof obj.upgrades === 'object'
      ? obj.upgrades
      : {}) as Record<string, unknown>;

    const upgrades: UpgradeState = {
      blade: clampUpgradeTier(legacyUpgradesRaw.blade),
      engine: clampUpgradeTier(legacyUpgradesRaw.engine),
      heater: clampUpgradeTier(legacyUpgradesRaw.heater),
      magnet: clampUpgradeTier(legacyUpgradesRaw.magnet),
    };

    // Grant fair starter XP from legacy progress so legacy players keep unlocked tiers
    const inferredXp = Math.max(0, (bestShift - 1) * 110 + Math.round(totalSnowCleared * 0.15));
    const levelInfo = getPlayerLevelInfo(inferredXp);
    const completedLevels: number[] = [];
    for (let i = 1; i < bestShift; i++) completedLevels.push(i);

    return {
      ...def,
      xp: inferredXp,
      playerLevel: levelInfo.level,
      highestUnlockedLevel: bestShift,
      completedLevels,
      coins: legacyCoins,
      upgrades,
      unlockedAbilities: getUnlockedAbilities(levelInfo.level).map((a) => a.id),
      abilityLoadout: getDefaultAbilityLoadout(levelInfo.level),
      totalSnowCleared,
      totalMissionsCompleted: completedLevels.length,
      bestScore,
    };
  }

  // Validate v2 fields safely
  const xp = Math.max(0, Math.round(Number(obj.xp) || 0));
  const levelInfo = getPlayerLevelInfo(xp);
  const playerLevel = levelInfo.level;

  const rawCompleted = Array.isArray(obj.completedLevels)
    ? obj.completedLevels
        .map((n) => Math.round(Number(n)))
        .filter((n) => Number.isFinite(n) && n >= 1)
    : [];
  const completedLevels = Array.from(new Set(rawCompleted)).sort((a, b) => a - b);

  const highestCompleted = completedLevels.length > 0 ? Math.max(...completedLevels) : 0;
  const highestUnlockedLevel = Math.max(
    1,
    highestCompleted + 1,
    Math.round(Number(obj.highestUnlockedLevel) || 1),
  );

  const rawBestClear = (obj.levelBestClear && typeof obj.levelBestClear === 'object'
    ? obj.levelBestClear
    : {}) as Record<string, unknown>;
  const levelBestClear: Record<number, number> = {};
  for (const [k, v] of Object.entries(rawBestClear)) {
    const lk = Number(k);
    const lv = Number(v);
    if (Number.isFinite(lk) && lk >= 1 && Number.isFinite(lv) && lv >= 0) {
      levelBestClear[lk] = Math.min(1, lv);
    }
  }

  const validVehicleIds = new Set(VEHICLES.map((v) => v.id));
  const rawOwned = Array.isArray(obj.ownedVehicles)
    ? obj.ownedVehicles.filter(
        (id): id is VehicleId => typeof id === 'string' && validVehicleIds.has(id as VehicleId),
      )
    : [];
  if (!rawOwned.includes(DEFAULT_VEHICLE_ID)) {
    rawOwned.unshift(DEFAULT_VEHICLE_ID);
  }
  const ownedVehicles = Array.from(new Set(rawOwned));

  const selectedRaw = typeof obj.selectedVehicle === 'string' ? obj.selectedVehicle : DEFAULT_VEHICLE_ID;
  const selectedVehicle: VehicleId = ownedVehicles.includes(selectedRaw as VehicleId)
    ? (selectedRaw as VehicleId)
    : DEFAULT_VEHICLE_ID;

  const upgRaw = (obj.upgrades && typeof obj.upgrades === 'object'
    ? obj.upgrades
    : {}) as Record<string, unknown>;
  const upgrades: UpgradeState = {
    blade: clampUpgradeTier(upgRaw.blade),
    engine: clampUpgradeTier(upgRaw.engine),
    heater: clampUpgradeTier(upgRaw.heater),
    magnet: clampUpgradeTier(upgRaw.magnet),
  };

  const validAbilityIds = new Set(ABILITIES.map((a) => a.id));
  const rawLoadout = Array.isArray(obj.abilityLoadout)
    ? obj.abilityLoadout.filter(
        (id): id is AbilityId => typeof id === 'string' && validAbilityIds.has(id as AbilityId),
      )
    : [];

  const unlockedAbilities = getUnlockedAbilities(playerLevel).map((a) => a.id);
  const abilityLoadout = sanitizeAbilityLoadout(rawLoadout, playerLevel);

  const rawAchievements = Array.isArray(obj.achievements)
    ? obj.achievements.filter((id): id is string => typeof id === 'string')
    : [];

  return {
    version: 2,
    xp,
    playerLevel,
    highestUnlockedLevel,
    completedLevels,
    levelBestClear,
    coins: Math.max(0, Math.round(Number(obj.coins) || 0)),
    ownedVehicles,
    selectedVehicle,
    upgrades,
    unlockedAbilities,
    abilityLoadout,
    totalSnowCleared: Math.max(0, Math.round(Number(obj.totalSnowCleared) || 0)),
    totalMissionsCompleted: Math.max(
      completedLevels.length,
      Math.round(Number(obj.totalMissionsCompleted) || 0),
    ),
    bestScore: Math.max(0, Math.round(Number(obj.bestScore) || 0)),
    achievements: Array.from(new Set(rawAchievements)),
  };
}

export async function loadPlayerProfile(): Promise<PlayerProfile> {
  try {
    const cloudRaw = await getYtGame()?.game?.loadData?.();
    if (cloudRaw) {
      return migrateAndValidateProfile(JSON.parse(cloudRaw));
    }
  } catch {
    // Fallback to localStorage
  }

  try {
    const v2Raw = localStorage.getItem(PROFILE_SAVE_KEY);
    if (v2Raw) {
      return migrateAndValidateProfile(JSON.parse(v2Raw));
    }
    const legacyRaw = localStorage.getItem(LEGACY_SAVE_KEY);
    if (legacyRaw) {
      const migrated = migrateAndValidateProfile(JSON.parse(legacyRaw));
      localStorage.setItem(PROFILE_SAVE_KEY, JSON.stringify(migrated));
      return migrated;
    }
  } catch {
    // Recover safely
  }

  return createDefaultProfile();
}

export async function savePlayerProfile(profile: PlayerProfile): Promise<void> {
  const clean = migrateAndValidateProfile(profile);
  const serialized = JSON.stringify(clean);
  try {
    localStorage.setItem(PROFILE_SAVE_KEY, serialized);
  } catch {
    // Ignore quota errors
  }
  try {
    await getYtGame()?.game?.saveData?.(serialized);
  } catch {
    // Safe fallback saved locally
  }
}
