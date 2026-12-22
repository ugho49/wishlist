import type { ReactNode } from 'react';

export type AdminEmptyStateProps = {
  title?: string;
  description: string;
  action?: ReactNode;
};

export const AdminEmptyState = ({ title, description, action }: AdminEmptyStateProps) => (
  <div className="flex flex-col items-center gap-1 py-8 text-center">
    {title ? <p className="font-heading font-semibold text-base">{title}</p> : null}
    <p className="text-muted-foreground text-sm">{description}</p>
    {action}
  </div>
);
