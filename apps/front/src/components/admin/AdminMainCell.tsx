import type { ReactNode } from 'react';

/** Class of the column that takes the free width on phones and truncates its content there. */
export const ADMIN_MAIN_COLUMN = 'max-md:w-full max-md:max-w-0';

type AdminMainCellProps = {
  children: ReactNode;
  /** Second line on phones, for what the columns hidden there show on desktop. */
  details?: ReactNode;
};

export const AdminMainCell = ({ children, details }: AdminMainCellProps) => (
  <>
    <span className="block truncate font-medium">{children}</span>
    {details ? <span className="block truncate text-muted-foreground text-xs md:hidden">{details}</span> : null}
  </>
);
