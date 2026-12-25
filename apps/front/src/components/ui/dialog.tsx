import type { ComponentProps, ReactNode } from 'react';

import { X } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';

import { useReturnFocus } from '../../hooks/useReturnFocus';
import { cn, hasContent } from '../../utils/cn';

const SIZES = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-xl',
  lg: 'sm:max-w-3xl',
  xl: 'sm:max-w-5xl',
} as const;

export type DialogProps = {
  open: boolean;
  onClose: () => void;
  /** Always given: it names the dialog for screen readers. Hide it with `hideTitle`. */
  title: ReactNode;
  hideTitle?: boolean;
  description?: ReactNode;
  /** Buttons at the bottom, always visible while the content scrolls. */
  footer?: ReactNode;
  size?: keyof typeof SIZES;
  /** Phones: a sheet as tall as its content (default), or the whole screen for long forms. */
  mobile?: 'sheet' | 'fullscreen';
  /** Hides the cross and ignores Escape and taps outside. */
  locked?: boolean;
  className?: string;
  bodyClassName?: string;
  children?: ReactNode;
};

export const DialogFooter = ({ className, ...props }: ComponentProps<'div'>) => (
  <div
    className={cn(
      'flex shrink-0 flex-col-reverse gap-2 border-t bg-popover px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-row sm:justify-end sm:px-6 sm:pb-4',
      className,
    )}
    {...props}
  />
);

/** Bottom sheet on phones, centered window from `sm`. */
export const Dialog = ({
  open,
  onClose,
  title,
  hideTitle = false,
  description,
  footer,
  size = 'md',
  mobile = 'sheet',
  locked = false,
  className,
  bodyClassName,
  children,
}: DialogProps) => {
  const returnFocus = useReturnFocus(open);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={next => !next && !locked && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-[#04101a]/60 backdrop-blur-[2px] data-[state=closed]:animate-out data-[state=open]:animate-in" />
        <DialogPrimitive.Content
          // Focus the dialog itself: otherwise its cross opens with a focus ring. A field with autoFocus keeps it
          onOpenAutoFocus={event => {
            event.preventDefault();
            if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus();
          }}
          onCloseAutoFocus={returnFocus}
          {...(description ? {} : { 'aria-describedby': undefined })}
          className={cn(
            'fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col overflow-hidden rounded-t-3xl border bg-popover text-popover-foreground shadow-lifted outline-none duration-200',
            'data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom data-[state=closed]:animate-out data-[state=open]:animate-in',
            'sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-h-[88dvh] sm:w-[calc(100%-3rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl',
            'sm:data-[state=closed]:slide-out-to-bottom-4 sm:data-[state=open]:slide-in-from-bottom-4 sm:data-[state=closed]:fade-out-0 sm:data-[state=open]:fade-in-0',
            SIZES[size],
            // Above the iPhone home indicator; the footer has its own room
            !hasContent(footer) && 'max-sm:pb-[max(0px,calc(env(safe-area-inset-bottom)-1.25rem))]',
            mobile === 'fullscreen' && 'max-sm:top-0 max-sm:max-h-none max-sm:rounded-none max-sm:border-0',
            className,
          )}
        >
          <div
            className={cn(
              'flex shrink-0 items-start gap-3 px-5 pt-5 pb-3 sm:px-6',
              hideTitle && 'absolute top-0 right-0 z-10 p-3 pt-3 sm:px-3',
            )}
          >
            <div className={cn('min-w-0 flex-1', hideTitle && 'sr-only')}>
              <DialogPrimitive.Title className="font-heading font-semibold text-xl leading-snug">
                {title}
              </DialogPrimitive.Title>
              {hasContent(description) ? (
                <DialogPrimitive.Description className="mt-1 text-muted-foreground text-sm">
                  {description}
                </DialogPrimitive.Description>
              ) : null}
            </div>
            {locked ? null : (
              <DialogPrimitive.Close
                aria-label="Fermer"
                className="-mt-1.5 -mr-1.5 flex size-10 shrink-0 items-center justify-center rounded-full bg-popover text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <X className="size-5" />
              </DialogPrimitive.Close>
            )}
          </div>
          <div
            className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-5 sm:px-6', bodyClassName)}
          >
            {children}
          </div>
          {hasContent(footer) ? <DialogFooter>{footer}</DialogFooter> : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};
