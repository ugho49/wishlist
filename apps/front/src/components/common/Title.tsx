import type { ReactNode } from 'react';
import type { PageBreadcrumb } from './PageBreadcrumbs';

import { cn } from '../../utils/cn';
import { PageBreadcrumbs } from './PageBreadcrumbs';

export type TitleProps = {
  breadcrumbs?: PageBreadcrumb[];
  /** Main action of the page, at the end of the title line. */
  action?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** Title of a page. */
export const Title = ({ children, breadcrumbs, action, className }: TitleProps) => (
  <div className={cn('pb-5 md:pb-6', className)}>
    {breadcrumbs ? <PageBreadcrumbs items={breadcrumbs} /> : null}
    <div className="flex items-center justify-between gap-3">
      <h1 className="min-w-0 text-2xl text-foreground leading-tight md:text-3xl">{children}</h1>
      {action}
    </div>
  </div>
);
