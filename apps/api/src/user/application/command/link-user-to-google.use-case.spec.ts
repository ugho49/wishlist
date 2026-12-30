import type { UserAccountId } from '@wishlist/common';
import type { GoogleAccount, GoogleAccountProvider } from '../../../auth/application/google-account.provider';
import type { UserRepository } from '../../domain/repository/user.repository';
import type { UserAccountRepository } from '../../domain/repository/user-account.repository';

import { uuid } from '@wishlist/common';
import { EventPublisher } from '@znight/events';

import { UserBuilder } from '../../../../test-utils/builders/user.builder';
import { UserAccountBuilder } from '../../../../test-utils/builders/user-account.builder';
import { createMock } from '../../../../test-utils/mocks';
import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { UserEmailVerifiedEvent } from '../../domain/event/user-email-verified.event';
import { User } from '../../domain/model/user.model';
import { UserAccountProvider } from '../../domain/user-account-provider.enum';
import { EmailOwnership } from '../email-ownership';
import { IdentityConfirmation } from '../identity-confirmation';
import { LinkUserToGoogleUseCase } from './link-user-to-google.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('LinkUserToGoogleUseCase', () => {
  const userRepository = createMock<UserRepository>();
  const userAccountRepository = createMock<UserAccountRepository>();
  const googleAccountProvider = createMock<GoogleAccountProvider>();
  const identityConfirmation = createMock<IdentityConfirmation>();
  const emailOwnership = createMock<EmailOwnership>();
  const transactionManager = createMock<TransactionManager>();
  const eventBus = createMock<EventPublisher>();

  let useCase: LinkUserToGoogleUseCase;
  let user: User;

  const googlePayload: GoogleAccount = {
    id: 'google-sub',
    email: 'jean@test.fr',
    isEmailVerified: true,
    pictureUrl: 'https://google/pic.png',
  };

  beforeEach(() => {
    mock.clearAllMocks();

    user = new UserBuilder().withEmail('jean@test.fr').build();
    userRepository.findByIdOrFail.mockResolvedValue(user);
    userAccountRepository.findByUserId.mockResolvedValue([]);
    userAccountRepository.findByProviderAccountId.mockResolvedValue(undefined);
    userAccountRepository.newId.mockReturnValue(uuid() as UserAccountId);
    googleAccountProvider.getAccountFromCode.mockResolvedValue(googlePayload);
    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));

    useCase = new LinkUserToGoogleUseCase(
      userRepository,
      userAccountRepository,
      googleAccountProvider,
      identityConfirmation,
      emailOwnership,
      transactionManager,
      eventBus,
    );
  });

  it('should reject when the user is already linked to Google', async () => {
    userAccountRepository.findByUserId.mockResolvedValueOnce([
      new UserAccountBuilder().withUser(user).withGoogle('existing').build(),
    ]);

    await expect(useCase.execute({ code: 'code', password: 'Secret123!', userId: user.id })).rejects.toMatchObject({
      code: 'GOOGLE_ACCOUNT_ALREADY_LINKED',
    });
  });

  it('should reject before asking Google when the identity is not confirmed', async () => {
    identityConfirmation.confirmOrFail.mockRejectedValueOnce(
      new BusinessRuleException('IDENTITY_NOT_CONFIRMED', 'The identity of the user is not confirmed'),
    );

    await expect(useCase.execute({ code: 'code', password: 'wrong', userId: user.id })).rejects.toMatchObject({
      code: 'IDENTITY_NOT_CONFIRMED',
    });
    expect(identityConfirmation.confirmOrFail).toHaveBeenCalledWith(user.id, { password: 'wrong' });
    expect(googleAccountProvider.getAccountFromCode).not.toHaveBeenCalled();
    expect(userAccountRepository.save).not.toHaveBeenCalled();
  });

  it('should reject when the Google account is already linked to another user', async () => {
    userAccountRepository.findByProviderAccountId.mockResolvedValueOnce(
      new UserAccountBuilder()
        .withUser(new UserBuilder().withEmail('other@test.fr').build())
        .withEmail('other@test.fr')
        .withGoogle('google-sub')
        .build(),
    );

    await expect(useCase.execute({ code: 'code', password: 'Secret123!', userId: user.id })).rejects.toMatchObject({
      code: 'GOOGLE_ACCOUNT_ALREADY_LINKED',
    });
  });

  it('should reject when the Google email is not verified', async () => {
    googleAccountProvider.getAccountFromCode.mockResolvedValueOnce({ ...googlePayload, isEmailVerified: false });

    await expect(useCase.execute({ code: 'code', password: 'Secret123!', userId: user.id })).rejects.toMatchObject({
      code: 'GOOGLE_EMAIL_NOT_VERIFIED',
    });
  });

  it('should reject when Google does not provide an email', async () => {
    googleAccountProvider.getAccountFromCode.mockResolvedValueOnce({ ...googlePayload, email: undefined });

    await expect(useCase.execute({ code: 'code', password: 'Secret123!', userId: user.id })).rejects.toMatchObject({
      code: 'GOOGLE_PROFILE_INCOMPLETE',
    });
  });

  it('should link the Google account and copy the picture when the user has none', async () => {
    const { userAccount } = await useCase.execute({ code: 'code', password: 'Secret123!', userId: user.id });

    expect(userAccount.provider).toBe(UserAccountProvider.GOOGLE);
    expect(userAccount.providerAccountId).toBe('google-sub');
    expect(userRepository.save).toHaveBeenCalledTimes(1);
    expect(userAccountRepository.save).toHaveBeenCalledTimes(1);
    expect(userRepository.save.mock.calls[0]?.[0]?.pictureUrl).toBe('https://google/pic.png');
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  describe('when the email was never verified', () => {
    beforeEach(() => {
      user = new UserBuilder().withEmail('jean@test.fr').withUnverifiedEmail().build();
      userRepository.findByIdOrFail.mockResolvedValue(user);
    });

    it('should count the same Google address as a proof', async () => {
      await useCase.execute({ code: 'code', password: 'Secret123!', userId: user.id });

      expect(emailOwnership.confirm.mock.calls[0]?.[0]).toMatchObject({ id: user.id, email: 'jean@test.fr' });
      expect(userAccountRepository.save).toHaveBeenCalledTimes(1);
      expect(eventBus.publish.mock.calls[0]?.[0]).toBeInstanceOf(UserEmailVerifiedEvent);
    });

    it('should refuse another Google address', async () => {
      googleAccountProvider.getAccountFromCode.mockResolvedValueOnce({ ...googlePayload, email: 'alice@test.fr' });

      await expect(useCase.execute({ code: 'code', password: 'Secret123!', userId: user.id })).rejects.toMatchObject({
        code: 'EMAIL_NOT_VERIFIED',
      });
      expect(userAccountRepository.save).not.toHaveBeenCalled();
      expect(emailOwnership.confirm).not.toHaveBeenCalled();
    });
  });
});
