import type { ComponentProps, ReactNode } from 'react';

import { cn } from '../../utils/cn';

type AdminSectionProps = ComponentProps<'section'> & {
  /** Separated by a line, without padding. */
  footer?: ReactNode;
};

export const AdminSection = ({ children, footer, className, ...props }: AdminSectionProps) => (
  <section className={cn('w-full overflow-hidden rounded-2xl border bg-card shadow-soft', className)} {...props}>
    <div className="p-4 md:p-6">{children}</div>
    {footer ? <div className="border-t">{footer}</div> : null}
  </section>
);
