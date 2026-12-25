import { relations, sql } from 'drizzle-orm';
import { boolean, check, date, foreignKey, index, pgEnum, pgTable, text, unique, varchar } from 'drizzle-orm/pg-core';

import { WishlistMode } from '../../src/wishlist/domain/wishlist-mode.enum';
import { WishlistOccasion } from '../../src/wishlist/domain/wishlist-occasion.enum';
import { tsEnumToPgEnum } from '../enum';
import { timestamps } from '../helpers';
import { userId, wishlistId } from '../ids';
import { eventWishlist } from './event-wishlist.schema';
import { item } from './item.schema';
import { user } from './user.schema';

export const wishlistModeEnum = pgEnum('wishlist_mode', tsEnumToPgEnum(WishlistMode));

export const wishlistOccasionEnum = pgEnum('wishlist_occasion', tsEnumToPgEnum(WishlistOccasion));

export const wishlist = pgTable(
  'wishlist',
  {
    id: wishlistId().primaryKey().notNull(),
    title: varchar({ length: 100 }).notNull(),
    description: text(),
    ownerId: userId('owner_id').notNull(),
    coOwnerId: userId('co_owner_id'),
    mode: wishlistModeEnum().default(WishlistMode.SURPRISE).notNull(),
    logoUrl: varchar('logo_url', { length: 1000 }),
    isPublic: boolean('is_public').default(false).notNull(),
    /** Kept when the list goes back to private, so that a link already sent works again if it reopens. */
    publicToken: varchar('public_token', { length: 40 }),
    occasion: wishlistOccasionEnum(),
    occasionDate: date('occasion_date', { mode: 'string' }),
    ...timestamps,
  },
  table => [
    foreignKey({ columns: [table.ownerId], foreignColumns: [user.id] }).onDelete('cascade'),
    foreignKey({ columns: [table.coOwnerId], foreignColumns: [user.id] }).onDelete('set null'),
    unique('wishlist_public_token_key').on(table.publicToken),
    index('wishlist_owner_id_idx').on(table.ownerId),
    index('wishlist_co_owner_id_idx').on(table.coOwnerId),
    check('chk_public_token', sql`NOT is_public OR public_token IS NOT NULL`),
    check('chk_co_owner', sql`co_owner_id IS DISTINCT FROM owner_id`),
  ],
);

export const wishlistRelations = relations(wishlist, ({ one, many }) => ({
  owner: one(user, {
    fields: [wishlist.ownerId],
    references: [user.id],
    relationName: 'ownedWishlists',
  }),
  coOwner: one(user, {
    fields: [wishlist.coOwnerId],
    references: [user.id],
    relationName: 'coOwnedWishlists',
  }),
  items: many(item),
  eventWishlists: many(eventWishlist),
}));
