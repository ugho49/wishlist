import { createFileRoute } from '@tanstack/react-router';
import { SEO } from '@wishlist/front-components/SEO';
import z from 'zod';

import { ReservedItemsListPage } from '../../../../components/item/ReservedItemsListPage';
import { pageSearchParam } from '../../../../utils/validation';

export const Route = createFileRoute('/_authenticated/_with-layout/reserved-items/')({
  validateSearch: z.object({
    page: pageSearchParam(),
    period: z.enum(['all', 'reserved', 'past']).optional().default('reserved'),
  }),
  component: () => (
    <>
      <SEO
        title="Cadeaux réservés"
        description="Retrouvez les cadeaux que vous avez réservés."
        canonical="/reserved-items"
      />
      <ReservedItemsListPage />
    </>
  ),
});
