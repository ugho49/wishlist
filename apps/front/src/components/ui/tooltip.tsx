import type { ReactElement, ReactNode } from 'react';

import { Tooltip as TooltipPrimitive } from 'radix-ui';

export type TooltipProps = {
  /** Nothing is shown when empty. */
  title?: ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
  /** One element that takes a ref. */
  children: ReactElement;
};

/** Hover and keyboard focus only: never the single place of an information on phones. */
export const Tooltip = ({ title, side = 'top', children }: TooltipProps) => {
  if (title === undefined || title === null || title === '' || title === false) return children;

  return (
    <TooltipPrimitive.Provider delayDuration={250}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            side={side}
            sideOffset={6}
            collisionPadding={8}
            className="fade-in-0 zoom-in-95 z-70 max-w-72 animate-in rounded-lg bg-[#0b1824] px-2.5 py-1.5 text-white text-xs shadow-lifted dark:bg-[#dcebf3] dark:text-[#0b1824]"
          >
            {title}
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
};
