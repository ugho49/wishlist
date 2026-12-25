import type { ReactNode } from 'react';

import { ToggleGroup as TogglePrimitive } from 'radix-ui';

import { cn } from '../../utils/cn';

export type SegmentedOption<T extends string> = {
  value: T;
  label: ReactNode;
  /** Needed when `label` is only an icon. */
  ariaLabel?: string;
  disabled?: boolean;
};

export type SegmentedControlProps<T extends string> = {
  value: T;
  options: SegmentedOption<T>[];
  onChange: (value: T) => void;
  'aria-label': string;
  disabled?: boolean;
  /** Options of equal width across the whole row. */
  fullWidth?: boolean;
  size?: 'sm' | 'md';
  className?: string;
};

/** One choice among two to four, always one selected. */
export const SegmentedControl = <T extends string>({
  value,
  options,
  onChange,
  disabled,
  fullWidth = false,
  size = 'md',
  className,
  ...props
}: SegmentedControlProps<T>) => (
  <TogglePrimitive.Root
    type="single"
    value={value}
    disabled={disabled}
    // Radix sends '' when the selected option is tapped again
    onValueChange={next => next && onChange(next as T)}
    className={cn('inline-flex rounded-xl bg-muted p-1', fullWidth && 'flex w-full', className)}
    {...props}
  >
    {options.map(option => (
      <TogglePrimitive.Item
        key={option.value}
        value={option.value}
        aria-label={option.ariaLabel}
        disabled={option.disabled}
        className={cn(
          "inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 font-medium text-muted-foreground text-sm transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 data-[state=on]:bg-card data-[state=on]:text-primary data-[state=on]:shadow-soft dark:data-[state=on]:bg-secondary [&_svg:not([class*='size-'])]:size-4.5 [&_svg]:shrink-0",
          size === 'sm' ? 'h-8' : 'h-9',
          fullWidth && 'min-w-0 flex-1 px-1',
        )}
      >
        {option.label}
      </TogglePrimitive.Item>
    ))}
  </TogglePrimitive.Root>
);
