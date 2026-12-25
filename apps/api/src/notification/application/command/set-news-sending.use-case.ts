import type { NewsRepository } from '../../domain/repository/news.repository';

import { type ICurrentUser } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';

import { CURRENT_NEWS_EDITION } from '../../domain/news-edition';

export type SetNewsSendingInput = { currentUser: ICurrentUser; active: boolean };

/** Starts the sending of the current edition, from the next daily batch on, or stops it. */
@Injectable()
export class SetNewsSendingUseCase {
  private readonly logger = getLogger(SetNewsSendingUseCase.name);

  constructor(private readonly newsRepository: NewsRepository) {}

  async execute({ currentUser, active }: SetNewsSendingInput): Promise<void> {
    const edition = CURRENT_NEWS_EDITION;
    this.logger.info(active ? 'Starting to send the news' : 'Stopping to send the news', {
      edition: edition.id,
      userId: currentUser.id,
    });

    if (active) await this.newsRepository.start(edition);
    else await this.newsRepository.stop(edition);
  }
}
