import type { UserEmailChangeVerificationRepository } from '../../domain/repository/user-email-change-verification.repository';
import type { UserSessionRepository } from '../../domain/repository/user-session.repository';

import { UserBuilder } from '../../../../test-utils/builders/user.builder';
import { UserEmailChangeVerificationBuilder } from '../../../../test-utils/builders/user-email-change-verification.builder';
import { createMock } from '../../../../test-utils/mocks';
import { hashToken } from '../../../core/common/random-token';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { RefuseEmailChangeUseCase } from './refuse-email-change.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('RefuseEmailChangeUseCase', () => {
  const emailChangeVerificationRepository = createMock<UserEmailChangeVerificationRepository>();
  const sessionRepository = createMock<UserSessionRepository>();
  const transactionManager = createMock<TransactionManager>();
  const useCase = new RefuseEmailChangeUseCase(
    emailChangeVerificationRepository,
    sessionRepository,
    transactionManager,
  );

  const user = new UserBuilder().build();

  beforeEach(() => {
    mock.clearAllMocks();
    transactionManager.runInTransaction.mockImplementation(async callback => callback(undefined as never));
  });

  it.each([
    { case: 'unknown', verification: undefined },
    {
      case: 'already confirmed, refused or expired',
      verification: new UserEmailChangeVerificationBuilder().withUser(user).expired().build(),
    },
  ])('should reject a link that is $case', async ({ verification }) => {
    emailChangeVerificationRepository.lockByRefusalTokenHash.mockResolvedValueOnce(verification);

    await expect(useCase.execute({ token: 'refusal-token' })).rejects.toMatchObject({
      code: 'INVALID_VERIFICATION_LINK',
    });
    expect(emailChangeVerificationRepository.save).not.toHaveBeenCalled();
    expect(sessionRepository.revokeAllByUserId).not.toHaveBeenCalled();
  });

  it('should invalidate the change and close every session', async () => {
    const verification = new UserEmailChangeVerificationBuilder().withUser(user).build();
    emailChangeVerificationRepository.lockByRefusalTokenHash.mockResolvedValueOnce(verification);

    await useCase.execute({ token: 'refusal-token' });

    expect(emailChangeVerificationRepository.lockByRefusalTokenHash).toHaveBeenCalledWith(
      hashToken('refusal-token'),
      undefined,
    );
    const saved = emailChangeVerificationRepository.save.mock.calls[0]?.[0];
    expect(saved?.id).toBe(verification.id);
    expect(saved?.expiredAt.getTime()).toBeLessThan(verification.expiredAt.getTime());
    expect(sessionRepository.revokeAllByUserId).toHaveBeenCalledWith(user.id, { tx: undefined });
  });
});
