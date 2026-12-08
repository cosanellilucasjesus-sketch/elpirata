import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ShoppingCart,
  Tag,
  Zap,
  Play,
  Volume2,
  VolumeX,
  Film,
  ChevronRight,
  Sparkles,
  Clock,
} from 'lucide-react';
import { Product } from '../types';
import { OptimizedImage } from './OptimizedImage';
import {
  useElementViewportVisibility,
  usePrefersSaveData,
  useSharedNowMs,
} from '../utils/usePerformanceTimers';
import { useCarouselImagePreload } from '../hooks/useCarouselImagePreload';
import {
  FlashTimerColorId,
  normalizeFlashTimerColor,
  resolveFlashTimerTheme,
} from '../utils/timerTheme';
import {
  getContrastTextColor,
  getShippingLabelStyle,
  getSolidBadgeStyle,
  hexToRgba,
  sanitizeHexColor,
} from '../utils/badgeColors';
import { formatARSSpaced, computeDiscountPct } from '../utils/formatters';
import {
  ResponsiveBannerVideo,
  ResponsiveVideoAspectMap,
} from './ResponsiveBannerVideo';
import { normalizeCloudinaryVideoUrl } from '../utils/video';
import {
  SanitizedBannerLink,
  buildCategoryHref,
  buildProductDetailHref,
  extractProductIdFromLink,
  sanitizeBannerLinkUrl,
} from '../utils/bannerLinks';

export type PromoBannerVariant =
  | 'editorial-promo'
  | 'video-promo'
  | 'flash-list'
  | 'product-spotlight';

export type PromoGridColumns = 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface PromoBannerItem {
  id: string;
  variant: PromoBannerVariant;
  badge: string;
  title: string;
  subtitle: string;
  /** Texto secundario de cuotas para tarjetas editoriales (ej: "HASTA 3 CUOTAS SIN INTERÉS") */
  installmentsText?: string;
  ctaLabel: string;
  image: string;
  /** Hasta 4 imágenes para carrusel en tarjetas de estilo editorial-promo */
  images?: string[];
  /** URL o Data URL de video para tarjetas video-promo o editorial-promo */
  videoUrl?: string;
  /** Modo multimedia para tarjetas editorial-promo ('images' por defecto o 'video') */
  mediaMode?: 'images' | 'video';
  imageAlt: string;
  /** Categoría de respaldo si no hay productId asignado */
  categoryId?: string;
  /** ID del producto que se abrirá al hacer clic en la tarjeta */
  productId?: string;
  /** IDs de productos (hasta 3) para el bloque flash-list */
  flashProductIds?: string[];
  /** Muestra contador relámpago en esta tarjeta (aplica a todos los estilos de tarjeta) */
  showFlashTimer?: boolean;
  /** Duración manual en horas para el reloj de esta tarjeta (ej: 24, 48, 72 o valor manual) */
  timerHours?: number;
  /** Fecha/hora ISO exacta de vencimiento para el reloj de esta tarjeta */
  timerExpiresAt?: string;
  /** Color personalizado para el temporizador de esta tarjeta */
  timerColor?: FlashTimerColorId;
  /** Opacidad del temporizador de esta tarjeta (0 a 100) */
  timerOpacity?: number;
  /** Ocupa 1 o 2 columnas en la cuadrícula */
  colSpan?: 1 | 2;
  /** Tema visual de fondo para editorial-promo o flash-list */
  themeStyle?: 'warm-cream' | 'flash-yellow' | 'sky-light' | 'orange-light' | 'dark-slate';
  /** Habilita o deshabilita el diseño y colores personalizados (false = estado limpio neutro) */
  customColorsEnabled?: boolean;
  /** Color personalizado para el título principal del banner */
  titleColor?: string;
  /** Color personalizado para la etiqueta superior (badge) */
  badgeColor?: string;
  /** Color personalizado para el subtítulo de la tarjeta */
  subtitleColor?: string;
  /** Color personalizado para el texto extra / cuotas */
  extraColor?: string;
  /** Color personalizado para la etiqueta % OFF / descuento */
  offerBadgeColor?: string;
  /** Color personalizado para el texto de Envío gratis */
  freeShippingColor?: string;
  /** Color de fondo personalizado de la tarjeta (soporta transparencia #RRGGBBAA) */
  cardBgColor?: string;
  /** Segundo color de fondo opcional para degradado vertical de la tarjeta */
  cardBgColorEnd?: string;
  /** Color de borde personalizado de la tarjeta */
  cardBorderColor?: string;
  /** Habilita modo Tarjeta Libre: independiente de productos del catálogo */
  isFreeCard?: boolean;
  /** Precio manual opcional (en ARS) para Tarjetas Libres */
  customPrice?: number;
  /** Precio anterior tachado opcional (en ARS) para calcular descuento en Tarjetas Libres */
  customOriginalPrice?: number;
  /** Enlace de destino personalizado al hacer clic (URL externa, #ofertas, #catalogo o categoría) */
  linkUrl?: string;
  /** Compatibilidad con propiedades previas */
  bgClass?: string;
  overlayClass?: string;
  badgeClass?: string;
  ctaHoverClass?: string;
}

export type PromoGridBlockStyle =
  | 'flash-offers'
  | 'featured'
  | 'curated'
  | 'neutral';

export interface PromoGridBlock {
  id: string;
  title: string;
  subtitle?: string;
  badgeText?: string;
  blockStyle: PromoGridBlockStyle;
  desktopColumns: PromoGridColumns;
  mobileColumns: 2 | 3;
  showHeader: boolean;
  showBlockTimer?: boolean;
  timerHours?: number;
  timerExpiresAt?: string;
  timerColor?: FlashTimerColorId;
  timerOpacity?: number;
  showViewAllButton?: boolean;
  viewAllFilterMode?: 'offers' | 'category' | 'all';
  viewAllCategoryId?: string;
  /** Color de fondo personalizado del bloque completo (soporta transparencia #RRGGBBAA) */
  bgColor?: string;
  /** Segundo color de fondo opcional para degradado del bloque */
  bgColorEnd?: string;
  /** Color de borde del bloque */
  borderColor?: string;
  /** Color del título del bloque */
  titleColor?: string;
  /** Color del subtítulo del bloque */
  subtitleColor?: string;
  /** Color de la etiqueta superior del bloque */
  badgeColor?: string;
  /** Oculta temporalmente este bloque en la portada de la tienda sin eliminarlo */
  isHidden?: boolean;
  items: PromoBannerItem[];
}

export interface VisualCategoriesSectionStyle {
  bgColor?: string;
  bgColorEnd?: string;
  borderColor?: string;
  titleColor?: string;
  iconColor?: string;
  actionColor?: string;
}

export interface PromoBannerGridConfig {
  desktopColumns: PromoGridColumns;
  items: PromoBannerItem[];
  blocks?: PromoGridBlock[];
  modularInitialized?: boolean;
  showVisualCategoriesOnHome?: boolean;
  visualCategoriesSectionStyle?: VisualCategoriesSectionStyle;
}

export const PROMO_BANNERS_STORAGE_KEY = 'pirata_promo_banners_v4';

export const DEFAULT_PROMO_BANNERS: PromoBannerItem[] = [
  {
    id: 'promo-editorial-hogar',
    variant: 'editorial-promo',
    badge: 'HASTA 30% OFF',
    title: 'Esenciales para tu hogar',
    subtitle: 'Ver más en El Pirata CBA',
    installmentsText: 'HASTA 3 CUOTAS SIN INTERÉS',
    ctaLabel: 'Ver producto',
    image: '/src/assets/images/espresso_home_maker_1794535609235.jpg',
    images: [
      '/src/assets/images/espresso_home_maker_1794535609235.jpg',
      '/src/assets/images/solar_led_floodlight_1794535608579.jpg',
      '/src/assets/images/wireless_headphones_1794503214635.jpg',
      '/src/assets/images/travel_usb_backpack_1794535608163.jpg',
    ],
    mediaMode: 'images',
    imageAlt: 'Cafetera Espresso Automática y esenciales para el hogar',
    productId: 'PIR-1005',
    linkUrl: buildProductDetailHref('PIR-1005'),
    categoryId: 'hogar',
    showFlashTimer: true,
    timerHours: 24,
    colSpan: 1,
    themeStyle: 'warm-cream',
  },
  {
    id: 'promo-spotlight-1',
    variant: 'product-spotlight',
    badge: 'OFERTA RELÁMPAGO',
    title: 'Smartwatch Deportivo Pro Amoled',
    subtitle: 'Envío gratis',
    ctaLabel: 'Agregar',
    image: '/src/assets/images/smart_fitness_watch_1794503214544.jpg',
    imageAlt: 'Smartwatch Deportivo Pro Amoled',
    productId: 'PIR-1007',
    linkUrl: buildProductDetailHref('PIR-1007'),
    categoryId: 'electronica',
    showFlashTimer: true,
    timerHours: 24,
    colSpan: 1,
  },
  {
    id: 'promo-flash-list',
    variant: 'flash-list',
    badge: 'OFERTAS RELÁMPAGO',
    title: 'OFERTAS RELÁMPAGO',
    subtitle: 'Ver todas las ofertas',
    ctaLabel: 'Ver todas',
    image: '/src/assets/images/solar_led_floodlight_1794535608579.jpg',
    imageAlt: 'Ofertas relámpago seleccionadas',
    flashProductIds: ['PIR-1003', 'PIR-1006', 'PIR-1004'],
    linkUrl: '#ofertas',
    categoryId: 'all',
    showFlashTimer: true,
    timerHours: 48,
    colSpan: 1,
    themeStyle: 'flash-yellow',
  },
  {
    id: 'promo-spotlight-2',
    variant: 'product-spotlight',
    badge: 'MÁS VENDIDO',
    title: 'Taladro Inalámbrico 20V + Maletín',
    subtitle: 'Llega gratis hoy',
    ctaLabel: 'Agregar',
    image: '/src/assets/images/cordless_drill_kit_1794535608234.jpg',
    imageAlt: 'Taladro Atornillador Inalámbrico 20V',
    productId: 'PIR-1002',
    linkUrl: buildProductDetailHref('PIR-1002'),
    categoryId: 'herramientas',
    showFlashTimer: true,
    timerHours: 48,
    colSpan: 1,
  },
  {
    id: 'promo-video-showcase',
    variant: 'video-promo',
    badge: '7.2 mil',
    title: 'Auriculares Sonic Elite ANC 40h',
    subtitle: 'Audio Inalámbrico',
    ctaLabel: 'Ver producto',
    image: '/src/assets/images/wireless_headphones_1794503214635.jpg',
    videoUrl: '',
    imageAlt: 'Auriculares Inalámbricos Sonic Elite Cancelación de Ruido',
    productId: 'PIR-1006',
    linkUrl: buildProductDetailHref('PIR-1006'),
    categoryId: 'electronica',
    showFlashTimer: true,
    timerHours: 72,
    colSpan: 1,
    themeStyle: 'dark-slate',
  },
  {
    id: 'promo-spotlight-3',
    variant: 'product-spotlight',
    badge: 'MÁS VENDIDO',
    title: 'Smartphone Nexus Ultra 256GB 5G',
    subtitle: 'Llega gratis hoy',
    ctaLabel: 'Agregar',
    image: '/src/assets/images/smartphone_flagship_1794503214082.jpg',
    imageAlt: 'Smartphone Nexus Ultra Titanio 256GB',
    productId: 'PIR-1001',
    linkUrl: buildProductDetailHref('PIR-1001'),
    categoryId: 'electronica',
    showFlashTimer: true,
    timerHours: 72,
    colSpan: 1,
  },
];

export const DEFAULT_FEATURED_BLOCK_ITEMS: PromoBannerItem[] = [
  {
    id: 'featured-spotlight-solar',
    variant: 'product-spotlight',
    badge: 'DESTACADO',
    title: 'Reflector LED Solar Exterior 200W + Control',
    subtitle: 'Envío gratis',
    ctaLabel: 'Agregar',
    image: '/src/assets/images/solar_led_floodlight_1794535608579.jpg',
    imageAlt: 'Reflector LED Solar Exterior 200W',
    productId: 'PIR-1003',
    linkUrl: buildProductDetailHref('PIR-1003'),
    categoryId: 'iluminacion',
    showFlashTimer: false,
    timerHours: 48,
    colSpan: 1,
  },
  {
    id: 'featured-spotlight-espresso',
    variant: 'product-spotlight',
    badge: 'IMPORTADO',
    title: 'Cafetera Espresso Automática 15 Bares',
    subtitle: '6 cuotas sin interés',
    ctaLabel: 'Agregar',
    image: '/src/assets/images/espresso_home_maker_1794535609235.jpg',
    imageAlt: 'Cafetera Espresso Automática 15 Bares',
    productId: 'PIR-1005',
    linkUrl: buildProductDetailHref('PIR-1005'),
    categoryId: 'hogar',
    showFlashTimer: false,
    timerHours: 48,
    colSpan: 1,
  },
  {
    id: 'featured-spotlight-mochila',
    variant: 'product-spotlight',
    badge: 'MÁS VENDIDO',
    title: 'Mochila Antirrobo Impermeable Puerto USB',
    subtitle: 'Llega gratis hoy',
    ctaLabel: 'Agregar',
    image: '/src/assets/images/travel_usb_backpack_1794535608163.jpg',
    imageAlt: 'Mochila Antirrobo Impermeable Puerto USB',
    productId: 'PIR-1004',
    linkUrl: buildProductDetailHref('PIR-1004'),
    categoryId: 'moda',
    showFlashTimer: false,
    timerHours: 48,
    colSpan: 1,
  },
  {
    id: 'featured-spotlight-ultrabook',
    variant: 'product-spotlight',
    badge: 'TOP VENTAS',
    title: 'Notebook Ultrabook Slim 14" Core i7 16GB SSD 1TB',
    subtitle: 'Envío asegurado',
    ctaLabel: 'Agregar',
    image: '/src/assets/images/ultrabook_laptop_1794503213843.jpg',
    imageAlt: 'Notebook Ultrabook Slim 14" Core i7',
    productId: 'PIR-1008',
    linkUrl: buildProductDetailHref('PIR-1008'),
    categoryId: 'gaming',
    showFlashTimer: false,
    timerHours: 48,
    colSpan: 1,
  },
];

