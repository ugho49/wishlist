import type { EventId, WishlistId } from '@wishlist/common';

import { createFileRoute } from '@tanstack/react-router';
import z from 'zod';

import { EditWishlistPage } from '../../../../../components/wishlist/EditWishlistPage';
import { EditWishlistTab } from '../../../../../components/wishlist/edit-wishlist-tab';

export const Route = createFileRoute('/_authenticated/_with-layout/wishlists/$wishlistId/edit')({
  params: {
    parse: params => ({ wishlistId: params.wishlistId as WishlistId }),
  },
  validateSearch: z.object({
    tab: z.enum(EditWishlistTab).optional().catch(EditWishlistTab.informations).default(EditWishlistTab.informations),
    fromEvent: z.optional(z.custom<EventId>()),
  }),
  component: () => {
    const { wishlistId } = Route.useParams();
    return <EditWishlistPage wishlistId={wishlistId} />;
  },
});
