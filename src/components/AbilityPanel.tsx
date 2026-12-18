import React from 'react';
import { Check, Lock, Sparkles, X } from 'lucide-react';
import {
  ABILITIES,
  ABILITY_SLOT_HOTKEYS,
  getAbilityById,
  isAbilityUnlocked,
  type AbilityId,
} from '../game/abilitySystem';
import type { PlayerProfile } from '../game/progression';
import { SnowCard } from './ui/SnowControls';
import { SnowDialog } from './ui/SnowDialog';
import { SnowScrollArea } from './ui/SnowScrollArea';

interface AbilityPanelProps {
  profile: PlayerProfile;
  onToggleAbility: (abilityId: AbilityId) => void;
  onClose: () => void;
}

export const AbilityPanel: React.FC<AbilityPanelProps> = ({
  profile,
  onToggleAbility,
  onClose,
}) => {
  return (
    <SnowDialog
      open={true}
      onClose={onClose}
      title="Special Abilities"
      subtitle={`Equip up to 4 active snowplow powers · Player Lv.${profile.playerLevel}`}
      maxWidthClass="max-w-4xl"
    >
      <SnowScrollArea contentClassName="space-y-6">
        {/* Active 4-Slot Bar (No Text Truncation) */}
        <section aria-label="Active Loadout Slots">
          <h3 className="text-xs font-bold tracking-wide text-sky-200/85 mb-2.5">
            Active Loadout Slots (Keys Q · E · F · C)
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {ABILITY_SLOT_HOTKEYS.map((hk, i) => {
              const equippedId = profile.abilityLoadout[i];
              const spec = equippedId ? getAbilityById(equippedId) : null;
              return (
                <SnowCard
                  key={hk}
                  highlighted={Boolean(spec)}
                  snowCorners={false}
                  className="p-3.5 flex flex-col justify-between gap-2 min-h-[76px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-300 tabular-nums">
                      Slot [{hk}]
                    </span>
                    {spec && (
                      <button
                        type="button"
                        aria-label={`Remove ${spec.name} from slot ${hk}`}
                        onClick={() => onToggleAbility(spec.id)}
                        className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-sky-950/80 hover:bg-sky-800 text-sky-200 border border-sky-200/20 transition-colors cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <div className="text-sm font-bold text-white leading-snug">
                    {spec ? spec.name : 'Empty Slot'}
                  </div>
                </SnowCard>
              );
            })}
          </div>
        </section>

        {/* All 8 Unlockable Abilities */}
        <section aria-label="Available Abilities">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            {ABILITIES.map((ab) => {
              const unlocked = isAbilityUnlocked(ab.id, profile.playerLevel);
              const equipped = profile.abilityLoadout.includes(ab.id);

              return (
                <SnowCard
                  key={ab.id}
                  highlighted={unlocked && equipped}
                  muted={!unlocked}
                  className="p-4 pt-5 flex flex-col justify-between gap-3.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Sparkles
                          className="w-4 h-4 shrink-0"
                          style={{ color: ab.accentColor }}
                          aria-hidden="true"
                        />
                        <h3 className="font-display text-base font-bold text-white leading-snug">
                          {ab.name}
                        </h3>
                      </div>
                      <span
                        className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                          unlocked ? 'text-emerald-300' : 'text-sky-200/70'
                        }`}
                      >
                        {unlocked ? 'Unlocked' : `Req Lv.${ab.unlockLevel}`}
                      </span>
                    </div>

                    <p className="mt-1.5 text-xs text-sky-200/80 font-medium leading-relaxed">
                      {ab.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-sky-200/15">
                    <div className="text-xs font-semibold text-sky-200/75 tabular-nums">
                      {ab.durationSec}s Active · {ab.cooldownSec}s Cooldown
                    </div>

                    {unlocked ? (
                      <button
                        type="button"
                        onClick={() => onToggleAbility(ab.id)}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          equipped
                            ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                            : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                        }`}
                      >
                        {equipped && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                        <span>{equipped ? 'Equipped' : 'Equip'}</span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-300/80 whitespace-nowrap shrink-0">
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Player Lv.{ab.unlockLevel}</span>
                      </span>
                    )}
                  </div>
                </SnowCard>
              );
            })}
          </div>
        </section>
      </SnowScrollArea>
    </SnowDialog>
  );
};
