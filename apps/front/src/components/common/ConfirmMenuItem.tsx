import type { ReactNode } from 'react';

import { useState } from 'react';

import { ConfirmDialog } from '../ui/confirm-dialog';
import { DropdownMenuItem } from '../ui/dropdown-menu';

export type ConfirmMenuItemProps = {
  confirmTitle: ReactNode;
  confirmText: ReactNode;
  confirmButton?: string;
  cancelButton?: string;
  onClick: () => void;
  onCancel?: () => void;
  disabled?: boolean;
  destructive?: boolean;
  className?: string;
  children: ReactNode;
};

/** Item of a `DropdownMenu`: the menu stays open behind the confirmation. */
export const ConfirmMenuItem = ({
  confirmTitle,
  confirmText,
  confirmButton,
  cancelButton,
  children,
  disabled,
  destructive,
  className,
  onClick,
  onCancel,
}: ConfirmMenuItemProps) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <DropdownMenuItem
        disabled={disabled}
        destructive={destructive}
        className={className}
        onSelect={event => {
          event.preventDefault();
          setOpen(true);
        }}
      >
        {children}
      </DropdownMenuItem>
      <ConfirmDialog
        open={open}
        onCancel={() => {
          setOpen(false);
          onCancel?.();
        }}
        onConfirm={onClick}
        title={confirmTitle}
        text={confirmText}
        confirmLabel={confirmButton}
        cancelLabel={cancelButton}
        destructive={destructive}
      />
    </>
  );
};
