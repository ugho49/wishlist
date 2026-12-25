import type { UserId } from '@wishlist/common';
import type { ItemTaker, WishlistItem } from '../domain/model/wishlist-item.model';

import {
  type Item as GqlItem,
  type ItemTaker as GqlItemTaker,
  type ReservedItem as GqlReservedItem,
} from '../../gql/generated-types';
import { type ReservedItem } from '../domain/repository/wishlist-item.repository';

const NO_ANONYMOUS_RESERVER: ReadonlySet<UserId> = new Set();

/** An anonymous reservation keeps its date, not who made it (`userId` null, so `user` resolves to null). */
function toGqlItemTaker(taker: ItemTaker, anonymousReservers = NO_ANONYMOUS_RESERVER): GqlItemTaker {
  const isAnonymous = anonymousReservers.has(taker.userId);

  return {
    __typename: 'ItemTaker',
    userId: isAnonymous ? undefined : taker.userId,
    takenAt: taker.takenAt.toISOString(),
    isAnonymous,
  };
}

function toGqlItem(param: {
  item: WishlistItem;
  displayUserAndSuggested: boolean;
  /** Reservers hidden from the current user, see `GetAnonymousReserversUseCase`. */
  anonymousReservers?: ReadonlySet<UserId>;
}): GqlItem {
  const { displayUserAndSuggested, item, anonymousReservers } = param;

  const dto: GqlItem = {
    __typename: 'Item',
    id: item.id,
    name: item.name,
    description: item.description,
    score: item.score,
    url: item.url,
    pictureUrl: item.imageUrl,
    createdAt: item.createdAt.toISOString(),
    takers: [],
  };

  if (displayUserAndSuggested) {
    dto.isSuggested = item.isSuggested;
    dto.takers = item.takers.map(taker => toGqlItemTaker(taker, anonymousReservers));
  }

  return dto;
}

function toGqlReservedItem(item: ReservedItem, anonymousReservers = NO_ANONYMOUS_RESERVER): GqlReservedItem {
  return {
    __typename: 'ReservedItem',
    id: item.id,
    name: item.name,
    description: item.description,
    url: item.url,
    score: item.score,
    pictureUrl: item.pictureUrl,
    takenAt: item.takenAt.toISOString(),
    purchasedAt: item.purchasedAt?.toISOString(),
    wishlistId: item.wishlistId,
    wishlistTitle: item.wishlistTitle,
    hasWishlistAccess: item.hasWishlistAccess,
    wishlistPublicToken: item.wishlistPublicToken,
    ownerFirstName: item.ownerFirstName,
    ownerLastName: item.ownerLastName,
    events: item.events.map(event => ({
      __typename: 'ReservedItemEvent' as const,
      id: event.id,
      title: event.title,
      eventDate: event.eventDate,
    })),
    takers: item.takers.map(taker => {
      const isAnonymous = anonymousReservers.has(taker.userId);

      return {
        __typename: 'ReservedItemTaker' as const,
        userId: isAnonymous ? undefined : taker.userId,
        firstName: isAnonymous ? undefined : taker.firstName,
        lastName: isAnonymous ? undefined : taker.lastName,
        pictureUrl: isAnonymous ? undefined : taker.pictureUrl,
        takenAt: taker.takenAt.toISOString(),
        purchasedAt: taker.purchasedAt?.toISOString(),
        isAnonymous,
      };
    }),
  };
}

export const itemMapper = {
  toGqlItem,
  toGqlItemTaker,
  toGqlReservedItem,
};
