import type { UserRepository } from '../../domain/repository/user.repository';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { GetVisibleEmailsUseCase } from './get-visible-emails.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('GetVisibleEmailsUseCase', () => {
  const userRepository = createMock<UserRepository>();
  const useCase = new GetVisibleEmailsUseCase(userRepository);
  const viewer = new UserBuilder().build();
  const other = new UserBuilder().withEmail('other@test.fr').build();

  beforeEach(() => {
    mock.clearAllMocks();
  });

  it('should only give the emails that the user may see', async () => {
    const visible = new Map([[other.id, other.email]]);
    userRepository.findEmailsVisibleTo.mockResolvedValueOnce(visible);

    await expect(useCase.execute({ currentUser: toCurrentUser(viewer), userIds: [other.id] })).resolves.toBe(visible);
    expect(userRepository.findEmailsVisibleTo).toHaveBeenCalledWith(viewer.id, [other.id]);
    expect(userRepository.findByIds).not.toHaveBeenCalled();
  });

  it('should give every email to an admin of the site', async () => {
    userRepository.findByIds.mockResolvedValueOnce([other]);

    await expect(
      useCase.execute({ currentUser: { ...toCurrentUser(viewer), isAdmin: true }, userIds: [other.id] }),
    ).resolves.toEqual(new Map([[other.id, 'other@test.fr']]));
    expect(userRepository.findEmailsVisibleTo).not.toHaveBeenCalled();
  });
});
