import type { AttendeeId, UserId } from '@wishlist/common';
import type { EmailFooterContent } from '@wishlist/mail';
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
import { type Guest, MailFooters } from './mail-footers';

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** The email of a notification, without its recipient nor the foot that goes with them. */
export type NotificationMail = DistributiveOmit<MailPayload, 'to' | 'footer'>;

export type NotificationRecipient = {
  email: string;
} & (
  | { userId: UserId; guest?: undefined }
  /** Someone without an account: email only, and it says where their address comes from. */
  | { userId?: undefined; guest: Guest }
);

/** An attendee as the recipient of a notification about their event. */
export function attendeeRecipient(
  attendee: { attendeeId: AttendeeId; email: string; userId?: UserId },
  event: { title: string; organizers: string[] },
): NotificationRecipient {
  const { attendeeId, email, userId } = attendee;
  return userId
    ? { email, userId }
    : { email, guest: { attendeeId, invitedBy: event.organizers, eventTitle: event.title } };
}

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
    private readonly mailFooters: MailFooters,
  ) {}

  async notify(notification: Notification): Promise<void> {
    const { type, recipient } = notification;

    if (recipient.guest) {
      await this.sendMail(notification, this.mailFooters.forGuest(recipient.guest));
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
      await this.sendMail(notification, this.mailFooters.forUser(recipient.userId, type));
    }

    this.logger.info('Notification sent', {
      userId: recipient.userId,
      type,
      channel,
      pushDevices: queuedPushes,
    });
  }

  private async sendMail({ mail, recipient }: Notification, footer: EmailFooterContent): Promise<void> {
    await this.mailService.sendMail({ ...mail, to: recipient.email, footer } as MailPayload);
  }
}
