import type { NewsRepository } from '../../domain/repository/news.repository';

import { createMock } from '../../../../test-utils/mocks';
import { CURRENT_NEWS_EDITION } from '../../domain/news-edition';
import { GetNewsSendingUseCase } from './get-news-sending.use-case';
import { describe, expect, it } from 'bun:test';

describe('GetNewsSendingUseCase', () => {
  const newsRepository = createMock<NewsRepository>();

  it('should tell how far the current edition is, and when the next batch leaves', async () => {
    const progress = { received: 50, receivedToday: 0, remaining: 150, startedAt: new Date() };
    newsRepository.findProgress.mockResolvedValue(progress);

    const output = await new GetNewsSendingUseCase(newsRepository).execute();

    expect(output).toMatchObject({ edition: CURRENT_NEWS_EDITION, progress, dailyLimit: 50 });
    expect(output.nextBatchAt.getTime()).toBeGreaterThan(Date.now());
    expect(newsRepository.findProgress).toHaveBeenCalledWith(CURRENT_NEWS_EDITION);
  });
});
