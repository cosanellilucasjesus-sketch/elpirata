import { FlashTimerColorId, normalizeFlashTimerColor } from '../utils/timerTheme';
import { sanitizeHexColor } from '../utils/badgeColors';
import {
  BannerRedirectType,
  buildCategoryHref,
  buildProductDetailHref,
  sanitizeBannerLinkUrl,
} from '../utils/bannerLinks';
import {
  BannerCloudinaryVideoConfig,
  sanitizeCloudinaryVideoConfig,
} from '../utils/video';
import type {
  HeroDeviceSettingsOverride,
  HeroSlideDeviceOverride,
} from './responsiveBannerConfig';

export type HeroDesignStyle =
  | 'clean-image'
  | 'curved-split'
  | 'bento-glass'
  | 'angled-diagonal'
  | 'split-editorial'
  | 'bottom-vignette'
  | 'minimal-aurora';

export type HeroSizePreset = 'compact' | 'standard' | 'expanded' | 'cinematic';

export type HeroWidthMode = 'none' | 'contained' | 'wide' | 'full' | 'custom';

export type HeroAspectPreset =
  | 'auto'
  | '16/9'
  | '21/9'
  | '32/9'
  | '4/3'
  | '3/1'
  | '1/1'
  | 'custom';

export type HeroDesktopGridLayout =
  | 'hero-left'
  | 'hero-right'
  | 'hero-top'
  | 'hero-bottom'
  | 'bento-split'
  | 'hero-only';

export type HeroDesktopSplitPreset = '9-3' | '8-4' | '7-5' | '6-6' | 'custom';

export type HeroSecondaryAspectPreset =
  | 'auto'
  | '16/9'
  | '4/3'
  | '3/2'
  | '21/9'
  | '1/1'
  | '3/4';

export type HeroShapePreset =
  | 'none'
  | 'rounded'
  | 'pill-organic'
  | 'sharp-editorial'
  | 'chamfer-tech'
  | 'asymmetric-wave'
  | 'framed-floating';

export interface HeroBannerStyleConfig {
  designStyle: HeroDesignStyle;
  sizePreset: HeroSizePreset;
  widthMode: HeroWidthMode;
  shapePreset: HeroShapePreset;
  aspectPreset?: HeroAspectPreset;
  desktopHeightPx?: number;
  mobileHeightPx?: number;
  customMaxWidthPx?: number;
  desktopGridLayout?: HeroDesktopGridLayout;
  desktopSplitPreset?: HeroDesktopSplitPreset;
  desktopHeroColSpan?: number;
  desktopGridGapPx?: number;
  desktopSecondaryColumns?: 1 | 2 | 3 | 4;
  desktopSecondaryHeightPx?: number;
  desktopHeroWidthPct?: number;
  /** Color de fondo personalizado para la cuadrícula contenedora del Banner Principal */
  gridBgColor?: string;
  /** Segundo color de fondo opcional para degradado de la cuadrícula */
  gridBgColorEnd?: string;
  /** Color de borde opcional para la cuadrícula contenedora */
  gridBorderColor?: string;
  /** Opacidad del fondo de la cuadrícula (0 a 1) */
  gridBgOpacity?: number;
  /** Quita sombras del contenedor de cuadrícula y sus banners internos */
  gridNoShadow?: boolean;
}

export type HeroOverlayHorizontalAlign = 'left' | 'center' | 'right';
export type HeroOverlayVerticalAlign = 'top' | 'center' | 'bottom';
export type HeroOverlayTextAlign = 'left' | 'center' | 'right';
export type HeroOverlayCardScale = 'compact' | 'standard' | 'large';
export type HeroOverlayCardSurface =
  | 'auto'
  | 'glass'
  | 'solid-dark'
  | 'solid-light'
  | 'none';

export interface HeroOverlayLayoutConfig {
  /** Posición horizontal del bloque de texto/oferta dentro del banner */
  horizontalAlign?: HeroOverlayHorizontalAlign;
  /** Posición vertical del bloque de texto/oferta dentro del banner */
  verticalAlign?: HeroOverlayVerticalAlign;
  /** Alineación interna de textos y botones dentro de la tarjeta */
  textAlign?: HeroOverlayTextAlign;
  /** Ancho porcentual de la tarjeta superpuesta (35 a 100%) */
  cardWidthPct?: number;
  /** Escala de espaciado y tipografía de la tarjeta */
  cardScale?: HeroOverlayCardScale;
  /** Estilo de caja/fondo de la tarjeta superpuesta */
  cardSurface?: HeroOverlayCardSurface;
  /** Opacidad del fondo/caja de la tarjeta (0 a 100) */
  cardOpacity?: number;
  /** Lado de ubicación de la miniatura o bloque visual en diseños divididos */
  mediaSide?: 'right' | 'left';
  /** Visibilidad granular de los elementos de la tarjeta superpuesta */
  showBadge?: boolean;
  showSubtitle?: boolean;
  showExtra?: boolean;
  showButtons?: boolean;
}

