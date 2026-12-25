import { store } from '../store';
import { resetAuthState } from '../store/features/authSlice';
import { LS_KEYS } from './auth.service';
import { refreshSessionTokens } from './session-refresh';

function jwtWithPayload(payload: Record<string, unknown>): string {
  const encode = (value: object) =>
    btoa(JSON.stringify(value)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode(payload)}.sig`;
}

const rotatedAccessToken = jwtWithPayload({
  sub: 'user-id',
  email: 'user@test.fr',
  authorities: [],
  sid: 'session-id',
  exp: Math.floor(Date.now() / 1000) + 3600,
});

const refreshResponse = () =>
  new Response(
    JSON.stringify({
      data: {
        refreshSession: { __typename: 'LoginOutput', accessToken: rotatedAccessToken, refreshToken: 'rotated-refresh' },
      },
    }),
  );

const bodyOf = (call: unknown[] | undefined) => JSON.parse(String((call?.[1] as RequestInit | undefined)?.body));

describe('refreshSessionTokens', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    store.dispatch(resetAuthState());
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    localStorage.setItem(LS_KEYS.REFRESH_TOKEN, 'refresh-token');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should store the rotated tokens', async () => {
    fetchMock.mockResolvedValue(refreshResponse());

    await expect(refreshSessionTokens()).resolves.toBe(rotatedAccessToken);

    expect(store.getState().auth.accessToken).toBe(rotatedAccessToken);
    expect(localStorage.getItem(LS_KEYS.REFRESH_TOKEN)).toBe('rotated-refresh');
  });

  it.each(['UnauthorizedRejection', 'ValidationRejection'])('should end the session on a %s', async __typename => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ data: { refreshSession: { __typename } } })));

    await expect(refreshSessionTokens()).resolves.toBeUndefined();
  });

  it.each([
    [
      'an error of the API',
      () => new Response(JSON.stringify({ data: { refreshSession: { __typename: 'InternalErrorRejection' } } })),
    ],
    ['an answer without data', () => new Response(JSON.stringify({ errors: [{ message: 'oops' }] }))],
    ['a page of the proxy', () => new Response('<html>502</html>', { status: 502 })],
  ])('should not take %s for the end of the session', async (_, response) => {
    fetchMock.mockResolvedValue(response());

    await expect(refreshSessionTokens()).rejects.toThrow();
    expect(localStorage.getItem(LS_KEYS.REFRESH_TOKEN)).toBe('refresh-token');
  });

  it('should take the tokens that another tab has just renewed', async () => {
    localStorage.setItem(LS_KEYS.ACCESS_TOKEN, rotatedAccessToken);

    await expect(refreshSessionTokens()).resolves.toBe(rotatedAccessToken);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(store.getState().auth.accessToken).toBe(rotatedAccessToken);
    expect(localStorage.getItem(LS_KEYS.REFRESH_TOKEN)).toBe('refresh-token');
  });

  describe('when the browser has locks', () => {
    const request = vi.fn();

    beforeEach(() => {
      request.mockReset();
      vi.stubGlobal('navigator', { ...navigator, locks: { request } });
    });

    it('should refresh one tab at a time', async () => {
      request.mockImplementation((_name, _options, task: () => Promise<unknown>) => task());
      fetchMock.mockResolvedValue(refreshResponse());

      await expect(refreshSessionTokens()).resolves.toBe(rotatedAccessToken);

      expect(request).toHaveBeenCalledTimes(1);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('should refresh anyway when another tab never gives the lock back', async () => {
      request.mockRejectedValue(new DOMException('Timed out', 'TimeoutError'));
      fetchMock.mockResolvedValue(refreshResponse());

      await expect(refreshSessionTokens()).resolves.toBe(rotatedAccessToken);
    });

    it('should not send the token twice when the API cannot be reached', async () => {
      request.mockImplementation((_name, _options, task: () => Promise<unknown>) => task());
      fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

      await expect(refreshSessionTokens()).rejects.toThrow('Failed to fetch');
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  it('should not bring back a session logged out while refreshing', async () => {
    const refreshRequest = Promise.withResolvers<Response>();
    fetchMock.mockReturnValueOnce(refreshRequest.promise);
    fetchMock.mockResolvedValue(new Response('{}'));

    const refresh = refreshSessionTokens();
    store.dispatch(resetAuthState());
    refreshRequest.resolve(refreshResponse());

    await expect(refresh).resolves.toBeUndefined();
    expect(store.getState().auth.accessToken).toBeUndefined();
    expect(localStorage.getItem(LS_KEYS.REFRESH_TOKEN)).toBeNull();
    // The rotated token is revoked so the server session does not outlive the logout.
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(bodyOf(fetchMock.mock.calls[1])).toMatchObject({
      query: expect.stringContaining('logout'),
      variables: { input: { refreshToken: 'rotated-refresh' } },
    });
  });
});
