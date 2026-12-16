import type {
  AttendeeId,
  EventId,
  ItemId,
  PushSubscriptionId,
  SecretSantaId,
  SecretSantaUserId,
  UserAccountId,
  UserEmailChangeVerificationId,
  UserId,
  UserPasswordVerificationId,
  UserSessionId,
  WishlistId,
} from '@wishlist/common';

import { brandedUuid } from './helpers';

export const eventId = brandedUuid<EventId>();
export const attendeeId = brandedUuid<AttendeeId>();
export const userId = brandedUuid<UserId>();
export const userPasswordVerificationId = brandedUuid<UserPasswordVerificationId>();
export const userEmailChangeVerificationId = brandedUuid<UserEmailChangeVerificationId>();
export const pushSubscriptionId = brandedUuid<PushSubscriptionId>();
export const userAccountId = brandedUuid<UserAccountId>();
export const userSessionId = brandedUuid<UserSessionId>();
export const secretSantaId = brandedUuid<SecretSantaId>();
export const secretSantaUserId = brandedUuid<SecretSantaUserId>();
export const wishlistId = brandedUuid<WishlistId>();
export const itemId = brandedUuid<ItemId>();
