import {
  ABILITIES,
  getUnlockedAbilities,
  sanitizeAbilityLoadout,
  type AbilityId,
} from './abilitySystem';
import {
  evaluateNewAchievements,
  type AchievementSpec,
} from './achievementSystem';
import type { LevelConfig } from './levelConfig';
import {
  UPGRADE_SPECS,
  getUpgradeCost,
  type UpgradeKey,
  type UpgradeState,
} from './rules';
import {
  VEHICLES,
  canPurchaseVehicle,
  getVehicleById,
  type VehicleId,
  type VehicleSpec,
} from './vehicleSystem';

export interface PlayerProfile {
  version: 2;
  xp: number;
  playerLevel: number;
  highestUnlockedLevel: number;
  completedLevels: number[];
  levelBestClear: Record<number, number>;
  coins: number;
  ownedVehicles: VehicleId[];
  selectedVehicle: VehicleId;
  upgrades: UpgradeState;
  unlockedAbilities: AbilityId[];
  abilityLoadout: AbilityId[];
  totalSnowCleared: number;
  totalMissionsCompleted: number;
  bestScore: number;
  achievements: string[];
}

export interface PlayerLevelInfo {
  level: number;
  totalXp: number;
  currentLevelXp: number;
  xpForNextLevel: number;
  progressRatio: number;
}

export const UPGRADE_TIER_REQ_LEVELS: Record<UpgradeKey, number[]> = {
  blade: [1, 3, 6, 10, 15, 22],
  engine: [1, 4, 8, 13, 19, 25],
  heater: [1, 5, 9, 14, 20, 27],
  magnet: [1, 6, 11, 16, 22, 30],
};

export function xpRequiredForLevel(level: number): number {
  const lvl = Math.max(1, Math.floor(level));
  return Math.round(90 * Math.pow(lvl, 1.32));
}

export function getPlayerLevelInfo(totalXp: number): PlayerLevelInfo {
  let xpRemaining = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (level < 99) {
    const needed = xpRequiredForLevel(level);
    if (xpRemaining < needed) {
      return {
        level,
        totalXp: Math.max(0, Math.floor(totalXp)),
        currentLevelXp: xpRemaining,
        xpForNextLevel: needed,
        progressRatio: needed > 0 ? xpRemaining / needed : 1,
      };
    }
    xpRemaining -= needed;
    level++;
  }
  return {
    level: 99,
    totalXp: Math.max(0, Math.floor(totalXp)),
    currentLevelXp: xpRemaining,
    xpForNextLevel: xpRequiredForLevel(99),
    progressRatio: 1,
  };
}

export function getUpgradeRequiredPlayerLevel(key: UpgradeKey, nextTier: number): number {
  const list = UPGRADE_TIER_REQ_LEVELS[key];
  const idx = Math.max(0, Math.min(list.length - 1, nextTier - 1));
  return list[idx];
}

export function canPurchaseProfileUpgrade(
  profile: PlayerProfile,
  key: UpgradeKey,
): { ok: boolean; reason?: 'max' | 'level' | 'coins'; cost: number; requiredLevel: number } {
  const spec = UPGRADE_SPECS.find((u) => u.key === key);
  if (!spec) {
    return { ok: false, reason: 'max', cost: Infinity, requiredLevel: 99 };
  }
  const currentTier = profile.upgrades[key];
  if (currentTier >= spec.maxLevel) {
    return { ok: false, reason: 'max', cost: Infinity, requiredLevel: 99 };
  }
  const nextTier = currentTier + 1;
  const cost = getUpgradeCost(spec, currentTier);
  const requiredLevel = getUpgradeRequiredPlayerLevel(key, nextTier);

  if (profile.playerLevel < requiredLevel) {
    return { ok: false, reason: 'level', cost, requiredLevel };
  }
  if (profile.coins < cost) {
    return { ok: false, reason: 'coins', cost, requiredLevel };
  }
  return { ok: true, cost, requiredLevel };
}