export interface HeroSlideConfig {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  extra: string;
  image: string;
  /** Imagen opcional optimizada para dispositivos móviles (< 640px). Si no se define, usa la imagen de escritorio. */
  mobileImage?: string;
  isBrandArt: boolean;
  /** Modo multimedia de esta diapositiva ('image' por defecto o 'video') */
  mediaMode?: 'image' | 'video';
  /** Disposición multimedia: fondo completo o tarjeta miniatura integrada */
  videoLayout?: 'background' | 'thumbnail';
  /** URL o Data URL de video para esta diapositiva (MP4, WebM, YouTube o Vimeo) */
  videoUrl?: string;
  /** URL o Data URL de video dedicado para móvil (< 640px). Si no se define, usa videoUrl con parámetros Cloudinary móviles. */
  mobileVideoUrl?: string;
  /** Parámetros de optimización y recorte Cloudinary por video o imagen para escritorio y móvil */
  videoCloudinary?: BannerCloudinaryVideoConfig;
  /** Sincronización: false (defecto) = todo cambio de PC actualiza móvil automáticamente; true = móvil usa archivo propio */
  mobileIndependent?: boolean;
  /** Control completo de tamaño, posición y distribución de tarjetas superpuestas */
  overlayLayout?: HeroOverlayLayoutConfig;
  /** Diseño visual específico opcional para esta diapositiva (si no se define, usa el diseño global) */
  designStyle?: HeroDesignStyle;
  /** Muestra un temporizador regresivo individual en esta diapositiva */
  showTimer?: boolean;
  /** Duración en horas configurada para el temporizador individual */
  timerHours?: number;
  /** Fecha/hora ISO de expiración del temporizador individual */
  timerExpiresAt?: string;
  /** Etiqueta opcional para el temporizador individual */
  timerLabel?: string;
  /** Color personalizado para el temporizador de esta diapositiva */
  timerColor?: FlashTimerColorId;
  /** Opacidad del temporizador de esta diapositiva (0 a 100) */
  timerOpacity?: number;
  ctaText: string;
  targetCategory: string;
  /** Tipo de destino al hacer clic en el banner principal */
  redirectType?: BannerRedirectType;
  /** ID del producto promocionado para abrir directamente su página de detalles */
  productId?: string;
  /** Enlace dinámico de la placa / botón principal (?productId=..., #categoria:..., URL) */
  linkUrl?: string;
  secondaryCta: string;
  secondaryCategory: string;
  /** Tipo de destino al hacer clic en el botón secundario */
  secondaryRedirectType?: BannerRedirectType;
  /** ID del producto secundario opcional para el segundo botón */
  secondaryProductId?: string;
  /** Enlace dinámico opcional para el botón secundario */
  secondaryLinkUrl?: string;
  bgGradient: string;
  /** Color de fondo principal personalizado (soporta #RRGGBBAA) */
  bgColor?: string;
  /** Segundo color de fondo opcional para degradado personalizado */
  bgColorEnd?: string;
  /** Opacidad del fondo/color del banner (0 a 1) */
  bgOpacity?: number;
  /** Color personalizado para la etiqueta superior (% OFF / promo) de la placa */
  badgeColor?: string;
  /** Color personalizado para el título principal de la placa */
  titleColor?: string;
  /** Color personalizado para el subtítulo de la placa */
  subtitleColor?: string;
  /** Color personalizado para el texto adicional (Envío gratis / info) de la placa */
  extraColor?: string;
  /** Habilita o deshabilita el diseño/colores personalizados (false = estado limpio neutro) */
  customColorsEnabled?: boolean;
  /** Activa o desactiva esta diapositiva individual en el carrusel Hero (por defecto true) */
  isActive?: boolean;
  /** Ajustes independientes para vista PC (>= 768px) */
  desktopOverride?: HeroSlideDeviceOverride;
  /** Ajustes independientes para vista Celular (< 768px) */
  mobileOverride?: HeroSlideDeviceOverride;
}

export interface HeroSecondaryBannerConfig {
  id: string;
  isActive?: boolean;
  eyebrow?: string;
  title: string;
  promoText?: string;
  subtitle?: string;
  ctaText?: string;
  image: string;
  /** Lista opcional de hasta 4 imágenes para modo carrusel automático CSS */
  images?: string[];
  /** Activa rotación automática en carrusel CSS (sin flechas ni indicadores) */
  carouselEnabled?: boolean;
  /** Segundos por imagen en el carrusel automático (2 a 10s; por defecto 3.5s) */
  carouselIntervalSeconds?: number;
  /** Modo multimedia independiente de este banner secundario ('image' por defecto o 'video') */
  mediaMode?: 'image' | 'video';
  /** URL o Data URL de video asignado a este banner secundario */
  videoUrl?: string;
  /** Disposición del video en tarjetas secundarias: fondo completo o miniatura lateral */
  videoLayout?: 'background' | 'thumbnail';
  /** Parámetros de optimización y recorte Cloudinary para este video secundario */
  videoCloudinary?: BannerCloudinaryVideoConfig;
  redirectType?: BannerRedirectType;
  productId?: string;
  linkUrl?: string;
  categoryId?: string;
  bgColor?: string;
  bgColorEnd?: string;
  titleColor?: string;
  accentColor?: string;
  eyebrowColor?: string;
  desktopHeightPx?: number;
  widthPercent?: number;
  aspectPreset?: HeroSecondaryAspectPreset;
  colSpan?: number;
  heightWeight?: number;
}

export interface HeroPromoCountdownConfig {
  enabled: boolean;
  title: string;
  expiresAt: string;
  timerColor?: FlashTimerColorId;
  /** Opacidad del temporizador superior (0 a 100) */
  timerOpacity?: number;
  /** Color de fondo principal personalizado para la barra de contador */
  bgColor?: string;
  /** Segundo color de fondo opcional para degradado en la barra de contador */
  bgColorEnd?: string;
}

export type HeroInactiveMode = 'product-grid' | 'hidden';

export interface HeroBannerSettings {
  autoplaySeconds: number;
  slides: HeroSlideConfig[];
  /** Muestra la composición asimétrica de 3 banners secundarios en PC (por defecto true) */
  showSecondaryBanners?: boolean;
  /** Hasta 3+ banners secundarios compactos para la composición asimétrica de PC */
  secondaryBanners?: HeroSecondaryBannerConfig[];
  countdown?: HeroPromoCountdownConfig;
  style?: HeroBannerStyleConfig;
  /** Activa o desactiva el carrusel Hero principal en la portada (por defecto true) */
  isActive?: boolean;
  /** Comportamiento cuando el Hero está inactivo: reemplazar por grilla de productos u ocultar */
  inactiveMode?: HeroInactiveMode;
  /** Título de la cuadrícula de productos cuando el Hero está inactivo */
  replacementGridTitle?: string;
  /** Subtítulo de la cuadrícula de productos cuando el Hero está inactivo */
  replacementGridSubtitle?: string;
  /** IDs de productos elegidos manualmente para la grilla de reemplazo */
  replacementProductIds?: string[];
  /** Cantidad máxima de tarjetas a mostrar en la grilla de reemplazo (4, 6 u 8) */
  replacementMaxItems?: number;
  /** Ajustes independientes globales del Hero para vista PC (>= 768px) */
  desktopOverride?: HeroDeviceSettingsOverride;
  /** Ajustes independientes globales del Hero para vista Celular (< 768px) */
  mobileOverride?: HeroDeviceSettingsOverride;
}

export const DEFAULT_HERO_STYLE_CONFIG: HeroBannerStyleConfig = {
  designStyle: 'curved-split',
  sizePreset: 'standard',
  widthMode: 'contained',
  shapePreset: 'rounded',
};

export interface HeroDesignOption {
  id: HeroDesignStyle;
  label: string;
  description: string;
}

export const HERO_DESIGN_OPTIONS: HeroDesignOption[] = [
  {
    id: 'curved-split',
    label: 'Curva Orgánica',
    description: 'Corte curvo lateral estilo categorías',
  },
  {
    id: 'bento-glass',
    label: 'Cristal Flotante',
    description: 'Panel esmerilado translúcido sobre fondo',
  },
  {
    id: 'angled-diagonal',
    label: 'Diagonal Tech',
    description: 'Bloque angular geométrico de alto contraste',
  },
  {
    id: 'split-editorial',
    label: 'Editorial 50/50',
    description: 'Texto e imagen divididos sin superposición',
  },
  {
    id: 'bottom-vignette',
    label: 'Cinemático',
    description: 'Foto despejada arriba y foco inferior',
  },
  {
    id: 'minimal-aurora',
    label: 'Aurora Mesh',
    description: 'Fondo vibrante con tarjeta visual flotante',
  },
];

