import type { RequestApp } from '@wishlist/api-test-utils';

import { Fixtures, useTestApp } from '@wishlist/api-test-utils';

import { AuthConfig } from '../../../auth/infrastructure/auth.config';
import { LinkSigner } from '../../../auth/infrastructure/link-signer';
import { SecretSantaStatus } from '../../../secret-santa/domain/secret-santa-status.enum';

const GRAPHQL_PATH = '/graphql';

describe('GuestResolver (GraphQL)', () => {
  const { getRequest, getFixtures, expectTable, expectMail } = useTestApp();
  const signer = new LinkSigner(
    Object.assign(new AuthConfig(), { accessTokenSecret: process.env['AUTH_ACCESS_TOKEN_SECRET'] }),
  );
  let fixtures: Fixtures;
  /** Nobody is signed in on it. */
  let request: RequestApp;

  beforeEach(async () => {
    fixtures = getFixtures();
    request = await getRequest();
  });

  const invite = async (title: string, eventDate: string) => {
    const creatorId = await fixtures.insertUser({ email: `${title}@test.fr`, firstname: 'Marie', lastname: 'Dupont' });
    const { eventId, attendeeId } = await fixtures.insertEventWithCreator({
      title,
      eventDate: new Date(eventDate),
      creatorId,
    });
    const guestId = await fixtures.insertPendingAttendee({ eventId, tempUserEmail: 'tom@test.fr' });
    return { eventId, creatorAttendeeId: attendeeId, guestId };
  };

  describe('Query guestInvitations', () => {
    const query = /* GraphQL */ `
      query GuestInvitations($token: String!) {
        guestInvitations(token: $token) {
          __typename
          ... on GuestInvitations { invitations { eventTitle eventDate hasRunningDraw } }
        }
      }
    `;

    it('should list every event that holds the address, without signing in', async () => {
      const { guestId } = await invite('Noel', '2099-12-24');
      await invite('Rentree', '2099-09-01');

      const res = await request
        .post(GRAPHQL_PATH)
        .send({ query, variables: { token: signer.sign('guest', guestId) } })
        .expect(200);

      expect(res.body.data.guestInvitations).toEqual({
        __typename: 'GuestInvitations',
        invitations: [
          { eventTitle: 'Rentree', eventDate: '2099-09-01', hasRunningDraw: false },
          { eventTitle: 'Noel', eventDate: '2099-12-24', hasRunningDraw: false },
        ],
      });
    });

    it('should answer not found for a token that was not signed here', async () => {
      const { guestId } = await invite('Noel', '2099-12-24');

      const res = await request
        .post(GRAPHQL_PATH)
        .send({ query, variables: { token: `${guestId}.forged` } })
        .expect(200);

      expect(res.body.data.guestInvitations.__typename).toBe('NotFoundRejection');
    });
  });

  describe('Mutation eraseGuest', () => {
    const mutation = /* GraphQL */ `
      mutation EraseGuest($token: String!) {
        eraseGuest(token: $token) { __typename }
      }
    `;
    const erase = async (token: string) => {
      const res = await request.post(GRAPHQL_PATH).send({ query: mutation, variables: { token } }).expect(200);
      return res.body.data.eraseGuest.__typename;
    };

    it('should forget the address in every event, but for a place in the draw already made', async () => {
      const christmas = await invite('Noel', '2099-12-24');
      await invite('Rentree', '2099-09-01');
      const secretSantaId = await fixtures.insertSecretSanta({
        eventId: christmas.eventId,
        status: SecretSantaStatus.STARTED,
      });
      for (const attendeeId of [christmas.creatorAttendeeId, christmas.guestId]) {
        await fixtures.insertSecretSantaUser({ secretSantaId, attendeeId });
      }
      const token = signer.sign('guest', christmas.guestId);

      expect(await erase(token)).toBe('VoidOutput');

      await expectTable(Fixtures.EVENT_TABLE).hasNumberOfRows(2);
      await expectTable(Fixtures.SECRET_SANTA_USER_TABLE).hasNumberOfRows(2);
      // The two creators, and the place kept in the draw
      await expectTable(Fixtures.EVENT_ATTENDEE_TABLE, { left_at: 'ASC' })
        .hasNumberOfRows(3)
        .row(0)
        .toMatchObject({ id: christmas.guestId, user_id: null, temp_user_email: null, temp_user_name: null });
      expect(await erase(token)).toBe('NotFoundRejection');
    });

    it('should work with the link of the invitation email', async () => {
      const organizer = await getRequest({ signedAs: 'BASE_USER' });
      const { eventId } = await fixtures.insertEventWithCreator({
        title: 'Noel',
        eventDate: new Date('2099-12-24'),
        creatorId: await fixtures.getSignedUserId('BASE_USER'),
      });
      const added = await organizer
        .post(GRAPHQL_PATH)
        .send({
          query: /* GraphQL */ `
            mutation Add($eventId: EventId!) {
              addEventAttendee(eventId: $eventId, input: { email: "tom@test.fr" }) {
                ... on EventAttendee { id }
              }
            }
          `,
          variables: { eventId },
        })
        .expect(200);
      const token = signer.sign('guest', added.body.data.addEventAttendee.id);

      await expectMail()
        .mailTo('tom@test.fr')
        .hasLink(new RegExp(`/stop-emails/invitations/${token.replace('.', '\\.')}$`))
        .hasLink(/\/privacy$/);
      expect(await erase(token)).toBe('VoidOutput');
      await expectTable(Fixtures.EVENT_ATTENDEE_TABLE).hasNumberOfRows(1);
    });
  });
});
