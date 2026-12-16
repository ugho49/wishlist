import type { PushSubscriptionRepository } from '../../domain/repository/push-subscription.repository';

import { PushSubscriptionBuilder } from '../../../../test-utils/builders/push-subscription.builder';
import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { type User } from '../../../user/domain/model/user.model';
import { UnregisterPushSubscriptionUseCase } from './unregister-push-subscription.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('UnregisterPushSubscriptionUseCase', () => {
  const pushSubscriptionRepository = createMock<PushSubscriptionRepository>();

  let useCase: UnregisterPushSubscriptionUseCase;
  let user: User;

  beforeEach(() => {
    mock.clearAllMocks();
    user = new UserBuilder().build();
    pushSubscriptionRepository.findByEndpoint.mockResolvedValue(undefined);

    useCase = new UnregisterPushSubscriptionUseCase(pushSubscriptionRepository);
  });

  it('should do nothing for an unknown browser', async () => {
    await useCase.execute({ currentUser: toCurrentUser(user), endpoint: 'https://push.example/unknown' });

    expect(pushSubscriptionRepository.delete).not.toHaveBeenCalled();
  });

  it("should not delete another user's subscription", async () => {
    const other = new UserBuilder().build();
    pushSubscriptionRepository.findByEndpoint.mockResolvedValueOnce(
      new PushSubscriptionBuilder().withUserId(other.id).build(),
    );

    await useCase.execute({ currentUser: toCurrentUser(user), endpoint: 'https://push.example/other' });

    expect(pushSubscriptionRepository.delete).not.toHaveBeenCalled();
  });

  it("should delete the current user's subscription", async () => {
    const subscription = new PushSubscriptionBuilder().withUserId(user.id).build();
    pushSubscriptionRepository.findByEndpoint.mockResolvedValueOnce(subscription);

    await useCase.execute({ currentUser: toCurrentUser(user), endpoint: subscription.endpoint });

    expect(pushSubscriptionRepository.findByEndpoint).toHaveBeenCalledWith(subscription.endpoint);
    expect(pushSubscriptionRepository.delete).toHaveBeenCalledWith(subscription.id);
  });
});
