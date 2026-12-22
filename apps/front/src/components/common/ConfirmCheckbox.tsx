import type { ReactNode } from 'react';

import { useState } from 'react';

import { Checkbox } from '../ui/choice';
import { ConfirmDialog } from '../ui/confirm-dialog';

export type ConfirmCheckboxProps = {
  confirmTitle: ReactNode;
  confirmText: ReactNode;
  confirmButton?: string;
  cancelButton?: string;
  onChange: (check: boolean) => void;
  disabled?: boolean;
  checked: boolean;
  confirmOnUncheck?: boolean;
  className?: string;
};

export const ConfirmCheckbox = ({
  confirmTitle,
  confirmText,
  confirmButton,
  cancelButton,
  checked,
  confirmOnUncheck = false,
  disabled,
  onChange,
  className,
}: ConfirmCheckboxProps) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Checkbox
        className={className}
        checked={checked}
        disabled={disabled}
        onCheckedChange={() => {
          if (checked && !confirmOnUncheck) onChange(false);
          else setOpen(true);
        }}
      />
      <ConfirmDialog
        open={open}
        onCancel={() => setOpen(false)}
        onConfirm={() => onChange(!checked)}
        title={confirmTitle}
        text={confirmText}
        confirmLabel={confirmButton}
        cancelLabel={cancelButton}
      />
    </>
  );
};
