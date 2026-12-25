import { createFileRoute, useNavigate, useSearch } from '@tanstack/react-router';
import { useEffect } from 'react';

import { AnonymousContainerOutlet } from '../components/common/router/outlet/AnonymousContainerOutlet';
import { useIsSignedIn } from '../hooks/useIsSignedIn';
import { safeRedirectUrl } from '../utils/auth-redirect';

export const Route = createFileRoute('/_anonymous-with-layout')({
  component: () => {
    const isSignedIn = useIsSignedIn();
    const navigate = useNavigate();
    const { redirectUrl } = useSearch({ strict: false });

    useEffect(() => {
      if (!isSignedIn) return;

      // We need to wait for the page to be rendered before redirecting to avoid a flash of the login page
      const timeout = setTimeout(() => {
        void navigate({ href: safeRedirectUrl(redirectUrl), replace: true });
      }, 100);

      return () => clearTimeout(timeout);
    }, [isSignedIn, redirectUrl, navigate]);

    return <AnonymousContainerOutlet />;
  },
});
