import type { ComponentProps } from 'react';

import { cn } from '../../utils/cn';

/** Text read by screen readers but not shown, e.g. the description of a decorative mockup. */
export const VisuallyHidden = ({ className, ...props }: ComponentProps<'span'>) => (
  <span className={cn('sr-only', className)} {...props} />
);
