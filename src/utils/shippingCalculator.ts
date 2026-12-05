import { CartItem } from '../types';
import {
  DEFAULT_SHIPPING_ZONES,
  DEFAULT_STORE_SETTINGS,
  ShippingZoneConfig,
  StoreSettings,
} from '../data/adminMockData';

export const ARGENTINA_PROVINCES: string[] = [
  'Córdoba',
  'CABA',
  'Buenos Aires',
  'Santa Fe',
  'Mendoza',
  'Tucumán',
  'Entre Ríos',
  'Salta',
  'San Luis',
  'Neuquén',
  'Río Negro',
  'Chaco',
  'Corrientes',
  'Misiones',
  'San Juan',
  'Jujuy',
  'Santiago del Estero',
  'La Pampa',
  'Chubut',
  'Catamarca',
  'La Rioja',
  'Formosa',
  'Santa Cruz',
  'Tierra del Fuego',
];

export interface ShippingQuoteResult {
  zoneId: string;
  zoneLabel: string;
  cost: number;
  originalZoneCost: number;
  isFreeShipping: boolean;
  freeReason: 'pickup' | 'threshold' | 'product-free' | 'zone-zero' | null;
  estimatedLabel: string;
  amountToFreeShipping: number;
}

export function mergeShippingZones(
  raw?: ShippingZoneConfig[] | null
): ShippingZoneConfig[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_SHIPPING_ZONES.map((z) => ({ ...z, provinces: [...z.provinces] }));
  }
  return raw
    .filter((z) => z && typeof z.id === 'string' && typeof z.name === 'string')
    .map((z) => ({
      id: z.id,
      name: z.name.trim() || 'Zona de envío',
      provinces: Array.isArray(z.provinces)
        ? z.provinces.map((p) => String(p).trim()).filter(Boolean)
        : [],
      postalCodeFrom:
        typeof z.postalCodeFrom === 'number' && Number.isFinite(z.postalCodeFrom)
          ? z.postalCodeFrom
          : undefined,
      postalCodeTo:
        typeof z.postalCodeTo === 'number' && Number.isFinite(z.postalCodeTo)
          ? z.postalCodeTo
          : undefined,
      cost: Math.max(0, Number(z.cost) || 0),
      estimatedDays: String(z.estimatedDays || '24 a 72 hs hábiles').trim(),
      enabled: z.enabled !== false,
    }));
}

export function parseNumericPostalCode(postalCode: string): number | null {
  const digits = String(postalCode || '').replace(/\D+/g, '');
  if (!digits) return null;
  const num = Number(digits.slice(0, 4));
  return Number.isFinite(num) && num > 0 ? num : null;
}

export function inferProvinceFromPostalCode(postalCode: string): string {
  const cp = parseNumericPostalCode(postalCode);
  if (!cp) return 'Córdoba';
  if (cp >= 1000 && cp <= 1499) return 'CABA';
  if ((cp >= 1500 && cp <= 1999) || (cp >= 2700 && cp <= 2999) || (cp >= 6000 && cp <= 8199)) {
    return 'Buenos Aires';
  }
  if ((cp >= 2000 && cp <= 2499) || (cp >= 3000 && cp <= 3099)) return 'Santa Fe';
  if (cp >= 3100 && cp <= 3299) return 'Entre Ríos';
  if (cp >= 3300 && cp <= 3399) return 'Misiones';
  if (cp >= 3400 && cp <= 3499) return 'Corrientes';
  if (cp >= 3500 && cp <= 3599) return 'Chaco';
  if (cp >= 3600 && cp <= 3699) return 'Formosa';
  if (cp >= 4000 && cp <= 4199) return 'Tucumán';
  if (cp >= 4200 && cp <= 4399) return 'Santiago del Estero';
  if (cp >= 4400 && cp <= 4599) return 'Salta';
  if (cp >= 4600 && cp <= 4699) return 'Jujuy';
  if (cp >= 4700 && cp <= 4799) return 'Catamarca';
  if ((cp >= 5000 && cp <= 5299) || (cp >= 5800 && cp <= 5999) || (cp >= 2500 && cp <= 2699)) {
    return 'Córdoba';
  }
  if (cp >= 5300 && cp <= 5399) return 'La Rioja';
  if (cp >= 5400 && cp <= 5499) return 'San Juan';
  if (cp >= 5500 && cp <= 5699) return 'Mendoza';
  if (cp >= 5700 && cp <= 5799) return 'San Luis';
  if (cp >= 6300 && cp <= 6399) return 'La Pampa';
  if (cp >= 8300 && cp <= 8399) return 'Neuquén';
  if (cp >= 8400 && cp <= 8599) return 'Río Negro';
  if (cp >= 9000 && cp <= 9299) return 'Chubut';
  if (cp >= 9300 && cp <= 9409) return 'Santa Cruz';
  if (cp >= 9410 && cp <= 9499) return 'Tierra del Fuego';
  return 'Córdoba';
}

