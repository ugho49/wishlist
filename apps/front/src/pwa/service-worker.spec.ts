import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const PUBLIC_DIR = join(import.meta.dirname, '../../public');
const SOURCE = readFileSync(join(PUBLIC_DIR, 'sw.js'), 'utf8');

type FakeEvent = { waitUntil: (work: Promise<unknown>) => void; respondWith?: (answer: Promise<Response>) => void };

/** Runs `public/sw.js`, which the browser loads by itself, with a network that can be cut. */
function startServiceWorker() {
  const listeners = new Map<string, (event: FakeEvent) => void>();
  const stored = new Map<string, Response>();
  let online = true;

  const network = vi.fn((request: { url: string }) =>
    online ? Promise.resolve(new Response(`network ${request.url}`)) : Promise.reject(new TypeError('Failed to fetch')),
  );
  const caches = {
    open: () =>
      Promise.resolve({
        add: async (request: { url: string }) => {
          await network(request);
          stored.set(request.url, new Response('offline page'));
        },
      }),
    match: (url: string) => Promise.resolve(stored.get(url)),
    keys: () => Promise.resolve([]),
  };
  const self = {
    addEventListener: (type: string, listener: (event: FakeEvent) => void) => listeners.set(type, listener),
    skipWaiting: vi.fn(() => Promise.resolve()),
    clients: { claim: () => Promise.resolve() },
  };
  class FakeRequest {
    constructor(readonly url: string) {}
  }

  new Function('self', 'caches', 'fetch', 'Request', SOURCE)(self, caches, network, FakeRequest);

  const dispatch = async (type: string, event: object = {}) => {
    const pending: Promise<unknown>[] = [];
    let answer: Promise<Response> | undefined;
    listeners.get(type)?.({
      ...event,
      waitUntil: work => {
        pending.push(work);
      },
      respondWith: response => {
        answer = response;
      },
    });
    await Promise.all(pending);
    return answer;
  };

  return {
    self,
    install: () => dispatch('install'),
    open: (url: string, mode = 'navigate') => dispatch('fetch', { request: { url, mode } }),
    cutNetwork: () => {
      online = false;
    },
  };
}

describe('Service worker', () => {
  it('should open the pages from the network', async () => {
    const worker = startServiceWorker();
    await worker.install();

    const page = await worker.open('/events');

    expect(await page?.text()).toBe('network /events');
  });

  it('should show the offline page without a network', async () => {
    const worker = startServiceWorker();
    await worker.install();
    worker.cutNetwork();

    const page = await worker.open('/events');

    expect(await page?.text()).toBe('offline page');
  });

  it('should leave the files and the API to the browser', async () => {
    const worker = startServiceWorker();
    await worker.install();

    expect(await worker.open('https://api.wishlistapp.fr/graphql', 'cors')).toBeUndefined();
  });

  it('should still start when the offline page cannot be stored', async () => {
    const worker = startServiceWorker();
    worker.cutNetwork();
    await worker.install();

    expect(worker.self.skipWaiting).toHaveBeenCalled();
    await expect(worker.open('/events')).rejects.toThrow('Failed to fetch');
  });
});

describe('Offline page', () => {
  const html = readFileSync(join(PUBLIC_DIR, 'offline.html'), 'utf8');

  it('should hold no script, which the security policy would refuse', () => {
    expect(html).not.toContain('<script');
    expect(html).not.toMatch(/\son\w+=/);
  });
});
