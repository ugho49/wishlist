import type { FeatureFlags, ICurrentUser } from '@wishlist/common';

/**
 * Evaluates, for a user, the feature flags shared with the frontend (`FeatureFlags` of `@wishlist/common`).
 * A flag that cannot be evaluated is off, unless `whenUnavailable` says otherwise: a flag that protects something
 * must not stop doing so because of an outage.
 */
export interface FeatureFlagProvider {
  isEnabled(flag: FeatureFlags, user: ICurrentUser, options?: { whenUnavailable?: boolean }): Promise<boolean>;
}
