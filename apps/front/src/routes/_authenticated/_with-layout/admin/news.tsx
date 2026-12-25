import { createFileRoute } from '@tanstack/react-router';

import { AdminNewsPage } from '../../../../components/admin/news/AdminNewsPage';

export const Route = createFileRoute('/_authenticated/_with-layout/admin/news')({
  component: () => <AdminNewsPage />,
});