export interface HeroSizeOption {
  id: HeroSizePreset;
  label: string;
  hint: string;
}

export const HERO_SIZE_OPTIONS: HeroSizeOption[] = [
  { id: 'compact', label: 'Compacto', hint: 'Perfil bajo (132–184 px)' },
  { id: 'standard', label: 'Estándar', hint: 'Igual a categorías (156–232 px)' },
  { id: 'expanded', label: 'Amplio', hint: 'Escaparate (210–300 px)' },
  { id: 'cinematic', label: 'Cinemático XL', hint: 'Gran impacto (260–380 px)' },
];

export interface HeroWidthOption {
  id: HeroWidthMode;
  label: string;
  hint: string;
}

export const HERO_WIDTH_OPTIONS: HeroWidthOption[] = [
  { id: 'none', label: 'Sin ajuste', hint: 'Quitar ancho de pantalla' },
  { id: 'contained', label: 'Centrado', hint: 'Ancho catálogo (1280px)' },
  { id: 'wide', label: 'Extendido', hint: 'Panorámico (1560px)' },
  { id: 'full', label: 'Completo', hint: 'Borde a borde' },
  { id: 'custom', label: 'Personalizado', hint: 'Ancho exacto en px' },
];

export interface HeroAspectOption {
  id: HeroAspectPreset;
  label: string;
  hint: string;
}

export const HERO_ASPECT_OPTIONS: HeroAspectOption[] = [
  { id: 'auto', label: 'Automática', hint: 'Según plantilla y móvil/PC' },
  { id: '32/9', label: '32:9', hint: 'Ultra ancho (PC estándar)' },
  { id: '21/9', label: '21:9', hint: 'Cine panorámico' },
  { id: '3/1', label: '3:1', hint: 'Franja ancha media' },
  { id: '16/9', label: '16:9', hint: 'Clásico equilibrado' },
  { id: '4/3', label: '4:3', hint: 'Escaparate medio alto' },
  { id: '1/1', label: '1:1', hint: 'Cuadrado compacto' },
  { id: 'custom', label: 'Altura fija', hint: 'Control manual en px' },
];

export interface HeroDesktopLayoutOption {
  id: HeroDesktopGridLayout;
  label: string;
  hint: string;
}

export const HERO_DESKTOP_LAYOUT_OPTIONS: HeroDesktopLayoutOption[] = [
  { id: 'hero-left', label: 'Hero Izq + Col. Der', hint: 'Clásico asimétrico' },
  { id: 'hero-right', label: 'Col. Izq + Hero Der', hint: 'Invertido en PC' },
  { id: 'hero-top', label: 'Hero Arriba + Fila', hint: 'Secundarios debajo' },
  { id: 'hero-bottom', label: 'Fila Arriba + Hero', hint: 'Secundarios arriba' },
  { id: 'bento-split', label: 'Bento Modular 12c', hint: 'Bloques adaptables' },
  { id: 'hero-only', label: 'Solo Hero PC', hint: 'Ancho sin secundarios' },
];

export interface HeroDesktopSplitOption {
  id: HeroDesktopSplitPreset;
  label: string;
  heroCols: number;
}

export const HERO_DESKTOP_SPLIT_OPTIONS: HeroDesktopSplitOption[] = [
  { id: '9-3', label: '75% / 25%', heroCols: 9 },
  { id: '8-4', label: '67% / 33%', heroCols: 8 },
  { id: '7-5', label: '58% / 42%', heroCols: 7 },
  { id: '6-6', label: '50% / 50%', heroCols: 6 },
  { id: 'custom', label: 'Libre', heroCols: 8 },
];

export const HERO_SECONDARY_ASPECT_OPTIONS: Array<{
  id: HeroSecondaryAspectPreset;
  label: string;
}> = [
  { id: 'auto', label: 'Auto' },
  { id: '16/9', label: '16:9' },
  { id: '3/2', label: '3:2' },
  { id: '4/3', label: '4:3' },
  { id: '21/9', label: '21:9' },
  { id: '1/1', label: '1:1' },
  { id: '3/4', label: '3:4' },
];

export interface HeroShapeOption {
  id: HeroShapePreset;
  label: string;
  description: string;
}

export const HERO_SHAPE_OPTIONS: HeroShapeOption[] = [
  { id: 'rounded', label: 'Redondeado', description: 'Esquinas suaves (20px)' },
  { id: 'pill-organic', label: 'Orgánico XL', description: 'Curva amplia (36px)' },
  { id: 'sharp-editorial', label: 'Recto Puro', description: 'Líneas arquitectónicas' },
  { id: 'chamfer-tech', label: 'Biselado Tech', description: 'Esquinas cortadas 45°' },
  { id: 'asymmetric-wave', label: 'Asimétrico', description: 'Curvas opuestas modernas' },
  { id: 'framed-floating', label: 'Marco Flotante', description: 'Doble contorno interior' },
];

export interface HeroModernPreset {
  id: string;
  label: string;
  tagline: string;
  style: HeroBannerStyleConfig;
}

export const HERO_MODERN_PRESETS: HeroModernPreset[] = [
  {
    id: 'clasico-categorias',
    label: 'Curva Categorías',
    tagline: 'Idéntico al banner superior de categorías',
    style: {
      designStyle: 'curved-split',
      sizePreset: 'standard',
      widthMode: 'contained',
      shapePreset: 'rounded',
    },
  },
  {
    id: 'cristal-moderno',
    label: 'Cristal Esmerilado',
    tagline: 'Panel glass flotante con curvas XL',
    style: {
      designStyle: 'bento-glass',
      sizePreset: 'expanded',
      widthMode: 'contained',
      shapePreset: 'pill-organic',
    },
  },
  {
    id: 'tech-biselado',
    label: 'Diagonal Biselado',
    tagline: 'Estética industrial tech con corte 45°',
    style: {
      designStyle: 'angled-diagonal',
      sizePreset: 'standard',
      widthMode: 'wide',
      shapePreset: 'chamfer-tech',
    },
  },
  {
    id: 'editorial-asimetrico',
    label: 'Editorial 50/50',
    tagline: 'División limpia con silueta asimétrica',
    style: {
      designStyle: 'split-editorial',
      sizePreset: 'expanded',
      widthMode: 'contained',
      shapePreset: 'asymmetric-wave',
    },
  },
  {
    id: 'escaparate-cinema',
    label: 'Escaparate XL',
    tagline: 'Cinemático con marco doble flotante',
    style: {
      designStyle: 'bottom-vignette',
      sizePreset: 'cinematic',
      widthMode: 'wide',
      shapePreset: 'framed-floating',
    },
  },
  {
    id: 'aurora-full',
    label: 'Aurora Minimal',
    tagline: 'Compacto ancho completo con tarjeta flotante',
    style: {
      designStyle: 'minimal-aurora',
      sizePreset: 'compact',
      widthMode: 'full',
      shapePreset: 'sharp-editorial',
    },
  },
];

