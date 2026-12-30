import type { PushSubscriptionRepository } from '../domain/repository/push-subscription.repository';

import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';

import { FrontendRoutesService } from '../../core/frontend-routes/frontend-routes.service';
import { PushService } from '../../core/push/push.service';
import { WebPushSender } from '../../core/push/web-push.sender';
import { type RateLimiter, tryConsume } from '../../core/rate-limit/rate-limiter';

export type AdminAlert = {
  /** At most one alert a day for the same subject. */
  subject: string;
  title: string;
  body: string;
};

/** Tells the admins about a trouble of the site, on their devices: an email may be what does not leave. */
@Injectable()
export class AdminAlerts {
  private readonly logger = getLogger(AdminAlerts.name);

  constructor(
    private readonly pushSubscriptionRepository: PushSubscriptionRepository,
    private readonly pushService: PushService,
    private readonly webPushSender: WebPushSender,
    private readonly rateLimiter: RateLimiter,
    private readonly frontendRoutes: FrontendRoutesService,
  ) {}

  async send({ subject, title, body }: AdminAlert): Promise<void> {
    const subscriptions = this.webPushSender.isEnabled() ? await this.pushSubscriptionRepository.findByAdmins() : [];
    if (subscriptions.length === 0) {
      this.logger.warn('No device of an admin to alert', { subject });
      return;
    }

    const isFirstToday = await tryConsume(this.rateLimiter, {
      key: `admin-alert:${subject}`,
      limit: 1,
      windowSeconds: 86_400,
    });
    if (!isFirstToday) return;

    const message = { title, body, url: this.frontendRoutes.routes.admin(), tag: `admin-${subject}` };
    for (const subscription of subscriptions) {
      await this.pushService.sendPush({ subscriptionId: subscription.id, message });
    }
  }
}
