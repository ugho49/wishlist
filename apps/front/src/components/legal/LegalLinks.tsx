import type { PropsWithChildren } from 'react';

import { Link } from '@tanstack/react-router';

import { cn } from '../../utils/cn';

/** Same look for a link added next to them: each one is tall enough for a thumb. */
export const LEGAL_LINK =
  'inline-flex min-h-11 items-center hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring';

type LegalLinksProps = PropsWithChildren<{ label: string; className?: string }>;

/** The links to the legal pages, at the foot of the landing page and of the profile. */
export const LegalLinks = ({ label, className, children }: LegalLinksProps) => (
  <nav
    aria-label={label}
    className={cn('flex flex-wrap items-center justify-center gap-x-6 text-muted-foreground text-sm', className)}
  >
    <Link to="/privacy" className={LEGAL_LINK}>
      Confidentialité
    </Link>
    <Link to="/terms" className={LEGAL_LINK}>
      Conditions
    </Link>
    <Link to="/legal" className={LEGAL_LINK}>
      Mentions légales
    </Link>
    {children}
  </nav>
);
