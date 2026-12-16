import type { PushSubscriptionRepository } from '../../domain/repository/push-subscription.repository';

import { type ICurrentUser } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { NotFoundException } from '@znight/http';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { FrontendRoutesService } from '../../../core/frontend-routes/frontend-routes.service';
import { PushService } from '../../../core/push/push.service';
import { WebPushSender } from '../../../core/push/web-push.sender';

export type SendTestPushNotificationInput = {
  currentUser: ICurrentUser;
  endpoint: string;
};

/** Sends a test notification to the current browser, to check push works on it. */
@Injectable()
export class SendTestPushNotificationUseCase {
  constructor(
    private readonly pushSubscriptionRepository: PushSubscriptionRepository,
    private readonly pushService: PushService,
    private readonly webPushSender: WebPushSender,
    private readonly frontendRoutes: FrontendRoutesService,
  ) {}

  async execute(input: SendTestPushNotificationInput): Promise<void> {
    if (!this.webPushSender.isEnabled()) {
      throw new BusinessRuleException('PUSH_NOT_CONFIGURED', 'Push notifications are not configured');
    }

    const subscription = await this.pushSubscriptionRepository.findByEndpoint(input.endpoint);

    if (!subscription?.belongsTo(input.currentUser.id)) {
      throw new NotFoundException('Push subscription not found');
    }

    await this.pushService.sendPush({
      subscriptionId: subscription.id,
      message: {
        title: 'Notifications activées 🎉',
        body: 'Vous recevrez ici les nouveautés de vos proches, vos invitations et vos tirages Secret Santa.',
        url: this.frontendRoutes.routes.user.notificationSettings(),
        tag: 'test',
      },
    });
  }
}
