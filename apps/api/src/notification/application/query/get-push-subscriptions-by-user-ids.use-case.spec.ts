import type { PushSubscriptionRepository } from '../../domain/repository/push-subscription.repository';

import { type UserId, uuid } from '@wishlist/common';

import { PushSubscriptionBuilder } from '../../../../test-utils/builders/push-subscription.builder';
import { createMock } from '../../../../test-utils/mocks';
import { GetPushSubscriptionsByUserIdsUseCase } from './get-push-subscriptions-by-user-ids.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('GetPushSubscriptionsByUserIdsUseCase', () => {
  const pushSubscriptionRepository = createMock<PushSubscriptionRepository>();

  let useCase: GetPushSubscriptionsByUserIdsUseCase;
  let userId: UserId;
  let otherUserId: UserId;

  beforeEach(() => {
    mock.clearAllMocks();
    userId = uuid() as UserId;
    otherUserId = uuid() as UserId;

    pushSubscriptionRepository.findByUserIds.mockResolvedValue([]);

    useCase = new GetPushSubscriptionsByUserIdsUseCase(pushSubscriptionRepository);
  });

  it('should group the subscriptions by user, in the repository order', async () => {
    const phone = new PushSubscriptionBuilder().withUserId(userId).build();
    const laptop = new PushSubscriptionBuilder().withUserId(userId).build();
    const otherPhone = new PushSubscriptionBuilder().withUserId(otherUserId).build();
    pushSubscriptionRepository.findByUserIds.mockResolvedValueOnce([phone, otherPhone, laptop]);

    const result = await useCase.execute({ userIds: [userId, otherUserId] });

    expect(pushSubscriptionRepository.findByUserIds).toHaveBeenCalledWith([userId, otherUserId]);
    expect(result.get(userId)).toEqual([phone, laptop]);
    expect(result.get(otherUserId)).toEqual([otherPhone]);
  });

  it('should have no entry for a user without any subscribed browser', async () => {
    const result = await useCase.execute({ userIds: [userId] });

    expect(result.has(userId)).toBe(false);
  });
});