export function purchaseProfileUpgrade(
  profile: PlayerProfile,
  key: UpgradeKey,
): { profile: PlayerProfile; purchased: boolean; cost: number } {
  const check = canPurchaseProfileUpgrade(profile, key);
  if (!check.ok) {
    return { profile, purchased: false, cost: check.cost };
  }
  const nextUpgrades: UpgradeState = {
    ...profile.upgrades,
    [key]: profile.upgrades[key] + 1,
  };
  const updated: PlayerProfile = {
    ...profile,
    coins: Math.max(0, profile.coins - check.cost),
    upgrades: nextUpgrades,
  };
  return { profile: syncProfileUnlocks(updated, 0), purchased: true, cost: check.cost };
}

export function purchaseProfileVehicle(
  profile: PlayerProfile,
  vehicleId: VehicleId,
): { profile: PlayerProfile; purchased: boolean; reason?: string } {
  const spec = getVehicleById(vehicleId);
  const check = canPurchaseVehicle(
    spec,
    profile.playerLevel,
    profile.coins,
    profile.ownedVehicles,
  );
  if (!check.ok) {
    return { profile, purchased: false, reason: check.reason };
  }
  const nextOwned = [...profile.ownedVehicles, spec.id];
  const updated: PlayerProfile = {
    ...profile,
    coins: Math.max(0, profile.coins - spec.price),
    ownedVehicles: nextOwned,
    selectedVehicle: spec.id,
  };
  return { profile: syncProfileUnlocks(updated, 0), purchased: true };
}

export function selectProfileVehicle(
  profile: PlayerProfile,
  vehicleId: VehicleId,
): PlayerProfile {
  if (!profile.ownedVehicles.includes(vehicleId)) return profile;
  return { ...profile, selectedVehicle: vehicleId };
}

export function toggleAbilityInLoadout(
  profile: PlayerProfile,
  abilityId: AbilityId,
): PlayerProfile {
  if (!profile.unlockedAbilities.includes(abilityId)) return profile;
  const exists = profile.abilityLoadout.includes(abilityId);
  let next: AbilityId[];
  if (exists) {
    next = profile.abilityLoadout.filter((id) => id !== abilityId);
  } else if (profile.abilityLoadout.length < 4) {
    next = [...profile.abilityLoadout, abilityId];
  } else {
    next = [...profile.abilityLoadout.slice(1), abilityId];
  }
  return {
    ...profile,
    abilityLoadout: next,
  };
}

export function syncProfileUnlocks(
  profile: PlayerProfile,
  lastClearedRatio: number,
): PlayerProfile {
  const levelInfo = getPlayerLevelInfo(profile.xp);
  const playerLevel = levelInfo.level;
  const unlockedAbilities = getUnlockedAbilities(playerLevel).map((a) => a.id);
  const abilityLoadout = sanitizeAbilityLoadout(profile.abilityLoadout, playerLevel);
  const highestCompleted =
    profile.completedLevels.length > 0 ? Math.max(...profile.completedLevels) : 0;

  const newAchievements = evaluateNewAchievements(profile.achievements, {
    totalSnowCleared: profile.totalSnowCleared,
    totalMissionsCompleted: profile.totalMissionsCompleted,
    highestCompletedLevel: highestCompleted,
    peakCombo: 1,
    coins: profile.coins,
    ownedVehicles: profile.ownedVehicles,
    upgrades: profile.upgrades,
    bestScore: profile.bestScore,
    lastClearedRatio,
  });

  if (newAchievements.length === 0) {
    return {
      ...profile,
      playerLevel,
      unlockedAbilities,
      abilityLoadout,
    };
  }

  let bonusCoins = 0;
  let bonusXp = 0;
  for (const a of newAchievements) {
    bonusCoins += a.rewardCoins;
    bonusXp += a.rewardXp;
  }

  const nextXp = profile.xp + bonusXp;
  const nextInfo = getPlayerLevelInfo(nextXp);
  const nextUnlockedAbilities = getUnlockedAbilities(nextInfo.level).map((a) => a.id);

  return {
    ...profile,
    xp: nextXp,
    playerLevel: nextInfo.level,
    coins: profile.coins + bonusCoins,
    unlockedAbilities: nextUnlockedAbilities,
    abilityLoadout: sanitizeAbilityLoadout(abilityLoadout, nextInfo.level),
    achievements: [...profile.achievements, ...newAchievements.map((a) => a.id)],
  };
}

