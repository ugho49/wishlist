import type { RootState } from '../../core/store';

import { Link } from '@tanstack/react-router';
import { Menu } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';

import { openDrawer } from '../../core/store/features/drawerSlice';
import { cn } from '../../utils/cn';
import { NAVIGATION_ITEMS } from './navigation-items';

const TAB_CLASSES =
  'flex min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[0.6875rem] text-muted-foreground transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring [&>svg]:size-5.5';

/** The four main screens under the thumb; profile, theme and logout are in the menu. */
export const MobileBottomNavigation = () => {
  const dispatch = useDispatch();
  const isDrawerOpen = useSelector((state: RootState) => state.drawer.isOpen);

  return (
    <nav
      aria-label="Navigation mobile"
      className="fixed inset-x-0 bottom-0 z-30 flex h-[calc(4rem+env(safe-area-inset-bottom))] border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden"
    >
      {NAVIGATION_ITEMS.map(({ to, shortLabel, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          className={TAB_CLASSES}
          activeProps={{ className: cn(TAB_CLASSES, 'font-semibold text-primary') }}
        >
          <Icon aria-hidden />
          {shortLabel}
        </Link>
      ))}
      <button type="button" aria-expanded={isDrawerOpen} className={TAB_CLASSES} onClick={() => dispatch(openDrawer())}>
        <Menu aria-hidden />
        Menu
      </button>
    </nav>
  );
};
