import type { UserEmailChangeVerificationRepository } from '../../domain/repository/user-email-change-verification.repository';

import { NotFoundException } from '@znight/http';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { UserEmailChangeVerificationBuilder } from '../../../../test-utils/builders/user-email-change-verification.builder';
import { createMock } from '../../../../test-utils/mocks';
import { User } from '../../domain/model/user.model';
import { CancelEmailChangeUseCase } from './cancel-email-change.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('CancelEmailChangeUseCase', () => {
  const emailChangeVerificationRepository = createMock<UserEmailChangeVerificationRepository>();

  let useCase: CancelEmailChangeUseCase;
  let user: User;

  beforeEach(() => {
    mock.clearAllMocks();
    user = new UserBuilder().withEmail('jean@test.fr').build();
    useCase = new CancelEmailChangeUseCase(emailChangeVerificationRepository);
  });

  it('should reject when no email change was requested', async () => {
    emailChangeVerificationRepository.findByUserId.mockResolvedValue([]);

    await expect(useCase.execute({ currentUser: toCurrentUser(user) })).rejects.toThrow(NotFoundException);
    expect(emailChangeVerificationRepository.save).not.toHaveBeenCalled();
  });

  it('should reject when the email change was already confirmed or has expired', async () => {
    emailChangeVerificationRepository.findByUserId.mockResolvedValue([
      new UserEmailChangeVerificationBuilder().withUser(user).expired().build(),
    ]);

    await expect(useCase.execute({ currentUser: toCurrentUser(user) })).rejects.toThrow(NotFoundException);
    expect(emailChangeVerificationRepository.save).not.toHaveBeenCalled();
  });

  it('should make the pending email change expire, and leave the past ones as they are', async () => {
    const past = new UserEmailChangeVerificationBuilder().withUser(user).expired().build();
    const pending = new UserEmailChangeVerificationBuilder().withUser(user).build();
    emailChangeVerificationRepository.findByUserId.mockResolvedValue([past, pending]);

    await useCase.execute({ currentUser: toCurrentUser(user) });

    expect(emailChangeVerificationRepository.findByUserId).toHaveBeenCalledWith(user.id);
    expect(emailChangeVerificationRepository.save).toHaveBeenCalledTimes(1);
    const saved = emailChangeVerificationRepository.save.mock.calls[0]![0];
    expect(saved.id).toBe(pending.id);
    expect(saved.expiredAt.getTime()).toBeLessThanOrEqual(Date.now());
  });
});
