import type { ComponentProps, KeyboardEvent, MouseEvent } from 'react';

import { cn } from '../../utils/cn';

export type CardProps = ComponentProps<'div'> & {
  /** The whole card is a button: lifts on hover, reacts to Enter and Space. */
  hoverable?: boolean;
};

export const Card = ({ hoverable = false, className, onClick, ...props }: CardProps) => {
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    onClick?.(event as unknown as MouseEvent<HTMLDivElement>);
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: a hoverable card gets role="button" and the keyboard handler
    <div
      className={cn(
        'w-full rounded-2xl border bg-card p-4 text-card-foreground shadow-soft md:p-6',
        hoverable &&
          'cursor-pointer transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lifted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        className,
      )}
      onClick={onClick}
      {...(hoverable ? { role: 'button', tabIndex: 0, onKeyDown: handleKeyDown } : {})}
      {...props}
    />
  );
};
