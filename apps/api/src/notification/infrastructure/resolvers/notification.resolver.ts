import { type ICurrentUser } from '@wishlist/common';
import { Args, Ctx, type GraphQLContext, Mutation, Query, Resolver } from '@znight/graphql';

import { Authenticated, Public } from '../../../auth/infrastructure/decorators/public.metadata';
import { RateLimit } from '../../../auth/infrastructure/decorators/rate-limit.decorator';
import { CurrentUser } from '../../../auth/infrastructure/decorators/user.decorator';
import {
  type GetNotificationSettingsResult,
  type RegisterPushSubscriptionInput,
  type RegisterPushSubscriptionResult,
  type RemovePushDeviceInput,
  type RemovePushDeviceResult,
  type SendTestPushNotificationInput,
  type SendTestPushNotificationResult,
  type SyncPushSubscriptionInput,
  type SyncPushSubscriptionResult,
  type TurnOffNotificationResult,
  type UnregisterPushSubscriptionInput,
  type UnregisterPushSubscriptionResult,
  type UpdateNotificationPreferenceResult,
} from '../../../gql/generated-types';
import { RegisterPushSubscriptionUseCase } from '../../application/command/register-push-subscription.use-case';
import { RemovePushDeviceUseCase } from '../../application/command/remove-push-device.use-case';
import { SendTestPushNotificationUseCase } from '../../application/command/send-test-push-notification.use-case';
import { SyncPushSubscriptionUseCase } from '../../application/command/sync-push-subscription.use-case';
import { TurnOffNotificationUseCase } from '../../application/command/turn-off-notification.use-case';
import { UnregisterPushSubscriptionUseCase } from '../../application/command/unregister-push-subscription.use-case';
import { UpdateNotificationPreferenceUseCase } from '../../application/command/update-notification-preference.use-case';
import { GetNotificationSettingsUseCase } from '../../application/query/get-notification-settings.use-case';
import { notificationMapper } from '../notification.mapper';
import {
  RegisterPushSubscriptionInputSchema,
  RemovePushDeviceInputSchema,
  SendTestPushNotificationInputSchema,
  SyncPushSubscriptionInputSchema,
  TurnOffNotificationInputSchema,
  type TurnOffNotificationParsedInput,
  UnregisterPushSubscriptionInputSchema,
  UpdateNotificationPreferenceInputSchema,
  type UpdateNotificationPreferenceParsedInput,
} from '../notification.schema';

@Resolver()
@Authenticated()
export class NotificationResolver {
  constructor(
    private readonly getNotificationSettingsUseCase: GetNotificationSettingsUseCase,
    private readonly updateNotificationPreferenceUseCase: UpdateNotificationPreferenceUseCase,
    private readonly turnOffNotificationUseCase: TurnOffNotificationUseCase,
    private readonly registerPushSubscriptionUseCase: RegisterPushSubscriptionUseCase,
    private readonly syncPushSubscriptionUseCase: SyncPushSubscriptionUseCase,
    private readonly unregisterPushSubscriptionUseCase: UnregisterPushSubscriptionUseCase,
    private readonly removePushDeviceUseCase: RemovePushDeviceUseCase,
    private readonly sendTestPushNotificationUseCase: SendTestPushNotificationUseCase,
  ) {}

  @Query()
  async notificationSettings(@CurrentUser() currentUser: ICurrentUser): Promise<GetNotificationSettingsResult> {
    const settings = await this.getNotificationSettingsUseCase.execute({ currentUser });
    return notificationMapper.toGqlNotificationSettings(settings);
  }

  @Mutation()
  async updateNotificationPreference(
    @Args('input', UpdateNotificationPreferenceInputSchema) input: UpdateNotificationPreferenceParsedInput,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<UpdateNotificationPreferenceResult> {
    const { preference } = await this.updateNotificationPreferenceUseCase.execute({
      currentUser,
      type: input.type,
      channel: input.channel,
    });
    return notificationMapper.toGqlNotificationPreference(preference);
  }

  @Mutation()
  @Public()
  @RateLimit('emailLink')
  async turnOffNotification(
    @Args('input', TurnOffNotificationInputSchema) input: TurnOffNotificationParsedInput,
  ): Promise<TurnOffNotificationResult> {
    await this.turnOffNotificationUseCase.execute(input);
    return { __typename: 'VoidOutput', success: true };
  }

  @Mutation()
  async registerPushSubscription(
    @Args('input', RegisterPushSubscriptionInputSchema) input: RegisterPushSubscriptionInput,
    @CurrentUser() currentUser: ICurrentUser,
    @Ctx() ctx: GraphQLContext,
  ): Promise<RegisterPushSubscriptionResult> {
    const { subscription } = await this.registerPushSubscriptionUseCase.execute({
      currentUser,
      endpoint: input.endpoint,
      p256dh: input.p256dh,
      auth: input.auth,
      userAgent: ctx.http?.header('user-agent'),
    });
    return notificationMapper.toGqlPushDevice(subscription);
  }

  @Mutation()
  async syncPushSubscription(
    @Args('input', SyncPushSubscriptionInputSchema) input: SyncPushSubscriptionInput,
    @CurrentUser() currentUser: ICurrentUser,
    @Ctx() ctx: GraphQLContext,
  ): Promise<SyncPushSubscriptionResult> {
    const { subscription } = await this.syncPushSubscriptionUseCase.execute({
      currentUser,
      endpoint: input.endpoint,
      p256dh: input.p256dh,
      auth: input.auth,
      userAgent: ctx.http?.header('user-agent'),
    });
    return notificationMapper.toGqlPushDevice(subscription);
  }

  @Mutation()
  async unregisterPushSubscription(
    @Args('input', UnregisterPushSubscriptionInputSchema) input: UnregisterPushSubscriptionInput,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<UnregisterPushSubscriptionResult> {
    await this.unregisterPushSubscriptionUseCase.execute({ currentUser, endpoint: input.endpoint });
    return { __typename: 'VoidOutput', success: true };
  }

  @Mutation()
  async removePushDevice(
    @Args('input', RemovePushDeviceInputSchema) input: RemovePushDeviceInput,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<RemovePushDeviceResult> {
    await this.removePushDeviceUseCase.execute({ currentUser, deviceId: input.id });
    return { __typename: 'VoidOutput', success: true };
  }

  @Mutation()
  @RateLimit('testPush')
  async sendTestPushNotification(
    @Args('input', SendTestPushNotificationInputSchema) input: SendTestPushNotificationInput,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<SendTestPushNotificationResult> {
    await this.sendTestPushNotificationUseCase.execute({ currentUser, endpoint: input.endpoint });
    return { __typename: 'VoidOutput', success: true };
  }
}
