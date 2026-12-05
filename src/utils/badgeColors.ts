import type { CSSProperties } from 'react';

export interface BadgeColorPreset {
  hex: string;
  label: string;
}

export const OFFER_BADGE_COLOR_PRESETS: BadgeColorPreset[] = [
  { hex: '#FFE600', label: 'Amarillo Flash' },
  { hex: '#EA580C', label: 'Naranja Córdoba' },
  { hex: '#16A34A', label: 'Verde Descuento' },
  { hex: '#0284C7', label: 'Celeste Pirata' },
  { hex: '#DC2626', label: 'Rojo Oferta' },
  { hex: '#7C3AED', label: 'Violeta Promo' },
  { hex: '#DB2777', label: 'Magenta' },
  { hex: '#0F172A', label: 'Negro Pizarra' },
];

export const FREE_SHIPPING_COLOR_PRESETS: BadgeColorPreset[] = [
  { hex: '#0284C7', label: 'Celeste Pirata' },
  { hex: '#059669', label: 'Verde Envío' },
  { hex: '#EA580C', label: 'Naranja Express' },
  { hex: '#1D4ED8', label: 'Azul Intenso' },
  { hex: '#7C3AED', label: 'Violeta' },
  { hex: '#D97706', label: 'Ámbar' },
  { hex: '#DC2626', label: 'Rojo' },
  { hex: '#0F172A', label: 'Oscuro' },
];

function toHexByte(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
}

export function sanitizeHexColor(raw?: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  if (trimmed.toLowerCase() === 'transparent') {
    return '#00000000';
  }

  const shortMatch = /^#([0-9a-fA-F]{3})$/.exec(trimmed);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }

  const shortAlphaMatch = /^#([0-9a-fA-F]{4})$/.exec(trimmed);
  if (shortAlphaMatch) {
    const [r, g, b, a] = shortAlphaMatch[1].split('');
    const alphaPair = `${a}${a}`.toUpperCase();
    const base = `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
    return alphaPair === 'FF' ? base : `${base}${alphaPair}`;
  }

  const fullMatch = /^#([0-9a-fA-F]{6})$/.exec(trimmed);
  if (fullMatch) {
    return `#${fullMatch[1].toUpperCase()}`;
  }

  const fullAlphaMatch = /^#([0-9a-fA-F]{8})$/.exec(trimmed);
  if (fullAlphaMatch) {
    const upper = fullAlphaMatch[1].toUpperCase();
    return upper.endsWith('FF') ? `#${upper.slice(0, 6)}` : `#${upper}`;
  }

  const rgbaMatch =
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*([0-9]*\.?[0-9]+))?\s*\)$/i.exec(
      trimmed
    );
  if (rgbaMatch) {
    const r = toHexByte(Number(rgbaMatch[1]));
    const g = toHexByte(Number(rgbaMatch[2]));
    const b = toHexByte(Number(rgbaMatch[3]));
    const alphaFloat =
      rgbaMatch[4] !== undefined ? Math.max(0, Math.min(1, Number(rgbaMatch[4]))) : 1;
    const alphaByte = toHexByte(alphaFloat * 255);
    return alphaByte === 'FF' ? `#${r}${g}${b}` : `#${r}${g}${b}${alphaByte}`;
  }

  return undefined;
}

export function hexToRgba(hex: string): { r: number; g: number; b: number; a: number } | null {
  const clean = sanitizeHexColor(hex);
  if (!clean) return null;
  const r = parseInt(clean.slice(1, 3), 16);
  const g = parseInt(clean.slice(3, 5), 16);
  const b = parseInt(clean.slice(5, 7), 16);
  const a = clean.length === 9 ? parseInt(clean.slice(7, 9), 16) / 255 : 1;
  return { r, g, b, a };
}

export function splitColorAndAlpha(
  raw?: unknown,
  fallbackHex = '#0284C7'
): { hex: string; opacity: number } {
  const safeFallback = sanitizeHexColor(fallbackHex)?.slice(0, 7) || '#0284C7';
  const clean = sanitizeHexColor(raw);
  if (!clean) {
    return { hex: safeFallback, opacity: 100 };
  }
  const baseHex = clean.slice(0, 7);
  if (clean.length === 9) {
    const alphaByte = parseInt(clean.slice(7, 9), 16);
    const opacity = Math.max(0, Math.min(100, Math.round((alphaByte / 255) * 100)));
    return { hex: baseHex, opacity };
  }
  return { hex: baseHex, opacity: 100 };
}

export function composeHexWithAlpha(rawHex: string, opacityPercent: number): string {
  const { hex } = splitColorAndAlpha(rawHex, '#0284C7');
  const clamped = Math.max(0, Math.min(100, Math.round(opacityPercent)));
  if (clamped >= 100) return hex;
  const alphaByte = toHexByte((clamped / 100) * 255);
  return `${hex}${alphaByte}`;
}

export function toColorWithOpacity(rawColor: string, opacityFactor01: number): string {
  const rgba = hexToRgba(rawColor);
  if (!rgba) return rawColor;
  const finalAlpha = Math.max(0, Math.min(1, rgba.a * opacityFactor01));
  return `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${Number(finalAlpha.toFixed(2))})`;
}

export function getRelativeLuminance(hex: string): number {
  const rgb = hexToRgba(hex);
  if (!rgb) return 0;
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

export function getContrastTextColor(hex: string): '#0F172A' | '#FFFFFF' {
  const lum = getRelativeLuminance(hex);
  return lum > 0.42 ? '#0F172A' : '#FFFFFF';
}

export function isVeryLightColor(hex: string): boolean {
  return getRelativeLuminance(hex) > 0.65;
}

export function getSolidBadgeStyle(rawHex?: string): CSSProperties | undefined {
  const hex = sanitizeHexColor(rawHex);
  if (!hex) return undefined;
  const rgba = hexToRgba(hex);
  const alpha = rgba ? rgba.a : 1;
  const fg = getContrastTextColor(hex);
  return {
    backgroundColor: hex,
    color: fg,
    borderColor:
      fg === '#0F172A'
        ? 'rgba(15, 23, 42, 0.22)'
        : alpha < 1
          ? 'rgba(255, 255, 255, 0.35)'
          : hex,
  };
}

export function getShippingLabelStyle(rawHex?: string): {
  style?: CSSProperties;
  isLightPill: boolean;
} {
  const hex = sanitizeHexColor(rawHex);
  if (!hex) return { style: undefined, isLightPill: false };
  const rgba = hexToRgba(hex);
  const alpha = rgba ? rgba.a : 1;
  if (isVeryLightColor(hex) && alpha >= 0.4) {
    return {
      isLightPill: true,
      style: {
        backgroundColor: hex,
        color: '#0F172A',
        borderColor: 'rgba(15, 23, 42, 0.2)',
      },
    };
  }
  return {
    isLightPill: false,
    style: { color: hex },
  };
}
