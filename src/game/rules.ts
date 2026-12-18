import type { AbilityId, AbilityRuntimeSlot } from './abilitySystem';
import { getLevelConfig, type DifficultyTier, type LevelConfig } from './levelConfig';
import { DEFAULT_VEHICLE_ID, getVehicleById, type VehicleId } from './vehicleSystem';

export type GamePhase =
  | 'title'
  | 'playing'
  | 'paused'
  | 'level_complete'
  | 'level_failed'
  | 'gameover';
export type GameMode = 'arcade' | 'zen';
export type UpgradeKey = 'blade' | 'engine' | 'heater' | 'magnet';
export type SnowCellKind = 'empty' | 'light' | 'deep' | 'golden' | 'obstacle';
export type PickupKind = 'cocoa' | 'star';

export interface UpgradeState {
  blade: number;
  engine: number;
  heater: number;
  magnet: number;
}

export interface UpgradeSpec {
  key: UpgradeKey;
  hotkey: string;
  name: string;
  shortEffect: string;
  baseCost: number;
  costGrowth: number;
  maxLevel: number;
  accentColor: string;
}

export const UPGRADE_SPECS: UpgradeSpec[] = [
  {
    key: 'blade',
    hotkey: '1',
    name: 'Wide Blade',
    shortEffect: '+Blade Width',
    baseCost: 30,
    costGrowth: 1.65,
    maxLevel: 6,
    accentColor: '#f59e0b',
  },
  {
    key: 'engine',
    hotkey: '2',
    name: 'Turbo V8',
    shortEffect: '+Speed & Boost',
    baseCost: 35,
    costGrowth: 1.65,
    maxLevel: 6,
    accentColor: '#ef4444',
  },
  {
    key: 'heater',
    hotkey: '3',
    name: 'Heated Edge',
    shortEffect: '+Melt Deep Snow',
    baseCost: 40,
    costGrowth: 1.7,
    maxLevel: 6,
    accentColor: '#fb923c',
  },
  {
    key: 'magnet',
    hotkey: '4',
    name: 'Coin Beacon',
    shortEffect: '+Magnet & Value',
    baseCost: 45,
    costGrowth: 1.75,
    maxLevel: 6,
    accentColor: '#38bdf8',
  },
];

export const GRID_SIZE = 32;
export const CELL_SIZE = 1.45;
export const HALF_WORLD = (GRID_SIZE * CELL_SIZE) / 2;
export const SHIFT_CLEAR_TARGET = 0.85;
export const INITIAL_ARCADE_TIME = 75;
export const SHIFT_BONUS_TIME = 35;
export const COMBO_WINDOW_SEC = 2.6;
export const FEVER_DURATION_SEC = 6.5;

export const SHIFT_NAMES = [
  'Maple Lane',
  'Pinewood Plaza',
  'Cocoa Market',
  'Lantern Square',
  'Summit Loop',
  'Starlight Ridge',
];

export interface SnowCell {
  index: number;
  gx: number;
  gz: number;
  x: number;
  z: number;
  kind: SnowCellKind;
  amount: number;
  maxAmount: number;
  cleared: boolean;
  visualScale: number;
}

export interface BuildingFootprint {
  x: number;
  z: number;
  width: number;
  depth: number;
  variant: 'cabin' | 'bakery' | 'lodge';
  rotationY: number;
}

export interface TreeProp {
  x: number;
  z: number;
  scale: number;
  tint: number;
}

export interface LampProp {
  x: number;
  z: number;
}

export interface PickupEntity {
  id: number;
  kind: PickupKind;
  x: number;
  z: number;
  collected: boolean;
  revealed: boolean;
  bobPhase: number;
}

export interface ShiftLayout {
  shiftIndex: number;
  shiftName: string;
  cells: SnowCell[];
  totalSnowUnits: number;
  clearableCount: number;
  buildings: BuildingFootprint[];
  trees: TreeProp[];
  lamps: LampProp[];
  pickups: PickupEntity[];
  spawnX: number;
  spawnZ: number;
  spawnYaw: number;
}

