import { Outlet, useLocation } from '@tanstack/react-router';

import { OPTIONAL_QUERY } from '../../../../core/query-client';
import { useUserProfileCurrentUserQuery } from '../../../../gql';
import { useBreakpoint } from '../../../../hooks/useBreakpoint';
import { useExpireSessionOnUnauthorized } from '../../../../hooks/useExpireSessionOnUnauthorized';
import { useProfilePicturePrompt } from '../../../../hooks/useProfilePicturePrompt';
import { PushNotificationPrompt } from '../../../notifications/PushNotificationPrompt';
import { EmailVerificationBanner } from '../../../user/EmailVerificationBanner';
import { ProfilePicturePromptModal } from '../../../user/ProfilePicturePromptModal';
import { MobileBottomNavigation } from '../../MobileBottomNavigation';
import { MobileTopBar } from '../../MobileTopBar';
import { PageMain } from '../../PageMain';
import { SideNavigation } from '../../SideNavigation';

const MID_FLOW_PATH = /^\/(secret-santas|wishlists)\/./;

export const AuthenticatedContainerOutlet = () => {
  const currentUserQuery = useUserProfileCurrentUserQuery(undefined, { ...OPTIONAL_QUERY, select: d => d.currentUser });
  const location = useLocation();
  const isMobile = !useBreakpoint('md');
  // Someone who just signed up lands here to share or join something: let them finish first
  const isMidFlow = MID_FLOW_PATH.test(location.pathname);
  const isAdminRoute = location.pathname.startsWith('/admin');
  const { shouldShowPrompt, handlePromptClosed } = useProfilePicturePrompt({ paused: isMidFlow });

  // A rejected token leaves the layout half logged in: end the session instead.
  useExpireSessionOnUnauthorized(currentUserQuery);

  return (
    <>
      {isMobile ? <MobileTopBar /> : <SideNavigation />}

      <PageMain className="max-md:pt-[calc(3.5rem+env(safe-area-inset-top))] max-md:pb-(--bottom-nav-space) md:ml-70">
        {isAdminRoute ? (
          <Outlet />
        ) : (
          <div className="mx-auto w-full max-w-6xl px-4 pt-5 pb-8 md:px-8 md:pt-8 md:pb-12">
            <EmailVerificationBanner />
            <Outlet />
          </div>
        )}
      </PageMain>

      {isMobile && <MobileBottomNavigation />}

      {/* Profile Picture Suggestion Modal */}
      <ProfilePicturePromptModal open={shouldShowPrompt} onClose={() => handlePromptClosed()} />

      {/* Push notifications, offered on phones as soon as the app opens */}
      {isMobile && <PushNotificationPrompt blocked={shouldShowPrompt || isMidFlow} />}
    </>
  );
};
