import { Order, Product } from '../types';

export type PushPermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

export interface OrderPushSubscriptionRecord {
  endpoint: string;
  subscribedAt: string;
  mode: 'web-push' | 'service-worker-channel';
  subscriptionJson?: PushSubscriptionJSON;
}

export interface OrderNotificationItem {
  id: string;
  orderId: string;
  trackingNumber: string;
  status: Order['status'];
  previousStatus?: Order['status'];
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  deliveredViaSW: boolean;
}

const STORAGE_KEYS = {
  enabled: 'pirata_push_enabled',
  subscription: 'pirata_push_subscription',
  notifications: 'pirata_order_notifications',
} as const;

export const PUSH_BROADCAST_CHANNEL = 'pirata_order_push_channel';

export const isServiceWorkerNotificationSupported = (): boolean => {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'Notification' in window
  );
};

export const isPushManagerSupported = (): boolean => {
  return (
    isServiceWorkerNotificationSupported() &&
    'PushManager' in window
  );
};

export const getNotificationPermissionState = (): PushPermissionState => {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
};

export const getPushEnabledPreference = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEYS.enabled) === 'true';
  } catch {
    return false;
  }
};

export const setPushEnabledPreference = (enabled: boolean): void => {
  try {
    localStorage.setItem(STORAGE_KEYS.enabled, String(enabled));
  } catch {}
};

export const getStoredPushSubscription = (): OrderPushSubscriptionRecord | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.subscription);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
};

export const saveStoredPushSubscription = (
  record: OrderPushSubscriptionRecord | null
): void => {
  try {
    if (!record) {
      localStorage.removeItem(STORAGE_KEYS.subscription);
    } else {
      localStorage.setItem(STORAGE_KEYS.subscription, JSON.stringify(record));
    }
  } catch {}
};

export const getStoredOrderNotifications = (): OrderNotificationItem[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.notifications);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) =>
      item && typeof item.body === 'string'
        ? {
            ...item,
            body: item.body.replace(
              /En breve comenzamos a (?:prepararlo|preparar tu pedido)(?:\s+desde\s+Córdoba)?/gi,
              'En breve comenzamos a prepararlo'
            ),
          }
        : item
    );
  } catch {
    return [];
  }
};

export const saveOrderNotifications = (items: OrderNotificationItem[]): void => {
  try {
    localStorage.setItem(
      STORAGE_KEYS.notifications,
      JSON.stringify(items.slice(0, 30))
    );
  } catch {}
};

const urlBase64ToUint8Array = (base64String: string): Uint8Array => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
};

export const getActiveServiceWorkerRegistration =
  async (): Promise<ServiceWorkerRegistration | null> => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return null;
    }

    try {
      const existing = await navigator.serviceWorker.getRegistration('/');
      if (existing) {
        return existing;
      }

      if (!import.meta.env.PROD) {
        const reg = await navigator.serviceWorker.register('/sw-push-dev.js', {
          scope: '/',
        });
        return reg;
      }

      const ready = await Promise.race<ServiceWorkerRegistration | null>([
        navigator.serviceWorker.ready,
        new Promise((resolve) => window.setTimeout(() => resolve(null), 2500)),
      ]);
      return ready;
    } catch {
      return null;
    }
  };

export const getOrderStatusCopy = (
  orderId: string,
  trackingNumber: string,
  status: Order['status']
): { title: string; body: string } => {
  const trackText = trackingNumber ? ` (${trackingNumber})` : '';

  switch (status) {
    case 'Pendiente':
      return {
        title: `Pedido #${orderId} recibido`,
        body: `Confirmamos tu compra${trackText}. En breve comenzaremos a prepararlo.`,
      };
    case 'En preparación':
    case 'Preparando envío':
      return {
        title: `¡Estamos preparando tu pedido #${orderId}!`,
        body: `Nuestro depósito en Córdoba está embalando tus artículos${trackText}.`,
      };
    case 'Enviado':
    case 'En camino':
      return {
        title: `¡Tu pedido #${orderId} ya salió en camino!`,
        body: `Despachamos tu compra con seguimiento ${trackingNumber || 'activo'}. Tocá para ver el estado.`,
      };
    case 'Entregado':
      return {
        title: `Pedido #${orderId} entregado`,
        body: `Tu compra de El Pirata CBA figura como entregada. ¡Gracias por elegirnos!`,
      };
    case 'Cancelado':
      return {
        title: `Actualización del pedido #${orderId}`,
        body: `El estado de tu pedido pasó a Cancelado. Tocá para revisar los detalles.`,
      };
    default:
      return {
        title: `Pedido #${orderId}: ${status}`,
        body: `El estado de tu pedido cambió a "${status}"${trackText}.`,
      };
  }
};

