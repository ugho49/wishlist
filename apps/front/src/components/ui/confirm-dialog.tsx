import type { ReactNode } from 'react';

import { AlertDialog } from 'radix-ui';

import { useReturnFocus } from '../../hooks/useReturnFocus';
import { cn } from '../../utils/cn';
import { Button } from './button';

export type ConfirmDialogProps = {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  title: ReactNode;
  text: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
};

export const ConfirmDialog = ({
  open,
  onCancel,
  onConfirm,
  title,
  text,
  confirmLabel = 'Oui',
  cancelLabel = 'Annuler',
  destructive = false,
}: ConfirmDialogProps) => {
  const returnFocus = useReturnFocus(open);

  return (
    <AlertDialog.Root open={open} onOpenChange={next => !next && onCancel()}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-60 bg-[#04101a]/60 backdrop-blur-[2px] data-[state=closed]:animate-out data-[state=open]:animate-in" />
        <AlertDialog.Content
          onCloseAutoFocus={returnFocus}
          className={cn(
            'fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-60 rounded-3xl border bg-popover p-5 text-popover-foreground shadow-lifted outline-none',
            'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-6 data-[state=closed]:animate-out data-[state=open]:animate-in',
            'sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:w-full sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:p-6',
          )}
        >
          <AlertDialog.Title className="font-heading font-semibold text-xl leading-snug">{title}</AlertDialog.Title>
          <AlertDialog.Description asChild>
            <div className="mt-2 text-muted-foreground text-sm leading-relaxed">{text}</div>
          </AlertDialog.Description>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <AlertDialog.Cancel asChild>
              <Button variant="ghost">{cancelLabel}</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button variant={destructive ? 'destructive' : 'primary'} onClick={onConfirm}>
                {confirmLabel}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
};