export interface TruckStats {
  bladeHalfWidth: number;
  bladeForwardReach: number;
  maxSpeed: number;
  accel: number;
  meltPower: number;
  magnetRadius: number;
  coinMultiplier: number;
  boostCapacity: number;
  boostRechargeRate: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  mode: GameMode;
  shiftIndex: number;
  shiftName: string;
  levelNumber: number;
  levelName: string;
  difficultyTier: DifficultyTier;
  score: number;
  bestScore: number;
  coins: number;
  inLevelCoins: number;
  clearedCount: number;
  clearableCount: number;
  clearRatio: number;
  targetRatio: number;
  timeRemaining: number;
  comboCount: number;
  comboMultiplier: number;
  comboTimerRatio: number;
  peakCombo: number;
  feverRatio: number;
  isFever: boolean;
  boostRatio: number;
  upgrades: UpgradeState;
  muted: boolean;
  outcome: 'none' | 'gameover' | 'level_complete' | 'level_failed';
  shiftsCompleted: number;
  playerLevel: number;
  playerXp: number;
  currentLevelXp: number;
  xpForNextLevel: number;
  xpProgressRatio: number;
  selectedVehicleId: VehicleId;
  abilitySlots: AbilityRuntimeSlot[];
  starsCollected: number;
  abilitiesUsedCount: number;
  optionalObjectiveLabel: string;
  optionalObjectiveDone: boolean;
  highestUnlockedLevel: number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getShiftName(shiftIndex: number): string {
  const idx = Math.max(0, shiftIndex - 1);
  if (idx < SHIFT_NAMES.length) {
    return SHIFT_NAMES[idx];
  }
  return `Alpine District ${shiftIndex}`;
}

export function getUpgradeCost(spec: UpgradeSpec, currentLevel: number): number {
  if (currentLevel >= spec.maxLevel) return Infinity;
  return Math.round((spec.baseCost * Math.pow(spec.costGrowth, currentLevel - 1)) / 5) * 5;
}

export function canPurchaseUpgrade(
  upgrades: UpgradeState,
  coins: number,
  key: UpgradeKey,
): boolean {
  const spec = UPGRADE_SPECS.find((u) => u.key === key);
  if (!spec) return false;
  const lvl = upgrades[key];
  if (lvl >= spec.maxLevel) return false;
  return coins >= getUpgradeCost(spec, lvl);
}

export function purchaseUpgrade(
  upgrades: UpgradeState,
  coins: number,
  key: UpgradeKey,
): { upgrades: UpgradeState; coins: number; purchased: boolean } {
  const spec = UPGRADE_SPECS.find((u) => u.key === key);
  if (!spec) return { upgrades, coins, purchased: false };
  const lvl = upgrades[key];
  const cost = getUpgradeCost(spec, lvl);
  if (lvl >= spec.maxLevel || coins < cost) {
    return { upgrades, coins, purchased: false };
  }
  return {
    upgrades: {
      ...upgrades,
      [key]: lvl + 1,
    },
    coins: coins - cost,
    purchased: true,
  };
}

export function computeTruckStats(
  upgrades: UpgradeState,
  vehicleId: VehicleId = DEFAULT_VEHICLE_ID,
  activeAbilities: readonly AbilityId[] = [],
): TruckStats {
  const vehicle = getVehicleById(vehicleId);
  const bladeLvl = Math.max(1, upgrades.blade);
  const engineLvl = Math.max(1, upgrades.engine);
  const heaterLvl = Math.max(1, upgrades.heater);
  const magnetLvl = Math.max(1, upgrades.magnet);

  const hasNitro = activeAbilities.includes('nitro_boost');
  const hasMegaPlow = activeAbilities.includes('mega_plow');
  const hasThermal = activeAbilities.includes('thermal_blast');
  const hasCoinMagnet = activeAbilities.includes('coin_magnet');
  const hasShield = activeAbilities.includes('snowstorm_shield');
  const hasTurboRecharge = activeAbilities.includes('turbo_recharge');
  const hasSuperSweep = activeAbilities.includes('super_sweep');

  const baseHalfWidth = vehicle.bladeHalfWidth + (bladeLvl - 1) * 0.36;
  const bladeHalfWidth =
    baseHalfWidth * (hasMegaPlow ? 1.65 : 1) + (hasSuperSweep ? 0.55 : 0);

  return {
    bladeHalfWidth,
    bladeForwardReach:
      1.55 +
      (bladeLvl - 1) * 0.14 +
      (heaterLvl - 1) * 0.08 +
      (hasMegaPlow ? 0.35 : 0) +
      (hasSuperSweep ? 0.25 : 0),
    maxSpeed:
      (vehicle.maxSpeed + (engineLvl - 1) * 1.45) *
      (hasNitro ? 1.45 : 1) *
      (hasShield ? 1.3 : 1),
    accel: (vehicle.accel + (engineLvl - 1) * 4.5) * (hasNitro ? 1.35 : 1),
    meltPower:
      (vehicle.meltPower + (heaterLvl - 1) * 0.55) *
      (hasThermal ? 3.2 : 1) *
      (hasShield ? 1.45 : 1) *
      (hasSuperSweep ? 1.6 : 1),
    magnetRadius: vehicle.magnetRadius + (magnetLvl - 1) * 1.65 + (hasCoinMagnet ? 11.0 : 0),
    coinMultiplier: (1 + (magnetLvl - 1) * 0.25) * (hasCoinMagnet ? 1.35 : 1),
    boostCapacity: vehicle.boostCapacity + (engineLvl - 1) * 18,
    boostRechargeRate:
      (vehicle.boostRechargeRate + (engineLvl - 1) * 5) * (hasTurboRecharge ? 3.0 : 1),
  };
}

export function getComboMultiplier(comboCount: number): number {
  if (comboCount >= 90) return 8;
  if (comboCount >= 55) return 5;
  if (comboCount >= 30) return 4;
  if (comboCount >= 15) return 3;
  if (comboCount >= 5) return 2;
  return 1;
}

export function gridToWorld(gx: number, gz: number): { x: number; z: number } {
  return {
    x: (gx - GRID_SIZE / 2 + 0.5) * CELL_SIZE,
    z: (gz - GRID_SIZE / 2 + 0.5) * CELL_SIZE,
  };
}

export function worldToGrid(x: number, z: number): { gx: number; gz: number } {
  return {
    gx: Math.floor(x / CELL_SIZE + GRID_SIZE / 2),
    gz: Math.floor(z / CELL_SIZE + GRID_SIZE / 2),
  };
}

export function generateShiftLayout(
  shiftIndex: number,
  levelConfig?: LevelConfig,
): ShiftLayout {
  const cfg = levelConfig ?? getLevelConfig(shiftIndex);
  const rng = mulberry32(shiftIndex * 9973 + 1337);
  const cells: SnowCell[] = [];

  // Cozy village buildings placed in scenic courtyard pockets visible in the isometric camera
  const buildingCandidates: BuildingFootprint[] = [
    { x: -11.5, z: -10.5, width: 5.4, depth: 4.8, variant: 'cabin', rotationY: 0.14 },
    { x: 11.5, z: -10.5, width: 5.8, depth: 5.0, variant: 'lodge', rotationY: -0.2 },
    { x: -12.0, z: 11.0, width: 5.4, depth: 4.6, variant: 'bakery', rotationY: Math.PI * 0.48 },
    { x: 11.5, z: 11.5, width: 5.2, depth: 4.8, variant: 'cabin', rotationY: -Math.PI * 0.42 },
  ];

  // Add a central-offset cozy kiosk on shift >= 2, never blocking spawn at (0, 6)
  if (shiftIndex >= 2) {
    buildingCandidates.push({
      x: shiftIndex % 2 === 0 ? -7.5 : 7.5,
      z: -4.5,
      width: 3.8,
      depth: 3.6,
      variant: 'bakery',
      rotationY: shiftIndex % 2 === 0 ? 0.3 : -0.3,
    });
  }

  const trees: TreeProp[] = [
    { x: -16.5, z: -3.0, scale: 1.15, tint: 0.2 },
    { x: -16.5, z: 4.5, scale: 0.95, tint: 0.6 },
    { x: 16.5, z: -2.5, scale: 1.2, tint: 0.4 },
    { x: 16.0, z: 5.5, scale: 1.0, tint: 0.8 },
    { x: -4.0, z: -16.5, scale: 1.25, tint: 0.3 },
    { x: 4.5, z: -16.5, scale: 1.1, tint: 0.7 },
  ];
  const lamps: LampProp[] = [
    { x: -6.2, z: 5.8 },
    { x: 6.2, z: 5.8 },
    { x: -6.2, z: -5.8 },
    { x: 6.2, z: -5.8 },
  ];

  // Place perimeter frosted pines around the village border
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2 + rng() * 0.2;
    const radius = HALF_WORLD + 2.2 + rng() * 7.5;
    trees.push({
      x: Math.cos(angle) * radius,
      z: Math.sin(angle) * radius,
      scale: 0.95 + rng() * 0.55,
      tint: rng(),
    });
  }

