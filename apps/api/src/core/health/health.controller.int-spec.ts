import { useTestApp } from '@wishlist/api-test-utils';

describe('HealthController', () => {
  const { getRequest } = useTestApp();

  it('GET /health', async () => {
    const request = await getRequest();

    await request
      .get('/health')
      .expect(200)
      .expect({
        status: 'ok',
        version: '0.0.0',
        info: {
          database: {
            status: 'up',
          },
        },
        error: {},
        details: {
          database: {
            status: 'up',
          },
        },
      });
  });

  it('should ask the browsers to stay on https, next to the other security headers', async () => {
    const request = await getRequest();

    await request
      .get('/health')
      .expect('strict-transport-security', 'max-age=31536000; includeSubDomains')
      .expect('x-content-type-options', 'nosniff')
      .expect('x-frame-options', 'DENY');
  });
});
