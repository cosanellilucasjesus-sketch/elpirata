import { EmailNotificationPreferences } from '../types';

export const DEFAULT_EMAIL_NOTIFICATION_PREFERENCES: EmailNotificationPreferences = {
  subscribed: false,
  frequency: 'daily',
  flashDeals: true,
  priceDrops: true,
  orderUpdates: true,
  orderConfirmation: true,
  shippingStatusUpdates: true,
  restockAlerts: false,
};

export function normalizeEmailNotificationPreferences(
  prefs?: Partial<EmailNotificationPreferences> | null
): EmailNotificationPreferences {
  const legacyOrderUpdates = prefs?.orderUpdates ?? true;
  const orderConfirmation = prefs?.orderConfirmation ?? legacyOrderUpdates;
  const shippingStatusUpdates = prefs?.shippingStatusUpdates ?? legacyOrderUpdates;

  return {
    ...DEFAULT_EMAIL_NOTIFICATION_PREFERENCES,
    ...prefs,
    orderConfirmation,
    shippingStatusUpdates,
    orderUpdates: Boolean(orderConfirmation || shippingStatusUpdates),
  };
}

export interface EmailSubscriptionResult {
  status: 'subscribed' | 'unsubscribed';
  syncedAt: string;
  message: string;
  preferences: EmailNotificationPreferences;
}

export const syncEmailSubscriptionPreferences = async (
  email: string,
  preferences: EmailNotificationPreferences
): Promise<EmailSubscriptionResult> => {
  await new Promise((resolve) => window.setTimeout(resolve, 250));

  const syncedAt = new Date().toISOString();
  const baseNormalized = normalizeEmailNotificationPreferences(preferences);
  const normalizedPrefs: EmailNotificationPreferences = {
    ...baseNormalized,
    updatedAt: syncedAt,
  };

  const activeTransactionalCount = [
    normalizedPrefs.orderConfirmation,
    normalizedPrefs.shippingStatusUpdates,
  ].filter(Boolean).length;

  const activeNewsCount = [
    normalizedPrefs.flashDeals,
    normalizedPrefs.priceDrops,
    normalizedPrefs.restockAlerts,
  ].filter(Boolean).length;

  const totalActiveCount = activeTransactionalCount + (normalizedPrefs.subscribed ? activeNewsCount : 0);

  if (!normalizedPrefs.subscribed && activeTransactionalCount === 0) {
    return {
      status: 'unsubscribed',
      syncedAt,
      message: `Todas las alertas por correo están pausadas para ${email}.`,
      preferences: normalizedPrefs,
    };
  }

  return {
    status: normalizedPrefs.subscribed ? 'subscribed' : 'unsubscribed',
    syncedAt,
    message: `Preferencias guardadas para ${email} (${totalActiveCount} ${
      totalActiveCount === 1 ? 'alerta activa' : 'alertas activas'
    }).`,
    preferences: normalizedPrefs,
  };
};
