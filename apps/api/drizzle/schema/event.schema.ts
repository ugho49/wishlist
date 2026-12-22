import { relations, sql } from 'drizzle-orm';
import { date, index, pgEnum, pgTable, text, unique, varchar } from 'drizzle-orm/pg-core';

import { EventKind } from '../../src/event/domain/event-kind.enum';
import { tsEnumToPgEnum } from '../enum';
import { timestamps } from '../helpers';
import { eventId } from '../ids';
import { eventAttendee } from './event-attendee.schema';
import { eventWishlist } from './event-wishlist.schema';
import { secretSanta } from './secret-santa.schema';

export const eventKindEnum = pgEnum('event_kind', tsEnumToPgEnum(EventKind));

export const event = pgTable(
  'event',
  {
    id: eventId().primaryKey().notNull(),
    title: varchar({ length: 100 }).notNull(),
    description: text(),
    icon: varchar({ length: 10 }),
    eventDate: date('event_date').notNull(),
    kind: eventKindEnum().default(EventKind.EVENT).notNull(),
    shareToken: varchar('share_token', { length: 40 }),
    ...timestamps,
  },
  table => [
    index('event_title_trgm_idx').using('gin', sql`${table.title} gin_trgm_ops`),
    unique('event_share_token_key').on(table.shareToken),
  ],
);

export const eventRelations = relations(event, ({ many }) => ({
  attendees: many(eventAttendee),
  secretSantas: many(secretSanta),
  eventWishlists: many(eventWishlist),
}));
