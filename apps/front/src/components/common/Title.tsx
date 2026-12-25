import type { ReactNode } from 'react';
import type { PageBreadcrumb } from './PageBreadcrumbs';

import { cn } from '../../utils/cn';
import { PageBreadcrumbs } from './PageBreadcrumbs';

export type TitleProps = {
  breadcrumbs?: PageBreadcrumb[];
  className?: string;
  children: ReactNode;
};

/** Title of a page. */
export const Title = ({ children, breadcrumbs, className }: TitleProps) => (
  <div className={cn('pb-5 md:pb-6', className)}>
    {breadcrumbs ? <PageBreadcrumbs items={breadcrumbs} /> : null}
    <h1 className="text-2xl text-foreground leading-tight md:text-3xl">{children}</h1>
  </div>
);
