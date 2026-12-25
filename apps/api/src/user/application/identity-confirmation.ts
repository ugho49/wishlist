import type { UserId } from '@wishlist/common';
import type { UserAccount } from '../domain/model/user-account.model';
import type { UserAccountRepository } from '../domain/repository/user-account.repository';

import { Injectable } from '@znight/core';

import { GoogleAuthService } from '../../auth/infrastructure/social/google-auth.service';
import { PasswordManager } from '../../auth/infrastructure/util/password-manager';
import { BusinessRuleException } from '../../core/common/business-rule.exception';
import { UserAccountProvider } from '../domain/user-account-provider.enum';

export type IdentityProof = {
  /** Asked again when the account has a password. */
  password?: string;
  /** Of a login with the linked Google account, when the account has no password. */
  googleCode?: string;
};

/**
 * Asked before what gives the account away or ends it: a session left open somewhere is not enough. The password
 * always comes first, since a Google account can be linked from that same session.
 */
@Injectable()
export class IdentityConfirmation {
  constructor(
    private readonly userAccountRepository: UserAccountRepository,
    private readonly googleAuthService: GoogleAuthService,
  ) {}

  async confirmOrFail(userId: UserId, proof: IdentityProof): Promise<void> {
    const accounts = await this.userAccountRepository.findByUserId(userId);
    const passwordAccount = accounts.find(account => account.provider === UserAccountProvider.PASSWORD);

    const isConfirmed = passwordAccount
      ? proof.password !== undefined &&
        (await PasswordManager.verify({ hash: passwordAccount.passwordHash, plainPassword: proof.password }))
      : proof.googleCode !== undefined && (await this.isLinkedGoogleAccount(accounts, proof.googleCode));

    if (!isConfirmed) {
      throw new BusinessRuleException('IDENTITY_NOT_CONFIRMED', 'The identity of the user is not confirmed');
    }
  }

  private async isLinkedGoogleAccount(accounts: UserAccount[], googleCode: string): Promise<boolean> {
    const googleAccount = accounts.find(account => account.provider === UserAccountProvider.GOOGLE);
    if (!googleAccount) return false;

    const { sub } = await this.googleAuthService.getGoogleAccountFromCode(googleCode);
    return sub === googleAccount.providerAccountId;
  }
}
