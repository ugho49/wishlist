import type { PropsWithChildren } from 'react';

import { cn } from '../../utils/cn';

type AdminLayoutProps = PropsWithChildren<{
  /** From `md`, the page is as tall as the screen and its table scrolls inside. */
  fillViewport?: boolean;
}>;

export const AdminLayout = ({ children, fillViewport = false }: AdminLayoutProps) => (
  <div
    className={cn(
      'mx-auto min-h-dvh w-full max-w-384 px-4 pt-19 pb-32 md:px-6 md:pt-6',
      fillViewport && 'md:flex md:h-dvh md:flex-col md:overflow-hidden md:pb-6',
    )}
  >
    {children}
  </div>
);
