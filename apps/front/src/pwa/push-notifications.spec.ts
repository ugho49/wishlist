import {
  isSubscribedWithOtherKey,
  type PushStatusContext,
  resolvePushStatus,
  toPushSubscriptionInput,
  vapidKeyToBytes,
} from './push-notifications';

const PUBLIC_KEY = 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM';

const context = (overrides: Partial<PushStatusContext> = {}): PushStatusContext => ({
  configured: true,
  supported: true,
  ios: false,
  standalone: false,
  permission: 'default',
  subscribed: false,
  ...overrides,
});

const subscription = (json: PushSubscriptionJSON, applicationServerKey: ArrayBuffer | null = null) =>
  ({ toJSON: () => json, options: { applicationServerKey, userVisibleOnly: true } }) as unknown as PushSubscription;

describe('push notifications', () => {
  describe('resolvePushStatus', () => {
    it('is unconfigured when the API has no VAPID key, whatever the browser', () => {
      expect(resolvePushStatus(context({ configured: false, subscribed: true }))).toBe('unconfigured');
    });

    it('asks to install the app on an iPhone browser tab', () => {
      expect(resolvePushStatus(context({ supported: false, ios: true }))).toBe('install');
    });

    it('is unsupported on a browser without Web Push', () => {
      expect(resolvePushStatus(context({ supported: false }))).toBe('unsupported');
      expect(resolvePushStatus(context({ supported: false, ios: true, standalone: true }))).toBe('unsupported');
    });

    it('is denied when the notifications are blocked', () => {
      expect(resolvePushStatus(context({ permission: 'denied' }))).toBe('denied');
    });

    it('is on with a subscription, off without', () => {
      expect(resolvePushStatus(context({ permission: 'granted', subscribed: true }))).toBe('on');
      expect(resolvePushStatus(context({ permission: 'granted' }))).toBe('off');
      expect(resolvePushStatus(context())).toBe('off');
    });
  });

  describe('vapidKeyToBytes', () => {
    it('decodes the base64url public key to its 65 bytes', () => {
      const bytes = vapidKeyToBytes(PUBLIC_KEY);

      expect(bytes).toHaveLength(65);
      expect(bytes[0]).toBe(0x04);
    });
  });

  describe('isSubscribedWithOtherKey', () => {
    it('is false for a subscription made with the same key', () => {
      const sub = subscription({}, vapidKeyToBytes(PUBLIC_KEY).buffer);

      expect(isSubscribedWithOtherKey(sub, PUBLIC_KEY)).toBe(false);
    });

    it('is true after a key rotation', () => {
      const other = vapidKeyToBytes(PUBLIC_KEY);
      other[10] = (other[10] ?? 0) ^ 0xff;

      expect(isSubscribedWithOtherKey(subscription({}, other.buffer), PUBLIC_KEY)).toBe(true);
    });

    it('is false when the browser does not expose the key', () => {
      expect(isSubscribedWithOtherKey(subscription({}), PUBLIC_KEY)).toBe(false);
    });
  });

  describe('toPushSubscriptionInput', () => {
    it('keeps the endpoint and both keys', () => {
      const sub = subscription({ endpoint: 'https://push.example/1', keys: { p256dh: 'p', auth: 'a' } });

      expect(toPushSubscriptionInput(sub)).toEqual({ endpoint: 'https://push.example/1', p256dh: 'p', auth: 'a' });
    });

    it('is undefined without keys', () => {
      expect(toPushSubscriptionInput(subscription({ endpoint: 'https://push.example/1' }))).toBeUndefined();
    });
  });
});
