import React from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { CornerSnowCaps } from './SnowDecor';

interface SnowDialogProps {
  open: boolean;
  onClose?: () => void;
  title: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  maxWidthClass?: string;
  zIndexClass?: string;
  closeLabel?: string;
  children: React.ReactNode;
}

export const SnowDialog: React.FC<SnowDialogProps> = ({
  open,
  onClose,
  title,
  subtitle,
  headerRight,
  maxWidthClass = 'max-w-4xl',
  zIndexClass = 'z-30',
  closeLabel = 'Close',
  children,
}) => {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && onClose) {
          onClose();
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop
          className={cn(
            'fixed inset-0 bg-[#071120]/75 transition-opacity duration-200 pointer-events-auto',
            zIndexClass,
          )}
        />
        <Dialog.Viewport
          className={cn(
            'fixed inset-0 flex items-center justify-center p-3 sm:p-6 pointer-events-auto',
            zIndexClass,
          )}
        >
          <Dialog.Popup
            className={cn(
              'relative w-full max-h-[88vh] flex flex-col outline-none',
              maxWidthClass,
            )}
          >
            {/* Sculpted snowdrifts on the modal top-left & top-right corners */}
            <CornerSnowCaps variant="modal" />

            {/* Frosted glass modal container */}
            <div className="snow-glass-shell rounded-2xl overflow-hidden flex flex-col max-h-[88vh]">
              {/* Header */}
              <div className="snow-glass-header shrink-0 flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 pt-5 pb-4">
                <div className="min-w-0">
                  <Dialog.Title className="font-display text-xl sm:text-2xl font-bold text-amber-100 tracking-wide leading-tight">
                    {title}
                  </Dialog.Title>
                  {subtitle && (
                    <Dialog.Description className="mt-0.5 text-xs font-medium text-sky-200/80">
                      {subtitle}
                    </Dialog.Description>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {headerRight}
                  {onClose && (
                    <Dialog.Close
                      aria-label={closeLabel}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-950/70 hover:bg-sky-900/80 text-sky-100 text-xs font-semibold border border-sky-200/25 shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-300"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{closeLabel}</span>
                    </Dialog.Close>
                  )}
                </div>
              </div>

              {/* Body */}
              {children}
            </div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
