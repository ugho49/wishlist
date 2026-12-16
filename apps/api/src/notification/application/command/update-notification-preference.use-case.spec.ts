import type { NotificationPreferencesRepository } from '../../domain/repository/notification-preferences.repository';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { type User } from '../../../user/domain/model/user.model';
import { NotificationPreferences } from '../../domain/model/notification-preferences.model';
import { NotificationChannel } from '../../domain/notification-channel.enum';
import { NotificationType } from '../../domain/notification-type.enum';
import { UpdateNotificationPreferenceUseCase } from './update-notification-preference.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('UpdateNotificationPreferenceUseCase', () => {
  const notificationPreferencesRepository = createMock<NotificationPreferencesRepository>();

  let useCase: UpdateNotificationPreferenceUseCase;
  let user: User;

  beforeEach(() => {
    mock.clearAllMocks();
    user = new UserBuilder().build();
    notificationPreferencesRepository.findByUserId.mockResolvedValue(
      NotificationPreferences.defaults(user.id).withChannel(NotificationType.NEW_ITEMS, NotificationChannel.NONE),
    );

    useCase = new UpdateNotificationPreferenceUseCase(notificationPreferencesRepository);
  });

  it('should save the new channel and keep the other choices', async () => {
    const { preference } = await useCase.execute({
      currentUser: toCurrentUser(user),
      type: NotificationType.SECRET_SANTA,
      channel: NotificationChannel.PUSH,
    });

    expect(preference).toEqual({ type: NotificationType.SECRET_SANTA, channel: NotificationChannel.PUSH });
    expect(notificationPreferencesRepository.findByUserId).toHaveBeenCalledWith(user.id);
    const saved = notificationPreferencesRepository.save.mock.calls[0]?.[0];
    expect(saved?.userId).toBe(user.id);
    expect(saved?.stored()).toEqual([
      { type: NotificationType.NEW_ITEMS, channel: NotificationChannel.NONE },
      { type: NotificationType.SECRET_SANTA, channel: NotificationChannel.PUSH },
    ]);
  });

  it('should reject turning off a notification that cannot be turned off', async () => {
    const promise = useCase.execute({
      currentUser: toCurrentUser(user),
      type: NotificationType.SECRET_SANTA,
      channel: NotificationChannel.NONE,
    });

    await expect(promise).rejects.toThrow(BusinessRuleException);
    await expect(promise).rejects.toMatchObject({ code: 'NOTIFICATION_CANNOT_BE_DISABLED' });
    expect(notificationPreferencesRepository.save).not.toHaveBeenCalled();
  });
});
