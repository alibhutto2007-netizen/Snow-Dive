import test from 'node:test';
import assert from 'node:assert/strict';
import {
  UPGRADE_SPECS,
  applyPlowSweep,
  computeTruckStats,
  generateShiftLayout,
  getComboMultiplier,
  getUpgradeCost,
  purchaseUpgrade,
  type UpgradeState,
} from './rules';

test('generateShiftLayout spawns player on clear road and creates clearable snow & golden drifts', () => {
  const layout = generateShiftLayout(1);
  assert.equal(layout.shiftName, 'Maple Lane');
  assert.ok(layout.clearableCount > 600, 'Should have substantial clearable snow');

  // Verify spawn area is completely clear of snow and obstacles
  const nearSpawn = layout.cells.filter(
    (c) => Math.hypot(c.x - layout.spawnX, c.z - layout.spawnZ) < 2.4,
  );
  assert.ok(nearSpawn.length > 0);
  for (const cell of nearSpawn) {
    assert.equal(cell.kind, 'empty');
    assert.equal(cell.cleared, true);
  }

  const goldenCount = layout.cells.filter((c) => c.kind === 'golden').length;
  assert.ok(goldenCount >= 6, 'Should guarantee at least 6 golden drifts');
  assert.ok(layout.pickups.length >= 6, 'Should spawn cocoa & star pickups');
});

test('getComboMultiplier scales smoothly through tiers up to x8', () => {
  assert.equal(getComboMultiplier(0), 1);
  assert.equal(getComboMultiplier(4), 1);
  assert.equal(getComboMultiplier(5), 2);
  assert.equal(getComboMultiplier(15), 3);
  assert.equal(getComboMultiplier(30), 4);
  assert.equal(getComboMultiplier(55), 5);
  assert.equal(getComboMultiplier(90), 8);
  assert.equal(getComboMultiplier(150), 8);
});

test('purchaseUpgrade deducts coins, increments level, and respects maxLevel', () => {
  let upgrades: UpgradeState = { blade: 1, engine: 1, heater: 1, magnet: 1 };
  const bladeSpec = UPGRADE_SPECS.find((u) => u.key === 'blade')!;
  const firstCost = getUpgradeCost(bladeSpec, 1);

  const failed = purchaseUpgrade(upgrades, firstCost - 1, 'blade');
  assert.equal(failed.purchased, false);
  assert.equal(failed.upgrades.blade, 1);

  const bought = purchaseUpgrade(upgrades, firstCost + 10, 'blade');
  assert.equal(bought.purchased, true);
  assert.equal(bought.upgrades.blade, 2);
  assert.equal(bought.coins, 10);

  upgrades = { blade: bladeSpec.maxLevel, engine: 1, heater: 1, magnet: 1 };
  const maxed = purchaseUpgrade(upgrades, 99999, 'blade');
  assert.equal(maxed.purchased, false);
});

test('computeTruckStats improves blade width, speed, melt power, and magnet radius', () => {
  const base = computeTruckStats({ blade: 1, engine: 1, heater: 1, magnet: 1 });
  const upgraded = computeTruckStats({ blade: 4, engine: 4, heater: 4, magnet: 4 });

  assert.ok(upgraded.bladeHalfWidth > base.bladeHalfWidth);
  assert.ok(upgraded.maxSpeed > base.maxSpeed);
  assert.ok(upgraded.meltPower > base.meltPower);
  assert.ok(upgraded.magnetRadius > base.magnetRadius);
  assert.ok(upgraded.coinMultiplier > base.coinMultiplier);
});

test('applyPlowSweep clears snow cells in front of blade and awards coins and score', () => {
  const layout = generateShiftLayout(1);
  const stats = computeTruckStats({ blade: 2, engine: 1, heater: 2, magnet: 1 });

  // Find a light snow cell to sweep over
  const target = layout.cells.find((c) => c.kind === 'light')!;
  assert.ok(target);

  const result = applyPlowSweep(
    layout,
    target.x,
    target.z,
    0,
    -1,
    stats,
    3,
    false,
    0.05,
  );

  assert.ok(result.newlyClearedCells.length >= 1);
  assert.equal(target.cleared, true);
  assert.ok(result.coinsEarned >= 1);
  assert.ok(result.scoreEarned >= 30);
});
