import type { RequestApp } from '@wishlist/api-test-utils';

import { Fixtures, useTestApp } from '@wishlist/api-test-utils';
import { FeatureFlags } from '@wishlist/common';

import { SecretSantaStatus } from '../../secret-santa/domain/secret-santa-status.enum';
import { WishlistMode } from '../../wishlist/domain/wishlist-mode.enum';

/**
 * The reservers hidden by a started Secret Santa (`hide-reserved-by-when-secret-santa-is-on`), on every operation that
 * exposes them. The rule itself is covered by the unit spec of GetAnonymousReserversUseCase.
 *
 * Scenario: the owner's list is linked to A (started Secret Santa), B (started Secret Santa) and C (none).
 * - santaA and santaB are in the draws of A and B with the owner and the viewer (BASE_USER)
 * - guestC is only invited to C
 */
describe('Anonymous reservers (GraphQL)', () => {
  const { getRequest, getFixtures, enableFeatureFlags, expectTable, runSql } = useTestApp();
  const GRAPHQL_PATH = '/graphql';

  let fixtures: Fixtures;
  let request: RequestApp;
  let viewerId: string;
  let ownerId: string;
  let santaAId: string;
  let santaBId: string;
  let guestCId: string;
  let wishlistId: string;
  let itemReservedBySantaA: string;
  let itemReservedBySantaB: string;
  let itemReservedByGuestC: string;

  const anonymousTaker = { userId: null, user: null, isAnonymous: true, takenAt: expect.any(String) };
  const visibleTaker = (userId: string) => ({
    userId,
    user: { id: userId },
    isAnonymous: false,
    takenAt: expect.any(String),
  });

  async function insertSecretSanta(params: {
    eventId: string;
    attendeeIds: string[];
    status?: SecretSantaStatus;
  }): Promise<void> {
    const secretSantaId = await fixtures.insertSecretSanta({
      eventId: params.eventId,
      status: params.status ?? SecretSantaStatus.STARTED,
    });
    for (const attendeeId of params.attendeeIds) {
      await fixtures.insertSecretSantaUser({ secretSantaId, attendeeId });
    }
  }

  async function setup(params?: { mode?: WishlistMode; secretSantaAStatus?: SecretSantaStatus }) {
    fixtures = getFixtures();
    request = await getRequest({ signedAs: 'BASE_USER' });
    viewerId = await fixtures.getSignedUserId('BASE_USER');
    ownerId = await fixtures.insertUser({ email: 'owner@test.fr', firstname: 'Olive', lastname: 'Owner' });
    santaAId = await fixtures.insertUser({ email: 'santa-a@test.fr', firstname: 'Santa', lastname: 'A' });
    santaBId = await fixtures.insertUser({ email: 'santa-b@test.fr', firstname: 'Santa', lastname: 'B' });
    guestCId = await fixtures.insertUser({ email: 'guest-c@test.fr', firstname: 'Guest', lastname: 'C' });

    const eventA = await fixtures.insertEventWithCreator({ title: 'A', creatorId: ownerId });
    const eventB = await fixtures.insertEventWithCreator({ title: 'B', creatorId: ownerId });
    const eventC = await fixtures.insertEventWithCreator({ title: 'C', creatorId: ownerId });

    const viewerInA = await fixtures.insertActiveAttendee({ eventId: eventA.eventId, userId: viewerId });
    const santaInA = await fixtures.insertActiveAttendee({ eventId: eventA.eventId, userId: santaAId });
    const viewerInB = await fixtures.insertActiveAttendee({ eventId: eventB.eventId, userId: viewerId });
    const santaInB = await fixtures.insertActiveAttendee({ eventId: eventB.eventId, userId: santaBId });
    await fixtures.insertActiveAttendee({ eventId: eventC.eventId, userId: viewerId });
    await fixtures.insertActiveAttendee({ eventId: eventC.eventId, userId: guestCId });

    await insertSecretSanta({
      eventId: eventA.eventId,
      attendeeIds: [eventA.attendeeId, viewerInA, santaInA],
      status: params?.secretSantaAStatus,
    });
    await insertSecretSanta({ eventId: eventB.eventId, attendeeIds: [eventB.attendeeId, viewerInB, santaInB] });

    wishlistId = await fixtures.insertWishlist({
      eventIds: [eventA.eventId, eventB.eventId, eventC.eventId],
      userId: ownerId,
      title: 'Liste de Olive',
      mode: params?.mode ?? WishlistMode.SURPRISE,
    });
    itemReservedBySantaA = await fixtures.insertItem({ wishlistId, name: 'Livre', takerId: santaAId });
    itemReservedBySantaB = await fixtures.insertItem({ wishlistId, name: 'Pull', takerId: santaBId });
    itemReservedByGuestC = await fixtures.insertItem({ wishlistId, name: 'Jeu', takerId: guestCId });
  }

  describe('Query wishlist (items.takers)', () => {
    const query = /* GraphQL */ `
      query Wishlist($id: WishlistId!) {
        wishlist(id: $id) {
          __typename
          ... on Wishlist {
            items {
              id
              takers {
                userId
                takenAt
                isAnonymous
                user {
                  id
                }
              }
            }
          }
        }
      }
    `;

    const takersByItem = (body: {
      data: { wishlist: { items: { id: string; takers: unknown[] }[] } };
    }): Record<string, unknown[]> => Object.fromEntries(body.data.wishlist.items.map(item => [item.id, item.takers]));

    it('should hide the reservers who are in a started draw with the owner, not the guests of the other events', async () => {
      await setup();
      enableFeatureFlags(FeatureFlags.HIDE_RESERVED_BY_WHEN_SECRET_SANTA_IS_ON);

      const res = await request
        .post(GRAPHQL_PATH)
        .send({ query, variables: { id: wishlistId } })
        .expect(200);

      expect(res.body.data.wishlist.__typename).toBe('Wishlist');
      expect(takersByItem(res.body)).toEqual({
        [itemReservedBySantaA]: [anonymousTaker],
        [itemReservedBySantaB]: [anonymousTaker],
        [itemReservedByGuestC]: [visibleTaker(guestCId)],
      });
    });

    it('should show the own reservations of the current user', async () => {
      await setup();
      await fixtures.insertItemTaker({ itemId: itemReservedBySantaA, userId: viewerId });
      enableFeatureFlags(FeatureFlags.HIDE_RESERVED_BY_WHEN_SECRET_SANTA_IS_ON);

      const res = await request
        .post(GRAPHQL_PATH)
        .send({ query, variables: { id: wishlistId } })
        .expect(200);

      expect(takersByItem(res.body)[itemReservedBySantaA]).toEqual(
        expect.arrayContaining([anonymousTaker, visibleTaker(viewerId)]),
      );
    });

    it('should show every reserver when the feature flag is off', async () => {
      await setup();

      const res = await request
        .post(GRAPHQL_PATH)
        .send({ query, variables: { id: wishlistId } })
        .expect(200);

      expect(takersByItem(res.body)).toEqual({
        [itemReservedBySantaA]: [visibleTaker(santaAId)],
        [itemReservedBySantaB]: [visibleTaker(santaBId)],
        [itemReservedByGuestC]: [visibleTaker(guestCId)],
      });
    });

    it('should show every reserver on a list in shared mode', async () => {
      await setup({ mode: WishlistMode.SHARED });
      enableFeatureFlags(FeatureFlags.HIDE_RESERVED_BY_WHEN_SECRET_SANTA_IS_ON);

      const res = await request
        .post(GRAPHQL_PATH)
        .send({ query, variables: { id: wishlistId } })
        .expect(200);

      expect(takersByItem(res.body)).toEqual({
        [itemReservedBySantaA]: [visibleTaker(santaAId)],
        [itemReservedBySantaB]: [visibleTaker(santaBId)],
        [itemReservedByGuestC]: [visibleTaker(guestCId)],
      });
    });

    it('should show the reservers of a Secret Santa not drawn yet', async () => {
      await setup({ secretSantaAStatus: SecretSantaStatus.CREATED });
      enableFeatureFlags(FeatureFlags.HIDE_RESERVED_BY_WHEN_SECRET_SANTA_IS_ON);

      const res = await request
        .post(GRAPHQL_PATH)
        .send({ query, variables: { id: wishlistId } })
        .expect(200);

      expect(takersByItem(res.body)).toEqual({
        [itemReservedBySantaA]: [visibleTaker(santaAId)],
        [itemReservedBySantaB]: [anonymousTaker],
        [itemReservedByGuestC]: [visibleTaker(guestCId)],
      });
    });
  });

  describe('Query adminWishlist (items.takers)', () => {
    const query = /* GraphQL */ `
      query AdminWishlist($id: WishlistId!) {
        adminWishlist(id: $id) {
          __typename
          ... on Wishlist {
            items {
              id
              takers {
                userId
                isAnonymous
              }
            }
          }
        }
      }
    `;

    it('should show every reserver to the admins', async () => {
      await setup();
      enableFeatureFlags(FeatureFlags.HIDE_RESERVED_BY_WHEN_SECRET_SANTA_IS_ON);
      const adminRequest = await getRequest({ signedAs: 'ADMIN_USER' });

      const res = await adminRequest
        .post(GRAPHQL_PATH)
        .send({ query, variables: { id: wishlistId } })
        .expect(200);

      expect(res.body.data.adminWishlist.__typename).toBe('Wishlist');
      const takers = res.body.data.adminWishlist.items.flatMap((item: { takers: unknown[] }) => item.takers);
      expect(takers).toEqual(
        expect.arrayContaining([
          { userId: santaAId, isAnonymous: false },
          { userId: santaBId, isAnonymous: false },
          { userId: guestCId, isAnonymous: false },
        ]),
      );
    });
  });

  describe('Mutation toggleItem', () => {
    const mutation = /* GraphQL */ `
      mutation ToggleItem($itemId: ItemId!) {
        toggleItem(itemId: $itemId) {
          __typename
          ... on ToggleItemOutput {
            takers {
              userId
              takenAt
              isAnonymous
              user {
                id
              }
            }
          }
        }
      }
    `;

    it('should return the other reservers anonymized and the current user visible', async () => {
      await setup();
      enableFeatureFlags(FeatureFlags.HIDE_RESERVED_BY_WHEN_SECRET_SANTA_IS_ON);

      const res = await request
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { itemId: itemReservedBySantaA } })
        .expect(200);

      expect(res.body.data.toggleItem.__typename).toBe('ToggleItemOutput');
      expect(res.body.data.toggleItem.takers).toEqual([anonymousTaker, visibleTaker(viewerId)]);
    });

    it('should keep a reservation made during the draw secret once the draw is cancelled', async () => {
      await setup();
      enableFeatureFlags(FeatureFlags.HIDE_RESERVED_BY_WHEN_SECRET_SANTA_IS_ON);
      const itemId = await fixtures.insertItem({ wishlistId, name: 'Vase' });
      const reserve = (client: RequestApp) =>
        client.post(GRAPHQL_PATH).send({ query: mutation, variables: { itemId } }).expect(200);

      await reserve(request);
      await runSql(`UPDATE secret_santa SET status = '${SecretSantaStatus.CREATED}'`);

      await expectTable(Fixtures.ITEM_TAKER_TABLE, { taken_at: 'ASC' })
        .hasNumberOfRows(4)
        .row(3)
        .toMatchObject({ user_id: viewerId, made_during_draw: true });

      // Another guest reads the list after the cancellation
      const guest = await getRequest({ signedAs: 'ADMIN_USER' });
      const adminId = await fixtures.getSignedUserId('ADMIN_USER');
      const { eventId } = await fixtures.insertEventWithCreator({ title: 'D', creatorId: ownerId });
      await fixtures.insertActiveAttendee({ eventId, userId: adminId });
      await runSql(`INSERT INTO event_wishlist (event_id, wishlist_id) VALUES ('${eventId}', '${wishlistId}')`);

      const res = await reserve(guest);

      expect(res.body.data.toggleItem.takers).toEqual([anonymousTaker, visibleTaker(adminId)]);
    });
  });

  describe('Query myReservedItems', () => {
    const query = /* GraphQL */ `
      query MyReservedItems($filters: MyReservedItemsFilters!) {
        myReservedItems(filters: $filters) {
          __typename
          ... on GetReservedItemsPagedResponse {
            data {
              id
              takers {
                userId
                firstName
                lastName
                pictureUrl
                takenAt
                purchasedAt
                isAnonymous
              }
            }
          }
        }
      }
    `;

    it('should anonymize the co-reservers who are in a started draw with the owner', async () => {
      await setup();
      await fixtures.insertItemTaker({ itemId: itemReservedBySantaA, userId: viewerId });
      await fixtures.insertItemTaker({ itemId: itemReservedByGuestC, userId: viewerId });
      enableFeatureFlags(FeatureFlags.HIDE_RESERVED_BY_WHEN_SECRET_SANTA_IS_ON);

      const res = await request
        .post(GRAPHQL_PATH)
        .send({ query, variables: { filters: { period: 'ALL' } } })
        .expect(200);

      expect(res.body.data.myReservedItems.__typename).toBe('GetReservedItemsPagedResponse');
      const takersByItem = Object.fromEntries(
        res.body.data.myReservedItems.data.map((item: { id: string; takers: unknown[] }) => [item.id, item.takers]),
      );
      const reserver = (userId: string, firstName: string, lastName: string) => ({
        userId,
        firstName,
        lastName,
        pictureUrl: null,
        takenAt: expect.any(String),
        purchasedAt: null,
        isAnonymous: false,
      });

      expect(takersByItem[itemReservedBySantaA]).toEqual([
        {
          userId: null,
          firstName: null,
          lastName: null,
          pictureUrl: null,
          takenAt: expect.any(String),
          purchasedAt: null,
          isAnonymous: true,
        },
        reserver(viewerId, expect.any(String), expect.any(String)),
      ]);
      expect(takersByItem[itemReservedByGuestC]).toEqual([
        reserver(guestCId, 'Guest', 'C'),
        reserver(viewerId, expect.any(String), expect.any(String)),
      ]);
    });
  });
});
