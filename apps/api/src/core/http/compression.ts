import type { AdapterReply, AdapterRequest, HttpAdapter } from '@znight/http';

import { promisify } from 'node:util';
import { gzip } from 'node:zlib';

const gzipAsync = promisify(gzip);

/** Under this size, the answer fits in one packet of the network either way. */
export const MIN_COMPRESSED_BYTES = 1024;

const REFUSED_GZIP = /^gzip\s*;\s*q=0(\.0*)?$/;

const acceptsGzip = ({ headers }: AdapterRequest) =>
  (headers['accept-encoding'] ?? '')
    .split(',')
    .map(encoding => encoding.trim())
    .some(encoding => encoding.startsWith('gzip') && !REFUSED_GZIP.test(encoding));

async function compressReply(request: AdapterRequest, reply: AdapterReply): Promise<AdapterReply> {
  // Only a text the API made itself (JSON): a file is already compressed, a stream has to leave as it comes
  if (reply.text === undefined || !(reply.body instanceof Uint8Array)) return reply;
  if (reply.body.length < MIN_COMPRESSED_BYTES || reply.headers['content-encoding']) return reply;

  const vary = [reply.headers['vary'] ?? [], 'accept-encoding'].flat().join(', ');
  if (!acceptsGzip(request)) return { ...reply, headers: { ...reply.headers, vary } };

  const body = await gzipAsync(reply.body);
  return {
    status: reply.status,
    headers: { ...reply.headers, vary, 'content-encoding': 'gzip', 'content-length': String(body.length) },
    body,
  };
}

/** Compresses the answers of the routes: `HttpPlugin` has no option for it, and nothing does it in front of the API. */
export function withCompression(adapter: HttpAdapter): HttpAdapter {
  const registerRoute = adapter.registerRoute.bind(adapter);

  adapter.registerRoute = route =>
    registerRoute({ ...route, handler: async request => compressReply(request, await route.handler(request)) });

  return adapter;
}
