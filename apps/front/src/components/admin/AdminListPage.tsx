import type { ReactNode } from 'react';

type AdminListPageProps = {
  header: ReactNode;
  children: ReactNode;
};

/** Header, then a table that fills the rest of an `AdminLayout` with `fillViewport`. */
export const AdminListPage = ({ header, children }: AdminListPageProps) => (
  <div className="flex min-h-0 flex-1 flex-col">
    {header}
    {children}
  </div>
);
