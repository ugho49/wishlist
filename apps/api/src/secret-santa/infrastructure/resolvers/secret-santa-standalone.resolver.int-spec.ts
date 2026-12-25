import type { RequestApp } from '@wishlist/api-test-utils';

import { Fixtures, useTestApp } from '@wishlist/api-test-utils';
import { times } from 'lodash';
import { DateTime } from 'luxon';

const eventDate = DateTime.now().plus({ days: 30 }).toISODate();

describe('SecretSantaStandaloneResolver (GraphQL)', () => {
  const { getRequest, getFixtures, expectTable, expectMail, clearMails } = useTestApp();
  let fixtures: Fixtures;
  let request: RequestApp;

  const send = async (client: RequestApp, query: string, variables: Record<string, unknown>) => {
    const res = await client.post('/graphql').send({ query, variables }).expect(200);
    return res.body;
  };

  const createMutation = /* GraphQL */ `
    mutation Create($input: CreateStandaloneSecretSantaInput!) {
      createStandaloneSecretSanta(input: $input) {
        __typename
        ... on SecretSanta {
          id
          eventId
          budget
          shareToken
          users { id attendee { pendingEmail pendingName user { email } } }
          event { kind title }
        }
        ... on ValidationRejection { errors { field } }
      }
    }
  `;

  const joinMutation = /* GraphQL */ `
    mutation Join($token: String!) {
      joinSecretSanta(token: $token) {
        __typename
        ... on JoinSecretSantaOutput { eventId }
        ... on BusinessRuleRejection { code }
      }
    }
  `;

  const input = (overrides: Record<string, unknown> = {}) => ({
    title: 'Noël des collègues',
    eventDate,
    budget: 20,
    participants: [{ email: 'Lea@test.fr', name: 'Léa' }],
    ...overrides,
  });

  type Created = {
    id: string;
    eventId: string;
    users: { id: string; attendee: { pendingName: string | null } }[];
    shareToken: string;
    event: { kind: string };
  };

  const create = async (overrides: Record<string, unknown> = {}, organizer = request): Promise<Created> => {
    const { data } = await send(organizer, createMutation, { input: input(overrides) });
    return data!['createStandaloneSecretSanta'] as Created;
  };

  beforeEach(async () => {
    fixtures = getFixtures();
    request = await getRequest({ signedAs: 'BASE_USER' });
  });

  describe('Mutation createStandaloneSecretSanta', () => {
    it('should not succeed when not authenticated', async () => {
      const { data } = await send(await getRequest(), createMutation, { input: input() });

      expect(data?.['createStandaloneSecretSanta']).toMatchObject({ __typename: 'UnauthorizedRejection' });
      await expectTable(Fixtures.SECRET_SANTA_TABLE).hasNumberOfRows(0);
    });

    it.each([
      ['title', { title: ' ' }],
      ['eventDate', { eventDate: '24/12/2030' }],
      ['budget', { budget: -1 }],
      ['participants.0.email', { participants: [{ email: 'lea' }] }],
    ])('should reject an invalid %s', async (field, overrides) => {
      const { data } = await send(request, createMutation, { input: input(overrides) });

      expect(data?.['createStandaloneSecretSanta']).toMatchObject({
        __typename: 'ValidationRejection',
        errors: [{ field: expect.stringContaining(field) }],
      });
      await expectTable(Fixtures.EVENT_TABLE).hasNumberOfRows(0);
    });

    it('should create everything at once, without any email before the draw', async () => {
      const secretSanta = await create();

      expect(secretSanta).toMatchObject({
        __typename: 'SecretSanta',
        budget: 20,
        shareToken: expect.any(String),
        event: { kind: 'SECRET_SANTA', title: 'Noël des collègues' },
      });
      expect(secretSanta.users.map(user => user.attendee)).toEqual(
        expect.arrayContaining([
          { pendingEmail: null, pendingName: null, user: { email: Fixtures.BASE_USER_EMAIL } },
          { pendingEmail: 'lea@test.fr', pendingName: 'Léa', user: null },
        ]),
      );
      await expectTable(Fixtures.EVENT_TABLE).hasNumberOfRows(1).row(0).toMatchObject({ kind: 'secret_santa' }).check();
      await expectTable(Fixtures.EVENT_ATTENDEE_TABLE).hasNumberOfRows(2).check();
      await expectTable(Fixtures.SECRET_SANTA_USER_TABLE).hasNumberOfRows(2).check();
      // Nobody is written to before the draw
      await expectMail().hasNumberOfEmails(0).check();
    });

    it('should list it among the secret santas, not among the events', async () => {
      await create();

      const { data } = await send(
        request,
        /* GraphQL */ `
          query {
            mySecretSantas(filters: {}) { ... on GetSecretSantasPagedResponse { data { event { title } } } }
            events(filters: {}) { ... on GetEventsPagedResponse { data { id } } }
            hidden: events(filters: { kind: SECRET_SANTA }) { ... on GetEventsPagedResponse { data { kind } } }
          }
        `,
        {},
      );

      expect(data).toEqual({
        mySecretSantas: { data: [{ event: { title: 'Noël des collègues' } }] },
        events: { data: [] },
        hidden: { data: [{ kind: 'SECRET_SANTA' }] },
      });
    });

    it('should keep it out of the events of the admin, unless asked for', async () => {
      await create();
      const admin = await getRequest({ signedAs: 'ADMIN_USER' });

      const { data } = await send(
        admin,
        /* GraphQL */ `
          query {
            adminEvents(filters: {}) { ... on GetEventsPagedResponse { data { id } } }
            hidden: adminEvents(filters: { kind: SECRET_SANTA }) { ... on GetEventsPagedResponse { data { title } } }
            adminEventsStats { ... on AdminEventsStats { totalCount createdByMonth { count } } }
          }
        `,
        {},
      );

      expect(data).toMatchObject({
        adminEvents: { data: [] },
        hidden: { data: [{ title: 'Noël des collègues' }] },
        adminEventsStats: { totalCount: 0 },
      });
      expect(data!['adminEventsStats'].createdByMonth.at(-1)).toEqual({ count: 0 });
    });

    it('should keep the actions of the events away from it', async () => {
      const { eventId } = await create();
      const { data: found } = await send(
        request,
        'query ($id: EventId!) { event(id: $id) { ... on Event { attendees { id pendingEmail } } } }',
        { id: eventId },
      );
      const attendees = found!['event'].attendees as { id: string; pendingEmail: string | null }[];
      const attendeeId = attendees.find(({ pendingEmail }) => pendingEmail === 'lea@test.fr')?.id;

      const { data } = await send(
        request,
        /* GraphQL */ `
          mutation ($eventId: EventId!, $attendeeId: AttendeeId!) {
            addEventAttendee(eventId: $eventId, input: { email: "paul@test.fr" }) { __typename }
            removeEventAttendee(eventId: $eventId, attendeeId: $attendeeId) { __typename }
            updateEventAttendeeRole(eventId: $eventId, attendeeId: $attendeeId, role: ADMIN) { __typename }
            remindEventAttendees(eventId: $eventId, attendeeIds: [$attendeeId]) { __typename }
            deleteEvent(id: $eventId) { __typename }
          }
        `,
        { eventId, attendeeId },
      );

      expect(data).toEqual({
        addEventAttendee: { __typename: 'ForbiddenRejection' },
        removeEventAttendee: { __typename: 'ForbiddenRejection' },
        updateEventAttendeeRole: { __typename: 'ForbiddenRejection' },
        remindEventAttendees: { __typename: 'ForbiddenRejection' },
        deleteEvent: { __typename: 'ForbiddenRejection' },
      });
      await expectTable(Fixtures.EVENT_ATTENDEE_TABLE).hasNumberOfRows(2).check();
      await expectTable(Fixtures.SECRET_SANTA_USER_TABLE).hasNumberOfRows(2).check();
    });
  });

  describe('Mutation inviteSecretSantaParticipants', () => {
    const mutation = /* GraphQL */ `
      mutation Invite($id: SecretSantaId!, $participants: [SecretSantaParticipantInput!]!) {
        inviteSecretSantaParticipants(id: $id, participants: $participants) {
          __typename
          ... on AddSecretSantaUsersOutput { users { attendee { pendingName } } }
        }
      }
    `;

    it('should not succeed when not authenticated', async () => {
      const { id } = await create();
      const { data } = await send(await getRequest(), mutation, { id, participants: [{ email: 'tom@test.fr' }] });

      expect(data?.['inviteSecretSantaParticipants']).toMatchObject({ __typename: 'UnauthorizedRejection' });
      await expectTable(Fixtures.SECRET_SANTA_USER_TABLE).hasNumberOfRows(2).check();
    });

    it('should add the participants', async () => {
      const { id } = await create();
      const { data } = await send(request, mutation, { id, participants: [{ email: 'tom@test.fr', name: 'Tom' }] });

      expect(data?.['inviteSecretSantaParticipants']).toEqual({
        __typename: 'AddSecretSantaUsersOutput',
        users: [{ attendee: { pendingName: 'Tom' } }],
      });
      await expectTable(Fixtures.SECRET_SANTA_USER_TABLE).hasNumberOfRows(3).check();
      await expectTable(Fixtures.EVENT_ATTENDEE_TABLE).hasNumberOfRows(3).check();
    });
  });

  describe('Invitation link', () => {
    const invitationQuery = /* GraphQL */ `
      query Invitation($token: String!) {
        secretSantaInvitation(token: $token) {
          __typename
          ... on SecretSantaInvitation { title organizerFirstName participantsCount canJoin eventDate }
        }
      }
    `;
    it('should show the invitation without an account', async () => {
      const { shareToken } = await create();
      const { data } = await send(await getRequest(), invitationQuery, { token: shareToken });

      expect(data?.['secretSantaInvitation']).toEqual({
        __typename: 'SecretSantaInvitation',
        title: 'Noël des collègues',
        organizerFirstName: 'John',
        participantsCount: 2,
        canJoin: true,
        eventDate,
      });
    });

    it('should answer not found for an unknown token', async () => {
      const { data } = await send(await getRequest(), invitationQuery, { token: 'nope' });

      expect(data?.['secretSantaInvitation']).toEqual({ __typename: 'NotFoundRejection' });
    });

    it('should not let anyone join without an account', async () => {
      const { shareToken } = await create();
      const { data } = await send(await getRequest(), joinMutation, { token: shareToken });

      expect(data?.['joinSecretSanta']).toMatchObject({ __typename: 'UnauthorizedRejection' });
      await expectTable(Fixtures.SECRET_SANTA_USER_TABLE).hasNumberOfRows(2).check();
    });

    it('should let a visitor join before the draw, and find it in their secret santas', async () => {
      const { shareToken, eventId } = await create();
      const visitor = await getRequest({ signedAs: 'ADMIN_USER' });

      const { data } = await send(visitor, joinMutation, { token: shareToken });
      expect(data?.['joinSecretSanta']).toEqual({ __typename: 'JoinSecretSantaOutput', eventId });
      await expectTable(Fixtures.SECRET_SANTA_USER_TABLE).hasNumberOfRows(3).check();

      const mine = await send(
        visitor,
        'query { mySecretSantas(filters: {}) { ... on GetSecretSantasPagedResponse { data { eventId } } } }',
        {},
      );
      expect(mine.data?.['mySecretSantas']).toEqual({ data: [{ eventId }] });
    });

    it('should add a visitor only once when they join several times at the same time', async () => {
      const { shareToken, eventId } = await create();
      const visitor = await getRequest({ signedAs: 'ADMIN_USER' });

      const answers = await Promise.all(times(4, () => send(visitor, joinMutation, { token: shareToken })));

      for (const { data } of answers) {
        expect(data?.['joinSecretSanta']).toEqual({ __typename: 'JoinSecretSantaOutput', eventId });
      }
      await expectTable(Fixtures.EVENT_ATTENDEE_TABLE).hasNumberOfRows(3).check();
      await expectTable(Fixtures.SECRET_SANTA_USER_TABLE).hasNumberOfRows(3).check();
    });

    it('should be closed after the draw', async () => {
      const { id, shareToken } = await create();
      await send(request, 'mutation S($id: SecretSantaId!) { startSecretSanta(id: $id) { __typename } }', { id });
      const visitor = await getRequest({ signedAs: 'ADMIN_USER' });

      const { data } = await send(visitor, joinMutation, { token: shareToken });

      expect(data?.['joinSecretSanta']).toEqual({
        __typename: 'BusinessRuleRejection',
        code: 'SECRET_SANTA_ALREADY_STARTED',
      });
      await expectTable(Fixtures.SECRET_SANTA_USER_TABLE).hasNumberOfRows(2).check();
    });
  });

  describe('The invitation link and the exclusions', () => {
    const readQuery = /* GraphQL */ `
      query Read($eventId: EventId!) {
        secretSanta(eventId: $eventId) { ... on SecretSanta { shareToken users { id exclusions attendee { user { id } } } } }
        event(id: $eventId) { ... on Event { secretSanta { shareToken users { exclusions } } } }
        mySecretSantas(filters: {}) {
          ... on GetSecretSantasPagedResponse { data { shareToken users { exclusions } } }
        }
      }
    `;
    const joinLinkMutation = /* GraphQL */ `
      mutation SetLink($id: SecretSantaId!, $isOpen: Boolean!) {
        setSecretSantaJoinLink(id: $id, isOpen: $isOpen) { __typename }
      }
    `;
    const removeMutation = /* GraphQL */ `
      mutation Remove($id: SecretSantaId!, $secretSantaUserId: SecretSantaUserId!) {
        deleteSecretSantaUser(id: $id, secretSantaUserId: $secretSantaUserId) { __typename }
      }
    `;
    type Read = { shareToken: string | null; users: { id: string; attendee: { user: { id: string } | null } }[] };

    const read = async (eventId: string, client = request) =>
      (await send(client, readQuery, { eventId })).data!['secretSanta'] as unknown as Read;
    const join = async (client: RequestApp, token: string | null) =>
      (await send(client, joinMutation, { token })).data?.['joinSecretSanta']?.['__typename'];

    it('should be shown to the organizer only', async () => {
      // An admin of the site may edit everything: the one who only takes part must not be one
      const organizer = await getRequest({ signedAs: 'ADMIN_USER' });
      const { id, eventId, shareToken, users } = await create({}, organizer);
      const [first, second] = users.map(user => user.id);
      await send(
        organizer,
        /* GraphQL */ `
          mutation Exclude($id: SecretSantaId!, $userId: SecretSantaUserId!, $input: UpdateSecretSantaUserInput!) {
            updateSecretSantaUser(id: $id, secretSantaUserId: $userId, input: $input) { __typename }
          }
        `,
        { id, userId: first, input: { exclusions: [second] } },
      );
      await join(request, shareToken);

      const asOrganizer = JSON.stringify((await send(organizer, readQuery, { eventId })).data);
      const asParticipant = JSON.stringify((await send(request, readQuery, { eventId })).data);

      expect(asOrganizer.split(`"shareToken":"${shareToken}"`)).toHaveLength(4);
      expect(asOrganizer.split(`"exclusions":["${second}"]`)).toHaveLength(4);
      expect(asParticipant.split('"shareToken":null')).toHaveLength(4);
      expect(asParticipant).not.toContain('"exclusions":["');
    });

    it('should not let anyone in once closed, and give another link when it reopens', async () => {
      const { id, eventId, shareToken } = await create();
      const visitor = await getRequest({ signedAs: 'ADMIN_USER' });

      await send(request, joinLinkMutation, { id, isOpen: false });

      expect((await read(eventId)).shareToken).toBeNull();
      expect(await join(visitor, shareToken)).toBe('NotFoundRejection');

      await send(request, joinLinkMutation, { id, isOpen: true });
      const reopened = await read(eventId);

      expect(reopened.shareToken).not.toBe(shareToken);
      expect(await join(visitor, shareToken)).toBe('NotFoundRejection');
      expect(await join(visitor, reopened.shareToken)).toBe('JoinSecretSantaOutput');
    });

    it('should not be closed by a participant', async () => {
      const organizer = await getRequest({ signedAs: 'ADMIN_USER' });
      const { id, eventId, shareToken } = await create({}, organizer);
      await join(request, shareToken);

      const { data } = await send(request, joinLinkMutation, { id, isOpen: false });

      expect(data?.['setSecretSantaJoinLink']).toEqual({ __typename: 'ForbiddenRejection' });
      expect((await read(eventId, organizer)).shareToken).toBe(shareToken);
    });

    it('should not bring back someone who was removed', async () => {
      const { id, eventId, shareToken } = await create();
      const visitor = await getRequest({ signedAs: 'ADMIN_USER' });
      const visitorId = await fixtures.getSignedUserId('ADMIN_USER');
      await join(visitor, shareToken);
      const joined = (await read(eventId)).users.find(({ attendee }) => attendee.user?.id === visitorId);

      const { data } = await send(request, removeMutation, { id, secretSantaUserId: joined?.id });

      expect(data?.['deleteSecretSantaUser']).toEqual({ __typename: 'VoidOutput' });
      expect((await read(eventId)).shareToken).not.toBe(shareToken);
      expect(await join(visitor, shareToken)).toBe('NotFoundRejection');
      await expectTable(Fixtures.SECRET_SANTA_USER_TABLE).hasNumberOfRows(2).check();
    });
  });

  describe('Mutations startSecretSanta and cancelSecretSanta', () => {
    const run = async (mutation: string, id: string) => {
      const query = `mutation Run($id: SecretSantaId!) { ${mutation}(id: $id) { __typename } }`;
      return (await send(request, query, { id })).data?.[mutation]?.['__typename'];
    };

    it('should make one draw, and cancel it once, when they are asked several times at the same time', async () => {
      const { id, eventId } = await create();
      await clearMails();

      const starts = await Promise.all(times(3, () => run('startSecretSanta', id)));

      expect(starts.toSorted()).toEqual(['BusinessRuleRejection', 'BusinessRuleRejection', 'VoidOutput']);
      // One email each: the organizer opens their Secret Santa, the participant without an account their own draw
      await expectMail()
        .hasNumberOfEmails(2)
        .mailTo(Fixtures.BASE_USER_EMAIL)
        .hasLink(new RegExp(`/secret-santas/${eventId}$`))
        .mailTo('lea@test.fr')
        .hasLink(/\/secret-santas\/draw\/.+$/);

      const cancellations = await Promise.all(times(3, () => run('cancelSecretSanta', id)));

      expect(cancellations).toEqual(['VoidOutput', 'VoidOutput', 'VoidOutput']);
      await expectMail().hasNumberOfEmails(4).check();
    });
  });

  describe('Query secretSantaGuestDraw', () => {
    const query = /* GraphQL */ `
      query Draw($token: String!) {
        secretSantaGuestDraw(token: $token) {
          __typename
          ... on SecretSantaGuestDraw { participantName drawnName title budget }
        }
      }
    `;

    it('should show the draw of a participant without an account', async () => {
      const { id } = await create();
      await send(request, 'mutation S($id: SecretSantaId!) { startSecretSanta(id: $id) { __typename } }', { id });
      const token = await fixtures.getRevealToken('lea@test.fr');

      const { data } = await send(await getRequest(), query, { token });

      expect(data?.['secretSantaGuestDraw']).toEqual({
        __typename: 'SecretSantaGuestDraw',
        participantName: 'Léa',
        drawnName: 'John Doe',
        title: 'Noël des collègues',
        budget: 20,
      });
    });

    it('should answer not found for an unknown token', async () => {
      const { data } = await send(await getRequest(), query, { token: 'nope' });

      expect(data?.['secretSantaGuestDraw']).toEqual({ __typename: 'NotFoundRejection' });
    });
  });

  describe('Mutation openMySecretSantaWishlist', () => {
    const mutation = /* GraphQL */ `
      mutation Open($eventId: EventId!) {
        openMySecretSantaWishlist(eventId: $eventId) {
          __typename
          ... on Wishlist { id title mode isPublic eventIds items { id } }
        }
      }
    `;

    it('should not succeed when not authenticated', async () => {
      const { eventId } = await create();
      const { data } = await send(await getRequest(), mutation, { eventId });

      expect(data?.['openMySecretSantaWishlist']).toMatchObject({ __typename: 'UnauthorizedRejection' });
    });

    it('should not give a list to someone who does not take part', async () => {
      const { eventId } = await create({ organizerParticipates: false });
      const { data } = await send(request, mutation, { eventId });

      expect(data?.['openMySecretSantaWishlist']).toMatchObject({ __typename: 'ForbiddenRejection' });
      await expectTable(Fixtures.WISHLIST_TABLE).hasNumberOfRows(0).check();
    });

    it('should create one surprise list, even when opened several times at once', async () => {
      const { eventId } = await create();
      const answers = await Promise.all([1, 2, 3].map(() => send(request, mutation, { eventId })));
      const lists = answers.map(({ data }) => data?.['openMySecretSantaWishlist'] as unknown as { id: string });

      expect(lists[0]).toMatchObject({
        __typename: 'Wishlist',
        title: 'Liste de John',
        mode: 'SURPRISE',
        isPublic: false,
        eventIds: [eventId],
        items: [],
      });
      expect(new Set(lists.map(({ id }) => id)).size).toBe(1);
      await expectTable(Fixtures.WISHLIST_TABLE).hasNumberOfRows(1).check();
    });
  });

  describe('Deleting', () => {
    it('should remove the list nobody filled with the secret santa', async () => {
      const { id, eventId } = await create();
      await send(request, 'mutation O($e: EventId!) { openMySecretSantaWishlist(eventId: $e) { __typename } }', {
        e: eventId,
      });
      await expectTable(Fixtures.WISHLIST_TABLE).hasNumberOfRows(1).check();

      await send(request, 'mutation D($id: SecretSantaId!) { deleteSecretSanta(id: $id) { __typename } }', { id });

      await expectTable(Fixtures.WISHLIST_TABLE).hasNumberOfRows(0).check();
    });

    it('should remove the container with the secret santa', async () => {
      const { id } = await create();
      const { data } = await send(
        request,
        'mutation D($id: SecretSantaId!) { deleteSecretSanta(id: $id) { __typename } }',
        { id },
      );

      expect(data?.['deleteSecretSanta']).toEqual({ __typename: 'VoidOutput' });
      await expectTable(Fixtures.SECRET_SANTA_TABLE).hasNumberOfRows(0).check();
      await expectTable(Fixtures.EVENT_TABLE).hasNumberOfRows(0).check();
    });

    it('should remove a participant from the secret santa and its container', async () => {
      const { id, users } = await create();
      const lea = users.find(user => user.attendee.pendingName === 'Léa')!;
      await send(
        request,
        `mutation D($id: SecretSantaId!, $userId: SecretSantaUserId!) {
          deleteSecretSantaUser(id: $id, secretSantaUserId: $userId) { __typename }
        }`,
        { id, userId: lea.id },
      );

      await expectTable(Fixtures.SECRET_SANTA_USER_TABLE).hasNumberOfRows(1).check();
      await expectTable(Fixtures.EVENT_ATTENDEE_TABLE).hasNumberOfRows(1).check();
    });
  });
});
