import type { ICurrentUser } from '@wishlist/common';

import { FeatureFlags } from '@wishlist/common';

import { toCurrentUser, UserBuilder } from '../../../../test-utils/builders/user.builder';
import { FeatureFlagConfig } from '../feature-flag.config';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

const client = {
  waitForInitialization: mock(async () => {}),
  boolVariation: mock(async () => false),
  flush: mock(async () => {}),
  close: mock(() => {}),
};
const init = mock();

mock.module('@launchdarkly/node-server-sdk', () => ({ init }));

// Imported after the SDK mock, so that the provider gets the mocked `init`
const { LaunchDarklyFeatureFlagProvider } = await import('./launchdarkly.provider');

const configWith = (launchdarklySdkKey?: string) => Object.assign(new FeatureFlagConfig(), { launchdarklySdkKey });

describe('LaunchDarklyFeatureFlagProvider', () => {
  const flag = FeatureFlags.HIDE_RESERVED_BY_WHEN_SECRET_SANTA_IS_ON;
  let user: ICurrentUser;

  beforeEach(() => {
    init.mockReturnValue(client);
    client.waitForInitialization.mockResolvedValue();
    client.boolVariation.mockResolvedValue(true);
    client.flush.mockResolvedValue();
    user = toCurrentUser(new UserBuilder().withEmail('user@test.fr').build());
  });

  describe('without SDK key', () => {
    it('should not connect to LaunchDarkly and keep every flag off', async () => {
      const provider = new LaunchDarklyFeatureFlagProvider(configWith(undefined));

      await provider.onStart();
      expect(await provider.isEnabled(flag, user)).toBe(false);
      await provider.onStop();
      provider[Symbol.dispose]();

      expect(init).not.toHaveBeenCalled();
    });

    it('should answer what the caller asked for when the flag is unavailable', async () => {
      const provider = new LaunchDarklyFeatureFlagProvider(configWith(undefined));

      expect(await provider.isEnabled(flag, user, { whenUnavailable: true })).toBe(true);
    });
  });

  describe('with SDK key', () => {
    it('should evaluate the flag for the user context of the frontend', async () => {
      const provider = new LaunchDarklyFeatureFlagProvider(configWith('sdk-key'));

      expect(await provider.isEnabled(flag, user)).toBe(true);
      expect(init).toHaveBeenCalledWith('sdk-key', expect.anything());
      expect(client.boolVariation).toHaveBeenCalledWith(flag, { kind: 'user', key: user.id, email: user.email }, false);
    });

    it('should consider the flag off when the evaluation fails', async () => {
      client.boolVariation.mockRejectedValueOnce(new Error('LaunchDarkly down'));
      const provider = new LaunchDarklyFeatureFlagProvider(configWith('sdk-key'));

      expect(await provider.isEnabled(flag, user)).toBe(false);
    });

    it('should fall back to what the caller asked for, in the SDK and when the evaluation fails', async () => {
      const provider = new LaunchDarklyFeatureFlagProvider(configWith('sdk-key'));

      await provider.isEnabled(flag, user, { whenUnavailable: true });
      expect(client.boolVariation).toHaveBeenLastCalledWith(flag, expect.anything(), true);

      client.boolVariation.mockRejectedValueOnce(new Error('LaunchDarkly down'));
      expect(await provider.isEnabled(flag, user, { whenUnavailable: true })).toBe(true);
    });

    it('should start even when LaunchDarkly does not answer in time', async () => {
      client.waitForInitialization.mockRejectedValueOnce(new Error('timeout'));
      const provider = new LaunchDarklyFeatureFlagProvider(configWith('sdk-key'));

      await expect(provider.onStart()).resolves.toBeUndefined();
    });

    it('should send the buffered events on stop, then close the client on dispose', async () => {
      const provider = new LaunchDarklyFeatureFlagProvider(configWith('sdk-key'));

      await provider.onStop();
      expect(client.flush).toHaveBeenCalledTimes(1);
      expect(client.close).not.toHaveBeenCalled();

      provider[Symbol.dispose]();
      expect(client.close).toHaveBeenCalledTimes(1);
    });

    it('should still stop when the events cannot be sent', async () => {
      client.flush.mockRejectedValueOnce(new Error('LaunchDarkly down'));
      const provider = new LaunchDarklyFeatureFlagProvider(configWith('sdk-key'));

      await expect(provider.onStop()).resolves.toBeUndefined();
    });
  });
});
