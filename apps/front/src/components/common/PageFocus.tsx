import { useRouterState } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';

import { focusMain } from './PageMain';

/** Puts the focus at the start of the new page: it would stay in the menu, or on a link that no longer exists. */
export const PageFocus = () => {
  // The page on screen, once loaded: `location` already changes while the previous one is shown
  const pathname = useRouterState({ select: state => state.resolvedLocation?.pathname });
  const previous = useRef(pathname);

  useEffect(() => {
    const isFirstPage = previous.current === undefined;
    if (previous.current === pathname) return;
    previous.current = pathname;
    // A page that puts the focus in its first field knows better
    if (isFirstPage || document.activeElement?.closest('main')) return;

    focusMain();
  }, [pathname]);

  return null;
};
