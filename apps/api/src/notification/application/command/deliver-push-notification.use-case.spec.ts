import type { PushJobPayload } from '../../../core/push/push.type';
import type { PushSubscriptionRepository } from '../../domain/repository/push-subscription.repository';

import { PushSubscriptionBuilder } from '../../../../test-utils/builders/push-subscription.builder';
import { createMock } from '../../../../test-utils/mocks';
import { WebPushSender } from '../../../core/push/web-push.sender';
import { type PushSubscription } from '../../domain/model/push-subscription.model';
import { DeliverPushNotificationUseCase, PushDeliveryRetryableError } from './deliver-push-notification.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('DeliverPushNotificationUseCase', () => {
  const pushSubscriptionRepository = createMock<PushSubscriptionRepository>();
  const webPushSender = createMock<WebPushSender>();

  let useCase: DeliverPushNotificationUseCase;
  let subscription: PushSubscription;
  let payload: PushJobPayload;

  beforeEach(() => {
    mock.clearAllMocks();
    subscription = new PushSubscriptionBuilder().build();
    payload = { subscriptionId: subscription.id, message: { title: 'Titre', body: 'Message' } };

    pushSubscriptionRepository.findById.mockResolvedValue(subscription);
    webPushSender.send.mockResolvedValue('ok');

    useCase = new DeliverPushNotificationUseCase(pushSubscriptionRepository, webPushSender);
  });

  it('should skip a subscription deleted since the message was queued', async () => {
    pushSubscriptionRepository.findById.mockResolvedValueOnce(undefined);

    await useCase.execute(payload);

    expect(webPushSender.send).not.toHaveBeenCalled();
  });

  it('should send nothing to a server that is not a push service', async () => {
    pushSubscriptionRepository.findById.mockResolvedValueOnce(
      new PushSubscriptionBuilder().withEndpoint('https://push.example.com/1').build(),
    );

    await useCase.execute(payload);

    expect(webPushSender.send).not.toHaveBeenCalled();
  });

  it('should send the message to the device', async () => {
    await useCase.execute(payload);

    expect(webPushSender.send).toHaveBeenCalledWith(subscription, payload.message);
    expect(pushSubscriptionRepository.delete).not.toHaveBeenCalled();
  });

  it('should forget the device when its subscription is gone', async () => {
    webPushSender.send.mockResolvedValueOnce('gone');

    await useCase.execute(payload);

    expect(pushSubscriptionRepository.delete).toHaveBeenCalledWith(subscription.id);
  });

  it('should neither retry nor forget the device when the push service rejects the message', async () => {
    webPushSender.send.mockResolvedValueOnce('rejected');

    await expect(useCase.execute(payload)).resolves.toBeUndefined();
    expect(pushSubscriptionRepository.delete).not.toHaveBeenCalled();
  });

  it('should throw to let the queue retry when the push service is unavailable', async () => {
    webPushSender.send.mockResolvedValueOnce('retry');

    await expect(useCase.execute(payload)).rejects.toThrow(PushDeliveryRetryableError);
    expect(pushSubscriptionRepository.delete).not.toHaveBeenCalled();
  });
});
