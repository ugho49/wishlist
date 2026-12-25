import type { FeatureFlags, ICurrentUser } from '@wishlist/common';
import type { FeatureFlagProvider } from '../feature-flag.provider';

import { init, type LDClient, type LDLogger } from '@launchdarkly/node-server-sdk';
import { Injectable, type OnStart, type OnStop } from '@znight/core';
import { getLogger } from '@znight/observability';

import { FeatureFlagConfig } from '../feature-flag.config';

const INITIALIZATION_TIMEOUT_IN_SECONDS = 5;

/**
 * Feature flags of LaunchDarkly, evaluated for a user with the context the frontend identifies
 * (`kind: 'user'`, `key`: the user id), so that the API and the frontend agree on each flag.
 *
 * Without SDK key, or when LaunchDarkly cannot answer, a flag is off unless the caller asked for `whenUnavailable`.
 */
@Injectable()
export class LaunchDarklyFeatureFlagProvider implements FeatureFlagProvider, OnStart, OnStop {
  private readonly logger = getLogger(LaunchDarklyFeatureFlagProvider.name);
  private readonly client?: LDClient;

  constructor(config: FeatureFlagConfig) {
    if (!config.launchdarklySdkKey) {
      this.logger.info('No LaunchDarkly SDK key: every feature flag is off');
      return;
    }

    this.client = init(config.launchdarklySdkKey, { logger: this.launchdarklyLogger() });
  }

  async onStart() {
    if (!this.client) return;

    try {
      await this.client.waitForInitialization({ timeout: INITIALIZATION_TIMEOUT_IN_SECONDS });
      this.logger.info('LaunchDarkly client initialized');
    } catch (error) {
      // The client keeps trying in the background; the flags stay off until it succeeds.
      this.logger.warn('LaunchDarkly client not initialized, feature flags are off until it is', { error });
    }
  }

  async isEnabled(
    flag: FeatureFlags,
    user: ICurrentUser,
    { whenUnavailable = false }: { whenUnavailable?: boolean } = {},
  ): Promise<boolean> {
    if (!this.client) return whenUnavailable;

    try {
      return await this.client.boolVariation(flag, { kind: 'user', key: user.id, email: user.email }, whenUnavailable);
    } catch (error) {
      this.logger.warn('Fail to evaluate feature flag', { flag, whenUnavailable, error });
      return whenUnavailable;
    }
  }

  /** Sends the analytics events still buffered (flag evaluations): `close()` drops them. */
  async onStop() {
    if (!this.client) return;

    try {
      await this.client.flush();
    } catch (error) {
      this.logger.warn('Fail to flush the LaunchDarkly events', { error });
    }
  }

  /** Also runs when the application failed to start (onStop did not run): closes the connection to LaunchDarkly. */
  [Symbol.dispose]() {
    this.client?.close();
  }

  private launchdarklyLogger(): LDLogger {
    const logger = getLogger('LaunchDarkly');

    return {
      error: (...args: unknown[]) => logger.error(args.join(' ')),
      warn: (...args: unknown[]) => logger.warn(args.join(' ')),
      info: (...args: unknown[]) => logger.info(args.join(' ')),
      debug: (...args: unknown[]) => logger.debug(args.join(' ')),
    };
  }
}
