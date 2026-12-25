import { createFileRoute } from '@tanstack/react-router';

import { PublicRouteErrorScreen } from '../../../components/common/PublicRouteErrorScreen';
import { GuestInvitationsPage } from '../../../components/stop-emails/GuestInvitationsPage';

export const Route = createFileRoute('/stop-emails/invitations/$token')({
  errorComponent: PublicRouteErrorScreen,
  component: () => {
    const { token } = Route.useParams();
    return <GuestInvitationsPage token={token} />;
  },
});
