import type { ReactNode } from 'react';
import type { PageBreadcrumb } from '../common/PageBreadcrumbs';

import { cn } from '../../utils/cn';
import { PageBreadcrumbs } from '../common/PageBreadcrumbs';

export type AdminPageHeaderProps = {
  title: string;
  count?: number;
  breadcrumbs?: PageBreadcrumb[];
  avatar?: ReactNode;
  chips?: ReactNode;
  meta?: ReactNode;
  /** Buttons of size `sm`. */
  actions?: ReactNode;
};

export const AdminPageHeader = ({ title, count, breadcrumbs, avatar, chips, meta, actions }: AdminPageHeaderProps) => (
  <header className="mb-6 shrink-0">
    {breadcrumbs ? <PageBreadcrumbs items={breadcrumbs} /> : null}

    <div className="flex flex-wrap items-center gap-x-4 gap-y-4">
      {avatar}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <h1 className={cn('wrap-anywhere text-xl leading-tight', avatar ? 'md:text-3xl' : 'md:text-2xl')}>
            {title}
            {count === undefined ? null : (
              <span className="ml-2 font-medium font-sans text-[0.7em] text-muted-foreground tabular-nums">
                {count.toLocaleString('fr-FR')}
              </span>
            )}
          </h1>
          {chips}
        </div>
        {/* Long emails have no break opportunity and would run under the actions */}
        {meta ? <div className="wrap-anywhere mt-1 text-muted-foreground text-sm">{meta}</div> : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2 max-lg:w-full max-md:*:h-10 max-md:*:flex-1">{actions}</div>
      ) : null}
    </div>
  </header>
);
