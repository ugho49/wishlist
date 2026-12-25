import type { ReactNode } from 'react';

import { Dialog as DialogPrimitive } from 'radix-ui';

import { cn } from '../../utils/cn';

export type SheetProps = {
  open: boolean;
  onClose: () => void;
  /** Read by screen readers only. */
  title: string;
  side?: 'left' | 'right';
  className?: string;
  children: ReactNode;
};

/** Panel sliding from the side of the screen (mobile navigation). */
export const Sheet = ({ open, onClose, title, side = 'left', className, children }: SheetProps) => (
  <DialogPrimitive.Root open={open} onOpenChange={next => !next && onClose()}>
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-40 bg-[#04101a]/60 backdrop-blur-[2px] data-[state=closed]:animate-out data-[state=open]:animate-in" />
      <DialogPrimitive.Content
        aria-describedby={undefined}
        className={cn(
          'fixed inset-y-0 z-40 flex w-[78vw] max-w-80 flex-col bg-card text-card-foreground shadow-lifted outline-none duration-250 data-[state=closed]:animate-out data-[state=open]:animate-in',
          side === 'left'
            ? 'data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left left-0 pl-[env(safe-area-inset-left)]'
            : 'data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right right-0 pr-[env(safe-area-inset-right)]',
          className,
        )}
      >
        <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  </DialogPrimitive.Root>
);
