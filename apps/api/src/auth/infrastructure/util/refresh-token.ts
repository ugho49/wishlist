import { randomBytes } from 'node:crypto';

import { hashToken } from '../../../core/common/random-token';

const DURATION_MULTIPLIERS = {
  ms: 1,
  s: 1000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
} as const;

type DurationUnit = keyof typeof DURATION_MULTIPLIERS;

export const RefreshTokenManager = {
  /**
   * `<family>.<secret>`: the secret changes at each renewal, the family is the same for the whole session. A token whose
   * family is known but which is not the current one was therefore already used.
   */
  generateRaw(previousToken?: string): string {
    const family = (previousToken && familyOf(previousToken)) ?? randomBytes(16).toString('base64url');
    return `${family}.${randomBytes(32).toString('base64url')}`;
  },

  hash: hashToken,

  /** Undefined for a token made before the families. */
  hashFamily(token: string): string | undefined {
    const family = familyOf(token);
    return family && hashToken(family);
  },

  durationToDate(duration: string, from = new Date()): Date {
    return new Date(from.getTime() + durationToMs(duration));
  },
};

function familyOf(token: string): string | undefined {
  const [family, secret] = token.split('.');
  return family && secret ? family : undefined;
}

export function durationToMs(duration: string): number {
  const match = /^(\d+)(ms|s|m|h|d)$/.exec(duration);
  if (!match?.[1] || !match[2]) {
    throw new Error(`Invalid duration: ${duration}`);
  }

  const amount = Number(match[1]);
  const unit = match[2] as DurationUnit;
  return amount * DURATION_MULTIPLIERS[unit];
}
