import React, { useEffect, useState } from 'react';
import {
  BellRing,
  ChevronRight,
  CreditCard,
  Sparkles,
  Truck,
  X,
  Zap,
} from 'lucide-react';

import { sanitizeHexColor } from '../utils/badgeColors';
import {
  BannerRedirectType,
  buildCategoryHref,
  buildProductDetailHref,
  sanitizeBannerLinkUrl,
} from '../utils/bannerLinks';
import { useStorefrontViewport } from '../utils/useStorefrontViewport';
import {
  resolvePirataPlusForDevice,
  type PirataPlusDeviceOverride,
} from '../config/responsiveBannerConfig';

export const MAX_BENEFIT_STRIPS = 4;

export interface BenefitStripItem {
  id: string;
  brandText: string;
  tagline: string;
  bgColorFrom?: string;
  bgColorMid?: string;
  bgColorTo?: string;
  textColor?: string;
  redirectType?: BannerRedirectType;
  productId?: string;
  categoryId?: string;
  linkUrl?: string;
  actionMode?: 'benefits-modal' | 'link';
}

export interface PirataPlusBannerConfig {
  enabled: boolean;
  brandText: string;
  tagline: string;
  bgColorFrom?: string;
  bgColorMid?: string;
  bgColorTo?: string;
  textColor?: string;
  redirectType?: BannerRedirectType;
  productId?: string;
  categoryId?: string;
  linkUrl?: string;
  actionMode?: 'benefits-modal' | 'link';
  /** Cantidad de franjas de beneficios a mostrar en la página principal (0 a 4) */
  homeCount?: number;
  /** Cantidad de franjas de beneficios a mostrar en la sección de categorías (0 a 4) */
  categoryCount?: number;
  /** Lista de hasta 4 franjas configurables */
  strips?: BenefitStripItem[];
  /** Ajustes independientes para vista PC */
  desktopOverride?: PirataPlusDeviceOverride;
  /** Ajustes independientes para vista Celular */
  mobileOverride?: PirataPlusDeviceOverride;
}

export const DEFAULT_BENEFIT_STRIPS: BenefitStripItem[] = [
  {
    id: 'strip-1',
    brandText: 'pirata+',
    tagline: 'Disfrutá de beneficios que se pagan solos',
    bgColorFrom: '#8B0D7A',
    bgColorMid: '#BF1178',
    bgColorTo: '#E5006F',
    textColor: '#FFFFFF',
    actionMode: 'benefits-modal',
    linkUrl: '',
  },
  {
    id: 'strip-2',
    brandText: 'envíos+',
    tagline: 'Despacho rápido desde Córdoba a todo el país con seguimiento',
    bgColorFrom: '#0369A1',
    bgColorMid: '#0284C7',
    bgColorTo: '#0EA5E9',
    textColor: '#FFFFFF',
    actionMode: 'benefits-modal',
    linkUrl: '',
  },
  {
    id: 'strip-3',
    brandText: 'cuotas+',
    tagline: 'Aprovechá cuotas sin interés en artículos seleccionados',
    bgColorFrom: '#C2410C',
    bgColorMid: '#EA580C',
    bgColorTo: '#F59E0B',
    textColor: '#FFFFFF',
    actionMode: 'benefits-modal',
    linkUrl: '',
  },
  {
    id: 'strip-4',
    brandText: 'mayorista+',
    tagline: 'Importación directa · Precios por unidad y por bulto',
    bgColorFrom: '#047857',
    bgColorMid: '#10B981',
    bgColorTo: '#22C55E',
    textColor: '#FFFFFF',
    actionMode: 'benefits-modal',
    linkUrl: '',
  },
];

export const DEFAULT_PIRATA_PLUS_CONFIG: PirataPlusBannerConfig = {
  enabled: true,
  brandText: DEFAULT_BENEFIT_STRIPS[0].brandText,
  tagline: DEFAULT_BENEFIT_STRIPS[0].tagline,
  bgColorFrom: DEFAULT_BENEFIT_STRIPS[0].bgColorFrom,
  bgColorMid: DEFAULT_BENEFIT_STRIPS[0].bgColorMid,
  bgColorTo: DEFAULT_BENEFIT_STRIPS[0].bgColorTo,
  textColor: DEFAULT_BENEFIT_STRIPS[0].textColor,
  actionMode: DEFAULT_BENEFIT_STRIPS[0].actionMode,
  linkUrl: DEFAULT_BENEFIT_STRIPS[0].linkUrl,
  homeCount: 1,
  categoryCount: 1,
  strips: DEFAULT_BENEFIT_STRIPS.map((s) => ({ ...s })),
};