const VALID_DESIGN_STYLES: HeroDesignStyle[] = [
  'clean-image',
  'curved-split',
  'bento-glass',
  'angled-diagonal',
  'split-editorial',
  'bottom-vignette',
  'minimal-aurora',
];
const VALID_SIZE_PRESETS: HeroSizePreset[] = ['compact', 'standard', 'expanded', 'cinematic'];
const VALID_WIDTH_MODES: HeroWidthMode[] = ['none', 'contained', 'wide', 'full', 'custom'];
const VALID_ASPECT_PRESETS: HeroAspectPreset[] = [
  'auto',
  '16/9',
  '21/9',
  '32/9',
  '4/3',
  '3/1',
  '1/1',
  'custom',
];
const VALID_DESKTOP_LAYOUTS: HeroDesktopGridLayout[] = [
  'hero-left',
  'hero-right',
  'hero-top',
  'hero-bottom',
  'bento-split',
  'hero-only',
];
const VALID_DESKTOP_SPLITS: HeroDesktopSplitPreset[] = ['9-3', '8-4', '7-5', '6-6', 'custom'];
const VALID_SECONDARY_ASPECTS: HeroSecondaryAspectPreset[] = [
  'auto',
  '16/9',
  '4/3',
  '3/2',
  '21/9',
  '1/1',
  '3/4',
];
const VALID_SHAPE_PRESETS: HeroShapePreset[] = [
  'none',
  'rounded',
  'pill-organic',
  'sharp-editorial',
  'chamfer-tech',
  'asymmetric-wave',
  'framed-floating',
];

export function normalizeHeroDesignStyle(
  value: unknown
): HeroDesignStyle | undefined {
  return typeof value === 'string' &&
    VALID_DESIGN_STYLES.includes(value as HeroDesignStyle)
    ? (value as HeroDesignStyle)
    : undefined;
}

export function sanitizeHeroOverlayLayout(
  raw: unknown
): HeroOverlayLayoutConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Partial<HeroOverlayLayoutConfig>;

  const horizontalAlign =
    obj.horizontalAlign === 'left' ||
    obj.horizontalAlign === 'center' ||
    obj.horizontalAlign === 'right'
      ? obj.horizontalAlign
      : undefined;
  const verticalAlign =
    obj.verticalAlign === 'top' ||
    obj.verticalAlign === 'center' ||
    obj.verticalAlign === 'bottom'
      ? obj.verticalAlign
      : undefined;
  const textAlign =
    obj.textAlign === 'left' ||
    obj.textAlign === 'center' ||
    obj.textAlign === 'right'
      ? obj.textAlign
      : undefined;
  const cardWidthPct =
    typeof obj.cardWidthPct === 'number' && Number.isFinite(obj.cardWidthPct)
      ? Math.max(35, Math.min(100, Math.round(obj.cardWidthPct)))
      : undefined;
  const cardScale =
    obj.cardScale === 'compact' ||
    obj.cardScale === 'standard' ||
    obj.cardScale === 'large'
      ? obj.cardScale
      : undefined;
  const cardSurface =
    obj.cardSurface === 'auto' ||
    obj.cardSurface === 'glass' ||
    obj.cardSurface === 'solid-dark' ||
    obj.cardSurface === 'solid-light' ||
    obj.cardSurface === 'none'
      ? obj.cardSurface
      : undefined;
  const cardOpacity =
    typeof obj.cardOpacity === 'number' && Number.isFinite(obj.cardOpacity)
      ? Math.max(0, Math.min(100, Math.round(obj.cardOpacity)))
      : undefined;
  const mediaSide =
    obj.mediaSide === 'left' || obj.mediaSide === 'right'
      ? obj.mediaSide
      : undefined;

  const showBadge = obj.showBadge === false ? false : undefined;
  const showSubtitle = obj.showSubtitle === false ? false : undefined;
  const showExtra = obj.showExtra === false ? false : undefined;
  const showButtons = obj.showButtons === false ? false : undefined;

  const clean: HeroOverlayLayoutConfig = {
    ...(horizontalAlign ? { horizontalAlign } : {}),
    ...(verticalAlign ? { verticalAlign } : {}),
    ...(textAlign ? { textAlign } : {}),
    ...(cardWidthPct !== undefined ? { cardWidthPct } : {}),
    ...(cardScale && cardScale !== 'standard' ? { cardScale } : {}),
    ...(cardSurface && cardSurface !== 'auto' ? { cardSurface } : {}),
    ...(cardOpacity !== undefined ? { cardOpacity } : {}),
    ...(mediaSide && mediaSide !== 'right' ? { mediaSide } : {}),
    ...(showBadge === false ? { showBadge: false } : {}),
    ...(showSubtitle === false ? { showSubtitle: false } : {}),
    ...(showExtra === false ? { showExtra: false } : {}),
    ...(showButtons === false ? { showButtons: false } : {}),
  };

  return Object.keys(clean).length > 0 ? clean : undefined;
}

