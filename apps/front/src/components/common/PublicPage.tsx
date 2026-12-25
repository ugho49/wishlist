import type { ReactNode } from 'react';

import { Link, useLocation } from '@tanstack/react-router';

import { useIsSignedIn } from '../../hooks/useIsSignedIn';
import { cn } from '../../utils/cn';
import { Button } from '../ui/button';
import { Logo } from './Logo';
import { PageMain } from './PageMain';

export type PublicPageProps = {
  children: ReactNode;
  className?: string;
};

/** Layout of the pages anyone can open from a link, with or without an account. */
export const PublicPage = ({ children, className }: PublicPageProps) => {
  const isSignedIn = useIsSignedIn();
  const redirectUrl = useLocation({ select: location => location.href });

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-20 bg-brand text-brand-foreground">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-3 px-4">
          <Link to="/" aria-label="Accueil" className="rounded-sm focus-visible:outline-2 focus-visible:outline-white">
            <Logo variant="wordmark" tone="dark" height={26} />
          </Link>
          <Button asChild variant="ghost" size="sm" className="-mr-2 text-white hover:bg-white/10">
            {isSignedIn ? (
              <Link to="/">Mon espace</Link>
            ) : (
              <Link to="/login" search={{ redirectUrl }}>
                Se connecter
              </Link>
            )}
          </Button>
        </div>
      </header>
      <PageMain className={cn('mx-auto w-full max-w-xl flex-1 px-4 pt-6 pb-16 sm:pt-10', className)}>
        {children}
      </PageMain>
    </div>
  );
};
