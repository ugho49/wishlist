import type { NewsRecipient } from '../domain/repository/news.repository';

import { Injectable } from '@znight/core';

import { FrontendRoutesService } from '../../core/frontend-routes/frontend-routes.service';
import { MailTemplate } from '../../core/mail/mail.type';
import { WebPushSender } from '../../core/push/web-push.sender';
import { CURRENT_NEWS_EDITION } from '../domain/news-edition';
import { NotificationType } from '../domain/notification-type.enum';
import { Notifier } from './notifier';

/** Sends the current edition of the news to one account. */
@Injectable()
export class NewsSender {
  constructor(
    private readonly notifier: Notifier,
    private readonly webPushSender: WebPushSender,
    private readonly frontendRoutes: FrontendRoutesService,
  ) {}

  async send({ userId, email }: NewsRecipient, idempotencyKey?: string): Promise<void> {
    const { routes } = this.frontendRoutes;

    await this.notifier.notify({
      type: NotificationType.NEWS,
      recipient: { userId, email },
      mail: {
        subject: CURRENT_NEWS_EDITION.subject,
        template: MailTemplate.NEWS,
        idempotencyKey,
        context: {
          appUrl: routes.home(),
          publicListUrl: routes.wishlist.createPublic(),
          secretSantaUrl: routes.secretSanta.create(),
          notificationsUrl: this.webPushSender.isEnabled() ? routes.user.notificationSettings() : undefined,
          termsUrl: routes.terms(),
          privacyUrl: routes.privacy(),
        },
      },
      push: {
        title: CURRENT_NEWS_EDITION.subject,
        body: 'Des listes à partager par un lien, un Secret Santa sans évènement, un mode sombre : venez voir.',
        url: routes.home(),
        tag: 'news',
      },
    });
  }
}
