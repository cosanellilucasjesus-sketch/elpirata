import React from 'react';
import { Palette } from 'lucide-react';
import {
  HeroBannerSettings,
  getDefaultCountdownExpirationISO,
} from '../../../config/heroBannerConfig';
import {
  PromoBannerGridConfig,
  PromoBannerItem,
  PromoBannerVariant,
  PromoGridBlockStyle,
} from '../../PromoBannerGrid';
import {
  FLASH_TIMER_COLOR_OPTIONS,
  FlashTimerColorId,
  normalizeFlashTimerColor,
} from '../../../utils/timerTheme';

export type BannerStudioSectionId =
  | 'hero-main'
  | 'hero-grid'
  | 'pirata-plus'
  | 'promo-blocks'
  | 'home-categories';

export type HeroDraftUpdater = React.Dispatch<
  React.SetStateAction<HeroBannerSettings>
>;

export type PromoDraftUpdater = React.Dispatch<
  React.SetStateAction<PromoBannerGridConfig>
>;

export interface QuickImagePoolEntry {
  src: string;
  label: string;
}

export const HERO_GRADIENT_PRESETS = [
  {
    label: 'Azul Oceánico → Naranja',
    value: 'from-[#0369A1] via-[#0284C7] to-[#EA580C]',
  },
  {
    label: 'Azul Marino → Celeste',
    value: 'from-[#0C4A6E] via-[#0369A1] to-[#0EA5E9]',
  },
  {
    label: 'Naranja Intenso → Azul',
    value: 'from-[#C2410C] via-[#EA580C] to-[#0284C7]',
  },
  {
    label: 'Pizarra Oscuro → Celeste',
    value: 'from-[#0F172A] via-[#1E293B] to-[#0284C7]',
  },
];

export const PROMO_VARIANT_OPTIONS: {
  id: PromoBannerVariant;
  label: string;
}[] = [
  { id: 'editorial-promo', label: 'Banner Editorial' },
  { id: 'video-promo', label: 'Banner con Video' },
  { id: 'flash-list', label: 'Ofertas Relámpago (x3)' },
  { id: 'product-spotlight', label: 'Producto Destacado' },
];

export const PROMO_THEME_OPTIONS: {
  id: NonNullable<PromoBannerItem['themeStyle']>;
  label: string;
  swatchClass: string;
}[] = [
  {
    id: 'warm-cream',
    label: 'Crema Cálido',
    swatchClass: 'bg-[#EAE5DC] border-[#D9D1C3]',
  },
  {
    id: 'flash-yellow',
    label: 'Amarillo Oferta',
    swatchClass: 'bg-[#FFE600] border-amber-400',
  },
  {
    id: 'sky-light',
    label: 'Celeste Suave',
    swatchClass: 'bg-[#DCEEFF] border-sky-300',
  },
  {
    id: 'orange-light',
    label: 'Naranja Suave',
    swatchClass: 'bg-[#FDE8D7] border-orange-300',
  },
  {
    id: 'dark-slate',
    label: 'Oscuro',
    swatchClass: 'bg-slate-900 border-slate-700',
  },
];

export const BLOCK_STYLE_OPTIONS: {
  id: PromoGridBlockStyle;
  label: string;
  badgeDefault: string;
}[] = [
  { id: 'flash-offers', label: 'Ofertas Relámpago', badgeDefault: 'FLASH' },
  { id: 'featured', label: 'Destacados', badgeDefault: 'DESTACADOS' },
  { id: 'curated', label: 'Colección Especial', badgeDefault: 'ESPECIAL' },
  { id: 'neutral', label: 'Limpio Neutro', badgeDefault: '' },
];

export function toDateTimeLocalValue(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromDateTimeLocalValue(localStr: string): string {
  if (!localStr) return getDefaultCountdownExpirationISO(3);
  const parsed = new Date(localStr);
  if (Number.isNaN(parsed.getTime())) return getDefaultCountdownExpirationISO(3);
  return parsed.toISOString();
}

export const SwitchToggle: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}> = ({ checked, onChange, label, description }) => (
  <div className="flex items-center justify-between gap-3">
    <div className="min-w-0">
      <span className="block text-xs font-bold text-slate-900 dark:text-slate-100">
        {label}
      </span>
      {description && (
        <span className="block text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
          {description}
        </span>
      )}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#4BA2B6] ${
        checked ? 'bg-[#4BA2B6]' : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition duration-200 ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);

export const FlashTimerColorSelector: React.FC<{
  label?: string;
  value?: FlashTimerColorId;
  defaultColor?: FlashTimerColorId;
  onChange: (color: FlashTimerColorId) => void;
  opacity?: number;
  onOpacityChange?: (opacity: number) => void;
  onApplyAll?: () => void;
  applyAllLabel?: string;
}> = ({
  label = 'Color del temporizador',
  value,
  defaultColor = 'amber',
  onChange,
  opacity,
  onOpacityChange,
  onApplyAll,
  applyAllLabel = 'Aplicar a todos',
}) => {
  const effectiveValue = normalizeFlashTimerColor(value) || defaultColor;
  const effectiveOpacity =
    typeof opacity === 'number' && Number.isFinite(opacity)
      ? Math.max(0, Math.min(100, Math.round(opacity)))
      : 100;
  return (
    <div className="space-y-1.5 pt-2 border-t border-amber-200/60 dark:border-amber-900/40">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
          <Palette className="w-3.5 h-3.5 text-[#EA580C]" />
          <span>{label}</span>
        </span>
        {onApplyAll && (
          <button
            type="button"
            onClick={onApplyAll}
            className="px-2 py-0.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {applyAllLabel}
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {FLASH_TIMER_COLOR_OPTIONS.map((opt) => {
          const isSelected = effectiveValue === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              aria-pressed={isSelected}
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                isSelected
                  ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <span
                className={`w-3 h-3 rounded-full border shrink-0 ${opt.swatchClass}`}
              />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
      {onOpacityChange && (
        <div className="flex items-center gap-2 pt-1">
          <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300 shrink-0">
            Transparencia:
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={effectiveOpacity}
            aria-label={`Transparencia de ${label}`}
            onChange={(e) => onOpacityChange(Number(e.target.value))}
            className="flex-1 h-1.5 accent-[#EA580C] cursor-pointer"
          />
          <span className="text-[10px] font-bold tabular-nums text-slate-700 dark:text-slate-200 w-8 text-right">
            {effectiveOpacity}%
          </span>
        </div>
      )}
    </div>
  );
};
