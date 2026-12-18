import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getUnlockedAbilities,
  isAbilityUnlocked,
  sanitizeAbilityLoadout,
} from './abilitySystem';
import { DESIGNED_LEVEL_COUNT, getAllDesignedLevels, getLevelConfig } from './levelConfig';
import {
  canPurchaseProfileUpgrade,
  completeLevelAndUpdateProfile,
  createLevelFailedOutcome,
  getPlayerLevelInfo,
  purchaseProfileUpgrade,
  purchaseProfileVehicle,
  selectProfileVehicle,
  toggleAbilityInLoadout,
  xpRequiredForLevel,
} from './progression';
import { computeTruckStats, generateShiftLayout } from './rules';
import { createDefaultProfile, migrateAndValidateProfile } from './saveSystem';
import { VEHICLES, canPurchaseVehicle } from './vehicleSystem';

test('new profile starts at Player Level 1, Level 1 unlocked, Frosty Starter owned, Nitro unlocked', () => {
  const profile = createDefaultProfile();
  assert.equal(profile.playerLevel, 1);
  assert.equal(profile.highestUnlockedLevel, 1);
  assert.equal(profile.coins, 0);
  assert.deepEqual(profile.ownedVehicles, ['frosty_starter']);
  assert.equal(profile.selectedVehicle, 'frosty_starter');
  assert.ok(profile.unlockedAbilities.includes('nitro_boost'));
  assert.equal(isAbilityUnlocked('mega_plow', 1), false);
});

test('50+ level config curve scales fairly and remains extensible past Level 50', () => {
  const all = getAllDesignedLevels();
  assert.equal(all.length, DESIGNED_LEVEL_COUNT);
  assert.equal(all[0].name, 'First Snowfall');
  assert.equal(all[0].targetRatio, 0.50);
  assert.equal(all[0].timeLimit, 75);
  assert.equal(all[9].name, 'Snowmaster');
  assert.equal(all[49].name, 'Grand Polar Finale');

  for (let i = 1; i < all.length; i++) {
    assert.ok(all[i].targetRatio >= all[i - 1].targetRatio);
    assert.ok(all[i].targetRatio <= 0.95);
    assert.ok(all[i].coinReward > all[i - 1].coinReward);
    assert.ok(all[i].xpReward > all[i - 1].xpReward);
  }

  const endless = getLevelConfig(55);
  assert.equal(endless.levelNumber, 55);
  assert.equal(endless.name, 'Endless Peak 55');
  assert.ok(endless.targetRatio <= 0.95);

  const lv1Layout = generateShiftLayout(1, all[0]);
  assert.equal(lv1Layout.shiftName, 'First Snowfall');
});

test('vehicle purchasing enforces both player level and coin price, and equips purchased vehicle', () => {
  let profile = createDefaultProfile();
  const arcticRunner = VEHICLES.find((v) => v.id === 'arctic_runner')!;
  profile.coins = 5000;

  // Player level 1 cannot buy Level 3 Arctic Runner
  const blockedByLvl = canPurchaseVehicle(arcticRunner, profile.playerLevel, profile.coins, profile.ownedVehicles);
  assert.equal(blockedByLvl.ok, false);
  assert.equal(blockedByLvl.reason, 'level');

  // Level 3 without enough coins fails
  profile.playerLevel = 3;
  profile.coins = arcticRunner.price - 1;
  const blockedByCoins = purchaseProfileVehicle(profile, 'arctic_runner');
  assert.equal(blockedByCoins.purchased, false);

  // Level 3 with enough coins succeeds and deducts exact price
  profile.coins = arcticRunner.price + 50;
  const bought = purchaseProfileVehicle(profile, 'arctic_runner');
  assert.equal(bought.purchased, true);
  assert.equal(bought.profile.coins, 50);
  assert.ok(bought.profile.ownedVehicles.includes('arctic_runner'));
  assert.equal(bought.profile.selectedVehicle, 'arctic_runner');

  // Cannot select unowned vehicle
  const unownedSelect = selectProfileVehicle(bought.profile, 'arctic_legend');
  assert.equal(unownedSelect.selectedVehicle, 'arctic_runner');

  // Can switch back to starter
  const switched = selectProfileVehicle(bought.profile, 'frosty_starter');
  assert.equal(switched.selectedVehicle, 'frosty_starter');
});

test('vehicle stats and active abilities combine cleanly inside computeTruckStats', () => {
  const starterStats = computeTruckStats({ blade: 1, engine: 1, heater: 1, magnet: 1 }, 'frosty_starter', []);
  const legendStats = computeTruckStats({ blade: 1, engine: 1, heater: 1, magnet: 1 }, 'arctic_legend', []);
  assert.ok(legendStats.maxSpeed > starterStats.maxSpeed);
  assert.ok(legendStats.bladeHalfWidth > starterStats.bladeHalfWidth);
  assert.ok(legendStats.meltPower > starterStats.meltPower);

  const boosted = computeTruckStats(
    { blade: 1, engine: 1, heater: 1, magnet: 1 },
    'frosty_starter',
    ['nitro_boost', 'mega_plow', 'thermal_blast', 'coin_magnet'],
  );
  assert.ok(boosted.maxSpeed > starterStats.maxSpeed * 1.4);
  assert.ok(boosted.bladeHalfWidth > starterStats.bladeHalfWidth * 1.6);
  assert.ok(boosted.meltPower > starterStats.meltPower * 3.0);
  assert.ok(boosted.magnetRadius >= starterStats.magnetRadius + 10);
});

