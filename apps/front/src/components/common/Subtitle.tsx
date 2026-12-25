import type { ComponentProps } from 'react';

import { cn } from '../../utils/cn';

/** Title of a card or of a part of a form. */
export const Subtitle = ({ children, className, ...props }: ComponentProps<'h2'>) => (
  <h2
    className={cn('mb-5 font-medium text-foreground text-lg leading-snug outline-none md:text-xl', className)}
    {...props}
  >
    {children}
  </h2>
);
