import { createFileRoute } from '@tanstack/react-router';

import { SecretSantaGuestDrawPage } from '../../../components/secret-santa/standalone/SecretSantaGuestDrawPage';

export const Route = createFileRoute('/secret-santas/draw/$token')({
  component: () => {
    const { token } = Route.useParams();
    return <SecretSantaGuestDrawPage token={token} />;
  },
});
