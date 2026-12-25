import type { ComponentProps, ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { Card } from '../common/Card';

type AdminSectionProps = ComponentProps<'section'> & {
  /** Separated by a line, without padding. */
  footer?: ReactNode;
};

export const AdminSection = ({ children, footer, className, ...props }: AdminSectionProps) => (
  <Card asChild className={cn('overflow-hidden p-0 md:p-0', className)}>
    <section {...props}>
      <div className="p-4 md:p-6">{children}</div>
      {footer ? <div className="border-t">{footer}</div> : null}
    </section>
  </Card>
);