export function clampBenefitStripCount(value: unknown, fallback = 1): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(0, Math.min(MAX_BENEFIT_STRIPS, Math.round(value)));
  }
  return Math.max(0, Math.min(MAX_BENEFIT_STRIPS, fallback));
}

function sanitizeStripItem(
  raw: Partial<BenefitStripItem> | null | undefined,
  fallback: BenefitStripItem
): BenefitStripItem {
  const stripType: BannerRedirectType | undefined =
    raw?.redirectType === 'product' || raw?.redirectType === 'category'
      ? raw.redirectType
      : undefined;
  const cleanProdId =
    stripType === 'category'
      ? undefined
      : typeof raw?.productId === 'string' && raw.productId.trim()
        ? raw.productId.trim().slice(0, 128)
        : undefined;
  const cleanCatId =
    typeof raw?.categoryId === 'string' && raw.categoryId.trim()
      ? raw.categoryId.trim().slice(0, 120)
      : undefined;
  const cleanLink =
    typeof raw?.linkUrl === 'string' && raw.linkUrl.trim()
      ? sanitizeBannerLinkUrl(raw.linkUrl)?.href || raw.linkUrl.trim().slice(0, 500)
      : cleanProdId
        ? buildProductDetailHref(cleanProdId)
        : stripType === 'category' && cleanCatId
          ? buildCategoryHref(cleanCatId)
          : '';
  return {
    id:
      typeof raw?.id === 'string' && raw.id.trim()
        ? raw.id.trim().slice(0, 32)
        : fallback.id,
    brandText:
      typeof raw?.brandText === 'string' && raw.brandText.trim()
        ? raw.brandText.trim().slice(0, 32)
        : fallback.brandText,
    tagline:
      typeof raw?.tagline === 'string' && raw.tagline.trim()
        ? raw.tagline.trim().slice(0, 140)
        : fallback.tagline,
    bgColorFrom: sanitizeHexColor(raw?.bgColorFrom) || fallback.bgColorFrom,
    bgColorMid: sanitizeHexColor(raw?.bgColorMid) || fallback.bgColorMid,
    bgColorTo: sanitizeHexColor(raw?.bgColorTo) || fallback.bgColorTo,
    textColor: sanitizeHexColor(raw?.textColor) || fallback.textColor,
    actionMode: raw?.actionMode === 'link' ? 'link' : 'benefits-modal',
    ...(stripType ? { redirectType: stripType } : {}),
    ...(cleanProdId ? { productId: cleanProdId } : {}),
    ...(cleanCatId ? { categoryId: cleanCatId } : {}),
    linkUrl: cleanLink,
  };
}

