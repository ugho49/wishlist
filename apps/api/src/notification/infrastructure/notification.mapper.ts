import type { GetNewsSendingOutput } from '../application/query/get-news-sending.use-case';
import type { GetNotificationSettingsOutput } from '../application/query/get-notification-settings.use-case';

import { match } from 'ts-pattern';

import {
  type AdminNews as GqlAdminNews,
  NotificationChannel as GqlNotificationChannel,
  type NotificationPreference as GqlNotificationPreference,
  type NotificationSettings as GqlNotificationSettings,
  NotificationType as GqlNotificationType,
  type PushDevice as GqlPushDevice,
  PushService as GqlPushService,
} from '../../gql/generated-types';
import { userMapper } from '../../user/infrastructure/user.mapper';
import { canBeDisabled, type NotificationPreference } from '../domain/model/notification-preferences.model';
import { type PushSubscription } from '../domain/model/push-subscription.model';
import { NotificationChannel } from '../domain/notification-channel.enum';
import { NotificationType } from '../domain/notification-type.enum';
import { PushService } from '../domain/push-service.enum';

function toGqlNotificationType(type: NotificationType): GqlNotificationType {
  return match(type)
    .with(NotificationType.NEW_ITEMS, () => GqlNotificationType.NewItems)
    .with(NotificationType.ADDED_TO_EVENT, () => GqlNotificationType.AddedToEvent)
    .with(NotificationType.WISHLIST_REMINDER, () => GqlNotificationType.WishlistReminder)
    .with(NotificationType.ADDED_AS_CO_OWNER, () => GqlNotificationType.AddedAsCoOwner)
    .with(NotificationType.SECRET_SANTA, () => GqlNotificationType.SecretSanta)
    .with(NotificationType.BIRTHDAY_REMINDER, () => GqlNotificationType.BirthdayReminder)
    .with(NotificationType.NEWS, () => GqlNotificationType.News)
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
    pushDevices: settings.pushDevices.map(toGqlPushDevice),
  };
}

function toGqlPushService(service: PushService): GqlPushService {
  return match(service)
    .with(PushService.APPLE, () => GqlPushService.Apple)
    .with(PushService.GOOGLE, () => GqlPushService.Google)
    .with(PushService.MOZILLA, () => GqlPushService.Mozilla)
    .with(PushService.MICROSOFT, () => GqlPushService.Microsoft)
    .with(PushService.OTHER, () => GqlPushService.Other)
    .exhaustive();
}

/** For the user and the admins: the endpoint and the keys stay on the server. */
function toGqlPushDevice(subscription: PushSubscription): GqlPushDevice {
  return {
    __typename: 'PushDevice',
    id: subscription.id,
    service: toGqlPushService(subscription.service),
    device: userMapper.toGqlUserSessionDevice(subscription.device),
    createdAt: subscription.createdAt.toISOString(),
    updatedAt: subscription.updatedAt.toISOString(),
  };
}

function toGqlAdminNews({ edition, progress, dailyLimit, nextBatchAt }: GetNewsSendingOutput): GqlAdminNews {
  return {
    __typename: 'AdminNews',
    subject: edition.subject,
    receivedCount: progress.received,
    remainingCount: progress.remaining,
    dailyLimit,
    startedAt: progress.startedAt?.toISOString(),
    nextBatchAt: nextBatchAt.toISOString(),
  };
}

export const notificationMapper = {
  toGqlAdminNews,
  toGqlNotificationPreference,
  toGqlNotificationSettings,
  toGqlPushDevice,
};
