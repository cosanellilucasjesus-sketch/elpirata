import { PriceAlertPreference } from '../types';

export const PRICE_ALERTS_STORAGE_KEY = 'pirata_price_alerts';

export const computeDefaultTargetPrice = (currentPrice: number): number => {
  if (!Number.isFinite(currentPrice) || currentPrice <= 0) return 0;
  const discounted = currentPrice * 0.9;
  if (currentPrice >= 1000) {
    return Math.max(100, Math.round(discounted / 100) * 100);
  }
  return Math.max(1, Math.round(discounted));
};

export const loadPriceAlerts = (): Record<string, PriceAlertPreference> => {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(PRICE_ALERTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const sanitized: Record<string, PriceAlertPreference> = {};
    for (const [productId, value] of Object.entries(parsed)) {
      if (!value || typeof value !== 'object') continue;
      const item = value as Partial<PriceAlertPreference>;
      sanitized[productId] = {
        productId,
        enabled: Boolean(item.enabled),
        mode: item.mode === 'target-price' ? 'target-price' : 'any-drop',
        targetPrice:
          typeof item.targetPrice === 'number' && Number.isFinite(item.targetPrice) && item.targetPrice > 0
            ? Math.round(item.targetPrice)
            : 0,
        lastNotifiedPrice:
          typeof item.lastNotifiedPrice === 'number' && Number.isFinite(item.lastNotifiedPrice)
            ? item.lastNotifiedPrice
            : undefined,
        updatedAt:
          typeof item.updatedAt === 'string' && item.updatedAt
            ? item.updatedAt
            : new Date().toISOString(),
      };
    }
    return sanitized;
  } catch {
    return {};
  }
};

export const savePriceAlerts = (
  alerts: Record<string, PriceAlertPreference>
): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PRICE_ALERTS_STORAGE_KEY, JSON.stringify(alerts));
  } catch {
    // Ignore storage errors
  }
};
