
/* LIN CHAT - Notificaciones Web Push */
'use strict';

self.addEventListener('install', event => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', event => {
  let data = {};

  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {
      body: event.data ? event.data.text() : 'Tienes un mensaje nuevo.'
    };
  }

  const title = data.title || 'LIN CHAT';

  const options = {
    body: data.body || 'Tienes un mensaje nuevo.',
    tag: data.tag || 'lin-chat-message',
    renotify: true,
    vibrate: [180, 90, 180],
    data: {
      url: data.url || '/Reproductor/lin-chat/',
      conversationId: data.conversationId || ''
    }
  };

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    });

    const appVisible = windows.some(
      client => client.visibilityState === 'visible'
    );

    if (appVisible) return;

    await self.registration.showNotification(title, options);
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();

  const target = new URL(
    event.notification.data?.url || '/Reproductor/lin-chat/',
    self.location.origin
  ).href;

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    });

    for (const client of windows) {
      if ('focus' in client) {
        await client.focus();

        if ('navigate' in client && client.url !== target) {
          await client.navigate(target);
        }

        return;
      }
    }

    if (self.clients.openWindow) {
      await self.clients.openWindow(target);
    }
  })());
});
