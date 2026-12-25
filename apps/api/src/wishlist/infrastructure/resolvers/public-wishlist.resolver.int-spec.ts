import type { RequestApp } from '@wishlist/api-test-utils';

import { Fixtures, useTestApp } from '@wishlist/api-test-utils';
import { times } from 'lodash';

type Result = { __typename: string; publicToken?: string; code?: string };

describe('PublicWishlistResolver (GraphQL)', () => {
  const { getRequest, getFixtures, expectTable, runSql } = useTestApp();
  const token = 'a-public-token';
  let fixtures: Fixtures;
  let visitor: RequestApp;
  let owner: RequestApp;
  let guest: RequestApp;
  let ownerId: string;
  let guestId: string;

  const send = async (client: RequestApp, query: string, variables: Record<string, unknown>) => {
    const res = await client.post('/graphql').send({ query, variables }).expect(200);
    return res.body as { data: Record<string, Result> };
  };

  const publicWishlistQuery = /* GraphQL */ `
    query PublicWishlist($token: String!) {
      publicWishlist(token: $token) {
        __typename
        ... on PublicWishlist {
          title
          occasion
          occasionDate
          ownerNames
          managedWishlistId
          reservationsHidden
          items { id name isReserved isReservedByMe }
        }
      }
    }
  `;

  const reserveMutation = /* GraphQL */ `
    mutation Reserve($token: String!, $itemId: ItemId!, $reserved: Boolean!) {
      setPublicItemReservation(token: $token, itemId: $itemId, reserved: $reserved) {
        __typename
        ... on PublicWishlistItem { id isReserved isReservedByMe }
        ... on BusinessRuleRejection { code }
      }
    }
  `;

  const createMutation = /* GraphQL */ `
    mutation Create($input: CreatePublicWishlistInput!) {
      createPublicWishlist(input: $input) {
        __typename
        ... on Wishlist { id title isPublic publicToken occasion occasionDate mode }
        ... on ValidationRejection { errors { field } }
      }
    }
  `;

  const setPublicMutation = /* GraphQL */ `
    mutation SetPublic($id: WishlistId!, $isPublic: Boolean!) {
      setWishlistPublic(id: $id, isPublic: $isPublic) {
        __typename
        ... on Wishlist { isPublic publicToken }
      }
    }
  `;

  const givenPublicList = async () => {
    const wishlistId = await fixtures.insertWishlist({
      eventIds: [],
      userId: ownerId,
      title: 'Léa & Tom',
      publicToken: token,
    });
    const itemId = await fixtures.insertItem({ wishlistId, name: 'Une cocotte' });
    return { wishlistId, itemId };
  };

  beforeEach(async () => {
    fixtures = getFixtures();
    visitor = await getRequest();
    owner = await getRequest({ signedAs: 'BASE_USER' });
    guest = await getRequest({ signedAs: 'ADMIN_USER' });
    ownerId = await fixtures.getSignedUserId('BASE_USER');
    guestId = await fixtures.getSignedUserId('ADMIN_USER');
  });

  describe('Query publicWishlist', () => {
    it('should not tell a visitor what is reserved on a list in surprise mode, only a signed in guest', async () => {
      const { itemId } = await givenPublicList();
      await fixtures.insertItemTaker({ itemId, userId: guestId });

      const asVisitor = await send(visitor, publicWishlistQuery, { token });
      const asGuest = await send(guest, publicWishlistQuery, { token });

      expect(asVisitor.data['publicWishlist']).toMatchObject({
        reservationsHidden: true,
        items: [{ id: itemId, isReserved: false }],
      });
      expect(asGuest.data['publicWishlist']).toMatchObject({
        reservationsHidden: false,
        items: [{ id: itemId, isReserved: true }],
      });
    });

    it('should show the list to a visitor without an account', async () => {
      const { itemId } = await givenPublicList();

      const { data } = await send(visitor, publicWishlistQuery, { token });

      expect(data['publicWishlist']).toMatchObject({
        __typename: 'PublicWishlist',
        title: 'Léa & Tom',
        managedWishlistId: null,
        items: [{ id: itemId, name: 'Une cocotte', isReserved: false }],
      });
    });

    it('should not find a list which went back to private', async () => {
      const { wishlistId } = await givenPublicList();
      await send(owner, setPublicMutation, { id: wishlistId, isPublic: false });

      const { data } = await send(visitor, publicWishlistQuery, { token });

      expect(data['publicWishlist']?.__typename).toBe('NotFoundRejection');
    });

    it('should recognize the owner', async () => {
      const { wishlistId } = await givenPublicList();

      const { data } = await send(owner, publicWishlistQuery, { token });

      expect(data['publicWishlist']).toMatchObject({ managedWishlistId: wishlistId, reservationsHidden: true });
    });
  });

  describe('Mutation createPublicWishlist', () => {
    it('should create a list without an event, readable at once by its link', async () => {
      const { data } = await send(owner, createMutation, {
        input: { title: 'Bienvenue bébé', occasion: 'BIRTH', occasionDate: '2027-03-01', mode: 'SHARED' },
      });

      const created = data['createPublicWishlist'];
      expect(created).toMatchObject({ isPublic: true, occasion: 'BIRTH', occasionDate: '2027-03-01' });
      await expectTable(Fixtures.EVENT_WISHLIST_TABLE).hasNumberOfRows(0);

      const read = await send(visitor, publicWishlistQuery, { token: created?.publicToken });
      expect(read.data['publicWishlist']).toMatchObject({ title: 'Bienvenue bébé', occasionDate: '2027-03-01' });
    });

    it('should reject a wrong date', async () => {
      const { data } = await send(owner, createMutation, {
        input: { title: 'Bébé', occasion: 'BIRTH', occasionDate: '01/03/2027', mode: 'SHARED' },
      });

      expect(data['createPublicWishlist']?.__typename).toBe('ValidationRejection');
    });

    it('should need an account', async () => {
      const { data } = await send(visitor, createMutation, {
        input: { title: 'Bébé', occasion: 'BIRTH', mode: 'SHARED' },
      });

      expect(data['createPublicWishlist']?.__typename).toBe('UnauthorizedRejection');
    });
  });

  describe('Mutation setWishlistPublic', () => {
    it('should give the same link again when the list reopens', async () => {
      const { wishlistId } = await givenPublicList();

      const closed = await send(owner, setPublicMutation, { id: wishlistId, isPublic: false });
      const reopened = await send(owner, setPublicMutation, { id: wishlistId, isPublic: true });

      expect(closed.data['setWishlistPublic']).toMatchObject({ isPublic: false, publicToken: null });
      expect(reopened.data['setWishlistPublic']).toMatchObject({ isPublic: true, publicToken: token });
    });
  });

  describe('Mutation renewPublicWishlistLink', () => {
    const renewMutation = /* GraphQL */ `
      mutation Renew($id: WishlistId!) {
        renewPublicWishlistLink(id: $id) {
          __typename
          ... on Wishlist { isPublic publicToken }
        }
      }
    `;

    it('should open the list with the new link only, for good', async () => {
      const { wishlistId } = await givenPublicList();

      const renewed = await send(owner, renewMutation, { id: wishlistId });
      await send(owner, setPublicMutation, { id: wishlistId, isPublic: false });
      const reopened = await send(owner, setPublicMutation, { id: wishlistId, isPublic: true });

      const newToken = renewed.data['renewPublicWishlistLink']?.publicToken;
      expect(newToken).not.toBe(token);
      expect(reopened.data['setWishlistPublic']).toMatchObject({ isPublic: true, publicToken: newToken });
      const read = async (link: unknown) =>
        (await send(visitor, publicWishlistQuery, { token: link })).data['publicWishlist']?.__typename;
      expect(await read(newToken)).toBe('PublicWishlist');
      expect(await read(token)).toBe('NotFoundRejection');
    });

    it('should be for the managers of the list', async () => {
      const wishlistId = await fixtures.insertWishlist({
        eventIds: [],
        userId: guestId,
        title: 'Noé',
        publicToken: token,
      });

      const asOther = await send(owner, renewMutation, { id: wishlistId });
      const asVisitor = await send(visitor, renewMutation, { id: wishlistId });

      expect(asOther.data['renewPublicWishlistLink']?.__typename).toBe('ForbiddenRejection');
      expect(asVisitor.data['renewPublicWishlistLink']?.__typename).toBe('UnauthorizedRejection');
    });
  });

  describe('Mutation setPublicItemReservation', () => {
    it('should reserve once, and give the item back', async () => {
      const { itemId } = await givenPublicList();

      for (const reserved of [true, true]) {
        const { data } = await send(guest, reserveMutation, { token, itemId, reserved });
        expect(data['setPublicItemReservation']).toMatchObject({ isReserved: true, isReservedByMe: true });
      }
      await expectTable(Fixtures.ITEM_TAKER_TABLE).hasNumberOfRows(1).row(0).toMatchObject({ user_id: guestId });

      await send(guest, reserveMutation, { token, itemId, reserved: false });
      await expectTable(Fixtures.ITEM_TAKER_TABLE).hasNumberOfRows(0);
    });

    it('should reject an item reserved by someone else', async () => {
      const { itemId } = await givenPublicList();
      const otherId = await fixtures.insertUser({ email: 'other@test.fr', firstname: 'Other', lastname: 'GUEST' });
      await fixtures.insertItemTaker({ itemId, userId: otherId });

      const { data } = await send(guest, reserveMutation, { token, itemId, reserved: true });

      expect(data['setPublicItemReservation']).toMatchObject({ code: 'ITEM_ALREADY_RESERVED' });
    });

    it('should give each item to one guest only when two ask for it at the same time', async () => {
      const { wishlistId } = await givenPublicList();
      const otherGuest = await getRequest({ signedAs: 'SUPERADMIN_USER' });
      const itemIds = await Promise.all(
        times(5, index => fixtures.insertItem({ wishlistId, name: `Cadeau ${index}` })),
      );

      const answers = await Promise.all(
        itemIds.flatMap(itemId =>
          [guest, otherGuest].map(client => send(client, reserveMutation, { token, itemId, reserved: true })),
        ),
      );

      const refused = answers.filter(({ data }) => data['setPublicItemReservation']?.code === 'ITEM_ALREADY_RESERVED');
      expect(refused).toHaveLength(itemIds.length);
      await expectTable(Fixtures.ITEM_TAKER_TABLE).hasNumberOfRows(itemIds.length);
    });

    it('should need a verified email, and stop at 10 items for each person', async () => {
      const { itemId, wishlistId } = await givenPublicList();
      await runSql(`UPDATE "user" SET email_verified_at = NULL WHERE id = '${guestId}'`);
      const unverified = await send(guest, reserveMutation, { token, itemId, reserved: true });
      expect(unverified.data['setPublicItemReservation']).toMatchObject({ code: 'EMAIL_NOT_VERIFIED' });

      await runSql(`UPDATE "user" SET email_verified_at = now() WHERE id = '${guestId}'`);
      const itemIds = await Promise.all(
        Array.from({ length: 12 }, (_, index) => fixtures.insertItem({ wishlistId, name: `Souhait ${index}` })),
      );
      // All at once, as a script would
      const answers = await Promise.all(
        itemIds.map(id => send(guest, reserveMutation, { token, itemId: id, reserved: true })),
      );

      expect(
        answers.filter(({ data }) => data['setPublicItemReservation']?.__typename === 'PublicWishlistItem'),
      ).toHaveLength(10);
      await expectTable(Fixtures.ITEM_TAKER_TABLE).hasNumberOfRows(10);
    });

    it('should need an account', async () => {
      const { itemId } = await givenPublicList();

      const { data } = await send(visitor, reserveMutation, { token, itemId, reserved: true });

      expect(data['setPublicItemReservation']?.__typename).toBe('UnauthorizedRejection');
    });
  });
});
