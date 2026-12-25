import type { ComponentProps } from 'react';

import { cn } from '../../utils/cn';

/** 16px text on phones: below that, iOS zooms the page when the field gets the focus. */
export const inputClasses =
  'w-full min-w-0 rounded-xl border border-input bg-card px-3.5 text-base text-foreground transition-[border-color,box-shadow] placeholder:text-muted-foreground hover:border-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-70 aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/25 md:text-sm';

/**
 * A date loses the native look of iOS, which adds the padding to its width: it would stick out of its card
 * (https://bugs.webkit.org/show_bug.cgi?id=301648). It still opens the native calendar.
 */
export const Input = ({ className, type = 'text', ...props }: ComponentProps<'input'>) => (
  <input type={type} className={cn(inputClasses, 'h-11', type === 'date' && 'appearance-none', className)} {...props} />
);

export const Textarea = ({ className, ...props }: ComponentProps<'textarea'>) => (
  <textarea className={cn(inputClasses, 'field-sizing-content min-h-24 py-2.5', className)} {...props} />
);
