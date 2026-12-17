import type { PushSubscriptionRepository } from '../../domain/repository/push-subscription.repository';

import { type PushSubscriptionId, uuid } from '@wishlist/common';

import { IPHONE_USER_AGENT, PushSubscriptionBuilder } from '../../../../test-utils/builders/push-subscription.builder';
import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { WebPushSender } from '../../../core/push/web-push.sender';
import { type User } from '../../../user/domain/model/user.model';
import { RegisterPushSubscriptionUseCase } from './register-push-subscription.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

const CHROME_MAC_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

describe('RegisterPushSubscriptionUseCase', () => {
  const pushSubscriptionRepository = createMock<PushSubscriptionRepository>();
  const webPushSender = createMock<WebPushSender>();

  let useCase: RegisterPushSubscriptionUseCase;
  let user: User;
  let newId: PushSubscriptionId;

  const input = () => ({
    currentUser: toCurrentUser(user),
    endpoint: 'https://web.push.apple.com/device-1',
    p256dh: 'new-p256dh',
    auth: 'new-auth',
    userAgent: CHROME_MAC_USER_AGENT,
  });

  beforeEach(() => {
    mock.clearAllMocks();
    user = new UserBuilder().build();
    newId = uuid() as PushSubscriptionId;

    webPushSender.isEnabled.mockReturnValue(true);
    pushSubscriptionRepository.findByEndpoint.mockResolvedValue(undefined);
    pushSubscriptionRepository.newId.mockReturnValue(newId);

    useCase = new RegisterPushSubscriptionUseCase(pushSubscriptionRepository, webPushSender);
  });

  it('should reject when push is not configured on the server', async () => {
    webPushSender.isEnabled.mockReturnValueOnce(false);

    const promise = useCase.execute(input());

    await expect(promise).rejects.toThrow(BusinessRuleException);
    await expect(promise).rejects.toMatchObject({ code: 'PUSH_NOT_CONFIGURED' });
    expect(pushSubscriptionRepository.save).not.toHaveBeenCalled();
  });

  it('should save a new subscription for an unknown browser, with the device of its user agent', async () => {
    const { subscription } = await useCase.execute(input());

    expect(subscription).toMatchObject({
      id: newId,
      userId: user.id,
      endpoint: 'https://web.push.apple.com/device-1',
      p256dh: 'new-p256dh',
      auth: 'new-auth',
      userAgent: CHROME_MAC_USER_AGENT,
      device: { browser: 'Chrome', os: 'macOS', type: 'desktop', label: 'Apple Macintosh' },
    });
    expect(pushSubscriptionRepository.save).toHaveBeenCalledWith(subscription);
  });

  it('should renew the keys and the device of a browser already subscribed', async () => {
    const existing = new PushSubscriptionBuilder()
      .withUserId(user.id)
      .withEndpoint('https://web.push.apple.com/device-1')
      .withUserAgent(IPHONE_USER_AGENT)
      .build();
    pushSubscriptionRepository.findByEndpoint.mockResolvedValueOnce(existing);

    const { subscription } = await useCase.execute(input());

    expect(subscription).toMatchObject({
      id: existing.id,
      userId: user.id,
      p256dh: 'new-p256dh',
      auth: 'new-auth',
      userAgent: CHROME_MAC_USER_AGENT,
      device: { browser: 'Chrome', os: 'macOS' },
      createdAt: existing.createdAt,
    });
    expect(pushSubscriptionRepository.newId).not.toHaveBeenCalled();
    expect(pushSubscriptionRepository.save).toHaveBeenCalledWith(subscription);
  });

  it('should move the browser to the current user when another account subscribed it before', async () => {
    const other = new UserBuilder().build();
    const existing = new PushSubscriptionBuilder()
      .withUserId(other.id)
      .withEndpoint('https://web.push.apple.com/device-1')
      .build();
    pushSubscriptionRepository.findByEndpoint.mockResolvedValueOnce(existing);

    const { subscription } = await useCase.execute(input());

    expect(subscription.id).toBe(existing.id);
    expect(subscription.userId).toBe(user.id);
    expect(pushSubscriptionRepository.save).toHaveBeenCalledWith(subscription);
  });
});
