import type { NewsRepository } from '../../domain/repository/news.repository';

import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';

import { CURRENT_NEWS_EDITION } from '../../domain/news-edition';
import { NEWS_DAILY_LIMIT } from '../../domain/news-schedule';
import { NewsSender } from '../news-sender';

/** Resend takes 10 requests per second, that the emails of the app need too. */
const PAUSE_IN_MS = 250;

/**
 * Sends the current edition of the news to the next accounts, once to each, while an admin has the sending on. A run
 * that failed can be tried again: it stays within the limit of the day.
 */
@Injectable()
export class SendDailyNewsUseCase {
  private readonly logger = getLogger(SendDailyNewsUseCase.name);

  constructor(
    private readonly newsRepository: NewsRepository,
    private readonly newsSender: NewsSender,
  ) {}

  async execute({ pauseInMs = PAUSE_IN_MS }: { pauseInMs?: number } = {}): Promise<void> {
    const edition = CURRENT_NEWS_EDITION;
    const { startedAt, receivedToday } = await this.newsRepository.findProgress(edition);
    if (!startedAt) return;

    const limit = NEWS_DAILY_LIMIT - receivedToday;
    if (limit <= 0) return;

    const recipients = await this.newsRepository.findRecipients({ edition, limit });
    this.logger.info(`Sending the news to ${recipients.length} user(s)`, { edition: edition.id });

    for (const recipient of recipients) {
      const claimed = await this.newsRepository.claim({ userId: recipient.userId, edition });
      if (!claimed) continue;

      try {
        await this.newsSender.send(recipient, `news/${edition.id}/${recipient.userId}`);
      } catch (error) {
        await this.newsRepository.release({ userId: recipient.userId, edition });
        throw error;
      }

      await Bun.sleep(pauseInMs);
    }

    if (recipients.length < limit) {
      await this.newsRepository.stop(edition);
      this.logger.info('Everybody received the news', { edition: edition.id });
    }
  }
}
