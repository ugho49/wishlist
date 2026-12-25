import type { ComponentProps } from 'react';

import { cn } from '../../utils/cn';

/** Soft square behind an icon, at the start of a settings row. */
export const IconBadge = ({ className, ...props }: ComponentProps<'span'>) => (
  <span
    className={cn(
      'inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary [&_svg]:size-5',
      className,
    )}
    {...props}
  />
);
