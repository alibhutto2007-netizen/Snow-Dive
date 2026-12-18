export type VehicleId =
  | 'frosty_starter'
  | 'arctic_runner'
  | 'blizzard_beast'
  | 'glacier_x'
  | 'thunder_plow'
  | 'snow_titan'
  | 'ice_phantom'
  | 'arctic_legend';

export type VehicleChassisStyle =
  | 'pickup'
  | 'rally'
  | 'bull'
  | 'halftrack'
  | 'interceptor'
  | 'dozer'
  | 'aero'
  | 'royal';

export interface VehicleSpec {
  id: VehicleId;
  name: string;
  description: string;
  price: number;
  requiredPlayerLevel: number;
  chassisStyle: VehicleChassisStyle;
  primaryColor: number;
  accentColor: number;
  bladeColor: number;
  maxSpeed: number;
  accel: number;
  bladeHalfWidth: number;
  meltPower: number;
  magnetRadius: number;
  boostCapacity: number;
  boostRechargeRate: number;
}

export const VEHICLES: VehicleSpec[] = [
  {
    id: 'frosty_starter',
    name: 'Frosty Starter',
    description: 'Reliable neighborhood red snowplow with balanced handling.',
    price: 0,
    requiredPlayerLevel: 1,
    chassisStyle: 'pickup',
    primaryColor: 0xd94436,
    accentColor: 0x8f5936,
    bladeColor: 0xf59e0b,
    maxSpeed: 11.2,
    accel: 24,
    bladeHalfWidth: 1.5,
    meltPower: 1.05,
    magnetRadius: 2.8,
    boostCapacity: 100,
    boostRechargeRate: 24,
  },
  {
    id: 'arctic_runner',
    name: 'Arctic Runner',
    description: 'Agile cobalt rally snowcat built for fast street sweeps.',
    price: 160,
    requiredPlayerLevel: 3,
    chassisStyle: 'rally',
    primaryColor: 0x2563eb,
    accentColor: 0x93c5fd,
    bladeColor: 0xfbbf24,
    maxSpeed: 13.4,
    accel: 30,
    bladeHalfWidth: 1.62,
    meltPower: 1.15,
    magnetRadius: 3.2,
    boostCapacity: 120,
    boostRechargeRate: 28,
  },
  {
    id: 'blizzard_beast',
    name: 'Blizzard Beast',
    description: 'Heavy-framed industrial bull-plow with an extra-wide V-scoop.',
    price: 320,
    requiredPlayerLevel: 5,
    chassisStyle: 'bull',
    primaryColor: 0xea580c,
    accentColor: 0x334155,
    bladeColor: 0xfde047,
    maxSpeed: 12.2,
    accel: 25,
    bladeHalfWidth: 2.05,
    meltPower: 1.4,
    magnetRadius: 3.4,
    boostCapacity: 115,
    boostRechargeRate: 26,
  },
  {
    id: 'glacier_x',
    name: 'Glacier X',
    description: 'Armored frost-cyan halftrack tuned for crushing deep drifts.',
    price: 540,
    requiredPlayerLevel: 8,
    chassisStyle: 'halftrack',
    primaryColor: 0x0891b2,
    accentColor: 0xe0f2fe,
    bladeColor: 0xfb923c,
    maxSpeed: 13.0,
    accel: 28,
    bladeHalfWidth: 1.95,
    meltPower: 1.95,
    magnetRadius: 3.8,
    boostCapacity: 130,
    boostRechargeRate: 30,
  },
  {
    id: 'thunder_plow',
    name: 'Thunder Plow',
    description: 'Twin-turbine interceptor with blistering speed and boost reserves.',
    price: 820,
    requiredPlayerLevel: 12,
    chassisStyle: 'interceptor',
    primaryColor: 0xbe123c,
    accentColor: 0xfde047,
    bladeColor: 0xf59e0b,
    maxSpeed: 15.2,
    accel: 35,
    bladeHalfWidth: 2.0,
    meltPower: 1.75,
    magnetRadius: 4.2,
    boostCapacity: 155,
    boostRechargeRate: 36,
  },
  {
    id: 'snow_titan',
    name: 'Snow Titan',
    description: 'Colossal alpine dozer that swallows wide boulevards in one pass.',
    price: 1200,
    requiredPlayerLevel: 16,
    chassisStyle: 'dozer',
    primaryColor: 0x059669,
    accentColor: 0xa7f3d0,
    bladeColor: 0xfbbf24,
    maxSpeed: 13.8,
    accel: 29,
    bladeHalfWidth: 2.45,
    meltPower: 2.35,
    magnetRadius: 4.6,
    boostCapacity: 145,
    boostRechargeRate: 32,
  },
  {
    id: 'ice_phantom',
    name: 'Ice Phantom',
    description: 'Sleek violet aero-plow with magnetic stabilizers and silent glide.',
    price: 1750,
    requiredPlayerLevel: 22,
    chassisStyle: 'aero',
    primaryColor: 0x7c3aed,
    accentColor: 0x38bdf8,
    bladeColor: 0xe0f2fe,
    maxSpeed: 15.8,
    accel: 36,
    bladeHalfWidth: 2.35,
    meltPower: 2.45,
    magnetRadius: 5.8,
    boostCapacity: 170,
    boostRechargeRate: 40,
  },
  {
    id: 'arctic_legend',
    name: 'Arctic Legend',
    description: 'Royal gold-and-obsidian flagship engineered to conquer any storm.',
    price: 2600,
    requiredPlayerLevel: 30,
    chassisStyle: 'royal',
    primaryColor: 0xf59e0b,
    accentColor: 0x1e293b,
    bladeColor: 0xfef08a,
    maxSpeed: 16.8,
    accel: 40,
    bladeHalfWidth: 2.65,
    meltPower: 2.85,
    magnetRadius: 6.4,
    boostCapacity: 190,
    boostRechargeRate: 46,
  },
];

export const DEFAULT_VEHICLE_ID: VehicleId = 'frosty_starter';

export function getVehicleById(id: string | undefined | null): VehicleSpec {
  return VEHICLES.find((v) => v.id === id) ?? VEHICLES[0];
}

export function isVehicleUnlocked(vehicle: VehicleSpec, playerLevel: number): boolean {
  return playerLevel >= vehicle.requiredPlayerLevel;
}

export function canPurchaseVehicle(
  vehicle: VehicleSpec,
  playerLevel: number,
  coins: number,
  ownedVehicles: VehicleId[],
): { ok: boolean; reason?: 'owned' | 'level' | 'coins' } {
  if (ownedVehicles.includes(vehicle.id)) {
    return { ok: false, reason: 'owned' };
  }
  if (playerLevel < vehicle.requiredPlayerLevel) {
    return { ok: false, reason: 'level' };
  }
  if (coins < vehicle.price) {
    return { ok: false, reason: 'coins' };
  }
  return { ok: true };
}
