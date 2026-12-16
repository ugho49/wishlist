import type { UserId } from '@wishlist/common';
import type { NotificationPreferencesRepository } from '../domain/repository/notification-preferences.repository';
import type { PushSubscriptionRepository } from '../domain/repository/push-subscription.repository';
import type { Notification } from './notifier';

import { uuid } from '@wishlist/common';

import { PushSubscriptionBuilder } from '../../../test-utils/builders/push-subscription.builder';
import { createMock } from '../../../test-utils/mocks';
import { MailService } from '../../core/mail/mail.service';
import { MailTemplate } from '../../core/mail/mail.type';
import { PushService } from '../../core/push/push.service';
import { WebPushSender } from '../../core/push/web-push.sender';
import { NotificationPreferences } from '../domain/model/notification-preferences.model';
import { NotificationChannel } from '../domain/notification-channel.enum';
import { NotificationType } from '../domain/notification-type.enum';
import { Notifier } from './notifier';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('Notifier', () => {
  const mailService = createMock<MailService>();
  const pushService = createMock<PushService>();
  const webPushSender = createMock<WebPushSender>();
  const notificationPreferencesRepository = createMock<NotificationPreferencesRepository>();
  const pushSubscriptionRepository = createMock<PushSubscriptionRepository>();

  let notifier: Notifier;
  let userId: UserId;
  let notification: Notification;

  const preferencesWith = (channel: NotificationChannel) =>
    NotificationPreferences.defaults(userId).withChannel(NotificationType.NEW_ITEMS, channel);

  beforeEach(() => {
    mock.clearAllMocks();
    userId = uuid() as UserId;
    notification = {
      type: NotificationType.NEW_ITEMS,
      recipient: { email: 'recipient@test.fr', userId },
      mail: {
        subject: 'Marie a ajouté des souhaits',
        template: MailTemplate.NEW_ITEMS_REMINDER,
        context: { updates: [] },
      },
      push: { title: 'Marie a ajouté des souhaits', body: '2 nouveaux souhaits', url: 'http://front/wishlists/1' },
    };

    webPushSender.isEnabled.mockReturnValue(true);
    notificationPreferencesRepository.findByUserId.mockResolvedValue(NotificationPreferences.defaults(userId));
    pushSubscriptionRepository.findByUserId.mockResolvedValue([]);

    notifier = new Notifier(
      mailService,
      pushService,
      webPushSender,
      notificationPreferencesRepository,
      pushSubscriptionRepository,
    );
  });

  it('should only send the email to a recipient without account', async () => {
    await notifier.notify({ ...notification, recipient: { email: 'guest@test.fr' } });

    expect(mailService.sendMail).toHaveBeenCalledWith({ ...notification.mail, to: 'guest@test.fr' });
    expect(notificationPreferencesRepository.findByUserId).not.toHaveBeenCalled();
    expect(pushService.sendPush).not.toHaveBeenCalled();
  });

  it('should send nothing when the user turned the notification off', async () => {
    notificationPreferencesRepository.findByUserId.mockResolvedValueOnce(preferencesWith(NotificationChannel.NONE));

    await notifier.notify(notification);

    expect(mailService.sendMail).not.toHaveBeenCalled();
    expect(pushService.sendPush).not.toHaveBeenCalled();
  });

  it('should only send the email when the user chose email', async () => {
    notificationPreferencesRepository.findByUserId.mockResolvedValueOnce(preferencesWith(NotificationChannel.EMAIL));

    await notifier.notify(notification);

    expect(mailService.sendMail).toHaveBeenCalledWith({ ...notification.mail, to: 'recipient@test.fr' });
    expect(pushSubscriptionRepository.findByUserId).not.toHaveBeenCalled();
    expect(pushService.sendPush).not.toHaveBeenCalled();
  });

  it('should send the email and a push to every device by default', async () => {
    const phone = new PushSubscriptionBuilder().withUserId(userId).build();
    const laptop = new PushSubscriptionBuilder().withUserId(userId).build();
    pushSubscriptionRepository.findByUserId.mockResolvedValueOnce([phone, laptop]);

    await notifier.notify(notification);

    expect(pushService.sendPush).toHaveBeenCalledTimes(2);
    expect(pushService.sendPush).toHaveBeenCalledWith({ subscriptionId: phone.id, message: notification.push });
    expect(pushService.sendPush).toHaveBeenCalledWith({ subscriptionId: laptop.id, message: notification.push });
    expect(mailService.sendMail).toHaveBeenCalledTimes(1);
  });

  it('should only send the push when the user chose push and has a device', async () => {
    const phone = new PushSubscriptionBuilder().withUserId(userId).build();
    notificationPreferencesRepository.findByUserId.mockResolvedValueOnce(preferencesWith(NotificationChannel.PUSH));
    pushSubscriptionRepository.findByUserId.mockResolvedValueOnce([phone]);

    await notifier.notify(notification);

    expect(pushService.sendPush).toHaveBeenCalledWith({ subscriptionId: phone.id, message: notification.push });
    expect(mailService.sendMail).not.toHaveBeenCalled();
  });

  it('should fall back to the email when the user chose push without any subscribed device', async () => {
    notificationPreferencesRepository.findByUserId.mockResolvedValueOnce(preferencesWith(NotificationChannel.PUSH));

    await notifier.notify(notification);

    expect(pushService.sendPush).not.toHaveBeenCalled();
    expect(mailService.sendMail).toHaveBeenCalledWith({ ...notification.mail, to: 'recipient@test.fr' });
  });

  it('should fall back to the email when push is not configured on the server', async () => {
    webPushSender.isEnabled.mockReturnValueOnce(false);
    notificationPreferencesRepository.findByUserId.mockResolvedValueOnce(preferencesWith(NotificationChannel.PUSH));

    await notifier.notify(notification);

    expect(pushSubscriptionRepository.findByUserId).not.toHaveBeenCalled();
    expect(pushService.sendPush).not.toHaveBeenCalled();
    expect(mailService.sendMail).toHaveBeenCalledTimes(1);
  });

  it('should fall back to the email when no push could be queued', async () => {
    const phone = new PushSubscriptionBuilder().withUserId(userId).build();
    notificationPreferencesRepository.findByUserId.mockResolvedValueOnce(preferencesWith(NotificationChannel.PUSH));
    pushSubscriptionRepository.findByUserId.mockResolvedValueOnce([phone]);
    pushService.sendPush.mockRejectedValueOnce(new Error('Valkey unavailable'));

    await notifier.notify(notification);

    expect(mailService.sendMail).toHaveBeenCalledWith({ ...notification.mail, to: 'recipient@test.fr' });
  });

  it('should not send the email when at least one push was queued', async () => {
    const phone = new PushSubscriptionBuilder().withUserId(userId).build();
    const laptop = new PushSubscriptionBuilder().withUserId(userId).build();
    notificationPreferencesRepository.findByUserId.mockResolvedValueOnce(preferencesWith(NotificationChannel.PUSH));
    pushSubscriptionRepository.findByUserId.mockResolvedValueOnce([phone, laptop]);
    pushService.sendPush.mockRejectedValueOnce(new Error('Valkey unavailable'));

    await notifier.notify(notification);

    expect(pushService.sendPush).toHaveBeenCalledTimes(2);
    expect(mailService.sendMail).not.toHaveBeenCalled();
  });
});
