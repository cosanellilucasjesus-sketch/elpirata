import { useState, useEffect, useCallback, useRef } from 'react';
import { Order } from '../types';
import {
  PushPermissionState,
  OrderPushSubscriptionRecord,
  OrderNotificationItem,
  PUSH_BROADCAST_CHANNEL,
  isServiceWorkerNotificationSupported,
  isPushManagerSupported,
  getNotificationPermissionState,
  getPushEnabledPreference,
  getStoredPushSubscription,
  getStoredOrderNotifications,
  saveOrderNotifications,
  enableOrderPushNotifications,
  disableOrderPushNotifications,
  dispatchOrderStatusPushNotification,
  broadcastPushEvent,
} from '../services/pushNotifications';

interface UseOrderPushOptions {
  onOpenOrderFromNotification?: (orderId: string) => void;
}

export function useOrderPushNotifications(options?: UseOrderPushOptions) {
  const onOpenOrderRef = useRef(options?.onOpenOrderFromNotification);
  onOpenOrderRef.current = options?.onOpenOrderFromNotification;

  const [isSupported] = useState<boolean>(() =>
    isServiceWorkerNotificationSupported()
  );
  const [hasPushManager] = useState<boolean>(() => isPushManagerSupported());
  const [permission, setPermission] = useState<PushPermissionState>(() =>
    getNotificationPermissionState()
  );
  const [isEnabled, setIsEnabled] = useState<boolean>(() => {
    const perm = getNotificationPermissionState();
    return perm === 'granted' && getPushEnabledPreference();
  });
  const [subscription, setSubscription] =
    useState<OrderPushSubscriptionRecord | null>(() =>
      getStoredPushSubscription()
    );
  const [notifications, setNotifications] = useState<OrderNotificationItem[]>(() =>
    getStoredOrderNotifications()
  );
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  const syncFromStorage = useCallback(() => {
    const nextPerm = getNotificationPermissionState();
    setPermission(nextPerm);
    setIsEnabled(nextPerm === 'granted' && getPushEnabledPreference());
    setSubscription(getStoredPushSubscription());
    setNotifications(getStoredOrderNotifications());
    if (nextPerm === 'granted') {
      setLastError(null);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleStorage = (e: StorageEvent) => {
      if (
        !e.key ||
        e.key === 'pirata_order_notifications' ||
        e.key === 'pirata_push_enabled' ||
        e.key === 'pirata_push_subscription'
      ) {
        syncFromStorage();
      }
    };

    window.addEventListener('storage', handleStorage);

    let channel: BroadcastChannel | null = null;
    if ('BroadcastChannel' in window) {
      try {
        channel = new BroadcastChannel(PUSH_BROADCAST_CHANNEL);
        channel.onmessage = () => {
          syncFromStorage();
        };
      } catch {}
    }

    const handleSwMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'OPEN_ORDER_NOTIFICATION') {
        onOpenOrderRef.current?.(String(data.orderId || ''));
      }
      if (data.type === 'PUSH_SUBSCRIPTION_CHANGED') {
        syncFromStorage();
      }
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    const handleWindowFocus = () => {
      const currentPerm = getNotificationPermissionState();
      setPermission(currentPerm);
      setIsEnabled(currentPerm === 'granted' && getPushEnabledPreference());
      if (currentPerm === 'granted') {
        setLastError(null);
      }
    };
    window.addEventListener('focus', handleWindowFocus);

    let cancelled = false;
    let permissionStatus: PermissionStatus | null = null;
    const handlePermissionChange = () => {
      const nextPerm = getNotificationPermissionState();
      setPermission(nextPerm);
      setIsEnabled(nextPerm === 'granted' && getPushEnabledPreference());
      if (nextPerm === 'granted') {
        setLastError(null);
      }
    };

    if ('permissions' in navigator && typeof navigator.permissions.query === 'function') {
      navigator.permissions
        .query({ name: 'notifications' as PermissionName })
        .then((status) => {
          if (cancelled) return;
          permissionStatus = status;
          permissionStatus.addEventListener('change', handlePermissionChange);
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleWindowFocus);
      if (channel) channel.close();
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
      if (permissionStatus) {
        permissionStatus.removeEventListener('change', handlePermissionChange);
      }
    };
  }, [syncFromStorage]);

  const enableNotifications = useCallback(async (showWelcome = true) => {
    setIsSubscribing(true);
    setLastError(null);
    try {
      const res = await enableOrderPushNotifications(showWelcome);
      setPermission(res.permission);
      setIsEnabled(res.ok);
      setSubscription(res.subscription);
      if (!res.ok && res.errorReason) {
        setLastError(res.errorReason);
      }
      return res;
    } finally {
      setIsSubscribing(false);
    }
  }, []);

  const disableNotifications = useCallback(async () => {
    await disableOrderPushNotifications();
    setIsEnabled(false);
    setSubscription(null);
  }, []);

  const notifyOrderStatus = useCallback(
    async (
      order: Order,
      newStatus: Order['status'],
      previousStatus?: Order['status'],
      forceEvenIfDisabled = false
    ) => {
      const item = await dispatchOrderStatusPushNotification(
        order,
        newStatus,
        previousStatus,
        { forceEvenIfDisabled }
      );
      setNotifications(getStoredOrderNotifications());
      return item;
    },
    []
  );

  const markAllAsRead = useCallback(() => {
    const next = getStoredOrderNotifications().map((n) => ({ ...n, read: true }));
    saveOrderNotifications(next);
    setNotifications(next);
    broadcastPushEvent({ type: 'NOTIFICATIONS_SYNC' });
  }, []);

  const markAsRead = useCallback((notificationId: string) => {
    const next = getStoredOrderNotifications().map((n) =>
      n.id === notificationId ? { ...n, read: true } : n
    );
    saveOrderNotifications(next);
    setNotifications(next);
    broadcastPushEvent({ type: 'NOTIFICATIONS_SYNC' });
  }, []);

  const dismissNotification = useCallback((notificationId: string) => {
    const next = getStoredOrderNotifications().filter(
      (n) => n.id !== notificationId
    );
    saveOrderNotifications(next);
    setNotifications(next);
    broadcastPushEvent({ type: 'NOTIFICATIONS_SYNC' });
  }, []);

  const clearNotifications = useCallback(() => {
    saveOrderNotifications([]);
    setNotifications([]);
    broadcastPushEvent({ type: 'NOTIFICATIONS_SYNC' });
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return {
    isSupported,
    hasPushManager,
    permission,
    isEnabled,
    isSubscribing,
    subscription,
    notifications,
    unreadCount,
    lastError,
    enableNotifications,
    disableNotifications,
    notifyOrderStatus,
    markAllAsRead,
    markAsRead,
    dismissNotification,
    clearNotifications,
    refreshStatus: syncFromStorage,
  };
}
