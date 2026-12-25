import type { TransactionManager } from '../../../core/database/transaction-manager';
import type { UserRepository } from '../../domain/repository/user.repository';

import { EventPublisher } from '@znight/events';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { createMock } from '../../../../test-utils/mocks';
import { UserEmailVerifiedEvent } from '../../domain/event/user-email-verified.event';
import { EmailOwnership } from '../email-ownership';
import { EmailVerificationCode } from '../email-verification-code';
import { VerifyEmailUseCase } from './verify-email.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('VerifyEmailUseCase', () => {
  const userRepository = createMock<UserRepository>();
  const emailVerificationCode = createMock<EmailVerificationCode>();
  const emailOwnership = createMock<EmailOwnership>();
  const transactionManager = createMock<TransactionManager>();
  const eventBus = createMock<EventPublisher>();
  const useCase = new VerifyEmailUseCase(
    userRepository,
    emailVerificationCode,
    emailOwnership,
    transactionManager,
    eventBus,
  );
  const user = new UserBuilder().withEmail('lea@test.fr').withUnverifiedEmail().build();
  const verify = () => useCase.execute({ currentUser: toCurrentUser(user), verificationCode: '204817' });

  beforeEach(() => {
    mock.clearAllMocks();
    userRepository.findByIdOrFail.mockResolvedValue(user);
    emailVerificationCode.isValid.mockResolvedValue(true);
    emailOwnership.confirm.mockImplementation(async unverified => unverified.verifyEmail());
    transactionManager.runInTransaction.mockImplementation(async callback => callback(undefined as never));
  });

  it('should verify the email with the code of the account', async () => {
    const { user: owner } = await verify();

    expect(emailVerificationCode.isValid).toHaveBeenCalledExactlyOnceWith(user, '204817');
    expect(owner.isEmailVerified()).toBe(true);
    expect(eventBus.publish).toHaveBeenCalledExactlyOnceWith(
      new UserEmailVerifiedEvent({ userId: user.id, email: 'lea@test.fr' }),
    );
  });

  it('should refuse a wrong code', async () => {
    emailVerificationCode.isValid.mockResolvedValue(false);

    await expect(verify()).rejects.toMatchObject({ code: 'INVALID_VERIFICATION_CODE' });
    expect(emailOwnership.confirm).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should change nothing once the email is verified', async () => {
    const verified = user.verifyEmail();
    userRepository.findByIdOrFail.mockResolvedValue(verified);

    await expect(verify()).resolves.toEqual({ user: verified });
    expect(emailVerificationCode.isValid).not.toHaveBeenCalled();
    expect(emailOwnership.confirm).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });
});
