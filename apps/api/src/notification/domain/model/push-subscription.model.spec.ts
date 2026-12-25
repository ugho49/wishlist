import type { PushSubscriptionId, UserId } from '@wishlist/common';

import { uuid } from '@wishlist/common';

import { IPHONE_USER_AGENT } from '../../../../test-utils/builders/push-subscription.builder';
import { UserSessionDeviceType } from '../../../user/domain/user-session-device-type.enum';
import { PushSubscription } from './push-subscription.model';
import { describe, expect, it } from 'bun:test';

const create = (userAgent?: string) =>
  PushSubscription.create({
    id: uuid() as PushSubscriptionId,
    userId: uuid() as UserId,
    endpoint: 'https://web.push.apple.com/device-1',
    p256dh: 'p256dh',
    auth: 'auth',
    userAgent,
  });

describe('PushSubscription', () => {
  describe('create', () => {
    it('should read the device from the user agent', () => {
      const subscription = create(IPHONE_USER_AGENT);

      expect(subscription.userAgent).toBe(IPHONE_USER_AGENT);
      expect(subscription.device).toMatchObject({
        browser: 'Mobile Safari',
        os: 'iOS',
        osVersion: '18.1',
        type: UserSessionDeviceType.MOBILE,
        vendor: 'Apple',
        model: 'iPhone',
        label: 'Apple iPhone',
      });
    });

    it('should name an unknown device when the request had no user agent', () => {
      const subscription = create(undefined);

      expect(subscription.userAgent).toBeUndefined();
      expect(subscription.device).toEqual({
        browser: 'Navigateur inconnu',
        os: 'Système inconnu',
        type: UserSessionDeviceType.UNKNOWN,
        label: 'Appareil inconnu',
      });
    });

    it('should cut a user agent longer than the column, after reading the device', () => {
      const subscription = create(`${IPHONE_USER_AGENT} ${'x'.repeat(2000)}`);

      expect(subscription.userAgent).toHaveLength(1000);
      expect(subscription.device.label).toBe('Apple iPhone');
    });
  });

  describe('refresh', () => {
    const CHROME_MAC =
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

    it('should keep the owner and the activation date, and read the new user agent', () => {
      const subscription = create(IPHONE_USER_AGENT);

      const refreshed = subscription.refresh({ p256dh: 'new-p256dh', auth: 'new-auth', userAgent: CHROME_MAC });

      expect(refreshed).toMatchObject({
        id: subscription.id,
        userId: subscription.userId,
        endpoint: subscription.endpoint,
        createdAt: subscription.createdAt,
        p256dh: 'new-p256dh',
        auth: 'new-auth',
        userAgent: CHROME_MAC,
      });
      expect(refreshed.device.browser).toBe('Chrome');
    });

    it('should keep the known device when the request has no user agent', () => {
      const subscription = create(IPHONE_USER_AGENT);

      const refreshed = subscription.refresh({ p256dh: 'new-p256dh', auth: 'new-auth', userAgent: undefined });

      expect(refreshed.userAgent).toBe(IPHONE_USER_AGENT);
      expect(refreshed.device).toEqual(subscription.device);
      expect(refreshed.p256dh).toBe('new-p256dh');
    });
  });
});