function clampHeroPx(val: unknown, min: number, max: number): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function normalizeHeroStyleConfig(
  raw?: Partial<HeroBannerStyleConfig> | null
): HeroBannerStyleConfig {
  const aspectPreset =
    typeof raw?.aspectPreset === 'string' &&
    VALID_ASPECT_PRESETS.includes(raw.aspectPreset as HeroAspectPreset)
      ? (raw.aspectPreset as HeroAspectPreset)
      : undefined;
  const desktopHeightPx = clampHeroPx(raw?.desktopHeightPx, 160, 640);
  const mobileHeightPx = clampHeroPx(raw?.mobileHeightPx, 130, 420);
  const customMaxWidthPx = clampHeroPx(raw?.customMaxWidthPx, 720, 1600);
  const desktopGridLayout =
    typeof raw?.desktopGridLayout === 'string' &&
    VALID_DESKTOP_LAYOUTS.includes(raw.desktopGridLayout as HeroDesktopGridLayout) &&
    raw.desktopGridLayout !== 'hero-left'
      ? (raw.desktopGridLayout as HeroDesktopGridLayout)
      : undefined;
  const desktopSplitPreset =
    typeof raw?.desktopSplitPreset === 'string' &&
    VALID_DESKTOP_SPLITS.includes(raw.desktopSplitPreset as HeroDesktopSplitPreset) &&
    raw.desktopSplitPreset !== '8-4'
      ? (raw.desktopSplitPreset as HeroDesktopSplitPreset)
      : undefined;
  const desktopHeroColSpan = clampHeroPx(raw?.desktopHeroColSpan, 4, 10);
  const desktopGridGapPx = clampHeroPx(raw?.desktopGridGapPx, 0, 32);
  const desktopSecondaryColumns =
    raw?.desktopSecondaryColumns === 1 ||
    raw?.desktopSecondaryColumns === 2 ||
    raw?.desktopSecondaryColumns === 3 ||
    raw?.desktopSecondaryColumns === 4
      ? raw.desktopSecondaryColumns
      : undefined;
  const desktopSecondaryHeightPx = clampHeroPx(raw?.desktopSecondaryHeightPx, 72, 380);
  const desktopHeroWidthPct = clampHeroPx(raw?.desktopHeroWidthPct, 40, 100);
  const gridBgColor = sanitizeHexColor(raw?.gridBgColor);
  const gridBgColorEnd = sanitizeHexColor(raw?.gridBgColorEnd);
  const gridBorderColor = sanitizeHexColor(raw?.gridBorderColor);
  const gridBgOpacity =
    typeof raw?.gridBgOpacity === 'number' && Number.isFinite(raw.gridBgOpacity)
      ? Math.max(0, Math.min(1, Number(raw.gridBgOpacity.toFixed(2))))
      : undefined;

  return {
    designStyle:
      normalizeHeroDesignStyle(raw?.designStyle) ??
      DEFAULT_HERO_STYLE_CONFIG.designStyle,
    sizePreset:
      typeof raw?.sizePreset === 'string' &&
      VALID_SIZE_PRESETS.includes(raw.sizePreset as HeroSizePreset)
        ? (raw.sizePreset as HeroSizePreset)
        : DEFAULT_HERO_STYLE_CONFIG.sizePreset,
    widthMode:
      typeof raw?.widthMode === 'string' &&
      VALID_WIDTH_MODES.includes(raw.widthMode as HeroWidthMode)
        ? (raw.widthMode as HeroWidthMode)
        : DEFAULT_HERO_STYLE_CONFIG.widthMode,
    shapePreset:
      typeof raw?.shapePreset === 'string' &&
      VALID_SHAPE_PRESETS.includes(raw.shapePreset as HeroShapePreset)
        ? (raw.shapePreset as HeroShapePreset)
        : DEFAULT_HERO_STYLE_CONFIG.shapePreset,
    ...(aspectPreset ? { aspectPreset } : {}),
    ...(desktopHeightPx !== undefined ? { desktopHeightPx } : {}),
    ...(mobileHeightPx !== undefined ? { mobileHeightPx } : {}),
    ...(customMaxWidthPx !== undefined ? { customMaxWidthPx } : {}),
    ...(desktopGridLayout ? { desktopGridLayout } : {}),
    ...(desktopSplitPreset ? { desktopSplitPreset } : {}),
    ...(desktopHeroColSpan !== undefined ? { desktopHeroColSpan } : {}),
    ...(desktopGridGapPx !== undefined ? { desktopGridGapPx } : {}),
    ...(desktopSecondaryColumns !== undefined ? { desktopSecondaryColumns } : {}),
    ...(desktopSecondaryHeightPx !== undefined ? { desktopSecondaryHeightPx } : {}),
    ...(desktopHeroWidthPct !== undefined && desktopHeroWidthPct < 100
      ? { desktopHeroWidthPct }
      : {}),
    ...(gridBgColor ? { gridBgColor } : {}),
    ...(gridBgColorEnd ? { gridBgColorEnd } : {}),
    ...(gridBorderColor ? { gridBorderColor } : {}),
    ...(gridBgOpacity !== undefined ? { gridBgOpacity } : {}),
    ...(raw?.gridNoShadow === true ? { gridNoShadow: true } : {}),
  };
}

// ============================================================================
// 1. CONTROL DE TIEMPO DEL CARRUSEL (AUTOPLAY)
// Cambiá este número por la cantidad de segundos entre cada diapositiva (0 = desactivado).
// ============================================================================
export const HERO_AUTOPLAY_SECONDS = 5;
export const HERO_NO_BACKGROUND_VALUE = 'none';

export const getDefaultCountdownExpirationISO = (daysAhead = 3): string => {
  const date = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  date.setSeconds(0, 0);
  return date.toISOString();
};

export const DEFAULT_HERO_COUNTDOWN: HeroPromoCountdownConfig = {
  enabled: true,
  title: 'La oferta relámpago termina en',
  expiresAt: getDefaultCountdownExpirationISO(3),
};