  const spawnX = 0;
  const spawnZ = 7.5;
  const spawnYaw = Math.PI; // Facing -Z (north into the main snow plaza)

  const isInsideBuilding = (wx: number, wz: number, pad = 0.85): boolean => {
    for (const b of buildingCandidates) {
      if (
        Math.abs(wx - b.x) <= b.width * 0.5 + pad &&
        Math.abs(wz - b.z) <= b.depth * 0.5 + pad
      ) {
        return true;
      }
    }
    for (const l of lamps) {
      if (Math.hypot(wx - l.x, wz - l.z) < 1.15) return true;
    }
    return false;
  };

  let clearableCount = 0;
  let totalSnowUnits = 0;
  const deepCandidates: SnowCell[] = [];
  const goldenCandidates: SnowCell[] = [];

  const deepDensity = levelConfig
    ? cfg.deepDensity
    : Math.min(0.32, 0.14 + (shiftIndex - 1) * 0.04);
  const driftPhaseA = rng() * Math.PI * 2;
  const driftPhaseB = rng() * Math.PI * 2;

  for (let gz = 0; gz < GRID_SIZE; gz++) {
    for (let gx = 0; gx < GRID_SIZE; gx++) {
      const idx = gz * GRID_SIZE + gx;
      const { x, z } = gridToWorld(gx, gz);
      const distFromSpawn = Math.hypot(x - spawnX, z - spawnZ);
      const inClearCorridor = Math.abs(x - spawnX) < 2.2 && z <= spawnZ + 2.2 && z >= spawnZ - 3.6;

      let kind: SnowCellKind = 'light';
      let amount = 1.0;

      if (isInsideBuilding(x, z)) {
        kind = 'obstacle';
        amount = 0;
      } else if (distFromSpawn < 2.8 || inClearCorridor) {
        // Clear starting bay facing open lane
        kind = 'empty';
        amount = 0;
      } else {
        // Organic snowdrift waves across the town
        const wave =
          Math.sin(x * 0.22 + driftPhaseA) * Math.cos(z * 0.21 + driftPhaseB) +
          0.35 * Math.sin((x + z) * 0.35);

        if (wave > 0.78 - deepDensity) {
          kind = 'deep';
          amount = 2.1;
        } else if (rng() < 0.032) {
          kind = 'golden';
          amount = 1.5;
        } else {
          kind = 'light';
          amount = 1.0;
        }
      }

      const cleared = kind === 'empty' || kind === 'obstacle';
      if (!cleared) {
        clearableCount++;
        totalSnowUnits += amount;
      }

      const cell: SnowCell = {
        index: idx,
        gx,
        gz,
        x,
        z,
        kind,
        amount,
        maxAmount: amount,
        cleared,
        visualScale: cleared ? 0 : 1,
      };
      cells.push(cell);

      if (kind === 'deep') deepCandidates.push(cell);
      if (kind === 'golden') goldenCandidates.push(cell);
    }
  }

