import { useLocation } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';

/**
 * Component that scrolls to top when the route changes.
 * Should be placed inside the Router but outside of Routes.
 */
export const ScrollToTop = () => {
  const { pathname } = useLocation();
  const previous = useRef(pathname);

  useEffect(() => {
    // The first page can be read, and scrolled, before the app starts: the build wrote it in the HTML
    if (previous.current === pathname) return;
    previous.current = pathname;
    window.scrollTo(0, 0);
  }, [pathname]);

  // This component doesn't render anything
  return null;
};
