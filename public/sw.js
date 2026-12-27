/* FritShield MobileMan WAN Wake-Up Service Worker (Stage 2)
 * Receives strictly generic lock-screen-safe Web Push wake-up signals
 * (no hostnames, IPs, or commands) and opens the WAN tab to pull the
 * Ed25519-signed Host snapshot.
 */
self.addEventListener('push', (event) => {
  let payload = {
    title: 'FritShield Alert',
    body: 'New security update available. Open MobileMan WAN tab to view signed report.',
  };
  try {
    if (event.data) {
      const parsed = event.data.json();
      if (parsed && typeof parsed.title === 'string') payload.title = parsed.title;
      if (parsed && typeof parsed.body === 'string') payload.body = parsed.body;
    }
  } catch (_err) {
    // Keep generic fallback payload
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      tag: 'fritshield-wan-alert',
      renotify: true,
      data: { action: 'open_wan_tab' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow('/?tab=wan');
      return undefined;
    })
  );
});
