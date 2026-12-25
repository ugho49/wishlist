import type { UserRepository } from '../../../user/domain/repository/user.repository';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { NewsSender } from '../news-sender';
import { SendTestNewsUseCase } from './send-test-news.use-case';
import { describe, expect, it } from 'bun:test';

describe('SendTestNewsUseCase', () => {
  const userRepository = createMock<UserRepository>();
  const newsSender = createMock<NewsSender>();

  it('should send the news to who asks only, and never as the same email twice', async () => {
    const user = new UserBuilder().withEmail('admin@test.fr').build();
    userRepository.findByIdOrFail.mockResolvedValue(user);

    await new SendTestNewsUseCase(userRepository, newsSender).execute({ currentUser: toCurrentUser(user) });

    expect(userRepository.findByIdOrFail).toHaveBeenCalledWith(user.id);
    // Without the key of the real sending, which would make Resend drop the second test
    expect(newsSender.send.mock.calls).toEqual([[{ userId: user.id, email: 'admin@test.fr' }]]);
  });
});
