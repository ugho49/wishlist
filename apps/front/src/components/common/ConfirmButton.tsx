import type { ReactNode } from 'react';
import type { ButtonProps } from '../ui/button';

import { useState } from 'react';

import { Button } from '../ui/button';
import { ConfirmDialog } from '../ui/confirm-dialog';

export type ConfirmButtonProps = Pick<
  ButtonProps,
  'variant' | 'size' | 'fullWidth' | 'disabled' | 'loading' | 'className' | 'aria-label' | 'children'
> & {
  confirmTitle: ReactNode;
  confirmText: ReactNode;
  confirmButton?: string;
  cancelButton?: string;
  /** Red button in the confirmation. */
  destructive?: boolean;
  onClick: () => void;
};

export const ConfirmButton = ({
  confirmTitle,
  confirmText,
  confirmButton,
  cancelButton,
  destructive,
  onClick,
  ...props
}: ConfirmButtonProps) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button {...props} onClick={() => setOpen(true)} />
      <ConfirmDialog
        open={open}
        onCancel={() => setOpen(false)}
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
