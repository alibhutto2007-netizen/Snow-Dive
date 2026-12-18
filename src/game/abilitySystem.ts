export type AbilityId =
  | 'nitro_boost'
  | 'mega_plow'
  | 'thermal_blast'
  | 'coin_magnet'
  | 'snowstorm_shield'
  | 'golden_fever'
  | 'turbo_recharge'
  | 'super_sweep';

export interface AbilitySpec {
  id: AbilityId;
  name: string;
  description: string;
  unlockLevel: number;
  durationSec: number;
  cooldownSec: number;
  accentColor: string;
}

export const ABILITIES: AbilitySpec[] = [
  {
    id: 'nitro_boost',
    name: 'Nitro Boost',
    description: '+45% top speed and free turbo surge.',
    unlockLevel: 1,
    durationSec: 5.0,
    cooldownSec: 14.0,
    accentColor: '#f87171',
  },
  {
    id: 'mega_plow',
    name: 'Mega Plow',
    description: 'Expands plow blade width by +65% for wide sweeps.',
    unlockLevel: 2,
    durationSec: 6.0,
    cooldownSec: 18.0,
    accentColor: '#fbbf24',
  },
  {
    id: 'thermal_blast',
    name: 'Thermal Blast',
    description: 'Superheats blade to melt deep drifts +220% faster.',
    unlockLevel: 4,
    durationSec: 6.0,
    cooldownSec: 19.0,
    accentColor: '#fb923c',
  },
  {
    id: 'coin_magnet',
    name: 'Coin Magnet',
    description: '+11m pickup pull radius and +35% bonus coins.',
    unlockLevel: 6,
    durationSec: 8.0,
    cooldownSec: 21.0,
    accentColor: '#38bdf8',
  },
  {
    id: 'snowstorm_shield',
    name: 'Snowstorm Shield',
    description: 'Frost barrier cuts through heavy drifts with +30% momentum.',
    unlockLevel: 9,
    durationSec: 8.0,
    cooldownSec: 22.0,
    accentColor: '#67e8f9',
  },
  {
    id: 'golden_fever',
    name: 'Golden Fever',
    description: 'Instant 2x Fever points and golden drift trail.',
    unlockLevel: 11,
    durationSec: 7.0,
    cooldownSec: 25.0,
    accentColor: '#fde047',
  },
  {
    id: 'turbo_recharge',
    name: 'Turbo Recharge',
    description: 'Refills boost tank and triples boost regeneration.',
    unlockLevel: 14,
    durationSec: 8.0,
    cooldownSec: 20.0,
    accentColor: '#34d399',
  },
  {
    id: 'super_sweep',
    name: 'Super Sweep',
    description: 'Massive clearing shockwave and holds combo streak.',
    unlockLevel: 18,
    durationSec: 5.5,
    cooldownSec: 28.0,
    accentColor: '#c084fc',
  },
];

export const ABILITY_SLOT_HOTKEYS = ['Q', 'E', 'F', 'C'] as const;
export const MAX_ABILITY_LOADOUT = 4;

export interface AbilityRuntimeSlot {
  id: AbilityId;
  hotkey: string;
  activeRemaining: number;
  cooldownRemaining: number;
  durationSec: number;
  cooldownSec: number;
}

export function getAbilityById(id: AbilityId): AbilitySpec {
  return ABILITIES.find((a) => a.id === id) ?? ABILITIES[0];
}

export function getUnlockedAbilities(playerLevel: number): AbilitySpec[] {
  return ABILITIES.filter((a) => playerLevel >= a.unlockLevel);
}

export function isAbilityUnlocked(id: AbilityId, playerLevel: number): boolean {
  return playerLevel >= getAbilityById(id).unlockLevel;
}

export function getDefaultAbilityLoadout(playerLevel: number): AbilityId[] {
  const unlocked = getUnlockedAbilities(playerLevel).map((a) => a.id);
  return unlocked.slice(0, MAX_ABILITY_LOADOUT);
}

export function sanitizeAbilityLoadout(
  loadout: AbilityId[],
  playerLevel: number,
): AbilityId[] {
  const valid: AbilityId[] = [];
  for (const id of loadout) {
    if (isAbilityUnlocked(id, playerLevel) && !valid.includes(id)) {
      valid.push(id);
    }
    if (valid.length >= MAX_ABILITY_LOADOUT) break;
  }
  // Auto-fill open loadout slots with newly unlocked abilities if player has room
  if (valid.length < MAX_ABILITY_LOADOUT) {
    for (const a of getUnlockedAbilities(playerLevel)) {
      if (!valid.includes(a.id)) {
        valid.push(a.id);
        if (valid.length >= MAX_ABILITY_LOADOUT) break;
      }
    }
  }
  return valid;
}
