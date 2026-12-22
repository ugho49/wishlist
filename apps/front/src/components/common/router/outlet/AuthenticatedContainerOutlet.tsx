import { Outlet, useLocation } from '@tanstack/react-router';
import { useEffect } from 'react';
import { useDispatch } from 'react-redux';

import { setUser } from '../../../../core/store/features/userProfileSlice';
import { useUserProfileCurrentUserQuery } from '../../../../gql';
import { useBreakpoint } from '../../../../hooks/useBreakpoint';
import { useExpireSessionOnUnauthorized } from '../../../../hooks/useExpireSessionOnUnauthorized';
import { useProfilePicturePrompt } from '../../../../hooks/useProfilePicturePrompt';
import { PushNotificationPrompt } from '../../../notifications/PushNotificationPrompt';
import { ProfilePicturePromptModal } from '../../../user/ProfilePicturePromptModal';
import { MobileBottomNavigation } from '../../MobileBottomNavigation';
import { MobileTopBar } from '../../MobileTopBar';
import { SideNavigation } from '../../SideNavigation';

const MID_FLOW_PATH = /^\/(secret-santas|wishlists)\/./;

export const AuthenticatedContainerOutlet = () => {
  const currentUserQuery = useUserProfileCurrentUserQuery(undefined, { select: d => d.currentUser });
  const { data } = currentUserQuery;
  const user = data?.__typename === 'CurrentUser' ? data : undefined;
  const location = useLocation();
  const dispatch = useDispatch();
  const isMobile = !useBreakpoint('md');
  // Someone who just signed up lands here to share or join something: let them finish first
  const isMidFlow = MID_FLOW_PATH.test(location.pathname);
  const isAdminRoute = location.pathname.startsWith('/admin');
  const { shouldShowPrompt, handlePromptClosed } = useProfilePicturePrompt({ paused: isMidFlow });

  // A rejected token leaves the layout half logged in: end the session instead.
  useExpireSessionOnUnauthorized(currentUserQuery);

  useEffect(() => {
    if (user) {
      dispatch(
        setUser({
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          birthday: user.birthday ?? undefined,
          pictureUrl: user.pictureUrl ?? undefined,
          accounts: user.accounts ?? [],
        }),
      );
    }
  }, [user, dispatch]);

  return (
    <>
      <SideNavigation />

      {isMobile && <MobileTopBar />}

      <main className="max-md:pt-[calc(3.5rem+env(safe-area-inset-top))] max-md:pb-[calc(4rem+env(safe-area-inset-bottom))] md:ml-70">
        {isAdminRoute ? (
          <Outlet />
        ) : (
          <div className="mx-auto w-full max-w-6xl px-4 pt-5 pb-24 md:px-8 md:pt-8">
            <Outlet />
          </div>
        )}
      </main>

      {isMobile && <MobileBottomNavigation />}

      {/* Profile Picture Suggestion Modal */}
      <ProfilePicturePromptModal open={shouldShowPrompt} onClose={() => handlePromptClosed()} />

      {/* Push notifications, offered on phones as soon as the app opens */}
      {isMobile && <PushNotificationPrompt blocked={shouldShowPrompt || isMidFlow} />}
    </>
  );
};