// ============================================================================
// 2. LISTA DE DIAPOSITIVAS DEL BANNER PRINCIPAL (FOTOS, TÍTULOS Y BOTONES)
// Editá imagen, título, subtítulo, texto de botones y categoría destino acá.
// Categorías disponibles: 'all' | 'electronica' | 'hogar' | 'herramientas' | 'iluminacion' | 'moda' | 'gaming'
// ============================================================================
export const DEFAULT_HERO_SLIDES: HeroSlideConfig[] = [
  {
    id: 'slide-1',
    badge: 'IMPORTACIÓN DIRECTA DE CHINA · CÓRDOBA',
    title: 'EL PIRATA CBA: DE TODO UN POCO',
    subtitle:
      'Electrónica, herramientas, hogar, iluminación LED, moda y más al mejor precio directo',
    extra: 'Venta minorista y mayorista · Envíos a todo el país',
    image: '/assets/aistudio/1794456050777_22d370c3.jpg',
    isBrandArt: true,
    ctaText: 'Ver Producto Destacado',
    targetCategory: 'all',
    productId: 'PIR-1001',
    linkUrl: buildProductDetailHref('PIR-1001'),
    secondaryCta: 'Ver Taladro 20V',
    secondaryCategory: 'herramientas',
    secondaryProductId: 'PIR-1002',
    secondaryLinkUrl: buildProductDetailHref('PIR-1002'),
    bgGradient: 'from-[#0369A1] via-[#0284C7] to-[#EA580C]',
  },
  {
    id: 'slide-2',
    badge: 'HERRAMIENTAS Y FERRETERÍA',
    title: 'POTENCIA SIN CABLES 20V',
    subtitle:
      'Taladros Brushless con doble batería, kits de taller y precios especiales por bulto',
    extra: 'Stock permanente para entrega inmediata en Córdoba',
    image: '/src/assets/images/cordless_drill_kit_1794535608234.jpg',
    isBrandArt: false,
    ctaText: 'Ver Taladro Brushless 20V',
    targetCategory: 'herramientas',
    productId: 'PIR-1002',
    linkUrl: buildProductDetailHref('PIR-1002'),
    secondaryCta: 'Ver Reflector Solar 200W',
    secondaryCategory: 'iluminacion',
    secondaryProductId: 'PIR-1003',
    secondaryLinkUrl: buildProductDetailHref('PIR-1003'),
    bgGradient: 'from-[#0C4A6E] via-[#0369A1] to-[#0EA5E9]',
  },
  {
    id: 'slide-3',
    badge: 'ELECTRÓNICA Y GADGETS',
    title: 'TECNOLOGÍA IMPORTADA DIRECTO',
    subtitle:
      'Smartphones, auriculares ANC, smartwatches y accesorios de alta rotación',
    extra: '6 cuotas sin interés y descuentos por cantidad',
    image: '/src/assets/images/smartphone_flagship_1794503214082.jpg',
    isBrandArt: false,
    ctaText: 'Ver Smartphone Nexus 5G',
    targetCategory: 'electronica',
    productId: 'PIR-1001',
    linkUrl: buildProductDetailHref('PIR-1001'),
    secondaryCta: 'Ver Cafetera Espresso',
    secondaryCategory: 'hogar',
    secondaryProductId: 'PIR-1005',
    secondaryLinkUrl: buildProductDetailHref('PIR-1005'),
    bgGradient: 'from-[#C2410C] via-[#EA580C] to-[#0284C7]',
  },
];

export const DEFAULT_HERO_SECONDARY_BANNERS: HeroSecondaryBannerConfig[] = [
  {
    id: 'hero-sec-electronica',
    isActive: true,
    eyebrow: 'HASTA',
    title: 'Tecnología y audio',
    promoText: '40% OFF',
    subtitle: 'Envío hoy CBA',
    ctaText: 'Ver ofertas',
    image: '/src/assets/images/smartphone_flagship_1794503214082.jpg',
    productId: 'PIR-1001',
    linkUrl: buildProductDetailHref('PIR-1001'),
    categoryId: 'electronica',
    bgColor: '#FFF3A8',
    bgColorEnd: '#FFE047',
    titleColor: '#0F172A',
    accentColor: '#111827',
    eyebrowColor: '#334155',
  },
  {
    id: 'hero-sec-herramientas',
    isActive: true,
    eyebrow: 'HASTA',
    title: 'Herramientas 20V',
    promoText: '50% OFF',
    subtitle: '6 cuotas sin interés',
    ctaText: 'Ver producto',
    image: '/src/assets/images/cordless_drill_kit_1794535608234.jpg',
    productId: 'PIR-1002',
    linkUrl: buildProductDetailHref('PIR-1002'),
    categoryId: 'herramientas',
    bgColor: '#E0F2FE',
    bgColorEnd: '#BAE6FD',
    titleColor: '#0C4A6E',
    accentColor: '#0369A1',
    eyebrowColor: '#0284C7',
  },
  {
    id: 'hero-sec-hogar',
    isActive: true,
    eyebrow: 'HASTA',
    title: 'Hogar y solar LED',
    promoText: '35% OFF',
    subtitle: 'Importación directa',
    ctaText: 'Ver catálogo',
    image: '/src/assets/images/espresso_home_maker_1794535609235.jpg',
    productId: 'PIR-1005',
    linkUrl: buildProductDetailHref('PIR-1005'),
    categoryId: 'hogar',
    bgColor: '#FFEDD5',
    bgColorEnd: '#FED7AA',
    titleColor: '#431407',
    accentColor: '#C2410C',
    eyebrowColor: '#9A3412',
  },
];

export const DEFAULT_HERO_BANNER_SETTINGS: HeroBannerSettings = {
  autoplaySeconds: HERO_AUTOPLAY_SECONDS,
  slides: DEFAULT_HERO_SLIDES,
  showSecondaryBanners: true,
  secondaryBanners: DEFAULT_HERO_SECONDARY_BANNERS,
  countdown: DEFAULT_HERO_COUNTDOWN,
  style: DEFAULT_HERO_STYLE_CONFIG,
  isActive: true,
  inactiveMode: 'product-grid',
  replacementGridTitle: 'Selección Destacada de Importación',
  replacementGridSubtitle: 'Productos recomendados con entrega rápida en Córdoba y todo el país',
  replacementMaxItems: 4,
};

export const HERO_BANNER_STORAGE_KEY = 'pirata_hero_banner_settings';

