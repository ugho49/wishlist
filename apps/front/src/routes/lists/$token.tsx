import type { ItemId } from '@wishlist/common';

import { createFileRoute } from '@tanstack/react-router';
import z from 'zod';

import { PublicRouteErrorScreen } from '../../components/common/PublicRouteErrorScreen';
import { PublicWishlistPage } from '../../components/wishlist/public/PublicWishlistPage';

export const Route = createFileRoute('/lists/$token')({
  validateSearch: z.object({
    /** Back from signing up: the item to reserve right away. */
    reserve: z
      .string()
      .transform(id => id as ItemId)
      .optional()
      .catch(undefined),
  }),
  errorComponent: PublicRouteErrorScreen,
  component: () => {
    const { token } = Route.useParams();
    return <PublicWishlistPage token={token} />;
  },
});
