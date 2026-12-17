import type { NotificationPreferencesRepository } from '../../domain/repository/notification-preferences.repository';

import { type UserId, uuid } from '@wishlist/common';

import { createMock } from '../../../../test-utils/mocks';
import { NotificationPreferences } from '../../domain/model/notification-preferences.model';
import { NotificationChannel } from '../../domain/notification-channel.enum';
import { NotificationType } from '../../domain/notification-type.enum';
import { GetNotificationPreferencesByUserIdsUseCase } from './get-notification-preferences-by-user-ids.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('GetNotificationPreferencesByUserIdsUseCase', () => {
  const notificationPreferencesRepository = createMock<NotificationPreferencesRepository>();

  let useCase: GetNotificationPreferencesByUserIdsUseCase;
  let userId: UserId;
  let otherUserId: UserId;

  beforeEach(() => {
    mock.clearAllMocks();
    userId = uuid() as UserId;
    otherUserId = uuid() as UserId;

    notificationPreferencesRepository.findByUserIds.mockResolvedValue([
      NotificationPreferences.defaults(userId).withChannel(NotificationType.NEW_ITEMS, NotificationChannel.NONE),
      NotificationPreferences.defaults(otherUserId),
    ]);

    useCase = new GetNotificationPreferencesByUserIdsUseCase(notificationPreferencesRepository);
  });

  it('should index the preferences by user', async () => {
    const result = await useCase.execute({ userIds: [userId, otherUserId] });

    expect(notificationPreferencesRepository.findByUserIds).toHaveBeenCalledWith([userId, otherUserId]);
    expect(result.get(userId)?.channelFor(NotificationType.NEW_ITEMS)).toBe(NotificationChannel.NONE);
    expect(result.get(otherUserId)?.all()).toEqual(NotificationPreferences.defaults(otherUserId).all());
  });
});
