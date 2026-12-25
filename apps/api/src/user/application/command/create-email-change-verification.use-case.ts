import type { User } from '../../domain/model/user.model';
import type { UserAccount } from '../../domain/model/user-account.model';
import type { UserRepository } from '../../domain/repository/user.repository';
import type { UserAccountRepository } from '../../domain/repository/user-account.repository';
import type { UserEmailChangeVerificationRepository } from '../../domain/repository/user-email-change-verification.repository';

import { type ICurrentUser } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { EventPublisher } from '@znight/events';
import { DateTime } from 'luxon';

import { GoogleAuthService } from '../../../auth/infrastructure/social/google-auth.service';
import { PasswordManager } from '../../../auth/infrastructure/util/password-manager';
import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { generateRandomToken } from '../../../core/common/random-token';
import { EmailChangeVerificationCreatedEvent } from '../../domain/event/email-change-verification-created.event';
import { UserEmailChangeVerification } from '../../domain/model/user-email-change-verification.model';
import { UserAccountProvider } from '../../domain/user-account-provider.enum';
import { UserConfig } from '../../infrastructure/user.config';

export type CreateEmailChangeVerificationInput = {
  currentUser: ICurrentUser;
  newEmail: string;
  /** Asked again when the account has a password. */
  password?: string;
  /** Of a login with the linked Google account, when the account has no password. */
  googleCode?: string;
};

@Injectable()
export class CreateEmailChangeVerificationUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly userAccountRepository: UserAccountRepository,
    private readonly emailChangeVerificationRepository: UserEmailChangeVerificationRepository,
    private readonly googleAuthService: GoogleAuthService,
    private readonly config: UserConfig,
    private readonly eventBus: EventPublisher,
  ) {}

  async execute(input: CreateEmailChangeVerificationInput): Promise<void> {
    const currentUser = await this.userRepository.findByIdOrFail(input.currentUser.id);
    await this.confirmIdentity(currentUser, input);

    // Normalize email to lowercase
    const newEmail = input.newEmail.toLowerCase();

    // Check if the new email is the same as the current email
    if (currentUser.email.toLowerCase() === newEmail) {
      throw new BusinessRuleException('EMAIL_UNCHANGED', 'New email cannot be the same as current email');
    }

    // Check if the new email is already taken by another user
    const existingUser = await this.userRepository.findByEmail(newEmail);
    if (existingUser) {
      throw new BusinessRuleException('EMAIL_ALREADY_TAKEN', 'This email is already in use');
    }

    // Check if there's already a pending verification for this user
    const previousVerifications = await this.emailChangeVerificationRepository.findByUserId(currentUser.id);
    const hasActiveVerification = previousVerifications.some(verification => !verification.isExpired());

    if (hasActiveVerification) {
      throw new BusinessRuleException(
        'EMAIL_CHANGE_ALREADY_PENDING',
        'An email change request is already pending, please retry later',
      );
    }

    // Create the email change verification
    const token = generateRandomToken(20);
    const refusalToken = generateRandomToken(20);
    const emailChangeVerification = UserEmailChangeVerification.create({
      id: this.emailChangeVerificationRepository.newId(),
      user: currentUser,
      newEmail,
      token,
      refusalToken,
      requestedBySessionId: input.currentUser.sessionId,
      expiredAt: DateTime.now().plus({ minute: this.config.emailChangeVerificationTokenDurationInMinutes }).toJSDate(),
    });

    await this.emailChangeVerificationRepository.save(emailChangeVerification);

    // Publish event to send notification emails
    await this.eventBus.publish(
      new EmailChangeVerificationCreatedEvent({
        userId: currentUser.id,
        oldEmail: currentUser.email,
        newEmail,
        token,
        refusalToken,
      }),
    );
  }

  /**
   * The email gives the account away (a new password is sent there), so a session left open somewhere
   * is not enough to change it. The password always comes first: a Google account can be linked from
   * that same session.
   */
  private async confirmIdentity(user: User, input: CreateEmailChangeVerificationInput): Promise<void> {
    const accounts = await this.userAccountRepository.findByUserId(user.id);
    const passwordAccount = accounts.find(account => account.provider === UserAccountProvider.PASSWORD);

    const isConfirmed = passwordAccount
      ? input.password !== undefined &&
        (await PasswordManager.verify({ hash: passwordAccount.passwordHash, plainPassword: input.password }))
      : input.googleCode !== undefined && (await this.isLinkedGoogleAccount(accounts, input.googleCode));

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
