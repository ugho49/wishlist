import type { ConfirmButtonProps } from './ConfirmButton';

import { ConfirmButton } from './ConfirmButton';

export type ConfirmIconButtonProps = Omit<ConfirmButtonProps, 'size' | 'fullWidth' | 'loading'> & {
  size?: 'icon' | 'icon-sm';
};

/** The title of the confirmation names the button for screen readers. */
export const ConfirmIconButton = ({
  size = 'icon',
  variant = 'ghost',
  confirmTitle,
  ...props
}: ConfirmIconButtonProps) => (
  <ConfirmButton
    size={size}
    variant={variant}
    confirmTitle={confirmTitle}
    aria-label={typeof confirmTitle === 'string' ? confirmTitle : undefined}
    {...props}
  />
);