export interface RunCompletionInput {
  levelConfig: LevelConfig;
  achievedRatio: number;
  timeRemaining: number;
  runScore: number;
  inLevelCoins: number;
  snowCellsClearedInRun: number;
  peakCombo: number;
  starsCollected: number;
  abilitiesUsedCount: number;
}

export interface LevelCompleteOutcome {
  levelNumber: number;
  levelName: string;
  achievedRatio: number;
  targetRatio: number;
  timeRemaining: number;
  runScore: number;
  inLevelCoins: number;
  completionCoins: number;
  objectiveCoins: number;
  totalCoinsEarned: number;
  baseXpEarned: number;
  objectiveXpEarned: number;
  totalXpEarned: number;
  optionalObjectiveCompleted: boolean;
  optionalObjectiveLabel: string;
  previousPlayerLevel: number;
  newPlayerLevel: number;
  leveledUp: boolean;
  unlockedAbilities: { id: AbilityId; name: string }[];
  unlockedVehicles: VehicleSpec[];
  unlockedUpgradeTiers: { key: UpgradeKey; name: string; tier: number }[];
  unlockedAchievements: AchievementSpec[];
  nextUnlockedLevel: number;
}

export interface LevelFailedOutcome {
  levelNumber: number;
  levelName: string;
  achievedRatio: number;
  targetRatio: number;
  deficitRatio: number;
  runScore: number;
}

export function evaluateOptionalObjective(
  levelConfig: LevelConfig,
  input: RunCompletionInput,
): boolean {
  const kind = levelConfig.optionalObjective.kind;
  switch (kind) {
    case 'clear90':
      return input.achievedRatio >= 0.90;
    case 'combo4':
      return input.peakCombo >= 4;
    case 'timeLeft15':
      return input.timeRemaining >= 15;
    case 'noAbility':
      return input.abilitiesUsedCount === 0;
    case 'collectStars':
      return input.starsCollected >= 2;
    case 'coins40':
      return input.inLevelCoins >= 35 + levelConfig.levelNumber * 4;
    default:
      return false;
  }
}

