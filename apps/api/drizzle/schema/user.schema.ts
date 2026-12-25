import { relations, sql } from 'drizzle-orm';
import { boolean, date, pgEnum, pgTable, uniqueIndex, varchar } from 'drizzle-orm/pg-core';

import { Authorities } from '../../src/user/domain/authorities.enum';
import { SignupSource } from '../../src/user/domain/signup-source.enum';
import { tsEnumToPgEnum } from '../enum';
import { timestamps, timestampWithTimezone } from '../helpers';
import { userId } from '../ids';
import { itemTaker } from './item-taker.schema';
import { userAccount } from './user-account.schema';
import { userEmailChangeVerification } from './user-email-change-verification.schema';
import { userPasswordVerification } from './user-password-verification.schema';
import { userSession } from './user-session.schema';
import { wishlist } from './wishlist.schema';

export const userAuthoritiesEnum = pgEnum('user_authorities', tsEnumToPgEnum(Authorities));

export const signupSourceEnum = pgEnum('signup_source', tsEnumToPgEnum(SignupSource));

export const user = pgTable(
  'user',
  {
    id: userId().primaryKey().notNull(),
    email: varchar({ length: 200 }).notNull(),
    /** When its owner proved that they read this address. Null since the sign-up otherwise. */
    emailVerifiedAt: timestampWithTimezone('email_verified_at'),
    firstName: varchar('first_name', { length: 50 }).notNull(),
    lastName: varchar('last_name', { length: 50 }).notNull(),
    birthday: date(),
    signupSource: signupSourceEnum('signup_source'),
    signupSourceDetail: varchar('signup_source_detail', { length: 200 }),
    isEnabled: boolean('is_enabled').default(true).notNull(),
    authorities: userAuthoritiesEnum().array().default([Authorities.ROLE_USER]).notNull(),
    pictureUrl: varchar('picture_url', { length: 1000 }),
    ...timestamps,
  },
  _ => [uniqueIndex('user_email_unique_idx').using('btree', sql`lower((email)::text)`)],
);

export const userRelations = relations(user, ({ many }) => ({
  passwordVerifications: many(userPasswordVerification),
  emailChangeVerifications: many(userEmailChangeVerification),
  accounts: many(userAccount),
  sessions: many(userSession),
  wishlists: many(wishlist, { relationName: 'ownedWishlists' }),
  coOwnedWishlists: many(wishlist, { relationName: 'coOwnedWishlists' }),
  itemTakers: many(itemTaker),
}));
