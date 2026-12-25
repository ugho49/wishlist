import { match } from 'ts-pattern';
import z from 'zod';

import { SignedLinkTokenSchema } from '../../core/graphql/common-type.schema';
import { PushSubscriptionIdSchema } from '../../core/graphql/id.schema';
import {
  NotificationChannel as GqlNotificationChannel,
  NotificationType as GqlNotificationType,
  type RegisterPushSubscriptionInput,
  type RemovePushDeviceInput,
  type SendTestPushNotificationInput,
  type SyncPushSubscriptionInput,
  type TurnOffNotificationInput,
  type UnregisterPushSubscriptionInput,
  type UpdateNotificationPreferenceInput,
} from '../../gql/generated-types';
import { NotificationChannel } from '../domain/notification-channel.enum';
import { NotificationType } from '../domain/notification-type.enum';
import { PushService, pushServiceOf } from '../domain/push-service.enum';

const toNotificationType = (type: GqlNotificationType): NotificationType =>
  match(type)
    .with(GqlNotificationType.NewItems, () => NotificationType.NEW_ITEMS)
    .with(GqlNotificationType.AddedToEvent, () => NotificationType.ADDED_TO_EVENT)
    .with(GqlNotificationType.WishlistReminder, () => NotificationType.WISHLIST_REMINDER)
    .with(GqlNotificationType.AddedAsCoOwner, () => NotificationType.ADDED_AS_CO_OWNER)
    .with(GqlNotificationType.SecretSanta, () => NotificationType.SECRET_SANTA)
    .with(GqlNotificationType.BirthdayReminder, () => NotificationType.BIRTHDAY_REMINDER)
    .with(GqlNotificationType.News, () => NotificationType.NEWS)
    .exhaustive();

const toNotificationChannel = (channel: GqlNotificationChannel): NotificationChannel =>
  match(channel)
    .with(GqlNotificationChannel.Email, () => NotificationChannel.EMAIL)
    .with(GqlNotificationChannel.EmailAndPush, () => NotificationChannel.EMAIL_AND_PUSH)
    .with(GqlNotificationChannel.Push, () => NotificationChannel.PUSH)
    .with(GqlNotificationChannel.None, () => NotificationChannel.NONE)
    .exhaustive();

const PushEndpointSchema = z.url({ protocol: /^https$/ }).max(1000);

/** The API sends requests to it: only the servers of Apple, Google, Mozilla and Microsoft. */
const PushServiceEndpointSchema = PushEndpointSchema.refine(
  endpoint => pushServiceOf(endpoint) !== PushService.OTHER,
  'must be the address of a push service',
);

/** Base64url keys of the browser: 65-byte public key (p256dh) and 16-byte secret (auth). */
const Base64UrlKeySchema = z
  .string()
  .max(200)
  .regex(/^[A-Za-z0-9_-]+=*$/);

export const UpdateNotificationPreferenceInputSchema = z
  .object({
    type: z.enum(GqlNotificationType),
    channel: z.enum(GqlNotificationChannel),
  })
  .transform(input => ({
    type: toNotificationType(input.type),
    channel: toNotificationChannel(input.channel),
  })) satisfies z.ZodType<unknown, UpdateNotificationPreferenceInput>;

export type UpdateNotificationPreferenceParsedInput = z.output<typeof UpdateNotificationPreferenceInputSchema>;

export const TurnOffNotificationInputSchema = z.object({
  type: z.enum(GqlNotificationType).transform(toNotificationType),
  token: SignedLinkTokenSchema,
}) satisfies z.ZodType<unknown, TurnOffNotificationInput>;

export type TurnOffNotificationParsedInput = z.output<typeof TurnOffNotificationInputSchema>;

export const RegisterPushSubscriptionInputSchema = z.object({
  endpoint: PushServiceEndpointSchema,
  p256dh: Base64UrlKeySchema,
  auth: Base64UrlKeySchema,
}) satisfies z.ZodType<RegisterPushSubscriptionInput>;

export const SyncPushSubscriptionInputSchema = z.object({
  endpoint: PushServiceEndpointSchema,
  p256dh: Base64UrlKeySchema,
  auth: Base64UrlKeySchema,
}) satisfies z.ZodType<SyncPushSubscriptionInput>;

export const RemovePushDeviceInputSchema = z.object({
  id: PushSubscriptionIdSchema,
}) satisfies z.ZodType<RemovePushDeviceInput>;

export const UnregisterPushSubscriptionInputSchema = z.object({
  endpoint: PushEndpointSchema,
}) satisfies z.ZodType<UnregisterPushSubscriptionInput>;

export const SendTestPushNotificationInputSchema = z.object({
  endpoint: PushEndpointSchema,
}) satisfies z.ZodType<SendTestPushNotificationInput>;

export const AdminNewsActiveSchema = z.boolean();
