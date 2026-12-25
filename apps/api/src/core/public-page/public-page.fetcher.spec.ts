import type { Server } from 'bun';

import { createMock } from '../../../test-utils/mocks';
import { PublicAddressResolver } from './public-address.resolver';
import { PublicPageFetcher } from './public-page.fetcher';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, mock, spyOn } from 'bun:test';

const html = (body: BodyInit, headers: Record<string, string> = {}) =>
  new Response(body, { headers: { 'content-type': 'text/html; charset=utf-8', ...headers } });

describe('PublicPageFetcher', () => {
  const addressResolver = createMock<PublicAddressResolver>();
  const fetcher = new PublicPageFetcher(addressResolver);

  let server: Server<undefined>;
  /** The shop, whose name the mocked resolver sends to the local server. */
  let shopUrl: string;

  beforeAll(() => {
    server = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      routes: {
        '/page': request => html(`${request.headers.get('host')} ${request.headers.get('user-agent')} é`),
        '/moved': () => new Response(null, { status: 302, headers: { location: '/page' } }),
        '/elsewhere': () => new Response(null, { status: 302, headers: { location: 'http://intranet.test/' } }),
        '/loop': () => new Response(null, { status: 302, headers: { location: '/loop' } }),
        '/picture': () => new Response('x', { headers: { 'content-type': 'image/png' } }),
        '/endless': () =>
          html(new ReadableStream({ pull: controller => controller.enqueue(Buffer.alloc(1 << 20, 'a')) })),
        '/stuck': () => html(new ReadableStream({ start: controller => controller.enqueue(Buffer.from('<html>')) })),
      },
    });
    shopUrl = `http://shop.test:${server.port}`;
  });

  afterAll(() => server.stop(true));

  beforeEach(() => {
    mock.clearAllMocks();
    addressResolver.resolve.mockImplementation(url =>
      url.hostname === 'shop.test'
        ? Promise.resolve('127.0.0.1')
        : Promise.reject(new Error(`Host not allowed: ${url.hostname}`)),
    );
  });

  it('should read the page at the resolved address, with the host name and the headers', async () => {
    expect(await fetcher.fetchHtml(`${shopUrl}/page`, { 'User-Agent': 'browser' })).toBe(
      `shop.test:${server.port} browser é`,
    );
  });

  it('should follow a redirect, and check its address too', async () => {
    expect(await fetcher.fetchHtml(`${shopUrl}/moved`)).toContain('shop.test');
    expect(addressResolver.resolve.mock.calls.map(([url]) => url.href)).toEqual([
      `${shopUrl}/moved`,
      `${shopUrl}/page`,
    ]);
  });

  it('should not follow a redirect to a refused address', async () => {
    await expect(fetcher.fetchHtml(`${shopUrl}/elsewhere`)).rejects.toThrow('Host not allowed: intranet.test');
  });

  it('should give up after too many redirects', async () => {
    await expect(fetcher.fetchHtml(`${shopUrl}/loop`)).rejects.toThrow('Too many redirects');
  });

  it('should refuse a content that is not a web page', async () => {
    await expect(fetcher.fetchHtml(`${shopUrl}/picture`)).rejects.toThrow('Not a web page: image/png');
  });

  it('should cut a page that never ends', async () => {
    expect(await fetcher.fetchHtml(`${shopUrl}/endless`)).toHaveLength(3 * 1024 * 1024);
  });

  describe('when the deadline passes', () => {
    let timeout: ReturnType<typeof spyOn>;

    beforeEach(() => {
      const createSignal = AbortSignal.timeout.bind(AbortSignal);
      timeout = spyOn(AbortSignal, 'timeout').mockImplementation(() => createSignal(50));
    });

    afterEach(() => timeout.mockRestore());

    it('should stop reading a body that hangs', async () => {
      await expect(fetcher.fetchHtml(`${shopUrl}/stuck`)).rejects.toThrow('timed out');
    });

    it('should stop waiting for a name that does not resolve', async () => {
      addressResolver.resolve.mockImplementation(() => Promise.withResolvers<string>().promise);

      await expect(fetcher.fetchHtml(`${shopUrl}/page`)).rejects.toThrow('timed out');
    });
  });
});
