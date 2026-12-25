import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ConnectionError, fetchGql } from './fetcher';

vi.mock('../core/services/session-refresh', () => ({ getValidAccessToken: () => Promise.resolve('token') }));

const fetchMock = vi.fn<typeof fetch>();
const answers = (body: string) => fetchMock.mockResolvedValue(new Response(body));
const queryContext = {} as Parameters<ReturnType<typeof fetchGql>>[0];

describe('fetchGql', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it('answers the data, rejections included', async () => {
    answers('{"data":{"event":{"__typename":"NotFoundRejection"}}}');

    await expect(fetchGql('query')(queryContext)).resolves.toEqual({ event: { __typename: 'NotFoundRejection' } });
  });

  it.each([
    ['the device is offline', () => fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))],
    ['a proxy answers a page instead of the API', () => answers('<html>502</html>')],
    ['the API refuses the document', () => answers('{"errors":[{"message":"Unknown field"}]}')],
    ['the API failed to answer', () => answers('{"data":{"event":{"__typename":"InternalErrorRejection"}}}')],
  ])('throws a ConnectionError when %s', async (_case, given) => {
    given();

    await expect(fetchGql('query')(queryContext)).rejects.toBeInstanceOf(ConnectionError);
  });

  it('leaves an internal error to the mutation that got it', async () => {
    answers('{"data":{"updateEvent":{"__typename":"InternalErrorRejection"}}}');

    await expect(fetchGql('mutation')()).resolves.toEqual({ updateEvent: { __typename: 'InternalErrorRejection' } });
  });
});
