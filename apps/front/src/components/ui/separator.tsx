import type { ReactNode } from 'react';

import { cn } from '../../utils/cn';

/** Horizontal line, with an optional text in the middle ("ou"). */
export const Separator = ({ className, children }: { className?: string; children?: ReactNode }) => {
  if (children === undefined) return <hr className={cn('w-full border-t', className)} />;

  return (
    <div
      className={cn(
        'flex w-full items-center gap-3 text-muted-foreground text-sm before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border',
        className,
      )}
    >
      {children}
    </div>
  );
};
