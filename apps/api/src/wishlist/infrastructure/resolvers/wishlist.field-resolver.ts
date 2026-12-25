import type { ICurrentUser } from '@wishlist/common';

import { Loader, Parent, ResolveField, Resolver } from '@znight/graphql';
import { NotFoundException } from '@znight/http';

import { CurrentUser } from '../../../auth/infrastructure/decorators/user.decorator';
import { EventsById } from '../../../event/infrastructure/event.dataloader';
import {
  type Event as GqlEvent,
  type Item as GqlItem,
  type User as GqlUser,
  type Wishlist as GqlWishlist,
  WishlistMode as GqlWishlistMode,
} from '../../../gql/generated-types';
import { WishlistItem } from '../../../item/domain/model/wishlist-item.model';
import { AnonymousReserversByWishlistId, ItemsByWishlistId } from '../../../item/infrastructure/item.dataloader';
import { itemMapper } from '../../../item/infrastructure/item.mapper';
import { UsersById } from '../../../user/infrastructure/user.dataloader';
import { wishlistMapper } from '../wishlist.mapper';

@Resolver('Wishlist')
export class WishlistFieldResolver {
  @ResolveField()
  async owner(@Parent() wishlist: GqlWishlist, @Loader() usersLoader: Loader<UsersById>): Promise<GqlUser> {
    const owner = await usersLoader.load(wishlist.ownerId);
    if (!owner) {
      throw new NotFoundException(`Owner with id ${wishlist.ownerId} of wishlist ${wishlist.id} not found`);
    }
    return owner;
  }

  @ResolveField()
  async coOwner(
    @Parent() wishlist: GqlWishlist,
    @Loader() usersLoader: Loader<UsersById>,
  ): Promise<GqlUser | undefined> {
    if (!wishlist.coOwnerId) return Promise.resolve(undefined);
    const coOwner = await usersLoader.load(wishlist.coOwnerId);
    if (!coOwner) {
      throw new NotFoundException(`Co-owner with id ${wishlist.coOwnerId} of wishlist ${wishlist.id} not found`);
    }
    return coOwner;
  }

  @ResolveField()
  async events(@Parent() wishlist: GqlWishlist, @Loader() eventsLoader: Loader<EventsById>): Promise<GqlEvent[]> {
    if (wishlist.eventIds.length === 0) return [];
    const events = await eventsLoader.loadMany(wishlist.eventIds);
    // Filter out null values (events user doesn't have access to)
    return events.filter((event): event is GqlEvent => event !== null);
  }

  @ResolveField()
  async items(
    @Parent() wishlist: GqlWishlist,
    @CurrentUser() currentUser: ICurrentUser,
    @Loader() itemsLoader: Loader<ItemsByWishlistId>,
    @Loader() anonymousReserversLoader: Loader<AnonymousReserversByWishlistId>,
  ): Promise<GqlItem[]> {
    const isManager = currentUser.id === wishlist.ownerId || currentUser.id === wishlist.coOwnerId;
    const isSurpriseForUser = wishlist.mode === GqlWishlistMode.Surprise && isManager;
    // The admin screens show every reserver
    const isAdminView = wishlistMapper.isAdminView(wishlist);

    const [items, anonymousReservers] = await Promise.all([
      itemsLoader.load(wishlist.id),
      isAdminView ? undefined : anonymousReserversLoader.load(wishlist.id),
    ]);

    const displayUserAndSuggested = WishlistItem.canDisplaySensitiveInformations({ isSurpriseForUser });

    return items
      .filter(item => WishlistItem.canShowItem({ item, isSurpriseForUser }))
      .map(item => itemMapper.toGqlItem({ item, displayUserAndSuggested, anonymousReservers }));
  }
}
