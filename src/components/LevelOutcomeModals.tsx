import React from 'react';
import { CheckCircle2, Sparkles } from 'lucide-react';
import {
  getPlayerLevelInfo,
  type LevelCompleteOutcome,
  type LevelFailedOutcome,
  type PlayerProfile,
} from '../game/progression';
import { SnowCard, SnowProgress } from './ui/SnowControls';
import { SnowDialog } from './ui/SnowDialog';

interface LevelCompleteModalProps {
  outcome: LevelCompleteOutcome;
  profile: PlayerProfile;
  onPlayNext: (nextLevel: number) => void;
  onReplay: (level: number) => void;
  onOpenLevels: () => void;
  onOpenUpgrades: () => void;
  onOpenGarage: () => void;
  onReturnTitle: () => void;
}

export const LevelCompleteModal: React.FC<LevelCompleteModalProps> = ({
  outcome,
  profile,
  onPlayNext,
  onReplay,
  onOpenLevels,
  onOpenUpgrades,
  onOpenGarage,
  onReturnTitle,
}) => {
  const lvlInfo = getPlayerLevelInfo(profile.xp);
  const nextLevel = outcome.levelNumber + 1;

  return (
    <SnowDialog
      open={true}
      title={outcome.levelName}
      subtitle={`Level ${outcome.levelNumber} Cleared`}
      maxWidthClass="max-w-lg"
      zIndexClass="z-20"
    >
      <div className="p-5 sm:p-6 space-y-4 overflow-y-auto snow-scrollbar">
        {outcome.leveledUp && (
          <div className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs tracking-wide shadow-sm">
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Player Rank Up: Lv.{outcome.previousPlayerLevel} → Lv.{outcome.newPlayerLevel}
            </span>
          </div>
        )}

        {/* Core Clear Metrics */}
        <SnowCard snowCorners={false} className="p-4 grid grid-cols-3 gap-2 text-center tabular-nums">
          <div>
            <div className="text-xs font-medium text-sky-200/70">Cleared</div>
            <div className="mt-0.5 font-display text-xl font-bold text-emerald-300">
              {Math.round(outcome.achievedRatio * 100)}%
            </div>
            <div className="text-[11px] text-sky-200/65">
              Target {Math.round(outcome.targetRatio * 100)}%
            </div>
          </div>
          <div className="border-x border-sky-200/15 px-1">
            <div className="text-xs font-medium text-sky-200/70">Time Left</div>
            <div className="mt-0.5 font-display text-xl font-bold text-white">
              {Math.ceil(outcome.timeRemaining)}s
            </div>
            <div className="text-[11px] text-sky-200/65">
              Score {outcome.runScore.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-sky-200/70">Coins</div>
            <div className="mt-0.5 font-display text-xl font-bold text-amber-300">
              +{outcome.totalCoinsEarned}
            </div>
            <div className="text-[11px] text-amber-200/75">
              Wallet {profile.coins.toLocaleString()}
            </div>
          </div>
        </SnowCard>

        {/* XP Progress & Bonus Objective */}
        <SnowCard snowCorners={false} className="p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
            <span className="text-sky-100">
              Player Lv.{lvlInfo.level} (+{outcome.totalXpEarned} XP)
            </span>
            <span className="text-sky-200/80">
              {lvlInfo.currentLevelXp} / {lvlInfo.xpForNextLevel} XP
            </span>
          </div>
          <SnowProgress
            value={lvlInfo.progressRatio * 100}
            max={100}
            ariaLabel="Player XP progress"
            barClassName="bg-gradient-to-r from-sky-300 to-cyan-200"
          />
          <div className="flex items-center justify-between text-xs pt-2 border-t border-sky-200/15 gap-2">
            <span
              className={`inline-flex items-center gap-1.5 font-semibold ${
                outcome.optionalObjectiveCompleted ? 'text-emerald-300' : 'text-sky-200/70'
              }`}
            >
              {outcome.optionalObjectiveCompleted && (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>Bonus: {outcome.optionalObjectiveLabel}</span>
            </span>
            {outcome.optionalObjectiveCompleted && (
              <span className="text-amber-300 font-bold tabular-nums shrink-0">
                +{outcome.objectiveCoins}c
              </span>
            )}
          </div>
        </SnowCard>

        {/* Newly Unlocked Highlights */}
        {(outcome.unlockedAbilities.length > 0 ||
          outcome.unlockedVehicles.length > 0 ||
          outcome.unlockedUpgradeTiers.length > 0 ||
          outcome.unlockedAchievements.length > 0) && (
          <SnowCard highlighted snowCorners={false} className="p-4 space-y-1 text-xs">
            <div className="font-bold text-amber-300 mb-1">Newly Unlocked</div>
            {outcome.unlockedAbilities.map((a) => (
              <div key={a.id} className="text-sky-100 font-semibold">
                · Ability: {a.name}
              </div>
            ))}
            {outcome.unlockedVehicles.map((v) => (
              <div key={v.id} className="text-sky-100 font-semibold">
                · Garage Vehicle: {v.name} ({v.price} Coins)
              </div>
            ))}
            {outcome.unlockedUpgradeTiers.map((u) => (
              <div key={`${u.key}-${u.tier}`} className="text-sky-100 font-semibold">
                · Upgrade Tier: {u.name} Tier {u.tier}
              </div>
            ))}
            {outcome.unlockedAchievements.map((ach) => (
              <div key={ach.id} className="text-emerald-300 font-semibold">
                · Achievement: {ach.name} (+{ach.rewardCoins}c, +{ach.rewardXp} XP)
              </div>
            ))}
          </SnowCard>
        )}

        {/* Actions */}
        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={() => onPlayNext(nextLevel)}
            className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm tracking-wide shadow-[0_3px_0_#b45309] transition-colors cursor-pointer"
          >
            Continue to Level {nextLevel}
          </button>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => onReplay(outcome.levelNumber)}
              className="py-2 rounded-xl bg-sky-950/70 hover:bg-sky-900 text-sky-100 font-semibold text-xs border border-sky-200/20 cursor-pointer"
            >
              Replay
            </button>
            <button
              type="button"
              onClick={onOpenUpgrades}
              className="py-2 rounded-xl bg-sky-950/70 hover:bg-sky-900 text-amber-200 font-semibold text-xs border border-amber-300/25 cursor-pointer"
            >
              Upgrades
            </button>
            <button
              type="button"
              onClick={onOpenGarage}
              className="py-2 rounded-xl bg-sky-950/70 hover:bg-sky-900 text-sky-100 font-semibold text-xs border border-sky-200/20 cursor-pointer"
            >
              Garage
            </button>
            <button
              type="button"
              onClick={onOpenLevels}
              className="py-2 rounded-xl bg-sky-950/70 hover:bg-sky-900 text-sky-100 font-semibold text-xs border border-sky-200/20 cursor-pointer"
            >
              Levels
            </button>
          </div>
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-2 rounded-xl bg-[#091324]/75 hover:bg-slate-800 text-sky-200/80 font-semibold text-xs border border-sky-200/15 cursor-pointer"
          >
            Title Screen
          </button>
        </div>
      </div>
    </SnowDialog>
  );
};

interface LevelFailedModalProps {
  outcome: LevelFailedOutcome;
  onRetry: (level: number) => void;
  onOpenLevels: () => void;
  onOpenUpgrades: () => void;
  onOpenGarage: () => void;
  onReturnTitle: () => void;
}

export const LevelFailedModal: React.FC<LevelFailedModalProps> = ({
  outcome,
  onRetry,
  onOpenLevels,
  onOpenUpgrades,
  onOpenGarage,
  onReturnTitle,
}) => {
  return (
    <SnowDialog
      open={true}
      title={`Level ${outcome.levelNumber} · ${outcome.levelName}`}
      subtitle="Time expired before target snow cleared"
      maxWidthClass="max-w-md"
      zIndexClass="z-20"
    >
      <div className="p-5 sm:p-6 space-y-4 text-center">
        <SnowCard snowCorners={false} className="p-4 grid grid-cols-3 gap-2 tabular-nums">
          <div>
            <div className="text-xs font-medium text-sky-200/70">Achieved</div>
            <div className="mt-0.5 font-display text-xl font-bold text-rose-300">
              {Math.round(outcome.achievedRatio * 100)}%
            </div>
          </div>
          <div className="border-x border-sky-200/15">
            <div className="text-xs font-medium text-sky-200/70">Target</div>
            <div className="mt-0.5 font-display text-xl font-bold text-white">
              {Math.round(outcome.targetRatio * 100)}%
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-sky-200/70">Short By</div>
            <div className="mt-0.5 font-display text-xl font-bold text-amber-300">
              {Math.max(1, Math.ceil(outcome.deficitRatio * 100))}%
            </div>
          </div>
        </SnowCard>

        <p className="text-xs font-medium text-sky-200/80 leading-relaxed">
          Clear the target snow percentage before the timer expires to earn coins, XP, and unlock the next mission.
        </p>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            data-start="true"
            onClick={() => onRetry(outcome.levelNumber)}
            className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm tracking-wide shadow-[0_3px_0_#b45309] transition-colors cursor-pointer"
          >
            Retry Level {outcome.levelNumber}
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onOpenUpgrades}
              className="py-2 rounded-xl bg-sky-950/70 hover:bg-sky-900 text-amber-200 font-semibold text-xs border border-amber-300/25 cursor-pointer"
            >
              Upgrades
            </button>
            <button
              type="button"
              onClick={onOpenGarage}
              className="py-2 rounded-xl bg-sky-950/70 hover:bg-sky-900 text-sky-100 font-semibold text-xs border border-sky-200/20 cursor-pointer"
            >
              Garage
            </button>
            <button
              type="button"
              onClick={onOpenLevels}
              className="py-2 rounded-xl bg-sky-950/70 hover:bg-sky-900 text-sky-100 font-semibold text-xs border border-sky-200/20 cursor-pointer"
            >
              Levels
            </button>
          </div>

          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-2 rounded-xl bg-[#091324]/75 hover:bg-slate-800 text-sky-200/80 font-semibold text-xs border border-sky-200/15 cursor-pointer"
          >
            Title Screen
          </button>
        </div>
      </div>
    </SnowDialog>
  );
};
