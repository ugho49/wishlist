import type { GetNotificationSettingsOutput } from '../application/query/get-notification-settings.use-case';

import { match } from 'ts-pattern';

import {
  NotificationChannel as GqlNotificationChannel,
  type NotificationPreference as GqlNotificationPreference,
  type NotificationSettings as GqlNotificationSettings,
  NotificationType as GqlNotificationType,
} from '../../gql/generated-types';
import { canBeDisabled, type NotificationPreference } from '../domain/model/notification-preferences.model';
import { NotificationChannel } from '../domain/notification-channel.enum';
import { NotificationType } from '../domain/notification-type.enum';

function toGqlNotificationType(type: NotificationType): GqlNotificationType {
  return match(type)
    .with(NotificationType.NEW_ITEMS, () => GqlNotificationType.NewItems)
    .with(NotificationType.ADDED_TO_EVENT, () => GqlNotificationType.AddedToEvent)
    .with(NotificationType.WISHLIST_REMINDER, () => GqlNotificationType.WishlistReminder)
    .with(NotificationType.ADDED_AS_CO_OWNER, () => GqlNotificationType.AddedAsCoOwner)
    .with(NotificationType.SECRET_SANTA, () => GqlNotificationType.SecretSanta)
    .with(NotificationType.BIRTHDAY_REMINDER, () => GqlNotificationType.BirthdayReminder)
    .exhaustive();
}

function toGqlNotificationChannel(channel: NotificationChannel): GqlNotificationChannel {
  return match(channel)
    .with(NotificationChannel.EMAIL, () => GqlNotificationChannel.Email)
    .with(NotificationChannel.EMAIL_AND_PUSH, () => GqlNotificationChannel.EmailAndPush)
    .with(NotificationChannel.PUSH, () => GqlNotificationChannel.Push)
    .with(NotificationChannel.NONE, () => GqlNotificationChannel.None)
    .exhaustive();
}

function toGqlNotificationPreference(preference: NotificationPreference): GqlNotificationPreference {
  return {
    __typename: 'NotificationPreference',
    type: toGqlNotificationType(preference.type),
    channel: toGqlNotificationChannel(preference.channel),
    canBeDisabled: canBeDisabled(preference.type),
  };
}

function toGqlNotificationSettings(settings: GetNotificationSettingsOutput): GqlNotificationSettings {
  return {
    __typename: 'NotificationSettings',
    preferences: settings.preferences.map(toGqlNotificationPreference),
    pushPublicKey: settings.pushPublicKey,
    pushDeviceCount: settings.pushDeviceCount,
  };
}

export const notificationMapper = {
  toGqlNotificationPreference,
  toGqlNotificationSettings,
};
