import type { ComponentProps } from 'react';

import { Tabs as TabsPrimitive } from 'radix-ui';

import { cn } from '../../utils/cn';

export const Tabs = TabsPrimitive.Root;
export const TabsContent = TabsPrimitive.Content;

/** Scrolls sideways on phones when the tabs do not fit. */
export const TabsList = ({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) => (
  <TabsPrimitive.List
    className={cn(
      'scrollbar-none flex w-full gap-1 overflow-x-auto border-b [-ms-overflow-style:none] [scrollbar-width:none]',
      className,
    )}
    {...props}
  />
);

export const TabsTrigger = ({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) => (
  <TabsPrimitive.Trigger
    className={cn(
      "-mb-px flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap border-transparent border-b-2 px-3.5 font-medium text-muted-foreground text-sm transition-colors hover:text-foreground rounded-t-lg outline-none focus-visible:bg-accent focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 data-[state=active]:border-primary data-[state=active]:text-primary [&_svg:not([class*='size-'])]:size-4.5",
      className,
    )}
    {...props}
  />
);
