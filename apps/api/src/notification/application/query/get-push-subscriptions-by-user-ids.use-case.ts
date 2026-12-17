import type { PushSubscription } from '../../domain/model/push-subscription.model';
import type { PushSubscriptionRepository } from '../../domain/repository/push-subscription.repository';

import { type UserId } from '@wishlist/common';
import { Injectable } from '@znight/core';

export type GetPushSubscriptionsByUserIdsInput = {
  userIds: UserId[];
};

/** The browsers subscribed to push of each user, oldest first. A user without any has no entry. */
@Injectable()
export class GetPushSubscriptionsByUserIdsUseCase {
  constructor(private readonly pushSubscriptionRepository: PushSubscriptionRepository) {}

  async execute(input: GetPushSubscriptionsByUserIdsInput): Promise<Map<UserId, PushSubscription[]>> {
    const subscriptions = await this.pushSubscriptionRepository.findByUserIds(input.userIds);

    const byUser = new Map<UserId, PushSubscription[]>();
    for (const subscription of subscriptions) {
      const userSubscriptions = byUser.get(subscription.userId) ?? [];
      userSubscriptions.push(subscription);
      byUser.set(subscription.userId, userSubscriptions);
    }
    return byUser;
  }
}
