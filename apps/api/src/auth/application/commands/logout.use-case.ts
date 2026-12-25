import type { UserSession } from '../../../user/domain/model/user-session.model';

import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';

import { type UserSessionRepository } from '../../../user/domain/repository/user-session.repository';
import { RefreshTokenManager } from '../../infrastructure/util/refresh-token';

export type LogoutInput = {
  refreshToken: string;
};

@Injectable()
export class LogoutUseCase {
  private readonly logger = getLogger(LogoutUseCase.name);

  constructor(private readonly sessionRepository: UserSessionRepository) {}

  async execute(input: LogoutInput): Promise<void> {
    this.logger.info('Logout request received');

    const session = await this.findSession(input.refreshToken);

    if (!session || session.revokedAt) {
      return;
    }

    await this.sessionRepository.save(session.revoke());
    this.logger.info('Session revoked', { sessionId: session.id });
  }

  /** Also from a token already replaced: the browser may have missed the last renewal. */
  private async findSession(refreshToken: string): Promise<UserSession | undefined> {
    const session = await this.sessionRepository.findByTokenHash(RefreshTokenManager.hash(refreshToken));
    if (session) return session;

    const familyHash = RefreshTokenManager.hashFamily(refreshToken);
    return familyHash ? this.sessionRepository.findByTokenFamilyHash(familyHash) : undefined;
  }
}
