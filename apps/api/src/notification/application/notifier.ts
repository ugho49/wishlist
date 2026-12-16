import type { UserId } from '@wishlist/common';
import type { MailPayload } from '../../core/mail/mail.type';
import type { PushMessage } from '../../core/push/push.type';
import type { NotificationPreferencesRepository } from '../domain/repository/notification-preferences.repository';
import type { PushSubscriptionRepository } from '../domain/repository/push-subscription.repository';

import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';

import { MailService } from '../../core/mail/mail.service';
import { PushService } from '../../core/push/push.service';
import { WebPushSender } from '../../core/push/web-push.sender';
import { includesEmail, includesPush, NotificationChannel } from '../domain/notification-channel.enum';
import { type NotificationType } from '../domain/notification-type.enum';

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** The email of a notification, without its recipient. */
export type NotificationMail = DistributiveOmit<MailPayload, 'to'>;

export type NotificationRecipient = {
  email: string;
  /** Undefined for someone without an account (a temporary attendee): email only. */
  userId?: UserId;
};

export type Notification = {
  type: NotificationType;
  recipient: NotificationRecipient;
  mail: NotificationMail;
  push: PushMessage;
};

/**
 * Sends a notification on the channels its recipient chose: email, push on every subscribed device,
 * or both. Push only without any subscribed device (or with push off on the server) still sends the
 * email, so nothing gets lost.
 */
@Injectable()
export class Notifier {
  private readonly logger = getLogger(Notifier.name);

  constructor(
    private readonly mailService: MailService,
    private readonly pushService: PushService,
    private readonly webPushSender: WebPushSender,
    private readonly notificationPreferencesRepository: NotificationPreferencesRepository,
    private readonly pushSubscriptionRepository: PushSubscriptionRepository,
  ) {}

  async notify(notification: Notification): Promise<void> {
    const { type, recipient } = notification;

    if (!recipient.userId) {
      await this.sendMail(notification);
      return;
    }

    const preferences = await this.notificationPreferencesRepository.findByUserId(recipient.userId);
    const channel = preferences.channelFor(type);

    if (channel === NotificationChannel.NONE) {
      this.logger.info('Notification turned off by the user, nothing sent', { userId: recipient.userId, type });
      return;
    }

    const subscriptions =
      includesPush(channel) && this.webPushSender.isEnabled()
        ? await this.pushSubscriptionRepository.findByUserId(recipient.userId)
        : [];

    let queuedPushes = 0;
    for (const subscription of subscriptions) {
      try {
        await this.pushService.sendPush({ subscriptionId: subscription.id, message: notification.push });
        queuedPushes++;
      } catch (error) {
        this.logger.error('Fail to queue push notification', { error, subscriptionId: subscription.id });
      }
    }

    // No push could leave (no device, push off on the server, queue down): the email goes instead
    if (includesEmail(channel) || queuedPushes === 0) {
      await this.sendMail(notification);
    }

    this.logger.info('Notification sent', {
      userId: recipient.userId,
      type,
      channel,
      pushDevices: queuedPushes,
    });
  }

  private async sendMail(notification: Notification): Promise<void> {
    await this.mailService.sendMail({ ...notification.mail, to: notification.recipient.email } as MailPayload);
  }
}
