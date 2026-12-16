import type { PushSubscriptionRepository } from '../../domain/repository/push-subscription.repository';

import { NotFoundException } from '@znight/http';

import { PushSubscriptionBuilder } from '../../../../test-utils/builders/push-subscription.builder';
import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { FrontendRoutesService } from '../../../core/frontend-routes/frontend-routes.service';
import { PushService } from '../../../core/push/push.service';
import { WebPushSender } from '../../../core/push/web-push.sender';
import { type User } from '../../../user/domain/model/user.model';
import { type PushSubscription } from '../../domain/model/push-subscription.model';
import { SendTestPushNotificationUseCase } from './send-test-push-notification.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('SendTestPushNotificationUseCase', () => {
  const pushSubscriptionRepository = createMock<PushSubscriptionRepository>();
  const pushService = createMock<PushService>();
  const webPushSender = createMock<WebPushSender>();
  const frontendRoutes = createMock<FrontendRoutesService>({
    routes: { user: { notificationSettings: () => 'https://app/user/profile?tab=notifications' } },
  } as never);

  let useCase: SendTestPushNotificationUseCase;
  let user: User;
  let subscription: PushSubscription;

  beforeEach(() => {
    mock.clearAllMocks();
    user = new UserBuilder().build();
    subscription = new PushSubscriptionBuilder().withUserId(user.id).build();

    webPushSender.isEnabled.mockReturnValue(true);
    pushSubscriptionRepository.findByEndpoint.mockResolvedValue(subscription);

    useCase = new SendTestPushNotificationUseCase(
      pushSubscriptionRepository,
      pushService,
      webPushSender,
      frontendRoutes,
    );
  });

  it('should reject when push is not configured on the server', async () => {
    webPushSender.isEnabled.mockReturnValueOnce(false);

    const promise = useCase.execute({ currentUser: toCurrentUser(user), endpoint: subscription.endpoint });

    await expect(promise).rejects.toThrow(BusinessRuleException);
    expect(pushService.sendPush).not.toHaveBeenCalled();
  });

  it('should reject an unknown browser', async () => {
    pushSubscriptionRepository.findByEndpoint.mockResolvedValueOnce(undefined);

    await expect(
      useCase.execute({ currentUser: toCurrentUser(user), endpoint: 'https://push.example/unknown' }),
    ).rejects.toThrow(NotFoundException);
    expect(pushService.sendPush).not.toHaveBeenCalled();
  });

  it("should reject another user's browser", async () => {
    const other = new UserBuilder().build();
    pushSubscriptionRepository.findByEndpoint.mockResolvedValueOnce(
      new PushSubscriptionBuilder().withUserId(other.id).build(),
    );

    await expect(
      useCase.execute({ currentUser: toCurrentUser(user), endpoint: 'https://push.example/other' }),
    ).rejects.toThrow(NotFoundException);
    expect(pushService.sendPush).not.toHaveBeenCalled();
  });

  it('should queue a test message for the browser', async () => {
    await useCase.execute({ currentUser: toCurrentUser(user), endpoint: subscription.endpoint });

    expect(pushService.sendPush).toHaveBeenCalledWith({
      subscriptionId: subscription.id,
      message: expect.objectContaining({
        title: 'Notifications activées 🎉',
        url: 'https://app/user/profile?tab=notifications',
        tag: 'test',
      }),
    });
  });
});
