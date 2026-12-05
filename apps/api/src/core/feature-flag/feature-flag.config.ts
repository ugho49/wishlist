import { Config, Secret } from '@znight/config';

/** LaunchDarkly: the feature flags shared with the frontend. */
@Config()
export class FeatureFlagConfig {
  /** Server-side SDK key. Unset (locally, in the integration tests), every flag is off. */
  @Secret('LAUNCHDARKLY_SDK_KEY') launchdarklySdkKey?: string;
}
