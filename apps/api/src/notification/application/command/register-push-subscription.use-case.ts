import type { PushSubscriptionRepository } from '../../domain/repository/push-subscription.repository';

import { type ICurrentUser } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { WebPushSender } from '../../../core/push/web-push.sender';
import { PushSubscription } from '../../domain/model/push-subscription.model';

export type RegisterPushSubscriptionInput = {
  currentUser: ICurrentUser;
  endpoint: string;
  p256dh: string;
  auth: string;
  /** The user agent of the request, to name the device. */
  userAgent?: string;
};

export type RegisterPushSubscriptionOutput = {
  subscription: PushSubscription;
};

/**
 * Subscribes the current browser to the user's push notifications, when the user turns push on. The
 * browser may already be known: the keys may have changed, and the account may be another one (push
 * turned on by another account in the same browser). The visits that follow only refresh it, with
 * SyncPushSubscriptionUseCase.
 */
@Injectable()
export class RegisterPushSubscriptionUseCase {
  private readonly logger = getLogger(RegisterPushSubscriptionUseCase.name);

  constructor(
    private readonly pushSubscriptionRepository: PushSubscriptionRepository,
    private readonly webPushSender: WebPushSender,
  ) {}

  async execute(input: RegisterPushSubscriptionInput): Promise<RegisterPushSubscriptionOutput> {
    const { currentUser, endpoint, p256dh, auth, userAgent } = input;

    if (!this.webPushSender.isEnabled()) {
      throw new BusinessRuleException('PUSH_NOT_CONFIGURED', 'Push notifications are not configured');
    }

    const existing = await this.pushSubscriptionRepository.findByEndpoint(endpoint);

    const subscription = existing
      ? existing.renew({ userId: currentUser.id, p256dh, auth, userAgent })
      : PushSubscription.create({
          id: this.pushSubscriptionRepository.newId(),
          userId: currentUser.id,
          endpoint,
          p256dh,
          auth,
          userAgent,
        });

    this.logger.info('Saving push subscription...', {
      userId: currentUser.id,
      subscriptionId: subscription.id,
      movedFromAnotherUser: existing ? !existing.belongsTo(currentUser.id) : false,
    });
    await this.pushSubscriptionRepository.save(subscription);

    return { subscription };
  }
}
