import type { RequestApp } from '@wishlist/api-test-utils';

import { createHmac } from 'node:crypto';
import { Fixtures, useTestApp } from '@wishlist/api-test-utils';
import { DateTime } from 'luxon';

import { PasswordManager } from '../../../core/common/password-manager';
import { hashToken } from '../../../core/common/random-token';
import { emailSubject } from '../../../core/rate-limit/rate-limit.policies';
import { SecretSantaStatus } from '../../../secret-santa/domain/secret-santa-status.enum';
import { WishlistMode } from '../../../wishlist/domain/wishlist-mode.enum';

function signAccessToken(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS512', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const data = `${header}.${body}`;
  const signature = createHmac('sha512', process.env.AUTH_ACCESS_TOKEN_SECRET ?? '')
    .update(data)
    .digest('base64url');
  return `${data}.${signature}`;
}

/**
 * GraphQL integration tests for the User resolver and User field resolver.
 *
 * Source under test:
 *  - apps/api/src/user/infrastructure/resolvers/user.resolver.ts
 *  - apps/api/src/user/infrastructure/resolvers/user.field-resolver.ts
 *  - apps/api/src/user/infrastructure/user.graphql
 *
 * This is the FIRST GraphQL integration test in the repo. It mirrors the REST
 * int-spec structure but posts every operation to POST /graphql. GraphQL returns
 * HTTP 200 even for resolver-level rejections; rejections surface as
 * data.<field>.__typename (UnauthorizedRejection / ValidationRejection /
 * NotFoundRejection / InternalErrorRejection) thanks to the error-transform plugin.
 *
 * COVERED operations:
 *  - currentUser (Query)              -> unauthenticated + happy path + accounts field
 *  - registerUser (Mutation)          -> happy path + DB verify, duplicate-email conflict, validation (it.each), RATE_LIMITED
 *  - updateUserProfile (Mutation)     -> unauthenticated + happy path + DB verify + validation (it.each)
 *  - changeUserPassword (Mutation)    -> happy path + DB verify, wrong old password, validation (it.each)
 *  - CurrentUser.accounts field resolver -> returns own accounts shape
 *  - searchUsers (Query)              -> circle only, literal keyword, disabled users excluded
 *  - userByEmail (Query)              -> exact email, public fields only, RATE_LIMITED
 *  - sendResetPasswordEmail (Mutation)-> same answer whether the email has an account or not, pending code sent again, RATE_LIMITED
 *  - cancelEmailChange (Mutation)     -> unauthenticated, link and pendingEmailChange gone, other users untouched, nothing pending
 *  - requestEmailChange (Mutation)    -> password asked again, emails to both addresses, RATE_LIMITED
 *  - confirmEmailChange / refuseEmailChange (Mutations) -> sessions closed, only one of the two wins
 *  - verifyEmail / sendEmailVerification (Mutations) -> invitations given once the address is proved, RATE_LIMITED
 *  - resetPassword (Mutation)         -> same answer whatever is wrong, RATE_LIMITED
 *  - deleteAccount (Mutation)         -> identity asked again, nothing left of the user, what they share goes on
 *  - linkCurrentUserWithGoogle (Mutation) -> only what comes before Google: password asked again, RATE_LIMITED
 *
 * INTENTIONALLY SKIPPED (require external integrations / OAuth / mail-token round-trips
 * that are out of scope for this high-value subset):
 *  - linkCurrentUserWithGoogle after Google answered, unlinkCurrentUserAccount (Google OAuth dependency)
 *  - updateUserPictureFromAccount / removeUserPicture (bucket + account dependency)
 */
