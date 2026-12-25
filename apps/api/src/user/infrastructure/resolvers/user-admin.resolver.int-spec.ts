import type { RequestApp } from '@wishlist/api-test-utils';

import { Fixtures, useTestApp } from '@wishlist/api-test-utils';
import { uuid } from '@wishlist/common';
import { DateTime } from 'luxon';

import { NotificationChannel } from '../../../notification/domain/notification-channel.enum';
import { NotificationType } from '../../../notification/domain/notification-type.enum';
import { SecretSantaStatus } from '../../../secret-santa/domain/secret-santa-status.enum';
import { Authorities } from '../../domain/authorities.enum';

const GRAPHQL_PATH = '/graphql';

describe('UserAdminResolver (GraphQL)', () => {
  const { getRequest, getFixtures, expectTable } = useTestApp();
  let fixtures: Fixtures;
  let request: RequestApp;
  let adminUserId: string;

  beforeEach(() => {
    fixtures = getFixtures();
  });

  // ---------------------------------------------------------------------------
  // user
  // ---------------------------------------------------------------------------
  describe('Query adminUser', () => {
    const query = /* GraphQL */ `
      query AdminGetUserById($userId: UserId!) {
        adminUser(userId: $userId) {
          __typename
          ... on UserFull {
            id
            firstName
            lastName
            email
            emailVerifiedAt
            birthday
            isEnabled
            pictureUrl
            authorities
          }
          ... on ForbiddenRejection {
            message
          }
          ... on UnauthorizedRejection {
            message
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

    it('should not succeed when unauthenticated', async () => {
      const unauthenticatedRequest = await getRequest();
      const targetUserId = await fixtures.insertUser({
        email: 'target@test.fr',
        firstname: 'Target',
        lastname: 'User',
      });

      const res = await unauthenticatedRequest
        .post(GRAPHQL_PATH)
        .send({ query, variables: { userId: targetUserId } })
        .expect(200);

      // Unauthenticated requests must NOT resolve to a UserFull payload
      expect(res.body.data?.adminUser?.__typename).not.toBe('UserFull');
    });

    describe('when user is authenticated as BASE_USER (non-admin)', () => {
      let baseRequest: RequestApp;

      beforeEach(async () => {
        baseRequest = await getRequest({ signedAs: 'BASE_USER' });
      });

      it('should reject with ForbiddenRejection', async () => {
        const targetUserId = await fixtures.insertUser({
          email: 'target@test.fr',
          firstname: 'Target',
          lastname: 'User',
        });

        const res = await baseRequest
          .post(GRAPHQL_PATH)
          .send({ query, variables: { userId: targetUserId } })
          .expect(200);

        expect(res.body.data.adminUser).toMatchObject({ __typename: 'ForbiddenRejection' });
      });
    });

    describe('when user is authenticated as ADMIN_USER', () => {
      beforeEach(async () => {
        request = await getRequest({ signedAs: 'ADMIN_USER' });
        adminUserId = await fixtures.getSignedUserId('ADMIN_USER');
      });

      it('should return the user', async () => {
        const targetUserId = await fixtures.insertUser({
          email: 'target@test.fr',
          firstname: 'Target',
          lastname: 'User',
        });

        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query, variables: { userId: targetUserId } })
          .expect(200);

        // insertUser never persists a birthday, so it is always null here.
        expect(res.body.data.adminUser).toMatchObject({
          __typename: 'UserFull',
          id: targetUserId,
          firstName: 'Target',
          lastName: 'User',
          email: 'target@test.fr',
          emailVerifiedAt: expect.toBeDateString(),
          birthday: null,
          isEnabled: true,
          pictureUrl: null,
          authorities: [Authorities.ROLE_USER],
        });
      });

      it('should return no verification date while the email is not verified', async () => {
        const targetUserId = await fixtures.insertUser({
          email: 'unverified@test.fr',
          firstname: 'Unverified',
          lastname: 'User',
          isEmailVerified: false,
        });

        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query, variables: { userId: targetUserId } })
          .expect(200);

        expect(res.body.data.adminUser).toMatchObject({
          __typename: 'UserFull',
          email: 'unverified@test.fr',
          emailVerifiedAt: null,
        });
      });

      it('should return the user accounts including the password account', async () => {
        const targetUserId = await fixtures.insertUser({
          email: 'target-accounts@test.fr',
          firstname: 'Target',
          lastname: 'Accounts',
        });

        const queryWithAccounts = /* GraphQL */ `
          query AdminGetUserAccounts($userId: UserId!) {
            adminUser(userId: $userId) {
              __typename
              ... on UserFull {
                id
                accounts {
                  email
                  provider
                  pictureUrl
                  createdAt
                }
              }
            }
          }
        `;

        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: queryWithAccounts, variables: { userId: targetUserId } })
          .expect(200);

        expect(res.body.data.adminUser).toMatchObject({
          __typename: 'UserFull',
          id: targetUserId,
          accounts: [
            {
              email: 'target-accounts@test.fr',
              provider: 'PASSWORD',
              pictureUrl: null,
              createdAt: expect.toBeString(),
            },
          ],
        });
      });

      it('should return NotFoundRejection when user does not exist', async () => {
        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query, variables: { userId: uuid() } })
          .expect(200);

        // NotFoundRejection is not a member of the field's result union: the fallback is NotFoundRejection
        expect(res.body.data.adminUser).toMatchObject({ __typename: 'NotFoundRejection' });
      });

      it('should not return a user when userId is malformed', async () => {
        // UserIdSchema is a plain string transform (no uuid validation), so a malformed id passes
        // validation and reaches the DB layer; it never resolves to a UserFull payload.
        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query, variables: { userId: 'not-a-uuid' } })
          .expect(200);

        expect(res.body.data.adminUser.__typename).not.toBe('UserFull');
      });

      it('should return the user sessions for a user who has logged in', async () => {
        const queryWithSessions = /* GraphQL */ `
          query AdminGetUserSessions($userId: UserId!) {
            adminUser(userId: $userId) {
              __typename
              ... on UserFull {
                id
                sessions {
                  id
                  ip
                  current
                  createdAt
                  lastUsedAt
                  expiresAt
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

        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: queryWithSessions, variables: { userId: adminUserId } })
          .expect(200);

        expect(res.body.data.adminUser).toMatchObject({
          __typename: 'UserFull',
          id: adminUserId,
        });
        expect(res.body.data.adminUser.sessions).toHaveLength(1);
        expect(res.body.data.adminUser.sessions[0]).toMatchObject({
          id: expect.toBeString(),
          current: true,
          createdAt: expect.toBeString(),
          lastUsedAt: expect.toBeString(),
          expiresAt: expect.toBeString(),
          device: {
            browser: expect.toBeString(),
            os: expect.toBeString(),
            type: expect.toBeString(),
            label: expect.toBeString(),
          },
        });
      });

      it('should return the parsed device instead of the raw user agent', async () => {
        const targetUserId = await fixtures.insertUser({
          email: 'session-device@test.fr',
          firstname: 'Session',
          lastname: 'Device',
        });

        await fixtures.insertUserSession({
          userId: targetUserId,
          tokenHash: 'a'.repeat(64),
          expiresAt: DateTime.now().plus({ days: 7 }).toJSDate(),
          userAgent:
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        });

        const queryWithSessions = /* GraphQL */ `
          query AdminGetUserSessions($userId: UserId!) {
            adminUser(userId: $userId) {
              __typename
              ... on UserFull {
                id
                sessions {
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

        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: queryWithSessions, variables: { userId: targetUserId } })
          .expect(200);

        expect(res.body.data.adminUser).toMatchObject({
          __typename: 'UserFull',
          id: targetUserId,
          sessions: [
            {
              device: {
                browser: 'Chrome',
                os: 'macOS',
                type: 'DESKTOP',
                label: 'Apple Macintosh',
              },
            },
          ],
        });
      });

      it('should return an empty sessions list when the user has never logged in', async () => {
        const targetUserId = await fixtures.insertUser({
          email: 'no-session@test.fr',
          firstname: 'No',
          lastname: 'Session',
        });

        const queryWithSessions = /* GraphQL */ `
          query AdminGetUserSessions($userId: UserId!) {
            adminUser(userId: $userId) {
              __typename
              ... on UserFull {
                id
                sessions {
                  id
                }
              }
            }
          }
        `;

        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: queryWithSessions, variables: { userId: targetUserId } })
          .expect(200);

        expect(res.body.data.adminUser).toMatchObject({
          __typename: 'UserFull',
          id: targetUserId,
          sessions: [],
        });
      });

      describe('notifications', () => {
        const queryWithNotifications = /* GraphQL */ `
          query AdminGetUserNotifications($userId: UserId!) {
            adminUser(userId: $userId) {
              __typename
              ... on UserFull {
                id
                pushDevices {
                  id
                  service
                  device {
                    browser
                    os
                    type
                    label
                  }
                  createdAt
                  updatedAt
                }
                notificationPreferences {
                  type
                  channel
                  canBeDisabled
                }
              }
            }
          }
        `;

        it('should return the browsers subscribed to push with their device, without their endpoint', async () => {
          const targetUserId = await fixtures.insertUser({
            email: 'push@test.fr',
            firstname: 'Push',
            lastname: 'User',
          });
          const otherUserId = await fixtures.insertUser({
            email: 'other-push@test.fr',
            firstname: 'Other',
            lastname: 'User',
          });
          const iphoneEndpoint = `https://web.push.apple.com/${uuid()}`;
          const iphoneId = await fixtures.insertPushSubscription({
            userId: targetUserId,
            endpoint: iphoneEndpoint,
            userAgent:
              'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
          });
          const chromeId = await fixtures.insertPushSubscription({
            userId: targetUserId,
            endpoint: `https://fcm.googleapis.com/fcm/send/${uuid()}`,
          });
          await fixtures.insertPushSubscription({
            userId: otherUserId,
            endpoint: `https://updates.push.services.mozilla.com/wpush/v2/${uuid()}`,
          });

          const res = await request
            .post(GRAPHQL_PATH)
            .send({ query: queryWithNotifications, variables: { userId: targetUserId } })
            .expect(200);

          expect(res.body.data.adminUser.__typename).toBe('UserFull');
          expect(res.body.data.adminUser.pushDevices).toHaveLength(2);
          expect(res.body.data.adminUser.pushDevices).toEqual(
            expect.arrayContaining([
              {
                id: iphoneId,
                service: 'APPLE',
                device: { browser: 'Mobile Safari', os: 'iOS', type: 'MOBILE', label: 'Apple iPhone' },
                createdAt: expect.any(String),
                updatedAt: expect.any(String),
              },
              {
                id: chromeId,
                service: 'GOOGLE',
                device: {
                  browser: 'Navigateur inconnu',
                  os: 'Système inconnu',
                  type: 'UNKNOWN',
                  label: 'Appareil inconnu',
                },
                createdAt: expect.any(String),
                updatedAt: expect.any(String),
              },
            ]),
          );
          expect(JSON.stringify(res.body)).not.toContain(iphoneEndpoint);
        });

        it('should return every notification with the channel the user chose, the default for the others', async () => {
          const targetUserId = await fixtures.insertUser({
            email: 'channels@test.fr',
            firstname: 'Channels',
            lastname: 'User',
          });
          await fixtures.insertNotificationPreference({
            userId: targetUserId,
            type: NotificationType.NEW_ITEMS,
            channel: NotificationChannel.NONE,
          });
          await fixtures.insertNotificationPreference({
            userId: targetUserId,
            type: NotificationType.SECRET_SANTA,
            channel: NotificationChannel.PUSH,
          });

          const res = await request
            .post(GRAPHQL_PATH)
            .send({ query: queryWithNotifications, variables: { userId: targetUserId } })
            .expect(200);

          expect(res.body.data.adminUser.notificationPreferences).toEqual([
            { type: 'ADDED_TO_EVENT', channel: 'EMAIL_AND_PUSH', canBeDisabled: false },
            { type: 'WISHLIST_REMINDER', channel: 'EMAIL_AND_PUSH', canBeDisabled: false },
            { type: 'NEW_ITEMS', channel: 'NONE', canBeDisabled: true },
            { type: 'ADDED_AS_CO_OWNER', channel: 'EMAIL_AND_PUSH', canBeDisabled: false },
            { type: 'SECRET_SANTA', channel: 'PUSH', canBeDisabled: false },
            { type: 'BIRTHDAY_REMINDER', channel: 'EMAIL_AND_PUSH', canBeDisabled: true },
            { type: 'NEWS', channel: 'EMAIL_AND_PUSH', canBeDisabled: true },
          ]);
        });

        it('should return no device and the default channels for a user who never set up notifications', async () => {
          const targetUserId = await fixtures.insertUser({
            email: 'no-notifications@test.fr',
            firstname: 'No',
            lastname: 'Notifications',
          });

          const res = await request
            .post(GRAPHQL_PATH)
            .send({ query: queryWithNotifications, variables: { userId: targetUserId } })
            .expect(200);

          expect(res.body.data.adminUser.pushDevices).toEqual([]);
          expect(res.body.data.adminUser.notificationPreferences).toHaveLength(7);
          expect(
            res.body.data.adminUser.notificationPreferences.every(
              (preference: { channel: string }) => preference.channel === 'EMAIL_AND_PUSH',
            ),
          ).toBe(true);
        });
      });
    });
  });

  // ---------------------------------------------------------------------------
  // users (pagination)
  // ---------------------------------------------------------------------------
  describe('Query adminUsers', () => {
    const query = /* GraphQL */ `
      query AdminGetAllUsers($input: AdminGetAllUsersPaginationFilters) {
        adminUsers(input: $input) {
          __typename
          ... on AdminGetAllUsers {
            data {
              id
              email
              firstName
              lastName
            }
            pagination {
              totalPages
              totalElements
              pageNumber
              pageSize
            }
          }
          ... on ForbiddenRejection {
            message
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

    it('should not succeed when unauthenticated', async () => {
      const unauthenticatedRequest = await getRequest();

      const res = await unauthenticatedRequest
        .post(GRAPHQL_PATH)
        .send({ query, variables: { input: {} } })
        .expect(200);

      expect(res.body.data?.adminUsers?.__typename).not.toBe('AdminGetAllUsers');
    });

    it('should reject a BASE_USER with ForbiddenRejection', async () => {
      const baseRequest = await getRequest({ signedAs: 'BASE_USER' });

      const res = await baseRequest
        .post(GRAPHQL_PATH)
        .send({ query, variables: { input: {} } })
        .expect(200);

      expect(res.body.data.adminUsers).toMatchObject({ __typename: 'ForbiddenRejection' });
    });

    describe('when user is authenticated as ADMIN_USER', () => {
      beforeEach(async () => {
        request = await getRequest({ signedAs: 'ADMIN_USER' });
      });

      it('should return a paginated list of users', async () => {
        // The signed-in ADMIN_USER already counts as one user.
        await fixtures.insertUser({ email: 'a@test.fr', firstname: 'Alice', lastname: 'A' });
        await fixtures.insertUser({ email: 'b@test.fr', firstname: 'Bob', lastname: 'B' });

        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query, variables: { input: { page: 1, limit: 50 } } })
          .expect(200);

        expect(res.body.data.adminUsers.__typename).toBe('AdminGetAllUsers');
        expect(res.body.data.adminUsers.pagination).toMatchObject({
          totalElements: 3,
          pageNumber: 1,
          pageSize: 50,
        });
        expect(res.body.data.adminUsers.data).toHaveLength(3);
      });

      it('should respect pagination (limit / page)', async () => {
        await fixtures.insertUser({ email: 'a@test.fr', firstname: 'Alice', lastname: 'A' });
        await fixtures.insertUser({ email: 'b@test.fr', firstname: 'Bob', lastname: 'B' });

        const firstPage = await request
          .post(GRAPHQL_PATH)
          .send({ query, variables: { input: { page: 1, limit: 2 } } })
          .expect(200);

        expect(firstPage.body.data.adminUsers.data).toHaveLength(2);
        expect(firstPage.body.data.adminUsers.pagination).toMatchObject({
          totalElements: 3,
          totalPages: 2,
          pageNumber: 1,
          pageSize: 2,
        });

        const secondPage = await request
          .post(GRAPHQL_PATH)
          .send({ query, variables: { input: { page: 2, limit: 2 } } })
          .expect(200);

        expect(secondPage.body.data.adminUsers.data).toHaveLength(1);
        expect(secondPage.body.data.adminUsers.pagination).toMatchObject({
          totalElements: 3,
          pageNumber: 2,
          pageSize: 2,
        });
      });

      it('should filter by criteria', async () => {
        await fixtures.insertUser({ email: 'alice@test.fr', firstname: 'Alice', lastname: 'Wonder' });
        await fixtures.insertUser({ email: 'bob@test.fr', firstname: 'Bob', lastname: 'Builder' });

        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query, variables: { input: { criteria: 'alice' } } })
          .expect(200);

        expect(res.body.data.adminUsers.__typename).toBe('AdminGetAllUsers');
        expect(res.body.data.adminUsers.data).toHaveLength(1);
        expect(res.body.data.adminUsers.data[0]).toMatchObject({ email: 'alice@test.fr' });
      });

      it('should return the push devices of every user of the page', async () => {
        const aliceId = await fixtures.insertUser({ email: 'alice@test.fr', firstname: 'Alice', lastname: 'A' });
        const bobId = await fixtures.insertUser({ email: 'bob@test.fr', firstname: 'Bob', lastname: 'B' });
        await fixtures.insertPushSubscription({ userId: aliceId, endpoint: `https://web.push.apple.com/${uuid()}` });
        await fixtures.insertPushSubscription({
          userId: aliceId,
          endpoint: `https://fcm.googleapis.com/fcm/send/${uuid()}`,
        });

        const queryWithPushDevices = /* GraphQL */ `
          query AdminGetAllUsersWithPushDevices($input: AdminGetAllUsersPaginationFilters) {
            adminUsers(input: $input) {
              __typename
              ... on AdminGetAllUsers {
                data {
                  id
                  pushDevices {
                    service
                  }
                }
              }
            }
          }
        `;

        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: queryWithPushDevices, variables: { input: { page: 1, limit: 50 } } })
          .expect(200);

        const users: Array<{ id: string; pushDevices: Array<{ service: string }> }> = res.body.data.adminUsers.data;
        expect(users.find(user => user.id === aliceId)?.pushDevices).toHaveLength(2);
        expect(users.find(user => user.id === bobId)?.pushDevices).toEqual([]);
      });

      it.each([
        { input: { page: 0 }, case: 'page below minimum' },
        { input: { limit: 0 }, case: 'limit below minimum' },
      ])('should return ValidationRejection when $case', async ({ input }) => {
        const res = await request.post(GRAPHQL_PATH).send({ query, variables: { input } }).expect(200);

        expect(res.body.data.adminUsers).toMatchObject({ __typename: 'ValidationRejection' });
      });
    });
  });

  // ---------------------------------------------------------------------------
  // adminUsersStats
  // ---------------------------------------------------------------------------
  describe('Query adminUsersStats', () => {
    const query = /* GraphQL */ `
      query AdminUsersStats {
        adminUsersStats {
          __typename
          ... on AdminUsersStats {
            totalCount
            enabledCount
            adminCount
            createdByMonth {
              month
              count
            }
          }
          ... on ForbiddenRejection {
            message
          }
        }
      }
    `;

    it('should reject a BASE_USER with ForbiddenRejection', async () => {
      const baseRequest = await getRequest({ signedAs: 'BASE_USER' });
      const res = await baseRequest.post(GRAPHQL_PATH).send({ query }).expect(200);
      expect(res.body.data.adminUsersStats).toMatchObject({ __typename: 'ForbiddenRejection' });
    });

    describe('when user is authenticated as ADMIN_USER', () => {
      beforeEach(async () => {
        request = await getRequest({ signedAs: 'ADMIN_USER' });
      });

      it('should return user counts', async () => {
        await fixtures.insertUser({ email: 'stats-user@test.fr', firstname: 'Stats', lastname: 'User' });
        await fixtures.insertUser({
          email: 'stats-admin@test.fr',
          firstname: 'Stats',
          lastname: 'Admin',
          authorities: [Authorities.ROLE_ADMIN],
        });

        const res = await request.post(GRAPHQL_PATH).send({ query }).expect(200);

        expect(res.body.data.adminUsersStats.__typename).toBe('AdminUsersStats');
        expect(res.body.data.adminUsersStats.totalCount).toBeGreaterThanOrEqual(3);
        expect(res.body.data.adminUsersStats.adminCount).toBeGreaterThanOrEqual(2);
        expect(res.body.data.adminUsersStats.enabledCount).toBeLessThanOrEqual(
          res.body.data.adminUsersStats.totalCount,
        );
        expect(res.body.data.adminUsersStats.createdByMonth).toHaveLength(12);
        expect(res.body.data.adminUsersStats.createdByMonth.at(-1).count).toBeGreaterThanOrEqual(1);
      });
    });
  });

  // ---------------------------------------------------------------------------
  // adminUpdateUserProfile
  // ---------------------------------------------------------------------------
  describe('Mutation adminUpdateUserProfile', () => {
    const mutation = /* GraphQL */ `
      mutation AdminUpdateUserProfile($userId: UserId!, $input: AdminUpdateUserProfileInput!) {
        adminUpdateUserProfile(userId: $userId, input: $input) {
          __typename
          ... on VoidOutput {
            success
          }
          ... on ForbiddenRejection {
            message
          }
          ... on UnauthorizedRejection {
            message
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

    it('should not succeed when unauthenticated', async () => {
      const unauthenticatedRequest = await getRequest();
      const targetUserId = await fixtures.insertUser({
        email: 'target@test.fr',
        firstname: 'Target',
        lastname: 'User',
      });

      const res = await unauthenticatedRequest
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { userId: targetUserId, input: { firstname: 'Hacked' } } })
        .expect(200);

      expect(res.body.data?.adminUpdateUserProfile?.__typename).not.toBe('VoidOutput');

      // No DB change: only the target user exists, unchanged.
      await expectTable(Fixtures.USER_TABLE)
        .hasNumberOfRows(1)
        .row(0)
        .toMatchObject({ id: targetUserId, first_name: 'Target' });
    });

    it('should reject a BASE_USER with ForbiddenRejection and not modify the user', async () => {
      const baseRequest = await getRequest({ signedAs: 'BASE_USER' });
      const targetUserId = await fixtures.insertUser({
        email: 'target@test.fr',
        firstname: 'Target',
        lastname: 'User',
      });

      const res = await baseRequest
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { userId: targetUserId, input: { firstname: 'Hacked' } } })
        .expect(200);

      expect(res.body.data.adminUpdateUserProfile).toMatchObject({ __typename: 'ForbiddenRejection' });

      // BASE_USER (test@test.fr) + target (target@test.fr) = 2 rows, sorted email ASC ->
      // 'target@test.fr' < 'test@test.fr', so the target is at index 0 and must be unchanged.
      await expectTable(Fixtures.USER_TABLE, { email: 'ASC' })
        .hasNumberOfRows(2)
        .row(0)
        .toMatchObject({ id: targetUserId, first_name: 'Target' });
    });

    describe('when user is authenticated as ADMIN_USER', () => {
      beforeEach(async () => {
        request = await getRequest({ signedAs: 'ADMIN_USER' });
        adminUserId = await fixtures.getSignedUserId('ADMIN_USER');
      });

      it('should update the user profile and persist changes', async () => {
        const targetUserId = await fixtures.insertUser({
          email: 'target@test.fr',
          firstname: 'Target',
          lastname: 'User',
        });

        const birthday = DateTime.fromObject({ year: 1990, month: 1, day: 15 }).toISODate();

        const res = await request
          .post(GRAPHQL_PATH)
          .send({
            query: mutation,
            variables: {
              userId: targetUserId,
              input: {
                email: 'updated@test.fr',
                firstname: 'Updated',
                lastname: 'Name',
                birthday,
                isEnabled: false,
              },
            },
          })
          .expect(200);

        expect(res.body.data.adminUpdateUserProfile).toEqual({ __typename: 'VoidOutput', success: true });

        // ADMIN_USER (admin@admin.fr) sorts before updated@test.fr -> target at index 1.
        // Email is lowercased by the use-case (already lowercase here); isEnabled is applied as-is.
        // The `birthday` column is a `date` stored from `new Date('1990-01-15')`.
        await expectTable(Fixtures.USER_TABLE, { email: 'ASC' })
          .row(1)
          .toMatchObject({
            id: targetUserId,
            email: 'updated@test.fr',
            first_name: 'Updated',
            last_name: 'Name',
            birthday: new Date('1990-01-15'),
            is_enabled: false,
          });
      });

      it('should return ForbiddenRejection when admin updates themselves', async () => {
        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: mutation, variables: { userId: adminUserId, input: { firstname: 'Self' } } })
          .expect(200);

        expect(res.body.data.adminUpdateUserProfile).toMatchObject({ __typename: 'ForbiddenRejection' });
      });

      it('should return ForbiddenRejection when admin tries to update another admin', async () => {
        const otherAdminId = await fixtures.insertUser({
          email: 'other-admin@test.fr',
          firstname: 'Other',
          lastname: 'Admin',
          authorities: [Authorities.ROLE_ADMIN],
        });

        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: mutation, variables: { userId: otherAdminId, input: { firstname: 'Changed' } } })
          .expect(200);

        expect(res.body.data.adminUpdateUserProfile).toMatchObject({ __typename: 'ForbiddenRejection' });

        // admin@admin.fr (signed) < other-admin@test.fr -> other admin at index 1, unchanged.
        await expectTable(Fixtures.USER_TABLE, { email: 'ASC' })
          .row(1)
          .toMatchObject({ id: otherAdminId, first_name: 'Other' });
      });

      it('should return NotFoundRejection when user does not exist', async () => {
        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: mutation, variables: { userId: uuid(), input: { firstname: 'Ghost' } } })
          .expect(200);

        // NotFoundRejection is not a member of the field's result union: the fallback is NotFoundRejection
        expect(res.body.data.adminUpdateUserProfile).toMatchObject({ __typename: 'NotFoundRejection' });
      });

      it.each([
        { input: { email: 'not-an-email' }, case: 'invalid email' },
        { input: { newPassword: 'short' }, case: 'password too short' },
        { input: { firstname: '' }, case: 'empty firstname' },
        { input: { birthday: 'not-a-date' }, case: 'invalid birthday' },
      ])('should return ValidationRejection when $case', async ({ input }) => {
        const targetUserId = await fixtures.insertUser({
          email: 'target@test.fr',
          firstname: 'Target',
          lastname: 'User',
        });

        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: mutation, variables: { userId: targetUserId, input } })
          .expect(200);

        expect(res.body.data.adminUpdateUserProfile).toMatchObject({ __typename: 'ValidationRejection' });
      });
    });
  });

  // ---------------------------------------------------------------------------
  // adminDeleteUser
  // ---------------------------------------------------------------------------
  describe('Mutation adminDeleteUser', () => {
    const mutation = /* GraphQL */ `
      mutation AdminDeleteUser($userId: UserId!) {
        adminDeleteUser(userId: $userId) {
          __typename
          ... on VoidOutput {
            success
          }
          ... on BusinessRuleRejection {
            code
          }
          ... on ForbiddenRejection {
            message
          }
          ... on UnauthorizedRejection {
            message
          }
        }
      }
    `;

    it('should not succeed when unauthenticated', async () => {
      const unauthenticatedRequest = await getRequest();
      const targetUserId = await fixtures.insertUser({
        email: 'target@test.fr',
        firstname: 'Target',
        lastname: 'User',
      });

      const res = await unauthenticatedRequest
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { userId: targetUserId } })
        .expect(200);

      expect(res.body.data?.adminDeleteUser?.__typename).not.toBe('VoidOutput');

      await expectTable(Fixtures.USER_TABLE).hasNumberOfRows(1);
    });

    it('should reject a BASE_USER with ForbiddenRejection and not delete the user', async () => {
      const baseRequest = await getRequest({ signedAs: 'BASE_USER' });
      const targetUserId = await fixtures.insertUser({
        email: 'target@test.fr',
        firstname: 'Target',
        lastname: 'User',
      });

      const res = await baseRequest
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { userId: targetUserId } })
        .expect(200);

      expect(res.body.data.adminDeleteUser).toMatchObject({ __typename: 'ForbiddenRejection' });

      // BASE_USER (signed) + target user = 2 rows, nothing deleted.
      await expectTable(Fixtures.USER_TABLE).hasNumberOfRows(2);
    });

    describe('when user is authenticated as ADMIN_USER', () => {
      beforeEach(async () => {
        request = await getRequest({ signedAs: 'ADMIN_USER' });
        adminUserId = await fixtures.getSignedUserId('ADMIN_USER');
      });

      it('should delete the user and persist the deletion', async () => {
        const targetUserId = await fixtures.insertUser({
          email: 'target@test.fr',
          firstname: 'Target',
          lastname: 'User',
        });

        // ADMIN_USER (signed) + target user = 2 rows before deletion.
        await expectTable(Fixtures.USER_TABLE).hasNumberOfRows(2);

        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: mutation, variables: { userId: targetUserId } })
          .expect(200);

        expect(res.body.data.adminDeleteUser).toEqual({ __typename: 'VoidOutput', success: true });

        // Only the signed-in admin remains.
        await expectTable(Fixtures.USER_TABLE).hasNumberOfRows(1).row(0).toMatchObject({ id: adminUserId });
      });

      it('should take the user out of a secret santa that has not been drawn yet', async () => {
        const targetUserId = await fixtures.insertUser({
          email: 'target@test.fr',
          firstname: 'Target',
          lastname: 'User',
        });
        const otherUserId = await fixtures.insertUser({
          email: 'other@test.fr',
          firstname: 'Other',
          lastname: 'User',
        });
        const { eventId } = await fixtures.insertEventWithCreator({ title: 'Christmas', creatorId: otherUserId });
        const targetAttendeeId = await fixtures.insertActiveAttendee({ eventId, userId: targetUserId });
        const otherAttendeeId = await fixtures.insertActiveAttendee({ eventId, userId: adminUserId });
        const secretSantaId = await fixtures.insertSecretSanta({ eventId, status: SecretSantaStatus.CREATED });
        const targetSecretSantaUserId = await fixtures.insertSecretSantaUser({
          secretSantaId,
          attendeeId: targetAttendeeId,
        });
        const otherSecretSantaUserId = await fixtures.insertSecretSantaUser({
          secretSantaId,
          attendeeId: otherAttendeeId,
          exclusions: [targetSecretSantaUserId],
        });

        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: mutation, variables: { userId: targetUserId } })
          .expect(200);

        expect(res.body.data.adminDeleteUser).toEqual({ __typename: 'VoidOutput', success: true });

        await expectTable(Fixtures.USER_TABLE).hasNumberOfRows(2);
        await expectTable(Fixtures.SECRET_SANTA_TABLE).hasNumberOfRows(1);
        await expectTable(Fixtures.SECRET_SANTA_USER_TABLE).hasNumberOfRows(1).row(0).toMatchObject({
          id: otherSecretSantaUserId,
          attendee_id: otherAttendeeId,
          exclusions: [],
        });
      });

      it('should delete the user but keep their place in a secret santa whose draw has started', async () => {
        const targetUserId = await fixtures.insertUser({
          email: 'target@test.fr',
          firstname: 'Target',
          lastname: 'User',
        });
        const { eventId, attendeeId: adminAttendeeId } = await fixtures.insertEventWithCreator({
          title: 'Christmas',
          creatorId: adminUserId,
        });
        const targetAttendeeId = await fixtures.insertActiveAttendee({ eventId, userId: targetUserId });
        const secretSantaId = await fixtures.insertSecretSanta({ eventId, status: SecretSantaStatus.STARTED });
        const targetSecretSantaUserId = await fixtures.insertSecretSantaUser({
          secretSantaId,
          attendeeId: targetAttendeeId,
        });
        await fixtures.insertSecretSantaUser({
          secretSantaId,
          attendeeId: adminAttendeeId,
          drawUserId: targetSecretSantaUserId,
        });

        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: mutation, variables: { userId: targetUserId } })
          .expect(200);

        expect(res.body.data.adminDeleteUser).toEqual({ __typename: 'VoidOutput', success: true });

        await expectTable(Fixtures.USER_TABLE).hasNumberOfRows(1);
        await expectTable(Fixtures.SECRET_SANTA_USER_TABLE).hasNumberOfRows(2);
        await expectTable(Fixtures.EVENT_ATTENDEE_TABLE, { left_at: 'ASC' })
          .hasNumberOfRows(2)
          .row(0)
          .toMatchObject({ id: targetAttendeeId, user_id: null, temp_user_email: null, left_at: expect.any(Date) });
      });

      it('should return ForbiddenRejection when admin deletes themselves', async () => {
        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: mutation, variables: { userId: adminUserId } })
          .expect(200);

        expect(res.body.data.adminDeleteUser).toMatchObject({ __typename: 'ForbiddenRejection' });

        await expectTable(Fixtures.USER_TABLE).hasNumberOfRows(1);
      });

      it('should return ForbiddenRejection when admin tries to delete another admin', async () => {
        const otherAdminId = await fixtures.insertUser({
          email: 'other-admin@test.fr',
          firstname: 'Other',
          lastname: 'Admin',
          authorities: [Authorities.ROLE_ADMIN],
        });

        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: mutation, variables: { userId: otherAdminId } })
          .expect(200);

        expect(res.body.data.adminDeleteUser).toMatchObject({ __typename: 'ForbiddenRejection' });

        await expectTable(Fixtures.USER_TABLE).hasNumberOfRows(2);
      });

      it('should return NotFoundRejection when user does not exist', async () => {
        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: mutation, variables: { userId: uuid() } })
          .expect(200);

        // NotFoundRejection is not a member of the field's result union: the fallback is NotFoundRejection
        expect(res.body.data.adminDeleteUser).toMatchObject({ __typename: 'NotFoundRejection' });

        await expectTable(Fixtures.USER_TABLE).hasNumberOfRows(1);
      });
    });
  });

  // ---------------------------------------------------------------------------
  // adminRemoveUserPicture
  // ---------------------------------------------------------------------------
  describe('Mutation adminRemoveUserPicture', () => {
    const mutation = /* GraphQL */ `
      mutation AdminRemoveUserPicture($userId: UserId!) {
        adminRemoveUserPicture(userId: $userId) {
          __typename
          ... on VoidOutput {
            success
          }
          ... on ForbiddenRejection {
            message
          }
        }
      }
    `;

    it('should not succeed when unauthenticated', async () => {
      const unauthenticatedRequest = await getRequest();
      const targetUserId = await fixtures.insertUser({
        email: 'target@test.fr',
        firstname: 'Target',
        lastname: 'User',
      });

      const res = await unauthenticatedRequest
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { userId: targetUserId } })
        .expect(200);

      expect(res.body.data?.adminRemoveUserPicture?.__typename).not.toBe('VoidOutput');
    });

    it('should reject a BASE_USER with ForbiddenRejection', async () => {
      const baseRequest = await getRequest({ signedAs: 'BASE_USER' });
      const targetUserId = await fixtures.insertUser({
        email: 'target@test.fr',
        firstname: 'Target',
        lastname: 'User',
      });

      const res = await baseRequest
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { userId: targetUserId } })
        .expect(200);

      expect(res.body.data.adminRemoveUserPicture).toMatchObject({ __typename: 'ForbiddenRejection' });
    });

    describe('when user is authenticated as ADMIN_USER', () => {
      beforeEach(async () => {
        request = await getRequest({ signedAs: 'ADMIN_USER' });
      });

      it('should remove the user picture and persist the change', async () => {
        const targetUserId = await fixtures.insertUser({
          email: 'target@test.fr',
          firstname: 'Target',
          lastname: 'User',
        });

        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: mutation, variables: { userId: targetUserId } })
          .expect(200);

        expect(res.body.data.adminRemoveUserPicture).toEqual({ __typename: 'VoidOutput', success: true });

        // admin@admin.fr (signed) < target@test.fr -> target at index 1.
        await expectTable(Fixtures.USER_TABLE, { email: 'ASC' })
          .row(1)
          .toMatchObject({ id: targetUserId, picture_url: null });
      });

      it('should return NotFoundRejection when user does not exist', async () => {
        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: mutation, variables: { userId: uuid() } })
          .expect(200);

        // NotFoundRejection is not a member of the field's result union: the fallback is NotFoundRejection
        expect(res.body.data.adminRemoveUserPicture).toMatchObject({ __typename: 'NotFoundRejection' });
      });
    });
  });

  describe('Mutation adminRevokeAllUserSessions', () => {
    const mutation = /* GraphQL */ `
      mutation AdminRevokeAllUserSessions($userId: UserId!) {
        adminRevokeAllUserSessions(userId: $userId) {
          __typename
          ... on VoidOutput {
            success
          }
          ... on ForbiddenRejection {
            message
          }
          ... on NotFoundRejection {
            message
          }
        }
      }
    `;

    it('should reject a BASE_USER with ForbiddenRejection', async () => {
      const baseRequest = await getRequest({ signedAs: 'BASE_USER' });
      const targetUserId = await fixtures.insertUser({
        email: 'target@test.fr',
        firstname: 'Target',
        lastname: 'User',
      });

      const res = await baseRequest
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { userId: targetUserId } })
        .expect(200);

      expect(res.body.data.adminRevokeAllUserSessions).toMatchObject({ __typename: 'ForbiddenRejection' });
    });

    describe('when user is authenticated as ADMIN_USER', () => {
      beforeEach(async () => {
        request = await getRequest({ signedAs: 'ADMIN_USER' });
      });

      it('should revoke all sessions of the target user', async () => {
        const password = Fixtures.DEFAULT_USER_PASSWORD;
        const email = 'session-target@test.fr';
        const targetUserId = await fixtures.insertUser({
          email,
          firstname: 'Session',
          lastname: 'Target',
          password,
        });

        const loginRes = await request
          .post(GRAPHQL_PATH)
          .send({
            query: /* GraphQL */ `
              mutation Login($input: LoginInput!) {
                login(input: $input) {
                  __typename
                  ... on LoginOutput {
                    refreshToken
                  }
                }
              }
            `,
            variables: { input: { email, password } },
          })
          .expect(200);

        expect(loginRes.body.data.login.__typename).toBe('LoginOutput');

        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: mutation, variables: { userId: targetUserId } })
          .expect(200);

        expect(res.body.data.adminRevokeAllUserSessions).toEqual({ __typename: 'VoidOutput', success: true });

        const sessionsRes = await request
          .post(GRAPHQL_PATH)
          .send({
            query: /* GraphQL */ `
              query AdminGetUserSessions($userId: UserId!) {
                adminUser(userId: $userId) {
                  __typename
                  ... on UserFull {
                    sessions {
                      id
                    }
                  }
                }
              }
            `,
            variables: { userId: targetUserId },
          })
          .expect(200);

        expect(sessionsRes.body.data.adminUser).toMatchObject({
          __typename: 'UserFull',
          sessions: [],
        });
      });
    });
  });

  describe('Mutation adminSetUserAdmin', () => {
    const mutation = /* GraphQL */ `
      mutation AdminSetUserAdmin($userId: UserId!, $isAdmin: Boolean!) {
        adminSetUserAdmin(userId: $userId, isAdmin: $isAdmin) {
          __typename
          ... on VoidOutput {
            success
          }
          ... on ForbiddenRejection {
            message
          }
          ... on UnauthorizedRejection {
            message
          }
          ... on NotFoundRejection {
            message
          }
        }
      }
    `;

    it('should not succeed when unauthenticated', async () => {
      const unauthenticatedRequest = await getRequest();
      const targetUserId = await fixtures.insertUser({
        email: 'target@test.fr',
        firstname: 'Target',
        lastname: 'User',
      });

      const res = await unauthenticatedRequest
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { userId: targetUserId, isAdmin: true } })
        .expect(200);

      expect(res.body.data?.adminSetUserAdmin?.__typename).not.toBe('VoidOutput');

      await expectTable(Fixtures.USER_TABLE)
        .hasNumberOfRows(1)
        .row(0)
        .toMatchObject({ id: targetUserId, authorities: [Authorities.ROLE_USER] });
    });

    it('should reject a BASE_USER with ForbiddenRejection and not modify the user', async () => {
      const baseRequest = await getRequest({ signedAs: 'BASE_USER' });
      const targetUserId = await fixtures.insertUser({
        email: 'target@test.fr',
        firstname: 'Target',
        lastname: 'User',
      });

      const res = await baseRequest
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { userId: targetUserId, isAdmin: true } })
        .expect(200);

      expect(res.body.data.adminSetUserAdmin).toMatchObject({ __typename: 'ForbiddenRejection' });

      await expectTable(Fixtures.USER_TABLE, { email: 'ASC' })
        .hasNumberOfRows(2)
        .row(0)
        .toMatchObject({ id: targetUserId, authorities: [Authorities.ROLE_USER] });
    });

    describe('when user is authenticated as ADMIN_USER', () => {
      beforeEach(async () => {
        request = await getRequest({ signedAs: 'ADMIN_USER' });
      });

      it('should return ForbiddenRejection and not grant admin', async () => {
        const targetUserId = await fixtures.insertUser({
          email: 'target@test.fr',
          firstname: 'Target',
          lastname: 'User',
        });

        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: mutation, variables: { userId: targetUserId, isAdmin: true } })
          .expect(200);

        expect(res.body.data.adminSetUserAdmin).toMatchObject({ __typename: 'ForbiddenRejection' });

        await expectTable(Fixtures.USER_TABLE, { email: 'ASC' })
          .row(1)
          .toMatchObject({ id: targetUserId, authorities: [Authorities.ROLE_USER] });
      });
    });

    describe('when user is authenticated as SUPERADMIN_USER', () => {
      let superAdminUserId: string;

      beforeEach(async () => {
        request = await getRequest({ signedAs: 'SUPERADMIN_USER' });
        superAdminUserId = await fixtures.getSignedUserId('SUPERADMIN_USER');
      });

      it('should grant ROLE_ADMIN to a regular user', async () => {
        const targetUserId = await fixtures.insertUser({
          email: 'target@test.fr',
          firstname: 'Target',
          lastname: 'User',
        });

        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: mutation, variables: { userId: targetUserId, isAdmin: true } })
          .expect(200);

        expect(res.body.data.adminSetUserAdmin).toEqual({ __typename: 'VoidOutput', success: true });

        await expectTable(Fixtures.USER_TABLE, { email: 'ASC' })
          .row(1)
          .toMatchObject({ id: targetUserId, authorities: [Authorities.ROLE_ADMIN] });
      });

      it('should revoke ROLE_ADMIN from an admin and revoke their sessions', async () => {
        const password = Fixtures.DEFAULT_USER_PASSWORD;
        const email = 'other-admin@test.fr';
        const targetUserId = await fixtures.insertUser({
          email,
          firstname: 'Other',
          lastname: 'Admin',
          authorities: [Authorities.ROLE_ADMIN],
          password,
        });

        const loginRes = await request
          .post(GRAPHQL_PATH)
          .send({
            query: /* GraphQL */ `
              mutation Login($input: LoginInput!) {
                login(input: $input) {
                  __typename
                  ... on LoginOutput {
                    refreshToken
                  }
                }
              }
            `,
            variables: { input: { email, password } },
          })
          .expect(200);

        expect(loginRes.body.data.login.__typename).toBe('LoginOutput');

        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: mutation, variables: { userId: targetUserId, isAdmin: false } })
          .expect(200);

        expect(res.body.data.adminSetUserAdmin).toEqual({ __typename: 'VoidOutput', success: true });

        await expectTable(Fixtures.USER_TABLE, { email: 'ASC' })
          .row(0)
          .toMatchObject({ id: targetUserId, authorities: [Authorities.ROLE_USER] });

        const sessionsRes = await request
          .post(GRAPHQL_PATH)
          .send({
            query: /* GraphQL */ `
              query AdminGetUserSessions($userId: UserId!) {
                adminUser(userId: $userId) {
                  __typename
                  ... on UserFull {
                    sessions {
                      id
                    }
                  }
                }
              }
            `,
            variables: { userId: targetUserId },
          })
          .expect(200);

        expect(sessionsRes.body.data.adminUser).toMatchObject({
          __typename: 'UserFull',
          sessions: [],
        });
      });

      it('should return ForbiddenRejection when super-admin updates themselves', async () => {
        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: mutation, variables: { userId: superAdminUserId, isAdmin: false } })
          .expect(200);

        expect(res.body.data.adminSetUserAdmin).toMatchObject({ __typename: 'ForbiddenRejection' });

        await expectTable(Fixtures.USER_TABLE)
          .row(0)
          .toMatchObject({ id: superAdminUserId, authorities: [Authorities.ROLE_SUPERADMIN] });
      });

      it('should return ForbiddenRejection when targeting another super-admin', async () => {
        const otherSuperAdminId = await fixtures.insertUser({
          email: 'other-super@test.fr',
          firstname: 'Other',
          lastname: 'Super',
          authorities: [Authorities.ROLE_SUPERADMIN],
        });

        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: mutation, variables: { userId: otherSuperAdminId, isAdmin: false } })
          .expect(200);

        expect(res.body.data.adminSetUserAdmin).toMatchObject({ __typename: 'ForbiddenRejection' });

        await expectTable(Fixtures.USER_TABLE, { email: 'ASC' })
          .row(0)
          .toMatchObject({ id: otherSuperAdminId, authorities: [Authorities.ROLE_SUPERADMIN] });
      });

      it('should return NotFoundRejection when user does not exist', async () => {
        const res = await request
          .post(GRAPHQL_PATH)
          .send({ query: mutation, variables: { userId: uuid(), isAdmin: true } })
          .expect(200);

        expect(res.body.data.adminSetUserAdmin).toMatchObject({ __typename: 'NotFoundRejection' });
      });
    });
  });
});
