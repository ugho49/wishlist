import type {
  AttendeeId,
  EventId,
  ItemId,
  PushSubscriptionId,
  SecretSantaId,
  SecretSantaUserId,
  UserAccountId,
  UserId,
  UserSessionId,
  WishlistId,
} from '@wishlist/common';

import z from 'zod';

// What the `uuid` type of PostgreSQL accepts: anything else would only fail in a query
const RawIdSchema = z.guid();

const idSchema = <Id extends string>() => RawIdSchema.transform(value => value as Id);

export const AttendeeIdSchema = idSchema<AttendeeId>();
export const EventIdSchema = idSchema<EventId>();
export const ItemIdSchema = idSchema<ItemId>();
export const PushSubscriptionIdSchema = idSchema<PushSubscriptionId>();
export const SecretSantaIdSchema = idSchema<SecretSantaId>();
export const SecretSantaUserIdSchema = idSchema<SecretSantaUserId>();
export const UserAccountIdSchema = idSchema<UserAccountId>();
export const UserIdSchema = idSchema<UserId>();
export const UserSessionIdSchema = idSchema<UserSessionId>();
export const WishlistIdSchema = idSchema<WishlistId>();

/** For the id in the address of a page: a link cut in half leads nowhere, which is « not found » and not an invalid input. */
export const isId = (value: string): boolean => RawIdSchema.safeParse(value).success;
