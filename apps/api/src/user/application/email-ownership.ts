import type { DrizzleTransaction } from '../../core/database/transaction-manager';
import type { EventAttendeeRepository } from '../../event/domain/repository/event-attendee.repository';
import type { PushSubscriptionRepository } from '../../notification/domain/repository/push-subscription.repository';
import type { User } from '../domain/model/user.model';
import type { UserRepository } from '../domain/repository/user.repository';
import type { UserAccountRepository } from '../domain/repository/user-account.repository';
import type { UserEmailChangeVerificationRepository } from '../domain/repository/user-email-change-verification.repository';
import type { UserEmailVerificationRepository } from '../domain/repository/user-email-verification.repository';
import type { UserSessionRepository } from '../domain/repository/user-session.repository';

import { type UserId } from '@wishlist/common';
import { Injectable } from '@znight/core';

import { UserAccountProvider } from '../domain/user-account-provider.enum';

/** What follows once someone proved that the address of an account is theirs, whatever the way. */
@Injectable()
export class EmailOwnership {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly userAccountRepository: UserAccountRepository,
    private readonly sessionRepository: UserSessionRepository,
    private readonly emailVerificationRepository: UserEmailVerificationRepository,
    private readonly emailChangeVerificationRepository: UserEmailChangeVerificationRepository,
    private readonly attendeeRepository: EventAttendeeRepository,
    private readonly pushSubscriptionRepository: PushSubscriptionRepository,
  ) {}

  /** Saves the user as the owner of their address, and gives them the invitations sent there. */
  async confirm(user: User, tx: DrizzleTransaction): Promise<User> {
    const owner = user.verifyEmail();

    await this.userRepository.save(owner, tx);
    await this.emailVerificationRepository.deleteByUserId(owner.id, tx);
    await this.attendeeRepository.linkInvitationsTo(owner, tx);

    return owner;
  }

  /**
   * Closes every way in of an account whose address was never proved, before giving it to the owner of the address:
   * somebody else may have signed up with it.
   */
  async evictUnverifiedHolder(userId: UserId, tx: DrizzleTransaction): Promise<void> {
    await this.userAccountRepository.deleteByUserIdAndProvider(userId, UserAccountProvider.PASSWORD, tx);
    await this.sessionRepository.revokeAllByUserId(userId, { tx });
    await this.emailChangeVerificationRepository.invalidateByUserId(userId, tx);
    await this.pushSubscriptionRepository.deleteByUserId(userId, tx);
  }
}
