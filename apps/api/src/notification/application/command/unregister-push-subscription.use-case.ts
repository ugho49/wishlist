import type { PushSubscriptionRepository } from '../../domain/repository/push-subscription.repository';

import { type ICurrentUser } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';

export type UnregisterPushSubscriptionInput = {
  currentUser: ICurrentUser;
  endpoint: string;
};

/** Unsubscribes the current browser. Idempotent: an unknown endpoint, or another user's, is left alone. */
@Injectable()
export class UnregisterPushSubscriptionUseCase {
  private readonly logger = getLogger(UnregisterPushSubscriptionUseCase.name);

  constructor(private readonly pushSubscriptionRepository: PushSubscriptionRepository) {}

  async execute(input: UnregisterPushSubscriptionInput): Promise<void> {
    const subscription = await this.pushSubscriptionRepository.findByEndpoint(input.endpoint);

    if (!subscription?.belongsTo(input.currentUser.id)) {
      return;
    }

    this.logger.info('Deleting push subscription...', {
      userId: input.currentUser.id,
      subscriptionId: subscription.id,
    });
    await this.pushSubscriptionRepository.delete(subscription.id);
  }
}