  // Ensure at least target golden drifts per level/shift for exciting combo bursts
  const minGolden = Math.max(6, cfg.goldenCount);
  if (goldenCandidates.length < minGolden) {
    for (const c of cells) {
      if (c.kind === 'light' && Math.hypot(c.x - spawnX, c.z - spawnZ) > 6) {
        if (rng() < 0.032) {
          c.kind = 'golden';
          c.amount = 1.5;
          c.maxAmount = 1.5;
          goldenCandidates.push(c);
          if (goldenCandidates.length >= minGolden + 2) break;
        }
      }
    }
  }

  // Spawn collectible Hot Cocoa Mugs & Golden Stars across the map
  const pickups: PickupEntity[] = [];
  let nextPickupId = 1;
  const openCells = cells.filter(
    (c) => !c.cleared && Math.hypot(c.x - spawnX, c.z - spawnZ) > 5.5,
  );
  const targetCocoa = 4 + Math.min(3, shiftIndex);
  const targetStars = 5 + Math.min(4, shiftIndex);

  for (let i = 0; i < targetCocoa + targetStars && openCells.length > 0; i++) {
    const pickIdx = Math.floor(rng() * openCells.length);
    const chosen = openCells.splice(pickIdx, 1)[0];
    pickups.push({
      id: nextPickupId++,
      kind: i < targetCocoa ? 'cocoa' : 'star',
      x: chosen.x,
      z: chosen.z,
      collected: false,
      revealed: true,
      bobPhase: rng() * Math.PI * 2,
    });
  }

