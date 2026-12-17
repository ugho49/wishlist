import type { PushSubscriptionRepository } from '../../domain/repository/push-subscription.repository';

import { type ICurrentUser } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { NotFoundException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { type PushSubscription } from '../../domain/model/push-subscription.model';

export type SyncPushSubscriptionInput = {
  currentUser: ICurrentUser;
  endpoint: string;
  p256dh: string;
  auth: string;
  /** The user agent of the request: the browser may have been updated since the last visit. */
  userAgent?: string;
};

export type SyncPushSubscriptionOutput = {
  subscription: PushSubscription;
};

/**
 * Refreshes the subscription of a browser that still has push on, on each visit. It never creates
 * one: when the user removed this device from another one, or the push service dropped it, the
 * subscription is not found and the browser turns push off on its side.
 */
@Injectable()
export class SyncPushSubscriptionUseCase {
  private readonly logger = getLogger(SyncPushSubscriptionUseCase.name);

  constructor(private readonly pushSubscriptionRepository: PushSubscriptionRepository) {}

  async execute(input: SyncPushSubscriptionInput): Promise<SyncPushSubscriptionOutput> {
    const { currentUser, endpoint, p256dh, auth, userAgent } = input;
    const existing = await this.pushSubscriptionRepository.findByEndpoint(endpoint);

    if (!existing?.belongsTo(currentUser.id)) {
      this.logger.info('Push subscription to sync not found', { userId: currentUser.id });
      throw new NotFoundException('Push subscription not found');
    }

    const subscription = existing.refresh({ p256dh, auth, userAgent });
    await this.pushSubscriptionRepository.save(subscription);

    return { subscription };
  }
}
