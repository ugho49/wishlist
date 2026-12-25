import type { PushJobPayload } from '../../../core/push/push.type';
import type { PushSubscriptionRepository } from '../../domain/repository/push-subscription.repository';

import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';

import { WebPushSender } from '../../../core/push/web-push.sender';
import { PushService } from '../../domain/push-service.enum';

/** Thrown to let the queue retry the delivery later (push service down, rate limited...). */
export class PushDeliveryRetryableError extends Error {}

/** Delivers a queued push message to one device, and forgets the device when its subscription is gone. */
@Injectable()
export class DeliverPushNotificationUseCase {
  private readonly logger = getLogger(DeliverPushNotificationUseCase.name);

  constructor(
    private readonly pushSubscriptionRepository: PushSubscriptionRepository,
    private readonly webPushSender: WebPushSender,
  ) {}

  async execute(input: PushJobPayload): Promise<void> {
    const subscription = await this.pushSubscriptionRepository.findById(input.subscriptionId);

    if (!subscription) {
      this.logger.info('Push subscription removed since the message was queued, skipped', {
        subscriptionId: input.subscriptionId,
      });
      return;
    }

    // Registered before the endpoints were checked: nothing is sent to a server that we do not know
    if (subscription.service === PushService.OTHER) {
      this.logger.warn('Not the address of a push service, skipped', {
        subscriptionId: subscription.id,
        host: URL.parse(subscription.endpoint)?.host,
      });
      return;
    }

    const result = await this.webPushSender.send(subscription, input.message);

    switch (result) {
      case 'ok':
        this.logger.info('Push delivered', { subscriptionId: subscription.id, userId: subscription.userId });
        return;
      case 'gone':
        this.logger.info('Push subscription expired, deleting it...', {
          subscriptionId: subscription.id,
          userId: subscription.userId,
        });
        await this.pushSubscriptionRepository.delete(subscription.id);
        return;
      case 'rejected':
        this.logger.warn('Push rejected for good, not retried', { subscriptionId: subscription.id });
        return;
      case 'retry':
        throw new PushDeliveryRetryableError(`Push delivery to subscription ${subscription.id} failed, will retry`);
    }
  }
}
