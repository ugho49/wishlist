import { createRootRoute, Outlet } from '@tanstack/react-router';
import { FeatureFlags } from '@wishlist/common';

import { MaintenancePage } from '../components/common/MaintenancePage';
import { NotFoundPage } from '../components/common/NotFoundPage';
import { PageFocus } from '../components/common/PageFocus';
import { SkipLink } from '../components/common/PageMain';
import { ScrollToTop } from '../components/common/ScrollToTop';
import { SEO } from '../components/SEO';
import { SessionWatcher } from '../core/router/SessionWatcher';
import { useFeatureFlag } from '../hooks/useFeatureFlag';
import { useIdentifyForFeatureFlags } from '../hooks/useIdentifyForFeatureFlags';

export const Route = createRootRoute({
  notFoundComponent: NotFoundPage,
  component: () => {
    const maintenancePageEnabled = useFeatureFlag(FeatureFlags.FRONTEND_MAINTENANCE_PAGE_ENABLED);
    useIdentifyForFeatureFlags();

    if (maintenancePageEnabled) return <MaintenancePage />;

    return (
      <>
        <SEO indexByRobots={false} />
        <SkipLink />
        <ScrollToTop />
        <PageFocus />
        <SessionWatcher />
        <Outlet />
      </>
    );
  },
});