export function sanitizePirataPlusConfig(
  raw?: Partial<PirataPlusBannerConfig> | null
): PirataPlusBannerConfig {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_PIRATA_PLUS_CONFIG,
      strips: DEFAULT_BENEFIT_STRIPS.map((s) => ({ ...s })),
    };
  }

  const rawPrimary: Partial<BenefitStripItem> = {
    id: 'strip-1',
    brandText: raw.brandText,
    tagline: raw.tagline,
    bgColorFrom: raw.bgColorFrom,
    bgColorMid: raw.bgColorMid,
    bgColorTo: raw.bgColorTo,
    textColor: raw.textColor,
    actionMode: raw.actionMode,
    redirectType: raw.redirectType,
    productId: raw.productId,
    categoryId: raw.categoryId,
    linkUrl: raw.linkUrl,
  };

  const incomingStrips = Array.isArray(raw.strips) ? raw.strips : [];
  const primaryBase = incomingStrips[0]
    ? {
        ...incomingStrips[0],
        brandText: raw.brandText ?? incomingStrips[0].brandText,
        tagline: raw.tagline ?? incomingStrips[0].tagline,
        bgColorFrom: raw.bgColorFrom ?? incomingStrips[0].bgColorFrom,
        bgColorMid: raw.bgColorMid ?? incomingStrips[0].bgColorMid,
        bgColorTo: raw.bgColorTo ?? incomingStrips[0].bgColorTo,
        textColor: raw.textColor ?? incomingStrips[0].textColor,
        actionMode: raw.actionMode ?? incomingStrips[0].actionMode,
        redirectType: raw.redirectType ?? incomingStrips[0].redirectType,
        productId: raw.productId ?? incomingStrips[0].productId,
        categoryId: raw.categoryId ?? incomingStrips[0].categoryId,
        linkUrl: raw.linkUrl ?? incomingStrips[0].linkUrl,
      }
    : rawPrimary;

  const strips: BenefitStripItem[] = DEFAULT_BENEFIT_STRIPS.map((def, idx) =>
    sanitizeStripItem(idx === 0 ? primaryBase : incomingStrips[idx], def)
  );

  const legacyEnabled = typeof raw.enabled === 'boolean' ? raw.enabled : true;
  const homeCount =
    typeof raw.homeCount === 'number'
      ? clampBenefitStripCount(raw.homeCount, legacyEnabled ? 1 : 0)
      : legacyEnabled
        ? 1
        : 0;
  const categoryCount =
    typeof raw.categoryCount === 'number'
      ? clampBenefitStripCount(raw.categoryCount, legacyEnabled ? 1 : 0)
      : legacyEnabled
        ? 1
        : 0;

  const primary = strips[0];

  const sanitizeOverride = (
    ov?: PirataPlusDeviceOverride | null
  ): PirataPlusDeviceOverride | undefined => {
    if (!ov || typeof ov !== 'object') return undefined;
    const out: PirataPlusDeviceOverride = {};
    if (typeof ov.enabled === 'boolean') out.enabled = ov.enabled;
    if (typeof ov.brandText === 'string') out.brandText = ov.brandText.slice(0, 32);
    if (typeof ov.tagline === 'string') out.tagline = ov.tagline.slice(0, 140);
    if (ov.bgColorFrom !== undefined) {
      out.bgColorFrom = ov.bgColorFrom === '' ? '' : sanitizeHexColor(ov.bgColorFrom);
    }
    if (ov.bgColorMid !== undefined) {
      out.bgColorMid = ov.bgColorMid === '' ? '' : sanitizeHexColor(ov.bgColorMid);
    }
    if (ov.bgColorTo !== undefined) {
      out.bgColorTo = ov.bgColorTo === '' ? '' : sanitizeHexColor(ov.bgColorTo);
    }
    if (ov.textColor !== undefined) {
      out.textColor = ov.textColor === '' ? '' : sanitizeHexColor(ov.textColor);
    }
    if (ov.actionMode === 'link' || ov.actionMode === 'benefits-modal') {
      out.actionMode = ov.actionMode;
    }
    if (ov.redirectType === 'product' || ov.redirectType === 'category') {
      out.redirectType = ov.redirectType;
    }
    if (typeof ov.productId === 'string') {
      out.productId = ov.productId.trim().slice(0, 128);
    }
    if (typeof ov.categoryId === 'string') {
      out.categoryId = ov.categoryId.trim().slice(0, 120);
    }
    if (typeof ov.linkUrl === 'string') {
      out.linkUrl = ov.linkUrl.trim()
        ? sanitizeBannerLinkUrl(ov.linkUrl)?.href || ov.linkUrl.trim().slice(0, 500)
        : '';
    }
    if (typeof ov.homeCount === 'number') {
      out.homeCount = clampBenefitStripCount(ov.homeCount, 1);
    }
    if (typeof ov.categoryCount === 'number') {
      out.categoryCount = clampBenefitStripCount(ov.categoryCount, 1);
    }
    if (Array.isArray(ov.strips)) {
      out.strips = DEFAULT_BENEFIT_STRIPS.map((def, idx) =>
        sanitizeStripItem(ov.strips?.[idx], def)
      );
    }
    return Object.keys(out).length > 0 ? out : undefined;
  };

  const cleanDesktopOv = sanitizeOverride(raw.desktopOverride);
  const cleanMobileOv = sanitizeOverride(raw.mobileOverride);

  return {
    enabled: homeCount > 0 || categoryCount > 0,
    brandText: primary.brandText,
    tagline: primary.tagline,
    bgColorFrom: primary.bgColorFrom,
    ...(primary.redirectType ? { redirectType: primary.redirectType } : {}),
    ...(primary.productId ? { productId: primary.productId } : {}),
    ...(primary.categoryId ? { categoryId: primary.categoryId } : {}),
    bgColorMid: primary.bgColorMid,
    bgColorTo: primary.bgColorTo,
    textColor: primary.textColor,
    actionMode: primary.actionMode,
    linkUrl: primary.linkUrl,
    homeCount,
    categoryCount,
    strips,
    ...(cleanDesktopOv ? { desktopOverride: cleanDesktopOv } : {}),
    ...(cleanMobileOv ? { mobileOverride: cleanMobileOv } : {}),
  };
}

