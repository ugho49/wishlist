import type { FeatureFlags, ICurrentUser } from '@wishlist/common';

/**
 * Evaluates, for a user, the feature flags shared with the frontend (`FeatureFlags` of `@wishlist/common`).
 * A flag that cannot be evaluated is off.
 */
export interface FeatureFlagProvider {
  isEnabled(flag: FeatureFlags, user: ICurrentUser): Promise<boolean>;
}
