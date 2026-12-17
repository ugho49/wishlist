import type { PushSubscriptionRepository } from '../../domain/repository/push-subscription.repository';

import { type ICurrentUser, type PushSubscriptionId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { NotFoundException } from '@znight/http';
import { getLogger } from '@znight/observability';

export type RemovePushDeviceInput = {
  currentUser: ICurrentUser;
  deviceId: PushSubscriptionId;
};

/**
 * Turns push off for one of the user's devices, from any other one. The removed browser finds out on
 * its next visit (SyncPushSubscriptionUseCase) and unsubscribes; nothing reaches it meanwhile.
 */
@Injectable()
export class RemovePushDeviceUseCase {
  private readonly logger = getLogger(RemovePushDeviceUseCase.name);

  constructor(private readonly pushSubscriptionRepository: PushSubscriptionRepository) {}

  async execute(input: RemovePushDeviceInput): Promise<void> {
    const subscription = await this.pushSubscriptionRepository.findById(input.deviceId);

    if (!subscription?.belongsTo(input.currentUser.id)) {
      throw new NotFoundException('Push device not found');
    }

    this.logger.info('Removing push device...', { userId: input.currentUser.id, subscriptionId: subscription.id });
    await this.pushSubscriptionRepository.delete(subscription.id);
  }
}
