import { isIPv6 } from 'node:net';
import { Injectable } from '@znight/core';

import { PublicAddressResolver } from './public-address.resolver';

const TIMEOUT_IN_MS = 5_000;
const MAX_REDIRECTS = 5;
/** Enough for the biggest shop pages. The rest of a longer page is not read. */
const MAX_PAGE_SIZE_IN_BYTES = 3 * 1024 * 1024;

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const HTML_MEDIA_TYPES = ['text/html', 'application/xhtml+xml'];

/**
 * Reads a web page whose address comes from a user. Use it instead of `fetch` for any such address:
 * it only reaches the public Internet, redirects included, and bounds the time and the memory a page
 * can take.
 */
@Injectable()
export class PublicPageFetcher {
  constructor(private readonly addressResolver: PublicAddressResolver) {}

  /** The HTML of the page, cut at {@link MAX_PAGE_SIZE_IN_BYTES}. Throws when it cannot be read. */
  async fetchHtml(pageUrl: string, headers: Record<string, string> = {}): Promise<string> {
    // One deadline for everything: names, redirects and body
    const signal = AbortSignal.timeout(TIMEOUT_IN_MS);
    let url = new URL(pageUrl);

    for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects++) {
      const response = await this.request(url, headers, signal);

      if (!REDIRECT_STATUSES.has(response.status)) {
        return await this.readHtml(response);
      }

      await response.body?.cancel();
      const location = response.headers.get('location');
      if (!location) throw new Error('Redirect without a location');
      url = new URL(location, url);
    }

    throw new Error('Too many redirects');
  }

  private async request(url: URL, headers: Record<string, string>, signal: AbortSignal): Promise<Response> {
    const address = await this.beforeDeadline(this.addressResolver.resolve(url), signal);

    // Connects to the address that was checked, while the server still sees the host name
    const pinnedUrl = new URL(url);
    pinnedUrl.hostname = isIPv6(address) ? `[${address}]` : address;
    pinnedUrl.username = '';
    pinnedUrl.password = '';

    return await fetch(pinnedUrl, {
      headers: { ...headers, Host: url.host },
      redirect: 'manual',
      signal,
      // Several shops can share an address (CDN): a connection opened for one must not serve another
      keepalive: false,
      tls: { serverName: url.hostname },
    });
  }

  private async readHtml(response: Response): Promise<string> {
    const mediaType = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
    if (!response.body || (mediaType && !HTML_MEDIA_TYPES.includes(mediaType))) {
      await response.body?.cancel();
      throw new Error(`Not a web page: ${mediaType ?? 'empty'}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let html = '';
    let remainingBytes = MAX_PAGE_SIZE_IN_BYTES;

    while (remainingBytes > 0) {
      const { done, value } = await reader.read();
      if (done) return html + decoder.decode();

      const chunk = value.subarray(0, remainingBytes);
      remainingBytes -= chunk.byteLength;
      html += decoder.decode(chunk, { stream: true });
    }

    await reader.cancel();
    return html;
  }

  /** `dns.lookup` takes no signal. */
  private async beforeDeadline<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
    signal.throwIfAborted();
    const { promise: aborted, reject } = Promise.withResolvers<never>();
    const onAbort = () => reject(signal.reason);
    signal.addEventListener('abort', onAbort, { once: true });

    try {
      return await Promise.race([promise, aborted]);
    } finally {
      signal.removeEventListener('abort', onAbort);
    }
  }
}
