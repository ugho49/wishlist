import type { ComponentProps } from 'react';

import { Slot } from 'radix-ui';

import { cn } from '../../utils/cn';

export type CardProps = ComponentProps<'div'> & {
  /** Gives the look to the child instead: `<Card asChild><section>…</section></Card>`. */
  asChild?: boolean;
  /** For a card that is a link or a button, with `asChild`: lifts on hover, shows the focus. */
  interactive?: boolean;
};

export const Card = ({ asChild = false, interactive = false, className, ...props }: CardProps) => {
  const Root = asChild ? Slot.Root : 'div';

  return (
    <Root
      className={cn(
        'w-full rounded-2xl border bg-card p-4 text-card-foreground shadow-soft md:p-6',
        interactive &&
          'cursor-pointer transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lifted focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2',
        className,
      )}
      {...props}
    />
  );
};
