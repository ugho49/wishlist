import type { Fixtures as FixturesType } from '@wishlist/api-test-utils';

import { Fixtures, useTestApp } from '@wishlist/api-test-utils';

import { beforeEach, describe, expect, it } from 'bun:test';

const GRAPHQL_PATH = '/graphql';
const AMAZON_URL = 'https://www.amazon.fr/dp/B01';
const AMAZON_PARTNER_LINK = { url: 'https://www.amazon.fr/dp/B01?tag=wishlist-test-21', needsConsent: false };

describe('Partner links (GraphQL)', () => {
  const { getRequest, getFixtures, expectTable } = useTestApp();
  let fixtures: FixturesType;

  beforeEach(() => {
    fixtures = getFixtures();
  });

  describe('Query partnerProgram', () => {
    it('should answer without an account', async () => {
      const request = await getRequest();

      const res = await request
        .post(GRAPHQL_PATH)
        .send({ query: '{ partnerProgram { __typename hasAmazon networkShops tipUrl } }' })
        .expect(200);

      expect(res.body.data.partnerProgram).toEqual({
        __typename: 'PartnerProgram',
        hasAmazon: true,
        networkShops: [],
        tipUrl: null,
      });
    });
  });

  describe('Field Item.partnerLink', () => {
    const mutation = /* GraphQL */ `
      mutation CreateItem($input: CreateItemInput!) {
        createItem(input: $input) {
          __typename
          ... on Item {
            url
            partnerLink { url needsConsent }
          }
        }
      }
    `;

    it.each([
      { case: 'a partner shop', url: AMAZON_URL, partnerLink: AMAZON_PARTNER_LINK },
      { case: 'another shop', url: 'https://example.com/book', partnerLink: null },
    ])('should keep the url as it is for $case', async ({ url, partnerLink }) => {
      const request = await getRequest({ signedAs: 'BASE_USER' });
      const userId = await fixtures.getSignedUserId('BASE_USER');
      const wishlistId = await fixtures.insertWishlist({ eventIds: [], userId, title: 'My Wishlist' });

      const res = await request
        .post(GRAPHQL_PATH)
        .send({ query: mutation, variables: { input: { wishlistId, name: 'Un livre', url } } })
        .expect(200);

      expect(res.body.data.createItem).toEqual({ __typename: 'Item', url, partnerLink });
      await expectTable(Fixtures.ITEM_TABLE).hasNumberOfRows(1).row(0).toMatchObject({ url });
    });
  });

  describe('Field ReservedItem.partnerLink', () => {
    it('should return the partner link of a reserved gift', async () => {
      const request = await getRequest({ signedAs: 'BASE_USER' });
      const takerId = await fixtures.getSignedUserId('BASE_USER');
      const ownerId = await fixtures.insertUser({ email: 'owner@test.fr', firstname: 'Ada', lastname: 'Lovelace' });
      const { eventId } = await fixtures.insertEventWithMaintainer({
        title: 'Noël',
        eventDate: new Date(Date.now() + 7 * 24 * 3600 * 1000),
        maintainerId: ownerId,
      });
      const wishlistId = await fixtures.insertWishlist({ eventIds: [eventId], userId: ownerId, title: 'Liste' });
      await fixtures.insertItem({ wishlistId, name: 'Un livre', url: AMAZON_URL, takerId });

      const res = await request
        .post(GRAPHQL_PATH)
        .send({
          query:
            '{ myReservedItems(filters: {}) { ... on GetReservedItemsPagedResponse { data { url partnerLink { url needsConsent } } } } }',
        })
        .expect(200);

      expect(res.body.data.myReservedItems.data).toEqual([{ url: AMAZON_URL, partnerLink: AMAZON_PARTNER_LINK }]);
    });
  });

  describe('Field PublicWishlistItem.partnerLink', () => {
    it('should give the partner link to a guest without an account', async () => {
      const request = await getRequest();
      const userId = await fixtures.insertUser({ email: 'owner@test.fr', firstname: 'Ada', lastname: 'Lovelace' });
      const publicToken = crypto.randomUUID();
      const wishlistId = await fixtures.insertWishlist({ eventIds: [], userId, title: 'Naissance', publicToken });
      await fixtures.insertItem({ wishlistId, name: 'Une veilleuse', url: AMAZON_URL });

      const res = await request
        .post(GRAPHQL_PATH)
        .send({
          query: `query Public($token: String!) {
            publicWishlist(token: $token) {
              ... on PublicWishlist { items { url partnerLink { url needsConsent } } }
            }
          }`,
          variables: { token: publicToken },
        })
        .expect(200);

      expect(res.body.data.publicWishlist.items).toEqual([{ url: AMAZON_URL, partnerLink: AMAZON_PARTNER_LINK }]);
    });
  });
});
