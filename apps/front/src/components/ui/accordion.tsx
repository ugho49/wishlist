import type { ComponentProps } from 'react';

import { ChevronDown } from 'lucide-react';
import { Accordion as AccordionPrimitive } from 'radix-ui';

import { cn } from '../../utils/cn';

export const Accordion = AccordionPrimitive.Root;

export const AccordionItem = ({ className, ...props }: ComponentProps<typeof AccordionPrimitive.Item>) => (
  <AccordionPrimitive.Item className={cn('border-b last:border-b-0', className)} {...props} />
);

export const AccordionTrigger = ({
  className,
  children,
  ...props
}: ComponentProps<typeof AccordionPrimitive.Trigger>) => (
  <AccordionPrimitive.Header>
    <AccordionPrimitive.Trigger
      className={cn(
        'flex w-full cursor-pointer items-center justify-between gap-4 rounded-lg py-4 text-left font-medium text-base transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-ring [&[data-state=open]>svg]:rotate-180',
        className,
      )}
      {...props}
    >
      {children}
      <ChevronDown aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform duration-200" />
    </AccordionPrimitive.Trigger>
  </AccordionPrimitive.Header>
);

/** The text of a closed item stays in the page, for the search engines and the pages written by the build. */
export const AccordionContent = ({
  className,
  children,
  ...props
}: ComponentProps<typeof AccordionPrimitive.Content>) => (
  <AccordionPrimitive.Content
    forceMount
    className="grid grid-rows-[1fr] transition-[grid-template-rows,visibility] duration-200 data-[state=closed]:invisible data-[state=closed]:grid-rows-[0fr]"
    {...props}
  >
    <div className="min-h-0 overflow-hidden">
      <div className={cn('pb-4 text-muted-foreground text-sm leading-relaxed', className)}>{children}</div>
    </div>
  </AccordionPrimitive.Content>
);
