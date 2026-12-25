import type { UserId } from '@wishlist/common';
import type { NewsRecipient, NewsRepository } from '../../domain/repository/news.repository';

import { uuid } from '@wishlist/common';

import { createMock } from '../../../../test-utils/mocks';
import { CURRENT_NEWS_EDITION } from '../../domain/news-edition';
import { NEWS_DAILY_LIMIT } from '../../domain/news-schedule';
import { NewsSender } from '../news-sender';
import { SendDailyNewsUseCase } from './send-daily-news.use-case';
import { beforeEach, describe, expect, it } from 'bun:test';

const recipient = (email: string): NewsRecipient => ({ userId: uuid() as UserId, email });

describe('SendDailyNewsUseCase', () => {
  const newsRepository = createMock<NewsRepository>();
  const newsSender = createMock<NewsSender>();

  const [marie, paul] = [recipient('marie@test.fr'), recipient('paul@test.fr')];
  const edition = CURRENT_NEWS_EDITION;
  const progress = { received: 0, receivedToday: 0, remaining: 200, startedAt: new Date() };

  const run = () => new SendDailyNewsUseCase(newsRepository, newsSender).execute({ pauseInMs: 0 });

  beforeEach(() => {
    newsRepository.findProgress.mockResolvedValue(progress);
    newsRepository.findRecipients.mockResolvedValue([marie, paul]);
    newsRepository.claim.mockResolvedValue(true);
  });

  it('should send nothing until an admin starts it', async () => {
    newsRepository.findProgress.mockResolvedValue({ ...progress, startedAt: undefined });

    await run();

    expect(newsRepository.findRecipients).not.toHaveBeenCalled();
    expect(newsSender.send).not.toHaveBeenCalled();
  });

  it('should send the edition once to each of the next accounts', async () => {
    await run();

    expect(newsRepository.findRecipients).toHaveBeenCalledWith({ edition, limit: NEWS_DAILY_LIMIT });
    expect(newsSender.send.mock.calls).toEqual([
      [marie, `news/2026-12/${marie.userId}`],
      [paul, `news/2026-12/${paul.userId}`],
    ]);
  });

  it('should only send what is left of the day when it runs again', async () => {
    newsRepository.findProgress.mockResolvedValue({ ...progress, receivedToday: NEWS_DAILY_LIMIT - 2 });

    await run();

    expect(newsRepository.findRecipients).toHaveBeenCalledWith({ edition, limit: 2 });
    expect(newsRepository.stop).not.toHaveBeenCalled();
  });

  it('should send nothing more once the limit of the day is reached', async () => {
    newsRepository.findProgress.mockResolvedValue({ ...progress, receivedToday: NEWS_DAILY_LIMIT });

    await run();

    expect(newsRepository.findRecipients).not.toHaveBeenCalled();
    expect(newsRepository.stop).not.toHaveBeenCalled();
  });

  it('should end the sending when nobody is left', async () => {
    await run();

    expect(newsRepository.stop).toHaveBeenCalledWith(edition);
  });

  it('should skip who received the edition in the meantime', async () => {
    newsRepository.claim.mockResolvedValueOnce(false);

    await run();

    expect(newsSender.send).toHaveBeenCalledTimes(1);
    expect(newsSender.send).toHaveBeenCalledWith(paul, expect.any(String));
  });

  it('should stop at the first failure, and leave this account for the next time', async () => {
    newsSender.send.mockRejectedValueOnce(new Error('Queue down'));

    await expect(run()).rejects.toThrow('Queue down');

    expect(newsRepository.release).toHaveBeenCalledWith({ userId: marie.userId, edition });
    expect(newsRepository.claim).toHaveBeenCalledTimes(1);
    expect(newsRepository.stop).not.toHaveBeenCalled();
  });
});
