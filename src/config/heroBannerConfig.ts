import { FlashTimerColorId, normalizeFlashTimerColor } from '../utils/timerTheme';
import { sanitizeHexColor } from '../utils/badgeColors';
import { buildProductDetailHref, sanitizeBannerLinkUrl } from '../utils/bannerLinks';

export type HeroDesignStyle =
  | 'clean-image'
  | 'curved-split'
  | 'bento-glass'
  | 'angled-diagonal'
  | 'split-editorial'
  | 'bottom-vignette'
  | 'minimal-aurora';

export type HeroSizePreset = 'compact' | 'standard' | 'expanded' | 'cinematic';

export type HeroWidthMode = 'none' | 'contained' | 'wide' | 'full';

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
  /** URL o Data URL de video para esta diapositiva (MP4, WebM, YouTube o Vimeo) */
  videoUrl?: string;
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
  /** ID del producto promocionado para abrir directamente su página de detalles */
  productId?: string;
  /** Enlace dinámico de la placa / botón principal (?productId=..., #categoria:..., URL) */
  linkUrl?: string;
  secondaryCta: string;
  secondaryCategory: string;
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
  { id: 'contained', label: 'Centrado', hint: 'Ancho catálogo' },
  { id: 'wide', label: 'Extendido', hint: 'Panorámico' },
  { id: 'full', label: 'Completo', hint: 'Borde a borde' },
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
const VALID_WIDTH_MODES: HeroWidthMode[] = ['none', 'contained', 'wide', 'full'];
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

export function normalizeHeroStyleConfig(
  raw?: Partial<HeroBannerStyleConfig> | null
): HeroBannerStyleConfig {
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

export const DEFAULT_HERO_BANNER_SETTINGS: HeroBannerSettings = {
  autoplaySeconds: HERO_AUTOPLAY_SECONDS,
  slides: DEFAULT_HERO_SLIDES,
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
  const rawTitle =
    typeof parsed.countdown?.title === 'string'
      ? parsed.countdown.title.trim()
      : '';
  const savedCountdown =
    parsed.countdown && typeof parsed.countdown === 'object'
      ? {
          enabled:
            typeof parsed.countdown.enabled === 'boolean'
              ? parsed.countdown.enabled
              : DEFAULT_HERO_COUNTDOWN.enabled,
          title:
            rawTitle && !legacyDefaultTitles.includes(rawTitle)
              ? parsed.countdown.title!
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
      const cleanProductId =
        typeof s.productId === 'string' && s.productId.trim()
          ? s.productId.trim()
          : undefined;
      const cleanLinkUrl =
        typeof s.linkUrl === 'string' && s.linkUrl.trim()
          ? sanitizeBannerLinkUrl(s.linkUrl)?.href || s.linkUrl.trim().slice(0, 500)
          : cleanProductId
            ? buildProductDetailHref(cleanProductId)
            : undefined;
      const cleanSecondaryProductId =
        typeof s.secondaryProductId === 'string' && s.secondaryProductId.trim()
          ? s.secondaryProductId.trim()
          : undefined;
      const cleanSecondaryLinkUrl =
        typeof s.secondaryLinkUrl === 'string' && s.secondaryLinkUrl.trim()
          ? sanitizeBannerLinkUrl(s.secondaryLinkUrl)?.href ||
            s.secondaryLinkUrl.trim().slice(0, 500)
          : cleanSecondaryProductId
            ? buildProductDetailHref(cleanSecondaryProductId)
            : undefined;
      return {
        ...s,
        productId: cleanProductId,
        linkUrl: cleanLinkUrl,
        secondaryProductId: cleanSecondaryProductId,
        secondaryLinkUrl: cleanSecondaryLinkUrl,
        mobileImage:
          typeof s.mobileImage === 'string' && s.mobileImage.trim()
            ? s.mobileImage.trim()
            : undefined,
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
      };
    }
  );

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
    countdown: savedCountdown,
    style: normalizeHeroStyleConfig(parsed.style),
    isActive: typeof parsed.isActive === 'boolean' ? parsed.isActive : true,
    inactiveMode: parsed.inactiveMode === 'hidden' ? 'hidden' : 'product-grid',
    replacementGridTitle:
      typeof parsed.replacementGridTitle === 'string' && parsed.replacementGridTitle.trim()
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
