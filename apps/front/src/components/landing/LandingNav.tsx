import { Link } from '@tanstack/react-router';

import { Logo } from '../common/Logo';
import { Button } from '../ui/button';
import { ThemeToggle } from '../ui/theme-toggle';

export const LandingNav = () => (
  <header className="sticky top-0 z-20 bg-background/90 backdrop-blur-md">
    <nav aria-label="Navigation principale" className="mx-auto flex h-16 max-w-5xl items-center gap-1 px-4">
      <Link to="/" aria-label="Accueil" className="rounded-sm focus-visible:outline-2 focus-visible:outline-ring">
        <Logo variant="wordmark" height={28} />
      </Link>
      <ThemeToggle className="ml-auto text-muted-foreground" />
      <Button asChild variant="ghost" className="-mr-3 px-3">
        <Link to="/login">Connexion</Link>
      </Button>
    </nav>
  </header>
);
