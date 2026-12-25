import { Fixtures, useTestApp } from '@wishlist/api-test-utils';

import { CURRENT_NEWS_EDITION } from '../../domain/news-edition';

const GRAPHQL_PATH = '/graphql';

const NEWS_FIELDS = /* GraphQL */ `
  __typename
  ... on AdminNews { subject receivedCount remainingCount dailyLimit startedAt nextBatchAt }
`;

describe('NewsAdminResolver (GraphQL)', () => {
  const { getRequest, getFixtures, expectTable, expectMail, runSql } = useTestApp();

  const query = `query { adminNews { ${NEWS_FIELDS} } }`;
  const setSending = `mutation ($active: Boolean!) { adminSetNewsSending(active: $active) { ${NEWS_FIELDS} } }`;
  const sendTest = 'mutation { adminSendTestNews { __typename } }';

  it.each([
    ['adminNews', query, {}],
    ['adminSetNewsSending', setSending, { active: true }],
    ['adminSendTestNews', sendTest, {}],
  ])('should keep %s for the admins', async (field, operation, variables) => {
    const anonymous = await (await getRequest()).post(GRAPHQL_PATH).send({ query: operation, variables }).expect(200);
    expect(anonymous.body.data[field].__typename).toBe('UnauthorizedRejection');

    const request = await getRequest({ signedAs: 'BASE_USER' });
    const signedIn = await request.post(GRAPHQL_PATH).send({ query: operation, variables }).expect(200);
    expect(signedIn.body.data[field].__typename).toBe('ForbiddenRejection');

    await expectTable(Fixtures.NEWS_SENDING_TABLE).hasNumberOfRows(0);
    await expectMail().hasNumberOfEmails(0).check();
  });

  it('should start the sending, then stop it, without sending anything by itself', async () => {
    const request = await getRequest({ signedAs: 'ADMIN_USER' });
    const id = await getFixtures().insertUser({ email: 'marie@test.fr', firstname: 'Marie', lastname: 'TEST' });
    await runSql(`UPDATE "user" SET created_at = '2025-01-01' WHERE id = '${id}'`);

    const before = await request.post(GRAPHQL_PATH).send({ query }).expect(200);
    expect(before.body.data.adminNews).toEqual({
      __typename: 'AdminNews',
      subject: 'Wishlist fait peau neuve',
      receivedCount: 0,
      remainingCount: 1,
      dailyLimit: 50,
      startedAt: null,
      nextBatchAt: expect.any(String),
    });

    const started = await request
      .post(GRAPHQL_PATH)
      .send({ query: setSending, variables: { active: true } })
      .expect(200);
    expect(started.body.data.adminSetNewsSending.startedAt).toEqual(expect.any(String));
    await expectTable(Fixtures.NEWS_SENDING_TABLE)
      .hasNumberOfRows(1)
      .row(0)
      .toMatchObject({ edition: CURRENT_NEWS_EDITION.id });

    const stopped = await request
      .post(GRAPHQL_PATH)
      .send({ query: setSending, variables: { active: false } })
      .expect(200);
    expect(stopped.body.data.adminSetNewsSending.startedAt).toBeNull();
    await expectTable(Fixtures.NEWS_SENDING_TABLE).hasNumberOfRows(0);
    await expectMail().hasNumberOfEmails(0).check();
  });

  it('should send the test to the admin only, and leave them among the accounts to come', async () => {
    const request = await getRequest({ signedAs: 'ADMIN_USER' });
    await getFixtures().insertUser({ email: 'marie@test.fr', firstname: 'Marie', lastname: 'TEST' });

    const res = await request.post(GRAPHQL_PATH).send({ query: sendTest }).expect(200);

    expect(res.body.data.adminSendTestNews.__typename).toBe('VoidOutput');
    await expectMail()
      .hasNumberOfEmails(1)
      .hasReceivers([Fixtures.ADMIN_USER_EMAIL])
      .hasSubject('Wishlist fait peau neuve')
      .check();
    await expectTable(Fixtures.NEWS_RECEIPT_TABLE).hasNumberOfRows(0);
  });
});
