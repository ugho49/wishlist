import { BusinessRuleException } from '../common/business-rule.exception';

/** A counter shared by every API instance: at most `limit` hits per fixed window of `windowSeconds`. */
export type RateLimitRule = {
  /** Counter key, without the `rl:` prefix (`user-by-email:user:<id>`). */
  key: string;
  limit: number;
  windowSeconds: number;
};

export interface RateLimiter {
  /**
   * Counts `cost` hits (default 1) on every rule, or none at all when one of them would go over its
   * limit: then it throws a `BusinessRuleException` with the `RATE_LIMITED` code.
   */
  consume(rules: RateLimitRule[], cost?: number): Promise<void>;
}

/** For what is not a request: counts one hit like `consume`, and tells whether there was room for it. */
export async function tryConsume(rateLimiter: RateLimiter, rule: RateLimitRule): Promise<boolean> {
  try {
    await rateLimiter.consume([rule]);
    return true;
  } catch (error) {
    if (error instanceof BusinessRuleException) return false;
    throw error;
  }
}
