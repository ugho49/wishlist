import type { PushSubscriptionRepository } from '../../domain/repository/push-subscription.repository';

import { NotFoundException } from '@znight/http';

import { PushSubscriptionBuilder } from '../../../../test-utils/builders/push-subscription.builder';
import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { type User } from '../../../user/domain/model/user.model';
import { type PushSubscription } from '../../domain/model/push-subscription.model';
import { SyncPushSubscriptionUseCase } from './sync-push-subscription.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

const ENDPOINT = 'https://web.push.apple.com/device-1';
const UPDATED_IPHONE_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1';

describe('SyncPushSubscriptionUseCase', () => {
  const pushSubscriptionRepository = createMock<PushSubscriptionRepository>();

  let useCase: SyncPushSubscriptionUseCase;
  let user: User;
  let existing: PushSubscription;

  const input = () => ({
    currentUser: toCurrentUser(user),
    endpoint: ENDPOINT,
    p256dh: 'new-p256dh',
    auth: 'new-auth',
    userAgent: UPDATED_IPHONE_USER_AGENT,
  });

  beforeEach(() => {
    mock.clearAllMocks();
    user = new UserBuilder().build();
    existing = new PushSubscriptionBuilder().withUserId(user.id).withEndpoint(ENDPOINT).build();

    pushSubscriptionRepository.findByEndpoint.mockResolvedValue(existing);

    useCase = new SyncPushSubscriptionUseCase(pushSubscriptionRepository);
  });

  it('should reject an unknown browser without subscribing it', async () => {
    pushSubscriptionRepository.findByEndpoint.mockResolvedValueOnce(undefined);

    await expect(useCase.execute(input())).rejects.toThrow(NotFoundException);
    expect(pushSubscriptionRepository.findByEndpoint).toHaveBeenCalledWith(ENDPOINT);
    expect(pushSubscriptionRepository.save).not.toHaveBeenCalled();
  });

  it('should reject a browser subscribed by another account, and leave it to that account', async () => {
    const other = new UserBuilder().build();
    pushSubscriptionRepository.findByEndpoint.mockResolvedValueOnce(
      new PushSubscriptionBuilder().withUserId(other.id).withEndpoint(ENDPOINT).build(),
    );

    await expect(useCase.execute(input())).rejects.toThrow(NotFoundException);
    expect(pushSubscriptionRepository.save).not.toHaveBeenCalled();
    expect(pushSubscriptionRepository.delete).not.toHaveBeenCalled();
  });

  it('should refresh the keys, the user agent and the last visit of the user’s browser', async () => {
    const { subscription } = await useCase.execute(input());

    expect(subscription).toMatchObject({
      id: existing.id,
      userId: user.id,
      endpoint: ENDPOINT,
      p256dh: 'new-p256dh',
      auth: 'new-auth',
      userAgent: UPDATED_IPHONE_USER_AGENT,
      device: { os: 'iOS', osVersion: '26.2', type: 'mobile' },
      createdAt: existing.createdAt,
    });
    expect(subscription.updatedAt.getTime()).toBeGreaterThanOrEqual(existing.updatedAt.getTime());
    expect(pushSubscriptionRepository.save).toHaveBeenCalledWith(subscription);
  });
});
