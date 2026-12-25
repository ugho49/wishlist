import { Injectable, type OnStart } from '@znight/core';
import { getLogger } from '@znight/observability';

import { CoreConfig } from '../../core/core.config';
import { AuthConfig } from '../application/auth.config';

/** The size of the HS512 hash: a shorter key is weaker than the algorithm (RFC 7518, section 3.2). */
export const RECOMMENDED_SECRET_LENGTH = 64;
/** Below, anyone holding an access token could look for the key offline, then sign tokens for any account. */
export const MIN_SECRET_LENGTH = 32;

/** In production, the API does not start with a key short enough to be guessed. */
@Injectable()
export class AccessTokenSecretCheck implements OnStart {
  private readonly logger = getLogger(AccessTokenSecretCheck.name);

  constructor(
    private readonly coreConfig: CoreConfig,
    private readonly authConfig: AuthConfig,
  ) {}

  onStart(): void {
    if (!this.coreConfig.isProduction) return;
    const { length } = this.authConfig.accessTokenSecret;

    if (length < MIN_SECRET_LENGTH) {
      throw new Error(
        `AUTH_ACCESS_TOKEN_SECRET must have at least ${MIN_SECRET_LENGTH} characters (${RECOMMENDED_SECRET_LENGTH} recommended)`,
      );
    }

    if (length < RECOMMENDED_SECRET_LENGTH) {
      this.logger.warn(
        `AUTH_ACCESS_TOKEN_SECRET is shorter than the ${RECOMMENDED_SECRET_LENGTH} recommended characters`,
      );
    }
  }
}
