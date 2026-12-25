import type { User } from '../../domain/model/user.model';
import type { UserRepository } from '../../domain/repository/user.repository';

import { type ICurrentUser } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { EventPublisher } from '@znight/events';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { UserEmailVerifiedEvent } from '../../domain/event/user-email-verified.event';
import { EmailOwnership } from '../email-ownership';
import { EmailVerificationCode } from '../email-verification-code';

export type VerifyEmailInput = {
  /**
   * The code only works for the account it was made for, signed in: a link opened by the owner of the address
   * would verify the account of whoever signed up in their place.
   */
  currentUser: ICurrentUser;
  verificationCode: string;
};

export type VerifyEmailOutput = {
  user: User;
};

@Injectable()
export class VerifyEmailUseCase {
  private readonly logger = getLogger(VerifyEmailUseCase.name);

  constructor(
    private readonly userRepository: UserRepository,
    private readonly emailVerificationCode: EmailVerificationCode,
    private readonly emailOwnership: EmailOwnership,
    private readonly transactionManager: TransactionManager,
    private readonly eventBus: EventPublisher,
  ) {}

  async execute(input: VerifyEmailInput): Promise<VerifyEmailOutput> {
    const { currentUser, verificationCode } = input;
    this.logger.info('Verify email request received', { userId: currentUser.id });

    const user = await this.userRepository.findByIdOrFail(currentUser.id);
    // Already done from another tab, or by a click on the link of the email
    if (user.isEmailVerified()) return { user };

    if (!(await this.emailVerificationCode.isValid(user, verificationCode))) {
      throw new BusinessRuleException('INVALID_VERIFICATION_CODE', 'This verification code is not valid');
    }

    const owner = await this.transactionManager.runInTransaction(tx => this.emailOwnership.confirm(user, tx));
    await this.eventBus.publish(new UserEmailVerifiedEvent({ userId: owner.id, email: owner.email }));

    return { user: owner };
  }
}
