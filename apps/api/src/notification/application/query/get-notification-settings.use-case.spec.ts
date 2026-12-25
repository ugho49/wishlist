import type { NotificationPreferencesRepository } from '../../domain/repository/notification-preferences.repository';
import type { PushSubscriptionRepository } from '../../domain/repository/push-subscription.repository';

import { PushSubscriptionBuilder } from '../../../../test-utils/builders/push-subscription.builder';
import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { WebPushSender } from '../../../core/push/web-push.sender';
import { type User } from '../../../user/domain/model/user.model';
import { NotificationPreferences } from '../../domain/model/notification-preferences.model';
import { type PushSubscription } from '../../domain/model/push-subscription.model';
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
  let devices: PushSubscription[];

  beforeEach(() => {
    mock.clearAllMocks();
    user = new UserBuilder().build();
    devices = [
      new PushSubscriptionBuilder().withUserId(user.id).build(),
      new PushSubscriptionBuilder().withUserId(user.id).build(),
    ];

    notificationPreferencesRepository.findByUserId.mockResolvedValue(
      NotificationPreferences.defaults(user.id).withChannel(
        NotificationType.BIRTHDAY_REMINDER,
        NotificationChannel.NONE,
      ),
    );
    pushSubscriptionRepository.findByUserId.mockResolvedValue(devices);
    webPushSender.getPublicKey.mockReturnValue('BPublicKey');

    useCase = new GetNotificationSettingsUseCase(
      notificationPreferencesRepository,
      pushSubscriptionRepository,
      webPushSender,
    );
  });

  it('should return every preference, the public key and the devices of the user', async () => {
    const settings = await useCase.execute({ currentUser: toCurrentUser(user) });

    expect(settings.pushPublicKey).toBe('BPublicKey');
    expect(settings.pushDevices).toEqual(devices);
    expect(settings.preferences).toHaveLength(7);
    expect(settings.preferences).toContainEqual({
      type: NotificationType.BIRTHDAY_REMINDER,
      channel: NotificationChannel.NONE,
    });
    expect(pushSubscriptionRepository.findByUserId).toHaveBeenCalledWith(user.id);
  });

  it('should return no public key when push is not configured', async () => {
    webPushSender.getPublicKey.mockReturnValueOnce(undefined);

    const settings = await useCase.execute({ currentUser: toCurrentUser(user) });

    expect(settings.pushPublicKey).toBeUndefined();
  });
});
