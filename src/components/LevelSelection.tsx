import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Coins, Lock } from 'lucide-react';
import {
  DESIGNED_LEVEL_COUNT,
  getAllDesignedLevels,
  type DifficultyTier,
} from '../game/levelConfig';
import type { PlayerProfile } from '../game/progression';
import { SnowCard, SnowTabs } from './ui/SnowControls';
import { SnowDialog } from './ui/SnowDialog';
import { SnowScrollArea } from './ui/SnowScrollArea';

interface LevelSelectionProps {
  profile: PlayerProfile;
  onSelectLevel: (levelNumber: number) => void;
  onClose: () => void;
}

type LevelFilter = 'all' | 'unlocked' | 'cleared';

function tierTextColor(tier: DifficultyTier): string {
  switch (tier) {
    case 'Cozy':
      return 'text-sky-300';
    case 'Brisk':
      return 'text-emerald-300';
    case 'Fierce':
      return 'text-amber-300';
    case 'Blizzard':
      return 'text-orange-300';
    case 'Legend':
      return 'text-rose-300';
  }
}

export const LevelSelection: React.FC<LevelSelectionProps> = ({
  profile,
  onSelectLevel,
  onClose,
}) => {
  const [filter, setFilter] = useState<LevelFilter>('all');
  const allLevels = useMemo(() => getAllDesignedLevels(), []);
  const completedSet = useMemo(
    () => new Set(profile.completedLevels),
    [profile.completedLevels],
  );

  const visibleLevels = useMemo(() => {
    if (filter === 'unlocked') {
      return allLevels.filter((l) => l.levelNumber <= profile.highestUnlockedLevel);
    }
    if (filter === 'cleared') {
      return allLevels.filter((l) => completedSet.has(l.levelNumber));
    }
    return allLevels;
  }, [allLevels, completedSet, filter, profile.highestUnlockedLevel]);

  return (
    <SnowDialog
      open={true}
      onClose={onClose}
      title="Valley Missions"
      subtitle={`${profile.completedLevels.length} of ${DESIGNED_LEVEL_COUNT} missions cleared · Highest unlocked Lv.${profile.highestUnlockedLevel}`}
      maxWidthClass="max-w-5xl"
      headerRight={
        <div className="flex items-center gap-1.5 text-sm font-bold text-amber-300 tabular-nums pr-1">
          <Coins className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{profile.coins.toLocaleString()}</span>
        </div>
      }
    >
      {/* Interactive Filter Tabs */}
      <div className="shrink-0 px-5 sm:px-6 pt-3 pb-2 border-b border-sky-200/15 bg-[#0e1b30]/45">
        <SnowTabs.Root
          value={filter}
          onValueChange={(val) => setFilter(val as LevelFilter)}
        >
          <SnowTabs.List className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#091324]/75 border border-sky-200/15">
            <SnowTabs.Tab
              value="all"
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap data-[active]:bg-sky-200/20 data-[active]:text-white text-sky-200/75 hover:text-white"
            >
              All ({allLevels.length})
            </SnowTabs.Tab>
            <SnowTabs.Tab
              value="unlocked"
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap data-[active]:bg-sky-200/20 data-[active]:text-white text-sky-200/75 hover:text-white"
            >
              Unlocked ({Math.min(allLevels.length, profile.highestUnlockedLevel)})
            </SnowTabs.Tab>
            <SnowTabs.Tab
              value="cleared"
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap data-[active]:bg-sky-200/20 data-[active]:text-white text-sky-200/75 hover:text-white"
            >
              Cleared ({profile.completedLevels.length})
            </SnowTabs.Tab>
          </SnowTabs.List>
        </SnowTabs.Root>
      </div>

      {/* Scrollable Mission Grid with Sleek Frosted Scrollbar */}
      <SnowScrollArea>
        {visibleLevels.length === 0 ? (
          <div className="py-12 text-center text-sm font-medium text-sky-200/75">
            Complete Level 1 to start your mission log here.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
            {visibleLevels.map((lvl) => {
              const unlocked = lvl.levelNumber <= profile.highestUnlockedLevel;
              const completed = completedSet.has(lvl.levelNumber);
              const bestClear = profile.levelBestClear[lvl.levelNumber];
              const isNext = lvl.levelNumber === profile.highestUnlockedLevel;

              return (
                <SnowCard
                  key={lvl.levelNumber}
                  highlighted={unlocked && isNext}
                  muted={!unlocked}
                  className="p-0 overflow-visible"
                >
                  <button
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onSelectLevel(lvl.levelNumber)}
                    className={`w-full h-full text-left p-4 pt-5 rounded-2xl flex flex-col justify-between gap-3 transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 ${
                      unlocked
                        ? 'hover:bg-sky-200/[0.06] cursor-pointer'
                        : 'cursor-not-allowed'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                        <span className="text-amber-300 tabular-nums">
                          Level {lvl.levelNumber}
                        </span>
                        <span className={tierTextColor(lvl.difficultyTier)}>
                          {lvl.difficultyTier}
                        </span>
                      </div>

                      <h3 className="mt-1 font-display text-lg font-bold text-white leading-snug">
                        {lvl.name}
                      </h3>

                      <p className="mt-1 text-xs text-sky-200/75 leading-snug">
                        Bonus: {lvl.optionalObjective.label}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-sky-200/15 text-left tabular-nums">
                      <div>
                        <div className="text-[11px] font-medium text-sky-200/65">Target</div>
                        <div className="text-sm font-bold text-white">
                          {Math.round(lvl.targetRatio * 100)}%
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] font-medium text-sky-200/65">Time</div>
                        <div className="text-sm font-bold text-white">{lvl.timeLimit}s</div>
                      </div>
                      <div>
                        <div className="text-[11px] font-medium text-sky-200/65">Reward</div>
                        <div className="text-sm font-bold text-amber-300">
                          +{lvl.coinReward}c
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-sky-200/10 text-xs font-semibold">
                      {unlocked ? (
                        <>
                          <span
                            className={`inline-flex items-center gap-1.5 ${
                              completed ? 'text-emerald-300' : 'text-amber-200'
                            }`}
                          >
                            {completed && (
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            )}
                            <span>
                              {completed
                                ? `Cleared${bestClear ? ` · Best ${Math.round(bestClear * 100)}%` : ''}`
                                : isNext
                                  ? 'Next mission'
                                  : 'Unlocked'}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1 text-sky-200 font-bold whitespace-nowrap">
                            <span>Play</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </span>
                        </>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-slate-300/80">
                          <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Clear Level {lvl.levelNumber - 1} to unlock</span>
                        </span>
                      )}
                    </div>
                  </button>
                </SnowCard>
              );
            })}
          </div>
        )}
      </SnowScrollArea>
    </SnowDialog>
  );
};
