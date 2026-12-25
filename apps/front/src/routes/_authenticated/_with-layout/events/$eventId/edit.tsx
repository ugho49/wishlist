import type { EventId } from '@wishlist/common';

import { createFileRoute } from '@tanstack/react-router';
import z from 'zod';

import { EditEventPage } from '../../../../../components/event/EditEventPage';
import { EditEventTab } from '../../../../../components/event/edit-event-tab';

export const Route = createFileRoute('/_authenticated/_with-layout/events/$eventId/edit')({
  validateSearch: z.object({
    tab: z.enum(EditEventTab).optional().catch(EditEventTab.informations).default(EditEventTab.informations),
  }),
  params: {
    parse: params => ({ eventId: params.eventId as EventId }),
  },
  component: () => {
    const { eventId } = Route.useParams();
    return <EditEventPage eventId={eventId} />;
  },
});
