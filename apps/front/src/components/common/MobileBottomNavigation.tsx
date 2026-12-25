import { Link } from '@tanstack/react-router';

import { NAVIGATION_ITEMS } from './navigation-items';

/** The four main screens under the thumb; profile, theme and logout are behind the picture of the top bar. */
export const MobileBottomNavigation = () => (
  <>
    {/* Fades the page out behind the floating bar */}
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 bottom-0 z-10 h-[calc(var(--bottom-nav-space)+1rem)] bg-linear-to-t from-40% from-background to-transparent md:hidden"
    />
    <nav
      aria-label="Navigation mobile"
      className="fixed inset-x-3 bottom-(--bottom-nav-gap) z-30 mx-auto flex h-16 max-w-md rounded-full border bg-card/95 px-2 shadow-lifted backdrop-blur-lg md:hidden"
    >
      {NAVIGATION_ITEMS.map(({ to, shortLabel, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          className="group flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-muted-foreground text-xs transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring aria-[current=page]:font-semibold aria-[current=page]:text-primary"
        >
          <span className="flex h-7 w-14 items-center justify-center rounded-full transition-colors group-aria-[current=page]:bg-accent">
            <Icon aria-hidden className="size-5.5" />
          </span>
          {shortLabel}
        </Link>
      ))}
    </nav>
  </>
);
