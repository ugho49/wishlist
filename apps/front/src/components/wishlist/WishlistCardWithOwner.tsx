import type { EventId, WishlistId } from '@wishlist/common';

import { useNavigate } from '@tanstack/react-router';
import { Globe } from 'lucide-react';

import { WishlistMode } from '../../gql';
import { getAvatarUrl } from '../../utils/wishlist.utils';
import { Card } from '../common/Card';
import { WishlistAvatar } from './WishlistAvatar';
import { WISHLIST_MODE_LABELS } from './wishlist-mode';

/**
 * Card shown inside an event's wishlist grid. The wishlist data is supplied by
 * the event feature's GraphQL query, so we describe only the fields this card
 * reads (camelCase GraphQL shape).
 */
export type WishlistCardWithOwnerWishlist = {
  id: WishlistId;
  title: string;
  logoUrl?: string | null;
  mode: WishlistMode;
  owner: { firstName: string; lastName: string; pictureUrl?: string | null };
};

export type WishlistCardWithOwnerProps = {
  wishlist: WishlistCardWithOwnerWishlist;
  eventId?: EventId;
};

export const WishlistCardWithOwner = ({ wishlist, eventId }: WishlistCardWithOwnerProps) => {
  const navigate = useNavigate();
  const isShared = wishlist.mode === WishlistMode.Shared;

  return (
    <Card
      onClick={() =>
        navigate({
          to: '/wishlists/$wishlistId',
          params: { wishlistId: wishlist.id },
          search: eventId ? { fromEvent: eventId } : {},
        })
      }
      className="flex h-22 items-center gap-4 p-3 md:p-3"
      hoverable
    >
      <div className="relative shrink-0">
        <WishlistAvatar src={getAvatarUrl({ wishlist, ownerPictureUrl: wishlist.owner.pictureUrl })} />
        {isShared && (
          <span
            role="img"
            aria-label={WISHLIST_MODE_LABELS[WishlistMode.Shared]}
            className="absolute -top-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full bg-success text-success-foreground ring-2 ring-card"
          >
            <Globe className="size-3" />
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate font-heading font-semibold text-lg leading-snug">{wishlist.title}</p>
        <p className="mt-0.5 truncate text-muted-foreground text-sm">
          {wishlist.owner.firstName} {wishlist.owner.lastName}
        </p>
      </div>
    </Card>
  );
};
