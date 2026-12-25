import type { UserRepository } from '../../domain/repository/user.repository';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { EmailVerificationCode } from '../email-verification-code';
import { SendEmailVerificationUseCase } from './send-email-verification.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('SendEmailVerificationUseCase', () => {
  const userRepository = createMock<UserRepository>();
  const emailVerificationCode = createMock<EmailVerificationCode>();
  const useCase = new SendEmailVerificationUseCase(userRepository, emailVerificationCode);
  const user = new UserBuilder().withUnverifiedEmail().build();

  beforeEach(() => {
    mock.clearAllMocks();
    emailVerificationCode.create.mockResolvedValue('204817');
  });

  it('should send a new code', async () => {
    userRepository.findByIdOrFail.mockResolvedValue(user);

    await useCase.execute({ currentUser: toCurrentUser(user) });

    expect(emailVerificationCode.create).toHaveBeenCalledExactlyOnceWith(user);
    expect(emailVerificationCode.send).toHaveBeenCalledExactlyOnceWith(user, '204817');
  });

  it('should send nothing once the email is verified', async () => {
    userRepository.findByIdOrFail.mockResolvedValue(user.verifyEmail());

    await useCase.execute({ currentUser: toCurrentUser(user) });

    expect(emailVerificationCode.create).not.toHaveBeenCalled();
    expect(emailVerificationCode.send).not.toHaveBeenCalled();
  });
});
