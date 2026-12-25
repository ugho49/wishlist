import type { UserAccountId } from '@wishlist/common';
import type { TokenPayload } from 'google-auth-library';
import type { UserRepository } from '../../domain/repository/user.repository';
import type { UserAccountRepository } from '../../domain/repository/user-account.repository';

import { uuid } from '@wishlist/common';
import { EventPublisher } from '@znight/events';
import { BadRequestException } from '@znight/http';

import { UserBuilder } from '../../../../test-utils/builders/user.builder';
import { UserAccountBuilder } from '../../../../test-utils/builders/user-account.builder';
import { createMock } from '../../../../test-utils/mocks';
import { GoogleAuthService } from '../../../auth/infrastructure/social/google-auth.service';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { UserEmailVerifiedEvent } from '../../domain/event/user-email-verified.event';
import { User } from '../../domain/model/user.model';
import { UserAccountProvider } from '../../domain/user-account-provider.enum';
import { EmailOwnership } from '../email-ownership';
import { LinkUserToGoogleUseCase } from './link-user-to-google.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('LinkUserToGoogleUseCase', () => {
  const userRepository = createMock<UserRepository>();
  const userAccountRepository = createMock<UserAccountRepository>();
  const googleAuthService = createMock<GoogleAuthService>();
  const emailOwnership = createMock<EmailOwnership>();
  const transactionManager = createMock<TransactionManager>();
  const eventBus = createMock<EventPublisher>();

  let useCase: LinkUserToGoogleUseCase;
  let user: User;

  const googlePayload: TokenPayload = {
    iss: 'https://accounts.google.com',
    aud: 'client-id',
    iat: 0,
    exp: 0,
    sub: 'google-sub',
    email: 'jean@test.fr',
    email_verified: true,
    name: 'Jean Dupont',
    picture: 'https://google/pic.png',
  };

  beforeEach(() => {
    mock.clearAllMocks();

    user = new UserBuilder().withEmail('jean@test.fr').build();
    userRepository.findByIdOrFail.mockResolvedValue(user);
    userAccountRepository.findByUserId.mockResolvedValue([]);
    userAccountRepository.findByProviderAccountId.mockResolvedValue(undefined);
    userAccountRepository.newId.mockReturnValue(uuid() as UserAccountId);
    googleAuthService.getGoogleAccountFromCode.mockResolvedValue(googlePayload);
    transactionManager.runInTransaction.mockImplementation(async fn => fn({} as never));

    useCase = new LinkUserToGoogleUseCase(
      userRepository,
      userAccountRepository,
      googleAuthService,
      emailOwnership,
      transactionManager,
      eventBus,
    );
  });

  it('should reject when the user is already linked to Google', async () => {
    userAccountRepository.findByUserId.mockResolvedValueOnce([
      new UserAccountBuilder().withUser(user).withGoogle('existing').build(),
    ]);

    await expect(useCase.execute({ code: 'code', userId: user.id })).rejects.toMatchObject({
      code: 'GOOGLE_ACCOUNT_ALREADY_LINKED',
    });
  });

  it('should reject when the Google account is already linked to another user', async () => {
    userAccountRepository.findByProviderAccountId.mockResolvedValueOnce(
      new UserAccountBuilder()
        .withUser(new UserBuilder().withEmail('other@test.fr').build())
        .withEmail('other@test.fr')
        .withGoogle('google-sub')
        .build(),
    );

    await expect(useCase.execute({ code: 'code', userId: user.id })).rejects.toMatchObject({
      code: 'GOOGLE_ACCOUNT_ALREADY_LINKED',
    });
  });

  it('should reject when the Google email is not verified', async () => {
    googleAuthService.getGoogleAccountFromCode.mockResolvedValueOnce({ ...googlePayload, email_verified: false });

    await expect(useCase.execute({ code: 'code', userId: user.id })).rejects.toMatchObject({
      code: 'GOOGLE_EMAIL_NOT_VERIFIED',
    });
  });

  it('should reject when Google does not provide an email', async () => {
    googleAuthService.getGoogleAccountFromCode.mockResolvedValueOnce({ ...googlePayload, email: undefined });

    await expect(useCase.execute({ code: 'code', userId: user.id })).rejects.toThrow(BadRequestException);
  });

  it('should link the Google account and copy the picture when the user has none', async () => {
    const { userAccount } = await useCase.execute({ code: 'code', userId: user.id });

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
      await useCase.execute({ code: 'code', userId: user.id });

      expect(emailOwnership.confirm.mock.calls[0]?.[0]).toMatchObject({ id: user.id, email: 'jean@test.fr' });
      expect(userAccountRepository.save).toHaveBeenCalledTimes(1);
      expect(eventBus.publish.mock.calls[0]?.[0]).toBeInstanceOf(UserEmailVerifiedEvent);
    });

    it('should refuse another Google address', async () => {
      googleAuthService.getGoogleAccountFromCode.mockResolvedValueOnce({ ...googlePayload, email: 'alice@test.fr' });

      await expect(useCase.execute({ code: 'code', userId: user.id })).rejects.toMatchObject({
        code: 'EMAIL_NOT_VERIFIED',
      });
      expect(userAccountRepository.save).not.toHaveBeenCalled();
      expect(emailOwnership.confirm).not.toHaveBeenCalled();
    });
  });
});
