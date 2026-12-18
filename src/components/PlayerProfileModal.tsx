import React from 'react';
import { Award, CheckCircle2 } from 'lucide-react';
import { ACHIEVEMENTS } from '../game/achievementSystem';
import { DESIGNED_LEVEL_COUNT } from '../game/levelConfig';
import { getPlayerLevelInfo, type PlayerProfile } from '../game/progression';
import { VEHICLES, getVehicleById } from '../game/vehicleSystem';
import { SnowCard, SnowProgress } from './ui/SnowControls';
import { SnowDialog } from './ui/SnowDialog';
import { SnowScrollArea } from './ui/SnowScrollArea';

interface PlayerProfileModalProps {
  profile: PlayerProfile;
  onClose: () => void;
}

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({
  profile,
  onClose,
}) => {
  const lvlInfo = getPlayerLevelInfo(profile.xp);
  const currentVehicle = getVehicleById(profile.selectedVehicle);
  const unlockedAchSet = new Set(profile.achievements);

  return (
    <SnowDialog
      open={true}
      onClose={onClose}
      title="Driver Profile & Achievements"
      subtitle={`Active Rig: ${currentVehicle.name} · ${profile.achievements.length} of ${ACHIEVEMENTS.length} achievements`}
      maxWidthClass="max-w-4xl"
    >
      <SnowScrollArea contentClassName="space-y-6">
        {/* Player Rank & Career Overview */}
        <SnowCard highlighted className="p-5 pt-6 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-sky-200/80">Player Rank</div>
              <div className="font-display text-2xl sm:text-3xl font-bold text-amber-200 tabular-nums">
                Level {lvlInfo.level}
              </div>
            </div>
            <div className="text-right tabular-nums">
              <div className="text-xs font-medium text-sky-200/75">Next Rank Progress</div>
              <div className="text-sm font-bold text-white">
                {lvlInfo.currentLevelXp.toLocaleString()} / {lvlInfo.xpForNextLevel.toLocaleString()} XP
              </div>
            </div>
          </div>

          <SnowProgress
            value={lvlInfo.progressRatio * 100}
            max={100}
            ariaLabel="Player XP progress"
            trackClassName="h-3"
            barClassName="bg-gradient-to-r from-amber-300 to-yellow-200"
          />

          {/* Unboxed Career Metrics separated cleanly by hairline */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-sky-200/15 tabular-nums">
            <div>
              <div className="text-xs font-medium text-sky-200/70">Coins</div>
              <div className="text-lg font-bold text-amber-300">
                {profile.coins.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-sky-200/70">Best Score</div>
              <div className="text-lg font-bold text-white">
                {profile.bestScore.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-sky-200/70">Missions</div>
              <div className="text-lg font-bold text-emerald-300">
                {profile.completedLevels.length} / {DESIGNED_LEVEL_COUNT}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-sky-200/70">Snow Cleared</div>
              <div className="text-lg font-bold text-sky-200">
                {profile.totalSnowCleared.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-sky-200/70">Fleet Owned</div>
              <div className="text-lg font-bold text-amber-200">
                {profile.ownedVehicles.length} / {VEHICLES.length}
              </div>
            </div>
          </div>
        </SnowCard>

        {/* Achievements */}
        <section aria-label="Career Achievements">
          <div className="flex items-center gap-2 mb-3">
            <Award className="w-4 h-4 text-amber-300" aria-hidden="true" />
            <h3 className="text-xs font-bold tracking-wide text-sky-200/85">
              Career Achievements
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            {ACHIEVEMENTS.map((ach) => {
              const done = unlockedAchSet.has(ach.id);
              return (
                <SnowCard
                  key={ach.id}
                  highlighted={done}
                  muted={!done}
                  className="p-4 pt-5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {done && (
                        <CheckCircle2
                          className="w-4 h-4 text-emerald-300 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={`text-sm font-bold ${
                          done ? 'text-emerald-200' : 'text-slate-200'
                        }`}
                      >
                        {ach.name}
                      </span>
                    </div>
                    <p className="text-xs text-sky-200/75 font-medium mt-1">
                      {ach.description}
                    </p>
                  </div>

                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-xs font-bold text-amber-300">
                      +{ach.rewardCoins}c
                    </div>
                    <div className="text-[11px] font-semibold text-sky-300">
                      +{ach.rewardXp} XP
                    </div>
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
