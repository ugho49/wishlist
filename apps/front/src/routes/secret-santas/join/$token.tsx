import { createFileRoute } from '@tanstack/react-router';
import z from 'zod';

import { PublicRouteErrorScreen } from '../../../components/common/PublicRouteErrorScreen';
import { SecretSantaInvitationPage } from '../../../components/secret-santa/standalone/SecretSantaInvitationPage';

export const Route = createFileRoute('/secret-santas/join/$token')({
  validateSearch: z.object({
    /** Back from signing up: joins right away. */
    join: z.boolean().optional().catch(undefined),
  }),
  errorComponent: PublicRouteErrorScreen,
  component: () => {
    const { token } = Route.useParams();
    return <SecretSantaInvitationPage token={token} />;
  },
});
