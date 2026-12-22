import type { ComponentProps } from 'react';

import { Heart } from 'lucide-react';
import { useState } from 'react';

import { cn } from '../../utils/cn';

const SCORES = [1, 2, 3, 4, 5];

const SIZES = { small: 'size-3.5', medium: 'size-5', large: 'size-7' } as const;

export type RatingProps = {
  value: number | null;
  disabled?: boolean;
  /** `null` when the current score is tapped again. */
  onChange?: (value: number | null) => void;
  size?: keyof typeof SIZES;
  readOnly?: boolean;
};

export const RatingBubble = ({ className, ...props }: ComponentProps<'span'>) => (
  <span
    className={cn(
      'inline-flex w-fit items-center justify-center rounded-full bg-card/90 px-2 py-1 font-medium text-muted-foreground text-xs shadow-soft backdrop-blur-sm',
      className,
    )}
    {...props}
  />
);

export const Rating = ({ value, disabled = false, onChange, size = 'medium', readOnly = false }: RatingProps) => {
  const [hovered, setHovered] = useState<number>();
  const shown = hovered ?? value ?? 0;

  const heartClasses = (score: number) =>
    cn(SIZES[size], score <= shown ? 'fill-current text-primary' : 'text-muted-foreground/60');

  if (readOnly) {
    return (
      <span role="img" aria-label={`${value ?? 0} sur 5`} className="inline-flex gap-0.5">
        {SCORES.map(score => (
          <Heart key={score} aria-hidden className={heartClasses(score)} />
        ))}
      </span>
    );
  }

  return (
    <div role="radiogroup" aria-label="Niveau de préférence" className="-ml-1.5 inline-flex">
      {SCORES.map(score => (
        // biome-ignore lint/a11y/useSemanticElements: a radio cannot be unset, tapping the current score clears it
        <button
          key={score}
          type="button"
          role="radio"
          aria-checked={score === value}
          aria-label={`${score} sur 5`}
          disabled={disabled}
          onClick={() => onChange?.(score === value ? null : score)}
          onPointerEnter={event => event.pointerType === 'mouse' && setHovered(score)}
          onPointerLeave={() => setHovered(undefined)}
          className="rounded-lg p-1.5 transition-transform active:scale-90 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
        >
          <Heart aria-hidden className={heartClasses(score)} />
        </button>
      ))}
    </div>
  );
};
