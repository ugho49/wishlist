import type { RequestApp } from '@wishlist/api-test-utils';

import { Fixtures, useTestApp } from '@wishlist/api-test-utils';
import { uuid } from '@wishlist/common';
import { DateTime } from 'luxon';

import { AuthConfig } from '../../../auth/infrastructure/auth.config';
import { LinkSigner } from '../../../auth/infrastructure/link-signer';
import { NotificationChannel } from '../../domain/notification-channel.enum';
import { NotificationType } from '../../domain/notification-type.enum';

const GRAPHQL_PATH = '/graphql';

const ENDPOINT = 'https://fcm.googleapis.com/fcm/send/device-1';
const OTHER_ENDPOINT = 'https://web.push.apple.com/device-2';
const P256DH = 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM';
const AUTH = 'tBHItJI5svbpez7KI4CCXg';
const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const CHROME_MAC_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

describe('NotificationResolver (GraphQL)', () => {
  const { getRequest, getFixtures, expectTable, getSentPushes } = useTestApp();
  let fixtures: Fixtures;
  let request: RequestApp;
  let currentUserId: string;

  beforeEach(async () => {
    fixtures = getFixtures();
    request = await getRequest({ signedAs: 'BASE_USER' });
    currentUserId = await fixtures.getSignedUserId('BASE_USER');
  });

  const insertOtherUser = () => fixtures.insertUser({ email: 'other@test.fr', firstname: 'Other', lastname: 'User' });

  describe('Query notificationSettings', () => {
    const query = /* GraphQL */ `
      query NotificationSettings {
        notificationSettings {
          __typename
          ... on NotificationSettings {
            preferences {
              type
              channel
              canBeDisabled
            }
            pushPublicKey
            pushDevices {
              id
              service
              device {
                browser
                os
                type
                label
              }
            }
          }
        }
      }
    `;

    it('should not succeed when not authenticated', async () => {
      const res = await (await getRequest()).post(GRAPHQL_PATH).send({ query }).expect(200);

      expect(res.body.data?.notificationSettings?.__typename).not.toBe('NotificationSettings');
    });

    it('should return every notification by email and push when nothing is stored', async () => {
      const res = await request.post(GRAPHQL_PATH).send({ query }).expect(200);

      expect(res.body.data.notificationSettings).toEqual({
        __typename: 'NotificationSettings',
        preferences: [
          { type: 'ADDED_TO_EVENT', channel: 'EMAIL_AND_PUSH', canBeDisabled: false },
          { type: 'WISHLIST_REMINDER', channel: 'EMAIL_AND_PUSH', canBeDisabled: false },
          { type: 'NEW_ITEMS', channel: 'EMAIL_AND_PUSH', canBeDisabled: true },
          { type: 'ADDED_AS_CO_OWNER', channel: 'EMAIL_AND_PUSH', canBeDisabled: false },
          { type: 'SECRET_SANTA', channel: 'EMAIL_AND_PUSH', canBeDisabled: false },
          { type: 'BIRTHDAY_REMINDER', channel: 'EMAIL_AND_PUSH', canBeDisabled: true },
          { type: 'NEWS', channel: 'EMAIL_AND_PUSH', canBeDisabled: true },
        ],
        pushPublicKey: process.env.VAPID_PUBLIC_KEY,
        pushDevices: [],
      });
    });

    it('should return the stored channels and only the current user devices', async () => {
      const otherUserId = await insertOtherUser();
      await fixtures.insertNotificationPreference({
        userId: currentUserId,
        type: NotificationType.NEW_ITEMS,
        channel: NotificationChannel.NONE,
      });
      await fixtures.insertNotificationPreference({
        userId: currentUserId,
        type: NotificationType.SECRET_SANTA,
        channel: NotificationChannel.PUSH,
      });
      await fixtures.insertNotificationPreference({
        userId: otherUserId,
        type: NotificationType.ADDED_TO_EVENT,
        channel: NotificationChannel.EMAIL,
      });
      const deviceId = await fixtures.insertPushSubscription({
        userId: currentUserId,
        endpoint: ENDPOINT,
        userAgent: CHROME_MAC_UA,
      });
      await fixtures.insertPushSubscription({ userId: otherUserId, endpoint: OTHER_ENDPOINT, userAgent: IPHONE_UA });

      const res = await request.post(GRAPHQL_PATH).send({ query }).expect(200);

      const settings = res.body.data.notificationSettings;
      expect(settings.pushDevices).toEqual([
        {
          id: deviceId,
          service: 'GOOGLE',
          device: { browser: 'Chrome', os: 'macOS', type: 'DESKTOP', label: 'Apple Macintosh' },
        },
      ]);
      expect(settings.preferences).toEqual(
        expect.arrayContaining([
          { type: 'ADDED_TO_EVENT', channel: 'EMAIL_AND_PUSH', canBeDisabled: false },
          { type: 'NEW_ITEMS', channel: 'NONE', canBeDisabled: true },
          { type: 'SECRET_SANTA', channel: 'PUSH', canBeDisabled: false },
        ]),
      );
    });
  });

  describe('Mutation updateNotificationPreference', () => {
    const mutation = /* GraphQL */ `
      mutation UpdateNotificationPreference($input: UpdateNotificationPreferenceInput!) {
        updateNotificationPreference(input: $input) {
          __typename
          ... on NotificationPreference {
            type
            channel
            canBeDisabled
          }
          ... on BusinessRuleRejection {
            code
          }
        }
      }
    `;

    it('should not succeed when not authenticated', async () => {
      const res = await (await getRequest())
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { input: { type: 'NEW_ITEMS', channel: 'PUSH' } } })
        .expect(200);

      expect(res.body.data?.updateNotificationPreference?.__typename).not.toBe('NotificationPreference');
      await expectTable(Fixtures.USER_NOTIFICATION_PREFERENCE_TABLE).hasNumberOfRows(0);
    });

    it('should store the channel, then replace it', async () => {
      const first = await request
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { input: { type: 'NEW_ITEMS', channel: 'PUSH' } } })
        .expect(200);

      expect(first.body.data.updateNotificationPreference).toEqual({
        __typename: 'NotificationPreference',
        type: 'NEW_ITEMS',
        channel: 'PUSH',
        canBeDisabled: true,
      });

      await request
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { input: { type: 'NEW_ITEMS', channel: 'NONE' } } })
        .expect(200);

      await expectTable(Fixtures.USER_NOTIFICATION_PREFERENCE_TABLE)
        .hasNumberOfRows(1)
        .row(0)
        .toMatchObject({ user_id: currentUserId, type: NotificationType.NEW_ITEMS, channel: NotificationChannel.NONE });
    });

    it('should reject turning off a notification that cannot be disabled', async () => {
      const res = await request
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { input: { type: 'ADDED_TO_EVENT', channel: 'NONE' } } })
        .expect(200);

      expect(res.body.data.updateNotificationPreference).toEqual({
        __typename: 'BusinessRuleRejection',
        code: 'NOTIFICATION_CANNOT_BE_DISABLED',
      });
      await expectTable(Fixtures.USER_NOTIFICATION_PREFERENCE_TABLE).hasNumberOfRows(0);
    });
  });

  describe('Mutation turnOffNotification', () => {
    const mutation = /* GraphQL */ `
      mutation TurnOffNotification($input: TurnOffNotificationInput!) {
        turnOffNotification(input: $input) {
          __typename
        }
      }
    `;
    const signer = new LinkSigner(
      Object.assign(new AuthConfig(), { accessTokenSecret: process.env['AUTH_ACCESS_TOKEN_SECRET'] }),
    );
    const turnOff = async (input: { type: string; token: string }) => {
      const res = await (await getRequest())
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { input } })
        .expect(200);
      return res.body.data.turnOffNotification.__typename;
    };

    it('should turn the notification off without signing in, with the token of its email', async () => {
      const token = signer.sign('notification:new_items', currentUserId);

      expect(await turnOff({ type: 'NEW_ITEMS', token })).toBe('VoidOutput');

      await expectTable(Fixtures.USER_NOTIFICATION_PREFERENCE_TABLE)
        .hasNumberOfRows(1)
        .row(0)
        .toMatchObject({ user_id: currentUserId, type: NotificationType.NEW_ITEMS, channel: NotificationChannel.NONE });
    });

    it('should refuse the token of another notification', async () => {
      const token = signer.sign('notification:birthday_reminder', currentUserId);

      expect(await turnOff({ type: 'NEW_ITEMS', token })).toBe('NotFoundRejection');
      await expectTable(Fixtures.USER_NOTIFICATION_PREFERENCE_TABLE).hasNumberOfRows(0);
    });
  });

  describe('Mutation registerPushSubscription', () => {
    const mutation = /* GraphQL */ `
      mutation RegisterPushSubscription($input: RegisterPushSubscriptionInput!) {
        registerPushSubscription(input: $input) {
          __typename
          ... on PushDevice {
            id
            device {
              browser
              os
              type
              label
            }
          }
          ... on ValidationRejection {
            errors {
              field
              message
            }
          }
        }
      }
    `;

    const register = (req: RequestApp, input: Record<string, string>, userAgent = IPHONE_UA) =>
      req.post(GRAPHQL_PATH).set('User-Agent', userAgent).send({ query: mutation, variables: { input } }).expect(200);

    it('should not succeed when not authenticated', async () => {
      const res = await register(await getRequest(), { endpoint: ENDPOINT, p256dh: P256DH, auth: AUTH });

      expect(res.body.data?.registerPushSubscription?.__typename).not.toBe('PushDevice');
      await expectTable(Fixtures.PUSH_SUBSCRIPTION_TABLE).hasNumberOfRows(0);
    });

    it.each([
      { case: 'an http endpoint', input: { endpoint: 'http://push.example.com/1', p256dh: P256DH, auth: AUTH } },
      { case: 'an unknown server', input: { endpoint: 'https://push.example.com/1', p256dh: P256DH, auth: AUTH } },
      { case: 'an endpoint that is not a URL', input: { endpoint: 'not-a-url', p256dh: P256DH, auth: AUTH } },
      { case: 'a key that is not base64url', input: { endpoint: ENDPOINT, p256dh: 'abc+/def', auth: AUTH } },
      { case: 'a too long key', input: { endpoint: ENDPOINT, p256dh: P256DH, auth: 'a'.repeat(201) } },
    ])('should reject $case', async ({ input }) => {
      const res = await register(request, input);

      expect(res.body.data.registerPushSubscription.__typename).toBe('ValidationRejection');
      await expectTable(Fixtures.PUSH_SUBSCRIPTION_TABLE).hasNumberOfRows(0);
    });

    it('should subscribe the browser with the device of the request user agent', async () => {
      const res = await register(request, { endpoint: ENDPOINT, p256dh: P256DH, auth: AUTH });

      const device = res.body.data.registerPushSubscription;
      expect(device).toEqual({
        __typename: 'PushDevice',
        id: expect.any(String),
        device: { browser: 'Mobile Safari', os: 'iOS', type: 'MOBILE', label: 'Apple iPhone' },
      });
      await expectTable(Fixtures.PUSH_SUBSCRIPTION_TABLE).hasNumberOfRows(1).row(0).toMatchObject({
        id: device.id,
        user_id: currentUserId,
        endpoint: ENDPOINT,
        user_agent: IPHONE_UA,
        browser: 'Mobile Safari',
        os: 'iOS',
        device_type: 'mobile',
        vendor: 'Apple',
        model: 'iPhone',
        label: 'Apple iPhone',
      });
    });

    it('should renew the keys of a browser subscribed again, without a second row', async () => {
      const first = await register(request, { endpoint: ENDPOINT, p256dh: 'old-key', auth: 'old-auth' });

      const second = await register(request, { endpoint: ENDPOINT, p256dh: P256DH, auth: AUTH });

      expect(second.body.data.registerPushSubscription.id).toBe(first.body.data.registerPushSubscription.id);
      await expectTable(Fixtures.PUSH_SUBSCRIPTION_TABLE)
        .hasNumberOfRows(1)
        .row(0)
        .toMatchObject({ user_id: currentUserId, endpoint: ENDPOINT, p256dh: P256DH, auth: AUTH });
    });

    it('should move the browser to the account that signs in on it', async () => {
      const otherUserId = await insertOtherUser();
      await fixtures.insertPushSubscription({ userId: otherUserId, endpoint: ENDPOINT });

      await register(request, { endpoint: ENDPOINT, p256dh: P256DH, auth: AUTH });

      await expectTable(Fixtures.PUSH_SUBSCRIPTION_TABLE)
        .hasNumberOfRows(1)
        .row(0)
        .toMatchObject({ user_id: currentUserId, endpoint: ENDPOINT });
    });
  });

  describe('Mutation syncPushSubscription', () => {
    const mutation = /* GraphQL */ `
      mutation SyncPushSubscription($input: SyncPushSubscriptionInput!) {
        syncPushSubscription(input: $input) {
          __typename
          ... on PushDevice {
            id
            device {
              browser
              label
            }
            updatedAt
          }
        }
      }
    `;

    const sync = (req: RequestApp, input: Record<string, string>) =>
      req
        .post(GRAPHQL_PATH)
        .set('User-Agent', CHROME_MAC_UA)
        .send({ query: mutation, variables: { input } })
        .expect(200);

    it('should not succeed when not authenticated', async () => {
      await fixtures.insertPushSubscription({ userId: currentUserId, endpoint: ENDPOINT, p256dh: 'old-key' });

      const res = await sync(await getRequest(), { endpoint: ENDPOINT, p256dh: P256DH, auth: AUTH });

      expect(res.body.data?.syncPushSubscription?.__typename).not.toBe('PushDevice');
      await expectTable(Fixtures.PUSH_SUBSCRIPTION_TABLE)
        .hasNumberOfRows(1)
        .row(0)
        .toMatchObject({ p256dh: 'old-key' });
    });

    it.each([
      { case: 'an http endpoint', input: { endpoint: 'http://push.example.com/1', p256dh: P256DH, auth: AUTH } },
      { case: 'an unknown server', input: { endpoint: 'https://push.example.com/1', p256dh: P256DH, auth: AUTH } },
      { case: 'a key that is not base64url', input: { endpoint: ENDPOINT, p256dh: 'abc+/def', auth: AUTH } },
    ])('should reject $case', async ({ input }) => {
      const res = await sync(request, input);

      expect(res.body.data.syncPushSubscription.__typename).toBe('ValidationRejection');
    });

    it('should not subscribe an unknown browser', async () => {
      const res = await sync(request, { endpoint: ENDPOINT, p256dh: P256DH, auth: AUTH });

      expect(res.body.data.syncPushSubscription.__typename).toBe('NotFoundRejection');
      await expectTable(Fixtures.PUSH_SUBSCRIPTION_TABLE).hasNumberOfRows(0);
    });

    it('should leave a browser subscribed by another account to that account', async () => {
      const otherUserId = await insertOtherUser();
      await fixtures.insertPushSubscription({ userId: otherUserId, endpoint: ENDPOINT, p256dh: 'old-key' });

      const res = await sync(request, { endpoint: ENDPOINT, p256dh: P256DH, auth: AUTH });

      expect(res.body.data.syncPushSubscription.__typename).toBe('NotFoundRejection');
      await expectTable(Fixtures.PUSH_SUBSCRIPTION_TABLE)
        .hasNumberOfRows(1)
        .row(0)
        .toMatchObject({ user_id: otherUserId, p256dh: 'old-key' });
    });

    it('should refresh the keys, the device and the last visit of the user browser', async () => {
      const lastVisit = DateTime.now().minus({ days: 3 }).toJSDate();
      const deviceId = await fixtures.insertPushSubscription({
        userId: currentUserId,
        endpoint: ENDPOINT,
        p256dh: 'old-key',
        userAgent: IPHONE_UA,
        updatedAt: lastVisit,
      });

      const res = await sync(request, { endpoint: ENDPOINT, p256dh: P256DH, auth: AUTH });

      const device = res.body.data.syncPushSubscription;
      expect(device).toMatchObject({
        __typename: 'PushDevice',
        id: deviceId,
        device: { browser: 'Chrome', label: 'Apple Macintosh' },
      });
      expect(new Date(device.updatedAt).getTime()).toBeGreaterThan(lastVisit.getTime());
      await expectTable(Fixtures.PUSH_SUBSCRIPTION_TABLE).hasNumberOfRows(1).row(0).toMatchObject({
        id: deviceId,
        user_id: currentUserId,
        p256dh: P256DH,
        auth: AUTH,
        user_agent: CHROME_MAC_UA,
        browser: 'Chrome',
        device_type: 'desktop',
      });
    });
  });

  describe('Mutation unregisterPushSubscription', () => {
    const mutation = /* GraphQL */ `
      mutation UnregisterPushSubscription($input: UnregisterPushSubscriptionInput!) {
        unregisterPushSubscription(input: $input) {
          __typename
        }
      }
    `;

    it('should not succeed when not authenticated', async () => {
      await fixtures.insertPushSubscription({ userId: currentUserId, endpoint: ENDPOINT });

      const res = await (await getRequest())
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { input: { endpoint: ENDPOINT } } })
        .expect(200);

      expect(res.body.data?.unregisterPushSubscription?.__typename).not.toBe('VoidOutput');
      await expectTable(Fixtures.PUSH_SUBSCRIPTION_TABLE).hasNumberOfRows(1);
    });

    it('should delete the current user subscription only', async () => {
      const otherUserId = await insertOtherUser();
      await fixtures.insertPushSubscription({ userId: currentUserId, endpoint: ENDPOINT });
      await fixtures.insertPushSubscription({ userId: otherUserId, endpoint: OTHER_ENDPOINT });

      for (const endpoint of [ENDPOINT, OTHER_ENDPOINT]) {
        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: mutation, variables: { input: { endpoint } } })
          .expect(200);
        expect(res.body.data.unregisterPushSubscription.__typename).toBe('VoidOutput');
      }

      await expectTable(Fixtures.PUSH_SUBSCRIPTION_TABLE)
        .hasNumberOfRows(1)
        .row(0)
        .toMatchObject({ user_id: otherUserId, endpoint: OTHER_ENDPOINT });
    });
  });

  describe('Mutation removePushDevice', () => {
    const mutation = /* GraphQL */ `
      mutation RemovePushDevice($input: RemovePushDeviceInput!) {
        removePushDevice(input: $input) {
          __typename
        }
      }
    `;

    const remove = (req: RequestApp, id: string) =>
      req
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { input: { id } } })
        .expect(200);

    it('should not succeed when not authenticated', async () => {
      const deviceId = await fixtures.insertPushSubscription({ userId: currentUserId, endpoint: ENDPOINT });

      const res = await remove(await getRequest(), deviceId);

      expect(res.body.data?.removePushDevice?.__typename).not.toBe('VoidOutput');
      await expectTable(Fixtures.PUSH_SUBSCRIPTION_TABLE).hasNumberOfRows(1);
    });

    it('should reject an id that is not a UUID', async () => {
      const res = await remove(request, 'not-a-uuid');

      expect(res.body.data.removePushDevice.__typename).toBe('ValidationRejection');
    });

    it.each([
      { case: 'an unknown device', owner: 'nobody' },
      { case: 'the device of another user', owner: 'other' },
    ])('should answer not found for $case', async ({ owner }) => {
      const otherUserId = await insertOtherUser();
      const otherDeviceId = await fixtures.insertPushSubscription({ userId: otherUserId, endpoint: OTHER_ENDPOINT });

      const res = await remove(request, owner === 'other' ? otherDeviceId : uuid());

      expect(res.body.data.removePushDevice.__typename).toBe('NotFoundRejection');
      await expectTable(Fixtures.PUSH_SUBSCRIPTION_TABLE)
        .hasNumberOfRows(1)
        .row(0)
        .toMatchObject({ id: otherDeviceId });
    });

    it('should remove one device of the user and keep the others', async () => {
      const phoneId = await fixtures.insertPushSubscription({ userId: currentUserId, endpoint: ENDPOINT });
      const laptopId = await fixtures.insertPushSubscription({ userId: currentUserId, endpoint: OTHER_ENDPOINT });

      const res = await remove(request, phoneId);

      expect(res.body.data.removePushDevice.__typename).toBe('VoidOutput');
      await expectTable(Fixtures.PUSH_SUBSCRIPTION_TABLE).hasNumberOfRows(1).row(0).toMatchObject({ id: laptopId });
    });
  });

  describe('Mutation sendTestPushNotification', () => {
    const mutation = /* GraphQL */ `
      mutation SendTestPushNotification($input: SendTestPushNotificationInput!) {
        sendTestPushNotification(input: $input) {
          __typename
        }
      }
    `;

    it('should not succeed when not authenticated', async () => {
      await fixtures.insertPushSubscription({ userId: currentUserId, endpoint: ENDPOINT });

      const res = await (await getRequest())
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { input: { endpoint: ENDPOINT } } })
        .expect(200);

      expect(res.body.data?.sendTestPushNotification?.__typename).not.toBe('VoidOutput');
    });

    it('should not send to the browser of another user', async () => {
      const otherUserId = await insertOtherUser();
      await fixtures.insertPushSubscription({ userId: otherUserId, endpoint: OTHER_ENDPOINT });

      const res = await request
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { input: { endpoint: OTHER_ENDPOINT } } })
        .expect(200);

      expect(res.body.data.sendTestPushNotification.__typename).toBe('NotFoundRejection');
      expect(await getSentPushes()).toHaveLength(0);
    });

    it('should deliver a test message to the browser through the push queue', async () => {
      await fixtures.insertPushSubscription({ userId: currentUserId, endpoint: ENDPOINT });

      const res = await request
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { input: { endpoint: ENDPOINT } } })
        .expect(200);

      expect(res.body.data.sendTestPushNotification.__typename).toBe('VoidOutput');
      expect(await getSentPushes()).toEqual([
        {
          endpoint: ENDPOINT,
          message: expect.objectContaining({ title: 'Notifications activées 🎉', tag: 'test' }),
        },
      ]);
    });
  });
});