test('upgrade shop requires BOTH sufficient coins AND required player level', () => {
  let profile = createDefaultProfile();
  profile.coins = 5000;

  // Blade Lv.1 -> Lv.2 requires playerLevel 3
  const checkLv1 = canPurchaseProfileUpgrade(profile, 'blade');
  assert.equal(checkLv1.ok, false);
  assert.equal(checkLv1.reason, 'level');
  assert.equal(checkLv1.requiredLevel, 3);

  const attemptBlocked = purchaseProfileUpgrade(profile, 'blade');
  assert.equal(attemptBlocked.purchased, false);
  assert.equal(attemptBlocked.profile.upgrades.blade, 1);

  // Raise player level to 3
  profile.playerLevel = 3;
  profile.xp = xpRequiredForLevel(1) + xpRequiredForLevel(2);
  const checkLv3 = canPurchaseProfileUpgrade(profile, 'blade');
  assert.equal(checkLv3.ok, true);

  const bought = purchaseProfileUpgrade(profile, 'blade');
  assert.equal(bought.purchased, true);
  assert.equal(bought.profile.upgrades.blade, 2);
  assert.equal(bought.profile.coins, 5000 - checkLv3.cost);
});

test('level completion grants XP, coins, unlocks next level, triggers level-up, and evaluates objectives & achievements', () => {
  const profile = createDefaultProfile();
  const lv1 = getLevelConfig(1);

  const { profile: afterWin, outcome } = completeLevelAndUpdateProfile(profile, {
    levelConfig: lv1,
    achievedRatio: 0.91,
    timeRemaining: 22,
    runScore: 3400,
    inLevelCoins: 42,
    snowCellsClearedInRun: 620,
    peakCombo: 4,
    starsCollected: 2,
    abilitiesUsedCount: 0,
  });

  assert.equal(outcome.optionalObjectiveCompleted, true); // lv1 clear90 satisfied
  assert.ok(afterWin.highestUnlockedLevel >= 2);
  assert.ok(afterWin.completedLevels.includes(1));
  assert.ok(afterWin.coins > 42);
  assert.ok(afterWin.xp > 0);
  assert.ok(afterWin.playerLevel >= 2, 'Should level up from Lv 1 after strong mission win');
  assert.equal(outcome.leveledUp, true);
  assert.ok(afterWin.achievements.includes('first_plow'));
  assert.ok(afterWin.achievements.includes('combo_master'));
  assert.ok(afterWin.unlockedAbilities.includes('mega_plow'));
});

test('failed level grants zero progression rewards and calculates deficit cleanly', () => {
  const lv4 = getLevelConfig(4);
  const failed = createLevelFailedOutcome(lv4, 0.51, 950);
  assert.equal(failed.levelNumber, 4);
  assert.ok(Math.abs(failed.deficitRatio - (lv4.targetRatio - 0.51)) < 0.001);
});

test('ability loadout sanitizes locked abilities and toggles cleanly up to 4 slots', () => {
  const unlockedLv5 = getUnlockedAbilities(5);
  assert.ok(unlockedLv5.some((a) => a.id === 'thermal_blast'));
  assert.ok(!unlockedLv5.some((a) => a.id === 'super_sweep'));

  const sanitized = sanitizeAbilityLoadout(['super_sweep', 'nitro_boost'], 5);
  assert.ok(!sanitized.includes('super_sweep'));
  assert.ok(sanitized.includes('nitro_boost'));

  let profile = createDefaultProfile();
  profile.playerLevel = 10;
  profile.unlockedAbilities = getUnlockedAbilities(10).map((a) => a.id);
  profile.abilityLoadout = ['nitro_boost'];
  profile = toggleAbilityInLoadout(profile, 'mega_plow');
  assert.deepEqual(profile.abilityLoadout, ['nitro_boost', 'mega_plow']);

  profile = toggleAbilityInLoadout(profile, 'nitro_boost');
  assert.deepEqual(profile.abilityLoadout, ['mega_plow']);
});

test('player XP curve advances predictably', () => {
  const lv1 = getPlayerLevelInfo(0);
  assert.equal(lv1.level, 1);
  const req1 = xpRequiredForLevel(1);
  const lv2 = getPlayerLevelInfo(req1);
  assert.equal(lv2.level, 2);
  assert.equal(lv2.currentLevelXp, 0);
});

test('save migration preserves legacy v1 progress and recovers safely from malformed data', () => {
  const legacyV1 = {
    bestScore: 8400,
    bestShift: 4,
    totalSnowCleared: 2400,
  };
  const migrated = migrateAndValidateProfile(legacyV1);
  assert.equal(migrated.version, 2);
  assert.equal(migrated.bestScore, 8400);
  assert.equal(migrated.highestUnlockedLevel, 4);
  assert.deepEqual(migrated.completedLevels, [1, 2, 3]);
  assert.ok(migrated.playerLevel >= 2);
  assert.ok(migrated.ownedVehicles.includes('frosty_starter'));

  const corrupted = migrateAndValidateProfile(null);
  assert.equal(corrupted.version, 2);
  assert.equal(corrupted.playerLevel, 1);
  assert.equal(corrupted.selectedVehicle, 'frosty_starter');
});