export const DEFAULT_PROMO_GRID_BLOCKS: PromoGridBlock[] = [
  {
    id: 'block-ofertas-relampago',
    title: 'Ofertas Relámpago',
    subtitle: 'Precios promocionales por tiempo limitado directo desde Córdoba',
    badgeText: 'FLASH',
    blockStyle: 'flash-offers',
    desktopColumns: 6,
    mobileColumns: 2,
    showHeader: true,
    showBlockTimer: true,
    timerHours: 24,
    showViewAllButton: true,
    viewAllFilterMode: 'offers',
    items: DEFAULT_PROMO_BANNERS,
  },
  {
    id: 'block-destacados-importados',
    title: 'Productos Destacados',
    subtitle: 'Selección de importación directa en stock inmediato',
    badgeText: 'DESTACADOS',
    blockStyle: 'featured',
    desktopColumns: 4,
    mobileColumns: 2,
    showHeader: true,
    showBlockTimer: false,
    timerHours: 48,
    showViewAllButton: true,
    viewAllFilterMode: 'all',
    items: DEFAULT_FEATURED_BLOCK_ITEMS,
  },
];

export const DEFAULT_PROMO_BANNER_CONFIG: PromoBannerGridConfig = {
  desktopColumns: 6,
  items: DEFAULT_PROMO_BANNERS,
  blocks: DEFAULT_PROMO_GRID_BLOCKS,
};

function sanitizeFiniteNonNegativeNumber(val: unknown): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val) || val <= 0) return undefined;
  return Math.round(val);
}

export type SanitizedPromoLink = SanitizedBannerLink;

export const sanitizePromoLinkUrl = sanitizeBannerLinkUrl;

function sanitizePromoItems(
  rawItems: unknown,
  fallback: PromoBannerItem[],
  allowEmpty = false
): PromoBannerItem[] {
  if (!Array.isArray(rawItems)) {
    return fallback.map((item) => ({ ...item }));
  }
  if (rawItems.length === 0) {
    return allowEmpty ? [] : fallback.map((item) => ({ ...item }));
  }
  return rawItems.map((item) => {
    const typed = item as PromoBannerItem;
    const isFree = Boolean(typed.isFreeCard);
    const linkClean = typeof typed.linkUrl === 'string' ? typed.linkUrl.trim().slice(0, 500) : '';
    return {
      ...typed,
      variant: typed.variant || 'editorial-promo',
      isFreeCard: isFree || undefined,
      productId: isFree ? undefined : typed.productId,
      customPrice: sanitizeFiniteNonNegativeNumber(typed.customPrice),
      customOriginalPrice: sanitizeFiniteNonNegativeNumber(typed.customOriginalPrice),
      linkUrl: linkClean || undefined,
      showFlashTimer: typed.showFlashTimer !== undefined ? typed.showFlashTimer : true,
      timerHours:
        typeof typed.timerHours === 'number' && typed.timerHours > 0
          ? typed.timerHours
          : 24,
      timerColor: normalizeFlashTimerColor(typed.timerColor),
      timerOpacity:
        typeof typed.timerOpacity === 'number' && Number.isFinite(typed.timerOpacity)
          ? Math.max(0, Math.min(100, Math.round(typed.timerOpacity)))
          : undefined,
      customColorsEnabled:
        typeof typed.customColorsEnabled === 'boolean'
          ? typed.customColorsEnabled
          : true,
      titleColor: sanitizeHexColor(typed.titleColor),
      badgeColor: sanitizeHexColor(typed.badgeColor),
      subtitleColor: sanitizeHexColor(typed.subtitleColor),
      extraColor: sanitizeHexColor(typed.extraColor),
      offerBadgeColor: sanitizeHexColor(typed.offerBadgeColor),
      freeShippingColor: sanitizeHexColor(typed.freeShippingColor),
      cardBgColor: sanitizeHexColor(typed.cardBgColor),
      cardBgColorEnd: sanitizeHexColor(typed.cardBgColorEnd),
      cardBorderColor: sanitizeHexColor(typed.cardBorderColor),
    };
  });
}

export function sanitizeVisualCategoriesSectionStyle(
  raw?: Partial<VisualCategoriesSectionStyle> | null
): VisualCategoriesSectionStyle | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const cleaned: VisualCategoriesSectionStyle = {
    bgColor: sanitizeHexColor(raw.bgColor),
    bgColorEnd: sanitizeHexColor(raw.bgColorEnd),
    borderColor: sanitizeHexColor(raw.borderColor),
    titleColor: sanitizeHexColor(raw.titleColor),
    iconColor: sanitizeHexColor(raw.iconColor),
    actionColor: sanitizeHexColor(raw.actionColor),
  };
  return Object.values(cleaned).some(Boolean) ? cleaned : undefined;
}

function buildSurfaceStyle(
  bgColor?: string,
  bgColorEnd?: string,
  borderColor?: string
): React.CSSProperties | undefined {
  const c1 = sanitizeHexColor(bgColor);
  const c2 = sanitizeHexColor(bgColorEnd);
  const border = sanitizeHexColor(borderColor);
  if (!c1 && !c2 && !border) return undefined;
  const style: React.CSSProperties = {};
  if (c1 && c2) {
    style.backgroundImage = `linear-gradient(to bottom, ${c1}, ${c2})`;
    style.backgroundColor = 'transparent';
  } else if (c1) {
    style.backgroundColor = c1;
    style.backgroundImage = 'none';
  } else if (c2) {
    style.backgroundColor = c2;
    style.backgroundImage = 'none';
  }
  if (border) {
    style.borderColor = border;
  }
  return style;
}

function isDarkOpaqueColor(raw?: string): boolean {
  const clean = sanitizeHexColor(raw);
  if (!clean) return false;
  const rgba = hexToRgba(clean);
  const alpha = rgba ? rgba.a : 1;
  return alpha >= 0.45 && getContrastTextColor(clean) === '#FFFFFF';
}

export function resolvePromoGridBlocks(
  config?: Partial<PromoBannerGridConfig> | null
): PromoGridBlock[] {
  const validCols: PromoGridColumns[] = [2, 3, 4, 5, 6, 7, 8];
  const fallbackDesktopCols: PromoGridColumns = validCols.includes(
    config?.desktopColumns as PromoGridColumns
  )
    ? (config?.desktopColumns as PromoGridColumns)
    : 6;

  if (Array.isArray(config?.blocks)) {
    if (config.blocks.length === 0 && config.modularInitialized) {
      return [];
    }
    if (config.blocks.length > 0) {
      return config.blocks.map((block, index) => {
        const cols = validCols.includes(block.desktopColumns as PromoGridColumns)
          ? (block.desktopColumns as PromoGridColumns)
          : index === 0
            ? fallbackDesktopCols
            : 4;
        return {
          id: block.id || `block-${index + 1}`,
          title: typeof block.title === 'string' ? block.title : `Bloque ${index + 1}`,
          subtitle: typeof block.subtitle === 'string' ? block.subtitle : '',
          badgeText: typeof block.badgeText === 'string' ? block.badgeText : '',
          blockStyle: block.blockStyle || (index === 0 ? 'flash-offers' : 'featured'),
          desktopColumns: cols,
          mobileColumns: block.mobileColumns === 3 ? 3 : 2,
          showHeader: block.showHeader !== false,
          showBlockTimer: Boolean(block.showBlockTimer),
          timerHours:
            typeof block.timerHours === 'number' && block.timerHours > 0
              ? block.timerHours
              : 24,
          timerExpiresAt: block.timerExpiresAt,
          timerColor: normalizeFlashTimerColor(block.timerColor),
          timerOpacity:
            typeof block.timerOpacity === 'number' && Number.isFinite(block.timerOpacity)
              ? Math.max(0, Math.min(100, Math.round(block.timerOpacity)))
              : undefined,
          showViewAllButton: block.showViewAllButton !== false,
          viewAllFilterMode: block.viewAllFilterMode || (index === 0 ? 'offers' : 'all'),
          viewAllCategoryId: block.viewAllCategoryId,
          bgColor: sanitizeHexColor(block.bgColor),
          bgColorEnd: sanitizeHexColor(block.bgColorEnd),
          borderColor: sanitizeHexColor(block.borderColor),
          titleColor: sanitizeHexColor(block.titleColor),
          subtitleColor: sanitizeHexColor(block.subtitleColor),
          badgeColor: sanitizeHexColor(block.badgeColor),
          isHidden: Boolean(block.isHidden),
          items: sanitizePromoItems(
            block.items,
            index === 0 ? DEFAULT_PROMO_BANNERS : DEFAULT_FEATURED_BLOCK_ITEMS,
            Boolean(config?.modularInitialized)
          ),
        };
      });
    }
  }

  const primaryItems = sanitizePromoItems(config?.items, DEFAULT_PROMO_BANNERS);
  return [
    {
      ...DEFAULT_PROMO_GRID_BLOCKS[0],
      desktopColumns: fallbackDesktopCols,
      items: primaryItems,
    },
    {
      ...DEFAULT_PROMO_GRID_BLOCKS[1],
      items: DEFAULT_FEATURED_BLOCK_ITEMS.map((item) => ({ ...item })),
    },
  ];
}

export function syncConfigWithBlocks(
  blocks: PromoGridBlock[],
  visualCategoriesSectionStyle?: VisualCategoriesSectionStyle,
  options?: {
    modularInitialized?: boolean;
    showVisualCategoriesOnHome?: boolean;
  }
): PromoBannerGridConfig {
  const isModular = options?.modularInitialized ?? true;
  const safeBlocks =
    blocks.length > 0 || isModular
      ? blocks
      : DEFAULT_PROMO_GRID_BLOCKS.map((b) => ({
          ...b,
          items: b.items.map((item) => ({ ...item })),
        }));
  const cleanSectionStyle = sanitizeVisualCategoriesSectionStyle(
    visualCategoriesSectionStyle
  );
  return {
    desktopColumns: safeBlocks[0]?.desktopColumns ?? 6,
    items: safeBlocks[0]?.items ?? [],
    blocks: safeBlocks,
    modularInitialized: isModular,
    ...(typeof options?.showVisualCategoriesOnHome === 'boolean'
      ? { showVisualCategoriesOnHome: options.showVisualCategoriesOnHome }
      : {}),
    ...(cleanSectionStyle ? { visualCategoriesSectionStyle: cleanSectionStyle } : {}),
  };
}

