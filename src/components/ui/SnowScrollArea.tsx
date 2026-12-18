import React from 'react';
import { ScrollArea } from '@base-ui/react/scroll-area';
import { cn } from '../../lib/utils';

interface SnowScrollAreaProps {
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}

export const SnowScrollArea: React.FC<SnowScrollAreaProps> = ({
  children,
  className,
  contentClassName,
}) => {
  return (
    <ScrollArea.Root className={cn('relative flex-1 min-h-0 overflow-hidden', className)}>
      <ScrollArea.Viewport className="h-full w-full overscroll-contain [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
        <ScrollArea.Content className={cn('p-4 sm:p-6', contentClassName)}>
          {children}
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar
        orientation="vertical"
        className="flex w-2.5 touch-none select-none p-0.5 mr-1 my-2 rounded-full bg-sky-950/45 border border-sky-200/10 transition-opacity"
      >
        <ScrollArea.Thumb className="w-full rounded-full bg-gradient-to-b from-sky-100/65 to-sky-300/45 hover:from-white/80 hover:to-sky-200/70 shadow-sm transition-colors" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
};
