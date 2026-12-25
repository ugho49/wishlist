import { Link } from '@tanstack/react-router';

import { Logo } from './Logo';
import { MobileAccountMenu } from './MobileAccountMenu';

export const MobileTopBar = () => (
  <header className="fixed inset-x-0 top-0 z-30 flex h-[calc(3.5rem+env(safe-area-inset-top))] items-center justify-center bg-brand pt-[env(safe-area-inset-top)] md:hidden">
    <Link to="/" className="rounded-lg focus-visible:outline-2 focus-visible:outline-white">
      <Logo variant="wordmark" tone="dark" height={28} />
    </Link>
    <MobileAccountMenu />
  </header>
);
