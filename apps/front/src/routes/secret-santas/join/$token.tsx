import { createFileRoute } from '@tanstack/react-router';
import z from 'zod';

import { SecretSantaInvitationPage } from '../../../components/secret-santa/standalone/SecretSantaInvitationPage';

export const Route = createFileRoute('/secret-santas/join/$token')({
  validateSearch: z.object({
    /** Back from signing up: joins right away. */
    join: z.boolean().optional().catch(undefined),
  }),
  component: () => {
    const { token } = Route.useParams();
    return <SecretSantaInvitationPage token={token} />;
  },
});