export function resolveVisibleBenefitStrips(
  config: PirataPlusBannerConfig | null | undefined,
  placement: 'home' | 'category',
  overrideCount?: number
): {
  resolved: PirataPlusBannerConfig;
  visibleStrips: BenefitStripItem[];
  count: number;
} {
  const resolved = sanitizePirataPlusConfig(config);
  const count =
    typeof overrideCount === 'number'
      ? clampBenefitStripCount(overrideCount, 1)
      : placement === 'category'
        ? clampBenefitStripCount(resolved.categoryCount, 1)
        : clampBenefitStripCount(resolved.homeCount, 1);
  const strips = resolved.strips || DEFAULT_BENEFIT_STRIPS;
  return {
    resolved,
    count,
    visibleStrips: count > 0 ? strips.slice(0, count) : [],
  };
}

interface PirataPlusBannerProps {
  hasHeroAbove?: boolean;
  placement?: 'home' | 'category';
  overrideCount?: number;
  previewViewport?: 'mobile' | 'desktop';
  config?: PirataPlusBannerConfig | null;
  onNavigateLink?: (href: string) => void;
  onFilterFreeShipping: () => void;
  onFilterInstallments: () => void;
  onFilterStockCba: () => void;
  onShowAllOffers: () => void;
  onOpenPriceAlerts: () => void;
}

