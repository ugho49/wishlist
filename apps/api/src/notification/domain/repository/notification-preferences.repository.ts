import type { UserId } from '@wishlist/common';
import type { NotificationPreferences } from '../model/notification-preferences.model';

export interface NotificationPreferencesRepository {
  /** The user's preferences, the defaults when they never changed any. */
  findByUserId(userId: UserId): Promise<NotificationPreferences>;
  /** The preferences of every given user, in the same order (the defaults for those who never changed any). */
  findByUserIds(userIds: UserId[]): Promise<NotificationPreferences[]>;
  save(preferences: NotificationPreferences): Promise<void>;
}
