import type { ComponentProps } from 'react';

import { Slider as SliderPrimitive } from 'radix-ui';

import { cn } from '../../utils/cn';

export const Slider = ({
  className,
  'aria-label': ariaLabel,
  ...props
}: ComponentProps<typeof SliderPrimitive.Root> & { 'aria-label': string }) => (
  <SliderPrimitive.Root
    className={cn('relative flex h-10 w-full touch-none select-none items-center', className)}
    {...props}
  >
    <SliderPrimitive.Track className="relative h-1.5 grow overflow-hidden rounded-full bg-secondary">
      <SliderPrimitive.Range className="absolute h-full bg-primary" />
    </SliderPrimitive.Track>
    <SliderPrimitive.Thumb
      aria-label={ariaLabel}
      className="block size-5 cursor-grab rounded-full border-2 border-primary bg-card shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    />
  </SliderPrimitive.Root>
);
