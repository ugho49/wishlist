import type { EventId, ItemId, UserId, WishlistId } from '@wishlist/common';
import type { DrizzleTransaction } from '../../../core/database/transaction-manager';
import type { WishlistItem } from '../model/wishlist-item.model';

export interface NewItemNotificationRow {
  wishlistId: WishlistId;
  wishlistTitle: string;
  ownerId: UserId;
  ownerName: string;
  nbNewItems: number;
  eventId: EventId;
  eventTitle: string;
  /** ISO date (yyyy-MM-dd). */
  eventDate: string;
  recipientUserId: UserId;
  recipientEmail: string;
}

export type ReservedItemEvent = {
  id: EventId;
  title: string;
  eventDate: string;
};

export type ReservedItemTaker = {
  userId: UserId;
  firstName: string;
  lastName: string;
  pictureUrl?: string;
  takenAt: Date;
  purchasedAt?: Date;
};

export type ReservedItemPeriod = 'all' | 'reserved' | 'past';

export type ReservedItem = {
  id: ItemId;
  name: string;
  description?: string;
  url?: string;
  score?: number;
  pictureUrl?: string;
  takenAt: Date;
  /** When the current user marked the gift as bought. */
  purchasedAt?: Date;
  wishlistId: WishlistId;
  wishlistTitle: string;
  /** False when the gift was reserved through the public link of a list the user is not a member of. */
  hasWishlistAccess: boolean;
  /** The public link of the list, while it is open. */
  wishlistPublicToken?: string;
  ownerFirstName: string;
  /** Only with access to the list: its public page shows the first name alone. */
  ownerLastName?: string;
  /** Only the events the user takes part in: the public page of a list does not show the others either. */
  events: ReservedItemEvent[];
  takers: ReservedItemTaker[];
};

export interface WishlistItemRepository {
  newId(): ItemId;
  findById(id: ItemId): Promise<WishlistItem | undefined>;
  findByIds(ids: ItemId[]): Promise<WishlistItem[]>;
  findByIdOrFail(id: ItemId): Promise<WishlistItem>;
  /**
   * Makes the other transactions that lock this item wait for the end of this one, and returns its state once locked:
   * nobody reserves it while it is reserved, changed or deleted.
   */
  lockByIdOrFail(id: ItemId, tx: DrizzleTransaction): Promise<WishlistItem>;
  findByWishlist(wishlistId: WishlistId, tx?: DrizzleTransaction): Promise<WishlistItem[]>;
  findByWishlistIds(wishlistIds: WishlistId[], tx?: DrizzleTransaction): Promise<WishlistItem[]>;
  /** For each list, who reserved one of its items while a draw they shared with the owner was running. */
  findReserversDuringDraw(wishlistIds: WishlistId[]): Promise<Map<WishlistId, UserId[]>>;
  countReservedByUser(params: { wishlistId: WishlistId; userId: UserId }, tx?: DrizzleTransaction): Promise<number>;
  findNewItemNotifications(since: Date): Promise<NewItemNotificationRow[]>;
  findImportableItems(params: { userId: UserId; wishlistId: WishlistId }): Promise<WishlistItem[]>;
  findReservedByUserPaginated(params: {
    userId: UserId;
    period: ReservedItemPeriod;
    pagination: { take: number; skip: number };
  }): Promise<{ items: ReservedItem[]; totalCount: number; purchasedCount: number }>;
  /** Saves the item without its reservations: see `saveReservation`. */
  save(item: WishlistItem, tx?: DrizzleTransaction): Promise<void>;
  /** Saves the reservation of this user, or its removal, and leaves the item and the other reservations alone. */
  saveReservation(params: { item: WishlistItem; userId: UserId }, tx: DrizzleTransaction): Promise<void>;
  delete(id: ItemId, tx?: DrizzleTransaction): Promise<void>;
}