  return {
    shiftIndex,
    shiftName: levelConfig ? levelConfig.name : getShiftName(shiftIndex),
    cells,
    totalSnowUnits,
    clearableCount,
    buildings: buildingCandidates,
    trees,
    lamps,
    pickups,
    spawnX,
    spawnZ,
    spawnYaw,
  };
}

export interface PlowSweepResult {
  newlyClearedCells: SnowCell[];
  snowAmountScooped: number;
  coinsEarned: number;
  scoreEarned: number;
  hitGoldenDrift: boolean;
}

export function applyPlowSweep(
  layout: ShiftLayout,
  bladeX: number,
  bladeZ: number,
  forwardX: number,
  forwardZ: number,
  stats: TruckStats,
  comboMultiplier: number,
  isFever: boolean,
  dt: number,
): PlowSweepResult {
  const rightX = -forwardZ;
  const rightZ = forwardX;
  const radius = stats.bladeHalfWidth + 0.9;

  const minGx = Math.max(0, Math.floor((bladeX - radius) / CELL_SIZE + GRID_SIZE / 2));
  const maxGx = Math.min(GRID_SIZE - 1, Math.floor((bladeX + radius) / CELL_SIZE + GRID_SIZE / 2));
  const minGz = Math.max(0, Math.floor((bladeZ - radius) / CELL_SIZE + GRID_SIZE / 2));
  const maxGz = Math.min(GRID_SIZE - 1, Math.floor((bladeZ + radius) / CELL_SIZE + GRID_SIZE / 2));

  const newlyClearedCells: SnowCell[] = [];
  let snowAmountScooped = 0;
  let coinsEarned = 0;
  let scoreEarned = 0;
  let hitGoldenDrift = false;

  const meltDamage = stats.meltPower * (isFever ? 3.5 : 1.0) * Math.max(0.5, dt * 16);

  for (let gz = minGz; gz <= maxGz; gz++) {
    for (let gx = minGx; gx <= maxGx; gx++) {
      const cell = layout.cells[gz * GRID_SIZE + gx];
      if (!cell || cell.cleared || cell.kind === 'obstacle') continue;

      const dx = cell.x - bladeX;
      const dz = cell.z - bladeZ;
      const sideDist = Math.abs(dx * rightX + dz * rightZ);
      const fwdDist = Math.abs(dx * forwardX + dz * forwardZ);

      if (sideDist <= stats.bladeHalfWidth && fwdDist <= 1.25) {
        const before = cell.amount;
        const dmg = cell.kind === 'light' ? cell.amount : meltDamage;
        cell.amount = Math.max(0, cell.amount - dmg);
        const delta = before - cell.amount;
        snowAmountScooped += delta;

        if (cell.amount <= 0.01) {
          cell.amount = 0;
          cell.cleared = true;
          newlyClearedCells.push(cell);

          const baseCoins = cell.kind === 'golden' ? 12 : cell.kind === 'deep' ? 4 : 2;
          const baseScore = cell.kind === 'golden' ? 85 : cell.kind === 'deep' ? 30 : 12;
          const feverBonus = isFever ? 2 : 1;

          coinsEarned += Math.round(baseCoins * stats.coinMultiplier);
          scoreEarned += Math.round(baseScore * comboMultiplier * feverBonus);

          if (cell.kind === 'golden') {
            hitGoldenDrift = true;
          }
        }
      }
    }
  }

  return {
    newlyClearedCells,
    snowAmountScooped,
    coinsEarned,
    scoreEarned,
    hitGoldenDrift,
  };
}