const showViaServiceWorker = async (payload: {
  title: string;
  body: string;
  orderId: string;
  status: string;
  trackingNumber: string;
  url?: string;
}): Promise<boolean> => {
  if (!isServiceWorkerNotificationSupported()) return false;
  if (getNotificationPermissionState() !== 'granted') return false;

  const reg = await getActiveServiceWorkerRegistration();
  if (!reg) return false;

  const targetWorker = reg.active || navigator.serviceWorker.controller;
  if (targetWorker) {
    try {
      targetWorker.postMessage({
        type: 'SHOW_ORDER_STATUS_PUSH',
        payload,
      });
      return true;
    } catch {
      // Fall through to reg.showNotification
    }
  }

  try {
    const options: NotificationOptions & {
      renotify?: boolean;
      vibrate?: number[];
      actions?: Array<{ action: string; title: string }>;
    } = {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: payload.orderId
        ? `pirata-order-${payload.orderId}`
        : `pirata-order-alert-${Date.now()}`,
      renotify: true,
      vibrate: [140, 60, 140],
      data: {
        orderId: payload.orderId,
        status: payload.status,
        trackingNumber: payload.trackingNumber,
        url:
          payload.url ||
          (payload.orderId
            ? `/?view=orders&orderId=${encodeURIComponent(payload.orderId)}`
            : '/?view=orders'),
      },
      actions: [
        { action: 'view-order', title: 'Ver pedido' },
        { action: 'dismiss', title: 'Cerrar' },
      ],
    };

    await reg.showNotification(payload.title, options);
    return true;
  } catch {
    return false;
  }
};

export interface EnablePushResult {
  ok: boolean;
  permission: PushPermissionState;
  subscription: OrderPushSubscriptionRecord | null;
  errorReason?: string;
}

export const enableOrderPushNotifications = async (
  showWelcomeNotification = true
): Promise<EnablePushResult> => {
  if (!isServiceWorkerNotificationSupported()) {
    return {
      ok: false,
      permission: 'unsupported',
      subscription: null,
      errorReason: 'Tu navegador no soporta notificaciones con Service Worker.',
    };
  }

  let permission: NotificationPermission = Notification.permission;
  if (permission !== 'granted') {
    try {
      permission = await Notification.requestPermission();
    } catch {
      return {
        ok: false,
        permission: getNotificationPermissionState(),
        subscription: null,
        errorReason: 'No se pudo solicitar permiso de notificaciones al navegador.',
      };
    }
  }

  if (permission !== 'granted') {
    setPushEnabledPreference(false);
    return {
      ok: false,
      permission,
      subscription: null,
      errorReason:
        permission === 'denied'
          ? 'Tu navegador bloqueó las notificaciones para este sitio y no volvió a mostrar el diálogo. Habilitalas desde el ícono de ajustes/candado junto a la URL y tocá "Solicitar permiso" de nuevo.'
          : 'No aceptaste el permiso de notificaciones en el aviso del navegador.',
    };
  }

  const reg = await getActiveServiceWorkerRegistration();
  let subscriptionRecord: OrderPushSubscriptionRecord = {
    endpoint: `sw://el-pirata-cba/orders/${Date.now()}`,
    subscribedAt: new Date().toISOString(),
    mode: 'service-worker-channel',
  };

  if (reg && 'pushManager' in reg) {
    try {
      const existingSub = await reg.pushManager.getSubscription();
      if (existingSub) {
        subscriptionRecord = {
          endpoint: existingSub.endpoint,
          subscribedAt: new Date().toISOString(),
          mode: 'web-push',
          subscriptionJson: existingSub.toJSON(),
        };
      } else {
        const vapidKey = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
        if (vapidKey && vapidKey.trim().length > 20) {
          const applicationServerKey = urlBase64ToUint8Array(vapidKey.trim());
          const newSub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: applicationServerKey.buffer as ArrayBuffer,
          });
          subscriptionRecord = {
            endpoint: newSub.endpoint,
            subscribedAt: new Date().toISOString(),
            mode: 'web-push',
            subscriptionJson: newSub.toJSON(),
          };
        }
      }
    } catch {
      // Keep local ServiceWorker channel subscription seamlessly when VAPID PushManager isn't available
    }
  }

  setPushEnabledPreference(true);
  saveStoredPushSubscription(subscriptionRecord);

  if (showWelcomeNotification) {
    await showViaServiceWorker({
      title: 'Alertas de pedidos activadas · El Pirata CBA',
      body: 'Te avisaremos al instante cuando tus pedidos cambien de estado.',
      orderId: '',
      status: '',
      trackingNumber: '',
      url: '/?view=orders',
    });
  }

  return {
    ok: true,
    permission: 'granted',
    subscription: subscriptionRecord,
  };
};

