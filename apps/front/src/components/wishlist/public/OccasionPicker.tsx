import type { WishlistOccasion } from '../../../gql';

import { RadioGroup } from 'radix-ui';

import { cn } from '../../../utils/cn';
import { OCCASION_VALUES, OCCASIONS } from './wishlist-occasion';

export type OccasionPickerProps = {
  value: WishlistOccasion | undefined;
  onChange: (occasion: WishlistOccasion) => void;
  'aria-label': string;
};

export const OccasionPicker = ({ value, onChange, ...props }: OccasionPickerProps) => (
  <RadioGroup.Root
    value={value ?? null}
    onValueChange={next => onChange(next as WishlistOccasion)}
    className="grid grid-cols-3 gap-2 sm:grid-cols-5"
    {...props}
  >
    {OCCASION_VALUES.map(occasion => {
      const { label, icon: Icon, tint } = OCCASIONS[occasion];
      return (
        <RadioGroup.Item
          key={occasion}
          value={occasion}
          className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border bg-card px-1 py-3 font-medium text-sm transition-colors hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-ring data-[state=checked]:border-primary data-[state=checked]:bg-secondary data-[state=checked]:ring-1 data-[state=checked]:ring-primary"
        >
          <span className={cn('flex size-10 items-center justify-center rounded-full', tint)}>
            <Icon className="size-5" />
          </span>
          {label}
        </RadioGroup.Item>
      );
    })}
  </RadioGroup.Root>
);
