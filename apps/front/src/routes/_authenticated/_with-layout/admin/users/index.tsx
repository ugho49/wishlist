import { createFileRoute } from '@tanstack/react-router';
import z from 'zod';

import { AdminListUsers } from '../../../../../components/user/admin/AdminListUsers';
import { pageSearchParam } from '../../../../../utils/validation';

export const Route = createFileRoute('/_authenticated/_with-layout/admin/users/')({
  component: () => <AdminListUsers />,
  validateSearch: z.object({
    page: pageSearchParam(),
    search: z.string().optional().default(''),
  }),
});
