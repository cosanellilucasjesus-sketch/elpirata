/* Shared Service Worker Push & Notification Handlers for El Pirata CBA */
/* Loaded by both /sw-push-dev.js (dev) and Workbox /sw.js (prod via importScripts) */

function parsePushPayload(event) {
  const fallback = {
    title: 'Actualización de tu pedido · El Pirata CBA',
    body: 'El estado de tu pedido cambió. Tocá para ver el seguimiento.',
    orderId: '',
    status: '',
    trackingNumber: '',
    url: '/?view=orders',
  };

  if (!event || !event.data) {
    return fallback;
  }

  try {
    const json = event.data.json();
    return {
      title: json.title || fallback.title,
      body: json.body || fallback.body,
      orderId: json.orderId || '',
      status: json.status || '',
      trackingNumber: json.trackingNumber || '',
      url: json.url || (json.orderId ? `/?view=orders&orderId=${encodeURIComponent(json.orderId)}` : '/?view=orders'),
    };
  } catch {
    try {
      const text = event.data.text();
      return {
        ...fallback,
        body: text || fallback.body,
      };
    } catch {
      return fallback;
    }
  }
}

function showOrderNotification(payload) {
  const orderId = payload && payload.orderId ? String(payload.orderId) : '';
  const status = payload && payload.status ? String(payload.status) : '';
  const trackingNumber = payload && payload.trackingNumber ? String(payload.trackingNumber) : '';
  const title = (payload && payload.title) || 'Actualización de pedido · El Pirata CBA';
  const body =
    (payload && payload.body) ||
    'Tu pedido tuvo una actualización de estado. Tocá para ver los detalles.';
  const url =
    (payload && payload.url) ||
    (orderId ? `/?view=orders&orderId=${encodeURIComponent(orderId)}` : '/?view=orders');

  const options = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: orderId ? `pirata-order-${orderId}` : `pirata-order-alert-${Date.now()}`,
    renotify: true,
    vibrate: [140, 60, 140],
    data: {
      orderId,
      status,
      trackingNumber,
      url,
      timestamp: Date.now(),
    },
    actions: [
      { action: 'view-order', title: 'Ver pedido' },
      { action: 'dismiss', title: 'Cerrar' },
    ],
  };

  return self.registration.showNotification(title, options);
}

self.addEventListener('push', (event) => {
  const payload = parsePushPayload(event);
  event.waitUntil(showOrderNotification(payload));
});

self.addEventListener('message', (event) => {
  const data = event && event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'SHOW_ORDER_STATUS_PUSH' && data.payload) {
    event.waitUntil(showOrderNotification(data.payload));
  }
});

self.addEventListener('notificationclick', (event) => {
  const notification = event.notification;
  const action = event.action;
  const data = (notification && notification.data) || {};

  if (notification) {
    notification.close();
  }

  if (action === 'dismiss') {
    return;
  }

  const targetUrl =
    data.url ||
    (data.orderId
      ? `/?view=orders&orderId=${encodeURIComponent(data.orderId)}`
      : '/?view=orders');

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (let i = 0; i < clientList.length; i++) {
          const client = clientList[i];
          if ('focus' in client) {
            return client.focus().then((focusedClient) => {
              const receiver = focusedClient || client;
              receiver.postMessage({
                type: 'OPEN_ORDER_NOTIFICATION',
                orderId: data.orderId || '',
                status: data.status || '',
                trackingNumber: data.trackingNumber || '',
              });
              return receiver;
            });
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      })
  );
});

self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        clientList.forEach((client) => {
          client.postMessage({
            type: 'PUSH_SUBSCRIPTION_CHANGED',
          });
        });
      })
  );
});
