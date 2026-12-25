import type { RequestApp } from '@wishlist/api-test-utils';

import { Fixtures, useTestApp } from '@wishlist/api-test-utils';
import { uuid } from '@wishlist/common';
import { DateTime } from 'luxon';

import { WishlistMode } from '../../../wishlist/domain/wishlist-mode.enum';

const byText = (left: string, right: string) => left.localeCompare(right);

describe('EventResolver (GraphQL)', () => {
  const { getRequest, getFixtures, runSql } = useTestApp();
  let fixtures: Fixtures;
  let request: RequestApp;
  let currentUserId: string;

  beforeEach(async () => {
    fixtures = getFixtures();
    request = await getRequest({ signedAs: 'BASE_USER' });
    currentUserId = await fixtures.getSignedUserId('BASE_USER');
  });

  describe('Query event', () => {
    const query = /* GraphQL */ `
      query GetEventById($id: EventId!) {
        event(id: $id) {
          __typename
          ... on Event {
            id
            title
            description
            eventDate
            wishlistIds
            attendees {
              id
            }
            createdAt
            updatedAt
          }
          ... on NotFoundRejection {
            message
          }
          ... on UnauthorizedRejection {
            message
          }
          ... on ForbiddenRejection {
            message
          }
        }
      }
    `;

    it('should not succeed when not authenticated', async () => {
      const unauthRequest = await getRequest();
      const { eventId } = await fixtures.insertEventWithMaintainer({
        title: 'My event',
        maintainerId: currentUserId,
      });

      const res = await unauthRequest
        .post('/graphql')
        .send({ query, variables: { id: eventId } })
        .expect(200);

      expect(res.body.data?.event?.__typename).not.toBe('Event');
    });

    it('should return the event when user is a participant', async () => {
      const eventDate = DateTime.now().plus({ days: 30 }).toJSDate();
      const { eventId } = await fixtures.insertEventWithMaintainer({
        title: 'Christmas',
        description: 'A nice event',
        eventDate,
        maintainerId: currentUserId,
      });

      const res = await request
        .post('/graphql')
        .send({ query, variables: { id: eventId } })
        .expect(200);

      expect(res.body.data.event).toMatchObject({
        __typename: 'Event',
        id: eventId,
        title: 'Christmas',
        description: 'A nice event',
        eventDate: expect.any(String),
      });
      expect(res.body.data.event.attendees).toHaveLength(1);
      expect(res.body.data.event.createdAt).toEqual(expect.any(String));
      expect(res.body.data.event.updatedAt).toEqual(expect.any(String));
    });

    it('should return NotFoundRejection when event does not exist', async () => {
      const res = await request
        .post('/graphql')
        .send({ query, variables: { id: uuid() } })
        .expect(200);

      expect(res.body.data.event).toMatchObject({
        __typename: 'NotFoundRejection',
      });
    });

    it('should return NotFoundRejection when the link of the page was cut', async () => {
      const res = await request
        .post('/graphql')
        .send({ query, variables: { id: uuid().slice(0, 20) } })
        .expect(200);

      expect(res.body.data.event).toMatchObject({ __typename: 'NotFoundRejection' });
    });

    it('should return NotFoundRejection when user is not part of the event', async () => {
      const otherUserId = await fixtures.insertUser({
        email: 'other@test.fr',
        firstname: 'Other',
        lastname: 'User',
      });
      const { eventId } = await fixtures.insertEventWithMaintainer({
        title: 'Private event',
        maintainerId: otherUserId,
      });

      const res = await request
        .post('/graphql')
        .send({ query, variables: { id: eventId } })
        .expect(200);

      expect(res.body.data.event).toMatchObject({
        __typename: 'NotFoundRejection',
      });
    });

    describe('nested field resolvers', () => {
      const nestedQuery = /* GraphQL */ `
        query GetEventByIdNested($id: EventId!) {
          event(id: $id) {
            __typename
            ... on Event {
              id
              wishlists {
                id
                title
                description
              }
              attendees {
                id
                role
                user {
                  id
                  email
                  firstName
                  lastName
                }
              }
            }
          }
        }
      `;

      it('should resolve nested wishlists, attendees and attendee.user', async () => {
        const eventDate = DateTime.now().plus({ days: 30 }).toJSDate();
        const { eventId, attendeeId } = await fixtures.insertEventWithMaintainer({
          title: 'Event with relations',
          eventDate,
          maintainerId: currentUserId,
        });

        const { userId: secondUserId, attendeeId: secondAttendeeId } =
          await fixtures.insertUserAndAddItToEventAsAttendee({
            email: 'guest@test.fr',
            firstname: 'Guest',
            lastname: 'Person',
            eventId,
          });

        const wishlistId = await fixtures.insertWishlist({
          eventIds: [eventId],
          userId: currentUserId,
          title: 'My wishlist',
          description: 'Wishlist description',
          mode: WishlistMode.SHARED,
        });

        const res = await request
          .post('/graphql')
          .send({ query: nestedQuery, variables: { id: eventId } })
          .expect(200);

        const event = res.body.data.event;
        expect(event.__typename).toBe('Event');
        expect(event.id).toBe(eventId);

        expect(event.wishlists).toHaveLength(1);
        expect(event.wishlists[0]).toMatchObject({
          id: wishlistId,
          title: 'My wishlist',
          description: 'Wishlist description',
        });

        expect(event.attendees).toHaveLength(2);
        const attendeeIds = event.attendees.map((a: { id: string }) => a.id);
        expect(attendeeIds).toEqual(expect.arrayContaining([attendeeId, secondAttendeeId]));

        const maintainerAttendee = event.attendees.find((a: { id: string }) => a.id === attendeeId);
        expect(maintainerAttendee).toMatchObject({
          role: 'CREATOR',
          user: {
            id: currentUserId,
            email: Fixtures.BASE_USER_EMAIL,
          },
        });

        const guestAttendee = event.attendees.find((a: { id: string }) => a.id === secondAttendeeId);
        expect(guestAttendee).toMatchObject({
          role: 'PARTICIPANT',
          user: {
            id: secondUserId,
            email: 'guest@test.fr',
            firstName: 'Guest',
            lastName: 'Person',
          },
        });
      });

      it('should show the emails of the others to the organizers only', async () => {
        const { eventId } = await fixtures.insertEventWithMaintainer({
          title: 'Event',
          maintainerId: await fixtures.insertUser({ email: 'owner@test.fr', firstname: 'Event', lastname: 'Owner' }),
        });
        await fixtures.insertPendingAttendee({ eventId, tempUserEmail: 'guest@test.fr' });
        const attendeeId = await fixtures.insertActiveAttendee({ eventId, userId: currentUserId });

        const readEmails = async () => {
          const emailsQuery = /* GraphQL */ `
            query GetEmails($id: EventId!) {
              event(id: $id) { ... on Event { attendees { status pendingEmail user { firstName email } } } }
            }
          `;
          const res = await request
            .post('/graphql')
            .send({ query: emailsQuery, variables: { id: eventId } })
            .expect(200);
          const attendees: {
            status: string;
            pendingEmail: string | null;
            user: { firstName: string; email: string | null } | null;
          }[] = res.body.data.event.attendees;
          return Object.fromEntries(
            attendees.map(({ status, pendingEmail, user }) => [user?.firstName ?? status, user?.email ?? pendingEmail]),
          );
        };

        expect(await readEmails()).toEqual({ Event: null, INVITED: null, John: Fixtures.BASE_USER_EMAIL });

        await runSql(`UPDATE ${Fixtures.EVENT_ATTENDEE_TABLE} SET role = 'admin' WHERE id = '${attendeeId}'`);
        expect(await readEmails()).toEqual({
          Event: 'owner@test.fr',
          INVITED: 'guest@test.fr',
          John: Fixtures.BASE_USER_EMAIL,
        });
      });

      it('should resolve empty arrays when event has no wishlists', async () => {
        const { eventId } = await fixtures.insertEventWithMaintainer({
          title: 'Empty event',
          maintainerId: currentUserId,
        });

        const res = await request
          .post('/graphql')
          .send({ query: nestedQuery, variables: { id: eventId } })
          .expect(200);

        const event = res.body.data.event;
        expect(event.__typename).toBe('Event');
        expect(event.wishlists).toEqual([]);
        expect(event.attendees).toHaveLength(1);
      });
    });
  });

  describe('Field Event.attendeesWithoutWishlist', () => {
    const query = /* GraphQL */ `
      query GetEventAttendeesWithoutWishlist($id: EventId!) {
        event(id: $id) {
          __typename
          ... on Event {
            attendeesWithoutWishlist {
              id
              pendingEmail
              lastRemindedAt
              canBeReminded
            }
          }
        }
      }
    `;

    it('should list the attendees who manage no list with a wish of their own', async () => {
      const { eventId, attendeeId: maintainerAttendeeId } = await fixtures.insertEventWithMaintainer({
        title: 'Christmas',
        maintainerId: currentUserId,
      });
      const { userId: ownerId } = await fixtures.insertUserAndAddItToEventAsAttendee({
        eventId,
        email: 'owner@test.fr',
        firstname: 'Owner',
        lastname: 'Filled',
      });
      const { userId: coOwnerId } = await fixtures.insertUserAndAddItToEventAsAttendee({
        eventId,
        email: 'co-owner@test.fr',
        firstname: 'Co',
        lastname: 'Owner',
      });
      const { userId: emptyListUserId, attendeeId: emptyListAttendeeId } =
        await fixtures.insertUserAndAddItToEventAsAttendee({
          eventId,
          email: 'empty@test.fr',
          firstname: 'Empty',
          lastname: 'List',
        });
      const { userId: suggestedOnlyUserId, attendeeId: suggestedOnlyAttendeeId } =
        await fixtures.insertUserAndAddItToEventAsAttendee({
          eventId,
          email: 'suggested@test.fr',
          firstname: 'Suggested',
          lastname: 'Only',
        });
      const pendingAttendeeId = await fixtures.insertPendingAttendee({ eventId, tempUserEmail: 'pending@test.fr' });

      const filledWishlistId = await fixtures.insertWishlist({
        eventIds: [eventId],
        userId: ownerId,
        title: 'Filled',
        mode: WishlistMode.SHARED,
        coOwnerId,
      });
      await fixtures.insertItem({ wishlistId: filledWishlistId, name: 'Book' });
      await fixtures.insertWishlist({ eventIds: [eventId], userId: emptyListUserId, title: 'Empty' });
      const suggestedOnlyWishlistId = await fixtures.insertWishlist({
        eventIds: [eventId],
        userId: suggestedOnlyUserId,
        title: 'Suggested only',
      });
      await fixtures.insertItem({ wishlistId: suggestedOnlyWishlistId, name: 'Idea', isSuggested: true });
      const otherEventId = await fixtures.insertEvent({
        title: 'Other',
        eventDate: DateTime.now().plus({ days: 10 }).toJSDate(),
      });
      const otherEventWishlistId = await fixtures.insertWishlist({
        eventIds: [otherEventId],
        userId: currentUserId,
        title: 'Other event',
      });
      await fixtures.insertItem({ wishlistId: otherEventWishlistId, name: 'Bike' });

      const res = await request
        .post('/graphql')
        .send({ query, variables: { id: eventId } })
        .expect(200);

      expect(res.body.data.event.__typename).toBe('Event');
      const attendees = res.body.data.event.attendeesWithoutWishlist as Array<{
        id: string;
        pendingEmail: string | null;
        lastRemindedAt: string | null;
        canBeReminded: boolean;
      }>;
      expect(attendees.map(attendee => attendee.id).toSorted(byText)).toEqual(
        [maintainerAttendeeId, emptyListAttendeeId, suggestedOnlyAttendeeId, pendingAttendeeId].toSorted(byText),
      );
      expect(attendees).toContainEqual({
        id: pendingAttendeeId,
        pendingEmail: 'pending@test.fr',
        lastRemindedAt: null,
        canBeReminded: true,
      });
    });
  });

  describe('Field Event.myRole', () => {
    const query = /* GraphQL */ `
      query GetMyRole($id: EventId!) {
        event(id: $id) {
          __typename
          ... on Event {
            myRole
          }
        }
      }
    `;

    it('should give the role of the current user, and none to an admin of the site who does not attend', async () => {
      const organizerId = await fixtures.insertUser({ email: 'orga@test.fr', firstname: 'Orga', lastname: 'Test' });
      const { eventId } = await fixtures.insertEventWithMaintainer({ title: 'Noël', maintainerId: organizerId });
      await fixtures.insertActiveAttendee({ eventId, userId: currentUserId });
      const adminRequest = await getRequest({ signedAs: 'ADMIN_USER' });

      const asGuest = await request.post('/graphql').send({ query, variables: { id: eventId } });
      const asAdmin = await adminRequest.post('/graphql').send({ query, variables: { id: eventId } });

      expect(asGuest.body.data.event).toEqual({ __typename: 'Event', myRole: 'PARTICIPANT' });
      expect(asAdmin.body.data.event).toEqual({ __typename: 'Event', myRole: null });
    });
  });

  describe('Query events', () => {
    const query = /* GraphQL */ `
      query GetMyEvents($filters: EventPaginationFilters!) {
        events(filters: $filters) {
          __typename
          ... on GetEventsPagedResponse {
            data {
              id
              title
            }
            pagination {
              totalPages
              totalElements
              pageNumber
              pageSize
            }
          }
          ... on UnauthorizedRejection {
            message
          }
        }
      }
    `;

    it('should not succeed when not authenticated', async () => {
      const unauthRequest = await getRequest();

      const res = await unauthRequest
        .post('/graphql')
        .send({ query, variables: { filters: {} } })
        .expect(200);

      expect(res.body.data?.events?.__typename).not.toBe('GetEventsPagedResponse');
    });

    it('should return only events the current user participates in', async () => {
      const { eventId: myEventId } = await fixtures.insertEventWithMaintainer({
        title: 'My event',
        maintainerId: currentUserId,
      });

      const otherUserId = await fixtures.insertUser({
        email: 'other@test.fr',
        firstname: 'Other',
        lastname: 'User',
      });
      await fixtures.insertEventWithMaintainer({
        title: 'Not my event',
        maintainerId: otherUserId,
      });

      const res = await request
        .post('/graphql')
        .send({ query, variables: { filters: {} } })
        .expect(200);

      const result = res.body.data.events;
      expect(result.__typename).toBe('GetEventsPagedResponse');
      expect(result.data).toHaveLength(1);
      expect(result.data[0]).toMatchObject({ id: myEventId, title: 'My event' });
      expect(result.pagination).toMatchObject({
        totalElements: 1,
        totalPages: 1,
        pageNumber: 1,
      });
    });

    it('should paginate results using filters { page, limit }', async () => {
      for (let i = 0; i < 3; i++) {
        await fixtures.insertEventWithMaintainer({
          title: `Event ${i}`,
          eventDate: DateTime.now()
            .plus({ days: i + 1 })
            .toJSDate(),
          maintainerId: currentUserId,
        });
      }

      const firstPage = await request
        .post('/graphql')
        .send({ query, variables: { filters: { page: 1, limit: 2 } } })
        .expect(200);

      expect(firstPage.body.data.events).toMatchObject({
        __typename: 'GetEventsPagedResponse',
        pagination: {
          totalElements: 3,
          totalPages: 2,
          pageNumber: 1,
          pageSize: 2,
        },
      });
      expect(firstPage.body.data.events.data).toHaveLength(2);

      const secondPage = await request
        .post('/graphql')
        .send({ query, variables: { filters: { page: 2, limit: 2 } } })
        .expect(200);

      expect(secondPage.body.data.events).toMatchObject({
        __typename: 'GetEventsPagedResponse',
        pagination: {
          totalElements: 3,
          totalPages: 2,
          pageNumber: 2,
          pageSize: 2,
        },
      });
      expect(secondPage.body.data.events.data).toHaveLength(1);

      const firstPageIds = firstPage.body.data.events.data.map((e: { id: string }) => e.id);
      const secondPageIds = secondPage.body.data.events.data.map((e: { id: string }) => e.id);
      expect(firstPageIds).not.toEqual(expect.arrayContaining(secondPageIds));
    });

    it('should exclude past events when onlyFuture is true', async () => {
      const { eventId: futureEventId } = await fixtures.insertEventWithMaintainer({
        title: 'Future event',
        eventDate: DateTime.now().plus({ days: 10 }).toJSDate(),
        maintainerId: currentUserId,
      });
      await fixtures.insertEventWithMaintainer({
        title: 'Past event',
        eventDate: DateTime.now().minus({ days: 10 }).toJSDate(),
        maintainerId: currentUserId,
      });

      const allEvents = await request
        .post('/graphql')
        .send({ query, variables: { filters: {} } })
        .expect(200);

      expect(allEvents.body.data.events.data).toHaveLength(2);

      const futureEvents = await request
        .post('/graphql')
        .send({ query, variables: { filters: { onlyFuture: true } } })
        .expect(200);

      expect(futureEvents.body.data.events).toMatchObject({
        __typename: 'GetEventsPagedResponse',
        data: [{ id: futureEventId, title: 'Future event' }],
        pagination: { totalElements: 1, totalPages: 1, pageNumber: 1 },
      });
    });

    it('should return an empty paged response when user has no events', async () => {
      const res = await request
        .post('/graphql')
        .send({ query, variables: { filters: {} } })
        .expect(200);

      expect(res.body.data.events).toMatchObject({
        __typename: 'GetEventsPagedResponse',
        data: [],
        pagination: {
          totalElements: 0,
          totalPages: 0,
          pageNumber: 1,
        },
      });
    });
  });
});
