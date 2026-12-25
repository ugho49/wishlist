import type { UserEmailChangeVerificationRepository } from '../../domain/repository/user-email-change-verification.repository';
import type { UserSessionRepository } from '../../domain/repository/user-session.repository';

import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { hashToken } from '../../../core/common/random-token';
import { TransactionManager } from '../../../core/database/transaction-manager';

export type RefuseEmailChangeInput = {
  token: string;
};

/**
 * From the link sent to the current address, by somebody who did not ask for the change: whoever did
 * knows the password, so every session is closed too.
 */
@Injectable()
export class RefuseEmailChangeUseCase {
  private readonly logger = getLogger(RefuseEmailChangeUseCase.name);

  constructor(
    private readonly emailChangeVerificationRepository: UserEmailChangeVerificationRepository,
    private readonly sessionRepository: UserSessionRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(input: RefuseEmailChangeInput): Promise<void> {
    this.logger.info('Refuse email change request received');

    await this.transactionManager.runInTransaction(async tx => {
      const verification = await this.emailChangeVerificationRepository.lockByRefusalTokenHash(
        hashToken(input.token),
        tx,
      );

      if (!verification || verification.isExpired()) {
        throw new BusinessRuleException('INVALID_VERIFICATION_LINK', 'This email change can no longer be refused');
      }

      const userId = verification.user.id;
      this.logger.info('Invalidating the email change and closing every session...', { userId });
      await this.emailChangeVerificationRepository.save(verification.invalidate(), tx);
      await this.sessionRepository.revokeAllByUserId(userId, { tx });
    });
  }
}
