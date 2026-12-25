import { createFileRoute } from '@tanstack/react-router';
import z from 'zod';

import { AdminListEventsPage } from '../../../../../components/event/admin/AdminListEventsPage';
import { EventKind } from '../../../../../gql';
import { pageSearchParam } from '../../../../../utils/validation';

export const Route = createFileRoute('/_authenticated/_with-layout/admin/events/')({
  component: () => <AdminListEventsPage />,
  validateSearch: z.object({
    page: pageSearchParam(),
    search: z.string().optional().default(''),
    kind: z.enum(EventKind).optional().catch(EventKind.Event).default(EventKind.Event),
  }),
});
