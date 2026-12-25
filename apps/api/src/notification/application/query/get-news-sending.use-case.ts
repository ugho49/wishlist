import type { NewsProgress, NewsRepository } from '../../domain/repository/news.repository';

import { Injectable } from '@znight/core';

import { CURRENT_NEWS_EDITION, type NewsEdition } from '../../domain/news-edition';
import { NEWS_DAILY_LIMIT, nextNewsBatchAt } from '../../domain/news-schedule';

export type GetNewsSendingOutput = {
  edition: NewsEdition;
  progress: NewsProgress;
  dailyLimit: number;
  nextBatchAt: Date;
};

/** How far the sending of the current edition is. */
@Injectable()
export class GetNewsSendingUseCase {
  constructor(private readonly newsRepository: NewsRepository) {}

  async execute(): Promise<GetNewsSendingOutput> {
    return {
      edition: CURRENT_NEWS_EDITION,
      progress: await this.newsRepository.findProgress(CURRENT_NEWS_EDITION),
      dailyLimit: NEWS_DAILY_LIMIT,
      nextBatchAt: nextNewsBatchAt(),
    };
  }
}