export function createPromoCardFromProduct(
  product: Product,
  options?: {
    variant?: PromoBannerVariant;
    showFlashTimer?: boolean;
    badge?: string;
  }
): PromoBannerItem {
  const hasDiscount = Boolean(product.originalPrice && product.originalPrice > product.price);
  const discPct = hasDiscount
    ? Math.round(((product.originalPrice! - product.price) / product.originalPrice!) * 100)
    : 0;
  return {
    id: `promo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    variant: options?.variant || 'product-spotlight',
    badge:
      options?.badge ||
      (discPct > 0 ? `${discPct}% OFF` : product.isBestSeller ? 'MÁS VENDIDO' : 'DESTACADO'),
    title: product.title,
    subtitle: product.freeShipping ? 'Envío gratis' : product.shippingEstimation || 'Stock CBA',
    installmentsText: product.installments
      ? `HASTA ${product.installments.quantity} CUOTAS`
      : 'CUOTAS SIN INTERÉS',
    ctaLabel: 'Ver producto',
    image: product.image,
    images:
      product.additionalImages && product.additionalImages.length > 0
        ? product.additionalImages.slice(0, 4)
        : [product.image],
    videoUrl: product.videoUrl || '',
    mediaMode: 'images',
    imageAlt: product.title,
    categoryId: product.category,
    productId: product.id,
    linkUrl: buildProductDetailHref(product.id),
    flashProductIds: [product.id],
    showFlashTimer: options?.showFlashTimer ?? false,
    timerHours: 24,
    timerExpiresAt: new Date(Date.now() + 24 * 3600_000).toISOString(),
    colSpan: 1,
    themeStyle: 'warm-cream',
    customColorsEnabled: true,
    offerBadgeColor: sanitizeHexColor(product.offerBadgeColor),
    freeShippingColor: sanitizeHexColor(product.freeShippingBadgeColor),
  };
}

export function loadPromoBannerConfig(): PromoBannerGridConfig {
  try {
    const raw = localStorage.getItem(PROMO_BANNERS_STORAGE_KEY);
    if (!raw) return DEFAULT_PROMO_BANNER_CONFIG;
    const parsed = JSON.parse(raw) as Partial<PromoBannerGridConfig>;
    const blocks = resolvePromoGridBlocks(parsed);
    return syncConfigWithBlocks(blocks, parsed.visualCategoriesSectionStyle, {
      modularInitialized: parsed.modularInitialized,
      showVisualCategoriesOnHome: parsed.showVisualCategoriesOnHome,
    });
  } catch {
    return DEFAULT_PROMO_BANNER_CONFIG;
  }
}

export function savePromoBannerConfig(config: PromoBannerGridConfig): boolean {
  try {
    const blocks = resolvePromoGridBlocks(config);
    const normalized = syncConfigWithBlocks(blocks, config.visualCategoriesSectionStyle, {
      modularInitialized: config.modularInitialized ?? true,
      showVisualCategoriesOnHome: config.showVisualCategoriesOnHome,
    });
    localStorage.setItem(PROMO_BANNERS_STORAGE_KEY, JSON.stringify(normalized));
    return true;
  } catch {
    return false;
  }
}

const formatARS = formatARSSpaced;

const getDiscountPct = (product: Product): number =>
  computeDiscountPct(product.price, product.originalPrice);

export interface PromoProductIndex {
  byId: Map<string, Product>;
  byImage: Map<string, Product>;
  byCategory: Map<string, Product>;
  firstActive: Product | undefined;
  discountSorted: Product[];
}

export function buildPromoProductIndex(products: Product[]): PromoProductIndex {
  const byId = new Map<string, Product>();
  const byImage = new Map<string, Product>();
  const byCategory = new Map<string, Product>();
  const discounted: Product[] = [];
  let firstActive: Product | undefined;

  for (const p of products) {
    byId.set(p.id, p);
    if (p.isActive === false) continue;
    if (!firstActive) firstActive = p;
    if (p.image && !byImage.has(p.image)) {
      byImage.set(p.image, p);
    }
    if (p.additionalImages) {
      for (const extraImg of p.additionalImages) {
        if (extraImg && !byImage.has(extraImg)) {
          byImage.set(extraImg, p);
        }
      }
    }
    if (p.category && !byCategory.has(p.category)) {
      byCategory.set(p.category, p);
    }
    if (p.originalPrice && p.originalPrice > p.price) {
      discounted.push(p);
    }
  }

  discounted.sort((a, b) => getDiscountPct(b) - getDiscountPct(a));
  if (!firstActive) firstActive = products[0];

  return {
    byId,
    byImage,
    byCategory,
    firstActive,
    discountSorted: discounted,
  };
}

const pad2 = (n: number) => String(Math.max(0, n)).padStart(2, '0');

type ParsedVideoSource =
  | { type: 'iframe'; src: string }
  | { type: 'video'; src: string }
  | null;

export function extractYouTubeId(rawUrl?: string): string | null {
  const url = (rawUrl || '').trim();
  if (!url) return null;
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return ytMatch?.[1] || null;
}

export function parseVideoSource(rawUrl?: string): ParsedVideoSource {
  const url = (rawUrl || '').trim();
  if (!url) return null;

  const ytId = extractYouTubeId(url);
  if (ytId) {
    return {
      type: 'iframe',
      src: `https://www.youtube.com/embed/${ytId}?autoplay=1&mute=1&playsinline=1&loop=1&playlist=${ytId}&controls=0&modestbranding=1&rel=0`,
    };
  }

  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch?.[1]) {
    return {
      type: 'iframe',
      src: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1&muted=1&loop=1&background=1`,
    };
  }

  return { type: 'video', src: normalizeCloudinaryVideoUrl(url) };
}

function useRemainingHms(
  enabled: boolean,
  cardExpiresAt?: string,
  cardTimerHours?: number,
  fallbackEndIso?: string
) {
  const anchoredHoursTargetMs = useMemo(() => {
    if (typeof cardTimerHours === 'number' && cardTimerHours > 0) {
      return Date.now() + cardTimerHours * 3600_000;
    }
    return null;
  }, [cardTimerHours]);

  const nowMs = useSharedNowMs(enabled);

  return useMemo(() => {
    let targetMs: number | null = null;
    if (cardExpiresAt) {
      const parsed = new Date(cardExpiresAt).getTime();
      if (Number.isFinite(parsed)) {
        targetMs = parsed;
      }
    }
    if (targetMs === null && anchoredHoursTargetMs !== null) {
      targetMs = anchoredHoursTargetMs;
    }
    if (targetMs === null && fallbackEndIso) {
      const parsed = new Date(fallbackEndIso).getTime();
      if (Number.isFinite(parsed)) {
        targetMs = parsed;
      }
    }
    if (targetMs === null) {
      targetMs = nowMs + 24 * 3600_000;
    }

    const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
    const hours = Math.floor(diffSec / 3600);
    const minutes = Math.floor((diffSec % 3600) / 60);
    const seconds = diffSec % 60;
    return { hours: Math.min(999, hours), minutes, seconds };
  }, [cardExpiresAt, anchoredHoursTargetMs, fallbackEndIso, nowMs]);
}

interface PromoBannerCardProps {
  item: PromoBannerItem;
  products?: Product[];
  productIndex?: PromoProductIndex;
  countdownEndTime?: string;
  compactDensity?: boolean;
  onSelect?: (item: PromoBannerItem) => void;
  onSelectProduct?: (product: Product) => void;
  onShowAllOffers?: () => void;
  onAddToCart?: (product: Product, qty?: number) => void;
  previewOnly?: boolean;
}

export const PromoBannerCard: React.FC<PromoBannerCardProps> = React.memo(({
  item,
  products = [],
  productIndex: propProductIndex,
  countdownEndTime,
  compactDensity = false,
  onSelect,
  onSelectProduct,
  onShowAllOffers,
  onAddToCart,
  previewOnly = false,
}) => {
  const [imgError, setImgError] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [saveDataUnlocked, setSaveDataUnlocked] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoContainerRef = useRef<HTMLDivElement>(null);
  const editorialMediaRef = useRef<HTMLDivElement>(null);
  const isVideoInViewport = useElementViewportVisibility(videoContainerRef);
  const isEditorialInViewport = useElementViewportVisibility(editorialMediaRef);
  const prefersSaveData = usePrefersSaveData();
  const shouldDeferForSaveData =
    prefersSaveData && !saveDataUnlocked && !previewOnly;
  const timerEnabled = item.showFlashTimer !== false;
  const useCustomDesign = item.customColorsEnabled !== false;
  const customCardBg = useCustomDesign ? sanitizeHexColor(item.cardBgColor) : undefined;
  const customCardBgEnd = useCustomDesign ? sanitizeHexColor(item.cardBgColorEnd) : undefined;
  const customCardBorder = useCustomDesign ? sanitizeHexColor(item.cardBorderColor) : undefined;
  const customItemTitleColor = sanitizeHexColor(item.titleColor);
  const customItemBadgeStyle = getSolidBadgeStyle(item.badgeColor);
  const customItemSubtitleColor = sanitizeHexColor(item.subtitleColor);
  const customItemExtraColor = sanitizeHexColor(item.extraColor);
  const hasCustomCardBg = Boolean(customCardBg || customCardBgEnd);
  const customCardSurfaceStyle = buildSurfaceStyle(
    customCardBg,
    customCardBgEnd,
    customCardBorder
  );
  const isCustomCardDark = isDarkOpaqueColor(customCardBg || customCardBgEnd);
  const cardTimerTheme = resolveFlashTimerTheme(
    item.timerColor,
    useCustomDesign ? 'amber' : 'clean'
  );
  const cardTimerOpacityStyle: React.CSSProperties | undefined =
    typeof item.timerOpacity === 'number' && Number.isFinite(item.timerOpacity)
      ? { opacity: Math.max(0, Math.min(1, item.timerOpacity / 100)) }
      : undefined;
  const { hours, minutes, seconds } = useRemainingHms(
    timerEnabled,
    item.timerExpiresAt,
    item.timerHours,
    countdownEndTime
  );

  const editorialImages = useMemo(() => {
    const list = (item.images && item.images.length > 0 ? item.images : [item.image])
      .map((src) => (src || '').trim())
      .filter(Boolean)
      .slice(0, 4);
    return list.length > 0 ? list : item.image ? [item.image] : [];
  }, [item.images, item.image]);

  const activeEditorialImage =
    editorialImages[activeSlideIdx % Math.max(1, editorialImages.length)] || item.image;

  const parsedVideo = useMemo(() => parseVideoSource(item.videoUrl), [item.videoUrl]);

  const resolvedIndex = useMemo(
    () => propProductIndex || buildPromoProductIndex(products),
    [propProductIndex, products]
  );

  const explicitLinkProductId = extractProductIdFromLink(item.linkUrl);

  const matchedProduct = useMemo(() => {
    if (item.isFreeCard) return undefined;

    const targetProdId = item.productId || explicitLinkProductId;
    const activeById = targetProdId
      ? resolvedIndex.byId.get(targetProdId)
      : undefined;

    if (
      item.variant === 'editorial-promo' &&
      item.mediaMode !== 'video' &&
      activeEditorialImage
    ) {
      const ownImages = activeById
        ? [activeById.image, ...(activeById.additionalImages || [])]
        : [];
      if (!ownImages.includes(activeEditorialImage)) {
        const slideProduct = resolvedIndex.byImage.get(activeEditorialImage);
        if (slideProduct) return slideProduct;
      }
    }

    if (activeById) return activeById;

    if (item.image) {
      const byImage = resolvedIndex.byImage.get(item.image);
      if (byImage) return byImage;
    }

    if (item.title?.trim()) {
      const normTitle = item.title.trim().toLowerCase();
      const byTitle = products.find(
        (p) =>
          p.isActive !== false &&
          (p.title.toLowerCase().includes(normTitle) ||
            normTitle.includes(p.title.toLowerCase().slice(0, 20)))
      );
      if (byTitle) return byTitle;
    }

    if (item.categoryId && item.categoryId !== 'all') {
      const byCat = resolvedIndex.byCategory.get(item.categoryId);
      if (byCat) return byCat;
    }

    return resolvedIndex.firstActive;
  }, [
    item.isFreeCard,
    item.productId,
    item.variant,
    item.mediaMode,
    item.image,
    item.title,
    item.categoryId,
    explicitLinkProductId,
    activeEditorialImage,
    resolvedIndex,
    products,
  ]);

  const safeLink = useMemo(() => sanitizePromoLinkUrl(item.linkUrl), [item.linkUrl]);
  const dynamicTargetHref = useMemo(() => {
    if (item.variant === 'flash-list') {
      return '#ofertas';
    }
    if (item.isFreeCard) {
      if (safeLink?.href) return safeLink.href;
      if (item.categoryId && item.categoryId !== 'all') {
        return buildCategoryHref(item.categoryId);
      }
      return undefined;
    }
    if (safeLink?.kind === 'external') {
      return safeLink.href;
    }
    if (matchedProduct) {
      if (safeLink && !explicitLinkProductId) {
        return safeLink.href;
      }
      return buildProductDetailHref(matchedProduct.id);
    }
    if (safeLink?.href) return safeLink.href;
    if (item.categoryId && item.categoryId !== 'all') {
      return buildCategoryHref(item.categoryId);
    }
    return '#catalogo';
  }, [
    item.variant,
    item.isFreeCard,
    item.categoryId,
    safeLink,
    explicitLinkProductId,
    matchedProduct,
  ]);
  const manualPrice =
    typeof item.customPrice === 'number' &&
    Number.isFinite(item.customPrice) &&
    item.customPrice > 0
      ? item.customPrice
      : undefined;
  const manualOriginalPrice =
    typeof item.customOriginalPrice === 'number' &&
    Number.isFinite(item.customOriginalPrice) &&
    item.customOriginalPrice > 0
      ? item.customOriginalPrice
      : undefined;

  useEffect(() => {
    setImgError(false);
  }, [item.image, activeEditorialImage]);

  useEffect(() => {
    setVideoError(false);
    setSaveDataUnlocked(false);
  }, [item.videoUrl]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || shouldDeferForSaveData) return;
    if (!isVideoInViewport) {
      if (!el.paused) el.pause();
    } else if (el.paused) {
      el.defaultMuted = true;
      el.muted = isMuted;
      void el.play().catch(() => {});
    }
  }, [isVideoInViewport, isMuted, shouldDeferForSaveData]);

  useEffect(() => {
    if (activeSlideIdx >= editorialImages.length) {
      setActiveSlideIdx(0);
    }
  }, [editorialImages.length, activeSlideIdx]);

  useCarouselImagePreload({
    imageUrls: editorialImages,
    currentIndex: activeSlideIdx,
    enabled:
      item.variant === 'editorial-promo' &&
      !(item.mediaMode === 'video' && Boolean(parsedVideo)) &&
      editorialImages.length > 1 &&
      isEditorialInViewport &&
      !previewOnly,
    prefersSaveData,
  });

  useEffect(() => {
    const showVideoInEditorial = item.mediaMode === 'video' && Boolean(parsedVideo);
    if (
      item.variant !== 'editorial-promo' ||
      showVideoInEditorial ||
      editorialImages.length <= 1 ||
      !isEditorialInViewport ||
      previewOnly
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setActiveSlideIdx((prev) => (prev + 1) % editorialImages.length);
    }, 3500);
    return () => window.clearInterval(timer);
  }, [
    item.variant,
    item.mediaMode,
    parsedVideo,
    editorialImages.length,
    isEditorialInViewport,
    previewOnly,
  ]);

  const handleToggleMute = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
    }
  };

  const openClickedProductOnly = () => {
    if (previewOnly) return;
    if (!item.isFreeCard && matchedProduct) {
      if (safeLink && !explicitLinkProductId) {
        onSelect?.(item);
        return;
      }
      if (onSelectProduct) {
        onSelectProduct(matchedProduct);
        return;
      }
    }
    onSelect?.(item);
  };

  const isExternalAnchor = !previewOnly && safeLink?.kind === 'external';
  const hasCardAnchor = !previewOnly && Boolean(dynamicTargetHref);
  const externalAnchorProps = hasCardAnchor
    ? isExternalAnchor && safeLink
      ? {
          href: safeLink.href,
          target: '_blank' as const,
          rel: 'noopener noreferrer',
          'aria-label': `${item.title || 'Tarjeta promocional'} - Abrir enlace`,
        }
      : {
          href: dynamicTargetHref!,
          draggable: false,
          onClick: (e: React.MouseEvent) => {
            e.preventDefault();
            openClickedProductOnly();
          },
          'aria-label': `${matchedProduct?.title || item.title || 'Tarjeta promocional'} - Ver detalle`,
        }
    : {};

  const spanClass =
    item.colSpan === 2
      ? previewOnly
        ? 'w-full'
        : 'col-span-2'
      : '';

  const minHeightClass = compactDensity
    ? 'min-h-[255px] sm:min-h-[270px]'
    : 'min-h-[295px] sm:min-h-[325px]';

  const showCardVideo =
    Boolean(parsedVideo) &&
    !videoError &&
    (item.mediaMode === 'video' ||
      (item.variant === 'video-promo' && item.mediaMode !== 'images'));

  const renderInlineVideoPlayer = (
    poster: string | undefined,
    titleText: string,
    controlsPosition: 'bottom-right' | 'top-right' = 'bottom-right',
    mediaClassName = 'w-full h-full object-cover',
    videoAspectRatio?: string,
    videoResponsiveAspectRatios?: ResponsiveVideoAspectMap
  ) => {
    if (!parsedVideo) return null;
    if (parsedVideo.type === 'iframe') {
      return (
        <iframe
          src={parsedVideo.src}
          title={titleText}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          className="w-full h-full pointer-events-none"
        />
      );
    }

    const posClass =
      controlsPosition === 'top-right'
        ? 'top-1.5 right-1.5'
        : 'bottom-1.5 right-1.5';

    if (shouldDeferForSaveData) {
      return (
        <>
          {poster ? (
            <img
              src={poster}
              alt={titleText}
              loading="lazy"
              decoding="async"
              className={mediaClassName}
            />
          ) : (
            <div className="w-full h-full bg-slate-900" />
          )}
          <span
            role="button"
            tabIndex={0}
            aria-label="Reproducir video (ahorro de datos)"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setSaveDataUnlocked(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                setSaveDataUnlocked(true);
              }
            }}
            className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/35 hover:bg-slate-950/45 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full glass-btn-overlay text-[10px] font-bold">
              <Play className="w-3 h-3 fill-current" />
              <span>Reproducir</span>
            </span>
          </span>
        </>
      );
    }

    return (
      <>
        <ResponsiveBannerVideo
          src={(item.videoUrl || '').trim() || parsedVideo.src}
          poster={poster || undefined}
          title={titleText}
          aspectRatio={videoAspectRatio}
          responsiveAspectRatios={videoResponsiveAspectRatios}
          fillContainer
          videoRef={videoRef}
          autoPlay={isVideoInViewport}
          muted={isMuted}
          loop
          preload={isVideoInViewport ? 'metadata' : 'none'}
          onCanPlay={(e) => {
            const el = e.currentTarget;
            el.defaultMuted = true;
            el.muted = isMuted;
            if (isVideoInViewport && el.paused) {
              void el.play().catch(() => {});
            }
          }}
          onError={() => setVideoError(true)}
          className={mediaClassName}
        />
        <div className={`absolute ${posClass} z-20 flex items-center gap-1`}>
          <span
            role="button"
            tabIndex={0}
            aria-label={isMuted ? 'Activar sonido' : 'Silenciar video'}
            onClick={handleToggleMute}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleToggleMute(e as unknown as React.MouseEvent);
              }
            }}
            className="w-6 h-6 rounded-full glass-btn-overlay flex items-center justify-center cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
          </span>
        </div>
      </>
    );
  };

  // ===========================================================================
  // ESTILO 1: TARJETA EDITORIAL MERCADO LIBRE (Crema cálido, cápsulas + 4 fotos o video)
  // ===========================================================================
  if (item.variant === 'editorial-promo') {
    const theme = item.themeStyle || 'warm-cream';
    const isDark = hasCustomCardBg
      ? isCustomCardDark
      : useCustomDesign && theme === 'dark-slate';

    const bgClasses = hasCustomCardBg
      ? customCardBorder
        ? ''
        : 'border-white/75 dark:border-white/15'
      : !useCustomDesign
        ? 'bg-white/82 dark:bg-slate-900/78 border-white/85 dark:border-white/14'
        : theme === 'sky-light'
          ? 'bg-gradient-to-b from-[#E8F4FD]/84 via-[#DCEEFF]/78 to-[#CCE4FA]/82 border-white/80 dark:from-slate-800/82 dark:via-slate-900/78 dark:to-slate-950/84 dark:border-white/14'
          : theme === 'orange-light'
            ? 'bg-gradient-to-b from-[#FFF4EB]/84 via-[#FDE8D7]/78 to-[#FAD8BF]/82 border-white/80 dark:from-slate-800/82 dark:via-slate-900/78 dark:to-slate-950/84 dark:border-white/14'
            : theme === 'dark-slate'
              ? 'bg-gradient-to-b from-slate-900/86 via-slate-900/82 to-slate-950/88 border-white/18'
              : 'bg-gradient-to-b from-[#F1EFE9]/86 via-[#EAE5DC]/80 to-[#DFD8CA]/82 border-white/75 dark:from-slate-800/82 dark:via-slate-900/78 dark:to-slate-950/84 dark:border-white/14';

    const titleColor = hasCustomCardBg
      ? isCustomCardDark
        ? 'text-white'
        : 'text-slate-900 dark:text-slate-100'
      : !useCustomDesign
        ? 'text-slate-900 dark:text-slate-100'
        : isDark
          ? 'text-white'
          : 'text-[#3A281A] dark:text-slate-100';

    const pillPrimaryBg = !useCustomDesign
      ? 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
      : theme === 'sky-light'
        ? 'bg-[#0284C7] text-white'
        : theme === 'orange-light'
          ? 'bg-[#EA580C] text-white'
          : theme === 'dark-slate'
            ? 'bg-[#EA580C] text-white'
            : 'bg-[#3D2818] text-white dark:bg-[#0284C7]';

    const badgeParts = (item.badge || '').trim().split(/\s+/).filter(Boolean);
    const hasPrefixHasta = badgeParts[0]?.toUpperCase() === 'HASTA' && badgeParts.length > 1;
    const badgeMain = hasPrefixHasta ? badgeParts.slice(1).join(' ') : item.badge;
    const showVideo = showCardVideo;
    const editorialPrice = item.isFreeCard ? manualPrice : manualPrice;
    const editorialOriginalPrice = item.isFreeCard ? manualOriginalPrice : manualOriginalPrice;

    const CardTag = hasCardAnchor ? 'a' : 'div';

    return (
      <CardTag
        {...externalAnchorProps}
        style={customCardSurfaceStyle}
        className={`group glass-card-frame relative overflow-hidden rounded-2xl border hover:scale-[1.015] transition duration-300 ease-out flex flex-col justify-between text-center no-underline ${
          compactDensity ? 'p-2.5 sm:p-3' : 'p-3 sm:p-3.5'
        } ${minHeightClass} h-full w-full ${bgClasses} ${spanClass} ${
          previewOnly ? '' : 'cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0EA5E9]'
        }`}
      >
        {/* Bloque tipográfico superior fiel al estilo de la imagen */}
        <div className="relative z-10 flex flex-col items-center gap-1.5 pt-0.5">
          <h3
            style={customItemTitleColor ? { color: customItemTitleColor } : undefined}
            className={`${
              compactDensity ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'
            } font-extrabold leading-[1.12] tracking-tight text-balance ${
              customItemTitleColor ? '' : titleColor
            }`}
          >
            {item.title || 'Esenciales para tu hogar'}
          </h3>

          {/* Cápsula principal de descuento / etiqueta */}
          {badgeMain && (() => {
            const editorialOfferStyle = getSolidBadgeStyle(
              item.badgeColor || item.offerBadgeColor || matchedProduct?.offerBadgeColor
            );
            return (
              <div
                style={editorialOfferStyle}
                className={`inline-flex items-baseline justify-center gap-1 rounded-full px-2.5 py-0.5 max-w-full border ${
                  editorialOfferStyle
                    ? 'glass-badge-custom'
                    : `${pillPrimaryBg} border-white/35 backdrop-blur-md shadow-xs`
                }`}
              >
                {hasPrefixHasta && (
                  <span className="text-[9px] font-bold uppercase tracking-wide opacity-90">
                    HASTA
                  </span>
                )}
                <span className="text-[11px] sm:text-xs font-black tracking-tight tabular-nums truncate">
                  {badgeMain}
                </span>
              </div>
            );
          })()}

          {typeof editorialPrice === 'number' && (
            <div className="inline-flex flex-wrap items-baseline justify-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/85 dark:bg-slate-900/80 border border-white/70 dark:border-white/15 shadow-2xs">
              <span className="text-xs sm:text-sm font-black tabular-nums text-slate-950 dark:text-white">
                {formatARS(editorialPrice)}
              </span>
              {typeof editorialOriginalPrice === 'number' &&
                editorialOriginalPrice > editorialPrice && (
                  <span className="text-[10px] line-through tabular-nums text-slate-400">
                    {formatARS(editorialOriginalPrice)}
                  </span>
                )}
            </div>
          )}

          {/* Cápsula blanca secundaria de cuotas / extra */}
          {item.installmentsText && (
            <div className="inline-flex items-center justify-center rounded-full glass-badge-neutral px-2.5 py-0.5 max-w-full">
              <span
                style={customItemExtraColor ? { color: customItemExtraColor } : undefined}
                className={`text-[9px] font-extrabold leading-tight truncate ${
                  customItemExtraColor ? '' : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {item.installmentsText}
              </span>
            </div>
          )}

          {item.subtitle && (() => {
            if (customItemSubtitleColor) {
              return (
                <p
                  style={{ color: customItemSubtitleColor }}
                  className="text-[9px] font-bold leading-tight line-clamp-1"
                >
                  {item.subtitle}
                </p>
              );
            }
            const customEditorialShipping = getShippingLabelStyle(item.freeShippingColor);
            return (
              <p
                style={customEditorialShipping.style}
                className={`text-[9px] leading-tight line-clamp-1 ${
                  customEditorialShipping.isLightPill
                    ? 'glass-badge-custom px-2 py-0.5 rounded-md border font-bold'
                    : customEditorialShipping.style
                      ? 'font-bold'
                      : /env[ií]o gratis|llega gratis/i.test(item.subtitle)
                        ? 'glass-badge-sky px-2 py-0.5 rounded-md font-bold'
                        : isDark
                          ? 'text-slate-400'
                          : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {item.subtitle}
              </p>
            );
          })()}

          {timerEnabled && (
            <span
              aria-label={`Tiempo restante ${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`}
              style={cardTimerOpacityStyle}
              className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-sm shadow-2xs text-[9px] font-extrabold tabular-nums border ${cardTimerTheme.badgeClass}`}
            >
              <Zap className={`w-2.5 h-2.5 shrink-0 ${cardTimerTheme.iconClass}`} />
              <span>{pad2(hours)}</span>
              <span>:</span>
              <span>{pad2(minutes)}</span>
              <span>:</span>
              <span>{pad2(seconds)}</span>
            </span>
          )}
        </div>

        {/* Zona multimedia inferior: Video o Carrusel de hasta 4 fotos */}
        <div
          ref={editorialMediaRef}
          className="relative z-10 mt-2 flex-1 flex items-end justify-center min-h-[105px]"
        >
          {showVideo && parsedVideo ? (
            <div
              ref={videoContainerRef}
              className={`relative w-full ${
                item.colSpan === 2
                  ? 'aspect-[16/9] sm:aspect-[21/9]'
                  : 'aspect-[16/10] sm:aspect-[16/9]'
              } rounded-lg overflow-hidden bg-slate-950 border border-black/10 shadow-xs`}
            >
              {parsedVideo.type === 'iframe' ? (
                <iframe
                  src={parsedVideo.src}
                  title={item.title}
                  loading="lazy"
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full pointer-events-none"
                />
              ) : shouldDeferForSaveData ? (
                <>
                  {activeEditorialImage ? (
                    <img
                      src={activeEditorialImage}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-slate-900" />
                  )}
                  <span
                    role="button"
                    tabIndex={0}
                    aria-label="Reproducir video (ahorro de datos)"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setSaveDataUnlocked(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        setSaveDataUnlocked(true);
                      }
                    }}
                    className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/35 hover:bg-slate-950/45 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full glass-btn-overlay text-[10px] font-bold">
                      <Play className="w-3 h-3 fill-current" />
                      <span>Reproducir</span>
                    </span>
                  </span>
                </>
              ) : (
                <>
                  <ResponsiveBannerVideo
                    src={(item.videoUrl || '').trim() || parsedVideo.src}
                    poster={activeEditorialImage || undefined}
                    title={item.title}
                    responsiveAspectRatios={
                      item.colSpan === 2
                        ? { mobile: '16/9', tablet: '21/9', desktop: '21/9' }
                        : { mobile: '16/10', tablet: '16/9', desktop: '16/9' }
                    }
                    fillContainer
                    videoRef={videoRef}
                    autoPlay={isVideoInViewport}
                    muted={isMuted}
                    loop
                    preload={isVideoInViewport ? 'metadata' : 'none'}
                    onCanPlay={(e) => {
                      const el = e.currentTarget;
                      el.defaultMuted = true;
                      el.muted = isMuted;
                      if (isVideoInViewport && el.paused) {
                        void el.play().catch(() => {});
                      }
                    }}
                    onError={() => setVideoError(true)}
                  />
                  <div className="absolute bottom-1.5 right-1.5 z-20 flex items-center gap-1">
                    <span
                      role="button"
                      tabIndex={0}
                      aria-label={isMuted ? 'Activar sonido' : 'Silenciar video'}
                      onClick={handleToggleMute}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleToggleMute(e as unknown as React.MouseEvent);
                        }
                      }}
                      className="w-6 h-6 rounded-full glass-btn-overlay flex items-center justify-center cursor-pointer"
                    >
                      {isMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                    </span>
                  </div>
                </>
              )}
            </div>
          ) : !imgError && activeEditorialImage ? (
            <OptimizedImage
              src={activeEditorialImage}
              alt={item.imageAlt || item.title}
              imageVariant="card"
              loading="lazy"
              decoding="async"
              onError={() => setImgError(true)}
              className="w-full h-28 sm:h-32 object-contain object-bottom rounded-lg transition-transform duration-500 group-hover:scale-105 mix-blend-multiply dark:mix-blend-normal"
            />
          ) : (
            <div className="w-full h-24 rounded-lg bg-black/5 dark:bg-white/5 flex items-center justify-center text-slate-400">
              <Tag className="w-8 h-8" />
            </div>
          )}
        </div>

        {/* Puntos indicadores inferiores del carrusel */}
        <div
          aria-label="Imágenes del banner"
          className="relative z-10 flex items-center justify-center gap-1 pt-1.5"
        >
          {!showVideo ? (
            editorialImages.map((_, idx) => {
              const isCurrent = idx === activeSlideIdx % editorialImages.length;
              return (
                <span
                  key={idx}
                  role="button"
                  tabIndex={0}
                  aria-label={`Ver imagen ${idx + 1} de ${editorialImages.length}`}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setActiveSlideIdx(idx);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      e.stopPropagation();
                      setActiveSlideIdx(idx);
                    }
                  }}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    isCurrent
                      ? useCustomDesign
                        ? 'w-3 bg-[#0EA5E9]'
                        : 'w-3 bg-slate-800 dark:bg-slate-200'
                      : 'w-1.5 bg-slate-400/50 hover:bg-slate-500/80'
                  }`}
                />
              );
            })
          ) : (
            <span className={`inline-flex items-center gap-1 text-[10px] font-semibold ${isDark ? 'text-slate-300' : 'text-slate-600 dark:text-slate-300'}`}>
              <Film className="w-3 h-3" />
              <span>Video</span>
            </span>
          )}
        </div>
      </CardTag>
    );
  }

  // ===========================================================================
  // ESTILO 2: VIDEO / CLIPS VERTICAL (estilo tarjeta de video inferior derecha)
  // ===========================================================================
  if (item.variant === 'video-promo') {
    const displayTitle = item.title?.trim() || matchedProduct?.title || 'Producto en video';
    const posterSrc = item.image?.trim() || matchedProduct?.image || '';
    const displayPrice = item.isFreeCard
      ? manualPrice
      : manualPrice ?? matchedProduct?.price;
    const displayOriginalPrice = item.isFreeCard
      ? manualOriginalPrice
      : manualOriginalPrice ?? matchedProduct?.originalPrice;
    const discountPct =
      typeof displayPrice === 'number' &&
      typeof displayOriginalPrice === 'number' &&
      displayOriginalPrice > displayPrice
        ? computeDiscountPct(displayPrice, displayOriginalPrice)
        : item.isFreeCard || manualPrice !== undefined || manualOriginalPrice !== undefined
          ? 0
          : matchedProduct
            ? getDiscountPct(matchedProduct)
            : 0;
    const hasPlayableVideo = showCardVideo;

    const CardTag = hasCardAnchor ? 'a' : 'div';

    if (!useCustomDesign) {
      return (
        <CardTag
          {...externalAnchorProps}
          style={customCardSurfaceStyle}
          className={`group no-underline ${
            hasCustomCardBg ? 'glass-card-frame' : 'glass-product-card'
          } rounded-2xl ${
            customCardBorder ? 'border' : ''
          } hover:scale-[1.015] transition duration-300 ease-out overflow-hidden flex flex-col justify-between text-left ${minHeightClass} h-full w-full ${spanClass} ${
            previewOnly
              ? ''
              : 'cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-slate-400'
          }`}
        >
          <div
            ref={videoContainerRef}
            className={`relative ${
              item.colSpan === 2 ? 'aspect-[4/3] sm:aspect-[16/9]' : 'aspect-square'
            } w-full overflow-hidden bg-slate-100 dark:bg-slate-800 flex items-center justify-center`}
          >
            {hasPlayableVideo && parsedVideo ? (
              renderInlineVideoPlayer(
                posterSrc,
                displayTitle,
                'top-right',
                'w-full h-full object-cover',
                undefined,
                item.colSpan === 2
                  ? { mobile: '4/3', tablet: '16/9', desktop: '16/9' }
                  : { mobile: '1/1', tablet: '1/1', desktop: '1/1' }
              )
            ) : !imgError && posterSrc ? (
              <OptimizedImage
                src={posterSrc}
                alt={item.imageAlt || displayTitle}
                imageVariant="card"
                loading="lazy"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <Film className="w-9 h-9 text-slate-400" />
            )}

            <span
              style={customItemBadgeStyle}
              className={`absolute top-1.5 left-1.5 z-10 inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-xs border ${
                customItemBadgeStyle
                  ? ''
                  : 'bg-white/95 dark:bg-slate-900/95 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700'
              }`}
            >
              <Play className="w-2.5 h-2.5 shrink-0" />
              <span className="truncate max-w-[75px]">{item.badge || 'Video'}</span>
            </span>

            {timerEnabled && (
              <span
                style={cardTimerOpacityStyle}
                className={`absolute bottom-1.5 left-1.5 z-10 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-xs border text-[9px] font-extrabold tabular-nums shadow-2xs ${cardTimerTheme.badgeClass}`}
              >
                <Zap className={`w-2.5 h-2.5 shrink-0 ${cardTimerTheme.iconClass}`} />
                <span>{pad2(hours)}</span>:<span>{pad2(minutes)}</span>:
                <span>{pad2(seconds)}</span>
              </span>
            )}
          </div>

          <div className="p-2.5 flex-1 flex flex-col justify-between gap-1 text-left">
            <div className="space-y-0.5">
              {(item.subtitle || matchedProduct?.categoryLabel) && (() => {
                if (customItemSubtitleColor) {
                  return (
                    <p
                      style={{ color: customItemSubtitleColor }}
                      className="text-[10px] font-bold truncate"
                    >
                      {item.subtitle || matchedProduct?.categoryLabel}
                    </p>
                  );
                }
                const customVidShip = getShippingLabelStyle(item.freeShippingColor);
                return (
                  <p
                    style={customVidShip.style}
                    className={`text-[10px] font-medium truncate ${
                      customVidShip.isLightPill
                        ? 'inline-block px-1.5 py-0.5 rounded-xs border font-bold leading-none'
                        : customVidShip.style
                          ? 'font-bold'
                          : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {item.subtitle || matchedProduct?.categoryLabel}
                  </p>
                );
              })()}
              <h3
                style={customItemTitleColor ? { color: customItemTitleColor } : undefined}
                className={`text-xs font-semibold leading-snug line-clamp-2 ${
                  customItemTitleColor ? '' : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {displayTitle}
              </h3>
            </div>

            {typeof displayPrice === 'number' && (
              <div className="flex items-center justify-between gap-1 pt-0.5">
                <div className="flex flex-wrap items-baseline gap-1.5 min-w-0">
                  <span className="text-sm sm:text-base font-bold text-slate-950 dark:text-white tabular-nums tracking-tight">
                    {formatARS(displayPrice)}
                  </span>
                  {typeof displayOriginalPrice === 'number' &&
                    displayOriginalPrice > displayPrice && (
                      <span className="text-[10px] line-through tabular-nums text-slate-400 dark:text-slate-500">
                        {formatARS(displayOriginalPrice)}
                      </span>
                    )}
                </div>
                {discountPct > 0 && (() => {
                  const vidOfferStyle = getSolidBadgeStyle(
                    item.offerBadgeColor || matchedProduct?.offerBadgeColor
                  );
                  return (
                    <span
                      style={vidOfferStyle}
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded-xs leading-none tabular-nums border shrink-0 ${
                        vidOfferStyle
                          ? ''
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {discountPct}% OFF
                    </span>
                  );
                })()}
              </div>
            )}
          </div>
        </CardTag>
      );
    }

    return (
      <CardTag
        {...externalAnchorProps}
        style={customCardSurfaceStyle}
        className={`group no-underline glass-card-frame relative overflow-hidden rounded-2xl border ${
          customCardBorder ? '' : 'border-white/30 dark:border-white/15'
        } ${hasCustomCardBg ? '' : 'bg-slate-950/90'} hover:scale-[1.015] transition duration-300 ease-out flex flex-col justify-between text-left ${minHeightClass} ${
          item.colSpan === 2
            ? 'aspect-[4/3] sm:aspect-[16/10]'
            : 'aspect-[2/3] sm:aspect-[3/4]'
        } h-full w-full ${spanClass} ${
          previewOnly ? '' : 'cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0EA5E9]'
        }`}
      >
        <div
          ref={videoContainerRef}
          className={`absolute inset-0 overflow-hidden ${
            hasCustomCardBg ? '' : 'bg-slate-950'
          }`}
        >
          {hasPlayableVideo && parsedVideo ? (
            parsedVideo.type === 'iframe' ? (
              <iframe
                src={parsedVideo.src}
                title={displayTitle}
                loading="lazy"
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                className="w-full h-full pointer-events-none scale-[1.04]"
              />
            ) : shouldDeferForSaveData ? (
              <>
                {posterSrc ? (
                  <img
                    src={posterSrc}
                    alt={item.imageAlt || displayTitle}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover opacity-85"
                  />
                ) : (
                  <div className="w-full h-full bg-slate-900" />
                )}
                <span
                  role="button"
                  tabIndex={0}
                  aria-label="Reproducir video (ahorro de datos)"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSaveDataUnlocked(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      e.stopPropagation();
                      setSaveDataUnlocked(true);
                    }
                  }}
                  className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/35 hover:bg-slate-950/45 transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-btn-overlay text-[11px] font-bold">
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Reproducir</span>
                  </span>
                </span>
              </>
            ) : (
              <ResponsiveBannerVideo
                src={(item.videoUrl || '').trim() || parsedVideo.src}
                poster={posterSrc || undefined}
                title={displayTitle}
                responsiveAspectRatios={
                  item.colSpan === 2
                    ? { mobile: '4/3', tablet: '16/10', desktop: '16/10' }
                    : { mobile: '2/3', tablet: '3/4', desktop: '3/4' }
                }
                fillContainer
                videoRef={videoRef}
                autoPlay={isVideoInViewport}
                muted={isMuted}
                loop
                preload={isVideoInViewport ? 'metadata' : 'none'}
                onCanPlay={(e) => {
                  const el = e.currentTarget;
                  el.defaultMuted = true;
                  el.muted = isMuted;
                  if (isVideoInViewport && el.paused) {
                    void el.play().catch(() => {});
                  }
                }}
                onError={() => setVideoError(true)}
              />
            )
          ) : !imgError && posterSrc ? (
            <OptimizedImage
              src={posterSrc}
              alt={item.imageAlt || displayTitle}
              imageVariant="card"
              loading="lazy"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-700 scale-105 group-hover:scale-110"
            />
          ) : (
            <div
              className={`w-full h-full flex items-center justify-center ${
                hasCustomCardBg
                  ? isCustomCardDark
                    ? 'text-white/60'
                    : 'text-slate-600'
                  : 'bg-slate-900 text-slate-600'
              }`}
            >
              <Film className="w-10 h-10" />
            </div>
          )}

          {hasCustomCardBg ? (
            (hasPlayableVideo || (!imgError && posterSrc)) && (
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `linear-gradient(to top, ${customCardBg || customCardBgEnd} 0%, color-mix(in srgb, ${customCardBgEnd || customCardBg} 45%, transparent) 55%, color-mix(in srgb, ${customCardBg || customCardBgEnd} 15%, transparent) 100%)`,
                }}
              />
            )
          ) : (
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/35 to-slate-950/25" />
          )}
        </div>

        {/* Barra superior: etiqueta ▶ estilo Clips + controles de video/carrito */}
        <div className="relative z-10 p-2.5 flex items-center justify-between gap-1.5 w-full">
          <span
            style={customItemBadgeStyle}
            className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md border ${
              customItemBadgeStyle
                ? 'glass-badge-custom'
                : 'text-white bg-slate-950/55 backdrop-blur-md border-white/25'
            }`}
          >
            <Play className="w-2.5 h-2.5 shrink-0 fill-current" />
            <span className="truncate max-w-[75px]">{item.badge || 'Video'}</span>
          </span>

          {hasPlayableVideo && parsedVideo?.type === 'video' ? (
            <div className="flex items-center gap-1">
              <span
                role="button"
                tabIndex={0}
                aria-label={isMuted ? 'Activar sonido' : 'Silenciar video'}
                onClick={handleToggleMute}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleToggleMute(e as unknown as React.MouseEvent);
                  }
                }}
                className="w-6 h-6 rounded-full glass-btn-overlay flex items-center justify-center cursor-pointer"
              >
                {isMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
              </span>
            </div>
          ) : (
            matchedProduct && !previewOnly && (
              <span
                role="button"
                tabIndex={0}
                aria-label={`Agregar ${displayTitle} al carrito`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onAddToCart?.(matchedProduct, 1);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    e.stopPropagation();
                    onAddToCart?.(matchedProduct, 1);
                  }
                }}
                className="w-7 h-7 rounded-full glass-btn-icon hover:bg-[#0EA5E9] hover:border-[#0EA5E9] text-[#0284C7] hover:text-white flex items-center justify-center cursor-pointer"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
              </span>
            )
          )}
        </div>

        {/* Parte inferior: reloj + título + precio */}
        <div className="relative z-10 p-2.5 sm:p-3 space-y-1 w-full">
          {timerEnabled && (
            <span
              aria-label={`Tiempo restante ${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`}
              style={cardTimerOpacityStyle}
              className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-sm border shadow-xs text-[9px] font-extrabold tabular-nums ${cardTimerTheme.badgeClass}`}
            >
              <Zap className={`w-2.5 h-2.5 shrink-0 ${cardTimerTheme.iconClass}`} />
              <span>{pad2(hours)}</span>
              <span>:</span>
              <span>{pad2(minutes)}</span>
              <span>:</span>
              <span>{pad2(seconds)}</span>
            </span>
          )}

          {(item.subtitle || matchedProduct?.categoryLabel) && (() => {
            if (customItemSubtitleColor) {
              return (
                <p
                  style={{ color: customItemSubtitleColor }}
                  className="text-[10px] font-bold truncate"
                >
                  {item.subtitle || matchedProduct?.categoryLabel}
                </p>
              );
            }
            const customVidShip = getShippingLabelStyle(item.freeShippingColor);
            return (
              <p
                style={customVidShip.style}
                className={`text-[10px] font-medium truncate ${
                  customVidShip.isLightPill
                    ? 'inline-block px-1.5 py-0.5 rounded-xs border font-bold leading-none'
                    : customVidShip.style
                      ? 'font-bold'
                      : hasCustomCardBg && !isCustomCardDark
                        ? 'text-slate-700'
                        : 'text-slate-300'
                }`}
              >
                {item.subtitle || matchedProduct?.categoryLabel}
              </p>
            );
          })()}

          <h3
            style={customItemTitleColor ? { color: customItemTitleColor } : undefined}
            className={`text-xs sm:text-sm font-extrabold leading-tight line-clamp-2 ${
              customItemTitleColor
                ? ''
                : hasCustomCardBg && !isCustomCardDark
                  ? 'text-slate-950'
                  : 'text-white'
            }`}
          >
            {displayTitle}
          </h3>

          {typeof displayPrice === 'number' && (
            <div className="flex items-center justify-between gap-1 pt-0.5">
              <div className="flex flex-wrap items-baseline gap-1.5 min-w-0">
                <span
                  className={`text-sm sm:text-base font-black tabular-nums tracking-tight ${
                    hasCustomCardBg && !isCustomCardDark ? 'text-slate-950' : 'text-white'
                  }`}
                >
                  {formatARS(displayPrice)}
                </span>
                {typeof displayOriginalPrice === 'number' &&
                  displayOriginalPrice > displayPrice && (
                    <span
                      className={`text-[10px] line-through tabular-nums ${
                        hasCustomCardBg && !isCustomCardDark ? 'text-slate-500' : 'text-slate-300'
                      }`}
                    >
                      {formatARS(displayOriginalPrice)}
                    </span>
                  )}
              </div>
              {discountPct > 0 && (() => {
                const vidOfferStyle = getSolidBadgeStyle(
                  item.offerBadgeColor || matchedProduct?.offerBadgeColor
                );
                return (
                  <span
                    style={vidOfferStyle}
                    className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md leading-none tabular-nums shrink-0 ${
                      vidOfferStyle ? 'glass-badge-custom border' : 'glass-badge-amber'
                    }`}
                  >
                    {discountPct}% OFF
                  </span>
                );
              })()}
            </div>
          )}
        </div>
      </CardTag>
    );
  }

  // ===========================================================================
  // ESTILO 3: BLOQUE AMARILLO "OFERTAS RELÁMPAGO" + 3 MINI-PRODUCTOS
  // ===========================================================================
  if (item.variant === 'flash-list') {
    const discountSorted = resolvedIndex.discountSorted;

    const flashProducts: Product[] = [];
    const targetIds = item.flashProductIds || [];
    for (const pid of targetIds) {
      const found = resolvedIndex.byId.get(pid);
      if (found) flashProducts.push(found);
    }
    for (const candidate of discountSorted) {
      if (flashProducts.length >= 3) break;
      if (!flashProducts.some((p) => p.id === candidate.id)) {
        flashProducts.push(candidate);
      }
    }

    const theme = item.themeStyle || 'flash-yellow';
    const frameClass = hasCustomCardBg
      ? customCardBorder
        ? ''
        : 'border-white/75 dark:border-white/15'
      : !useCustomDesign
        ? 'bg-white/82 dark:bg-slate-900/78 border-white/85 dark:border-white/14'
        : theme === 'orange-light'
          ? 'bg-[#F97316]/90 border-white/35'
          : theme === 'sky-light'
            ? 'bg-[#0EA5E9]/90 border-white/35'
            : 'bg-gradient-to-b from-[#FFE600]/92 to-[#FACC15]/88 border-white/65';

    const headerTextClass = hasCustomCardBg
      ? isCustomCardDark
        ? 'text-white'
        : 'text-slate-950 dark:text-white'
      : !useCustomDesign
        ? 'text-slate-900 dark:text-slate-100'
        : theme === 'orange-light' || theme === 'sky-light'
          ? 'text-white'
          : 'text-slate-950';

    const triggerAllOffers = () => {
      if (previewOnly) return;
      onShowAllOffers?.();
    };

    const HeaderTag = previewOnly ? 'button' : 'a';
    const FlashItemTag = previewOnly ? 'div' : 'a';

    return (
      <div
        onClick={triggerAllOffers}
        style={customCardSurfaceStyle}
        className={`glass-card-frame rounded-2xl border p-2 transition duration-300 flex flex-col justify-between gap-1.5 ${minHeightClass} h-full w-full ${frameClass} ${spanClass} ${
          previewOnly ? '' : 'cursor-pointer'
        }`}
      >
        {/* Cabecera: OFERTAS RELÁMPAGO + Reloj 03 : 48 : 30 (al tocar muestra todas las ofertas) */}
        <HeaderTag
          {...(previewOnly
            ? { type: 'button' as const, disabled: true }
            : {
                href: '#ofertas',
                draggable: false,
                onClick: (e: React.MouseEvent) => {
                  e.preventDefault();
                  e.stopPropagation();
                  triggerAllOffers();
                },
              })}
          className={`flex flex-wrap items-center justify-between gap-1 px-0.5 pt-0.5 text-left w-full no-underline ${
            previewOnly ? '' : 'cursor-pointer'
          }`}
        >
          <span
            style={customItemTitleColor ? { color: customItemTitleColor } : undefined}
            className={`text-[10px] sm:text-[11px] font-black uppercase leading-[1.05] tracking-tight ${
              customItemTitleColor ? '' : headerTextClass
            }`}
          >
            {item.title || 'OFERTAS RELÁMPAGO'}
          </span>

          {timerEnabled && (() => {
            const flashBoxClass = item.timerColor
              ? `${cardTimerTheme.digitBoxClass} border`
              : useCustomDesign
                ? 'bg-white text-slate-950'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700';
            return (
              <div
                aria-label="Tiempo restante"
                style={cardTimerOpacityStyle}
                className="flex items-center gap-0.5 text-[9px] font-bold tabular-nums shrink-0"
              >
                <span className={`px-1 py-0.5 rounded-xs shadow-2xs ${flashBoxClass}`}>
                  {pad2(hours)}
                </span>
                <span className={headerTextClass}>:</span>
                <span className={`px-1 py-0.5 rounded-xs shadow-2xs ${flashBoxClass}`}>
                  {pad2(minutes)}
                </span>
                <span className={headerTextClass}>:</span>
                <span className={`px-1 py-0.5 rounded-xs shadow-2xs ${flashBoxClass}`}>
                  {pad2(seconds)}
                </span>
              </div>
            );
          })()}
        </HeaderTag>

        {/* Video opcional del bloque si fue agregado desde el panel */}
        {showCardVideo && parsedVideo && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full h-24 rounded-lg overflow-hidden bg-slate-950 border border-black/15 shadow-2xs shrink-0"
          >
            {renderInlineVideoPlayer(
              item.image || flashProducts[0]?.image,
              item.title || 'Video promocional',
              'bottom-right'
            )}
          </div>
        )}

        {/* Lista blanca interna con 3 ofertas (clic en fila abre la página de detalles del producto) */}
        <div className="bg-white/82 dark:bg-slate-900/78 backdrop-blur-md border border-white/75 dark:border-white/14 rounded-xl overflow-hidden divide-y divide-sky-100/75 dark:divide-white/10 flex-1 flex flex-col justify-between shadow-2xs">
          {flashProducts.length > 0 ? (
            flashProducts.slice(0, 3).map((prod) => {
              const disc = getDiscountPct(prod);
              return (
                <FlashItemTag
                  key={prod.id}
                  {...(previewOnly
                    ? {}
                    : {
                        href: buildProductDetailHref(prod.id),
                        draggable: false,
                        'aria-label': `${prod.title} — Ver detalles del producto`,
                        onClick: (e: React.MouseEvent) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onSelectProduct?.(prod);
                        },
                      })}
                  className={`flex-1 flex items-center gap-1.5 p-1.5 text-left no-underline transition-colors ${
                    previewOnly
                      ? ''
                      : 'hover:bg-sky-50/70 dark:hover:bg-slate-800/70 cursor-pointer'
                  }`}
                >
                  <div className="w-11 h-11 rounded-md bg-white border border-slate-100 dark:border-slate-700 p-0.5 shrink-0 overflow-hidden flex items-center justify-center">
                    <OptimizedImage
                      src={prod.image}
                      alt={prod.title}
                      imageVariant="thumb"
                      loading="lazy"
                      width={44}
                      height={44}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    {disc > 0 && (() => {
                      const flashOfferStyle = getSolidBadgeStyle(
                        item.offerBadgeColor || prod.offerBadgeColor
                      );
                      return (
                        <span
                          style={flashOfferStyle}
                          className={`inline-block text-[9px] font-extrabold px-1.5 py-0.5 rounded-md leading-none tabular-nums ${
                            flashOfferStyle
                              ? 'glass-badge-custom border'
                              : useCustomDesign
                                ? 'glass-badge-amber'
                                : 'glass-badge-neutral'
                          }`}
                        >
                          {disc}% OFF
                        </span>
                      );
                    })()}
                    {prod.originalPrice && prod.originalPrice > prod.price && (
                      <span className="block text-[9px] text-slate-400 line-through tabular-nums leading-none">
                        {formatARS(prod.originalPrice)}
                      </span>
                    )}
                    <span className="block text-xs font-bold text-slate-950 dark:text-white tabular-nums leading-tight truncate">
                      {formatARS(prod.price)}
                    </span>
                  </div>
                </FlashItemTag>
              );
            })
          ) : (
            <div className="p-3 text-center text-[11px] text-slate-500">
              Cargando ofertas...
            </div>
          )}
        </div>
      </div>
    );
  }

  // ===========================================================================
  // ESTILO 4: TARJETA PRODUCTO MERCADO LIBRE / TARJETA LIBRE
  // ===========================================================================
  const displayTitle = item.isFreeCard
    ? item.title || 'Tarjeta promocional'
    : item.title?.trim() || matchedProduct?.title || 'Producto destacado';
  const displayImage = item.isFreeCard
    ? item.image || ''
    : item.image?.trim() || matchedProduct?.image || '';
  const displayPrice = item.isFreeCard
    ? manualPrice
    : manualPrice ?? matchedProduct?.price ?? 164900;
  const displayOriginal = item.isFreeCard
    ? manualOriginalPrice
    : manualOriginalPrice ?? matchedProduct?.originalPrice ?? 215000;
  const discountPct =
    typeof displayPrice === 'number' &&
    typeof displayOriginal === 'number' &&
    displayOriginal > displayPrice
      ? computeDiscountPct(displayPrice, displayOriginal)
      : item.isFreeCard || manualPrice !== undefined || manualOriginalPrice !== undefined
        ? 0
        : matchedProduct
          ? getDiscountPct(matchedProduct)
          : 35;
  const freeShippingLabel =
    item.subtitle?.trim() ||
    (item.isFreeCard
      ? ''
      : matchedProduct?.freeShipping
        ? 'Envío gratis'
        : 'Envío rápido');
  const soldText =
    item.installmentsText?.trim() ||
    (!item.isFreeCard && matchedProduct
      ? `+${matchedProduct.soldQuantity} vendidos`
      : '');

  const SpotlightTag = hasCardAnchor ? 'a' : 'div';

  return (
    <SpotlightTag
      {...externalAnchorProps}
      style={customCardSurfaceStyle}
      className={`group no-underline ${
        hasCustomCardBg
          ? `glass-card-frame border ${customCardBorder ? '' : 'border-white/75 dark:border-white/15'}`
          : 'glass-product-card'
      } rounded-2xl hover:scale-[1.015] transition duration-300 ease-out overflow-hidden flex flex-col justify-between ${minHeightClass} h-full w-full ${spanClass} ${
        previewOnly ? '' : 'cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0EA5E9]'
      }`}
    >
      {/* Mitad superior: Foto o Video del producto + Badge relámpago/Más vendido + Botón carrito */}
      <div
        className={`relative aspect-square w-full overflow-hidden flex items-center justify-center ${
          showCardVideo
            ? 'bg-slate-950 p-0'
            : hasCustomCardBg
              ? 'bg-transparent p-2'
              : 'bg-white/65 dark:bg-slate-900/50 border-b border-sky-100/70 dark:border-white/10 p-2'
        }`}
      >
        {showCardVideo && parsedVideo ? (
          renderInlineVideoPlayer(
            displayImage,
            displayTitle,
            'top-right',
            'w-full h-full object-cover',
            '1/1'
          )
        ) : !imgError && displayImage ? (
          <OptimizedImage
            src={displayImage}
            alt={displayTitle}
            imageVariant="card"
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <Tag className="w-10 h-10 text-slate-300" />
        )}

        {/* Etiqueta superior opcional (ej. MÁS VENDIDO) cuando el reloj también está activo */}
        {timerEnabled && item.badge && item.badge.toUpperCase() !== 'OFERTA RELÁMPAGO' && (() => {
          const isOfferBadgeText = /%|OFF/i.test(item.badge);
          const customTopBadgeStyle = getSolidBadgeStyle(
            item.badgeColor ||
              (isOfferBadgeText
                ? item.offerBadgeColor || matchedProduct?.offerBadgeColor
                : undefined)
          );
          return (
            <span
              style={customTopBadgeStyle}
              className={`absolute top-1.5 left-1.5 z-10 inline-block text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-md ${
                customTopBadgeStyle
                  ? 'glass-badge-custom border'
                  : useCustomDesign
                    ? 'glass-badge-orange'
                    : 'glass-badge-neutral'
              }`}
            >
              {item.badge}
            </span>
          );
        })()}

        {/* Badge inferior izquierdo: ⚡ Relámpago o MÁS VENDIDO */}
        <div className="absolute bottom-1.5 left-1.5 z-10">
          {timerEnabled ? (
            <div
              style={cardTimerOpacityStyle}
              className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md shadow-xs text-[9px] font-extrabold tabular-nums border backdrop-blur-md ${cardTimerTheme.badgeClass}`}
            >
              <Zap className={`w-2.5 h-2.5 shrink-0 ${cardTimerTheme.iconClass}`} />
              <span>{pad2(hours)}</span>
              <span>:</span>
              <span>{pad2(minutes)}</span>
              <span>:</span>
              <span>{pad2(seconds)}</span>
            </div>
          ) : (() => {
            const isOfferBadgeText = /%|OFF/i.test(item.badge || '');
            const customBottomBadgeStyle = getSolidBadgeStyle(
              item.badgeColor ||
                (isOfferBadgeText
                  ? item.offerBadgeColor || matchedProduct?.offerBadgeColor
                  : undefined)
            );
            return (
              <span
                style={customBottomBadgeStyle}
                className={`inline-block text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-md ${
                  customBottomBadgeStyle
                    ? 'glass-badge-custom border'
                    : useCustomDesign
                      ? 'glass-badge-orange'
                      : 'glass-badge-neutral'
                }`}
              >
                {item.badge || 'MÁS VENDIDO'}
              </span>
            );
          })()}
        </div>

        {/* Botón flotante circular de carrito */}
        {matchedProduct && (
          <span
            role="button"
            tabIndex={previewOnly || matchedProduct.stock <= 0 ? -1 : 0}
            aria-disabled={previewOnly || matchedProduct.stock <= 0}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!previewOnly && matchedProduct.stock > 0) {
                onAddToCart?.(matchedProduct, 1);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                if (!previewOnly && matchedProduct.stock > 0) {
                  onAddToCart?.(matchedProduct, 1);
                }
              }
            }}
            aria-label={`Agregar ${displayTitle} al carrito`}
            title="Agregar al carrito"
            className={`absolute bottom-1.5 right-1.5 z-10 w-8 h-8 rounded-full glass-btn-icon flex items-center justify-center ${
              previewOnly || matchedProduct.stock <= 0
                ? 'opacity-45 pointer-events-none'
                : 'cursor-pointer'
            } ${
              useCustomDesign
                ? 'text-[#0284C7] dark:text-sky-400 hover:bg-[#0284C7] hover:text-white hover:border-[#0284C7]'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-900 hover:text-white hover:border-slate-900'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
          </span>
        )}
      </div>

      {/* Mitad inferior: Título, % OFF, precio anterior tachado, precio grande y Envío */}
      <div className="p-2.5 flex-1 flex flex-col justify-between gap-1 text-left">
        <div className="space-y-0.5">
          <h3
            style={customItemTitleColor ? { color: customItemTitleColor } : undefined}
            className={`text-[11px] sm:text-xs font-medium line-clamp-2 leading-snug ${
              customItemTitleColor
                ? ''
                : isCustomCardDark
                  ? 'text-slate-100'
                  : 'text-slate-800 dark:text-slate-100'
            }`}
          >
            {displayTitle}
          </h3>

          <div className="flex flex-wrap items-center gap-1 pt-0.5">
            {discountPct > 0 && (() => {
              const customOfferStyle = getSolidBadgeStyle(
                item.offerBadgeColor || matchedProduct?.offerBadgeColor
              );
              return (
                <span
                  style={customOfferStyle}
                  className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md leading-none tabular-nums ${
                    customOfferStyle
                      ? 'glass-badge-custom border'
                      : !useCustomDesign
                        ? 'glass-badge-neutral'
                        : timerEnabled
                          ? 'glass-badge-amber'
                          : 'glass-badge-emerald'
                  }`}
                >
                  {discountPct}% OFF
                </span>
              );
            })()}
            {typeof displayOriginal === 'number' &&
              typeof displayPrice === 'number' &&
              displayOriginal > displayPrice && (
              <span
                className={`text-[10px] line-through tabular-nums ${
                  isCustomCardDark
                    ? 'text-slate-300'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {formatARS(displayOriginal)}
              </span>
            )}
          </div>

          {(typeof displayPrice === 'number' || soldText) && (
            <div className="flex items-baseline justify-between gap-1">
              {typeof displayPrice === 'number' && (
                <span
                  className={`text-sm sm:text-base font-bold tabular-nums tracking-tight truncate ${
                    isCustomCardDark
                      ? 'text-white'
                      : 'text-slate-950 dark:text-white'
                  }`}
                >
                  {formatARS(displayPrice)}
                </span>
              )}
              {soldText && !timerEnabled && (
                <span
                  style={customItemExtraColor ? { color: customItemExtraColor } : undefined}
                  className={`text-[9px] truncate tabular-nums ${
                    customItemExtraColor
                      ? ''
                      : isCustomCardDark
                        ? 'text-slate-300'
                        : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {soldText}
                </span>
              )}
            </div>
          )}
        </div>

        {(freeShippingLabel || (item.isFreeCard && item.ctaLabel?.trim())) && (() => {
          const footerLabel = freeShippingLabel || item.ctaLabel?.trim() || '';
          if (!footerLabel) return null;
          if (item.subtitle?.trim() && customItemSubtitleColor) {
            return (
              <span
                style={{ color: customItemSubtitleColor }}
                className="inline-block self-start text-[10px] font-bold truncate max-w-full"
              >
                {footerLabel}
              </span>
            );
          }
          const effectiveShippingColor =
            item.freeShippingColor ||
            item.subtitleColor ||
            (matchedProduct?.freeShipping
              ? matchedProduct?.freeShippingBadgeColor
              : undefined);
          const customShipping = getShippingLabelStyle(effectiveShippingColor);
          return (
            <span
              style={customShipping.style}
              className={`inline-block self-start text-[10px] font-bold truncate max-w-full ${
                customShipping.isLightPill
                  ? 'glass-badge-custom px-2 py-0.5 rounded-md border leading-none'
                  : customShipping.style
                    ? 'px-1.5 py-0.5 rounded-md glass-badge-neutral leading-none'
                    : !useCustomDesign
                      ? 'glass-badge-neutral px-2 py-0.5 rounded-md text-slate-600 dark:text-slate-300 leading-none'
                      : /env[ií]o gratis|llega gratis/i.test(footerLabel)
                        ? 'glass-badge-emerald px-2 py-0.5 rounded-md leading-none'
                        : 'glass-badge-sky px-2 py-0.5 rounded-md leading-none'
              }`}
            >
              {footerLabel}
            </span>
          );
        })()}
      </div>
    </SpotlightTag>
  );
});

const BlockHeaderTimer: React.FC<{
  expiresAt?: string;
  timerHours?: number;
  fallbackEndIso?: string;
  accent?: PromoGridBlockStyle;
  timerColor?: FlashTimerColorId;
  timerOpacity?: number;
}> = ({
  expiresAt,
  timerHours,
  fallbackEndIso,
  accent = 'flash-offers',
  timerColor,
  timerOpacity,
}) => {
  const { hours, minutes, seconds } = useRemainingHms(
    true,
    expiresAt,
    timerHours,
    fallbackEndIso
  );

  const fallbackColor: FlashTimerColorId =
    accent === 'flash-offers' ? 'slate' : 'sky';
  const theme = resolveFlashTimerTheme(timerColor, fallbackColor);

  return (
    <div
      aria-label={`Termina en ${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`}
      style={
        typeof timerOpacity === 'number' && Number.isFinite(timerOpacity)
          ? { opacity: Math.max(0, Math.min(1, timerOpacity / 100)) }
          : undefined
      }
      className="inline-flex items-center gap-1 text-[10px] sm:text-xs font-extrabold tabular-nums shrink-0"
    >
      <Clock
        className={`w-3.5 h-3.5 shrink-0 ${
          timerColor ? theme.separatorClass : 'text-[#EA580C]'
        }`}
      />
      <span className={`px-1.5 py-0.5 rounded-xs border ${theme.digitBoxClass}`}>
        {pad2(hours)}
      </span>
      <span className={theme.separatorClass}>:</span>
      <span className={`px-1.5 py-0.5 rounded-xs border ${theme.digitBoxClass}`}>
        {pad2(minutes)}
      </span>
      <span className={theme.separatorClass}>:</span>
      <span className={`px-1.5 py-0.5 rounded-xs border ${theme.digitBoxClass}`}>
        {pad2(seconds)}
      </span>
    </div>
  );
};

interface PromoGridBlockSectionProps {
  block: PromoGridBlock;
  products: Product[];
  productIndex?: PromoProductIndex;
  countdownEndTime?: string;
  previewViewport?: 'mobile' | 'desktop';
  onSelectBanner: (item: PromoBannerItem) => void;
  onSelectProduct?: (product: Product) => void;
  onShowAllOffers?: () => void;
  onShowAllCatalog?: () => void;
  onSelectCategory?: (categoryId: string) => void;
  onAddToCart?: (product: Product, quantity?: number) => void;
}

export const PromoGridBlockSection: React.FC<PromoGridBlockSectionProps> = React.memo(({
  block,
  products,
  productIndex: propProductIndex,
  countdownEndTime,
  previewViewport,
  onSelectBanner,
  onSelectProduct,
  onShowAllOffers,
  onShowAllCatalog,
  onSelectCategory,
  onAddToCart,
}) => {
  const resolvedProductIndex = useMemo(
    () => propProductIndex || buildPromoProductIndex(products),
    [propProductIndex, products]
  );
  const desktopCols = block.desktopColumns || 6;
  const mobileColsClass =
    block.mobileColumns === 3 ? 'grid-cols-3' : 'grid-cols-2';

  const desktopGridColsClass =
    desktopCols === 2
      ? 'grid-cols-2'
      : desktopCols === 3
        ? 'grid-cols-3'
        : desktopCols === 4
          ? 'grid-cols-4'
          : desktopCols === 5
            ? 'grid-cols-5'
            : desktopCols === 7
              ? 'grid-cols-7'
              : desktopCols === 8
                ? 'grid-cols-8'
                : 'grid-cols-6';

  const gridColsClass =
    previewViewport === 'mobile'
      ? mobileColsClass
      : previewViewport === 'desktop'
        ? desktopGridColsClass
        : desktopCols === 2
          ? `${mobileColsClass} lg:grid-cols-2`
          : desktopCols === 3
            ? `${mobileColsClass} lg:grid-cols-3`
            : desktopCols === 4
              ? `${mobileColsClass} lg:grid-cols-4`
              : desktopCols === 5
                ? `${mobileColsClass} sm:grid-cols-3 lg:grid-cols-5`
                : desktopCols === 7
                  ? `${mobileColsClass} sm:grid-cols-4 lg:grid-cols-7`
                  : desktopCols === 8
                    ? `${mobileColsClass} sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8`
                    : `${mobileColsClass} sm:grid-cols-3 lg:grid-cols-6`;

  const compactDensity = desktopCols >= 5 || block.mobileColumns === 3;

  const customBlockBg = sanitizeHexColor(block.bgColor);
  const customBlockBgEnd = sanitizeHexColor(block.bgColorEnd);
  const customBlockBorder = sanitizeHexColor(block.borderColor);
  const customBlockTitleColor = sanitizeHexColor(block.titleColor);
  const customBlockSubtitleColor = sanitizeHexColor(block.subtitleColor);
  const hasCustomBlockBg = Boolean(customBlockBg || customBlockBgEnd);
  const isCustomBlockDark = isDarkOpaqueColor(customBlockBg || customBlockBgEnd);
  const blockSurfaceStyle = buildSurfaceStyle(
    customBlockBg,
    customBlockBgEnd,
    customBlockBorder
  );

  const surfaceStyles = hasCustomBlockBg
    ? customBlockBorder
      ? ''
      : 'border-white/75 dark:border-white/15'
    : block.blockStyle === 'flash-offers'
      ? `bg-gradient-to-b from-amber-50/72 via-white/65 to-sky-50/50 dark:from-slate-900/78 dark:via-slate-900/70 dark:to-slate-950/76 ${
          customBlockBorder ? '' : 'border-white/85 dark:border-amber-500/20'
        }`
      : block.blockStyle === 'featured'
        ? `bg-gradient-to-b from-sky-50/75 via-white/66 to-white/74 dark:from-slate-900/78 dark:via-slate-900/70 dark:to-slate-950/76 ${
            customBlockBorder ? '' : 'border-white/85 dark:border-white/12'
          }`
        : block.blockStyle === 'curated'
          ? `bg-gradient-to-b from-orange-50/70 via-white/66 to-white/74 dark:from-slate-900/78 dark:via-slate-900/70 dark:to-slate-950/76 ${
              customBlockBorder ? '' : 'border-white/85 dark:border-white/12'
            }`
          : `bg-white/78 dark:bg-slate-900/76 ${
              customBlockBorder ? '' : 'border-white/85 dark:border-white/12'
            }`;

  const handleViewAll = () => {
    if (block.viewAllFilterMode === 'offers') {
      onShowAllOffers?.();
      return;
    }
    if (
      block.viewAllFilterMode === 'category' &&
      block.viewAllCategoryId &&
      block.viewAllCategoryId !== 'all'
    ) {
      onSelectCategory?.(block.viewAllCategoryId);
      return;
    }
    if (onShowAllCatalog) {
      onShowAllCatalog();
    } else {
      onShowAllOffers?.();
    }
  };

  return (
    <section
      aria-label={block.title || 'Bloque de productos'}
      style={blockSurfaceStyle}
      className={`${previewViewport ? '' : 'perf-section-auto '}glass-promo-block rounded-2xl border ${
        previewViewport === 'mobile' ? 'p-2.5' : 'p-2.5 sm:p-4'
      } transition-colors ${surfaceStyles}`}
    >
      {block.showHeader !== false && (
        <div
          style={
            customBlockBorder
              ? { borderBottomColor: customBlockBorder }
              : undefined
          }
          className={`flex flex-wrap items-center justify-between gap-2 ${
            previewViewport === 'mobile'
              ? 'pb-2.5 mb-2.5'
              : 'pb-2.5 sm:pb-3 mb-2.5 sm:mb-3'
          } border-b ${
            customBlockBorder
              ? ''
              : isCustomBlockDark
                ? 'border-white/15'
                : 'border-sky-100/80 dark:border-white/10'
          }`}
        >
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              {block.blockStyle === 'flash-offers' ? (
                <Zap className="w-4 h-4 text-[#EA580C] fill-[#FFE600] shrink-0" />
              ) : (
                <Sparkles className="w-4 h-4 text-[#0284C7] dark:text-sky-400 shrink-0" />
              )}
              <h2
                style={customBlockTitleColor ? { color: customBlockTitleColor } : undefined}
                className={`${
                  previewViewport === 'mobile'
                    ? 'text-sm'
                    : previewViewport === 'desktop'
                      ? 'text-lg'
                      : 'text-sm sm:text-lg'
                } font-extrabold tracking-tight truncate ${
                  customBlockTitleColor
                    ? ''
                    : isCustomBlockDark
                      ? 'text-white'
                      : 'text-slate-900 dark:text-white'
                }`}
              >
                {block.title}
              </h2>
              {block.badgeText && (() => {
                const customBlockBadgeStyle = getSolidBadgeStyle(block.badgeColor);
                return (
                  <span
                    style={customBlockBadgeStyle}
                    className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md leading-none shrink-0 ${
                      customBlockBadgeStyle
                        ? 'glass-badge-custom border'
                        : block.blockStyle === 'flash-offers'
                          ? 'glass-badge-amber'
                          : block.blockStyle === 'curated'
                            ? 'glass-badge-orange'
                            : 'glass-badge-sky'
                    }`}
                  >
                    {block.badgeText}
                  </span>
                );
              })()}
            </div>
            {block.subtitle && (
              <p
                style={
                  customBlockSubtitleColor
                    ? { color: customBlockSubtitleColor }
                    : undefined
                }
                className={`${
                  previewViewport === 'mobile' ? 'text-[11px]' : 'text-[11px] sm:text-xs'
                } line-clamp-1 ${
                  customBlockSubtitleColor
                    ? ''
                    : isCustomBlockDark
                      ? 'text-slate-200'
                      : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {block.subtitle}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {block.showBlockTimer && (
              <BlockHeaderTimer
                expiresAt={block.timerExpiresAt}
                timerHours={block.timerHours}
                fallbackEndIso={countdownEndTime}
                accent={block.blockStyle}
                timerColor={block.timerColor}
                timerOpacity={block.timerOpacity}
              />
            )}

            {block.showViewAllButton !== false && (
              <button
                type="button"
                onClick={handleViewAll}
                className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg glass-btn-surface text-[11px] font-bold text-[#0284C7] dark:text-sky-400 whitespace-nowrap cursor-pointer"
              >
                <span>
                  {block.viewAllFilterMode === 'offers' ? 'Ver ofertas' : 'Ver todo'}
                </span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      <div
        className={`grid ${gridColsClass} ${
          previewViewport === 'mobile'
            ? compactDensity
              ? 'gap-2'
              : 'gap-2.5'
            : compactDensity
              ? 'gap-2 sm:gap-3'
              : 'gap-2.5 sm:gap-4'
        } items-stretch`}
      >
        {block.items.map((item) => (
          <PromoBannerCard
            key={item.id}
            item={item}
            products={products}
            productIndex={resolvedProductIndex}
            countdownEndTime={block.timerExpiresAt || countdownEndTime}
            compactDensity={compactDensity}
            previewOnly={Boolean(previewViewport)}
            onSelect={onSelectBanner}
            onSelectProduct={onSelectProduct}
            onShowAllOffers={onShowAllOffers}
            onAddToCart={onAddToCart}
          />
        ))}
      </div>
    </section>
  );
});

interface PromoBannerGridProps {
  blocks?: PromoGridBlock[];
  modularInitialized?: boolean;
  items?: PromoBannerItem[];
  products?: Product[];
  countdownEndTime?: string;
  /** Cantidad de columnas en escritorio: 6 columnas por defecto, configurable hasta 8 columnas */
  desktopColumns?: PromoGridColumns;
  /** Slot opcional para insertar una sección (p. ej. categorías visuales) entre Ofertas Relámpago y Productos Destacados */
  betweenBlocksSlot?: React.ReactNode;
  onSelectBanner: (item: PromoBannerItem) => void;
  onSelectProduct?: (product: Product) => void;
  onShowAllOffers?: () => void;
  onShowAllCatalog?: () => void;
  onSelectCategory?: (categoryId: string) => void;
  onAddToCart?: (product: Product, quantity?: number) => void;
}

export const PromoBannerGrid: React.FC<PromoBannerGridProps> = React.memo(({
  blocks,
  modularInitialized = false,
  items = DEFAULT_PROMO_BANNERS,
  products = [],
  countdownEndTime,
  desktopColumns = 6,
  betweenBlocksSlot,
  onSelectBanner,
  onSelectProduct,
  onShowAllOffers,
  onShowAllCatalog,
  onSelectCategory,
  onAddToCart,
}) => {
  const productIndex = useMemo(() => buildPromoProductIndex(products), [products]);

  const resolvedBlocks = useMemo(() => {
    if (Array.isArray(blocks) && (blocks.length > 0 || modularInitialized)) {
      return blocks;
    }
    return resolvePromoGridBlocks({ desktopColumns, items, modularInitialized });
  }, [blocks, modularInitialized, desktopColumns, items]);

  const visibleBlocks = useMemo(
    () => resolvedBlocks.filter((block) => !block.isHidden),
    [resolvedBlocks]
  );

  if (visibleBlocks.length === 0 && !betweenBlocksSlot) {
    return null;
  }

  if (betweenBlocksSlot) {
    const flashIndex = visibleBlocks.findIndex(
      (b) => b.blockStyle === 'flash-offers' || b.id === 'block-ofertas-relampago'
    );
    const hasFlashOrFirst = visibleBlocks.length > 0;
    const splitIndex = flashIndex >= 0 ? flashIndex : 0;
    const topBlocks = hasFlashOrFirst ? visibleBlocks.slice(0, splitIndex + 1) : [];
    const bottomBlocks = hasFlashOrFirst ? visibleBlocks.slice(splitIndex + 1) : [];

    const renderBlock = (block: PromoGridBlock) => (
      <PromoGridBlockSection
        key={block.id}
        block={block}
        products={products}
        productIndex={productIndex}
        countdownEndTime={countdownEndTime}
        onSelectBanner={onSelectBanner}
        onSelectProduct={onSelectProduct}
        onShowAllOffers={onShowAllOffers}
        onShowAllCatalog={onShowAllCatalog}
        onSelectCategory={onSelectCategory}
        onAddToCart={onAddToCart}
      />
    );

    return (
      <div
        aria-label="Bloques de productos y promociones destacadas"
        className="mb-6 space-y-4 sm:space-y-6"
      >
        {topBlocks.length > 0 && (
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-4 sm:space-y-6">
            {topBlocks.map(renderBlock)}
          </div>
        )}
        {betweenBlocksSlot}
        {bottomBlocks.length > 0 && (
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-4 sm:space-y-6">
            {bottomBlocks.map(renderBlock)}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      aria-label="Bloques de productos y promociones destacadas"
      className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mb-6 space-y-4 sm:space-y-6"
    >
      {visibleBlocks.map((block) => (
        <PromoGridBlockSection
          key={block.id}
          block={block}
          products={products}
          productIndex={productIndex}
          countdownEndTime={countdownEndTime}
          onSelectBanner={onSelectBanner}
          onSelectProduct={onSelectProduct}
          onShowAllOffers={onShowAllOffers}
          onShowAllCatalog={onShowAllCatalog}
          onSelectCategory={onSelectCategory}
          onAddToCart={onAddToCart}
        />
      ))}
    </div>
  );
});
