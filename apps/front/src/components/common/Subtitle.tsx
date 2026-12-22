import type { ReactNode } from 'react';

import { cn } from '../../utils/cn';

export type SubtitleProps = {
  className?: string;
  children: ReactNode;
};

/** Title of a card or of a part of a form. */
export const Subtitle = ({ children, className }: SubtitleProps) => (
  <h2 className={cn('mb-5 font-medium text-foreground text-lg leading-snug md:text-xl', className)}>{children}</h2>
);
