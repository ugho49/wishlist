import type { ComponentProps, ReactNode } from 'react';

import { Check, Minus } from 'lucide-react';
import { Checkbox as CheckboxPrimitive, RadioGroup as RadioPrimitive, Switch as SwitchPrimitive } from 'radix-ui';

import { cn } from '../../utils/cn';

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

export const Checkbox = ({ className, ...props }: ComponentProps<typeof CheckboxPrimitive.Root>) => (
  <CheckboxPrimitive.Root
    className={cn(
      'peer group flex size-5 shrink-0 items-center justify-center rounded-md border-[1.5px] border-input bg-card transition-colors disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-primary data-[state=indeterminate]:border-primary data-[state=checked]:bg-primary data-[state=indeterminate]:bg-primary data-[state=checked]:text-primary-foreground data-[state=indeterminate]:text-primary-foreground',
      focusRing,
      className,
    )}
    {...props}
  >
    <CheckboxPrimitive.Indicator>
      <Check className="size-3.5 group-data-[state=indeterminate]:hidden" strokeWidth={3} />
      <Minus className="hidden size-3.5 group-data-[state=indeterminate]:block" strokeWidth={3} />
    </CheckboxPrimitive.Indicator>
  </CheckboxPrimitive.Root>
);

export const Switch = ({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) => (
  <SwitchPrimitive.Root
    className={cn(
      'inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full bg-input/50 p-0.5 transition-colors disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary',
      focusRing,
      className,
    )}
    {...props}
  >
    <SwitchPrimitive.Thumb className="block size-6 rounded-full bg-white shadow-soft transition-transform data-[state=checked]:translate-x-5 dark:data-[state=checked]:bg-primary-foreground" />
  </SwitchPrimitive.Root>
);

export const RadioGroup = ({ className, ...props }: ComponentProps<typeof RadioPrimitive.Root>) => (
  <RadioPrimitive.Root className={cn('grid gap-2', className)} {...props} />
);

export const Radio = ({ className, ...props }: ComponentProps<typeof RadioPrimitive.Item>) => (
  <RadioPrimitive.Item
    className={cn(
      'flex size-5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-input bg-card transition-colors disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-primary',
      focusRing,
      className,
    )}
    {...props}
  >
    <RadioPrimitive.Indicator className="size-2.5 rounded-full bg-primary" />
  </RadioPrimitive.Item>
);

/** A `Checkbox`, `Radio` or `Switch` and its text; tapping the text works too. */
export const ChoiceLabel = ({
  control,
  className,
  children,
  ...props
}: ComponentProps<'label'> & { control: ReactNode }) => (
  // biome-ignore lint/a11y/noLabelWithoutControl: `control` is the labelled control
  <label className={cn('flex min-h-10 cursor-pointer items-center gap-3 text-sm', className)} {...props}>
    {control}
    <span className="min-w-0">{children}</span>
  </label>
);
