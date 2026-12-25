import type { ButtonProps } from '../ui/button';

import { WandSparkles } from 'lucide-react';

import { Button } from '../ui/button';

export type ImportButtonProps = Omit<ButtonProps, 'asChild'>;

export const ImportItemsButton = ({ children, variant = 'secondary', ...props }: ImportButtonProps) => (
  <Button variant={variant} {...props}>
    <WandSparkles /> {children}
  </Button>
);
