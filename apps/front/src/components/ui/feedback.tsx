import type { ComponentProps } from 'react';

import { LoaderCircle } from 'lucide-react';
import { Progress as ProgressPrimitive } from 'radix-ui';

import { cn } from '../../utils/cn';

export const Skeleton = ({ className, ...props }: ComponentProps<'div'>) => (
  <div aria-hidden className={cn('animate-pulse rounded-lg bg-secondary/80', className)} {...props} />
);

export const Spinner = ({ className, ...props }: ComponentProps<typeof LoaderCircle>) => (
  <LoaderCircle
    role="status"
    aria-label="Chargement"
    className={cn('size-6 animate-spin text-primary', className)}
    {...props}
  />
);

/** `value` from 0 to 100. */
export const Progress = ({
  value,
  className,
  ...props
}: {
  value: number;
  className?: string;
  'aria-label'?: string;
}) => (
  <ProgressPrimitive.Root
    {...props}
    value={value}
    className={cn('h-2 w-full overflow-hidden rounded-full bg-secondary', className)}
  >
    <ProgressPrimitive.Indicator
      className="h-full rounded-full bg-primary transition-[width] duration-300"
      style={{ width: `${value}%` }}
    />
  </ProgressPrimitive.Root>
);
