import type { EventId } from '@wishlist/common';

import { createFileRoute } from '@tanstack/react-router';
import z from 'zod';

import { StandaloneSecretSantaPage } from '../../../../components/secret-santa/standalone/StandaloneSecretSantaPage';

export const Route = createFileRoute('/_authenticated/_with-layout/secret-santas/$eventId')({
  params: {
    parse: params => ({ eventId: params.eventId as EventId }),
  },
  validateSearch: z.object({
    /** Right after the creation: puts the link to share forward. */
    created: z.boolean().optional().catch(undefined),
  }),
  component: () => {
    const { eventId } = Route.useParams();
    return <StandaloneSecretSantaPage eventId={eventId} />;
  },
});
