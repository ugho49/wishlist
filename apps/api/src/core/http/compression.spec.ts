import type { AdapterHandler, AdapterReply, AdapterRequest, HttpAdapter } from '@znight/http';

import { gunzipSync } from 'node:zlib';

import { MIN_COMPRESSED_BYTES, withCompression } from './compression';

const LONG_TEXT = JSON.stringify({
  items: Array.from({ length: 100 }, (_, index) => ({ name: `Souhait n° ${index}` })),
});

const textReply = (text: string, headers: AdapterReply['headers'] = {}): AdapterReply => {
  const body = new TextEncoder().encode(text);
  return { status: 200, headers: { 'content-length': String(body.length), ...headers }, body, text };
};

describe('withCompression', () => {
  const answer = (reply: AdapterReply, acceptEncoding?: string) => {
    let registered: AdapterHandler | undefined;
    const adapter = {
      registerRoute: route => {
        registered = route.handler;
      },
    } as Partial<HttpAdapter> as HttpAdapter;

    withCompression(adapter).registerRoute({
      method: 'POST',
      path: { segments: [] } as never,
      handler: () => Promise.resolve(reply),
    });

    return registered?.({
      headers: { 'accept-encoding': acceptEncoding },
    } as Partial<AdapterRequest> as AdapterRequest);
  };

  it('should compress a long answer, and give its new size', async () => {
    const reply = await answer(textReply(LONG_TEXT, { vary: 'origin' }), 'gzip, deflate, br');
    const body = reply?.body as Uint8Array;

    expect(gunzipSync(body).toString()).toBe(LONG_TEXT);
    expect(reply?.headers).toEqual({
      vary: 'origin, accept-encoding',
      'content-encoding': 'gzip',
      'content-length': String(body.length),
    });
    // The adapter sends the text in place of the body when there is one
    expect(reply?.text).toBeUndefined();
  });

  it.each([undefined, 'identity', 'br', 'gzip;q=0, br'])(
    'should not compress for a client that accepts %p',
    async accepted => {
      const reply = await answer(textReply(LONG_TEXT), accepted);

      expect(reply?.text).toBe(LONG_TEXT);
      expect(reply?.headers['content-encoding']).toBeUndefined();
      expect(reply?.headers['vary']).toBe('accept-encoding');
    },
  );

  it('should leave a short answer as it is', async () => {
    const reply = textReply('a'.repeat(MIN_COMPRESSED_BYTES - 1));

    expect(await answer(reply, 'gzip')).toBe(reply);
  });

  it('should leave files and streams as they are', async () => {
    const file: AdapterReply = { status: 200, headers: {}, body: new Uint8Array(5000) };
    const stream: AdapterReply = { status: 200, headers: {}, body: new ReadableStream(), eventStream: true };

    expect(await answer(file, 'gzip')).toBe(file);
    expect(await answer(stream, 'gzip')).toBe(stream);
  });
});
