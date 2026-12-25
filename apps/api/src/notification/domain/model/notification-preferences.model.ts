import type { UserId } from '@wishlist/common';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { NotificationChannel } from '../notification-channel.enum';
import { NotificationType } from '../notification-type.enum';

/**
 * By default a notification goes by email and push: a user without any subscribed device keeps
 * getting the emails, and gets the push too as soon as they turn it on on a device.
 */
export const DEFAULT_NOTIFICATION_CHANNEL = NotificationChannel.EMAIL_AND_PUSH;

/** The notifications that nobody is waiting for: they can be turned off. */
const OPTIONAL_NOTIFICATIONS: ReadonlySet<NotificationType> = new Set([
  NotificationType.NEW_ITEMS,
  NotificationType.BIRTHDAY_REMINDER,
  NotificationType.NEWS,
]);

/** The order the settings show them in. */
export const NOTIFICATION_TYPES: readonly NotificationType[] = [
  NotificationType.ADDED_TO_EVENT,
  NotificationType.WISHLIST_REMINDER,
  NotificationType.NEW_ITEMS,
  NotificationType.ADDED_AS_CO_OWNER,
  NotificationType.SECRET_SANTA,
  NotificationType.BIRTHDAY_REMINDER,
  NotificationType.NEWS,
];

export function canBeDisabled(type: NotificationType): boolean {
  return OPTIONAL_NOTIFICATIONS.has(type);
}

export type NotificationPreference = {
  type: NotificationType;
  channel: NotificationChannel;
};

/** How a user wants to receive each notification. Only the choices that differ from the default are stored. */
export class NotificationPreferences {
  public readonly userId: UserId;
  private readonly channels: ReadonlyMap<NotificationType, NotificationChannel>;

  constructor(props: { userId: UserId; channels?: ReadonlyMap<NotificationType, NotificationChannel> }) {
    this.userId = props.userId;
    this.channels = props.channels ?? new Map();
  }

  static defaults(userId: UserId): NotificationPreferences {
    return new NotificationPreferences({ userId });
  }

  channelFor(type: NotificationType): NotificationChannel {
    return this.channels.get(type) ?? DEFAULT_NOTIFICATION_CHANNEL;
  }

  /** Every notification type with its channel, in the settings order. */
  all(): NotificationPreference[] {
    return NOTIFICATION_TYPES.map(type => ({ type, channel: this.channelFor(type) }));
  }

  /** The channels chosen by the user (the ones to persist). */
  stored(): NotificationPreference[] {
    return [...this.channels.entries()].map(([type, channel]) => ({ type, channel }));
  }

  withChannel(type: NotificationType, channel: NotificationChannel): NotificationPreferences {
    if (channel === NotificationChannel.NONE && !canBeDisabled(type)) {
      throw new BusinessRuleException('NOTIFICATION_CANNOT_BE_DISABLED', 'This notification cannot be turned off');
    }

    const channels = new Map(this.channels);
    channels.set(type, channel);
    return new NotificationPreferences({ userId: this.userId, channels });
  }
}