export function completeLevelAndUpdateProfile(
  profile: PlayerProfile,
  input: RunCompletionInput,
): { profile: PlayerProfile; outcome: LevelCompleteOutcome } {
  const { levelConfig } = input;
  const previousLevel = profile.playerLevel;
  const objDone = evaluateOptionalObjective(levelConfig, input);

  const completionCoins = levelConfig.coinReward;
  const objectiveCoins = objDone ? levelConfig.optionalObjective.bonusCoins : 0;
  const efficiencyXp = Math.round(
    (input.achievedRatio - levelConfig.targetRatio) * 80 + input.timeRemaining * 0.6,
  );
  const comboXp = Math.min(45, input.peakCombo * 6);
  const baseXpEarned =
    levelConfig.xpReward +
    Math.max(0, efficiencyXp) +
    comboXp +
    Math.round(input.snowCellsClearedInRun * 0.08);
  const objectiveXpEarned = objDone ? levelConfig.optionalObjective.bonusXp : 0;

  const totalXpBeforeAch = profile.xp + baseXpEarned + objectiveXpEarned;
  const levelInfoAfterBase = getPlayerLevelInfo(totalXpBeforeAch);

  const nextCompletedLevels = profile.completedLevels.includes(levelConfig.levelNumber)
    ? profile.completedLevels
    : [...profile.completedLevels, levelConfig.levelNumber];
  const nextHighestUnlocked = Math.max(
    profile.highestUnlockedLevel,
    levelConfig.levelNumber + 1,
  );
  const prevBestPct = profile.levelBestClear[levelConfig.levelNumber] ?? 0;
  const nextLevelBestClear = {
    ...profile.levelBestClear,
    [levelConfig.levelNumber]: Math.max(prevBestPct, input.achievedRatio),
  };

  const nextTotalSnow = profile.totalSnowCleared + input.snowCellsClearedInRun;
  const nextMissions = profile.totalMissionsCompleted + 1;
  const nextBestScore = Math.max(profile.bestScore, input.runScore);
  const highestCompleted = Math.max(...nextCompletedLevels);

  // Evaluate achievements with latest stats
  const unlockedAchievements = evaluateNewAchievements(profile.achievements, {
    totalSnowCleared: nextTotalSnow,
    totalMissionsCompleted: nextMissions,
    highestCompletedLevel: highestCompleted,
    peakCombo: input.peakCombo,
    coins: profile.coins + input.inLevelCoins + completionCoins + objectiveCoins,
    ownedVehicles: profile.ownedVehicles,
    upgrades: profile.upgrades,
    bestScore: nextBestScore,
    lastClearedRatio: input.achievedRatio,
  });

  const achCoins = unlockedAchievements.reduce((s, a) => s + a.rewardCoins, 0);
  const achXp = unlockedAchievements.reduce((s, a) => s + a.rewardXp, 0);

  const finalXp = totalXpBeforeAch + achXp;
  const finalLevelInfo = getPlayerLevelInfo(finalXp);
  const newPlayerLevel = finalLevelInfo.level;

  const totalCoinsEarned = input.inLevelCoins + completionCoins + objectiveCoins + achCoins;
  const totalXpEarned = baseXpEarned + objectiveXpEarned + achXp;

  // Determine newly unlocked abilities, vehicles, and upgrade tiers
  const unlockedAbilities = ABILITIES.filter(
    (a) => a.unlockLevel > previousLevel && a.unlockLevel <= newPlayerLevel,
  ).map((a) => ({ id: a.id, name: a.name }));

  const unlockedVehicles = VEHICLES.filter(
    (v) => v.requiredPlayerLevel > previousLevel && v.requiredPlayerLevel <= newPlayerLevel,
  );

  const unlockedUpgradeTiers: { key: UpgradeKey; name: string; tier: number }[] = [];
  for (const spec of UPGRADE_SPECS) {
    const reqs = UPGRADE_TIER_REQ_LEVELS[spec.key];
    reqs.forEach((reqLvl, idx) => {
      const tier = idx + 1;
      if (tier > 1 && reqLvl > previousLevel && reqLvl <= newPlayerLevel) {
        unlockedUpgradeTiers.push({ key: spec.key, name: spec.name, tier });
      }
    });
  }

  const nextUnlockedAbilityIds = getUnlockedAbilities(newPlayerLevel).map((a) => a.id);
  const updatedProfile: PlayerProfile = {
    ...profile,
    xp: finalXp,
    playerLevel: newPlayerLevel,
    highestUnlockedLevel: nextHighestUnlocked,
    completedLevels: nextCompletedLevels,
    levelBestClear: nextLevelBestClear,
    coins: profile.coins + totalCoinsEarned,
    unlockedAbilities: nextUnlockedAbilityIds,
    abilityLoadout: sanitizeAbilityLoadout(profile.abilityLoadout, newPlayerLevel),
    totalSnowCleared: nextTotalSnow,
    totalMissionsCompleted: nextMissions,
    bestScore: nextBestScore,
    achievements: [...profile.achievements, ...unlockedAchievements.map((a) => a.id)],
  };

  return {
    profile: updatedProfile,
    outcome: {
      levelNumber: levelConfig.levelNumber,
      levelName: levelConfig.name,
      achievedRatio: input.achievedRatio,
      targetRatio: levelConfig.targetRatio,
      timeRemaining: input.timeRemaining,
      runScore: input.runScore,
      inLevelCoins: input.inLevelCoins,
      completionCoins,
      objectiveCoins,
      totalCoinsEarned,
      baseXpEarned,
      objectiveXpEarned,
      totalXpEarned,
      optionalObjectiveCompleted: objDone,
      optionalObjectiveLabel: levelConfig.optionalObjective.label,
      previousPlayerLevel: previousLevel,
      newPlayerLevel,
      leveledUp: newPlayerLevel > previousLevel,
      unlockedAbilities,
      unlockedVehicles,
      unlockedUpgradeTiers,
      unlockedAchievements,
      nextUnlockedLevel: nextHighestUnlocked,
    },
  };
}

export function createLevelFailedOutcome(
  levelConfig: LevelConfig,
  achievedRatio: number,
  runScore: number,
): LevelFailedOutcome {
  return {
    levelNumber: levelConfig.levelNumber,
    levelName: levelConfig.name,
    achievedRatio,
    targetRatio: levelConfig.targetRatio,
    deficitRatio: Math.max(0, levelConfig.targetRatio - achievedRatio),
    runScore,
  };
}
