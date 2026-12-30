import type { UserAccountRepository } from '../../domain/repository/user-account.repository';

import { type UserAccountId, type UserId } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { NotFoundException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { UserAccountProvider } from '../../domain/user-account-provider.enum';

export type UnlinkUserAccountInput = {
  userId: UserId;
  accountId: UserAccountId;
};

@Injectable()
export class UnlinkUserAccountUseCase {
  private readonly logger = getLogger(UnlinkUserAccountUseCase.name);

  constructor(private readonly userAccountRepository: UserAccountRepository) {}

  async execute(input: UnlinkUserAccountInput): Promise<void> {
    this.logger.info('Unlink user account request received', { input });
    const { userId, accountId } = input;

    const accounts = await this.userAccountRepository.findByUserId(userId);
    const account = accounts.find(item => item.id === accountId);

    if (!account) throw new NotFoundException('This account id does not exist');

    if (account.provider === UserAccountProvider.PASSWORD) {
      throw new BusinessRuleException('PASSWORD_CANNOT_BE_UNLINKED', 'Cannot unlink a password account');
    }

    if (accounts.length === 1) {
      throw new BusinessRuleException('ONLY_WAY_TO_SIGN_IN', 'Cannot unlink the only account that signs the user in');
    }

    this.logger.info('Deleting user account...', { userId, accountId });
    await this.userAccountRepository.delete(accountId);
  }
}
