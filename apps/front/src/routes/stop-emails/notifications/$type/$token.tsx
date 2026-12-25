import { createFileRoute } from '@tanstack/react-router';

import { PublicRouteErrorScreen } from '../../../../components/common/PublicRouteErrorScreen';
import { TurnOffNotificationPage } from '../../../../components/stop-emails/TurnOffNotificationPage';

export const Route = createFileRoute('/stop-emails/notifications/$type/$token')({
  errorComponent: PublicRouteErrorScreen,
  component: () => {
    const { type, token } = Route.useParams();
    return <TurnOffNotificationPage slug={type} token={token} />;
  },
});
