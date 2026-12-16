import { type ICurrentUser } from '@wishlist/common';
import { Args, Mutation, Query, Resolver } from '@znight/graphql';

import { Authenticated } from '../../../auth/infrastructure/decorators/public.metadata';
import { CurrentUser } from '../../../auth/infrastructure/decorators/user.decorator';
import {
  type GetNotificationSettingsResult,
  type RegisterPushSubscriptionInput,
  type RegisterPushSubscriptionResult,
  type SendTestPushNotificationInput,
  type SendTestPushNotificationResult,
  type UnregisterPushSubscriptionInput,
  type UnregisterPushSubscriptionResult,
  type UpdateNotificationPreferenceResult,
} from '../../../gql/generated-types';
import { RegisterPushSubscriptionUseCase } from '../../application/command/register-push-subscription.use-case';
import { SendTestPushNotificationUseCase } from '../../application/command/send-test-push-notification.use-case';
import { UnregisterPushSubscriptionUseCase } from '../../application/command/unregister-push-subscription.use-case';
import { UpdateNotificationPreferenceUseCase } from '../../application/command/update-notification-preference.use-case';
import { GetNotificationSettingsUseCase } from '../../application/query/get-notification-settings.use-case';
import { notificationMapper } from '../notification.mapper';
import {
  RegisterPushSubscriptionInputSchema,
  SendTestPushNotificationInputSchema,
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
    private readonly registerPushSubscriptionUseCase: RegisterPushSubscriptionUseCase,
    private readonly unregisterPushSubscriptionUseCase: UnregisterPushSubscriptionUseCase,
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
  async registerPushSubscription(
    @Args('input', RegisterPushSubscriptionInputSchema) input: RegisterPushSubscriptionInput,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<RegisterPushSubscriptionResult> {
    await this.registerPushSubscriptionUseCase.execute({
      currentUser,
      endpoint: input.endpoint,
      p256dh: input.p256dh,
      auth: input.auth,
    });
    return { __typename: 'VoidOutput', success: true };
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
  async sendTestPushNotification(
    @Args('input', SendTestPushNotificationInputSchema) input: SendTestPushNotificationInput,
    @CurrentUser() currentUser: ICurrentUser,
  ): Promise<SendTestPushNotificationResult> {
    await this.sendTestPushNotificationUseCase.execute({ currentUser, endpoint: input.endpoint });
    return { __typename: 'VoidOutput', success: true };
  }
}