describe('UserResolver (GraphQL)', () => {
  const { getRequest, getFixtures, expectTable, expectMail, clearMails, fillRateLimit, runSql } = useTestApp();
  let fixtures: Fixtures;
  let request: RequestApp;
  let currentUserId: string;

  beforeEach(async () => {
    fixtures = getFixtures();
    request = await getRequest({ signedAs: 'BASE_USER' });
    currentUserId = await fixtures.getSignedUserId('BASE_USER');
  });

  describe('Query currentUser', () => {
    const query = /* GraphQL */ `
      query CurrentUser {
        currentUser {
          __typename
          ... on CurrentUser {
            id
            firstName
            lastName
            email
            isEnabled
            createdAt
            updatedAt
          }
          ... on UnauthorizedRejection {
            message
          }
        }
      }
    `;

    it('should not succeed when not authenticated', async () => {
      const anon = await getRequest();
      const res = await anon.post('/graphql').send({ query }).expect(200);

      const hasTopLevelError = Array.isArray(res.body.errors) && res.body.errors.length > 0;
      const typename = res.body.data?.currentUser?.__typename;
      expect(typename !== 'CurrentUser' || hasTopLevelError).toBe(true);
    });

    it('should reject an access token without a session id', async () => {
      const email = 'legacy-token@test.fr';
      const userId = await fixtures.insertUser({
        email,
        firstname: 'Legacy',
        lastname: 'Token',
      });
      const now = Math.floor(Date.now() / 1000);
      const token = signAccessToken({
        sub: userId,
        email,
        authorities: ['ROLE_USER'],
        iat: now,
        exp: now + 15 * 60,
      });

      const anon = await getRequest();
      const res = await anon.post('/graphql').auth(token, { type: 'bearer' }).send({ query }).expect(200);

      const hasTopLevelError = Array.isArray(res.body.errors) && res.body.errors.length > 0;
      const typename = res.body.data?.currentUser?.__typename;
      expect(typename !== 'CurrentUser' || hasTopLevelError).toBe(true);
    });

    it('should return the current user when authenticated', async () => {
      const res = await request.post('/graphql').send({ query }).expect(200);

      expect(res.body.data.currentUser).toMatchObject({
        __typename: 'CurrentUser',
        id: currentUserId,
        firstName: 'John',
        lastName: 'Doe',
        email: Fixtures.BASE_USER_EMAIL,
        isEnabled: true,
      });
    });

    it('should resolve the sessions field for the current user', async () => {
      const queryWithSessions = /* GraphQL */ `
        query CurrentUserWithSessions {
          currentUser {
            __typename
            ... on CurrentUser {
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

      const res = await request.post('/graphql').send({ query: queryWithSessions }).expect(200);

      const user = res.body.data.currentUser;
      expect(user.__typename).toBe('CurrentUser');
      expect(user.sessions).toHaveLength(1);
      expect(user.sessions[0]).toMatchObject({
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

    it('should tell that there is a password, apart from the linked accounts', async () => {
      const queryWithAccounts = /* GraphQL */ `
        query CurrentUserWithAccounts {
          currentUser {
            __typename
            ... on CurrentUser {
              id
              hasPassword
              accounts {
                id
                email
                provider
              }
            }
          }
        }
      `;

      const res = await request.post('/graphql').send({ query: queryWithAccounts }).expect(200);

      const user = res.body.data.currentUser;
      expect(user.__typename).toBe('CurrentUser');
      expect(user.id).toBe(currentUserId);
      expect(user.hasPassword).toBe(true);
      // Password accounts are not exposed; no social accounts seeded -> empty array, never null.
      expect(Array.isArray(user.accounts)).toBe(true);
      expect(user.accounts).toHaveLength(0);
    });
  });

  describe('Mutation registerUser', () => {
    const mutation = /* GraphQL */ `
      mutation RegisterUser($input: RegisterUserInput!) {
        registerUser(input: $input) {
          __typename
          ... on CurrentUser {
            id
            firstName
            lastName
            email
            isEnabled
          }
          ... on ValidationRejection {
            errors {
              field
              message
            }
          }
          ... on UnauthorizedRejection {
            message
          }
          ... on BusinessRuleRejection {
            code
          }
        }
      }
    `;

    it('should register a user (happy path) and persist it', async () => {
      const anon = await getRequest();
      const input = {
        email: 'new.user@test.fr',
        password: 'Password123',
        firstname: 'New',
        lastname: 'User',
      };

      const res = await anon.post('/graphql').send({ query: mutation, variables: { input } }).expect(200);

      const created = res.body.data.registerUser;
      expect(created).toMatchObject({
        __typename: 'CurrentUser',
        id: expect.toBeString(),
        firstName: 'New',
        lastName: 'User',
        email: 'new.user@test.fr',
        isEnabled: true,
      });

      // BASE_USER is seeded by getRequest({ signedAs }) in beforeEach, so 2 rows total.
      await expectTable(Fixtures.USER_TABLE).hasNumberOfRows(2);
      await expectTable(Fixtures.USER_TABLE)
        .row(1)
        .toMatchObject({
          id: created.id,
          email: 'new.user@test.fr',
          first_name: 'New',
          last_name: 'User',
          authorities: ['ROLE_USER'],
          is_enabled: true,
          created_at: expect.toBeDate(),
          updated_at: expect.toBeDate(),
        });

      await expectTable(Fixtures.USER_ACCOUNT_TABLE, { created_at: 'ASC' })
        .hasNumberOfRows(2)
        .row(1)
        .toMatchObject({
          user_id: created.id,
          provider: 'password',
          email: 'new.user@test.fr',
        })
        .expectColumn<string>('password_hash', async value => {
          const ok = await PasswordManager.verify({ hash: value, plainPassword: input.password });
          expect(ok, 'Password should match').toBe(true);
        });

      // The defaults need no row: every notification goes by email and push.
      await expectTable(Fixtures.USER_NOTIFICATION_PREFERENCE_TABLE).hasNumberOfRows(0);
    });

    it('should reject with an EMAIL_ALREADY_TAKEN BusinessRuleRejection when email already taken and not create a user', async () => {
      const anon = await getRequest();
      const input = {
        // BASE_USER already exists from beforeEach.
        email: Fixtures.BASE_USER_EMAIL,
        password: Fixtures.DEFAULT_USER_PASSWORD,
        firstname: 'John',
        lastname: 'Doe',
      };

      await expectTable(Fixtures.USER_TABLE).hasNumberOfRows(1);

      const res = await anon.post('/graphql').send({ query: mutation, variables: { input } }).expect(200);

      expect(res.body.data.registerUser).toEqual({ __typename: 'BusinessRuleRejection', code: 'EMAIL_ALREADY_TAKEN' });

      // No extra user created.
      await expectTable(Fixtures.USER_TABLE).hasNumberOfRows(1);
    });

    it('should refuse a sign-up once the client address has used its 10 hourly sign-ups', async () => {
      const anon = await getRequest();
      const input = { email: 'new.user@test.fr', password: 'Password123', firstname: 'New', lastname: 'User' };
      await fillRateLimit('signUp:ip:203.0.113.7', 10);

      const limited = await anon
        .post('/graphql')
        .set('X-Forwarded-For', '203.0.113.7')
        .send({ query: mutation, variables: { input } })
        .expect(200);

      expect(limited.body.data.registerUser).toEqual({ __typename: 'BusinessRuleRejection', code: 'RATE_LIMITED' });
      await expectTable(Fixtures.USER_TABLE).hasNumberOfRows(1);

      const otherAddress = await anon
        .post('/graphql')
        .set('X-Forwarded-For', '203.0.113.8')
        .send({ query: mutation, variables: { input } })
        .expect(200);

      expect(otherAddress.body.data.registerUser.__typename).toBe('CurrentUser');
      await expectTable(Fixtures.USER_TABLE).hasNumberOfRows(2);
    });

    it.each([
      {
        case: 'empty firstname/lastname',
        input: { email: 'a@b.fr', password: 'Password123', firstname: '', lastname: '' },
        fields: ['firstname', 'lastname'],
      },
      {
        case: 'invalid email',
        input: { email: 'not-an-email', password: 'Password123', firstname: 'A', lastname: 'B' },
        fields: ['email'],
      },
      {
        case: 'password too short',
        input: { email: 'a@b.fr', password: '123', firstname: 'A', lastname: 'B' },
        fields: ['password'],
      },
      {
        case: 'birthday wrong format',
        input: { email: 'a@b.fr', password: 'Password123', firstname: 'A', lastname: 'B', birthday: 'not-a-day' },
        fields: ['birthday'],
      },
    ])('should reject with ValidationRejection: $case', async ({ input, fields }) => {
      const anon = await getRequest();

      const res = await anon.post('/graphql').send({ query: mutation, variables: { input } }).expect(200);

      expect(res.body.data.registerUser.__typename).toBe('ValidationRejection');
      const errorFields = res.body.data.registerUser.errors.map((e: { field: string }) => e.field);
      for (const field of fields) {
        expect(errorFields).toContain(field);
      }

      // Only the seeded BASE_USER exists, no new user persisted.
      await expectTable(Fixtures.USER_TABLE).hasNumberOfRows(1);
    });
  });

  describe('Mutation updateUserProfile', () => {
    const mutation = /* GraphQL */ `
      mutation UpdateUserProfile($input: UpdateUserProfileInput!) {
        updateUserProfile(input: $input) {
          __typename
          ... on CurrentUser {
            id
            firstName
            lastName
            birthday
          }
          ... on ValidationRejection {
            errors {
              field
              message
            }
          }
          ... on UnauthorizedRejection {
            message
          }
        }
      }
    `;

    it('should not succeed when not authenticated', async () => {
      const anon = await getRequest();
      const input = { firstname: 'Hack', lastname: 'Er' };

      const res = await anon.post('/graphql').send({ query: mutation, variables: { input } }).expect(200);

      const hasTopLevelError = Array.isArray(res.body.errors) && res.body.errors.length > 0;
      const typename = res.body.data?.updateUserProfile?.__typename;
      expect(typename !== 'CurrentUser' || hasTopLevelError).toBe(true);

      // Seeded user unchanged.
      await expectTable(Fixtures.USER_TABLE).row(0).toMatchObject({
        first_name: 'John',
        last_name: 'Doe',
      });
    });

    it('should update the profile (happy path) and persist it', async () => {
      const birthday = DateTime.fromObject({ year: 1993, month: 11, day: 15 }).toISODate();
      const input = { firstname: 'Updated', lastname: 'UPDATED', birthday };

      const res = await request.post('/graphql').send({ query: mutation, variables: { input } }).expect(200);

      expect(res.body.data.updateUserProfile).toMatchObject({
        __typename: 'CurrentUser',
        id: currentUserId,
        firstName: 'Updated',
        lastName: 'UPDATED',
      });

      await expectTable(Fixtures.USER_TABLE).hasNumberOfRows(1).row(0).toMatchObject({
        id: currentUserId,
        first_name: 'Updated',
        last_name: 'UPDATED',
        birthday: expect.toBeDate(),
        updated_at: expect.toBeDate(),
      });
    });

    it.each([
      {
        case: 'empty firstname/lastname',
        input: { firstname: '', lastname: '' },
        fields: ['firstname', 'lastname'],
      },
      {
        case: 'too long firstname',
        input: { firstname: 'a'.repeat(51), lastname: 'Doe' },
        fields: ['firstname'],
      },
      {
        case: 'birthday wrong format',
        input: { firstname: 'John', lastname: 'Doe', birthday: 'not-a-day' },
        fields: ['birthday'],
      },
    ])('should reject with ValidationRejection: $case', async ({ input, fields }) => {
      const res = await request.post('/graphql').send({ query: mutation, variables: { input } }).expect(200);

      expect(res.body.data.updateUserProfile.__typename).toBe('ValidationRejection');
      const errorFields = res.body.data.updateUserProfile.errors.map((e: { field: string }) => e.field);
      for (const field of fields) {
        expect(errorFields).toContain(field);
      }

      // Profile not mutated.
      await expectTable(Fixtures.USER_TABLE).row(0).toMatchObject({
        first_name: 'John',
        last_name: 'Doe',
      });
    });
  });

  describe('Mutation setSignupSource', () => {
    const mutation = /* GraphQL */ `
      mutation SetSignupSource($input: SetSignupSourceInput!) {
        setSignupSource(input: $input) {
          __typename
          ... on CurrentUser {
            id
            signupSource
            signupSourceDetail
          }
          ... on ValidationRejection {
            errors {
              field
              message
            }
          }
          ... on UnauthorizedRejection {
            message
          }
        }
      }
    `;

    it('should not succeed when not authenticated', async () => {
      const anon = await getRequest();
      const res = await anon
        .post('/graphql')
        .send({ query: mutation, variables: { input: { source: 'GOOGLE' } } })
        .expect(200);

      expect(res.body.data?.setSignupSource?.__typename).not.toBe('CurrentUser');
      await expectTable(Fixtures.USER_TABLE).row(0).toMatchObject({
        signup_source: null,
        signup_source_detail: null,
      });
    });

    it('should persist a known source and ignore a detail', async () => {
      const res = await request
        .post('/graphql')
        .send({ query: mutation, variables: { input: { source: 'FRIENDS', detail: 'ignored' } } })
        .expect(200);

      expect(res.body.data.setSignupSource).toMatchObject({
        __typename: 'CurrentUser',
        id: currentUserId,
        signupSource: 'FRIENDS',
        signupSourceDetail: null,
      });

      await expectTable(Fixtures.USER_TABLE).row(0).toMatchObject({
        id: currentUserId,
        signup_source: 'friends',
        signup_source_detail: null,
      });
    });

    it('should persist the free-text detail when the source is other', async () => {
      const res = await request
        .post('/graphql')
        .send({ query: mutation, variables: { input: { source: 'OTHER', detail: '  podcast  ' } } })
        .expect(200);

      expect(res.body.data.setSignupSource).toMatchObject({
        __typename: 'CurrentUser',
        signupSource: 'OTHER',
        signupSourceDetail: 'podcast',
      });

      await expectTable(Fixtures.USER_TABLE).row(0).toMatchObject({
        signup_source: 'other',
        signup_source_detail: 'podcast',
      });
    });

    it.each([
      { case: 'other without detail', input: { source: 'OTHER' } },
      { case: 'other with blank detail', input: { source: 'OTHER', detail: '   ' } },
      { case: 'other detail too long', input: { source: 'OTHER', detail: 'a'.repeat(201) } },
    ])('should reject with ValidationRejection: $case', async ({ input }) => {
      const res = await request.post('/graphql').send({ query: mutation, variables: { input } }).expect(200);

      expect(res.body.data.setSignupSource.__typename).toBe('ValidationRejection');
      const errorFields = res.body.data.setSignupSource.errors.map((error: { field: string }) => error.field);
      expect(errorFields).toContain('detail');

      await expectTable(Fixtures.USER_TABLE).row(0).toMatchObject({
        signup_source: null,
      });
    });
  });

  describe('Mutation changeUserPassword', () => {
    const mutation = /* GraphQL */ `
      mutation ChangeUserPassword($input: ChangeUserPasswordInput!) {
        changeUserPassword(input: $input) {
          __typename
          ... on VoidOutput {
            success
          }
          ... on ValidationRejection {
            errors {
              field
              message
            }
          }
          ... on BusinessRuleRejection {
            code
            message
          }
          ... on InternalErrorRejection {
            message
          }
        }
      }
    `;

    it('should change the password (happy path) and persist the new hash', async () => {
      const input = { oldPassword: Fixtures.DEFAULT_USER_PASSWORD, newPassword: 'NewPassword456' };

      const res = await request.post('/graphql').send({ query: mutation, variables: { input } }).expect(200);

      expect(res.body.data.changeUserPassword).toMatchObject({
        __typename: 'VoidOutput',
        success: true,
      });

      await expectTable(Fixtures.USER_ACCOUNT_TABLE)
        .hasNumberOfRows(1)
        .row(0)
        .expectColumn<string>('password_hash', async value => {
          const matchesNew = await PasswordManager.verify({ hash: value, plainPassword: 'NewPassword456' });
          expect(matchesNew, 'New password should match').toBe(true);
          const matchesOld = await PasswordManager.verify({
            hash: value,
            plainPassword: Fixtures.DEFAULT_USER_PASSWORD,
          });
          expect(matchesOld, 'Old password should no longer match').toBe(false);
        });
    });

    it('should reject when old password does not match and not change the hash', async () => {
      const input = { oldPassword: 'WrongPassword1', newPassword: 'NewPassword456' };

      const res = await request.post('/graphql').send({ query: mutation, variables: { input } }).expect(200);

      expect(res.body.data.changeUserPassword).toEqual({
        __typename: 'BusinessRuleRejection',
        code: 'WRONG_OLD_PASSWORD',
        message: "Old password don't match with user password",
      });

      await expectTable(Fixtures.USER_ACCOUNT_TABLE)
        .row(0)
        .expectColumn<string>('password_hash', async value => {
          const matchesOld = await PasswordManager.verify({
            hash: value,
            plainPassword: Fixtures.DEFAULT_USER_PASSWORD,
          });
          expect(matchesOld, 'Old password should remain valid').toBe(true);
        });
    });

    it.each([
      {
        case: 'old password too short',
        input: { oldPassword: '123', newPassword: 'NewPassword456' },
        fields: ['oldPassword'],
      },
      {
        case: 'new password too short',
        input: { oldPassword: Fixtures.DEFAULT_USER_PASSWORD, newPassword: '123' },
        fields: ['newPassword'],
      },
    ])('should reject with ValidationRejection: $case', async ({ input, fields }) => {
      const res = await request.post('/graphql').send({ query: mutation, variables: { input } }).expect(200);

      expect(res.body.data.changeUserPassword.__typename).toBe('ValidationRejection');
      const errorFields = res.body.data.changeUserPassword.errors.map((e: { field: string }) => e.field);
      for (const field of fields) {
        expect(errorFields).toContain(field);
      }
    });
  });

  describe('Email change', () => {
    const NEW_EMAIL = 'new-address@test.fr';
    const IN_AN_HOUR = () => new Date(Date.now() + 3_600_000);

    const send = async (as: RequestApp, field: string, inputType: string, input: Record<string, unknown>) => {
      const query = `mutation Test($input: ${inputType}!) {
        ${field}(input: $input) { __typename ... on BusinessRuleRejection { code } }
      }`;
      const res = await as.post('/graphql').send({ query, variables: { input } }).expect(200);
      return res.body.data[field];
    };
    const requestChange = (input: Record<string, unknown>) =>
      send(request, 'requestEmailChange', 'RequestEmailChangeInput', { newEmail: NEW_EMAIL, ...input });
    const confirm = async (token: string) =>
      send(await getRequest(), 'confirmEmailChange', 'ConfirmEmailChangeInput', { newEmail: NEW_EMAIL, token });
    const refuse = async (token: string) =>
      send(await getRequest(), 'refuseEmailChange', 'RefuseEmailChangeInput', { token });

    const openSessions = async () =>
      (await runSql(`SELECT id FROM user_session WHERE user_id = '${currentUserId}' AND revoked_at IS NULL`)).map(
        row => row.id,
      );
    const currentEmail = async (): Promise<string> =>
      (await runSql(`SELECT email FROM "user" WHERE id = '${currentUserId}'`))[0]?.email as string;

    const insertPendingChange = async () => {
      const session = (tokenHash: string) =>
        fixtures.insertUserSession({ userId: currentUserId, tokenHash, expiresAt: IN_AN_HOUR() });
      const requestedBySessionId = await session('session-that-asked');
      await session('another-session');
      await fixtures.insertUserEmailChangeVerification({
        userId: currentUserId,
        newEmail: NEW_EMAIL,
        token: 'confirm-token',
        refusalToken: 'refusal-token',
        requestedBySessionId,
        expiredAt: IN_AN_HOUR(),
      });
      return { requestedBySessionId };
    };

    it('should ask for the password again, then write to both addresses', async () => {
      await clearMails();

      expect(await requestChange({ password: 'WrongPassword1' })).toEqual({
        __typename: 'BusinessRuleRejection',
        code: 'IDENTITY_NOT_CONFIRMED',
      });
      expect(await requestChange({})).toMatchObject({ code: 'IDENTITY_NOT_CONFIRMED' });
      await expectTable(Fixtures.USER_EMAIL_CHANGE_VERIFICATION_TABLE).hasNumberOfRows(0);

      const email = await currentEmail();
      expect(await requestChange({ password: Fixtures.DEFAULT_USER_PASSWORD })).toEqual({ __typename: 'VoidOutput' });

      await expectTable(Fixtures.USER_EMAIL_CHANGE_VERIFICATION_TABLE)
        .hasNumberOfRows(1)
        .row(0)
        .toMatchObject({ new_email: NEW_EMAIL, refusal_token_hash: expect.stringMatching(/^[0-9a-f]{64}$/) });
      await expectMail()
        .hasNumberOfEmails(2)
        .mailTo(NEW_EMAIL)
        .hasLink(/^http:\/\/localhost:4200\/confirm-email-change\?email=.+&token=.+$/)
        .mailTo(email)
        .hasLink(/^http:\/\/localhost:4200\/refuse-email-change\?token=.+$/);
    });

    it('should stop checking passwords after 10 tries', async () => {
      await fillRateLimit(`identityCheck:user:${currentUserId}`, 10);

      expect(await requestChange({ password: Fixtures.DEFAULT_USER_PASSWORD })).toMatchObject({ code: 'RATE_LIMITED' });
    });

    it('should change the email and keep only the session that asked for it', async () => {
      const { requestedBySessionId } = await insertPendingChange();

      expect(await confirm('confirm-token')).toEqual({ __typename: 'VoidOutput' });

      expect(await currentEmail()).toBe(NEW_EMAIL);
      expect(await openSessions()).toEqual([requestedBySessionId]);
      expect(await refuse('refusal-token')).toMatchObject({ code: 'INVALID_VERIFICATION_LINK' });
    });

    it('should forget the change and close every session when it is refused', async () => {
      await insertPendingChange();
      const email = await currentEmail();

      expect(await refuse('confirm-token')).toMatchObject({ code: 'INVALID_VERIFICATION_LINK' });
      expect(await confirm('refusal-token')).toMatchObject({ code: 'INVALID_VERIFICATION_LINK' });

      expect(await refuse('refusal-token')).toEqual({ __typename: 'VoidOutput' });

      expect(await openSessions()).toEqual([]);
      expect(await confirm('confirm-token')).toMatchObject({ code: 'INVALID_VERIFICATION_LINK' });
      expect(await currentEmail()).toBe(email);
    });

    it('should either confirm or refuse when both come at once', async () => {
      await insertPendingChange();

      const answers = await Promise.all([confirm('confirm-token'), refuse('refusal-token')]);

      expect(answers.map(answer => answer.__typename).sort()).toEqual(['BusinessRuleRejection', 'VoidOutput']);
    });
  });

  describe('Mutation resetPassword', () => {
    const resetPassword = async (email: string, token: string) => {
      const anon = await getRequest();
      const res = await anon
        .post('/graphql')
        .set('X-Forwarded-For', '203.0.113.21')
        .send({
          query: `mutation Reset($input: ResetPasswordInput!) {
            resetPassword(input: $input) { __typename ... on BusinessRuleRejection { code message } }
          }`,
          variables: { input: { email, token, newPassword: 'NewPassword456' } },
        })
        .expect(200);
      return res.body.data.resetPassword;
    };

    it('should give the same answer whether the email has an account or not', async () => {
      const email = (await runSql(`SELECT email FROM "user" WHERE id = '${currentUserId}'`))[0]?.email as string;

      const known = await resetPassword(email, 'wrong-token');

      expect(known).toMatchObject({ __typename: 'BusinessRuleRejection', code: 'INVALID_VERIFICATION_LINK' });
      expect(await resetPassword('nobody@test.fr', 'wrong-token')).toEqual(known);
    });

    it('should refuse a client address after 30 tries', async () => {
      await fillRateLimit('emailLink:ip:203.0.113.21', 30);

      expect(await resetPassword('nobody@test.fr', 'wrong-token')).toMatchObject({ code: 'RATE_LIMITED' });
    });
  });

  describe('Mutations verifyEmail and sendEmailVerification', () => {
    const password = 'Password123';
    const victor = { email: 'victor@test.fr', firstname: 'Victor', lastname: 'Martin' };

    const SUCCESS_FIELDS: Record<string, string> = {
      registerUser: '... on CurrentUser { id }',
      login: '... on LoginOutput { accessToken }',
      verifyEmail: '... on CurrentUser { id isEmailVerified }',
    };

    const call = async (client: RequestApp, field: string, params: { args?: string } = {}) => {
      const res = await client
        .post('/graphql')
        .send({
          query: `mutation { ${field}${params.args ? `(input: ${params.args})` : ''} {
            __typename
            ... on BusinessRuleRejection { code }
            ${SUCCESS_FIELDS[field] ?? ''}
          } }`,
        })
        .expect(200);
      return res.body.data[field];
    };

    /** Somebody signs up with an address, theirs or not, and gets a session. */
    const signUp = async () => {
      const anon = await getRequest();
      const { id } = await call(anon, 'registerUser', {
        args: `{ email: "${victor.email}", password: "${password}", firstname: "Victor", lastname: "Martin" }`,
      });
      const { accessToken } = await call(anon, 'login', {
        args: `{ email: "${victor.email}", password: "${password}" }`,
      });
      return { id: id as string, client: anon.set('Authorization', `Bearer ${accessToken}`) };
    };

    const inviteVictor = async () => {
      const { eventId } = await fixtures.insertEventWithCreator({
        title: 'Noël',
        eventDate: new Date('2030-12-24'),
        creatorId: currentUserId,
      });
      const attendeeId = await fixtures.insertPendingAttendee({ eventId, tempUserEmail: victor.email });
      return { eventId, attendeeId };
    };

    const attendeeOf = async (attendeeId: string) =>
      (await runSql(`SELECT user_id, temp_user_email FROM event_attendee WHERE id = '${attendeeId}'`))[0];

    it('should give the invitations only once the address is proved', async () => {
      await clearMails();
      const { attendeeId } = await inviteVictor();
      const { id, client } = await signUp();

      await expectMail().hasNumberOfEmails(1).mail(0).hasSubject('Votre code de confirmation');
      expect(await attendeeOf(attendeeId)).toEqual({ user_id: null, temp_user_email: victor.email });

      await fixtures.setEmailVerificationCode({ userId: id, code: '204817' });
      expect(await call(client, 'verifyEmail', { args: '{ verificationCode: "204818" }' })).toMatchObject({
        code: 'INVALID_VERIFICATION_CODE',
      });
      expect(await attendeeOf(attendeeId)).toEqual({ user_id: null, temp_user_email: victor.email });

      // Copied from the email with a space
      expect(await call(client, 'verifyEmail', { args: '{ verificationCode: "204 817" }' })).toEqual({
        __typename: 'CurrentUser',
        id,
        isEmailVerified: true,
      });
      expect(await attendeeOf(attendeeId)).toEqual({ user_id: id, temp_user_email: null });
      await expectTable(Fixtures.USER_EMAIL_VERIFICATION_TABLE).hasNumberOfRows(0);
      await expectMail().hasNumberOfEmails(2);
    });

    it('should leave an invitation to an event they already attend', async () => {
      const { eventId, attendeeId } = await inviteVictor();
      const { id, client } = await signUp();
      await fixtures.insertActiveAttendee({ eventId, userId: id });
      await fixtures.setEmailVerificationCode({ userId: id, code: '204817' });

      expect(await call(client, 'verifyEmail', { args: '{ verificationCode: "204817" }' })).toMatchObject({
        isEmailVerified: true,
      });
      expect(await attendeeOf(attendeeId)).toEqual({ user_id: null, temp_user_email: victor.email });
    });

    it('should only take the code of the account that is signed in', async () => {
      const { id } = await signUp();
      await fixtures.setEmailVerificationCode({ userId: id, code: '204817' });
      await runSql(`UPDATE "user" SET email_verified_at = NULL WHERE id = '${currentUserId}'`);

      expect(await call(request, 'verifyEmail', { args: '{ verificationCode: "204817" }' })).toMatchObject({
        code: 'INVALID_VERIFICATION_CODE',
      });
    });

    it('should refuse an expired code, and what is not a code', async () => {
      const { id, client } = await signUp();
      await fixtures.setEmailVerificationCode({ userId: id, code: '204817', expiredAt: new Date(Date.now() - 1000) });

      expect(await call(client, 'verifyEmail', { args: '{ verificationCode: "204817" }' })).toMatchObject({
        code: 'INVALID_VERIFICATION_CODE',
      });
      expect(await call(client, 'verifyEmail', { args: '{ verificationCode: "abc" }' })).toMatchObject({
        __typename: 'ValidationRejection',
      });
    });

    it('should replace the code when a new one is sent', async () => {
      await clearMails();
      const { id, client } = await signUp();
      await fixtures.setEmailVerificationCode({ userId: id, code: '204817' });

      expect(await call(client, 'sendEmailVerification')).toEqual({ __typename: 'VoidOutput' });

      expect(await call(client, 'verifyEmail', { args: '{ verificationCode: "204817" }' })).toMatchObject({
        code: 'INVALID_VERIFICATION_CODE',
      });
      await expectTable(Fixtures.USER_EMAIL_VERIFICATION_TABLE).hasNumberOfRows(1);
      await expectMail().hasNumberOfEmails(2);
    });

    it('should limit the tries and the emails', async () => {
      const { id, client } = await signUp();
      await fillRateLimit(`emailCode:user:${id}`, 20);
      await fillRateLimit(`emailCodeSent:user:${id}`, 5);

      expect(await call(client, 'verifyEmail', { args: '{ verificationCode: "204817" }' })).toMatchObject({
        code: 'RATE_LIMITED',
      });
      expect(await call(client, 'sendEmailVerification')).toMatchObject({ code: 'RATE_LIMITED' });
    });

    it('should give the account back to the owner of the address who resets the password', async () => {
      const { attendeeId } = await inviteVictor();
      const { id } = await signUp();
      await fixtures.insertPushSubscription({ userId: id, endpoint: 'https://fcm.googleapis.com/fcm/send/impostor' });
      await fixtures.insertUserPasswordVerification({
        userId: id,
        token: 'reset-token',
        expiredAt: new Date(Date.now() + 60_000),
      });

      const owner = await getRequest();
      expect(
        await call(owner, 'resetPassword', {
          args: `{ email: "${victor.email}", token: "reset-token", newPassword: "NewPassword456" }`,
        }),
      ).toEqual({ __typename: 'VoidOutput' });

      expect(await attendeeOf(attendeeId)).toEqual({ user_id: id, temp_user_email: null });
      await expectTable(Fixtures.PUSH_SUBSCRIPTION_TABLE).hasNumberOfRows(0);
      expect(await runSql(`SELECT 1 FROM user_session WHERE user_id = '${id}' AND revoked_at IS NULL`)).toHaveLength(0);
      expect(
        await call(await getRequest(), 'login', { args: `{ email: "${victor.email}", password: "${password}" }` }),
      ).not.toMatchObject({ __typename: 'LoginOutput' });
      expect(
        await call(await getRequest(), 'login', { args: `{ email: "${victor.email}", password: "NewPassword456" }` }),
      ).toMatchObject({ __typename: 'LoginOutput' });
    });
  });

  describe('CurrentUser.accounts field resolver', () => {
    // The field resolver only exposes accounts when the resolved User.id equals the
    // current user's id (returns null otherwise). The only schema entry point that
    // returns a User and supports the accounts field is currentUser, which always
    // resolves the signed-in user -> the id-equality guard always passes here, so we
    // verify the own-record path returns a (non-null) array. The "another user" guard
    // (returning null) is not reachable via the current schema and is left for a unit
    // test of UserFieldResolver.
    it('should return a non-null accounts array for the current user own record', async () => {
      const query = /* GraphQL */ `
        query OwnAccounts {
          currentUser {
            ... on CurrentUser {
              id
              accounts {
                id
              }
            }
          }
        }
      `;

      const res = await request.post('/graphql').send({ query }).expect(200);
      const user = res.body.data.currentUser;

      expect(user.id).toBe(currentUserId);
      expect(user.accounts).not.toBeNull();
      expect(Array.isArray(user.accounts)).toBe(true);
    });
  });

  describe('Query searchUsers', () => {
    const query = /* GraphQL */ `
      query SearchUsers($keyword: String!) {
        searchUsers(keyword: $keyword) {
          __typename
          ... on SearchUsersOutput {
            users {
              id
              firstName
              lastName
              email
            }
          }
          ... on ValidationRejection {
            errors {
              field
              message
            }
          }
          ... on UnauthorizedRejection {
            message
          }
        }
      }
    `;

    const searchIds = async (keyword: string): Promise<string[]> => {
      const res = await request.post('/graphql').send({ query, variables: { keyword } }).expect(200);
      expect(res.body.data.searchUsers.__typename).toBe('SearchUsersOutput');
      return res.body.data.searchUsers.users.map((u: { id: string }) => u.id);
    };

    let eventId: string;

    beforeEach(async () => {
      ({ eventId } = await fixtures.insertEventWithCreator({ title: 'Noël', creatorId: currentUserId }));
    });

    it('should not succeed when not authenticated', async () => {
      const anon = await getRequest();
      const res = await anon
        .post('/graphql')
        .send({ query, variables: { keyword: 'someone' } })
        .expect(200);

      expect(res.body.data?.searchUsers?.__typename).not.toBe('SearchUsersOutput');
    });

    it('should return the matching users of the circle, never the current user', async () => {
      const { userId: friendId } = await fixtures.insertUserAndAddItToEventAsAttendee({
        email: 'zorglub@test.fr',
        firstname: 'Zorglub',
        lastname: 'Searchable',
        eventId,
      });

      expect(await searchIds('Zorglub')).toEqual([friendId]);
      expect(await searchIds('zorglub@test')).toEqual([friendId]);
      expect(await searchIds('test')).not.toContain(currentUserId);
    });

    it('should neither show nor search the email of someone whose events the user does not organize', async () => {
      const { eventId: otherEventId } = await fixtures.insertEventWithCreator({
        title: 'Other',
        creatorId: await fixtures.insertUser({ email: 'hidden@gmail.com', firstname: 'Zorglub', lastname: 'Creator' }),
      });
      await fixtures.insertActiveAttendee({ eventId: otherEventId, userId: currentUserId });

      expect(await searchIds('hidden@')).toEqual([]);
      const res = await request.post('/graphql').send({ query, variables: { keyword: 'Zorglub' } });
      expect(res.body.data.searchUsers.users).toEqual([expect.objectContaining({ firstName: 'Zorglub', email: null })]);
    });

    it('should never return a user who attends no event with the current user', async () => {
      await fixtures.insertUser({ email: 'stranger@gmail.com', firstname: 'Zorglub', lastname: 'Stranger' });
      const { eventId: otherEventId } = await fixtures.insertEventWithCreator({
        title: 'Other',
        creatorId: await fixtures.insertUser({ email: 'other@gmail.com', firstname: 'Other', lastname: 'Creator' }),
      });
      await fixtures.insertUserAndAddItToEventAsAttendee({
        email: 'guest@gmail.com',
        firstname: 'Zorglub',
        lastname: 'Guest',
        eventId: otherEventId,
      });

      expect(await searchIds('Zorglub')).toEqual([]);
      expect(await searchIds('gmail')).toEqual([]);
      expect(await searchIds('stranger@gmail.com')).toEqual([]);
    });

    it.each(['__', '%%', '_%', '\\\\'])('should match the keyword %s literally, not as a wildcard', async keyword => {
      await fixtures.insertUserAndAddItToEventAsAttendee({
        email: 'friend@test.fr',
        firstname: 'Friend',
        lastname: 'Circle',
        eventId,
      });

      expect(await searchIds(keyword)).toEqual([]);
    });

    it('should not return a disabled user of the circle', async () => {
      const { userId: disabledId } = await fixtures.insertUserAndAddItToEventAsAttendee({
        email: 'disabled@test.fr',
        firstname: 'Zorglub',
        lastname: 'Disabled',
        eventId,
      });
      await runSql(`UPDATE "user" SET is_enabled = false WHERE id = '${disabledId}'`);

      expect(await searchIds('Zorglub')).toEqual([]);
    });

    it('should not expose the private fields of the users', async () => {
      const res = await request.post('/graphql').send({
        query: /* GraphQL */ `
            query SearchUsersPrivateFields {
              searchUsers(keyword: "zorglub") {
                ... on SearchUsersOutput {
                  users {
                    id
                    birthday
                  }
                }
              }
            }
          `,
      });

      expect(res.body.data?.searchUsers).toBeUndefined();
      expect(res.body.errors?.[0]?.message).toContain('Cannot query field "birthday" on type "User"');
    });

    it.each([
      { keyword: '', case: 'empty keyword' },
      { keyword: 'a', case: 'keyword too short' },
    ])('should return ValidationRejection when invalid input: $case', async ({ keyword }) => {
      const res = await request.post('/graphql').send({ query, variables: { keyword } }).expect(200);

      expect(res.body.data.searchUsers.__typename).toBe('ValidationRejection');
    });
  });

  describe('Query userByEmail', () => {
    const query = /* GraphQL */ `
      query UserByEmail($email: String!) {
        userByEmail(email: $email) {
          __typename
          ... on UserByEmailOutput {
            user {
              __typename
              id
              firstName
              lastName
              email
              pictureUrl
            }
          }
          ... on BusinessRuleRejection {
            code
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

    const lookup = async (email: string) => {
      const res = await request.post('/graphql').send({ query, variables: { email } }).expect(200);
      return res.body.data.userByEmail;
    };

    it('should not succeed when not authenticated', async () => {
      const anon = await getRequest();
      const res = await anon
        .post('/graphql')
        .send({ query, variables: { email: 'someone@test.fr' } })
        .expect(200);

      expect(res.body.data?.userByEmail?.__typename).not.toBe('UserByEmailOutput');
    });

    it('should not show an account whose email is not verified', async () => {
      await fixtures.insertUser({
        email: 'paul@test.fr',
        firstname: 'Not',
        lastname: 'Paul',
        isEmailVerified: false,
      });

      expect((await lookup('paul@test.fr')).user).toBeNull();
    });

    it('should return the public profile of the account owning the exact email', async () => {
      const userId = await fixtures.insertUser({ email: 'paul@test.fr', firstname: 'Paul', lastname: 'Martin' });

      expect(await lookup('Paul@Test.fr')).toEqual({
        __typename: 'UserByEmailOutput',
        user: {
          __typename: 'User',
          id: userId,
          firstName: 'Paul',
          lastName: 'Martin',
          // The one who searches typed it: the API does not have to confirm it
          email: null,
          pictureUrl: null,
        },
      });
    });

    it('should not match a part of an email', async () => {
      await fixtures.insertUser({ email: 'paul@test.fr', firstname: 'Paul', lastname: 'Martin' });

      expect(await lookup('aul@test.fr')).toEqual({ __typename: 'UserByEmailOutput', user: null });
    });

    it('should return no user for an unknown email, a disabled account or the current user', async () => {
      const disabledId = await fixtures.insertUser({ email: 'off@test.fr', firstname: 'Off', lastname: 'Line' });
      await runSql(`UPDATE "user" SET is_enabled = false WHERE id = '${disabledId}'`);

      expect(await lookup('nobody@test.fr')).toEqual({ __typename: 'UserByEmailOutput', user: null });
      expect(await lookup('off@test.fr')).toEqual({ __typename: 'UserByEmailOutput', user: null });
      expect(await lookup(Fixtures.BASE_USER_EMAIL)).toEqual({ __typename: 'UserByEmailOutput', user: null });
    });

    it('should return ValidationRejection when the email is invalid', async () => {
      expect((await lookup('not-an-email')).__typename).toBe('ValidationRejection');
    });

    it('should count every alias against the hourly quota and reject past 30 lookups', async () => {
      const aliases = Array.from(
        { length: 30 },
        (_, index) => `l${index}: userByEmail(email: "nobody${index}@test.fr") { __typename }`,
      ).join('\n');
      const batch = await request
        .post('/graphql')
        .send({ query: `query Batch { ${aliases} }` })
        .expect(200);

      expect(
        Object.values(batch.body.data).every(
          result => (result as { __typename: string }).__typename === 'UserByEmailOutput',
        ),
      ).toBe(true);
      expect(await lookup('one-more@test.fr')).toEqual({ __typename: 'BusinessRuleRejection', code: 'RATE_LIMITED' });
    });
  });

  describe('Mutation sendResetPasswordEmail', () => {
    const mutation = /* GraphQL */ `
      mutation SendResetPasswordEmail($input: SendResetPasswordEmailInput!) {
        sendResetPasswordEmail(input: $input) {
          __typename
          ... on BusinessRuleRejection {
            code
          }
        }
      }
    `;
    const resetEmailSubject = 'Réinitialisez votre mot de passe';

    beforeEach(async () => {
      // Earlier tests may have sent emails without checking them: count only the ones of this test
      await clearMails();
    });

    const sendResetEmail = async (email: string, ip?: string) => {
      const anon = await getRequest();
      const call = anon.post('/graphql');
      if (ip) call.set('X-Forwarded-For', ip);
      const res = await call.send({ query: mutation, variables: { input: { email } } }).expect(200);
      return res.body.data.sendResetPasswordEmail;
    };

    it('should answer the same way for an unknown email, without email nor reset code', async () => {
      expect(await sendResetEmail('nobody@test.fr')).toEqual({ __typename: 'VoidOutput' });

      await expectTable(Fixtures.USER_PASSWORD_VERIFICATION_TABLE).hasNumberOfRows(0);
      await expectMail().hasNumberOfEmails(0);
    });

    it('should answer the same way for a known email, and email it a new reset code', async () => {
      expect(await sendResetEmail(Fixtures.BASE_USER_EMAIL)).toEqual({ __typename: 'VoidOutput' });

      await expectTable(Fixtures.USER_PASSWORD_VERIFICATION_TABLE)
        .hasNumberOfRows(1)
        .row(0)
        .toMatchObject({ user_id: currentUserId, token: expect.stringMatching(/^[0-9a-f]{64}$/) });
      await expectMail()
        .hasNumberOfEmails(1)
        .hasSubject(resetEmailSubject)
        .mailTo(Fixtures.BASE_USER_EMAIL)
        .hasLink(/^http:\/\/localhost:4200\/forgot-password\/renew\?email=.+&token=.+$/);
    });

    it('should answer the same way when a reset code is still valid, and email another one', async () => {
      await fixtures.insertUserPasswordVerification({
        userId: currentUserId,
        token: 'pendingtoken',
        expiredAt: DateTime.now().plus({ minutes: 10 }).toJSDate(),
      });

      expect(await sendResetEmail(Fixtures.BASE_USER_EMAIL)).toEqual({ __typename: 'VoidOutput' });

      await expectTable(Fixtures.USER_PASSWORD_VERIFICATION_TABLE).hasNumberOfRows(2);
      await expectMail().hasNumberOfEmails(1).hasSubject(resetEmailSubject).hasReceivers([Fixtures.BASE_USER_EMAIL]);
    });

    it('should change the password with the emailed code, and refuse every code sent before', async () => {
      const expiredAt = DateTime.now().plus({ minutes: 10 }).toJSDate();
      await fixtures.insertUserPasswordVerification({ userId: currentUserId, token: 'firstcode', expiredAt });
      await fixtures.insertUserPasswordVerification({ userId: currentUserId, token: 'secondcode', expiredAt });
      const anon = await getRequest();
      const reset = async (token: string) => {
        const input = { email: Fixtures.BASE_USER_EMAIL, token, newPassword: 'NewPassword456' };
        const res = await anon
          .post('/graphql')
          .send({
            query: 'mutation Reset($input: ResetPasswordInput!) { resetPassword(input: $input) { __typename } }',
            variables: { input },
          })
          .expect(200);
        return res.body.data.resetPassword.__typename;
      };

      expect(await reset('secondcode')).toBe('VoidOutput');
      expect(await reset('firstcode')).toBe('BusinessRuleRejection');
      await expectTable(Fixtures.USER_PASSWORD_VERIFICATION_TABLE).hasNumberOfRows(0);
    });

    it('should refuse the 4th request of the hour for one email, whether it has an account or not', async () => {
      for (const email of ['nobody@test.fr', Fixtures.BASE_USER_EMAIL]) {
        for (let attempt = 0; attempt < 3; attempt++) {
          expect(await sendResetEmail(email)).toEqual({ __typename: 'VoidOutput' });
        }
        expect(await sendResetEmail(email)).toEqual({ __typename: 'BusinessRuleRejection', code: 'RATE_LIMITED' });
      }

      await expectMail().hasNumberOfEmails(3).hasReceivers([Fixtures.BASE_USER_EMAIL]);
    });

    it('should count the casing of an email on the same counter', async () => {
      await fillRateLimit(`resetPasswordEmail:email:${emailSubject('nobody@test.fr')}`, 3);

      expect(await sendResetEmail('NoBody@Test.fr')).toEqual({
        __typename: 'BusinessRuleRejection',
        code: 'RATE_LIMITED',
      });
    });

    it('should refuse a client address after 10 requests within the hour, on any email', async () => {
      await fillRateLimit('resetPasswordEmail:ip:203.0.113.9', 10);

      expect(await sendResetEmail('someone@test.fr', '203.0.113.9')).toEqual({
        __typename: 'BusinessRuleRejection',
        code: 'RATE_LIMITED',
      });
      expect(await sendResetEmail('someone@test.fr', '203.0.113.10')).toEqual({ __typename: 'VoidOutput' });
    });
  });

  describe('Mutation cancelEmailChange', () => {
    const mutation = /* GraphQL */ `
      mutation CancelEmailChange {
        cancelEmailChange {
          __typename
        }
      }
    `;

    const inOneHour = () => DateTime.now().plus({ hours: 1 }).toJSDate();

    it('should not succeed when not authenticated', async () => {
      const anon = await getRequest();
      const res = await anon.post('/graphql').send({ query: mutation }).expect(200);

      expect(res.body.data?.cancelEmailChange?.__typename).toBe('UnauthorizedRejection');
    });

    it('should reject when no email change is pending', async () => {
      const res = await request.post('/graphql').send({ query: mutation }).expect(200);

      expect(res.body.data.cancelEmailChange).toEqual({ __typename: 'NotFoundRejection' });
    });

    it('should cancel the pending email change: nothing is pending anymore and the link stops working', async () => {
      await fixtures.insertUserEmailChangeVerification({
        userId: currentUserId,
        newEmail: 'typo@test.fr',
        token: 'cancelled-token',
        expiredAt: inOneHour(),
      });
      const pendingQuery = '{ pendingEmailChange { __typename ... on PendingEmailChange { newEmail } } }';
      const before = await request.post('/graphql').send({ query: pendingQuery }).expect(200);
      expect(before.body.data.pendingEmailChange).toEqual({
        __typename: 'PendingEmailChange',
        newEmail: 'typo@test.fr',
      });

      const res = await request.post('/graphql').send({ query: mutation }).expect(200);
      expect(res.body.data.cancelEmailChange).toEqual({ __typename: 'VoidOutput' });

      const after = await request.post('/graphql').send({ query: pendingQuery }).expect(200);
      expect(after.body.data.pendingEmailChange).toBeNull();

      const anon = await getRequest();
      const confirmation = await anon
        .post('/graphql')
        .send({
          query: /* GraphQL */ `
            mutation ConfirmEmailChange($input: ConfirmEmailChangeInput!) {
              confirmEmailChange(input: $input) {
                __typename
                ... on BusinessRuleRejection {
                  code
                }
              }
            }
          `,
          variables: { input: { newEmail: 'typo@test.fr', token: 'cancelled-token' } },
        })
        .expect(200);
      expect(confirmation.body.data.confirmEmailChange).toEqual({
        __typename: 'BusinessRuleRejection',
        code: 'INVALID_VERIFICATION_LINK',
      });
    });

    it('should leave the pending email change of someone else as it is', async () => {
      const otherUserId = await fixtures.insertUser({ email: 'other@test.fr', firstname: 'Other', lastname: 'User' });
      const expiredAt = inOneHour();
      await fixtures.insertUserEmailChangeVerification({
        userId: otherUserId,
        newEmail: 'other-new@test.fr',
        token: 'other-token',
        expiredAt,
      });

      const res = await request.post('/graphql').send({ query: mutation }).expect(200);

      expect(res.body.data.cancelEmailChange).toEqual({ __typename: 'NotFoundRejection' });
      await expectTable(Fixtures.USER_EMAIL_CHANGE_VERIFICATION_TABLE)
        .hasNumberOfRows(1)
        .row(0)
        .toMatchObject({ token: hashToken('other-token'), expired_at: expiredAt });
    });
  });

  describe('Query closestFriends', () => {
    const query = /* GraphQL */ `
      query ClosestFriends($limit: Int) {
        closestFriends(limit: $limit) {
          __typename
          ... on ClosestFriendsOutput {
            users {
              id
              firstName
              lastName
            }
          }
          ... on ValidationRejection {
            errors {
              field
              message
            }
          }
          ... on UnauthorizedRejection {
            message
          }
        }
      }
    `;

    it('should not succeed when not authenticated', async () => {
      const anon = await getRequest();
      const res = await anon.post('/graphql').send({ query, variables: {} }).expect(200);

      expect(res.body.data?.closestFriends?.__typename).not.toBe('ClosestFriendsOutput');
    });

    it('should return a ClosestFriendsOutput for an authenticated user', async () => {
      const res = await request.post('/graphql').send({ query, variables: {} }).expect(200);

      expect(res.body.data.closestFriends.__typename).toBe('ClosestFriendsOutput');
      expect(Array.isArray(res.body.data.closestFriends.users)).toBe(true);
    });

    it('should return ValidationRejection when limit exceeds the maximum', async () => {
      const res = await request
        .post('/graphql')
        .send({ query, variables: { limit: 51 } })
        .expect(200);

      expect(res.body.data.closestFriends.__typename).toBe('ValidationRejection');
    });
  });

  describe('Mutation linkCurrentUserWithGoogle', () => {
    const mutation = /* GraphQL */ `
      mutation LinkGoogle($input: LinkUserToGoogleInput!) {
        linkCurrentUserWithGoogle(input: $input) {
          __typename
          ... on BusinessRuleRejection {
            code
          }
        }
      }
    `;
    const linkGoogle = async (as: RequestApp, password: string) => {
      const variables = { input: { code: 'code', password } };
      const res = await as.post('/graphql').send({ query: mutation, variables }).expect(200);
      return res.body.data?.linkCurrentUserWithGoogle;
    };

    afterEach(() => expectTable(Fixtures.USER_ACCOUNT_TABLE).hasNumberOfRows(1));

    it('should reject when unauthenticated', async () => {
      expect(await linkGoogle(await getRequest(), Fixtures.DEFAULT_USER_PASSWORD)).toMatchObject({
        __typename: 'UnauthorizedRejection',
      });
    });

    it.each([
      { password: '', rejection: { __typename: 'ValidationRejection' } },
      {
        password: 'WrongPassword1',
        rejection: { __typename: 'BusinessRuleRejection', code: 'IDENTITY_NOT_CONFIRMED' },
      },
    ])('should reject the password "$password"', async ({ password, rejection }) => {
      expect(await linkGoogle(request, password)).toEqual(rejection);
    });

    it('should stop checking passwords after 10 tries', async () => {
      await fillRateLimit(`identityCheck:user:${currentUserId}`, 10);

      expect(await linkGoogle(request, Fixtures.DEFAULT_USER_PASSWORD)).toMatchObject({ code: 'RATE_LIMITED' });
    });
  });

  describe('Mutation deleteAccount', () => {
    const mutation = /* GraphQL */ `
      mutation DeleteAccount($input: DeleteAccountInput!) {
        deleteAccount(input: $input) {
          __typename
          ... on BusinessRuleRejection {
            code
          }
        }
      }
    `;
    const deleteAccount = async (as: RequestApp, input: Record<string, unknown>) => {
      const res = await as.post('/graphql').send({ query: mutation, variables: { input } }).expect(200);
      return res.body.data?.deleteAccount;
    };
    const PROOF = { password: Fixtures.DEFAULT_USER_PASSWORD };

    it('should reject when unauthenticated', async () => {
      expect(await deleteAccount(await getRequest(), PROOF)).toMatchObject({ __typename: 'UnauthorizedRejection' });
      await expectTable(Fixtures.USER_TABLE).hasNumberOfRows(1);
    });

    it('should reject a wrong password and delete nothing', async () => {
      expect(await deleteAccount(request, { password: 'WrongPassword1' })).toEqual({
        __typename: 'BusinessRuleRejection',
        code: 'IDENTITY_NOT_CONFIRMED',
      });
      await expectTable(Fixtures.USER_TABLE).hasNumberOfRows(1);
    });

    it('should delete the user, their lists and their reservations, and hand over what they share', async () => {
      const friendId = await fixtures.insertUser({ email: 'friend@test.fr', firstname: 'Friend', lastname: 'User' });
      const { eventId } = await fixtures.insertEventWithCreator({ title: 'Christmas', creatorId: currentUserId });
      const friendAttendeeId = await fixtures.insertActiveAttendee({ eventId, userId: friendId });
      const { eventId: guestsOnlyEventId } = await fixtures.insertEventWithCreator({
        title: 'Birthday',
        creatorId: currentUserId,
      });
      await fixtures.insertPendingAttendee({ eventId: guestsOnlyEventId, tempUserEmail: 'guest@test.fr' });
      const ownListId = await fixtures.insertWishlist({ eventIds: [eventId], userId: currentUserId, title: 'Mine' });
      await fixtures.insertItem({ wishlistId: ownListId, name: 'Book' });
      const sharedListId = await fixtures.insertWishlist({
        eventIds: [eventId, guestsOnlyEventId],
        userId: currentUserId,
        coOwnerId: friendId,
        mode: WishlistMode.SHARED,
        title: 'Ours',
      });
      const friendListId = await fixtures.insertWishlist({ eventIds: [eventId], userId: friendId, title: 'Friend' });
      const takenItemId = await fixtures.insertItem({
        wishlistId: friendListId,
        name: 'Bike',
        takerId: currentUserId,
      });

      expect(await deleteAccount(request, PROOF)).toEqual({ __typename: 'VoidOutput' });

      await expectTable(Fixtures.USER_TABLE).hasNumberOfRows(1).row(0).toMatchObject({ id: friendId });
      await expectTable(Fixtures.USER_ACCOUNT_TABLE).hasNumberOfRows(1).row(0).toMatchObject({ user_id: friendId });
      await expectTable(Fixtures.USER_SESSION_TABLE).hasNumberOfRows(0);
      await expectTable(Fixtures.EVENT_TABLE).hasNumberOfRows(1).row(0).toMatchObject({ id: eventId });
      await expectTable(Fixtures.EVENT_ATTENDEE_TABLE)
        .hasNumberOfRows(1)
        .row(0)
        .toMatchObject({ id: friendAttendeeId, role: 'creator' });
      await expectTable(Fixtures.WISHLIST_TABLE, { title: 'DESC' })
        .hasNumberOfRows(2)
        .row(0)
        .toMatchObject({ id: sharedListId, owner_id: friendId, co_owner_id: null });
      await expectTable(Fixtures.ITEM_TABLE).hasNumberOfRows(1).row(0).toMatchObject({ id: takenItemId });
      await expectTable(Fixtures.ITEM_TAKER_TABLE).hasNumberOfRows(0);
    });

    it('should keep a draw going, for those who still take part', async () => {
      const adminRequest = await getRequest({ signedAs: 'ADMIN_USER' });
      const giverId = await fixtures.getSignedUserId('ADMIN_USER');
      const { eventId, attendeeId } = await fixtures.insertEventWithCreator({
        title: 'Christmas',
        creatorId: currentUserId,
      });
      const giverAttendeeId = await fixtures.insertActiveAttendee({ eventId, userId: giverId });
      const secretSantaId = await fixtures.insertSecretSanta({ eventId, status: SecretSantaStatus.STARTED });
      const leaverId = await fixtures.insertSecretSantaUser({ secretSantaId, attendeeId });
      await fixtures.insertSecretSantaUser({
        secretSantaId,
        attendeeId: giverAttendeeId,
        drawUserId: leaverId,
        drawRevealedAt: new Date(),
      });

      expect(await deleteAccount(request, PROOF)).toEqual({ __typename: 'VoidOutput' });

      await expectTable(Fixtures.EVENT_ATTENDEE_TABLE, { left_at: 'ASC' }).hasNumberOfRows(2).row(0).toMatchObject({
        id: attendeeId,
        user_id: null,
        temp_user_email: null,
        role: 'participant',
      });

      const query = /* GraphQL */ `
        query Draw($eventId: EventId!) {
          mySecretSantaDraw(eventId: $eventId) {
            ... on MySecretSantaDraw {
              attendee {
                status
                pendingName
                user {
                  id
                }
              }
            }
          }
          event(id: $eventId) {
            ... on Event {
              attendees {
                id
                role
              }
              secretSanta {
                users {
                  attendee {
                    status
                  }
                }
              }
            }
          }
        }
      `;
      const res = await adminRequest.post('/graphql').send({ query, variables: { eventId } }).expect(200);

      expect(res.body.data.mySecretSantaDraw).toEqual({
        attendee: { status: 'LEFT', pendingName: 'Participant supprimé', user: null },
      });
      expect(res.body.data.event.attendees).toEqual([{ id: giverAttendeeId, role: 'CREATOR' }]);
      expect(res.body.data.event.secretSanta.users).toHaveLength(2);

      const cancelled = await adminRequest
        .post('/graphql')
        .send({ query: `mutation { cancelSecretSanta(id: "${secretSantaId}") { __typename } }` })
        .expect(200);

      expect(cancelled.body.data.cancelSecretSanta).toEqual({ __typename: 'VoidOutput' });
      await expectTable(Fixtures.EVENT_ATTENDEE_TABLE).hasNumberOfRows(1).row(0).toMatchObject({ id: giverAttendeeId });
      await expectTable(Fixtures.SECRET_SANTA_USER_TABLE).hasNumberOfRows(1);
    });
  });
});
