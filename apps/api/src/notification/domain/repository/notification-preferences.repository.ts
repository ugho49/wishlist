import type { UserId } from '@wishlist/common';
import type { NotificationPreferences } from '../model/notification-preferences.model';

export interface NotificationPreferencesRepository {
  /** The user's preferences, the defaults when they never changed any. */
  findByUserId(userId: UserId): Promise<NotificationPreferences>;
  save(preferences: NotificationPreferences): Promise<void>;
}
