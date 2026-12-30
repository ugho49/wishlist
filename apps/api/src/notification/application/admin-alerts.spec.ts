import type { RateLimiter } from '../../core/rate-limit/rate-limiter';
import type { PushSubscriptionRepository } from '../domain/repository/push-subscription.repository';

import { PushSubscriptionBuilder } from '../../../test-utils/builders/push-subscription.builder';
import { createFrontendRoutes } from '../../../test-utils/frontend-routes';
import { createMock } from '../../../test-utils/mocks';
import { BusinessRuleException } from '../../core/common/business-rule.exception';
import { PushService } from '../../core/push/push.service';
import { WebPushSender } from '../../core/push/web-push.sender';
import { AdminAlerts } from './admin-alerts';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('AdminAlerts', () => {
  const pushSubscriptionRepository = createMock<PushSubscriptionRepository>();
  const pushService = createMock<PushService>();
  const webPushSender = createMock<WebPushSender>();
  const rateLimiter = createMock<RateLimiter>();
  const adminAlerts = new AdminAlerts(
    pushSubscriptionRepository,
    pushService,
    webPushSender,
    rateLimiter,
    createFrontendRoutes(),
  );

  const alert = { subject: 'mail-quota', title: "Plus d'emails", body: 'Le quota est atteint.' };
  const phone = new PushSubscriptionBuilder().build();
  const laptop = new PushSubscriptionBuilder().build();

  beforeEach(() => {
    mock.clearAllMocks();
    webPushSender.isEnabled.mockReturnValue(true);
    pushSubscriptionRepository.findByAdmins.mockResolvedValue([phone, laptop]);
    rateLimiter.consume.mockResolvedValue(undefined);
  });

  it('should reach every device of the admins', async () => {
    await adminAlerts.send(alert);

    expect(pushService.sendPush.mock.calls.map(([push]) => push)).toEqual(
      [phone, laptop].map(({ id }) => ({
        subscriptionId: id,
        message: {
          title: "Plus d'emails",
          body: 'Le quota est atteint.',
          url: 'https://app.test/admin',
          tag: 'admin-mail-quota',
        },
      })),
    );
  });

  it('should not say it twice on the same day', async () => {
    rateLimiter.consume.mockRejectedValueOnce(new BusinessRuleException('RATE_LIMITED', 'Too many requests'));

    await adminAlerts.send(alert);

    expect(rateLimiter.consume).toHaveBeenCalledExactlyOnceWith([
      { key: 'admin-alert:mail-quota', limit: 1, windowSeconds: 86_400 },
    ]);
    expect(pushService.sendPush).not.toHaveBeenCalled();
  });

  it('should keep the alert of the day for later while no device can get it', async () => {
    pushSubscriptionRepository.findByAdmins.mockResolvedValueOnce([]);
    await adminAlerts.send(alert);

    webPushSender.isEnabled.mockReturnValueOnce(false);
    await adminAlerts.send(alert);

    expect(rateLimiter.consume).not.toHaveBeenCalled();
    expect(pushService.sendPush).not.toHaveBeenCalled();
  });
});
