import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { NewsRecipient, NewsRepository } from '../../domain/repository/news.repository';

import { sleep } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { NotFoundException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { FrontendRoutesService } from '../../../core/frontend-routes/frontend-routes.service';
import { MailTemplate } from '../../../core/mail/mail.type';
import { WebPushSender } from '../../../core/push/web-push.sender';
import { CURRENT_NEWS_EDITION } from '../../domain/news-edition';
import { NotificationType } from '../../domain/notification-type.enum';
import { Notifier } from '../notifier';

/** Resend takes 10 requests per second, that the emails of the app need too. */
const PAUSE_IN_MS = 250;

export type SendNewsInput =
  /** To this account only, as many times as needed: it still gets the edition with the others. */
  | { testEmail: string }
  /** To the next accounts that did not receive the edition. */
  | { limit: number; pauseInMs?: number };

export type SendNewsOutput = { sent: number };

/** Sends the current edition of the news by batches, once to each user. Stops at the first failure. */
@Injectable()
export class SendNewsUseCase {
  private readonly logger = getLogger(SendNewsUseCase.name);

  constructor(
    private readonly newsRepository: NewsRepository,
    private readonly userRepository: UserRepository,
    private readonly notifier: Notifier,
    private readonly webPushSender: WebPushSender,
    private readonly frontendRoutes: FrontendRoutesService,
  ) {}

  async execute(input: SendNewsInput): Promise<SendNewsOutput> {
    if ('testEmail' in input) {
      const user = await this.userRepository.findByEmail(input.testEmail);
      if (!user) throw new NotFoundException('No account has this email');

      await this.notify({ userId: user.id, email: user.email });
      return { sent: 1 };
    }

    const edition = CURRENT_NEWS_EDITION;
    const recipients = await this.newsRepository.findRecipients({ edition, limit: input.limit });
    this.logger.info(`Sending the news to ${recipients.length} user(s)`, { edition: edition.id });

    let sent = 0;
    for (const recipient of recipients) {
      const claimed = await this.newsRepository.claim({ userId: recipient.userId, edition });
      if (!claimed) continue;

      try {
        await this.notify(recipient, `news/${edition.id}/${recipient.userId}`);
      } catch (error) {
        await this.newsRepository.release({ userId: recipient.userId, edition });
        throw error;
      }

      sent++;
      await sleep(input.pauseInMs ?? PAUSE_IN_MS);
    }

    return { sent };
  }

  private async notify({ userId, email }: NewsRecipient, idempotencyKey?: string): Promise<void> {
    const { routes } = this.frontendRoutes;

    await this.notifier.notify({
      type: NotificationType.NEWS,
      recipient: { userId, email },
      mail: {
        subject: 'Wishlist fait peau neuve',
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
        title: 'Wishlist fait peau neuve',
        body: 'Des listes à partager par un lien, un Secret Santa sans évènement, un mode sombre : venez voir.',
        url: routes.home(),
        tag: 'news',
      },
    });
  }
}
