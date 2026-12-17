import type { NotificationPreferences } from '../../domain/model/notification-preferences.model';
import type { NotificationPreferencesRepository } from '../../domain/repository/notification-preferences.repository';

import { type UserId } from '@wishlist/common';
import { Injectable } from '@znight/core';

export type GetNotificationPreferencesByUserIdsInput = {
  userIds: UserId[];
};

/** The notification preferences of each user: the defaults for those who never changed any. */
@Injectable()
export class GetNotificationPreferencesByUserIdsUseCase {
  constructor(private readonly notificationPreferencesRepository: NotificationPreferencesRepository) {}

  async execute(input: GetNotificationPreferencesByUserIdsInput): Promise<Map<UserId, NotificationPreferences>> {
    const preferences = await this.notificationPreferencesRepository.findByUserIds(input.userIds);
    return new Map(preferences.map(userPreferences => [userPreferences.userId, userPreferences]));
  }
}
