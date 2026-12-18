import React from 'react';
import { Progress } from '@base-ui/react/progress';
import { Switch } from '@base-ui/react/switch';
import { Tabs } from '@base-ui/react/tabs';
import { cn } from '../../lib/utils';
import { CornerSnowCaps } from './SnowDecor';

interface SnowCardProps extends React.HTMLAttributes<HTMLDivElement> {
  highlighted?: boolean;
  muted?: boolean;
  snowCorners?: boolean;
}

export const SnowCard: React.FC<SnowCardProps> = ({
  highlighted = false,
  muted = false,
  snowCorners = true,
  className,
  children,
  ...rest
}) => {
  return (
    <div
      className={cn(
        'relative rounded-2xl p-4 transition-colors',
        highlighted ? 'snow-glass-card-active' : 'snow-glass-card',
        muted && 'opacity-65',
        className,
      )}
      {...rest}
    >
      {snowCorners && <CornerSnowCaps variant="card" />}
      {children}
    </div>
  );
};

interface SnowProgressProps {
  value: number;
  max?: number;
  ariaLabel?: string;
  barClassName?: string;
  trackClassName?: string;
}

export const SnowProgress: React.FC<SnowProgressProps> = ({
  value,
  max = 100,
  ariaLabel = 'Progress',
  barClassName = 'bg-gradient-to-r from-sky-300 to-cyan-200',
  trackClassName,
}) => {
  const clamped = Math.max(0, Math.min(max, value));
  return (
    <Progress.Root value={clamped} max={max} aria-label={ariaLabel} className="w-full">
      <Progress.Track
        className={cn(
          'h-2.5 w-full overflow-hidden rounded-full bg-[#091426]/80 border border-sky-200/15',
          trackClassName,
        )}
      >
        <Progress.Indicator
          className={cn('h-full rounded-full transition-all duration-200', barClassName)}
        />
      </Progress.Track>
    </Progress.Root>
  );
};

interface SnowSwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  ariaLabel: string;
}

export const SnowSwitch: React.FC<SnowSwitchProps> = ({
  checked,
  onCheckedChange,
  ariaLabel,
}) => {
  return (
    <Switch.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      aria-label={ariaLabel}
      className={cn(
        'relative inline-flex h-7 w-13 shrink-0 cursor-pointer items-center rounded-full border p-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-sky-300',
        checked
          ? 'bg-emerald-400/90 border-emerald-200/70'
          : 'bg-slate-800/90 border-sky-200/20',
      )}
    >
      <Switch.Thumb
        className={cn(
          'block h-5.5 w-5.5 rounded-full bg-white shadow-md transition-transform duration-200',
          checked ? 'translate-x-6' : 'translate-x-0.5',
        )}
      />
    </Switch.Root>
  );
};

export const SnowTabs = Tabs;
