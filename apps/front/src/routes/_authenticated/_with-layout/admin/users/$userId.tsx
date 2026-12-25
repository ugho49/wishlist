import type { UserId } from '@wishlist/common';

import { createFileRoute } from '@tanstack/react-router';
import z from 'zod';

import { AdminUserPage } from '../../../../../components/user/admin/AdminUserPage';
import { AdminUserTab } from '../../../../../components/user/admin/admin-user-tab';
import { pageSearchParam } from '../../../../../utils/validation';

export const Route = createFileRoute('/_authenticated/_with-layout/admin/users/$userId')({
  params: {
    parse: params => ({ userId: params.userId as UserId }),
  },
  validateSearch: z.object({
    eventPage: pageSearchParam(),
    wishlistPage: pageSearchParam(),
    eventSearch: z.string().optional().default(''),
    tab: z.enum(AdminUserTab).optional().catch(AdminUserTab.profile).default(AdminUserTab.profile),
  }),
  component: () => {
    const { userId } = Route.useParams();
    return <AdminUserPage userId={userId} />;
  },
});
