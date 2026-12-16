import type { RequestApp } from '@wishlist/api-test-utils';

import { Fixtures, useTestApp } from '@wishlist/api-test-utils';

import { NotificationChannel } from '../../domain/notification-channel.enum';
import { NotificationType } from '../../domain/notification-type.enum';

const GRAPHQL_PATH = '/graphql';

const ENDPOINT = 'https://fcm.googleapis.com/fcm/send/device-1';
const OTHER_ENDPOINT = 'https://web.push.apple.com/device-2';
const P256DH = 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM';
const AUTH = 'tBHItJI5svbpez7KI4CCXg';

describe('NotificationResolver (GraphQL)', () => {
  const { getRequest, getFixtures, expectTable, waitForPushes } = useTestApp();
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
            pushDeviceCount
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
        ],
        pushPublicKey: process.env.VAPID_PUBLIC_KEY,
        pushDeviceCount: 0,
      });
    });

    it('should return the stored channels and count only the current user devices', async () => {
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
      await fixtures.insertPushSubscription({ userId: currentUserId, endpoint: ENDPOINT });
      await fixtures.insertPushSubscription({ userId: otherUserId, endpoint: OTHER_ENDPOINT });

      const res = await request.post(GRAPHQL_PATH).send({ query }).expect(200);

      const settings = res.body.data.notificationSettings;
      expect(settings.pushDeviceCount).toBe(1);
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

  describe('Mutation registerPushSubscription', () => {
    const mutation = /* GraphQL */ `
      mutation RegisterPushSubscription($input: RegisterPushSubscriptionInput!) {
        registerPushSubscription(input: $input) {
          __typename
          ... on ValidationRejection {
            errors {
              field
              message
            }
          }
        }
      }
    `;

    const register = (req: RequestApp, input: Record<string, string>) =>
      req.post(GRAPHQL_PATH).send({ query: mutation, variables: { input } }).expect(200);

    it('should not succeed when not authenticated', async () => {
      const res = await register(await getRequest(), { endpoint: ENDPOINT, p256dh: P256DH, auth: AUTH });

      expect(res.body.data?.registerPushSubscription?.__typename).not.toBe('VoidOutput');
      await expectTable(Fixtures.PUSH_SUBSCRIPTION_TABLE).hasNumberOfRows(0);
    });

    it.each([
      { case: 'an http endpoint', input: { endpoint: 'http://push.example.com/1', p256dh: P256DH, auth: AUTH } },
      { case: 'an endpoint that is not a URL', input: { endpoint: 'not-a-url', p256dh: P256DH, auth: AUTH } },
      { case: 'a key that is not base64url', input: { endpoint: ENDPOINT, p256dh: 'abc+/def', auth: AUTH } },
      { case: 'a too long key', input: { endpoint: ENDPOINT, p256dh: P256DH, auth: 'a'.repeat(201) } },
    ])('should reject $case', async ({ input }) => {
      const res = await register(request, input);

      expect(res.body.data.registerPushSubscription.__typename).toBe('ValidationRejection');
      await expectTable(Fixtures.PUSH_SUBSCRIPTION_TABLE).hasNumberOfRows(0);
    });

    it('should subscribe the browser, then renew its keys without a second row', async () => {
      const res = await register(request, { endpoint: ENDPOINT, p256dh: 'old-key', auth: 'old-auth' });
      expect(res.body.data.registerPushSubscription.__typename).toBe('VoidOutput');

      await register(request, { endpoint: ENDPOINT, p256dh: P256DH, auth: AUTH });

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
      expect(await waitForPushes(1, 500)).toHaveLength(0);
    });

    it('should deliver a test message to the browser through the push queue', async () => {
      await fixtures.insertPushSubscription({ userId: currentUserId, endpoint: ENDPOINT });

      const res = await request
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { input: { endpoint: ENDPOINT } } })
        .expect(200);

      expect(res.body.data.sendTestPushNotification.__typename).toBe('VoidOutput');
      expect(await waitForPushes(1)).toEqual([
        {
          endpoint: ENDPOINT,
          message: expect.objectContaining({ title: 'Notifications activées 🎉', tag: 'test' }),
        },
      ]);
    });
  });
});
