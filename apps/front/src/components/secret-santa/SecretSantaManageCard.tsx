import type { ComponentProps } from 'react';

import { cn } from '../../utils/cn';
import { SectionTitle } from '../common/PageHero';

export const ManageStack = ({ className, ...props }: ComponentProps<'div'>) => (
  <div className={cn('flex flex-col gap-4 md:gap-6', className)} {...props} />
);

export const ManageCard = ({ className, ...props }: ComponentProps<'section'>) => (
  <section
    className={cn('flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-soft md:p-6', className)}
    {...props}
  />
);

export const ManageCardHeader = ({ className, ...props }: ComponentProps<'div'>) => (
  <div className={cn('flex items-start justify-between gap-3', className)} {...props} />
);

export const ManageCardTitle = ({ className, ...props }: ComponentProps<typeof SectionTitle>) => (
  <SectionTitle className={cn('min-h-8', className)} {...props} />
);

export const ManageCardSubtitle = ({ className, ...props }: ComponentProps<'p'>) => (
  <p className={cn('mt-0.5 text-muted-foreground text-sm leading-normal', className)} {...props} />
);