export function resolveShippingZone(
  postalCode: string,
  province: string,
  storeSettings?: StoreSettings
): ShippingZoneConfig {
  const zones = mergeShippingZones(storeSettings?.shippingZones).filter(
    (z) => z.enabled !== false
  );
  const cpNum = parseNumericPostalCode(postalCode);
  const provClean = String(province || '').trim().toLowerCase();

  // 1. Exact postal code range match (takes priority e.g. Córdoba Capital 5000-5022 vs Interior)
  if (cpNum !== null) {
    const cpAndProvMatch = zones.find(
      (z) =>
        typeof z.postalCodeFrom === 'number' &&
        typeof z.postalCodeTo === 'number' &&
        cpNum >= z.postalCodeFrom &&
        cpNum <= z.postalCodeTo &&
        (z.provinces.length === 0 ||
          !provClean ||
          z.provinces.some((p) => p.toLowerCase() === provClean))
    );
    if (cpAndProvMatch) return cpAndProvMatch;

    const cpRangeOnly = zones.find(
      (z) =>
        typeof z.postalCodeFrom === 'number' &&
        typeof z.postalCodeTo === 'number' &&
        cpNum >= z.postalCodeFrom &&
        cpNum <= z.postalCodeTo
    );
    if (cpRangeOnly) return cpRangeOnly;
  }

  // 2. Province match (when no CP range filter blocks it, or fallback)
  if (provClean) {
    const provMatch = zones.find(
      (z) =>
        z.provinces.length > 0 &&
        z.provinces.some((p) => p.toLowerCase() === provClean) &&
        !(
          cpNum !== null &&
          typeof z.postalCodeFrom === 'number' &&
          typeof z.postalCodeTo === 'number' &&
          (cpNum < z.postalCodeFrom || cpNum > z.postalCodeTo)
        )
    );
    if (provMatch) return provMatch;

    const anyProvMatch = zones.find((z) =>
      z.provinces.some((p) => p.toLowerCase() === provClean)
    );
    if (anyProvMatch) return anyProvMatch;
  }

  // 3. Fallback catch-all zone (empty provinces) or standardShippingCost
  const catchAll = zones.find((z) => z.provinces.length === 0);
  if (catchAll) return catchAll;

  return {
    id: 'standard',
    name: 'Envío estándar nacional',
    provinces: [],
    cost: Math.max(
      0,
      Number(storeSettings?.standardShippingCost ?? DEFAULT_STORE_SETTINGS.standardShippingCost)
    ),
    estimatedDays: '2 a 5 días hábiles',
    enabled: true,
  };
}

export function calculateShippingQuote(params: {
  postalCode: string;
  province: string;
  deliveryType: 'domicilio' | 'punto';
  subtotal: number;
  items: CartItem[];
  storeSettings?: StoreSettings;
}): ShippingQuoteResult {
  const {
    postalCode,
    province,
    deliveryType,
    subtotal,
    items,
    storeSettings,
  } = params;

  if (deliveryType === 'punto') {
    return {
      zoneId: 'retiro-sucursal',
      zoneLabel: 'Retiro en sucursal CBA',
      cost: 0,
      originalZoneCost: 0,
      isFreeShipping: true,
      freeReason: 'pickup',
      estimatedLabel: 'Listo en 24 hs hábiles',
      amountToFreeShipping: 0,
    };
  }

  const zone = resolveShippingZone(postalCode, province, storeSettings);
  const threshold = Math.max(
    0,
    Number(storeSettings?.freeShippingThreshold ?? DEFAULT_STORE_SETTINGS.freeShippingThreshold)
  );
  const respectProductFreeShipping =
    storeSettings?.freeShippingForMarkedProducts !== false;
  const allItemsHaveFreeShipping =
    respectProductFreeShipping &&
    items.length > 0 &&
    items.every((it) => Boolean(it.product?.freeShipping));

  if (zone.cost <= 0) {
    return {
      zoneId: zone.id,
      zoneLabel: zone.name,
      cost: 0,
      originalZoneCost: 0,
      isFreeShipping: true,
      freeReason: 'zone-zero',
      estimatedLabel: zone.estimatedDays,
      amountToFreeShipping: 0,
    };
  }

  if (threshold > 0 && subtotal >= threshold) {
    return {
      zoneId: zone.id,
      zoneLabel: zone.name,
      cost: 0,
      originalZoneCost: zone.cost,
      isFreeShipping: true,
      freeReason: 'threshold',
      estimatedLabel: zone.estimatedDays,
      amountToFreeShipping: 0,
    };
  }

  if (allItemsHaveFreeShipping) {
    return {
      zoneId: zone.id,
      zoneLabel: zone.name,
      cost: 0,
      originalZoneCost: zone.cost,
      isFreeShipping: true,
      freeReason: 'product-free',
      estimatedLabel: zone.estimatedDays,
      amountToFreeShipping: 0,
    };
  }

  return {
    zoneId: zone.id,
    zoneLabel: zone.name,
    cost: zone.cost,
    originalZoneCost: zone.cost,
    isFreeShipping: false,
    freeReason: null,
    estimatedLabel: zone.estimatedDays,
    amountToFreeShipping: threshold > 0 ? Math.max(0, threshold - subtotal) : 0,
  };
}