export const normalizeHeroBannerSettings = (
  raw: unknown
): HeroBannerSettings => {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_HERO_BANNER_SETTINGS;
  }
  const parsed = raw as Partial<HeroBannerSettings> & {
    slides?: HeroSlideConfig[];
    countdown?: Partial<HeroPromoCountdownConfig>;
  };

  if (!Array.isArray(parsed.slides) || parsed.slides.length === 0) {
    return DEFAULT_HERO_BANNER_SETTINGS;
  }

  const legacyDefaultTitles = [
    'Oferta Relámpago de Importación · Termina en',
    'Oferta Relámpago · Termina en',
  ];
  const hasExplicitCountdownTitle = typeof parsed.countdown?.title === 'string';
  const rawTitle = hasExplicitCountdownTitle ? parsed.countdown!.title!.trim() : '';
  const savedCountdown =
    parsed.countdown && typeof parsed.countdown === 'object'
      ? {
          enabled:
            typeof parsed.countdown.enabled === 'boolean'
              ? parsed.countdown.enabled
              : DEFAULT_HERO_COUNTDOWN.enabled,
          title:
            hasExplicitCountdownTitle && !legacyDefaultTitles.includes(rawTitle)
              ? parsed.countdown!.title!
              : DEFAULT_HERO_COUNTDOWN.title,
          expiresAt:
            typeof parsed.countdown.expiresAt === 'string' &&
            parsed.countdown.expiresAt.trim()
              ? parsed.countdown.expiresAt
              : DEFAULT_HERO_COUNTDOWN.expiresAt,
          timerColor: normalizeFlashTimerColor(parsed.countdown.timerColor),
          timerOpacity:
            typeof parsed.countdown.timerOpacity === 'number' &&
            Number.isFinite(parsed.countdown.timerOpacity)
              ? Math.max(0, Math.min(100, Math.round(parsed.countdown.timerOpacity)))
              : undefined,
          bgColor: sanitizeHexColor(parsed.countdown.bgColor),
          bgColorEnd: sanitizeHexColor(parsed.countdown.bgColorEnd),
        }
      : DEFAULT_HERO_COUNTDOWN;

  const normalizedSlides: HeroSlideConfig[] = parsed.slides.map(
    (s: HeroSlideConfig) => {
      const explicitType: BannerRedirectType | undefined =
        s.redirectType === 'product' || s.redirectType === 'category'
          ? s.redirectType
          : undefined;
      const cleanProductId =
        explicitType === 'category'
          ? undefined
          : typeof s.productId === 'string' && s.productId.trim()
            ? s.productId.trim()
            : undefined;
      const cleanLinkUrl =
        typeof s.linkUrl === 'string' && s.linkUrl.trim()
          ? sanitizeBannerLinkUrl(s.linkUrl)?.href || s.linkUrl.trim().slice(0, 500)
          : cleanProductId
            ? buildProductDetailHref(cleanProductId)
            : explicitType === 'category' && s.targetCategory
              ? buildCategoryHref(s.targetCategory)
              : undefined;
      const explicitSecType: BannerRedirectType | undefined =
        s.secondaryRedirectType === 'product' || s.secondaryRedirectType === 'category'
          ? s.secondaryRedirectType
          : undefined;
      const cleanSecondaryProductId =
        explicitSecType === 'category'
          ? undefined
          : typeof s.secondaryProductId === 'string' && s.secondaryProductId.trim()
            ? s.secondaryProductId.trim()
            : undefined;
      const cleanSecondaryLinkUrl =
        typeof s.secondaryLinkUrl === 'string' && s.secondaryLinkUrl.trim()
          ? sanitizeBannerLinkUrl(s.secondaryLinkUrl)?.href ||
            s.secondaryLinkUrl.trim().slice(0, 500)
          : cleanSecondaryProductId
            ? buildProductDetailHref(cleanSecondaryProductId)
            : explicitSecType === 'category' && s.secondaryCategory
              ? buildCategoryHref(s.secondaryCategory)
              : undefined;
      return {
        ...s,
        redirectType: explicitType,
        productId: cleanProductId,
        linkUrl: cleanLinkUrl,
        secondaryRedirectType: explicitSecType,
        secondaryProductId: cleanSecondaryProductId,
        secondaryLinkUrl: cleanSecondaryLinkUrl,
        mobileImage:
          typeof s.mobileImage === 'string' && s.mobileImage.trim()
            ? s.mobileImage.trim()
            : undefined,
        mediaMode:
          s.mediaMode === 'video' ||
          (s.mediaMode !== 'image' && typeof s.videoUrl === 'string' && Boolean(s.videoUrl.trim()))
            ? 'video'
            : 'image',
        videoLayout:
          s.videoLayout === 'thumbnail'
            ? 'thumbnail'
            : s.videoLayout === 'background'
              ? 'background'
              : undefined,
        videoUrl: typeof s.videoUrl === 'string' ? s.videoUrl.trim() : undefined,
        mobileVideoUrl:
          typeof s.mobileVideoUrl === 'string' && s.mobileVideoUrl.trim()
            ? s.mobileVideoUrl.trim()
            : undefined,
        videoCloudinary: sanitizeCloudinaryVideoConfig(s.videoCloudinary),
        mobileIndependent: s.mobileIndependent === true ? true : undefined,
        overlayLayout: sanitizeHeroOverlayLayout(s.overlayLayout),
        designStyle: normalizeHeroDesignStyle(s.designStyle),
        timerColor: normalizeFlashTimerColor(s.timerColor),
        timerOpacity:
          typeof s.timerOpacity === 'number' && Number.isFinite(s.timerOpacity)
            ? Math.max(0, Math.min(100, Math.round(s.timerOpacity)))
            : undefined,
        bgColor: sanitizeHexColor(s.bgColor),
        bgColorEnd: sanitizeHexColor(s.bgColorEnd),
        badgeColor: sanitizeHexColor(s.badgeColor),
        titleColor: sanitizeHexColor(s.titleColor),
        subtitleColor: sanitizeHexColor(s.subtitleColor),
        extraColor: sanitizeHexColor(s.extraColor),
        bgOpacity:
          typeof s.bgOpacity === 'number' && Number.isFinite(s.bgOpacity)
            ? Math.max(0, Math.min(1, Number(s.bgOpacity.toFixed(2))))
            : undefined,
        customColorsEnabled:
          typeof s.customColorsEnabled === 'boolean'
            ? s.customColorsEnabled
            : s.bgGradient !== HERO_NO_BACKGROUND_VALUE,
        isActive: s.isActive !== false,
        ...(s.desktopOverride && typeof s.desktopOverride === 'object'
          ? { desktopOverride: s.desktopOverride }
          : {}),
        ...(s.mobileOverride && typeof s.mobileOverride === 'object'
          ? { mobileOverride: s.mobileOverride }
          : {}),
      };
    }
  );

  const normalizedSecondaryBanners: HeroSecondaryBannerConfig[] = Array.isArray(
    parsed.secondaryBanners
  )
    ? parsed.secondaryBanners.map((b, idx) => {
        const secType: BannerRedirectType | undefined =
          b?.redirectType === 'product' || b?.redirectType === 'category'
            ? b.redirectType
            : undefined;
        const cleanProdId =
          secType === 'category'
            ? undefined
            : typeof b?.productId === 'string' && b.productId.trim()
              ? b.productId.trim()
              : undefined;
        const cleanLink =
          typeof b?.linkUrl === 'string' && b.linkUrl.trim()
            ? sanitizeBannerLinkUrl(b.linkUrl)?.href || b.linkUrl.trim().slice(0, 500)
            : cleanProdId
              ? buildProductDetailHref(cleanProdId)
              : secType === 'category' && b?.categoryId
                ? buildCategoryHref(b.categoryId)
                : undefined;
        const secDesktopHeight = clampHeroPx(b?.desktopHeightPx, 72, 380);
        const secWidthPct = clampHeroPx(b?.widthPercent, 40, 100);
        const secAspect =
          typeof b?.aspectPreset === 'string' &&
          VALID_SECONDARY_ASPECTS.includes(b.aspectPreset as HeroSecondaryAspectPreset) &&
          b.aspectPreset !== 'auto'
            ? (b.aspectPreset as HeroSecondaryAspectPreset)
            : undefined;
        const secColSpan = clampHeroPx(b?.colSpan, 1, 12);
        const secHeightWeight =
          typeof b?.heightWeight === 'number' && Number.isFinite(b.heightWeight)
            ? Math.max(0.5, Math.min(3, Math.round(b.heightWeight * 10) / 10))
            : undefined;
        return {
          id:
            typeof b?.id === 'string' && b.id.trim()
              ? b.id.trim()
              : `hero-sec-${idx + 1}`,
          isActive: b?.isActive !== false,
          eyebrow: typeof b?.eyebrow === 'string' ? b.eyebrow.slice(0, 40) : '',
          title:
            typeof b?.title === 'string'
              ? b.title.trim().slice(0, 90)
              : '',
          promoText:
            typeof b?.promoText === 'string' ? b.promoText.slice(0, 40) : '',
          subtitle:
            typeof b?.subtitle === 'string' ? b.subtitle.slice(0, 80) : '',
          ctaText:
            typeof b?.ctaText === 'string' ? b.ctaText.slice(0, 40) : '',
          image: typeof b?.image === 'string' ? b.image : '',
          ...(Array.isArray(b?.images)
            ? {
                images: b.images
                  .filter((img): img is string => typeof img === 'string' && Boolean(img.trim()))
                  .map((img) => img.trim())
                  .slice(0, 4),
              }
            : {}),
          ...(typeof b?.carouselEnabled === 'boolean'
            ? { carouselEnabled: b.carouselEnabled }
            : {}),
          ...(typeof b?.carouselIntervalSeconds === 'number' &&
          Number.isFinite(b.carouselIntervalSeconds)
            ? {
                carouselIntervalSeconds: Math.max(
                  2,
                  Math.min(10, Math.round(b.carouselIntervalSeconds * 10) / 10)
                ),
              }
            : {}),
          mediaMode:
            b?.mediaMode === 'video' ||
            (b?.mediaMode !== 'image' &&
              typeof b?.videoUrl === 'string' &&
              Boolean(b.videoUrl.trim()))
              ? 'video'
              : 'image',
          videoUrl:
            typeof b?.videoUrl === 'string' && b.videoUrl.trim()
              ? b.videoUrl.trim()
              : undefined,
          videoLayout:
            b?.videoLayout === 'thumbnail'
              ? 'thumbnail'
              : b?.videoLayout === 'background'
                ? 'background'
                : undefined,
          videoCloudinary: sanitizeCloudinaryVideoConfig(b?.videoCloudinary),
          ...(secType ? { redirectType: secType } : {}),
          productId: cleanProdId,
          linkUrl: cleanLink,
          categoryId:
            typeof b?.categoryId === 'string' && b.categoryId.trim()
              ? b.categoryId.trim()
              : undefined,
          bgColor: sanitizeHexColor(b?.bgColor),
          bgColorEnd: sanitizeHexColor(b?.bgColorEnd),
          titleColor: sanitizeHexColor(b?.titleColor),
          accentColor: sanitizeHexColor(b?.accentColor),
          eyebrowColor: sanitizeHexColor(b?.eyebrowColor),
          ...(secDesktopHeight !== undefined ? { desktopHeightPx: secDesktopHeight } : {}),
          ...(secWidthPct !== undefined && secWidthPct < 100 ? { widthPercent: secWidthPct } : {}),
          ...(secAspect ? { aspectPreset: secAspect } : {}),
          ...(secColSpan !== undefined && secColSpan > 1 ? { colSpan: secColSpan } : {}),
          ...(secHeightWeight !== undefined && secHeightWeight !== 1
            ? { heightWeight: secHeightWeight }
            : {}),
        };
      })
    : DEFAULT_HERO_SECONDARY_BANNERS.map((b) => ({ ...b }));

  const rawAutoplay = parsed.autoplaySeconds as unknown;
  const parsedAutoplay =
    typeof rawAutoplay === 'number'
      ? rawAutoplay
      : typeof rawAutoplay === 'string' && rawAutoplay.trim() !== ''
        ? Number(rawAutoplay)
        : NaN;

  const parsedReplacementIds = Array.isArray(parsed.replacementProductIds)
    ? Array.from(
        new Set(
          parsed.replacementProductIds
            .map((id) => String(id || '').trim())
            .filter(Boolean)
        )
      ).slice(0, 12)
    : undefined;

  const parsedMaxItems = Number(parsed.replacementMaxItems);

  return {
    autoplaySeconds:
      Number.isFinite(parsedAutoplay) && parsedAutoplay >= 0
        ? Math.min(60, parsedAutoplay)
        : HERO_AUTOPLAY_SECONDS,
    slides: normalizedSlides,
    showSecondaryBanners:
      typeof parsed.showSecondaryBanners === 'boolean'
        ? parsed.showSecondaryBanners
        : true,
    secondaryBanners: normalizedSecondaryBanners,
    countdown: savedCountdown,
    style: normalizeHeroStyleConfig(parsed.style),
    isActive: typeof parsed.isActive === 'boolean' ? parsed.isActive : true,
    inactiveMode: parsed.inactiveMode === 'hidden' ? 'hidden' : 'product-grid',
    replacementGridTitle:
      typeof parsed.replacementGridTitle === 'string'
        ? parsed.replacementGridTitle.trim().slice(0, 140)
        : DEFAULT_HERO_BANNER_SETTINGS.replacementGridTitle,
    replacementGridSubtitle:
      typeof parsed.replacementGridSubtitle === 'string'
        ? parsed.replacementGridSubtitle.trim().slice(0, 220)
        : DEFAULT_HERO_BANNER_SETTINGS.replacementGridSubtitle,
    replacementProductIds:
      parsedReplacementIds && parsedReplacementIds.length > 0
        ? parsedReplacementIds
        : undefined,
    replacementMaxItems:
      parsedMaxItems === 6 || parsedMaxItems === 8 ? parsedMaxItems : 4,
    ...(parsed.desktopOverride && typeof parsed.desktopOverride === 'object'
      ? { desktopOverride: parsed.desktopOverride }
      : {}),
    ...(parsed.mobileOverride && typeof parsed.mobileOverride === 'object'
      ? { mobileOverride: parsed.mobileOverride }
      : {}),
  };
};

export const loadHeroBannerSettings = (): HeroBannerSettings => {
  if (typeof window === 'undefined') return DEFAULT_HERO_BANNER_SETTINGS;
  try {
    const raw = localStorage.getItem(HERO_BANNER_STORAGE_KEY);
    if (!raw) return DEFAULT_HERO_BANNER_SETTINGS;
    return normalizeHeroBannerSettings(JSON.parse(raw));
  } catch {
    // Fallback to code defaults
  }
  return DEFAULT_HERO_BANNER_SETTINGS;
};

export const saveHeroBannerSettings = (settings: HeroBannerSettings): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    localStorage.setItem(HERO_BANNER_STORAGE_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
};
