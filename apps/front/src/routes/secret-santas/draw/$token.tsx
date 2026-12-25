import { createFileRoute } from '@tanstack/react-router';

import { PublicRouteErrorScreen } from '../../../components/common/PublicRouteErrorScreen';
import { SecretSantaGuestDrawPage } from '../../../components/secret-santa/standalone/SecretSantaGuestDrawPage';

export const Route = createFileRoute('/secret-santas/draw/$token')({
  errorComponent: PublicRouteErrorScreen,
  component: () => {
    const { token } = Route.useParams();
    return <SecretSantaGuestDrawPage token={token} />;
  },
});
