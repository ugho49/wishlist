import type { ComponentProps, MouseEvent } from 'react';

import { cn } from '../../utils/cn';

const MAIN_ID = 'contenu';

/** Moves the focus after the menus, for the keyboard and screen readers. */
export const focusMain = () => document.getElementById(MAIN_ID)?.focus({ preventScroll: true });

/** The `<main>` of a page, one per page. */
export const PageMain = ({ className, ...props }: ComponentProps<'main'>) => (
  <main id={MAIN_ID} tabIndex={-1} className={cn('outline-none', className)} {...props} />
);

/** First element of every page, shown when the keyboard reaches it. */
export const SkipLink = () => {
  const skip = (event: MouseEvent) => {
    // Without the hash in the address, which the router would take for a navigation
    event.preventDefault();
    focusMain();
  };

  return (
    <a
      href={`#${MAIN_ID}`}
      onClick={skip}
      className="sr-only rounded-xl bg-primary px-4 py-3 font-medium text-primary-foreground text-sm shadow-lifted outline-offset-2 focus:not-sr-only focus:fixed focus:top-[max(0.75rem,env(safe-area-inset-top))] focus:left-3 focus:z-70 focus:px-4 focus:py-3 focus-visible:outline-2"
    >
      Aller au contenu
    </a>
  );
};
