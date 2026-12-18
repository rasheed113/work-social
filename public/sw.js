// Activate the newest worker promptly; the app reloads only when an existing
// controller is replaced, so first-time installation does not cause a reload.
self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = { body: event.data?.text() ?? '' }; }
  const title = payload.title || 'Personal Diary';
  const options = {
    body: payload.body || 'You have a diary reminder.',
    icon: payload.icon || '/favicon.ico',
    badge: payload.badge || '/favicon.ico',
    tag: payload.tag || 'worker-diary-reminder',
    renotify: false,
    data: { url: payload.url || '/work/diary', reminderId: payload.reminderId || null },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = event.notification.data?.url || '/work/diary';
  event.waitUntil((async () => {
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clients) {
      if ('focus' in client) { await client.focus(); if ('navigate' in client) await client.navigate(target); return; }
    }
    if (self.clients.openWindow) await self.clients.openWindow(target);
  })());
});

// PWA navigation fallback. Keep push notification handlers above unchanged.
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin || request.mode !== 'navigate') return;
  event.respondWith(fetch(request).catch(() => new Response(
    '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Work Social</title><body style="font-family:Arial,sans-serif;padding:32px;color:#111827"><h2>You are offline</h2><p>Reconnect to the internet and reload Work Social.</p></body></html>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  )));
});
