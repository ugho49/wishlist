import { cn } from '../../utils/cn';

export type CreateWishlistStepsProps = {
  labels: string[];
  /** Starts at 1. */
  current: number;
};

export const CreateWishlistSteps = ({ labels, current }: CreateWishlistStepsProps) => (
  <ol className="mx-auto flex w-full max-w-xl gap-2">
    {labels.map((label, i) => {
      const reached = current > i;

      return (
        <li
          key={label}
          aria-current={current === i + 1 ? 'step' : undefined}
          className={cn(
            'min-w-0 flex-1 truncate border-t-4 pt-2 text-xs transition-colors sm:text-sm',
            reached ? 'border-primary text-foreground' : 'border-secondary text-muted-foreground',
            current === i + 1 && 'font-medium',
          )}
        >
          {label}
        </li>
      );
    })}
  </ol>
);
