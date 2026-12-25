import { GoogleOAuthProvider } from '@react-oauth/google';
import { createRootRoute, Outlet } from '@tanstack/react-router';
import { FeatureFlags } from '@wishlist/common';
import { useLDClient } from 'launchdarkly-react-client-sdk';
import { useEffect } from 'react';

import { MaintenancePage } from '../components/common/MaintenancePage';
import { NotFoundPage } from '../components/common/NotFoundPage';
import { PageFocus } from '../components/common/PageFocus';
import { SkipLink } from '../components/common/PageMain';
import { ScrollToTop } from '../components/common/ScrollToTop';
import { SEO } from '../components/SEO';
import { SessionWatcher } from '../core/router/SessionWatcher';
import { environment } from '../environment';
import { useCurrentUser } from '../hooks/useCurrentUser';
import { useFeatureFlag } from '../hooks/useFeatureFlag';

export const Route = createRootRoute({
  notFoundComponent: NotFoundPage,
  component: () => {
    const maintenancePageEnabled = useFeatureFlag(FeatureFlags.FRONTEND_MAINTENANCE_PAGE_ENABLED);
    const ldClient = useLDClient();
    const { id: userId, email, firstName, lastName } = useCurrentUser() ?? {};

    useEffect(() => {
      if (userId) {
        ldClient?.identify({ kind: 'user', key: userId, email, firstName, lastName });
      } else {
        ldClient?.identify({ anonymous: true });
      }
    }, [userId, email, firstName, lastName, ldClient]);

    if (maintenancePageEnabled) return <MaintenancePage />;

    return (
      <>
        <SEO indexByRobots={false} />
        <SkipLink />
        <ScrollToTop />
        <PageFocus />
        <SessionWatcher />
        <GoogleOAuthProvider clientId={environment.googleClientId}>
          <Outlet />
        </GoogleOAuthProvider>
      </>
    );
  },
});
