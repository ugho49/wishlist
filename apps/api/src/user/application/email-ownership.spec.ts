import type { EventAttendeeRepository } from '../../event/domain/repository/event-attendee.repository';
import type { PushSubscriptionRepository } from '../../notification/domain/repository/push-subscription.repository';
import type { UserRepository } from '../domain/repository/user.repository';
import type { UserAccountRepository } from '../domain/repository/user-account.repository';
import type { UserEmailChangeVerificationRepository } from '../domain/repository/user-email-change-verification.repository';
import type { UserEmailVerificationRepository } from '../domain/repository/user-email-verification.repository';
import type { UserSessionRepository } from '../domain/repository/user-session.repository';

import { UserBuilder } from '../../../test-utils/builders/user.builder';
import { createMock } from '../../../test-utils/mocks';
import { UserAccountProvider } from '../domain/user-account-provider.enum';
import { EmailOwnership } from './email-ownership';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('EmailOwnership', () => {
  const userRepository = createMock<UserRepository>();
  const userAccountRepository = createMock<UserAccountRepository>();
  const sessionRepository = createMock<UserSessionRepository>();
  const emailVerificationRepository = createMock<UserEmailVerificationRepository>();
  const emailChangeVerificationRepository = createMock<UserEmailChangeVerificationRepository>();
  const attendeeRepository = createMock<EventAttendeeRepository>();
  const pushSubscriptionRepository = createMock<PushSubscriptionRepository>();
  const emailOwnership = new EmailOwnership(
    userRepository,
    userAccountRepository,
    sessionRepository,
    emailVerificationRepository,
    emailChangeVerificationRepository,
    attendeeRepository,
    pushSubscriptionRepository,
  );
  const tx = {} as never;
  const user = new UserBuilder().withUnverifiedEmail().build();

  beforeEach(() => {
    mock.clearAllMocks();
  });

  it('should save the owner of the address and give them their invitations', async () => {
    const owner = await emailOwnership.confirm(user, tx);

    expect(owner.isEmailVerified()).toBe(true);
    expect(userRepository.save).toHaveBeenCalledExactlyOnceWith(owner, tx);
    expect(emailVerificationRepository.deleteByUserId).toHaveBeenCalledExactlyOnceWith(user.id, tx);
    expect(attendeeRepository.linkInvitationsTo).toHaveBeenCalledExactlyOnceWith(owner, tx);
  });

  it('should close every way in of whoever signed up with the address', async () => {
    await emailOwnership.evictUnverifiedHolder(user.id, tx);

    expect(userAccountRepository.deleteByUserIdAndProvider).toHaveBeenCalledExactlyOnceWith(
      user.id,
      UserAccountProvider.PASSWORD,
      tx,
    );
    expect(sessionRepository.revokeAllByUserId).toHaveBeenCalledExactlyOnceWith(user.id, { tx });
    expect(emailChangeVerificationRepository.invalidateByUserId).toHaveBeenCalledExactlyOnceWith(user.id, tx);
    expect(pushSubscriptionRepository.deleteByUserId).toHaveBeenCalledExactlyOnceWith(user.id, tx);
  });
});
