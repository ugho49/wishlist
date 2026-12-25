import type { EventId, ItemId, UserId, WishlistId } from '@wishlist/common';
import type { DrizzleTransaction } from '../../core/database/transaction-manager';
import type { WishlistItem } from './wishlist-item.model';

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
  /** Locks the item until the end of the transaction, so that two people cannot reserve it at the same time. */
  findByIdForUpdate(id: ItemId, tx: DrizzleTransaction): Promise<WishlistItem | undefined>;
  findByWishlist(wishlistId: WishlistId): Promise<WishlistItem[]>;
  findByWishlistIds(wishlistIds: WishlistId[]): Promise<WishlistItem[]>;
  /** For each list, who reserved one of its items while a draw they shared with the owner was running. */
  findReserversDuringDraw(wishlistIds: WishlistId[]): Promise<Map<WishlistId, UserId[]>>;
  findNewItemNotifications(since: Date): Promise<NewItemNotificationRow[]>;
  findImportableItems(params: { userId: UserId; wishlistId: WishlistId }): Promise<WishlistItem[]>;
  findReservedByUserPaginated(params: {
    userId: UserId;
    period: ReservedItemPeriod;
    pagination: { take: number; skip: number };
  }): Promise<{ items: ReservedItem[]; totalCount: number; purchasedCount: number }>;
  save(item: WishlistItem, tx?: DrizzleTransaction): Promise<void>;
  delete(id: ItemId, tx?: DrizzleTransaction): Promise<void>;
}