export const disableOrderPushNotifications = async (): Promise<void> => {
  setPushEnabledPreference(false);
  try {
    const reg = await getActiveServiceWorkerRegistration();
    if (reg && 'pushManager' in reg) {
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await sub.unsubscribe();
      }
    }
  } catch {}
  saveStoredPushSubscription(null);
};

export const broadcastPushEvent = (payload: {
  type: 'NOTIFICATION_CREATED' | 'NOTIFICATIONS_SYNC';
  item?: OrderNotificationItem;
}) => {
  if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return;
  try {
    const channel = new BroadcastChannel(PUSH_BROADCAST_CHANNEL);
    channel.postMessage(payload);
    channel.close();
  } catch {}
};

export const dispatchOrderStatusPushNotification = async (
  order: Order,
  newStatus: Order['status'],
  previousStatus?: Order['status'],
  options?: { forceEvenIfDisabled?: boolean; skipSave?: boolean }
): Promise<OrderNotificationItem> => {
  const { title, body } = getOrderStatusCopy(
    order.id,
    order.trackingNumber,
    newStatus
  );

  const canDeliverViaSW =
    getNotificationPermissionState() === 'granted' &&
    (options?.forceEvenIfDisabled || getPushEnabledPreference());

  let deliveredViaSW = false;
  if (canDeliverViaSW) {
    deliveredViaSW = await showViaServiceWorker({
      title,
      body,
      orderId: order.id,
      status: newStatus,
      trackingNumber: order.trackingNumber,
      url: `/?view=orders&orderId=${encodeURIComponent(order.id)}`,
    });
  }

  const item: OrderNotificationItem = {
    id: `notif-${order.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orderId: order.id,
    trackingNumber: order.trackingNumber,
    status: newStatus,
    previousStatus,
    title,
    body,
    createdAt: new Date().toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    read: false,
    deliveredViaSW,
  };

  if (!options?.skipSave) {
    const existing = getStoredOrderNotifications();
    const updated = [item, ...existing].slice(0, 30);
    saveOrderNotifications(updated);
    broadcastPushEvent({ type: 'NOTIFICATION_CREATED', item });
  }

  return item;
};

export const dispatchPriceDropNotification = async (
  product: Product,
  previousPrice?: number
): Promise<OrderNotificationItem> => {
  const formattedNew = new Intl.NumberFormat('es-AR').format(product.price);
  const formattedPrev =
    typeof previousPrice === 'number' && previousPrice > product.price
      ? new Intl.NumberFormat('es-AR').format(previousPrice)
      : null;

  const title = `¡Bajó el precio! ${product.title}`;
  const body = formattedPrev
    ? `Pasó de $${formattedPrev} a $${formattedNew} en tu lista de favoritos.`
    : `Ahora está a $${formattedNew} según tu alerta de precio.`;

  const canDeliverViaSW =
    getNotificationPermissionState() === 'granted' && getPushEnabledPreference();

  let deliveredViaSW = false;
  if (canDeliverViaSW) {
    deliveredViaSW = await showViaServiceWorker({
      title,
      body,
      orderId: product.id,
      status: 'Pendiente',
      trackingNumber: 'PRECIO',
      url: '/',
    });
  }

  const item: OrderNotificationItem = {
    id: `price-${product.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orderId: product.id,
    trackingNumber: 'ALERTA PRECIO',
    status: 'Pendiente',
    title,
    body,
    createdAt: new Date().toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    read: false,
    deliveredViaSW,
  };

  const existing = getStoredOrderNotifications();
  const updated = [item, ...existing].slice(0, 30);
  saveOrderNotifications(updated);
  broadcastPushEvent({ type: 'NOTIFICATION_CREATED', item });

  return item;
};
