// Activate the newest worker promptly; the app reloads only when an existing
// controller is replaced, so first-time installation does not cause a reload.
self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', event => {
  event.waitUntil((async () => {
    let payload = {};
    try { payload = event.data ? event.data.json() : {}; } catch { payload = { body: event.data?.text() ?? '' }; }
    const isIncomingCall = payload.type === 'incoming_call';
    if (isIncomingCall) {
      const openClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      if (openClients.some(client => client.focused)) return;
    }
    const options = {
      body: payload.body || 'You have a Work Social notification.',
      icon: payload.icon || (isIncomingCall ? '/icons/icon-192.svg' : '/favicon.ico'),
      // Android renders the badge as a monochrome status icon; use a dedicated
      // transparent white glyph instead of the site's black favicon.
      badge: isIncomingCall ? '/icons/notification-call.svg' : (payload.badge || '/favicon.ico'),
      // Android uses this as the notification accent where supported. The OS
      // still owns the notification surface/background color.
      color: isIncomingCall ? '#2563EB' : undefined,
      dir: 'ltr',
      lang: 'en',
      image: isIncomingCall ? (payload.icon || undefined) : undefined,
      tag: payload.tag || 'worker-diary-reminder',
      renotify: isIncomingCall,
      requireInteraction: isIncomingCall,
      silent: false,
      vibrate: isIncomingCall ? [500, 250, 500, 250, 900] : undefined,
      actions: isIncomingCall ? [
        { action: 'answer', title: 'Answer' },
        { action: 'decline', title: 'Decline' },
      ] : undefined,
      data: isIncomingCall ? {
        type: payload.type,
        answerUrl: payload.answerUrl || '/inbox',
        callId: payload.callId,
        conversationId: payload.conversationId,
        declineToken: payload.declineToken,
        actionUrl: payload.actionUrl,
        actionApiKey: payload.actionApiKey,
      } : {
        url: payload.url || '/work/diary',
        reminderId: payload.reminderId || null,
      },
    };
    await self.registration.showNotification(payload.title || (isIncomingCall ? 'Incoming call' : 'Personal Diary'), options);
  })());
});

self.addEventListener('notificationclick', event => {
  const notification = event.notification;
  const data = notification.data || {};
  const isIncomingCall = data.type === 'incoming_call';
  notification.close();

  event.waitUntil((async () => {
    if (isIncomingCall && event.action === 'decline') {
      if (!data.declineToken || !data.actionUrl) return;
      try {
        await fetch(data.actionUrl, {
          method: 'POST',
          headers: { 'content-type': 'text/plain;charset=UTF-8', ...(data.actionApiKey ? { apikey: data.actionApiKey } : {}) },
          body: JSON.stringify({ token: data.declineToken }),
        });
      } catch {
        // The one-time action token expires quickly; the caller's normal timeout remains authoritative.
      }
      return;
    }

    let target = data.url || '/work/diary';
    if (isIncomingCall) {
      const answerUrl = new URL(data.answerUrl || '/inbox', self.location.origin);
      answerUrl.searchParams.set('call_action', 'answer');
      answerUrl.searchParams.set('call_id', data.callId || '');
      target = answerUrl.pathname + answerUrl.search + answerUrl.hash;
    }

    const openClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of openClients) {
      if (new URL(client.url).origin !== self.location.origin) continue;
      if ('navigate' in client) await client.navigate(target);
      await client.focus();
      return;
    }
    if (self.clients.openWindow) await self.clients.openWindow(target);
  })());
});

// PWA navigation fallback. Retry transient navigation failures before showing
// an offline page. A single failed request does not prove that the device is offline.
async function fetchNavigationWithRetry(request) {
  const retryDelays = [250, 700];
  for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
    try {
      const response = await fetch(request.clone(), { cache: 'no-store' });
      // A server response (including HTTP errors) is not an offline condition.
      return response;
    } catch (error) {
      if (attempt === retryDelays.length) throw error;
      await new Promise(resolve => setTimeout(resolve, retryDelays[attempt]));
    }
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin || request.mode !== 'navigate') return;
  event.respondWith(fetchNavigationWithRetry(request).catch(() => new Response(
    `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#2563EB">
  <title>Work Social connection issue</title>
  <style>
    body{font-family:Arial,sans-serif;padding:32px;color:#111827;max-width:560px;margin:10vh auto;line-height:1.5}
    button{border:0;border-radius:10px;background:#2563EB;color:#fff;font-weight:600;padding:12px 18px;font-size:16px}
    p{color:#4B5563}
  </style>
</head>
<body>
  <h2>We couldn't load Work Social</h2>
  <p>The page request failed. Your internet connection may still be available. Work Social will retry automatically when the connection returns.</p>
  <button type="button" onclick="location.reload()">Try again</button>
  <script>
    let attempts = 0;
    const retry = async () => {
      if (document.visibilityState !== 'visible' || attempts >= 5) return;
      attempts += 1;
      try {
        const response = await fetch(location.href, { cache: 'no-store' });
        if (response.ok) { location.reload(); return; }
      } catch { /* Keep the fallback visible and retry without a reload loop. */ }
      setTimeout(retry, Math.min(1000 * (2 ** attempts), 10000));
    };
    window.addEventListener('online', retry);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void retry();
    });
    void retry();
  </script>
</body>
</html>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }
  )));
});
