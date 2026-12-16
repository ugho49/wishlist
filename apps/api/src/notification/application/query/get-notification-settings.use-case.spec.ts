import type { NotificationPreferencesRepository } from '../../domain/repository/notification-preferences.repository';
import type { PushSubscriptionRepository } from '../../domain/repository/push-subscription.repository';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { WebPushSender } from '../../../core/push/web-push.sender';
import { type User } from '../../../user/domain/model/user.model';
import { NotificationPreferences } from '../../domain/model/notification-preferences.model';
import { NotificationChannel } from '../../domain/notification-channel.enum';
import { NotificationType } from '../../domain/notification-type.enum';
import { GetNotificationSettingsUseCase } from './get-notification-settings.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('GetNotificationSettingsUseCase', () => {
  const notificationPreferencesRepository = createMock<NotificationPreferencesRepository>();
  const pushSubscriptionRepository = createMock<PushSubscriptionRepository>();
  const webPushSender = createMock<WebPushSender>();

  let useCase: GetNotificationSettingsUseCase;
  let user: User;

  beforeEach(() => {
    mock.clearAllMocks();
    user = new UserBuilder().build();

    notificationPreferencesRepository.findByUserId.mockResolvedValue(
      NotificationPreferences.defaults(user.id).withChannel(
        NotificationType.BIRTHDAY_REMINDER,
        NotificationChannel.NONE,
      ),
    );
    pushSubscriptionRepository.countByUserId.mockResolvedValue(2);
    webPushSender.getPublicKey.mockReturnValue('BPublicKey');

    useCase = new GetNotificationSettingsUseCase(
      notificationPreferencesRepository,
      pushSubscriptionRepository,
      webPushSender,
    );
  });

  it('should return every preference, the public key and the number of devices', async () => {
    const settings = await useCase.execute({ currentUser: toCurrentUser(user) });

    expect(settings.pushPublicKey).toBe('BPublicKey');
    expect(settings.pushDeviceCount).toBe(2);
    expect(settings.preferences).toHaveLength(6);
    expect(settings.preferences).toContainEqual({
      type: NotificationType.BIRTHDAY_REMINDER,
      channel: NotificationChannel.NONE,
    });
    expect(pushSubscriptionRepository.countByUserId).toHaveBeenCalledWith(user.id);
  });

  it('should return no public key when push is not configured', async () => {
    webPushSender.getPublicKey.mockReturnValueOnce(undefined);

    const settings = await useCase.execute({ currentUser: toCurrentUser(user) });

    expect(settings.pushPublicKey).toBeUndefined();
  });
});
