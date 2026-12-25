import type { EventId, UserId, WishlistId } from '@wishlist/common';
import type { DrizzleTransaction } from '../../../core/database/transaction-manager';
import type { Wishlist } from '../model/wishlist.model';

export interface WishlistRepository {
  newId(): WishlistId;
  findById(wishlistId: WishlistId): Promise<Wishlist | undefined>;
  findByIdOrFail(wishlistId: WishlistId): Promise<Wishlist>;
  findByIds(wishlistIds: WishlistId[], tx?: DrizzleTransaction): Promise<Wishlist[]>;
  /**
   * Makes the other transactions that lock these lists wait for the end of this one, and returns their state once
   * locked. An event is always locked before its lists.
   */
  lockByIds(wishlistIds: WishlistId[], tx: DrizzleTransaction): Promise<Wishlist[]>;
  /** Like {@link lockByIds}, for a single list. */
  lockByIdOrFail(wishlistId: WishlistId, tx: DrizzleTransaction): Promise<Wishlist>;
  /** Those of the lists that `hasAccess` opens to the user. */
  findAccessibleByIds(params: { wishlistIds: WishlistId[]; userId: UserId }): Promise<Wishlist[]>;
  /** Only while the list is public. */
  findByPublicToken(token: string): Promise<Wishlist | undefined>;
  findByEvent(eventId: EventId, tx?: DrizzleTransaction): Promise<Wishlist[]>;
  findByOwner(ownerId: UserId, tx?: DrizzleTransaction): Promise<Wishlist[]>;
  /** The lists linked to one of these events with at least one item added by their managers (not suggested). */
  findFilledByEventIds(eventIds: EventId[], tx?: DrizzleTransaction): Promise<Wishlist[]>;
  findByUserPaginated(params: {
    userId: UserId;
    pagination: { take: number; skip: number };
  }): Promise<{ wishlists: Wishlist[]; totalCount: number }>;
  hasAccess(params: { wishlistId: WishlistId; userId: UserId }): Promise<boolean>;
  save(wishlist: Wishlist, tx?: DrizzleTransaction): Promise<void>;
  delete(wishlistId: WishlistId, tx?: DrizzleTransaction): Promise<void>;
}
