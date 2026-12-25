import type { CoreConfig } from '../../core/core.config';
import type { AuthConfig } from '../application/auth.config';

import { AccessTokenSecretCheck } from './access-token-secret.check';
import { describe, expect, it } from 'bun:test';

describe('AccessTokenSecretCheck', () => {
  const check = (params: { isProduction: boolean; length: number }) =>
    new AccessTokenSecretCheck(
      { isProduction: params.isProduction } as CoreConfig,
      { accessTokenSecret: 'x'.repeat(params.length) } as AuthConfig,
    );

  it('should refuse to start in production with a short secret', () => {
    expect(() => check({ isProduction: true, length: 31 }).onStart()).toThrow('AUTH_ACCESS_TOKEN_SECRET');
  });

  it.each([32, 64])('should start in production with a secret of %d characters', length => {
    expect(() => check({ isProduction: true, length }).onStart()).not.toThrow();
  });

  it('should start with any secret outside of production', () => {
    expect(() => check({ isProduction: false, length: 4 }).onStart()).not.toThrow();
  });
});
