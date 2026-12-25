// Shown when a page is opened without a network. A change of the page needs a new name here: the browsers only look for
// a new version of this file.
const OFFLINE_CACHE = 'offline-v1';
const OFFLINE_PAGE = '/offline.html';

self.addEventListener('install', event => {
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(OFFLINE_CACHE);
        await cache.add(new Request(OFFLINE_PAGE, { cache: 'reload' }));
      } catch {
        // No room left, or a network already lost: the notifications work without this page
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter(name => name !== OFFLINE_CACHE).map(name => caches.delete(name)));
      await self.clients.claim();
    })(),
  );
});

// Only the pages go through here, always from the network. The answers of the API are never cached (they are private),
// and the browser keeps the built files by itself.
self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate') {
    return;
  }

  event.respondWith(
    fetch(event.request).catch(async error => {
      const offlinePage = await caches.match(OFFLINE_PAGE);
      if (!offlinePage) throw error;
      return offlinePage;
    }),
  );
});

// Web Push: the API sends { title, body, url, tag }, encrypted for this browser.
self.addEventListener('push', event => {
  let data;

  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }

  // Safari revokes the subscription of a push that shows no notification: always show one.
  event.waitUntil(
    self.registration.showNotification(data.title || 'Wishlist', {
      body: data.body || '',
      tag: data.tag,
      icon: '/icon_192x192.png',
      badge: '/badge_96x96.png',
      data: { url: data.url || '/' },
    }),
  );
});

// Opens the page of the notification, in the app window already open when there is one.
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/', self.location.origin).href;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const open = windows.find(client => new URL(client.url).origin === self.location.origin);

      if (open) {
        await open.focus();
        if ('navigate' in open) {
          await open.navigate(url).catch(() => undefined);
        }
        return;
      }

      await self.clients.openWindow(url);
    })(),
  );
});
