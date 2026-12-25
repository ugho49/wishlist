import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { UserSessionRepository } from '../../../user/domain/repository/user-session.repository';
import type { AuthConfig } from '../../infrastructure/auth.config';
import type { TokenService } from '../../infrastructure/token.service';

import { UnauthorizedException } from '@znight/http';

import { UserBuilder } from '../../../../test-utils/builders/user.builder';
import { UserSessionBuilder } from '../../../../test-utils/builders/user-session.builder';
import { createMock } from '../../../../test-utils/mocks';
import { User } from '../../../user/domain/model/user.model';
import { UserSession } from '../../../user/domain/model/user-session.model';
import { RefreshTokenManager } from '../../infrastructure/util/refresh-token';
import { RefreshSessionUseCase } from './refresh-session.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('RefreshSessionUseCase', () => {
  const userRepository = createMock<UserRepository>();
  const sessionRepository = createMock<UserSessionRepository>();
  const tokenService = createMock<TokenService>();
  const config = { refreshTokenDuration: '30d' } as AuthConfig;

  let useCase: RefreshSessionUseCase;
  let user: User;
  let session: UserSession;
  let rawToken: string;

  beforeEach(() => {
    mock.clearAllMocks();

    user = new UserBuilder().withEmail('jean@test.fr').build();
    rawToken = RefreshTokenManager.generateRaw();
    session = new UserSessionBuilder().withTokenHash(RefreshTokenManager.hash(rawToken)).build(user);

    sessionRepository.findByTokenHash.mockResolvedValue(session);
    sessionRepository.saveRotation.mockResolvedValue(true);
    userRepository.findById.mockResolvedValue(user);
    tokenService.sign.mockResolvedValue('new-access-token');

    useCase = new RefreshSessionUseCase(userRepository, sessionRepository, config, tokenService);
  });

  it('should reject when the refresh token is unknown', async () => {
    sessionRepository.findByTokenHash.mockResolvedValueOnce(undefined);

    await expect(useCase.execute({ refreshToken: rawToken, ip: '10.0.0.1' })).rejects.toThrow(UnauthorizedException);
    expect(sessionRepository.saveRotation).not.toHaveBeenCalled();
  });

  it('should reject when the session is revoked', async () => {
    sessionRepository.findByTokenHash.mockResolvedValueOnce(
      new UserSessionBuilder().withTokenHash(session.tokenHash).revoked().build(user),
    );

    await expect(useCase.execute({ refreshToken: rawToken, ip: '10.0.0.1' })).rejects.toThrow(UnauthorizedException);
    expect(sessionRepository.saveRotation).not.toHaveBeenCalled();
  });

  it('should reject when the session is expired', async () => {
    sessionRepository.findByTokenHash.mockResolvedValueOnce(
      new UserSessionBuilder().withTokenHash(session.tokenHash).expired().build(user),
    );

    await expect(useCase.execute({ refreshToken: rawToken, ip: '10.0.0.1' })).rejects.toThrow(UnauthorizedException);
    expect(sessionRepository.saveRotation).not.toHaveBeenCalled();
  });

  it('should reject when the user is missing or disabled', async () => {
    userRepository.findById.mockResolvedValueOnce(undefined);

    await expect(useCase.execute({ refreshToken: rawToken, ip: '10.0.0.1' })).rejects.toThrow(UnauthorizedException);
    expect(sessionRepository.saveRotation).not.toHaveBeenCalled();
  });

  it('should reject when the user is disabled', async () => {
    userRepository.findById.mockResolvedValueOnce(new UserBuilder().withEmail('jean@test.fr').disabled().build());

    await expect(useCase.execute({ refreshToken: rawToken, ip: '10.0.0.1' })).rejects.toThrow(UnauthorizedException);
    expect(sessionRepository.saveRotation).not.toHaveBeenCalled();
  });

  it('should issue new tokens and rotate the refresh token', async () => {
    const result = await useCase.execute({ refreshToken: rawToken, ip: '10.0.0.2', userAgent: 'Firefox' });

    expect(result.accessToken).toBe('new-access-token');
    expect(result.refreshToken).not.toBe(rawToken);
    expect(tokenService.sign).toHaveBeenCalledWith({
      sub: user.id,
      email: user.email,
      authorities: user.authorities,
      sid: session.id,
    });
    expect(sessionRepository.saveRotation).toHaveBeenCalledTimes(1);
    const [saved, params] = sessionRepository.saveRotation.mock.calls[0]!;
    expect(saved.id).toBe(session.id);
    expect(saved.tokenHash).toBe(RefreshTokenManager.hash(result.refreshToken));
    expect(saved.tokenHash).not.toBe(session.tokenHash);
    expect(saved.ip).toBe('10.0.0.2');
    expect(saved.userAgent).toBe(session.userAgent);
    expect(params).toEqual({ previousTokenHash: session.tokenHash });
  });

  it('should keep the family of the token from one renewal to the next', async () => {
    const { refreshToken } = await useCase.execute({ refreshToken: rawToken });

    const saved = sessionRepository.saveRotation.mock.calls[0]?.[0];
    expect(saved?.tokenFamilyHash).toBe(RefreshTokenManager.hashFamily(rawToken));
    expect(RefreshTokenManager.hashFamily(refreshToken)).toBe(RefreshTokenManager.hashFamily(rawToken));
  });

  it('should give a family to a session opened before they existed', async () => {
    const { refreshToken } = await useCase.execute({ refreshToken: 'token-without-family' });

    const saved = sessionRepository.saveRotation.mock.calls[0]?.[0];
    expect(saved?.tokenFamilyHash).toBeString();
    expect(saved?.tokenFamilyHash).toBe(RefreshTokenManager.hashFamily(refreshToken));
  });

  it('should reject when another request used the token, or closed the session, meanwhile', async () => {
    sessionRepository.saveRotation.mockResolvedValueOnce(false);

    await expect(useCase.execute({ refreshToken: rawToken })).rejects.toThrow(UnauthorizedException);
    expect(tokenService.sign).not.toHaveBeenCalled();
  });

  describe('when the token was already used', () => {
    const refreshWithOldTokenOf = (renewed: UserSession) => {
      sessionRepository.findByTokenHash.mockResolvedValueOnce(undefined);
      sessionRepository.findByTokenFamilyHash.mockResolvedValueOnce(renewed);
      return useCase.execute({ refreshToken: rawToken });
    };

    it('should close the session', async () => {
      const renewed = new UserSessionBuilder().lastUsedAt(new Date(Date.now() - 60_000)).build(user);

      await expect(refreshWithOldTokenOf(renewed)).rejects.toThrow(UnauthorizedException);

      expect(sessionRepository.findByTokenFamilyHash).toHaveBeenCalledWith(RefreshTokenManager.hashFamily(rawToken));
      const saved = sessionRepository.save.mock.calls[0]?.[0];
      expect(saved?.id).toBe(renewed.id);
      expect(saved?.revokedAt).toBeInstanceOf(Date);
    });

    it('should leave the session open right after a renewal: two tabs may send the same token at once', async () => {
      await expect(refreshWithOldTokenOf(new UserSessionBuilder().build(user))).rejects.toThrow(UnauthorizedException);

      expect(sessionRepository.save).not.toHaveBeenCalled();
    });

    it('should leave a session that is already closed alone', async () => {
      const closed = new UserSessionBuilder()
        .lastUsedAt(new Date(Date.now() - 60_000))
        .revoked()
        .build(user);

      await expect(refreshWithOldTokenOf(closed)).rejects.toThrow(UnauthorizedException);

      expect(sessionRepository.save).not.toHaveBeenCalled();
    });
  });
});
