import type { SecretSantaId, UserId } from '@wishlist/common';
import type { RateLimiter } from '../../core/rate-limit/rate-limiter';

import { ONE_DAY_IN_SECONDS, type RateLimitConfig } from '../../core/rate-limit/rate-limit.config';

/**
 * A draw writes to every participant, with a title and a description that the organizer chose, and so
 * does its cancellation. The draw pays for both, so that a draw already made can always be cancelled.
 */
export async function consumeDraw(
  rateLimiter: RateLimiter,
  config: RateLimitConfig,
  draw: { userId: UserId; secretSantaId: SecretSantaId; participants: number },
): Promise<void> {
  await rateLimiter.consume([
    {
      key: `draw:secret-santa:${draw.secretSantaId}`,
      limit: config.drawsPerSecretSanta,
      windowSeconds: ONE_DAY_IN_SECONDS,
    },
  ]);
  await rateLimiter.consume(
    [{ key: `draw-emails:user:${draw.userId}`, limit: config.drawEmailsPerUser, windowSeconds: ONE_DAY_IN_SECONDS }],
    draw.participants * 2,
  );
}
