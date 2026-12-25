import type { NewsRepository } from '../../domain/repository/news.repository';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { CURRENT_NEWS_EDITION } from '../../domain/news-edition';
import { SetNewsSendingUseCase } from './set-news-sending.use-case';
import { describe, expect, it } from 'bun:test';

describe('SetNewsSendingUseCase', () => {
  const newsRepository = createMock<NewsRepository>();
  const useCase = new SetNewsSendingUseCase(newsRepository);
  const currentUser = toCurrentUser(new UserBuilder().build());

  it('should start the sending of the current edition', async () => {
    await useCase.execute({ currentUser, active: true });

    expect(newsRepository.start).toHaveBeenCalledWith(CURRENT_NEWS_EDITION);
    expect(newsRepository.stop).not.toHaveBeenCalled();
  });

  it('should stop it', async () => {
    await useCase.execute({ currentUser, active: false });

    expect(newsRepository.stop).toHaveBeenCalledWith(CURRENT_NEWS_EDITION);
    expect(newsRepository.start).not.toHaveBeenCalled();
  });
});