export const PirataPlusBanner: React.FC<PirataPlusBannerProps> = React.memo(({
  hasHeroAbove = true,
  placement = 'home',
  overrideCount,
  previewViewport,
  config,
  onNavigateLink,
  onFilterFreeShipping,
  onFilterInstallments,
  onFilterStockCba,
  onShowAllOffers,
  onOpenPriceAlerts,
}) => {
  const activeViewport = useStorefrontViewport(previewViewport);
  const [activeModalStrip, setActiveModalStrip] = useState<BenefitStripItem | null>(
    null
  );
  const deviceResolvedConfig = config
    ? resolvePirataPlusForDevice(config, activeViewport)
    : config;
  const { visibleStrips } = resolveVisibleBenefitStrips(
    deviceResolvedConfig,
    placement,
    overrideCount
  );

  useEffect(() => {
    if (!activeModalStrip) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveModalStrip(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeModalStrip]);

  if (visibleStrips.length === 0) {
    return null;
  }

  const handleAction = (cb: () => void) => {
    setActiveModalStrip(null);
    cb();
  };

  const handleBannerClick = (strip: BenefitStripItem) => {
    if (strip.actionMode === 'link' && onNavigateLink) {
      const targetHref =
        strip.redirectType === 'product' && strip.productId
          ? buildProductDetailHref(strip.productId)
          : strip.redirectType === 'category' && strip.categoryId
            ? buildCategoryHref(strip.categoryId)
            : strip.linkUrl ||
              (strip.productId
                ? buildProductDetailHref(strip.productId)
                : strip.categoryId
                  ? buildCategoryHref(strip.categoryId)
                  : '');
      if (targetHref) {
        onNavigateLink(targetHref);
        return;
      }
    }
    setActiveModalStrip(strip);
  };

  const buildGradientStyle = (strip: BenefitStripItem): React.CSSProperties => ({
    backgroundImage: `linear-gradient(90deg, ${
      strip.bgColorFrom || DEFAULT_BENEFIT_STRIPS[0].bgColorFrom || '#8B0D7A'
    } 0%, ${
      strip.bgColorMid || DEFAULT_BENEFIT_STRIPS[0].bgColorMid || '#BF1178'
    } 52%, ${
      strip.bgColorTo || DEFAULT_BENEFIT_STRIPS[0].bgColorTo || '#E5006F'
    } 100%)`,
    color: strip.textColor || DEFAULT_BENEFIT_STRIPS[0].textColor || '#FFFFFF',
  });

  const modalGradientStyle = activeModalStrip
    ? buildGradientStyle(activeModalStrip)
    : buildGradientStyle(visibleStrips[0]);

  return (
    <>
      <section
        aria-label={
          placement === 'category'
            ? 'Franjas de beneficios en categorías'
            : 'Franjas de beneficios en página principal'
        }
        className={`max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mb-4 sm:mb-5 ${
          hasHeroAbove ? '-mt-3 sm:-mt-2.5' : 'mt-3'
        }`}
      >
        <div className="space-y-2">
          {visibleStrips.map((strip) => {
            const brandHasPlus = strip.brandText.endsWith('+');
            const brandBase = brandHasPlus
              ? strip.brandText.slice(0, -1)
              : strip.brandText;
            return (
              <button
                key={strip.id}
                type="button"
                onClick={() => handleBannerClick(strip)}
                style={buildGradientStyle(strip)}
                className="group w-full min-h-[42px] sm:min-h-[46px] px-4 sm:px-6 py-2 rounded-full shadow-[0_6px_18px_-6px_rgba(191,17,120,0.35)] hover:brightness-105 active:scale-[0.99] transition-all duration-150 flex items-center justify-between gap-2.5 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#4BA2B6] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
              >
                <span className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="inline-flex items-baseline font-black tracking-[-0.03em] text-[15px] sm:text-[18px] leading-none shrink-0 select-none"
                  >
                    <span>{brandBase}</span>
                    {brandHasPlus && <span className="font-extrabold ml-[1px]">+</span>}
                  </span>
                  <span className="text-[12px] sm:text-[14px] font-medium tracking-[-0.01em] opacity-95 leading-none truncate">
                    {strip.tagline}
                  </span>
                </span>

                <ChevronRight
                  aria-hidden="true"
                  strokeWidth={2.5}
                  className="w-4 h-4 sm:w-[18px] sm:h-[18px] opacity-95 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                />
              </button>
            );
          })}
        </div>
      </section>

      {activeModalStrip && (
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center glass-modal-backdrop p-0 sm:p-4 animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pirata-plus-modal-title"
          onClick={() => setActiveModalStrip(null)}
        >
          <div
            className="w-full sm:max-w-md glass-modal-shell rounded-t-3xl sm:rounded-2xl overflow-hidden max-h-[90vh] flex flex-col animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={modalGradientStyle}
              className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-black tracking-[-0.03em] text-lg leading-none shrink-0">
                  {activeModalStrip.brandText}
                </span>
                <div className="min-w-0">
                  <h2
                    id="pirata-plus-modal-title"
                    className="text-xs sm:text-sm font-bold truncate"
                  >
                    Beneficios exclusivos de El Pirata CBA
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveModalStrip(null)}
                aria-label={`Cerrar beneficios ${activeModalStrip.brandText}`}
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-2.5 overflow-y-auto">
              <p className="text-xs text-slate-600 dark:text-slate-300 pb-1">
                Aprovechá los beneficios activos en la tienda sin costo de suscripción:
              </p>

              <button
                type="button"
                onClick={() => handleAction(onFilterFreeShipping)}
                className="w-full flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-800/60 hover:border-[#BF1178]/50 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Truck className="w-4 h-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-slate-900 dark:text-white truncate">
                      Envío gratis en artículos seleccionados
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      Filtrar catálogo con despacho bonificado
                    </span>
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => handleAction(onFilterInstallments)}
                className="w-full flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-800/60 hover:border-[#BF1178]/50 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-400 flex items-center justify-center shrink-0">
                    <CreditCard className="w-4 h-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-slate-900 dark:text-white truncate">
                      Cuotas sin interés
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      Ver productos financiables sin recargo
                    </span>
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => handleAction(onFilterStockCba)}
                className="w-full flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-800/60 hover:border-[#BF1178]/50 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-orange-50 dark:bg-orange-950/60 text-[#EA580C] dark:text-orange-400 flex items-center justify-center shrink-0">
                    <Zap className="w-4 h-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-slate-900 dark:text-white truncate">
                      STOCK CBA · Entrega hoy
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      Despacho inmediato desde Córdoba
                    </span>
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => handleAction(onShowAllOffers)}
                className="w-full flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-800/60 hover:border-[#BF1178]/50 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-fuchsia-50 dark:bg-fuchsia-950/60 text-[#BF1178] dark:text-fuchsia-300 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-slate-900 dark:text-white truncate">
                      Ofertas Relámpago destacadas
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      Ver todos los descuentos activos de hoy
                    </span>
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => handleAction(onOpenPriceAlerts)}
                className="w-full flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-800/60 hover:border-[#BF1178]/50 text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <BellRing className="w-4 h-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-slate-900 dark:text-white truncate">
                      Alertas de bajas de precio
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      Recibí avisos cuando bajen tus productos
                    </span>
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
});
