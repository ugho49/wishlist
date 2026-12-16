import type { SeedDb, UserNotificationPreferenceSeed, UserSeed } from './types';

import { NotificationChannel } from '../../src/notification/domain/notification-channel.enum';
import { NotificationType } from '../../src/notification/domain/notification-type.enum';
import * as schema from '../schema';
import { seedConfig } from './config';
import { chance, insertInBatches } from './helpers';

/** Some users turned the daily digest or the birthday reminder off; the others keep the defaults (no row). */
export async function seedUserNotificationPreferences(
  db: SeedDb,
  deps: { users: readonly UserSeed[] },
): Promise<UserNotificationPreferenceSeed[]> {
  const preferences: UserNotificationPreferenceSeed[] = deps.users.flatMap(user => [
    ...(chance(seedConfig.users.dailyNewItemNotificationProbability)
      ? []
      : [{ userId: user.id, type: NotificationType.NEW_ITEMS, channel: NotificationChannel.NONE }]),
    ...(chance(seedConfig.users.birthdayReminderProbability)
      ? []
      : [{ userId: user.id, type: NotificationType.BIRTHDAY_REMINDER, channel: NotificationChannel.NONE }]),
  ]);

  await insertInBatches(db, schema.userNotificationPreference, preferences);
  return preferences;
}
