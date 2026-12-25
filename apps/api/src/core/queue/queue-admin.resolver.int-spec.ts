import { useTestApp } from '@wishlist/api-test-utils';

describe('QueueAdminResolver (GraphQL)', () => {
  const { getRequest } = useTestApp();

  const query = /* GraphQL */ `
    query AdminQueues {
      adminQueues {
        __typename
        ... on AdminQueues { dashboardUrl }
      }
    }
  `;

  it.each([
    ['ADMIN_USER', { __typename: 'AdminQueues', dashboardUrl: 'http://queues.test:3000' }],
    ['BASE_USER', { __typename: 'ForbiddenRejection' }],
  ] as const)('should give the address of the dashboard to admins only: %s', async (signedAs, expected) => {
    const request = await getRequest({ signedAs });

    const res = await request.post('/graphql').send({ query }).expect(200);

    expect(res.body.data.adminQueues).toEqual(expected);
  });
});
