// Installability requires a fetch handler. This one only forwards navigations
// to the network: authenticated API calls and hashed assets are never cached.
self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate') {
    return;
  }

  event.respondWith(fetch(event.request));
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
