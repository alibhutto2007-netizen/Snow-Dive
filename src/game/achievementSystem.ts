import type { UpgradeState } from './rules';
import type { VehicleId } from './vehicleSystem';

export interface AchievementSpec {
  id: string;
  name: string;
  description: string;
  rewardCoins: number;
  rewardXp: number;
}

export interface AchievementCheckContext {
  totalSnowCleared: number;
  totalMissionsCompleted: number;
  highestCompletedLevel: number;
  peakCombo: number;
  coins: number;
  ownedVehicles: VehicleId[];
  upgrades: UpgradeState;
  bestScore: number;
  lastClearedRatio: number;
}

export const ACHIEVEMENTS: AchievementSpec[] = [
  {
    id: 'first_plow',
    name: 'First Shift',
    description: 'Complete your first snow-clearing level.',
    rewardCoins: 40,
    rewardXp: 50,
  },
  {
    id: 'combo_master',
    name: 'Combo Conductor',
    description: 'Reach a x4 or higher combo multiplier.',
    rewardCoins: 50,
    rewardXp: 60,
  },
  {
    id: 'perfectionist',
    name: 'Clean Streets',
    description: 'Clear 92%+ snow in a single level.',
    rewardCoins: 75,
    rewardXp: 90,
  },
  {
    id: 'fleet_collector',
    name: 'Garage Enthusiast',
    description: 'Own at least 3 snowplow vehicles.',
    rewardCoins: 90,
    rewardXp: 110,
  },
  {
    id: 'upgrade_pro',
    name: 'Tuned Machine',
    description: 'Upgrade any truck system to Tier 4 or higher.',
    rewardCoins: 80,
    rewardXp: 100,
  },
  {
    id: 'shift_10',
    name: 'Snowmaster',
    description: 'Complete Level 10 (Snowmaster).',
    rewardCoins: 140,
    rewardXp: 180,
  },
  {
    id: 'shift_25',
    name: 'Aurora Veteran',
    description: 'Complete Level 25 (Aurora Plaza).',
    rewardCoins: 260,
    rewardXp: 320,
  },
  {
    id: 'snow_legend',
    name: 'Valley Legend',
    description: 'Clear 5,000 total snowdrifts across your career.',
    rewardCoins: 200,
    rewardXp: 250,
  },
  {
    id: 'high_scorer',
    name: 'Twilight Ace',
    description: 'Reach a best score of 10,000 points.',
    rewardCoins: 120,
    rewardXp: 150,
  },
  {
    id: 'all_fleet',
    name: 'Ultimate Fleet',
    description: 'Collect all 8 snowplow vehicles.',
    rewardCoins: 500,
    rewardXp: 600,
  },
];

export function evaluateNewAchievements(
  unlockedIds: string[],
  ctx: AchievementCheckContext,
): AchievementSpec[] {
  const already = new Set(unlockedIds);
  const newlyUnlocked: AchievementSpec[] = [];

  const checks: Record<string, boolean> = {
    first_plow: ctx.totalMissionsCompleted >= 1,
    combo_master: ctx.peakCombo >= 4,
    perfectionist: ctx.lastClearedRatio >= 0.92,
    fleet_collector: ctx.ownedVehicles.length >= 3,
    upgrade_pro:
      ctx.upgrades.blade >= 4 ||
      ctx.upgrades.engine >= 4 ||
      ctx.upgrades.heater >= 4 ||
      ctx.upgrades.magnet >= 4,
    shift_10: ctx.highestCompletedLevel >= 10,
    shift_25: ctx.highestCompletedLevel >= 25,
    snow_legend: ctx.totalSnowCleared >= 5000,
    high_scorer: ctx.bestScore >= 10000,
    all_fleet: ctx.ownedVehicles.length >= 8,
  };

  for (const spec of ACHIEVEMENTS) {
    if (!already.has(spec.id) && checks[spec.id]) {
      newlyUnlocked.push(spec);
    }
  }

  return newlyUnlocked;
}
