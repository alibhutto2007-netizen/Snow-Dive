import React from 'react';
import { Coins, Flame, Magnet, ShieldAlert, Zap } from 'lucide-react';
import {
  canPurchaseProfileUpgrade,
  type PlayerProfile,
} from '../game/progression';
import { UPGRADE_SPECS, type UpgradeKey } from '../game/rules';
import { SnowCard, SnowProgress } from './ui/SnowControls';
import { SnowDialog } from './ui/SnowDialog';
import { SnowScrollArea } from './ui/SnowScrollArea';

interface UpgradeShopProps {
  profile: PlayerProfile;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onClose: () => void;
}

function UpgradeCategoryIcon({ kind }: { kind: UpgradeKey }) {
  switch (kind) {
    case 'blade':
      return <ShieldAlert className="w-4 h-4 text-amber-300" aria-hidden="true" />;
    case 'engine':
      return <Zap className="w-4 h-4 text-rose-300" aria-hidden="true" />;
    case 'heater':
      return <Flame className="w-4 h-4 text-orange-300" aria-hidden="true" />;
    case 'magnet':
      return <Magnet className="w-4 h-4 text-sky-300" aria-hidden="true" />;
  }
}

export const UpgradeShop: React.FC<UpgradeShopProps> = ({
  profile,
  onBuyUpgrade,
  onClose,
}) => {
  return (
    <SnowDialog
      open={true}
      onClose={onClose}
      title="Plow Upgrades"
      subtitle={`Permanent fleet upgrades · Player Lv.${profile.playerLevel}`}
      maxWidthClass="max-w-3xl"
      headerRight={
        <div className="flex items-center gap-1.5 text-sm font-bold text-amber-300 tabular-nums pr-1">
          <Coins className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{profile.coins.toLocaleString()}</span>
        </div>
      }
    >
      <SnowScrollArea>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          {UPGRADE_SPECS.map((spec) => {
            const tier = profile.upgrades[spec.key];
            const isMax = tier >= spec.maxLevel;
            const check = canPurchaseProfileUpgrade(profile, spec.key);

            return (
              <SnowCard
                key={spec.key}
                highlighted={check.ok}
                className="p-4 pt-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <UpgradeCategoryIcon kind={spec.key} />
                      <h3 className="font-display text-lg font-bold text-white truncate">
                        {spec.name}
                      </h3>
                    </div>
                    <span className="text-xs font-semibold text-sky-200 tabular-nums whitespace-nowrap shrink-0">
                      Tier {tier} / {spec.maxLevel}
                    </span>
                  </div>

                  <p className="mt-1.5 text-xs font-medium text-sky-200/80">
                    {spec.shortEffect} · Hotkey [{spec.hotkey}]
                  </p>

                  <div className="mt-3.5 space-y-2">
                    <SnowProgress
                      value={tier}
                      max={spec.maxLevel}
                      ariaLabel={`${spec.name} tier progress`}
                      barClassName={
                        isMax
                          ? 'bg-gradient-to-r from-emerald-300 to-teal-200'
                          : 'bg-gradient-to-r from-amber-300 to-yellow-200'
                      }
                    />
                  </div>
                </div>

                <div>
                  {isMax ? (
                    <button
                      type="button"
                      disabled
                      className="w-full py-2.5 px-4 rounded-xl bg-emerald-950/60 border border-emerald-300/30 text-emerald-200 font-bold text-xs cursor-default"
                    >
                      Maximum Tier Reached
                    </button>
                  ) : check.ok ? (
                    <button
                      type="button"
                      onClick={() => onBuyUpgrade(spec.key)}
                      className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 active:translate-y-0.5 text-slate-950 font-extrabold text-xs shadow-[0_3px_0_#b45309] transition-colors cursor-pointer tabular-nums"
                    >
                      Upgrade to Tier {tier + 1} · {check.cost} Coins
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="w-full py-2.5 px-4 rounded-xl bg-[#0b1628]/80 border border-sky-200/15 text-sky-200/70 font-semibold text-xs cursor-not-allowed tabular-nums"
                    >
                      {check.reason === 'level'
                        ? `Requires Player Lv.${check.requiredLevel} · ${check.cost} Coins`
                        : `Need ${check.cost - profile.coins} more coins (${check.cost} total)`}
                    </button>
                  )}
                </div>
              </SnowCard>
            );
          })}
        </div>
      </SnowScrollArea>
    </SnowDialog>
  );
};
