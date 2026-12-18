export type DifficultyTier = 'Cozy' | 'Brisk' | 'Fierce' | 'Blizzard' | 'Legend';

export type OptionalObjectiveKind =
  | 'clear90'
  | 'combo4'
  | 'timeLeft15'
  | 'noAbility'
  | 'collectStars'
  | 'coins40';

export interface OptionalObjectiveSpec {
  kind: OptionalObjectiveKind;
  label: string;
  bonusCoins: number;
  bonusXp: number;
}

export interface LevelConfig {
  levelNumber: number;
  name: string;
  targetRatio: number;
  timeLimit: number;
  deepDensity: number;
  goldenCount: number;
  coinReward: number;
  xpReward: number;
  difficultyMultiplier: number;
  difficultyTier: DifficultyTier;
  optionalObjective: OptionalObjectiveSpec;
}

export const DESIGNED_LEVEL_COUNT = 50;

const LEVEL_NAMES: string[] = [
  'First Snowfall',
  'Maple Lane',
  'Frozen Streets',
  'Pinewood Challenge',
  'Winter Explorer',
  'Cocoa Market',
  'Deep Snow Mission',
  'Frozen Village',
  'Blizzard Road',
  'Snowmaster',
  'Frostbite Alley',
  'Lantern Square',
  'Timber Crossing',
  'Glacier Boulevard',
  'Icicle Terrace',
  'Summit Loop',
  'Chalet Row',
  'Snowdrift Pass',
  'Starlight Ridge',
  'Polar Depot',
  'Silver Creek',
  'Cedar Overlook',
  'Frosthaven Gate',
  'Avalanche Curve',
  'Aurora Plaza',
  'Northwind Turn',
  'Sleighbell Court',
  'Crystal Basin',
  'Permafrost Mile',
  'Winter King',
  'Snowcap Station',
  'Whispering Pines',
  'Tundra Way',
  'Hearthstone Square',
  'Boreal Bridge',
  'Icebound Harbor',
  'Glacier Summit',
  'Whiteout Run',
  'Midnight Drift',
  'Frost Giant Road',
  'Alpine Citadel',
  'Snowfall Sanctuary',
  'Arctic Expressway',
  'Diamond Frostway',
  'Stormfront Plaza',
  'Everest Switchback',
  'Solstice Avenue',
  'Ice Crown Loop',
  'Blizzard Gauntlet',
  'Grand Polar Finale',
];

function buildOptionalObjective(levelNumber: number): OptionalObjectiveSpec {
  const pool: OptionalObjectiveSpec[] = [
    {
      kind: 'clear90',
      label: 'Clear 90%+ snow before finishing',
      bonusCoins: 25 + levelNumber * 3,
      bonusXp: 35 + levelNumber * 4,
    },
    {
      kind: 'combo4',
      label: 'Reach a x4+ Combo Multiplier',
      bonusCoins: 20 + levelNumber * 3,
      bonusXp: 30 + levelNumber * 4,
    },
    {
      kind: 'timeLeft15',
      label: 'Finish with 15s+ remaining',
      bonusCoins: 30 + levelNumber * 3,
      bonusXp: 40 + levelNumber * 4,
    },
    {
      kind: 'collectStars',
      label: 'Collect at least 2 Golden Stars',
      bonusCoins: 25 + levelNumber * 3,
      bonusXp: 35 + levelNumber * 4,
    },
    {
      kind: 'coins40',
      label: `Earn ${35 + levelNumber * 4}+ in-level coins`,
      bonusCoins: 25 + levelNumber * 2,
      bonusXp: 30 + levelNumber * 4,
    },
    {
      kind: 'noAbility',
      label: 'Complete without activating an ability',
      bonusCoins: 35 + levelNumber * 3,
      bonusXp: 45 + levelNumber * 5,
    },
  ];
  return pool[(levelNumber - 1) % pool.length];
}

export function getLevelConfig(levelNumber: number): LevelConfig {
  const lvl = Math.max(1, Math.floor(levelNumber));
  const name =
    lvl <= LEVEL_NAMES.length
      ? LEVEL_NAMES[lvl - 1]
      : `Endless Peak ${lvl}`;

  // Balanced non-exponential progression curve:
  // Lv 1: 50%, Lv 2: 55%, Lv 3: 60%, Lv 4: 65%, Lv 5: 70%, gradually rising to 92% max
  let targetRatio: number;
  if (lvl === 1) targetRatio = 0.50;
  else if (lvl === 2) targetRatio = 0.55;
  else if (lvl === 3) targetRatio = 0.60;
  else if (lvl === 4) targetRatio = 0.65;
  else if (lvl === 5) targetRatio = 0.70;
  else {
    const extra = Math.min(0.22, ((lvl - 5) / 45) * 0.22);
    targetRatio = Math.round((0.70 + extra) * 100) / 100;
  }

  // Fair time budget scaled with target snow and deep snow density
  let timeLimit: number;
  if (lvl === 1) timeLimit = 75;
  else if (lvl <= 3) timeLimit = 80;
  else if (lvl === 4) timeLimit = 85;
  else if (lvl === 5) timeLimit = 90;
  else {
    timeLimit = Math.min(120, Math.round(88 + Math.sqrt(lvl - 5) * 4.5));
  }

  const deepDensity = Math.min(0.42, 0.08 + (lvl - 1) * 0.007);
  const goldenCount = Math.min(14, 6 + Math.floor(lvl / 5));
  const difficultyMultiplier = Number((1 + (lvl - 1) * 0.06).toFixed(2));

  let difficultyTier: DifficultyTier = 'Cozy';
  if (lvl >= 38) difficultyTier = 'Legend';
  else if (lvl >= 25) difficultyTier = 'Blizzard';
  else if (lvl >= 14) difficultyTier = 'Fierce';
  else if (lvl >= 6) difficultyTier = 'Brisk';

  const coinReward = Math.round(50 + lvl * 12 + Math.pow(lvl, 1.15) * 4);
  const xpReward = Math.round(70 + lvl * 16 + Math.pow(lvl, 1.12) * 5);

  return {
    levelNumber: lvl,
    name,
    targetRatio,
    timeLimit,
    deepDensity,
    goldenCount,
    coinReward,
    xpReward,
    difficultyMultiplier,
    difficultyTier,
    optionalObjective: buildOptionalObjective(lvl),
  };
}

export function getAllDesignedLevels(): LevelConfig[] {
  const levels: LevelConfig[] = [];
  for (let i = 1; i <= DESIGNED_LEVEL_COUNT; i++) {
    levels.push(getLevelConfig(i));
  }
  return levels;
}
