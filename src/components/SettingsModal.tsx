import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { SnowCard, SnowSwitch } from './ui/SnowControls';
import { SnowDialog } from './ui/SnowDialog';

interface SettingsModalProps {
  muted: boolean;
  onToggleMute: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  muted,
  onToggleMute,
  onClose,
}) => {
  return (
    <SnowDialog
      open={true}
      onClose={onClose}
      title="Settings & Controls"
      subtitle="Audio preferences and keyboard guide"
      maxWidthClass="max-w-md"
    >
      <div className="p-5 sm:p-6 space-y-4">
        <SnowCard snowCorners={false} className="p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {muted ? (
              <VolumeX className="w-5 h-5 text-rose-300 shrink-0" aria-hidden="true" />
            ) : (
              <Volume2 className="w-5 h-5 text-emerald-300 shrink-0" aria-hidden="true" />
            )}
            <div>
              <div className="text-sm font-bold text-white">Sound Synthesizer</div>
              <div className="text-xs text-sky-200/75 font-medium">
                Snow chimes, engine purr & fanfares
              </div>
            </div>
          </div>
          <SnowSwitch
            checked={!muted}
            onCheckedChange={() => onToggleMute()}
            ariaLabel={muted ? 'Enable sound synthesizer' : 'Mute sound synthesizer'}
          />
        </SnowCard>

        <SnowCard snowCorners={false} className="p-4 space-y-2.5 text-xs">
          <div className="font-display text-sm font-bold text-amber-200">Controls</div>
          <div className="flex justify-between gap-4 text-sky-100">
            <span className="font-semibold">Drive Snowplow</span>
            <span className="text-sky-200/80 font-medium text-right">WASD / Arrows / Drag</span>
          </div>
          <div className="flex justify-between gap-4 text-sky-100">
            <span className="font-semibold">Turbo Boost</span>
            <span className="text-sky-200/80 font-medium text-right">Space / Boost button</span>
          </div>
          <div className="flex justify-between gap-4 text-sky-100">
            <span className="font-semibold">Special Abilities</span>
            <span className="text-sky-200/80 font-medium text-right">Q · E · F · C</span>
          </div>
          <div className="flex justify-between gap-4 text-sky-100">
            <span className="font-semibold">Quick Upgrades</span>
            <span className="text-sky-200/80 font-medium text-right">Keys 1 · 2 · 3 · 4</span>
          </div>
          <div className="flex justify-between gap-4 text-sky-100">
            <span className="font-semibold">Pause / Mute</span>
            <span className="text-sky-200/80 font-medium text-right">P or Esc / M</span>
          </div>
        </SnowCard>

        <p className="px-1 text-xs text-sky-200/75 leading-relaxed">
          <span className="font-bold text-sky-100">Arcade vs Zen Mode:</span> Arcade Missions advance your 50-level career, XP rank, unlocks, and coin wallet. Zen Mode lets you plow endless snow without timers or ranked progression.
        </p>
      </div>
    </SnowDialog>
  );
};
