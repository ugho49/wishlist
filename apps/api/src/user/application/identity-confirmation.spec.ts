import type { GoogleAccount, GoogleAccountProvider } from '../../auth/application/google-account.provider';
import type { UserAccountRepository } from '../domain/repository/user-account.repository';

import { UserBuilder } from '../../../test-utils/builders/user.builder';
import { UserAccountBuilder } from '../../../test-utils/builders/user-account.builder';
import { createMock } from '../../../test-utils/mocks';
import { PasswordManager } from '../../core/common/password-manager';
import { IdentityConfirmation } from './identity-confirmation';
import { beforeAll, beforeEach, describe, expect, it, mock } from 'bun:test';

const PASSWORD = 'Secret123!';

describe('IdentityConfirmation', () => {
  const userAccountRepository = createMock<UserAccountRepository>();
  const googleAccountProvider = createMock<GoogleAccountProvider>();
  const identityConfirmation = new IdentityConfirmation(userAccountRepository, googleAccountProvider);

  const user = new UserBuilder().withEmail('jean@test.fr').build();
  const google = () => new UserAccountBuilder().withGoogle('google-1').build(user);
  let passwordHash: string;

  beforeAll(async () => {
    passwordHash = await PasswordManager.hash(PASSWORD);
  });

  beforeEach(() => {
    mock.clearAllMocks();
    userAccountRepository.findByUserId.mockResolvedValue([
      google(),
      new UserAccountBuilder().buildPassword(user, passwordHash),
    ]);
  });

  it('should accept the password', async () => {
    await identityConfirmation.confirmOrFail(user.id, { password: PASSWORD });

    expect(userAccountRepository.findByUserId).toHaveBeenCalledWith(user.id);
  });

  it.each([
    { case: 'no proof', proof: {} },
    { case: 'a wrong password', proof: { password: 'Wrong123!' } },
    { case: 'a Google login while the account has a password', proof: { googleCode: 'code' } },
  ])('should reject $case', async ({ proof }) => {
    await expect(identityConfirmation.confirmOrFail(user.id, proof)).rejects.toMatchObject({
      code: 'IDENTITY_NOT_CONFIRMED',
    });
    expect(googleAccountProvider.getAccountFromCode).not.toHaveBeenCalled();
  });

  it('should accept the linked Google account when there is no password', async () => {
    userAccountRepository.findByUserId.mockResolvedValueOnce([google()]);
    googleAccountProvider.getAccountFromCode.mockResolvedValueOnce({ id: 'google-1' } as GoogleAccount);

    await identityConfirmation.confirmOrFail(user.id, { googleCode: 'code' });

    expect(googleAccountProvider.getAccountFromCode).toHaveBeenCalledWith('code');
  });

  it('should reject another Google account', async () => {
    userAccountRepository.findByUserId.mockResolvedValueOnce([google()]);
    googleAccountProvider.getAccountFromCode.mockResolvedValueOnce({ id: 'google-2' } as GoogleAccount);

    await expect(identityConfirmation.confirmOrFail(user.id, { googleCode: 'code' })).rejects.toMatchObject({
      code: 'IDENTITY_NOT_CONFIRMED',
    });
  });
});
