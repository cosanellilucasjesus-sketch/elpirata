import { CategoryItem, Product } from '../types';
import {
  SubcategoryOption,
  findMatchingProductImage,
  getCategorySubcategories,
} from '../utils/categoryCatalog';
import { sanitizeHexColor } from '../utils/badgeColors';
import {
  BannerRedirectType,
  buildCategoryHref,
  buildProductDetailHref,
  sanitizeBannerLinkUrl,
} from '../utils/bannerLinks';
import {
  CategoryCarouselTexture,
  normalizeCategoryCarouselTexture,
} from '../utils/pirateTextureTypes';
import {
  BannerCloudinaryVideoConfig,
  sanitizeCloudinaryVideoConfig,
} from '../utils/video';
import {
  DEFAULT_HERO_COUNTDOWN,
  DEFAULT_HERO_STYLE_CONFIG,
  HERO_AUTOPLAY_SECONDS,
  HERO_NO_BACKGROUND_VALUE,
  HeroAspectPreset,
  HeroBannerSettings,
  HeroBannerStyleConfig,
  HeroDesignStyle,
  HeroInactiveMode,
  HeroOverlayLayoutConfig,
  HeroPromoCountdownConfig,
  HeroSecondaryAspectPreset,
  HeroSecondaryBannerConfig,
  HeroSlideConfig,
  HeroWidthMode,
  normalizeHeroDesignStyle,
  normalizeHeroStyleConfig,
  sanitizeHeroOverlayLayout,
} from './heroBannerConfig';
import { FlashTimerColorId, normalizeFlashTimerColor } from '../utils/timerTheme';
import type {
  CategoryDeviceBannerOverride,
  CategoryFloatingSlideDeviceOverride,
  HeroSlideDeviceOverride,
} from './responsiveBannerConfig';

export type { CategoryCarouselTexture };
export { normalizeCategoryCarouselTexture };

export type QuickFilterChipId =
  | 'installments'
  | 'full'
  | 'free-shipping'
  | 'offers'
  | 'rating'
  | 'price-asc';

export interface CategoryQuickFilterConfig {
  id: QuickFilterChipId;
  label: string;
  enabled: boolean;
}

export type CategoryBannerSurfaceTheme = 'sky' | 'neutral' | 'warm' | 'none';

export type CategoryBannerFontFamily =
  | 'sans'
  | 'display'
  | 'impact'
  | 'condensed'
  | 'outfit'
  | 'syne'
  | 'serif'
  | 'mono';

export type CategoryBannerTitleScale = 'compact' | 'standard' | 'large';

export type CategoryHeroDesignStyle =
  | HeroDesignStyle
  | 'linear-fade'
  | 'full-tint';

export type CategoryBannerBorderStyle =
  | 'solid'
  | 'dashed'
  | 'dotted'
  | 'double'
  | 'accent-left'
  | 'glow-ring'
  | 'offset-frame';

export type CategoryBannerRadius = 'none' | 'soft' | 'rounded' | 'pill-edge';

export type CategorySubItemShape =
  | 'circle'
  | 'squircle'
  | 'double-ring'
  | 'dashed-circle';

export type CategoryPrecategoryRowLayout = 'floating' | 'bar';

export type CategoryPrecategoryRowRadius =
  | 'sharp'
  | 'soft'
  | 'rounded'
  | 'pill';

export type CategoryPrecategoryButtonRadius = 'sharp' | 'rounded' | 'pill';

export type CategoryVisualCardTheme =
  | 'pirata-sky'
  | 'pirata-orange'
  | 'pirata-navy'
  | 'pirata-clean'
  | 'pirata-amber';

export interface CategoryVisualCardConfig {
  enabled: boolean;
  title: string;
  eyebrow: string;
  promoText: string;
  promoColor?: string;
  subtitle: string;
  subtitleColor?: string;
  bgColor?: string;
  bgColorEnd?: string;
  borderColor?: string;
  titleColor?: string;
  eyebrowColor?: string;
  metaColor?: string;
  stripColor?: string;
  image: string;
  imageCleared?: boolean;
  theme: CategoryVisualCardTheme;
}

export type CategoryCarouselBgMode = 'solid' | 'gradient' | 'transparent';
export type CategoryCarouselBgDirection = 'to right' | 'to bottom' | '135deg';

export type CategoryBannerWidthMode = HeroWidthMode;
export type CategoryBannerAspectPreset = HeroAspectPreset;

export const CATEGORY_WIDTH_OPTIONS: Array<{
  id: CategoryBannerWidthMode;
  label: string;
  hint: string;
}> = [
  { id: 'contained', label: 'Centrado', hint: '1280px catálogo' },
  { id: 'wide', label: 'Extendido', hint: '1560px panorámico' },
  { id: 'full', label: 'Completo', hint: 'Borde a borde' },
  { id: 'custom', label: 'Personalizado', hint: 'Ancho exacto en px' },
];

export const CATEGORY_ASPECT_OPTIONS: Array<{
  id: CategoryBannerAspectPreset;
  label: string;
  hint: string;
}> = [
  { id: 'auto', label: 'Automática', hint: 'Proporción estándar' },
  { id: '16/9', label: '16:9', hint: 'Clásico equilibrado' },
  { id: '21/9', label: '21:9', hint: 'Cine panorámico' },
  { id: '32/9', label: '32:9', hint: 'Ultra ancho' },
  { id: '3/1', label: '3:1', hint: 'Franja media' },
  { id: '4/3', label: '4:3', hint: 'Compacto alto' },
  { id: 'custom', label: 'Altura fija', hint: 'Control manual px' },
];

export interface CategoryBannerStyleConfig {
  // Colores de fondo del banner y carrusel
  bannerBgColor: string;
  bannerScrimColor: string;
  bannerScrimOpacity: number;
  heroDesignStyle: CategoryHeroDesignStyle;
  carouselBgColor: string;
  carouselBgColorEnd?: string;
  carouselBgMode?: CategoryCarouselBgMode;
  carouselBgDirection?: CategoryCarouselBgDirection;
  carouselTransparent: boolean;
  carouselTexture?: CategoryCarouselTexture;
  carouselTextureColor?: string;
  carouselTextureOpacity?: number;
  // Bordes del banner y elementos circulares
  bannerBorderColor: string;
  bannerBorderWidth: number;
  bannerBorderStyle: CategoryBannerBorderStyle;
  bannerRadius: CategoryBannerRadius;
  carouselBorderColor: string;
  carouselRowLayout?: CategoryPrecategoryRowLayout;
  carouselRowRadius?: CategoryPrecategoryRowRadius;
  carouselRowBorderWidth?: number;
  carouselButtonRadius?: CategoryPrecategoryButtonRadius;
  subItemShape: CategorySubItemShape;
  itemCircleBg: string;
  itemBorderColor: string;
  itemHoverBorderColor: string;
  itemActiveBg: string;
  itemActiveBorderColor: string;
  // Tipografía y colores de texto
  fontFamily: CategoryBannerFontFamily;
  titleScale: CategoryBannerTitleScale;
  kickerColor: string;
  titleColor: string;
  descriptionColor: string;
  sectionTitleColor: string;
  itemTitleColor: string;
  itemActiveTitleColor: string;
  // Dimensiones del banner superior y flotante
  heroWidthMode?: CategoryBannerWidthMode;
  heroMaxWidthPx?: number;
  heroAspectPreset?: CategoryBannerAspectPreset;
  heroDesktopHeightPx?: number;
  heroMobileHeightPx?: number;
  floatingWidthMode?: CategoryBannerWidthMode;
  floatingHeightPx?: number;
  // Tarjeta en la Vista de Categorías Visuales
  visualCard?: CategoryVisualCardConfig;
  // Composición asimétrica PC: 3 banners secundarios junto al banner principal de categoría
  showSecondaryBanners?: boolean;
  secondaryBanners?: CategorySecondaryBannerConfig[];
  // Configuración completa sincronizada con HeroBanner
  heroStyle?: HeroBannerStyleConfig;
  /** Ajustes independientes de categoría para vista PC (>= 768px) */
  desktopOverride?: CategoryDeviceBannerOverride;
  /** Ajustes independientes de categoría para vista Celular (< 768px) */
  mobileOverride?: CategoryDeviceBannerOverride;
}

export interface CategorySecondaryBannerConfig {
  id: string;
  isActive?: boolean;
  eyebrow?: string;
  title: string;
  promoText?: string;
  subtitle?: string;
  ctaText?: string;
  image: string;
  images?: string[];
  carouselEnabled?: boolean;
  carouselIntervalSeconds?: number;
  mediaMode?: 'image' | 'video';
  videoUrl?: string;
  videoLayout?: 'background' | 'thumbnail';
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

export interface CategoryHeroSlide {
  id: string;
  kicker: string;
  title: string;
  description: string;
  extra?: string;
  kickerColor?: string;
  titleColor?: string;
  descriptionColor?: string;
  extraColor?: string;
  bgColor?: string;
  bgColorEnd?: string;
  bgGradient?: string;
  bgOpacity?: number;
  customColorsEnabled?: boolean;
  isBrandArt?: boolean;
  backgroundImage: string;
  mobileImage?: string;
  mediaMode?: 'image' | 'video';
  videoLayout?: 'background' | 'thumbnail';
  videoUrl?: string;
  mobileVideoUrl?: string;
  videoCloudinary?: BannerCloudinaryVideoConfig;
  mobileIndependent?: boolean;
  overlayLayout?: HeroOverlayLayoutConfig;
  designStyle?: HeroDesignStyle;
  showTimer?: boolean;
  timerHours?: number;
  timerExpiresAt?: string;
  timerLabel?: string;
  timerColor?: FlashTimerColorId;
  timerOpacity?: number;
  redirectType?: BannerRedirectType;
  productId?: string;
  linkUrl?: string;
  ctaText?: string;
  targetCategory?: string;
  secondaryCta?: string;
  secondaryCategory?: string;
  secondaryRedirectType?: BannerRedirectType;
  secondaryProductId?: string;
  secondaryLinkUrl?: string;
  isActive?: boolean;
  desktopOverride?: HeroSlideDeviceOverride;
  mobileOverride?: HeroSlideDeviceOverride;
}

export interface CategoryFloatingSlide {
  id: string;
  image: string;
  mediaMode?: 'image' | 'video';
  videoLayout?: 'background' | 'thumbnail';
  videoUrl?: string;
  videoCloudinary?: BannerCloudinaryVideoConfig;
  title?: string;
  caption?: string;
  extra?: string;
  titleColor?: string;
  captionColor?: string;
  extraColor?: string;
  bgColor?: string;
  bgColorEnd?: string;
  redirectType?: BannerRedirectType;
  productId?: string;
  categoryId?: string;
  linkUrl?: string;
  isCustomUpload?: boolean;
  isActive?: boolean;
  desktopOverride?: CategoryFloatingSlideDeviceOverride;
  mobileOverride?: CategoryFloatingSlideDeviceOverride;
}

export interface CategoryBannerConfig {
  categoryId: string;
  enabled: boolean;
  // Banner 1 (superior): Encabezado principal de categoría (réplica exacta de HeroBanner)
  showHeroBanner: boolean;
  heroKicker: string;
  heroTitle: string;
  heroDescription: string;
  heroBackgroundImage: string;
  heroSlides?: CategoryHeroSlide[];
  heroAutoplaySeconds?: number;
  heroCountdown?: HeroPromoCountdownConfig;
  heroInactiveMode?: HeroInactiveMode;
  heroReplacementGridTitle?: string;
  heroReplacementGridSubtitle?: string;
  heroReplacementProductIds?: string[];
  heroReplacementMaxItems?: number;
  // Banner 2 (inferior / flotante): Carrusel interactivo independiente
  showFloatingCarousel?: boolean;
  floatingSlides?: CategoryFloatingSlide[];
  styleConfig: CategoryBannerStyleConfig;
  // Filtros rápidos
  showBrandFilter: boolean;
  showFiltersButton: boolean;
  showQuickFilters: boolean;
  quickFilters: CategoryQuickFilterConfig[];
  // Carrusel de subcategorías circulares
  showSubcategories: boolean;
  subcategoriesTitle: string;
  subcategoriesSubtitle: string;
  showCategorySubtitle: boolean;
  surfaceTheme: CategoryBannerSurfaceTheme;
  subcategories: SubcategoryOption[];
}

export type CategoryBannersMap = Record<string, CategoryBannerConfig>;

export const CATEGORY_BANNERS_STORAGE_KEY = 'pirata_category_banners_v1';

export const DEFAULT_QUICK_FILTERS: CategoryQuickFilterConfig[] = [
  { id: 'installments', label: 'Mejor precio en cuotas', enabled: true },
  { id: 'full', label: 'Envío rápido', enabled: true },
  { id: 'free-shipping', label: 'Envío gratis', enabled: true },
  { id: 'offers', label: 'Ofertas %', enabled: true },
  { id: 'rating', label: 'Mejor calificados', enabled: true },
  { id: 'price-asc', label: 'Menor precio', enabled: true },
];

export interface CategoryVisualThemeOption {
  id: CategoryVisualCardTheme;
  label: string;
  swatchClass: string;
}

export const CATEGORY_VISUAL_CARD_THEMES: CategoryVisualThemeOption[] = [
  {
    id: 'pirata-sky',
    label: 'Celeste Pirata',
    swatchClass: 'bg-gradient-to-br from-sky-100 to-sky-300 border-sky-400',
  },
  {
    id: 'pirata-orange',
    label: 'Naranja Córdoba',
    swatchClass: 'bg-gradient-to-br from-orange-100 to-amber-200 border-orange-400',
  },
  {
    id: 'pirata-navy',
    label: 'Marino Import',
    swatchClass: 'bg-gradient-to-br from-[#0C4A6E] to-[#0284C7] border-sky-700',
  },
  {
    id: 'pirata-clean',
    label: 'Pizarra Clara',
    swatchClass: 'bg-gradient-to-br from-white to-slate-100 border-slate-300',
  },
  {
    id: 'pirata-amber',
    label: 'Destacado Oferta',
    swatchClass: 'bg-gradient-to-br from-amber-100 to-yellow-200 border-amber-400',
  },
];

const DEFAULT_VISUAL_CARD_SEEDS: Record<
  string,
  Pick<CategoryVisualCardConfig, 'eyebrow' | 'promoText' | 'subtitle' | 'theme'>
> = {
  electronica: {
    eyebrow: 'HASTA',
    promoText: '35% OFF',
    subtitle: 'Audio y tecnología importada',
    theme: 'pirata-sky',
  },
  hogar: {
    eyebrow: 'HASTA',
    promoText: '30% OFF',
    subtitle: 'Organización y bazar',
    theme: 'pirata-clean',
  },
  herramientas: {
    eyebrow: 'HASTA',
    promoText: '40% OFF',
    subtitle: 'Potencia taller y hogar',
    theme: 'pirata-orange',
  },
  iluminacion: {
    eyebrow: 'HASTA',
    promoText: '45% OFF',
    subtitle: 'Línea LED alto rendimiento',
    theme: 'pirata-amber',
  },
  indumentaria: {
    eyebrow: 'HASTA',
    promoText: '6 CUOTAS',
    subtitle: 'Sin interés en selección',
    theme: 'pirata-navy',
  },
  gaming: {
    eyebrow: 'HASTA',
    promoText: '25% OFF',
    subtitle: 'Periféricos y setup pro',
    theme: 'pirata-navy',
  },
};

export function getDefaultVisualCardConfig(
  category: CategoryItem,
  heroImageFallback = ''
): CategoryVisualCardConfig {
  const seed = DEFAULT_VISUAL_CARD_SEEDS[category.id];
  return {
    enabled: true,
    title: category.label,
    eyebrow: seed?.eyebrow ?? 'HASTA',
    promoText: seed?.promoText ?? '30% OFF',
    subtitle: seed?.subtitle ?? 'Stock directo Córdoba',
    image: heroImageFallback || '',
    imageCleared: false,
    theme: seed?.theme ?? 'pirata-sky',
  };
}

export const DEFAULT_CATEGORY_STYLE_CONFIG: CategoryBannerStyleConfig = {
  bannerBgColor: '#0369A1',
  bannerScrimColor: '#0284C7',
  bannerScrimOpacity: 0.94,
  heroDesignStyle: 'curved-split',
  heroStyle: { ...DEFAULT_HERO_STYLE_CONFIG },
  carouselBgColor: '#FFFFFF',
  carouselBgColorEnd: '#E0F2FE',
  carouselBgMode: 'solid',
  carouselBgDirection: 'to right',
  carouselTransparent: false,
  carouselTexture: 'none',
  carouselTextureOpacity: 26,
  bannerBorderColor: '#334155',
  bannerBorderWidth: 0,
  bannerBorderStyle: 'solid',
  bannerRadius: 'rounded',
  carouselBorderColor: '#E2E8F0',
  carouselRowLayout: 'floating',
  carouselRowRadius: 'rounded',
  carouselRowBorderWidth: 1,
  carouselButtonRadius: 'pill',
  subItemShape: 'circle',
  itemCircleBg: '#F1F5F9',
  itemBorderColor: '#E2E8F0',
  itemHoverBorderColor: '#0EA5E9',
  itemActiveBg: '#F0F9FF',
  itemActiveBorderColor: '#0EA5E9',
  fontFamily: 'sans',
  titleScale: 'standard',
  kickerColor: '#FFFFFF',
  titleColor: '#FFFFFF',
  descriptionColor: '#E0F2FE',
  sectionTitleColor: '#0F172A',
  itemTitleColor: '#1E293B',
  itemActiveTitleColor: '#0284C7',
};

export interface PrecategoryRowBgPreset {
  id: string;
  label: string;
  mode: CategoryCarouselBgMode;
  bgColor: string;
  bgColorEnd: string;
  direction: CategoryCarouselBgDirection;
  borderColor: string;
  itemTitleColor: string;
  itemActiveTitleColor: string;
  itemActiveBorderColor: string;
}

export const PRECATEGORY_ROW_BG_PRESETS: PrecategoryRowBgPreset[] = [
  {
    id: 'blanco',
    label: 'Blanco',
    mode: 'solid',
    bgColor: '#FFFFFF',
    bgColorEnd: '#F8FAFC',
    direction: 'to right',
    borderColor: '#E2E8F0',
    itemTitleColor: '#1E293B',
    itemActiveTitleColor: '#0284C7',
    itemActiveBorderColor: '#0EA5E9',
  },
  {
    id: 'celeste-suave',
    label: 'Celeste',
    mode: 'gradient',
    bgColor: '#EFF6FF',
    bgColorEnd: '#DBEAFE',
    direction: 'to right',
    borderColor: '#BAE6FD',
    itemTitleColor: '#0F172A',
    itemActiveTitleColor: '#0284C7',
    itemActiveBorderColor: '#0284C7',
  },
  {
    id: 'naranja-suave',
    label: 'Naranja',
    mode: 'gradient',
    bgColor: '#FFF7ED',
    bgColorEnd: '#FFEDD5',
    direction: 'to right',
    borderColor: '#FED7AA',
    itemTitleColor: '#1E293B',
    itemActiveTitleColor: '#C2410C',
    itemActiveBorderColor: '#EA580C',
  },
  {
    id: 'pirata-mix',
    label: 'Pirata Mix',
    mode: 'gradient',
    bgColor: '#E0F2FE',
    bgColorEnd: '#FFEDD5',
    direction: 'to right',
    borderColor: '#BAE6FD',
    itemTitleColor: '#0F172A',
    itemActiveTitleColor: '#C2410C',
    itemActiveBorderColor: '#EA580C',
  },
  {
    id: 'marino-pro',
    label: 'Marino',
    mode: 'gradient',
    bgColor: '#0C4A6E',
    bgColorEnd: '#0284C7',
    direction: '135deg',
    borderColor: '#0369A1',
    itemTitleColor: '#F8FAFC',
    itemActiveTitleColor: '#FDE047',
    itemActiveBorderColor: '#FDE047',
  },
  {
    id: 'noche-grafito',
    label: 'Oscuro',
    mode: 'gradient',
    bgColor: '#0F172A',
    bgColorEnd: '#1E293B',
    direction: 'to right',
    borderColor: '#334155',
    itemTitleColor: '#F1F5F9',
    itemActiveTitleColor: '#38BDF8',
    itemActiveBorderColor: '#38BDF8',
  },
  {
    id: 'dorado',
    label: 'Oferta',
    mode: 'gradient',
    bgColor: '#FEFCE8',
    bgColorEnd: '#FEF08A',
    direction: 'to right',
    borderColor: '#FDE047',
    itemTitleColor: '#422006',
    itemActiveTitleColor: '#C2410C',
    itemActiveBorderColor: '#EA580C',
  },
];

export interface CategoryFontOption {
  id: CategoryBannerFontFamily;
  label: string;
  sampleStyle: string;
  cssFontFamily: string;
}

export const CATEGORY_FONT_FAMILIES: CategoryFontOption[] = [
  {
    id: 'sans',
    label: 'Plus Jakarta Sans',
    sampleStyle: 'Moderna y limpia',
    cssFontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
  },
  {
    id: 'display',
    label: 'Space Grotesk',
    sampleStyle: 'Geométrica tech',
    cssFontFamily: "'Space Grotesk', 'Plus Jakarta Sans', sans-serif",
  },
  {
    id: 'impact',
    label: 'Bebas Neue',
    sampleStyle: 'Alto impacto',
    cssFontFamily: "'Bebas Neue', 'Oswald', sans-serif",
  },
  {
    id: 'condensed',
    label: 'Oswald',
    sampleStyle: 'Editorial condensada',
    cssFontFamily: "'Oswald', sans-serif",
  },
  {
    id: 'outfit',
    label: 'Outfit',
    sampleStyle: 'Redondeada suave',
    cssFontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif",
  },
  {
    id: 'syne',
    label: 'Syne',
    sampleStyle: 'Diseño vanguardia',
    cssFontFamily: "'Syne', sans-serif",
  },
  {
    id: 'serif',
    label: 'Playfair Display',
    sampleStyle: 'Editorial clásica',
    cssFontFamily: "'Playfair Display', Georgia, serif",
  },
  {
    id: 'mono',
    label: 'JetBrains Mono',
    sampleStyle: 'Industrial técnica',
    cssFontFamily: "'JetBrains Mono', ui-monospace, monospace",
  },
];

export interface CategoryBorderStyleOption {
  id: CategoryBannerBorderStyle;
  label: string;
  description: string;
}

export const CATEGORY_BORDER_STYLES: CategoryBorderStyleOption[] = [
  { id: 'solid', label: 'Sólido', description: 'Línea continua limpia' },
  { id: 'dashed', label: 'Guiones', description: 'Trazo segmentado técnico' },
  { id: 'dotted', label: 'Punteado', description: 'Puntos espaciados sutiles' },
  { id: 'double', label: 'Doble Línea', description: 'Marco doble clásico' },
  { id: 'accent-left', label: 'Acento Lateral', description: 'Barra lateral gruesa' },
  { id: 'glow-ring', label: 'Halo Luminoso', description: 'Anillo con brillo exterior' },
  { id: 'offset-frame', label: 'Marco Interior', description: 'Recuadro interno flotante' },
];

export interface CategoryBannerRadiusOption {
  id: CategoryBannerRadius;
  label: string;
  cssValue: string;
}

export const CATEGORY_BANNER_RADII: CategoryBannerRadiusOption[] = [
  { id: 'none', label: 'Recto', cssValue: '0px' },
  { id: 'soft', label: 'Suave', cssValue: '12px' },
  { id: 'rounded', label: 'Redondo', cssValue: '20px' },
  { id: 'pill-edge', label: 'Orgánico', cssValue: '28px' },
];

export interface CategorySubShapeOption {
  id: CategorySubItemShape;
  label: string;
}

export const CATEGORY_SUB_SHAPES: CategorySubShapeOption[] = [
  { id: 'circle', label: 'Círculo Clásico' },
  { id: 'squircle', label: 'Cuadrado Suave' },
  { id: 'double-ring', label: 'Doble Aro' },
  { id: 'dashed-circle', label: 'Círculo Punteado' },
];

export const CATEGORY_ROW_LAYOUT_OPTIONS: Array<{
  id: CategoryPrecategoryRowLayout;
  label: string;
  hint: string;
}> = [
  { id: 'floating', label: 'Flotante', hint: 'Tarjeta elevada centrada' },
  { id: 'bar', label: 'Barra completa', hint: 'Ancho total acoplado' },
];

export const CATEGORY_ROW_RADIUS_OPTIONS: Array<{
  id: CategoryPrecategoryRowRadius;
  label: string;
  cssValue: string;
  className: string;
}> = [
  { id: 'sharp', label: 'Recto', cssValue: '6px', className: 'rounded-md' },
  { id: 'soft', label: 'Suave', cssValue: '12px', className: 'rounded-xl' },
  { id: 'rounded', label: 'Redondeado', cssValue: '20px', className: 'rounded-[20px]' },
  { id: 'pill', label: 'Píldora', cssValue: '9999px', className: 'rounded-full' },
];

export const CATEGORY_ROW_BUTTON_RADIUS_OPTIONS: Array<{
  id: CategoryPrecategoryButtonRadius;
  label: string;
  className: string;
}> = [
  { id: 'sharp', label: 'Recto', className: 'rounded-md' },
  { id: 'rounded', label: 'Redondeado', className: 'rounded-xl' },
  { id: 'pill', label: 'Píldora', className: 'rounded-full' },
];

export interface CategoryHeroDesignOption {
  id: CategoryHeroDesignStyle;
  label: string;
  description: string;
}

export const CATEGORY_HERO_DESIGN_STYLES: CategoryHeroDesignOption[] = [
  {
    id: 'curved-split',
    label: 'Curva Orgánica',
    description: 'Corte curvo lateral con degradado suave',
  },
  {
    id: 'linear-fade',
    label: 'Degradado Lineal',
    description: 'Transición limpia de izquierda a derecha',
  },
  {
    id: 'angled-diagonal',
    label: 'Corte Diagonal',
    description: 'Bloque geométrico angular sobre la foto',
  },
  {
    id: 'bottom-vignette',
    label: 'Viñeta Inferior',
    description: 'Foto despejada arriba y sombra inferior',
  },
  {
    id: 'full-tint',
    label: 'Velo Uniforme',
    description: 'Capa translúcida pareja sobre todo el banner',
  },
];

export interface CategoryBannerStylePreset {
  id: string;
  label: string;
  swatchBg: string;
  swatchAccent: string;
  styleConfig: CategoryBannerStyleConfig;
}

export const CATEGORY_STYLE_PRESETS: CategoryBannerStylePreset[] = [
  {
    id: 'espresso-ml',
    label: 'Espresso Editorial',
    swatchBg: '#231915',
    swatchAccent: '#FFFFFF',
    styleConfig: {
      ...DEFAULT_CATEGORY_STYLE_CONFIG,
      bannerBgColor: '#1E1B18',
      bannerScrimColor: '#231915',
      kickerColor: '#E5E7EB',
      titleColor: '#FFFFFF',
      descriptionColor: '#D6D3D1',
      carouselBgColor: '#FFFFFF',
      itemCircleBg: '#F4F4F5',
      itemActiveBorderColor: '#EA580C',
      itemActiveBg: '#FFF7ED',
      itemActiveTitleColor: '#C2410C',
    },
  },
  {
    id: 'pirata-sky',
    label: 'Celeste Pirata',
    swatchBg: '#0C4A6E',
    swatchAccent: '#38BDF8',
    styleConfig: {
      ...DEFAULT_CATEGORY_STYLE_CONFIG,
      bannerBgColor: '#0F172A',
      bannerScrimColor: '#0C4A6E',
      bannerBorderColor: '#0284C7',
      kickerColor: '#7DD3FC',
      titleColor: '#FFFFFF',
      descriptionColor: '#E0F2FE',
      carouselBgColor: '#EAF2FA',
      carouselBorderColor: '#BAE6FD',
      itemCircleBg: '#FFFFFF',
      itemBorderColor: '#CBD5E1',
      itemHoverBorderColor: '#0EA5E9',
      itemActiveBg: '#FFFFFF',
      itemActiveBorderColor: '#0284C7',
      itemActiveTitleColor: '#0284C7',
    },
  },
  {
    id: 'naranja-impacto',
    label: 'Naranja Córdoba',
    swatchBg: '#431407',
    swatchAccent: '#EA580C',
    styleConfig: {
      ...DEFAULT_CATEGORY_STYLE_CONFIG,
      bannerBgColor: '#292524',
      bannerScrimColor: '#431407',
      bannerBorderColor: '#EA580C',
      kickerColor: '#FDBA74',
      titleColor: '#FFFFFF',
      descriptionColor: '#FFEDD5',
      carouselBgColor: '#FFF7ED',
      carouselBorderColor: '#FED7AA',
      itemCircleBg: '#FFFFFF',
      itemBorderColor: '#FDBA74',
      itemHoverBorderColor: '#EA580C',
      itemActiveBg: '#FFFFFF',
      itemActiveBorderColor: '#EA580C',
      itemActiveTitleColor: '#C2410C',
    },
  },
  {
    id: 'grafito-pro',
    label: 'Grafito Técnico',
    swatchBg: '#0F172A',
    swatchAccent: '#94A3B8',
    styleConfig: {
      ...DEFAULT_CATEGORY_STYLE_CONFIG,
      bannerBgColor: '#090D16',
      bannerScrimColor: '#0F172A',
      bannerBorderColor: '#334155',
      bannerBorderWidth: 1,
      kickerColor: '#38BDF8',
      titleColor: '#F8FAFC',
      descriptionColor: '#CBD5E1',
      carouselBgColor: '#F8FAFC',
      carouselBorderColor: '#E2E8F0',
      itemCircleBg: '#FFFFFF',
      itemBorderColor: '#CBD5E1',
      itemHoverBorderColor: '#0F172A',
      itemActiveBg: '#E0F2FE',
      itemActiveBorderColor: '#0284C7',
      itemActiveTitleColor: '#0369A1',
      fontFamily: 'display',
    },
  },
  {
    id: 'minimal-claro',
    label: 'Minimal Claro',
    swatchBg: '#F1F5F9',
    swatchAccent: '#0284C7',
    styleConfig: {
      ...DEFAULT_CATEGORY_STYLE_CONFIG,
      bannerBgColor: '#F8FAFC',
      bannerScrimColor: '#F1F5F9',
      bannerBorderColor: '#CBD5E1',
      bannerBorderWidth: 1,
      kickerColor: '#0284C7',
      titleColor: '#0F172A',
      descriptionColor: '#475569',
      carouselBgColor: '#FFFFFF',
      carouselBorderColor: '#E2E8F0',
      itemCircleBg: '#F1F5F9',
      itemBorderColor: '#E2E8F0',
      itemHoverBorderColor: '#0EA5E9',
      itemActiveBg: '#F0F9FF',
      itemActiveBorderColor: '#0EA5E9',
      itemTitleColor: '#334155',
      itemActiveTitleColor: '#0284C7',
    },
  },
];

interface CategoryHeroSeed {
  kicker: string;
  title: string;
  description: string;
  backgroundImage: string;
  styleOverrides?: Partial<CategoryBannerStyleConfig>;
}

const DEFAULT_HERO_SEEDS: Record<string, CategoryHeroSeed> = {
  electronica: {
    kicker: 'TECNOLOGÍA IMPORTADA',
    title: 'ELECTRÓNICA & GADGETS',
    description:
      'Smartphones, audio Hi-Fi y relojes inteligentes con stock real en Córdoba y cuotas sin interés.',
    backgroundImage: '/src/assets/images/smartphone_flagship_1794503214082.jpg',
  },
  hogar: {
    kicker: 'RENOVÁ TUS ESPACIOS',
    title: 'HOGAR & BAZAR',
    description:
      'Electrodomésticos compactos, cafeteras espresso y esenciales diarios seleccionados directo de fábrica.',
    backgroundImage: '/src/assets/images/espresso_home_maker_1794535609235.jpg',
  },
  herramientas: {
    kicker: 'POTENCIA PROFESIONAL',
    title: 'HERRAMIENTAS & OBRA',
    description:
      'Taladros brushless 20V, maletines completos y equipamiento resistente para taller o uso intensivo.',
    backgroundImage: '/src/assets/images/cordless_drill_kit_1794535608234.jpg',
  },
  iluminacion: {
    kicker: 'ENERGÍA EFICIENTE',
    title: 'ILUMINACIÓN LED & SOLAR',
    description:
      'Reflectores exteriores IP66, paneles autónomos y luminarias de alto rendimiento para hogares o galpones.',
    backgroundImage: '/src/assets/images/solar_led_floodlight_1794535608579.jpg',
  },
  moda: {
    kicker: 'DISEÑO URBANO',
    title: 'MOCHILAS & VIAJE',
    description:
      'Modelos ejecutivos impermeables con puerto USB, bolsillos antirrobo y formato apto cabina.',
    backgroundImage: '/src/assets/images/travel_usb_backpack_1794535608163.jpg',
  },
  gaming: {
    kicker: 'MÁXIMA FLUIDEZ',
    title: 'GAMING & COMPUTACIÓN',
    description:
      'Notebooks ultradelgadas, hardware veloz y accesorios preparados para trabajar o jugar sin límites.',
    backgroundImage: '/src/assets/images/ultrabook_laptop_1794503213843.jpg',
  },
};

export function getDefaultCategoryBannerConfig(
  category: CategoryItem,
  categoryProducts: Product[]
): CategoryBannerConfig {
  const defaultSubs = getCategorySubcategories(category, categoryProducts).map(
    (sub) => ({
      ...sub,
      preferIcon: false,
      isActive: true,
    })
  );

  const seed = DEFAULT_HERO_SEEDS[category.id];
  const fallbackImg =
    seed?.backgroundImage ||
    categoryProducts.find((p) => p.isActive !== false && p.image)?.image ||
    '/src/assets/images/smartphone_flagship_1794503214082.jpg';

  const findProdForImg = (img?: string) =>
    categoryProducts.find(
      (p) =>
        p.isActive !== false &&
        Boolean(img) &&
        (p.image === img || p.additionalImages?.includes(img as string))
    );

  const primaryProd =
    findProdForImg(fallbackImg) ||
    categoryProducts.find((p) => p.isActive !== false);

  const primarySlide: CategoryHeroSlide = {
    id: `${category.id}-slide-1`,
    kicker: seed?.kicker || 'SELECCIÓN DESTACADA',
    title: seed?.title || category.label.toUpperCase(),
    description:
      seed?.description ||
      `Explorá artículos importados de ${category.label} con despacho desde Córdoba y envío rápido.`,
    extra: 'Venta minorista y mayorista · Envíos a todo el país',
    backgroundImage: fallbackImg,
    productId: primaryProd?.id,
    linkUrl: primaryProd ? buildProductDetailHref(primaryProd.id) : undefined,
    ctaText: primaryProd ? 'Ver producto' : 'Explorar',
    targetCategory: category.id,
    secondaryCta: 'Ver catálogo',
    secondaryCategory: category.id,
    bgGradient: 'from-[#0369A1] via-[#0284C7] to-[#EA580C]',
    customColorsEnabled: true,
    isActive: true,
  };

  const secondaryImages: string[] = [];
  for (const prod of categoryProducts) {
    if (prod.isActive === false) continue;
    const candidates = [prod.image, ...(prod.additionalImages || [])];
    for (const imgUrl of candidates) {
      if (
        imgUrl &&
        imgUrl !== fallbackImg &&
        !secondaryImages.includes(imgUrl)
      ) {
        secondaryImages.push(imgUrl);
      }
    }
  }

  const defaultSlides: CategoryHeroSlide[] = [primarySlide];
  if (secondaryImages[0]) {
    const prod2 = findProdForImg(secondaryImages[0]) || primaryProd;
    defaultSlides.push({
      id: `${category.id}-slide-2`,
      kicker: 'HASTA 6 CUOTAS SIN INTERÉS',
      title: `TOP EN ${category.label.toUpperCase()}`,
      description:
        'Importación directa sin intermediarios. Despacho inmediato desde Córdoba a todo el país.',
      extra: 'Envío rápido CBA · Cuotas sin interés',
      backgroundImage: secondaryImages[0],
      productId: prod2?.id,
      linkUrl: prod2 ? buildProductDetailHref(prod2.id) : undefined,
      ctaText: prod2 ? 'Ver producto' : 'Ver ofertas',
      targetCategory: category.id,
      secondaryCta: 'Ver catálogo',
      secondaryCategory: category.id,
      bgGradient: 'from-[#0369A1] via-[#0284C7] to-[#EA580C]',
      customColorsEnabled: true,
      isActive: true,
    });
  } else {
    defaultSlides.push({
      id: `${category.id}-slide-2`,
      kicker: 'VENTA MINORISTA Y MAYORISTA',
      title: `OFERTAS ${category.label.toUpperCase()}`,
      description:
        'Precios por unidad y por bulto cerrado con garantía oficial El Pirata CBA.',
      extra: 'Stock permanente · Córdoba a todo el país',
      backgroundImage: fallbackImg,
      productId: primaryProd?.id,
      linkUrl: primaryProd ? buildProductDetailHref(primaryProd.id) : undefined,
      ctaText: primaryProd ? 'Ver producto' : 'Ver ofertas',
      targetCategory: category.id,
      secondaryCta: 'Ver catálogo',
      secondaryCategory: category.id,
      bgGradient: 'from-[#0369A1] via-[#0284C7] to-[#EA580C]',
      customColorsEnabled: true,
      isActive: true,
    });
  }

  if (secondaryImages[1]) {
    const prod3 = findProdForImg(secondaryImages[1]) || primaryProd;
    defaultSlides.push({
      id: `${category.id}-slide-3`,
      kicker: 'ENVÍO RÁPIDO · STOCK REAL',
      title: `LO NUEVO EN ${category.label.toUpperCase()}`,
      description:
        'Ingresos semanales directo de fábrica con la mejor relación precio-calidad del mercado.',
      extra: 'Garantía oficial · Despacho hoy',
      backgroundImage: secondaryImages[1],
      productId: prod3?.id,
      linkUrl: prod3 ? buildProductDetailHref(prod3.id) : undefined,
      ctaText: prod3 ? 'Ver producto' : 'Explorar',
      targetCategory: category.id,
      secondaryCta: 'Ver catálogo',
      secondaryCategory: category.id,
      bgGradient: 'from-[#0369A1] via-[#0284C7] to-[#EA580C]',
      customColorsEnabled: true,
      isActive: true,
    });
  }

  const defaultFloatingSlides: CategoryFloatingSlide[] = [];
  const promoPool = [...secondaryImages, fallbackImg].filter(Boolean);
  const uniquePool = Array.from(new Set(promoPool));
  uniquePool.slice(0, 4).forEach((imgUrl, idx) => {
    const matchedProd = findProdForImg(imgUrl) || primaryProd;
    defaultFloatingSlides.push({
      id: `${category.id}-float-${idx + 1}`,
      image: imgUrl,
      title: matchedProd?.title || `${category.label} · Destacado ${idx + 1}`,
      caption:
        idx === 0
          ? 'Importación directa · Cuotas sin interés'
          : idx === 1
          ? 'Envío rápido CBA a todo el país'
          : 'Stock permanente minorista y mayorista',
      productId: matchedProd?.id,
      linkUrl: matchedProd ? buildProductDetailHref(matchedProd.id) : undefined,
      isCustomUpload: false,
      isActive: true,
    });
  });

  return {
    categoryId: category.id,
    enabled: true,
    showHeroBanner: true,
    heroKicker: primarySlide.kicker,
    heroTitle: primarySlide.title,
    heroDescription: primarySlide.description,
    heroBackgroundImage: primarySlide.backgroundImage,
    heroSlides: defaultSlides,
    heroAutoplaySeconds: HERO_AUTOPLAY_SECONDS,
    heroCountdown: { ...DEFAULT_HERO_COUNTDOWN, enabled: false },
    heroInactiveMode: 'hidden',
    showFloatingCarousel: true,
    floatingSlides: defaultFloatingSlides,
    styleConfig: {
      ...DEFAULT_CATEGORY_STYLE_CONFIG,
      ...(seed?.styleOverrides || {}),
      heroStyle: { ...DEFAULT_HERO_STYLE_CONFIG },
      visualCard: getDefaultVisualCardConfig(category, fallbackImg),
      showSecondaryBanners: true,
      secondaryBanners: getDefaultCategorySecondaryBanners(
        category,
        categoryProducts,
        fallbackImg
      ),
    },
    showBrandFilter: true,
    showFiltersButton: true,
    showQuickFilters: true,
    quickFilters: DEFAULT_QUICK_FILTERS.map((q) => ({ ...q })),
    showSubcategories: true,
    subcategoriesTitle: '¿Qué categoría buscás?',
    subcategoriesSubtitle: `en ${category.label}`,
    showCategorySubtitle: true,
    surfaceTheme: 'sky',
    subcategories: defaultSubs,
  };
}

function sanitizeStyleConfig(
  raw: Partial<CategoryBannerStyleConfig> | undefined,
  fallback: CategoryBannerStyleConfig
): CategoryBannerStyleConfig {
  if (!raw || typeof raw !== 'object') return fallback;

  const str = (val: unknown, def: string) =>
    typeof val === 'string' && val.trim() ? val : def;

  const fontFamily: CategoryBannerFontFamily =
    raw.fontFamily === 'sans' ||
    raw.fontFamily === 'display' ||
    raw.fontFamily === 'impact' ||
    raw.fontFamily === 'condensed' ||
    raw.fontFamily === 'outfit' ||
    raw.fontFamily === 'syne' ||
    raw.fontFamily === 'serif' ||
    raw.fontFamily === 'mono'
      ? raw.fontFamily
      : fallback.fontFamily;

  const titleScale: CategoryBannerTitleScale =
    raw.titleScale === 'compact' ||
    raw.titleScale === 'standard' ||
    raw.titleScale === 'large'
      ? raw.titleScale
      : fallback.titleScale;

  const borderWidth =
    typeof raw.bannerBorderWidth === 'number' &&
    Number.isFinite(raw.bannerBorderWidth)
      ? Math.max(0, Math.min(6, raw.bannerBorderWidth))
      : fallback.bannerBorderWidth;

  const bannerBorderStyle: CategoryBannerBorderStyle =
    raw.bannerBorderStyle === 'solid' ||
    raw.bannerBorderStyle === 'dashed' ||
    raw.bannerBorderStyle === 'dotted' ||
    raw.bannerBorderStyle === 'double' ||
    raw.bannerBorderStyle === 'accent-left' ||
    raw.bannerBorderStyle === 'glow-ring' ||
    raw.bannerBorderStyle === 'offset-frame'
      ? raw.bannerBorderStyle
      : fallback.bannerBorderStyle;

  const bannerRadius: CategoryBannerRadius =
    raw.bannerRadius === 'none' ||
    raw.bannerRadius === 'soft' ||
    raw.bannerRadius === 'rounded' ||
    raw.bannerRadius === 'pill-edge'
      ? raw.bannerRadius
      : fallback.bannerRadius;

  const subItemShape: CategorySubItemShape =
    raw.subItemShape === 'circle' ||
    raw.subItemShape === 'squircle' ||
    raw.subItemShape === 'double-ring' ||
    raw.subItemShape === 'dashed-circle'
      ? raw.subItemShape
      : fallback.subItemShape;

  const scrimOpacity =
    typeof raw.bannerScrimOpacity === 'number' &&
    Number.isFinite(raw.bannerScrimOpacity)
      ? Math.max(0, Math.min(1, Number(raw.bannerScrimOpacity.toFixed(2))))
      : fallback.bannerScrimOpacity;

  const mapLegacyDesignToHero = (val: unknown): HeroDesignStyle | undefined => {
    const direct = normalizeHeroDesignStyle(val);
    if (direct) return direct;
    if (val === 'linear-fade') return 'split-editorial';
    if (val === 'full-tint') return 'minimal-aurora';
    return undefined;
  };

  const heroDesignStyle: CategoryHeroDesignStyle =
    normalizeHeroDesignStyle(raw.heroDesignStyle) ||
    (raw.heroDesignStyle === 'linear-fade' || raw.heroDesignStyle === 'full-tint'
      ? raw.heroDesignStyle
      : undefined) ||
    fallback.heroDesignStyle;

  const rawWidthMode: CategoryBannerWidthMode | undefined =
    raw.heroWidthMode === 'none' ||
    raw.heroWidthMode === 'contained' ||
    raw.heroWidthMode === 'wide' ||
    raw.heroWidthMode === 'full' ||
    raw.heroWidthMode === 'custom'
      ? raw.heroWidthMode
      : raw.heroStyle?.widthMode;

  const rawAspectPreset: CategoryBannerAspectPreset | undefined =
    raw.heroAspectPreset === 'auto' ||
    raw.heroAspectPreset === '16/9' ||
    raw.heroAspectPreset === '21/9' ||
    raw.heroAspectPreset === '32/9' ||
    raw.heroAspectPreset === '4/3' ||
    raw.heroAspectPreset === '3/1' ||
    raw.heroAspectPreset === '1/1' ||
    raw.heroAspectPreset === 'custom'
      ? raw.heroAspectPreset
      : raw.heroStyle?.aspectPreset;

  const sanitizedHeroStyle = normalizeHeroStyleConfig({
    ...(fallback.heroStyle || DEFAULT_HERO_STYLE_CONFIG),
    ...(raw.heroStyle || {}),
    designStyle:
      normalizeHeroDesignStyle(raw.heroStyle?.designStyle) ??
      mapLegacyDesignToHero(raw.heroDesignStyle) ??
      fallback.heroStyle?.designStyle ??
      DEFAULT_HERO_STYLE_CONFIG.designStyle,
    ...(rawWidthMode ? { widthMode: rawWidthMode } : {}),
    ...(rawAspectPreset ? { aspectPreset: rawAspectPreset } : {}),
    ...(typeof raw.heroMaxWidthPx === 'number' && Number.isFinite(raw.heroMaxWidthPx)
      ? { customMaxWidthPx: raw.heroMaxWidthPx }
      : {}),
    ...(typeof raw.heroDesktopHeightPx === 'number' &&
    Number.isFinite(raw.heroDesktopHeightPx)
      ? { desktopHeightPx: raw.heroDesktopHeightPx }
      : {}),
    ...(typeof raw.heroMobileHeightPx === 'number' &&
    Number.isFinite(raw.heroMobileHeightPx)
      ? { mobileHeightPx: raw.heroMobileHeightPx }
      : {}),
  });

  const validThemes: CategoryVisualCardTheme[] = [
    'pirata-sky',
    'pirata-orange',
    'pirata-navy',
    'pirata-clean',
    'pirata-amber',
  ];

  const sanitizeVisualCard = (
    rawCard: Partial<CategoryVisualCardConfig> | undefined,
    fallbackCard: CategoryVisualCardConfig | undefined
  ): CategoryVisualCardConfig | undefined => {
    if (!rawCard || typeof rawCard !== 'object') return fallbackCard;
    const theme: CategoryVisualCardTheme =
      rawCard.theme && validThemes.includes(rawCard.theme)
        ? rawCard.theme
        : fallbackCard?.theme || 'pirata-sky';

    const imageCleared = Boolean(rawCard.imageCleared);
    const rawImg = typeof rawCard.image === 'string' ? rawCard.image.trim() : '';

    return {
      enabled:
        typeof rawCard.enabled === 'boolean'
          ? rawCard.enabled
          : fallbackCard?.enabled ?? true,
      title:
        typeof rawCard.title === 'string'
          ? rawCard.title
          : fallbackCard?.title || '',
      eyebrow:
        typeof rawCard.eyebrow === 'string'
          ? rawCard.eyebrow
          : fallbackCard?.eyebrow ?? '',
      promoText:
        typeof rawCard.promoText === 'string'
          ? rawCard.promoText
          : fallbackCard?.promoText ?? '',
      promoColor:
        typeof rawCard.promoColor === 'string' && rawCard.promoColor.trim()
          ? rawCard.promoColor.trim().slice(0, 32)
          : fallbackCard?.promoColor,
      subtitle:
        typeof rawCard.subtitle === 'string'
          ? rawCard.subtitle
          : fallbackCard?.subtitle ?? '',
      subtitleColor:
        typeof rawCard.subtitleColor === 'string' && rawCard.subtitleColor.trim()
          ? sanitizeHexColor(rawCard.subtitleColor) || fallbackCard?.subtitleColor
          : fallbackCard?.subtitleColor,
      bgColor: sanitizeHexColor(rawCard.bgColor) ?? sanitizeHexColor(fallbackCard?.bgColor),
      bgColorEnd:
        sanitizeHexColor(rawCard.bgColorEnd) ?? sanitizeHexColor(fallbackCard?.bgColorEnd),
      borderColor:
        sanitizeHexColor(rawCard.borderColor) ?? sanitizeHexColor(fallbackCard?.borderColor),
      titleColor:
        sanitizeHexColor(rawCard.titleColor) ?? sanitizeHexColor(fallbackCard?.titleColor),
      eyebrowColor:
        sanitizeHexColor(rawCard.eyebrowColor) ?? sanitizeHexColor(fallbackCard?.eyebrowColor),
      metaColor:
        sanitizeHexColor(rawCard.metaColor) ?? sanitizeHexColor(fallbackCard?.metaColor),
      stripColor:
        sanitizeHexColor(rawCard.stripColor) ?? sanitizeHexColor(fallbackCard?.stripColor),
      image: imageCleared ? '' : rawImg || fallbackCard?.image || '',
      imageCleared,
      theme,
    };
  };

  const resolvedBgMode: CategoryCarouselBgMode =
    raw.carouselBgMode === 'solid' ||
    raw.carouselBgMode === 'gradient' ||
    raw.carouselBgMode === 'transparent'
      ? raw.carouselBgMode
      : raw.carouselTransparent === true
        ? 'transparent'
        : fallback.carouselBgMode || (fallback.carouselTransparent ? 'transparent' : 'solid');

  const resolvedBgDirection: CategoryCarouselBgDirection =
    raw.carouselBgDirection === 'to right' ||
    raw.carouselBgDirection === 'to bottom' ||
    raw.carouselBgDirection === '135deg'
      ? raw.carouselBgDirection
      : fallback.carouselBgDirection || 'to right';

  const preserveDeviceOverride = <T extends object>(
    ov: T | undefined
  ): T | undefined => {
    if (!ov || typeof ov !== 'object' || Array.isArray(ov)) return undefined;
    const out: Record<string, unknown> = {};
    let hasKeys = false;
    for (const [k, v] of Object.entries(ov as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = v;
        hasKeys = true;
      }
    }
    return hasKeys ? (out as T) : undefined;
  };

  const sanitizedDesktopOverride = preserveDeviceOverride(raw.desktopOverride);
  const sanitizedMobileOverride = preserveDeviceOverride(raw.mobileOverride);

  return {
    bannerBgColor: str(raw.bannerBgColor, fallback.bannerBgColor),
    bannerScrimColor: str(raw.bannerScrimColor, fallback.bannerScrimColor),
    bannerScrimOpacity: scrimOpacity,
    heroDesignStyle,
    carouselBgColor: str(raw.carouselBgColor, fallback.carouselBgColor),
    carouselBgColorEnd: str(
      raw.carouselBgColorEnd,
      fallback.carouselBgColorEnd || '#E0F2FE'
    ),
    carouselBgMode: resolvedBgMode,
    carouselBgDirection: resolvedBgDirection,
    carouselTransparent: resolvedBgMode === 'transparent',
    carouselTexture: normalizeCategoryCarouselTexture(
      raw.carouselTexture ?? fallback.carouselTexture
    ),
    carouselTextureColor:
      sanitizeHexColor(raw.carouselTextureColor) ??
      sanitizeHexColor(fallback.carouselTextureColor),
    carouselTextureOpacity:
      typeof raw.carouselTextureOpacity === 'number' &&
      Number.isFinite(raw.carouselTextureOpacity)
        ? Math.max(0, Math.min(100, Math.round(raw.carouselTextureOpacity)))
        : fallback.carouselTextureOpacity ?? 26,
    bannerBorderColor: str(raw.bannerBorderColor, fallback.bannerBorderColor),
    bannerBorderWidth: borderWidth,
    bannerBorderStyle,
    bannerRadius,
    carouselBorderColor: str(raw.carouselBorderColor, fallback.carouselBorderColor),
    carouselRowLayout:
      raw.carouselRowLayout === 'floating' || raw.carouselRowLayout === 'bar'
        ? raw.carouselRowLayout
        : fallback.carouselRowLayout || 'floating',
    carouselRowRadius:
      raw.carouselRowRadius === 'sharp' ||
      raw.carouselRowRadius === 'soft' ||
      raw.carouselRowRadius === 'rounded' ||
      raw.carouselRowRadius === 'pill'
        ? raw.carouselRowRadius
        : fallback.carouselRowRadius || 'rounded',
    carouselRowBorderWidth:
      typeof raw.carouselRowBorderWidth === 'number' &&
      Number.isFinite(raw.carouselRowBorderWidth)
        ? Math.max(0, Math.min(4, Math.round(raw.carouselRowBorderWidth)))
        : fallback.carouselRowBorderWidth ?? 1,
    carouselButtonRadius:
      raw.carouselButtonRadius === 'sharp' ||
      raw.carouselButtonRadius === 'rounded' ||
      raw.carouselButtonRadius === 'pill'
        ? raw.carouselButtonRadius
        : fallback.carouselButtonRadius || 'pill',
    subItemShape,
    itemCircleBg: str(raw.itemCircleBg, fallback.itemCircleBg),
    itemBorderColor: str(raw.itemBorderColor, fallback.itemBorderColor),
    itemHoverBorderColor: str(
      raw.itemHoverBorderColor,
      fallback.itemHoverBorderColor
    ),
    itemActiveBg: str(raw.itemActiveBg, fallback.itemActiveBg),
    itemActiveBorderColor: str(
      raw.itemActiveBorderColor,
      fallback.itemActiveBorderColor
    ),
    fontFamily,
    titleScale,
    kickerColor: str(raw.kickerColor, fallback.kickerColor),
    titleColor: str(raw.titleColor, fallback.titleColor),
    descriptionColor: str(raw.descriptionColor, fallback.descriptionColor),
    sectionTitleColor: str(raw.sectionTitleColor, fallback.sectionTitleColor),
    itemTitleColor: str(raw.itemTitleColor, fallback.itemTitleColor),
    itemActiveTitleColor: str(
      raw.itemActiveTitleColor,
      fallback.itemActiveTitleColor
    ),
    visualCard: sanitizeVisualCard(raw.visualCard, fallback.visualCard),
    heroStyle: sanitizedHeroStyle,
    heroWidthMode: sanitizedHeroStyle.widthMode,
    heroMaxWidthPx: sanitizedHeroStyle.customMaxWidthPx,
    heroAspectPreset: sanitizedHeroStyle.aspectPreset,
    heroDesktopHeightPx: sanitizedHeroStyle.desktopHeightPx,
    heroMobileHeightPx: sanitizedHeroStyle.mobileHeightPx,
    floatingWidthMode:
      raw.floatingWidthMode === 'none' ||
      raw.floatingWidthMode === 'contained' ||
      raw.floatingWidthMode === 'wide' ||
      raw.floatingWidthMode === 'full' ||
      raw.floatingWidthMode === 'custom'
        ? raw.floatingWidthMode
        : fallback.floatingWidthMode,
    floatingHeightPx:
      typeof raw.floatingHeightPx === 'number' &&
      Number.isFinite(raw.floatingHeightPx)
        ? Math.max(120, Math.min(420, Math.round(raw.floatingHeightPx)))
        : fallback.floatingHeightPx,
    showSecondaryBanners:
      typeof raw.showSecondaryBanners === 'boolean'
        ? raw.showSecondaryBanners
        : fallback.showSecondaryBanners ?? true,
    secondaryBanners: Array.isArray(raw.secondaryBanners)
      ? raw.secondaryBanners.map((b, idx) => {
          const cleanProdId =
            typeof b?.productId === 'string' && b.productId.trim()
              ? b.productId.trim()
              : undefined;
          const cleanLink =
            typeof b?.linkUrl === 'string' && b.linkUrl.trim()
              ? sanitizeBannerLinkUrl(b.linkUrl)?.href || b.linkUrl.trim().slice(0, 500)
              : cleanProdId
                ? buildProductDetailHref(cleanProdId)
                : undefined;
          const validSecAspect: HeroSecondaryAspectPreset | undefined =
            b?.aspectPreset === 'auto' ||
            b?.aspectPreset === '16/9' ||
            b?.aspectPreset === '4/3' ||
            b?.aspectPreset === '3/2' ||
            b?.aspectPreset === '21/9' ||
            b?.aspectPreset === '1/1' ||
            b?.aspectPreset === '3/4'
              ? b.aspectPreset
              : undefined;
          return {
            id:
              typeof b?.id === 'string' && b.id.trim()
                ? b.id.trim()
                : `cat-sec-${idx + 1}`,
            isActive: b?.isActive !== false,
            eyebrow: typeof b?.eyebrow === 'string' ? b.eyebrow.slice(0, 40) : '',
            title:
              typeof b?.title === 'string'
                ? b.title.slice(0, 90)
                : '',
            promoText: typeof b?.promoText === 'string' ? b.promoText.slice(0, 40) : '',
            subtitle: typeof b?.subtitle === 'string' ? b.subtitle.slice(0, 80) : '',
            ctaText: typeof b?.ctaText === 'string' ? b.ctaText.slice(0, 40) : '',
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
            ...(b?.redirectType === 'product' || b?.redirectType === 'category'
              ? { redirectType: b.redirectType }
              : {}),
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
            desktopHeightPx:
              typeof b?.desktopHeightPx === 'number' &&
              Number.isFinite(b.desktopHeightPx)
                ? Math.max(72, Math.min(360, Math.round(b.desktopHeightPx)))
                : undefined,
            widthPercent:
              typeof b?.widthPercent === 'number' && Number.isFinite(b.widthPercent)
                ? Math.max(40, Math.min(100, Math.round(b.widthPercent)))
                : undefined,
            aspectPreset: validSecAspect,
            colSpan:
              typeof b?.colSpan === 'number' && Number.isFinite(b.colSpan)
                ? Math.max(1, Math.min(12, Math.round(b.colSpan)))
                : undefined,
            heightWeight:
              typeof b?.heightWeight === 'number' && Number.isFinite(b.heightWeight)
                ? Math.max(0.5, Math.min(3, Number(b.heightWeight.toFixed(2))))
                : undefined,
          };
        })
      : fallback.secondaryBanners,
    ...(sanitizedDesktopOverride ? { desktopOverride: sanitizedDesktopOverride } : {}),
    ...(sanitizedMobileOverride ? { mobileOverride: sanitizedMobileOverride } : {}),
  };
}

export function getDefaultCategorySecondaryBanners(
  category: CategoryItem,
  categoryProducts: Product[],
  fallbackImg = ''
): CategorySecondaryBannerConfig[] {
  const activeProds = categoryProducts.filter((p) => p.isActive !== false);
  const pool = activeProds.slice(0, 3);
  const palettes = [
    {
      bgColor: '#FFF3A8',
      bgColorEnd: '#FFE047',
      titleColor: '#0F172A',
      accentColor: '#111827',
      eyebrowColor: '#334155',
      promoFallback: '40% OFF',
      subtitleFallback: 'Cuotas sin interés',
    },
    {
      bgColor: '#E0F2FE',
      bgColorEnd: '#BAE6FD',
      titleColor: '#0C4A6E',
      accentColor: '#0369A1',
      eyebrowColor: '#0284C7',
      promoFallback: '35% OFF',
      subtitleFallback: 'Stock CBA hoy',
    },
    {
      bgColor: '#FFEDD5',
      bgColorEnd: '#FED7AA',
      titleColor: '#431407',
      accentColor: '#C2410C',
      eyebrowColor: '#9A3412',
      promoFallback: '25% OFF',
      subtitleFallback: 'Envío rápido',
    },
  ];

  return [0, 1, 2].map((idx) => {
    const prod = pool[idx] || pool[0];
    const pal = palettes[idx];
    const discPct =
      prod && prod.originalPrice && prod.originalPrice > prod.price
        ? Math.round(((prod.originalPrice - prod.price) / prod.originalPrice) * 100)
        : 0;
    return {
      id: `${category.id}-sec-${idx + 1}`,
      isActive: true,
      eyebrow: 'HASTA',
      title: prod
        ? prod.title.split(' ').slice(0, 3).join(' ')
        : `${category.label} #${idx + 1}`,
      promoText: discPct > 0 ? `${discPct}% OFF` : pal.promoFallback,
      subtitle: prod?.freeShipping ? 'Envío gratis' : pal.subtitleFallback,
      ctaText: 'Ver oferta',
      image: prod?.image || fallbackImg,
      productId: prod?.id,
      linkUrl: prod ? buildProductDetailHref(prod.id) : undefined,
      bgColor: pal.bgColor,
      bgColorEnd: pal.bgColorEnd,
      titleColor: pal.titleColor,
      accentColor: pal.accentColor,
      eyebrowColor: pal.eyebrowColor,
    };
  });
}

export function resolveCategorySecondaryBanners(
  config: CategoryBannerConfig | null | undefined,
  category: CategoryItem,
  categoryProducts: Product[]
): CategorySecondaryBannerConfig[] {
  const saved = config?.styleConfig?.secondaryBanners;
  if (Array.isArray(saved)) {
    return saved;
  }
  const heroImg =
    config?.heroSlides?.find((s) => s.isActive !== false && s.backgroundImage)
      ?.backgroundImage ||
    config?.heroBackgroundImage ||
    categoryProducts.find((p) => p.isActive !== false)?.image ||
    '';
  return getDefaultCategorySecondaryBanners(category, categoryProducts, heroImg);
}

export interface ResolvedCategoryVisualCard extends CategoryVisualCardConfig {
  categoryId: string;
  productCount: number;
  hasCustomImage: boolean;
}

export function resolveCategoryVisualCard(
  config: CategoryBannerConfig | null | undefined,
  category: CategoryItem,
  categoryProducts: Product[]
): ResolvedCategoryVisualCard {
  const activeProds = categoryProducts.filter((p) => p.isActive !== false);
  const firstProductImg = activeProds[0]?.image || '';
  const heroImg =
    config?.heroSlides?.find((s) => s.isActive !== false && s.backgroundImage)
      ?.backgroundImage ||
    config?.heroBackgroundImage ||
    firstProductImg;

  const fallback = getDefaultVisualCardConfig(category, firstProductImg || heroImg);
  const saved = config?.styleConfig?.visualCard;

  if (!saved) {
    return {
      ...fallback,
      categoryId: category.id,
      productCount: activeProds.length,
      hasCustomImage: false,
    };
  }

  const imageCleared = Boolean(saved.imageCleared);
  const savedImg = typeof saved.image === 'string' ? saved.image.trim() : '';
  const resolvedImage = imageCleared
    ? ''
    : savedImg || firstProductImg || heroImg || '';

  return {
    categoryId: category.id,
    enabled: saved.enabled !== false && config?.enabled !== false,
    title: typeof saved.title === 'string' ? saved.title : category.label,
    eyebrow: typeof saved.eyebrow === 'string' ? saved.eyebrow : fallback.eyebrow,
    promoText:
      typeof saved.promoText === 'string' ? saved.promoText : fallback.promoText,
    promoColor:
      typeof saved.promoColor === 'string' && saved.promoColor.trim()
        ? saved.promoColor.trim()
        : undefined,
    subtitle:
      typeof saved.subtitle === 'string' ? saved.subtitle : fallback.subtitle,
    subtitleColor:
      typeof saved.subtitleColor === 'string' && saved.subtitleColor.trim()
        ? sanitizeHexColor(saved.subtitleColor) || saved.subtitleColor.trim()
        : undefined,
    bgColor: sanitizeHexColor(saved.bgColor),
    bgColorEnd: sanitizeHexColor(saved.bgColorEnd),
    borderColor: sanitizeHexColor(saved.borderColor),
    titleColor: sanitizeHexColor(saved.titleColor),
    eyebrowColor: sanitizeHexColor(saved.eyebrowColor),
    metaColor: sanitizeHexColor(saved.metaColor),
    stripColor: sanitizeHexColor(saved.stripColor),
    image: resolvedImage,
    imageCleared,
    theme: saved.theme || fallback.theme,
    productCount: activeProds.length,
    hasCustomImage: Boolean(savedImg && !imageCleared),
  };
}

export function resolveCategoryBannerConfig(
  map: CategoryBannersMap,
  category: CategoryItem | undefined,
  categoryProducts: Product[]
): CategoryBannerConfig | null {
  if (!category || category.id === 'all') return null;

  const fallback = getDefaultCategoryBannerConfig(category, categoryProducts);
  const custom = map[category.id];
  if (!custom) return fallback;

  const knownQuickIds = new Set(DEFAULT_QUICK_FILTERS.map((q) => q.id));
  const savedQuick = Array.isArray(custom.quickFilters)
    ? custom.quickFilters.filter((q) => knownQuickIds.has(q.id))
    : [];
  const missingQuick = DEFAULT_QUICK_FILTERS.filter(
    (def) => !savedQuick.some((q) => q.id === def.id)
  );
  const mergedQuickFilters =
    savedQuick.length > 0
      ? [...savedQuick, ...missingQuick]
      : fallback.quickFilters;

  const activeProducts = categoryProducts.filter((p) => p.isActive !== false);
  const resolvedSubs: SubcategoryOption[] = Array.isArray(custom.subcategories)
    ? custom.subcategories.map((sub) => {
        const autoImage =
          !sub.image && !sub.preferIcon && sub.keywords?.length
            ? findMatchingProductImage(activeProducts, sub.keywords)
            : undefined;
        return {
          ...sub,
          isActive: sub.isActive !== false,
          preferIcon: Boolean(sub.preferIcon),
          image: sub.preferIcon ? undefined : sub.image || autoImage,
        };
      })
    : fallback.subcategories;

  const resolvedPrimaryKicker =
    typeof custom.heroKicker === 'string'
      ? custom.heroKicker
      : fallback.heroKicker;
  const resolvedPrimaryTitle =
    typeof custom.heroTitle === 'string'
      ? custom.heroTitle
      : fallback.heroTitle;
  const resolvedPrimaryDescription =
    typeof custom.heroDescription === 'string'
      ? custom.heroDescription
      : fallback.heroDescription;
  const resolvedPrimaryBg =
    typeof custom.heroBackgroundImage === 'string'
      ? custom.heroBackgroundImage
      : fallback.heroBackgroundImage;

  const resolvedSlides: CategoryHeroSlide[] = Array.isArray(custom.heroSlides)
    ? custom.heroSlides.map((s, idx) => {
      const slideRedirectType: BannerRedirectType | undefined =
        s.redirectType === 'product' || s.redirectType === 'category'
          ? s.redirectType
          : undefined;
      const slideSecRedirectType: BannerRedirectType | undefined =
        s.secondaryRedirectType === 'product' || s.secondaryRedirectType === 'category'
          ? s.secondaryRedirectType
          : undefined;
      const cleanProdId =
        slideRedirectType === 'category'
          ? undefined
          : typeof s.productId === 'string' && s.productId.trim()
            ? s.productId.trim()
            : undefined;
      const cleanTargetCat =
        typeof s.targetCategory === 'string' && s.targetCategory.trim()
          ? s.targetCategory.trim()
          : category.id;
      const cleanLink =
        typeof s.linkUrl === 'string' && s.linkUrl.trim()
          ? sanitizeBannerLinkUrl(s.linkUrl)?.href || s.linkUrl.trim().slice(0, 500)
          : cleanProdId
            ? buildProductDetailHref(cleanProdId)
            : slideRedirectType === 'category'
              ? buildCategoryHref(cleanTargetCat)
              : undefined;
      const mobileIndep = Boolean(s.mobileIndependent);
      return {
        id: s.id || `${category.id}-slide-${idx + 1}`,
        kicker: typeof s.kicker === 'string' ? s.kicker : '',
        title: typeof s.title === 'string' ? s.title : '',
        description: typeof s.description === 'string' ? s.description : '',
        extra: typeof s.extra === 'string' ? s.extra : '',
        kickerColor: sanitizeHexColor(s.kickerColor),
        titleColor: sanitizeHexColor(s.titleColor),
        descriptionColor: sanitizeHexColor(s.descriptionColor),
        extraColor: sanitizeHexColor(s.extraColor),
        bgColor: sanitizeHexColor(s.bgColor),
        bgColorEnd: sanitizeHexColor(s.bgColorEnd),
        bgGradient:
          typeof s.bgGradient === 'string' && s.bgGradient.trim()
            ? s.bgGradient.trim()
            : 'from-[#0369A1] via-[#0284C7] to-[#EA580C]',
        bgOpacity:
          typeof s.bgOpacity === 'number' && Number.isFinite(s.bgOpacity)
            ? Math.max(0, Math.min(1, Number(s.bgOpacity.toFixed(2))))
            : undefined,
        customColorsEnabled:
          typeof s.customColorsEnabled === 'boolean'
            ? s.customColorsEnabled
            : true,
        isBrandArt: Boolean(s.isBrandArt),
        backgroundImage:
          typeof s.backgroundImage === 'string' ? s.backgroundImage : '',
        mobileImage:
          mobileIndep && typeof s.mobileImage === 'string' && s.mobileImage.trim()
            ? s.mobileImage.trim()
            : undefined,
        videoUrl: typeof s.videoUrl === 'string' ? s.videoUrl : '',
        mobileVideoUrl:
          mobileIndep &&
          typeof s.mobileVideoUrl === 'string' &&
          s.mobileVideoUrl.trim()
            ? s.mobileVideoUrl.trim()
            : undefined,
        mobileIndependent: mobileIndep,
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
        videoCloudinary: sanitizeCloudinaryVideoConfig(s.videoCloudinary),
        overlayLayout: sanitizeHeroOverlayLayout(s.overlayLayout),
        designStyle: normalizeHeroDesignStyle(s.designStyle),
        showTimer: Boolean(s.showTimer),
        timerHours:
          typeof s.timerHours === 'number' && Number.isFinite(s.timerHours)
            ? Math.max(1, Math.min(999, Math.round(s.timerHours)))
            : undefined,
        timerExpiresAt:
          typeof s.timerExpiresAt === 'string' && s.timerExpiresAt.trim()
            ? s.timerExpiresAt.trim()
            : undefined,
        timerLabel: typeof s.timerLabel === 'string' ? s.timerLabel : undefined,
        timerColor: s.timerColor
          ? normalizeFlashTimerColor(s.timerColor)
          : undefined,
        timerOpacity:
          typeof s.timerOpacity === 'number' && Number.isFinite(s.timerOpacity)
            ? Math.max(0, Math.min(100, Math.round(s.timerOpacity)))
            : undefined,
        ...(slideRedirectType ? { redirectType: slideRedirectType } : {}),
        productId: cleanProdId,
        linkUrl: cleanLink,
        ctaText: typeof s.ctaText === 'string' ? s.ctaText : undefined,
        targetCategory: cleanTargetCat,
        secondaryCta:
          typeof s.secondaryCta === 'string' ? s.secondaryCta : undefined,
        secondaryCategory:
          typeof s.secondaryCategory === 'string' && s.secondaryCategory.trim()
            ? s.secondaryCategory.trim()
            : category.id,
        ...(slideSecRedirectType ? { secondaryRedirectType: slideSecRedirectType } : {}),
        secondaryProductId:
          slideSecRedirectType === 'category'
            ? undefined
            : typeof s.secondaryProductId === 'string' && s.secondaryProductId.trim()
              ? s.secondaryProductId.trim()
              : undefined,
        secondaryLinkUrl:
          typeof s.secondaryLinkUrl === 'string' && s.secondaryLinkUrl.trim()
            ? sanitizeBannerLinkUrl(s.secondaryLinkUrl)?.href ||
              s.secondaryLinkUrl.trim().slice(0, 500)
            : undefined,
        isActive: s.isActive !== false,
        ...(s.desktopOverride && typeof s.desktopOverride === 'object'
          ? { desktopOverride: s.desktopOverride }
          : {}),
        ...(s.mobileOverride && typeof s.mobileOverride === 'object'
          ? { mobileOverride: s.mobileOverride }
          : {}),
      };
      })
    : [
        {
          id: `${category.id}-slide-1`,
          kicker: resolvedPrimaryKicker,
          title: resolvedPrimaryTitle,
          description: resolvedPrimaryDescription,
          extra: fallback.heroSlides?.[0]?.extra,
          backgroundImage: resolvedPrimaryBg,
          productId: fallback.heroSlides?.[0]?.productId,
          linkUrl: fallback.heroSlides?.[0]?.linkUrl,
          ctaText: fallback.heroSlides?.[0]?.ctaText,
          targetCategory: category.id,
          secondaryCta: fallback.heroSlides?.[0]?.secondaryCta,
          secondaryCategory: category.id,
          bgGradient: 'from-[#0369A1] via-[#0284C7] to-[#EA580C]',
          customColorsEnabled: true,
          isActive: true,
        },
        ...(fallback.heroSlides?.slice(1) || []),
      ];

  const resolvedFloatingSlides: CategoryFloatingSlide[] = Array.isArray(
    custom.floatingSlides
  )
    ? custom.floatingSlides
        .filter((s): s is CategoryFloatingSlide => Boolean(s && typeof s === 'object'))
        .map((s, idx) => {
          const floatRedirectType: BannerRedirectType | undefined =
            s.redirectType === 'product' || s.redirectType === 'category'
              ? s.redirectType
              : undefined;
          const cleanProdId =
            floatRedirectType === 'category'
              ? undefined
              : typeof s.productId === 'string' && s.productId.trim()
                ? s.productId.trim()
                : undefined;
          const cleanCatId =
            typeof s.categoryId === 'string' && s.categoryId.trim()
              ? s.categoryId.trim()
              : undefined;
          const cleanLink =
            typeof s.linkUrl === 'string' && s.linkUrl.trim()
              ? sanitizeBannerLinkUrl(s.linkUrl)?.href || s.linkUrl.trim().slice(0, 500)
              : cleanProdId
                ? buildProductDetailHref(cleanProdId)
                : floatRedirectType === 'category' && cleanCatId
                  ? buildCategoryHref(cleanCatId)
                  : undefined;
          return {
            id: s.id || `${category.id}-float-${idx + 1}`,
            image: typeof s.image === 'string' ? s.image : '',
            videoUrl: typeof s.videoUrl === 'string' ? s.videoUrl : '',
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
            videoCloudinary: sanitizeCloudinaryVideoConfig(s.videoCloudinary),
            title: typeof s.title === 'string' ? s.title : '',
            caption: typeof s.caption === 'string' ? s.caption : '',
            extra: typeof s.extra === 'string' ? s.extra : '',
            titleColor: sanitizeHexColor(s.titleColor),
            captionColor: sanitizeHexColor(s.captionColor),
            extraColor: sanitizeHexColor(s.extraColor),
            bgColor: sanitizeHexColor(s.bgColor),
            bgColorEnd: sanitizeHexColor(s.bgColorEnd),
            ...(floatRedirectType ? { redirectType: floatRedirectType } : {}),
            productId: cleanProdId,
            categoryId: cleanCatId,
            linkUrl: cleanLink,
            isCustomUpload: Boolean(s.isCustomUpload),
            isActive: s.isActive !== false,
            ...(s.desktopOverride && typeof s.desktopOverride === 'object'
              ? { desktopOverride: s.desktopOverride }
              : {}),
            ...(s.mobileOverride && typeof s.mobileOverride === 'object'
              ? { mobileOverride: s.mobileOverride }
              : {}),
          };
        })
    : fallback.floatingSlides || [];

  const resolvedAutoplay =
    typeof custom.heroAutoplaySeconds === 'number' &&
    Number.isFinite(custom.heroAutoplaySeconds)
      ? Math.max(0, Math.min(60, Math.round(custom.heroAutoplaySeconds)))
      : HERO_AUTOPLAY_SECONDS;

  const rawCountdown = custom.heroCountdown;
  const resolvedCountdown: HeroPromoCountdownConfig =
    rawCountdown && typeof rawCountdown === 'object'
      ? {
          enabled: false,
          title:
            typeof rawCountdown.title === 'string'
              ? rawCountdown.title
              : DEFAULT_HERO_COUNTDOWN.title,
          expiresAt:
            typeof rawCountdown.expiresAt === 'string' &&
            rawCountdown.expiresAt.trim()
              ? rawCountdown.expiresAt
              : DEFAULT_HERO_COUNTDOWN.expiresAt,
          timerColor: rawCountdown.timerColor
            ? normalizeFlashTimerColor(rawCountdown.timerColor)
            : undefined,
          timerOpacity:
            typeof rawCountdown.timerOpacity === 'number' &&
            Number.isFinite(rawCountdown.timerOpacity)
              ? Math.max(0, Math.min(100, Math.round(rawCountdown.timerOpacity)))
              : undefined,
          bgColor: sanitizeHexColor(rawCountdown.bgColor),
          bgColorEnd: sanitizeHexColor(rawCountdown.bgColorEnd),
        }
      : { ...DEFAULT_HERO_COUNTDOWN, enabled: false };

  return {
    categoryId: category.id,
    enabled: typeof custom.enabled === 'boolean' ? custom.enabled : true,
    showHeroBanner:
      typeof custom.showHeroBanner === 'boolean' ? custom.showHeroBanner : true,
    heroKicker: resolvedSlides[0]?.kicker ?? resolvedPrimaryKicker,
    heroTitle: resolvedSlides[0]?.title ?? resolvedPrimaryTitle,
    heroDescription: resolvedSlides[0]?.description ?? resolvedPrimaryDescription,
    heroBackgroundImage:
      resolvedSlides[0]?.backgroundImage ?? resolvedPrimaryBg,
    heroSlides: resolvedSlides,
    heroAutoplaySeconds: resolvedAutoplay,
    heroCountdown: resolvedCountdown,
    heroInactiveMode:
      custom.heroInactiveMode === 'product-grid'
        ? 'product-grid'
        : custom.heroInactiveMode === 'hidden'
          ? 'hidden'
          : 'hidden',
    heroReplacementGridTitle:
      typeof custom.heroReplacementGridTitle === 'string'
        ? custom.heroReplacementGridTitle
        : undefined,
    heroReplacementGridSubtitle:
      typeof custom.heroReplacementGridSubtitle === 'string'
        ? custom.heroReplacementGridSubtitle
        : undefined,
    heroReplacementProductIds: Array.isArray(custom.heroReplacementProductIds)
      ? custom.heroReplacementProductIds
          .filter((id): id is string => typeof id === 'string' && Boolean(id.trim()))
          .slice(0, 8)
      : undefined,
    heroReplacementMaxItems:
      typeof custom.heroReplacementMaxItems === 'number' &&
      Number.isFinite(custom.heroReplacementMaxItems)
        ? Math.max(2, Math.min(8, Math.round(custom.heroReplacementMaxItems)))
        : undefined,
    showFloatingCarousel:
      typeof custom.showFloatingCarousel === 'boolean'
        ? custom.showFloatingCarousel
        : true,
    floatingSlides: resolvedFloatingSlides,
    styleConfig: sanitizeStyleConfig(custom.styleConfig, fallback.styleConfig),
    showBrandFilter:
      typeof custom.showBrandFilter === 'boolean' ? custom.showBrandFilter : true,
    showFiltersButton:
      typeof custom.showFiltersButton === 'boolean'
        ? custom.showFiltersButton
        : true,
    showQuickFilters:
      typeof custom.showQuickFilters === 'boolean'
        ? custom.showQuickFilters
        : true,
    quickFilters: mergedQuickFilters,
    showSubcategories:
      typeof custom.showSubcategories === 'boolean'
        ? custom.showSubcategories
        : true,
    subcategoriesTitle:
      typeof custom.subcategoriesTitle === 'string'
        ? custom.subcategoriesTitle
        : fallback.subcategoriesTitle,
    subcategoriesSubtitle:
      typeof custom.subcategoriesSubtitle === 'string'
        ? custom.subcategoriesSubtitle
        : fallback.subcategoriesSubtitle,
    showCategorySubtitle:
      typeof custom.showCategorySubtitle === 'boolean'
        ? custom.showCategorySubtitle
        : true,
    surfaceTheme:
      custom.surfaceTheme === 'sky' ||
      custom.surfaceTheme === 'neutral' ||
      custom.surfaceTheme === 'warm' ||
      custom.surfaceTheme === 'none'
        ? custom.surfaceTheme
        : 'sky',
    subcategories: resolvedSubs,
  };
}

const DEFAULT_HERO_COLORS_SET = new Set(['#0369a1', '#0284c7', '#ffffff', '#e0f2fe']);

export function categoryHeroSlideToHeroSlide(
  slide: CategoryHeroSlide,
  categoryId = 'all',
  styleConfig?: Partial<CategoryBannerStyleConfig>
): HeroSlideConfig {
  const customBannerBg = sanitizeHexColor(styleConfig?.bannerBgColor);
  const customBannerScrim = sanitizeHexColor(styleConfig?.bannerScrimColor);
  const hasCustomCategoryPalette = Boolean(
    (customBannerBg && !DEFAULT_HERO_COLORS_SET.has(customBannerBg.toLowerCase())) ||
      (customBannerScrim && !DEFAULT_HERO_COLORS_SET.has(customBannerScrim.toLowerCase()))
  );

  const customKickerCol = sanitizeHexColor(styleConfig?.kickerColor);
  const customTitleCol = sanitizeHexColor(styleConfig?.titleColor);
  const customDescCol = sanitizeHexColor(styleConfig?.descriptionColor);

  const fallbackBg1 = hasCustomCategoryPalette ? customBannerBg || customBannerScrim : undefined;
  const fallbackBg2 = hasCustomCategoryPalette
    ? customBannerScrim || customBannerBg
    : undefined;
  const fallbackKicker =
    customKickerCol && !DEFAULT_HERO_COLORS_SET.has(customKickerCol.toLowerCase())
      ? customKickerCol
      : undefined;
  const fallbackTitle =
    customTitleCol && !DEFAULT_HERO_COLORS_SET.has(customTitleCol.toLowerCase())
      ? customTitleCol
      : undefined;
  const fallbackDesc =
    customDescCol && !DEFAULT_HERO_COLORS_SET.has(customDescCol.toLowerCase())
      ? customDescCol
      : undefined;

  const isMobileIndep = Boolean(slide.mobileIndependent);
  const scrimOp =
    typeof styleConfig?.bannerScrimOpacity === 'number' &&
    Number.isFinite(styleConfig.bannerScrimOpacity)
      ? styleConfig.bannerScrimOpacity
      : undefined;

  return {
    id: slide.id,
    badge: slide.kicker || '',
    title: slide.title || '',
    subtitle: slide.description || '',
    extra: slide.extra || '',
    image: slide.backgroundImage || '',
    mobileImage: isMobileIndep ? slide.mobileImage : undefined,
    isBrandArt: Boolean(slide.isBrandArt),
    mediaMode: slide.mediaMode === 'video' ? 'video' : 'image',
    videoLayout: slide.videoLayout,
    videoUrl: slide.videoUrl || '',
    mobileVideoUrl: isMobileIndep ? slide.mobileVideoUrl : undefined,
    videoCloudinary: slide.videoCloudinary,
    mobileIndependent: isMobileIndep,
    overlayLayout: slide.overlayLayout,
    designStyle: slide.designStyle,
    showTimer: Boolean(slide.showTimer),
    timerHours: slide.timerHours,
    timerExpiresAt: slide.timerExpiresAt,
    timerLabel: slide.timerLabel,
    timerColor: slide.timerColor,
    timerOpacity: slide.timerOpacity,
    ctaText: slide.ctaText ?? '',
    targetCategory: slide.targetCategory || categoryId || 'all',
    redirectType: slide.redirectType,
    productId: slide.productId,
    linkUrl: slide.linkUrl,
    secondaryCta: slide.secondaryCta ?? '',
    secondaryCategory: slide.secondaryCategory || categoryId || 'all',
    secondaryRedirectType: slide.secondaryRedirectType,
    secondaryProductId: slide.secondaryProductId,
    secondaryLinkUrl: slide.secondaryLinkUrl,
    bgGradient: slide.bgGradient || 'from-[#0369A1] via-[#0284C7] to-[#EA580C]',
    bgColor: slide.bgColor ?? fallbackBg1,
    bgColorEnd: slide.bgColorEnd ?? fallbackBg2,
    bgOpacity: slide.bgOpacity ?? scrimOp,
    badgeColor: slide.kickerColor ?? fallbackKicker,
    titleColor: slide.titleColor ?? fallbackTitle,
    subtitleColor: slide.descriptionColor ?? fallbackDesc,
    extraColor: slide.extraColor,
    customColorsEnabled:
      slide.bgGradient === HERO_NO_BACKGROUND_VALUE
        ? false
        : slide.customColorsEnabled !== false,
    isActive: slide.isActive !== false,
    ...(slide.desktopOverride ? { desktopOverride: slide.desktopOverride } : {}),
    ...(slide.mobileOverride ? { mobileOverride: slide.mobileOverride } : {}),
  };
}

export function heroSlideToCategoryHeroSlide(
  slide: HeroSlideConfig
): CategoryHeroSlide {
  const isMobileIndep = Boolean(slide.mobileIndependent);
  return {
    id: slide.id,
    kicker: slide.badge || '',
    title: slide.title || '',
    description: slide.subtitle || '',
    extra: slide.extra || '',
    kickerColor: sanitizeHexColor(slide.badgeColor),
    titleColor: sanitizeHexColor(slide.titleColor),
    descriptionColor: sanitizeHexColor(slide.subtitleColor),
    extraColor: sanitizeHexColor(slide.extraColor),
    bgColor: sanitizeHexColor(slide.bgColor),
    bgColorEnd: sanitizeHexColor(slide.bgColorEnd),
    bgGradient:
      slide.customColorsEnabled === false
        ? HERO_NO_BACKGROUND_VALUE
        : slide.bgGradient || 'from-[#0369A1] via-[#0284C7] to-[#EA580C]',
    bgOpacity: slide.bgOpacity,
    customColorsEnabled: slide.customColorsEnabled !== false,
    isBrandArt: Boolean(slide.isBrandArt),
    backgroundImage: slide.image || '',
    mobileImage: isMobileIndep ? slide.mobileImage : undefined,
    mediaMode: slide.mediaMode === 'video' ? 'video' : 'image',
    videoLayout: slide.videoLayout,
    videoUrl: slide.videoUrl || '',
    mobileVideoUrl: isMobileIndep ? slide.mobileVideoUrl : undefined,
    videoCloudinary: slide.videoCloudinary,
    mobileIndependent: isMobileIndep,
    overlayLayout: sanitizeHeroOverlayLayout(slide.overlayLayout),
    designStyle: normalizeHeroDesignStyle(slide.designStyle),
    showTimer: false,
    timerHours: slide.timerHours,
    timerExpiresAt: slide.timerExpiresAt,
    timerLabel: slide.timerLabel,
    timerColor: slide.timerColor,
    timerOpacity: slide.timerOpacity,
    redirectType: slide.redirectType,
    productId: slide.productId,
    linkUrl: slide.linkUrl,
    ctaText: slide.ctaText,
    targetCategory: slide.targetCategory,
    secondaryCta: slide.secondaryCta,
    secondaryCategory: slide.secondaryCategory,
    secondaryRedirectType: slide.secondaryRedirectType,
    secondaryProductId: slide.secondaryProductId,
    secondaryLinkUrl: slide.secondaryLinkUrl,
    isActive: slide.isActive !== false,
    ...(slide.desktopOverride ? { desktopOverride: slide.desktopOverride } : {}),
    ...(slide.mobileOverride ? { mobileOverride: slide.mobileOverride } : {}),
  };
}

export function categorySecondaryToHeroSecondary(
  sec: CategorySecondaryBannerConfig,
  fallbackCategoryId = 'all'
): HeroSecondaryBannerConfig {
  return {
    id: sec.id,
    isActive: sec.isActive !== false,
    eyebrow: sec.eyebrow,
    title: sec.title,
    promoText: sec.promoText,
    subtitle: sec.subtitle,
    ctaText: sec.ctaText,
    image: sec.image,
    images: sec.images,
    carouselEnabled: sec.carouselEnabled,
    carouselIntervalSeconds: sec.carouselIntervalSeconds,
    mediaMode: sec.mediaMode,
    videoUrl: sec.videoUrl,
    videoLayout: sec.videoLayout,
    videoCloudinary: sec.videoCloudinary,
    redirectType: sec.redirectType,
    productId: sec.productId,
    linkUrl: sec.linkUrl,
    categoryId: sec.categoryId || fallbackCategoryId,
    bgColor: sec.bgColor,
    bgColorEnd: sec.bgColorEnd,
    titleColor: sec.titleColor,
    accentColor: sec.accentColor,
    eyebrowColor: sec.eyebrowColor,
    desktopHeightPx: sec.desktopHeightPx,
    widthPercent: sec.widthPercent,
    aspectPreset: sec.aspectPreset,
    colSpan: sec.colSpan,
    heightWeight: sec.heightWeight,
  };
}

export function heroSecondaryToCategorySecondary(
  sec: HeroSecondaryBannerConfig
): CategorySecondaryBannerConfig {
  return {
    id: sec.id,
    isActive: sec.isActive !== false,
    eyebrow: sec.eyebrow,
    title: sec.title,
    promoText: sec.promoText,
    subtitle: sec.subtitle,
    ctaText: sec.ctaText,
    image: sec.image,
    images: sec.images,
    carouselEnabled: sec.carouselEnabled,
    carouselIntervalSeconds: sec.carouselIntervalSeconds,
    mediaMode: sec.mediaMode,
    videoUrl: sec.videoUrl,
    videoLayout: sec.videoLayout,
    videoCloudinary: sec.videoCloudinary,
    redirectType: sec.redirectType,
    productId: sec.productId,
    linkUrl: sec.linkUrl,
    categoryId: sec.categoryId,
    bgColor: sec.bgColor,
    bgColorEnd: sec.bgColorEnd,
    titleColor: sec.titleColor,
    accentColor: sec.accentColor,
    eyebrowColor: sec.eyebrowColor,
    desktopHeightPx: sec.desktopHeightPx,
    widthPercent: sec.widthPercent,
    aspectPreset: sec.aspectPreset,
    colSpan: sec.colSpan,
    heightWeight: sec.heightWeight,
  };
}

export function categoryConfigToHeroSettings(
  config: CategoryBannerConfig,
  category?: CategoryItem,
  categoryProducts: Product[] = []
): HeroBannerSettings {
  const styleCfg = config.styleConfig || DEFAULT_CATEGORY_STYLE_CONFIG;
  const resolvedHeroStyle = normalizeHeroStyleConfig({
    ...DEFAULT_HERO_STYLE_CONFIG,
    ...(styleCfg.heroStyle || {}),
    ...(styleCfg.heroWidthMode ? { widthMode: styleCfg.heroWidthMode } : {}),
    ...(typeof styleCfg.heroMaxWidthPx === 'number'
      ? { customMaxWidthPx: styleCfg.heroMaxWidthPx }
      : {}),
    ...(styleCfg.heroAspectPreset ? { aspectPreset: styleCfg.heroAspectPreset } : {}),
    ...(typeof styleCfg.heroDesktopHeightPx === 'number'
      ? { desktopHeightPx: styleCfg.heroDesktopHeightPx }
      : {}),
    ...(typeof styleCfg.heroMobileHeightPx === 'number'
      ? { mobileHeightPx: styleCfg.heroMobileHeightPx }
      : {}),
    ...(normalizeHeroDesignStyle(styleCfg.heroDesignStyle) && !styleCfg.heroStyle?.designStyle
      ? { designStyle: normalizeHeroDesignStyle(styleCfg.heroDesignStyle)! }
      : {}),
  });

  const rawSlides =
    config.heroSlides && config.heroSlides.length > 0
      ? config.heroSlides
      : [
          {
            id: `${config.categoryId || 'cat'}-slide-1`,
            kicker: config.heroKicker || '',
            title: config.heroTitle || category?.label?.toUpperCase() || '',
            description: config.heroDescription || '',
            backgroundImage: config.heroBackgroundImage || '',
            isActive: true,
          } satisfies CategoryHeroSlide,
        ];

  const mappedSlides = rawSlides.map((s) => ({
    ...categoryHeroSlideToHeroSlide(s, config.categoryId, styleCfg),
    showTimer: false,
  }));

  const catObj: CategoryItem = category || {
    id: config.categoryId || 'all',
    label: config.heroTitle || 'Categoría',
  };
  const resolvedSecs = resolveCategorySecondaryBanners(
    config,
    catObj,
    categoryProducts
  ).map((b) => categorySecondaryToHeroSecondary(b, config.categoryId));

  return {
    autoplaySeconds:
      typeof config.heroAutoplaySeconds === 'number'
        ? config.heroAutoplaySeconds
        : HERO_AUTOPLAY_SECONDS,
    slides: mappedSlides,
    showSecondaryBanners: styleCfg.showSecondaryBanners !== false,
    secondaryBanners: resolvedSecs,
    countdown: {
      ...DEFAULT_HERO_COUNTDOWN,
      ...(config.heroCountdown || {}),
      enabled: false,
    },
    style: resolvedHeroStyle,
    isActive: config.showHeroBanner !== false,
    inactiveMode: config.heroInactiveMode || 'hidden',
    replacementGridTitle: config.heroReplacementGridTitle,
    replacementGridSubtitle: config.heroReplacementGridSubtitle,
    replacementProductIds: config.heroReplacementProductIds,
    replacementMaxItems: config.heroReplacementMaxItems,
  };
}

export function applyHeroSettingsToCategoryConfig(
  prevConfig: CategoryBannerConfig,
  nextHero: HeroBannerSettings
): CategoryBannerConfig {
  const nextStyle = normalizeHeroStyleConfig(nextHero.style);
  const nextSlides = (nextHero.slides || []).map(heroSlideToCategoryHeroSlide);
  const firstSlide = nextSlides[0];
  const prevStyleConfig = prevConfig.styleConfig || DEFAULT_CATEGORY_STYLE_CONFIG;
  const legacyDesignStyle: CategoryHeroDesignStyle = nextStyle.designStyle;

  const nextSeconds = Array.isArray(nextHero.secondaryBanners)
    ? nextHero.secondaryBanners.map(heroSecondaryToCategorySecondary)
    : prevStyleConfig.secondaryBanners;

  return {
    ...prevConfig,
    showHeroBanner: nextHero.isActive !== false,
    heroSlides: nextSlides,
    heroKicker: firstSlide ? firstSlide.kicker : prevConfig.heroKicker,
    heroTitle: firstSlide ? firstSlide.title : prevConfig.heroTitle,
    heroDescription: firstSlide ? firstSlide.description : prevConfig.heroDescription,
    heroBackgroundImage: firstSlide
      ? firstSlide.backgroundImage
      : prevConfig.heroBackgroundImage,
    heroAutoplaySeconds: nextHero.autoplaySeconds,
    heroCountdown: {
      ...DEFAULT_HERO_COUNTDOWN,
      ...(nextHero.countdown || {}),
      enabled: false,
    },
    heroInactiveMode: nextHero.inactiveMode || prevConfig.heroInactiveMode || 'hidden',
    heroReplacementGridTitle: nextHero.replacementGridTitle,
    heroReplacementGridSubtitle: nextHero.replacementGridSubtitle,
    heroReplacementProductIds: nextHero.replacementProductIds,
    heroReplacementMaxItems: nextHero.replacementMaxItems,
    styleConfig: {
      ...prevStyleConfig,
      heroDesignStyle: legacyDesignStyle,
      heroStyle: nextStyle,
      heroWidthMode: nextStyle.widthMode,
      heroMaxWidthPx: nextStyle.customMaxWidthPx,
      heroAspectPreset: nextStyle.aspectPreset,
      heroDesktopHeightPx: nextStyle.desktopHeightPx,
      heroMobileHeightPx: nextStyle.mobileHeightPx,
      showSecondaryBanners: nextHero.showSecondaryBanners !== false,
      secondaryBanners: nextSeconds,
    },
  };
}

export function loadCategoryBannersMap(): CategoryBannersMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(CATEGORY_BANNERS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as CategoryBannersMap)
      : {};
  } catch {
    return {};
  }
}

export function saveCategoryBannersMap(map: CategoryBannersMap): boolean {
  if (typeof window === 'undefined') return false;
  try {
    localStorage.setItem(CATEGORY_BANNERS_STORAGE_KEY, JSON.stringify(map));
    return true;
  } catch {
    return false;
  }
}

const isLocalStoredMedia = (url?: string): boolean => {
  const clean = (url || '').trim();
  return clean.startsWith('blob:') || clean.startsWith('data:');
};

export function mergeCategoryBannersPreservingLocalMedia(
  prevMap: CategoryBannersMap,
  cloudMap: CategoryBannersMap
): CategoryBannersMap {
  const merged: CategoryBannersMap = { ...prevMap };

  for (const [catId, cloudConfig] of Object.entries(cloudMap)) {
    const localConfig = prevMap[catId];
    if (!localConfig) {
      merged[catId] = cloudConfig;
      continue;
    }

    const localHeroById = new Map(
      (localConfig.heroSlides || []).map((s) => [s.id, s])
    );
    const localFloatById = new Map(
      (localConfig.floatingSlides || []).map((s) => [s.id, s])
    );

    const nextHeroSlides = Array.isArray(cloudConfig.heroSlides)
      ? cloudConfig.heroSlides.map((cs) => {
          const ls = localHeroById.get(cs.id);
          if (!ls) return cs;
          const keepVideo = !cs.videoUrl?.trim() && isLocalStoredMedia(ls.videoUrl);
          const keepBg =
            !cs.backgroundImage?.trim() && isLocalStoredMedia(ls.backgroundImage);
          if (!keepVideo && !keepBg) return cs;
          return {
            ...cs,
            videoUrl: keepVideo ? ls.videoUrl : cs.videoUrl,
            mediaMode:
              keepVideo && ls.mediaMode === 'video' ? 'video' : cs.mediaMode,
            backgroundImage: keepBg ? ls.backgroundImage : cs.backgroundImage,
          };
        })
      : cloudConfig.heroSlides;

    const nextFloatingSlides = Array.isArray(cloudConfig.floatingSlides)
      ? cloudConfig.floatingSlides.map((cs) => {
          const ls = localFloatById.get(cs.id);
          if (!ls) return cs;
          const keepVideo = !cs.videoUrl?.trim() && isLocalStoredMedia(ls.videoUrl);
          const keepImg = !cs.image?.trim() && isLocalStoredMedia(ls.image);
          if (!keepVideo && !keepImg) return cs;
          return {
            ...cs,
            videoUrl: keepVideo ? ls.videoUrl : cs.videoUrl,
            mediaMode:
              keepVideo && ls.mediaMode === 'video' ? 'video' : cs.mediaMode,
            image: keepImg ? ls.image : cs.image,
          };
        })
      : cloudConfig.floatingSlides;

    const localVisualImg = localConfig.styleConfig?.visualCard?.image;
    const cloudVisualCard = cloudConfig.styleConfig?.visualCard;
    const keepVisualImg =
      cloudVisualCard &&
      !cloudVisualCard.imageCleared &&
      !cloudVisualCard.image?.trim() &&
      isLocalStoredMedia(localVisualImg);

    const localSecById = new Map(
      (localConfig.styleConfig?.secondaryBanners || []).map((b) => [b.id, b])
    );
    const cloudSecList = cloudConfig.styleConfig?.secondaryBanners;
    const mergedSecondaryBanners = Array.isArray(cloudSecList)
      ? cloudSecList.map((cb) => {
          const lb = localSecById.get(cb.id);
          if (!lb) return cb;
          const keepImg = !cb.image?.trim() && isLocalStoredMedia(lb.image);
          const keepVideo = !cb.videoUrl?.trim() && isLocalStoredMedia(lb.videoUrl);
          const keepImages =
            (!Array.isArray(cb.images) || cb.images.length === 0) &&
            Array.isArray(lb.images) &&
            lb.images.some((u) => isLocalStoredMedia(u));
          if (!keepImg && !keepVideo && !keepImages) return cb;
          return {
            ...cb,
            image: keepImg ? lb.image : cb.image,
            ...(keepImages ? { images: lb.images } : {}),
            videoUrl: keepVideo ? lb.videoUrl : cb.videoUrl,
            mediaMode: keepVideo && lb.mediaMode === 'video' ? 'video' : cb.mediaMode,
          };
        })
      : cloudSecList;

    merged[catId] = {
      ...cloudConfig,
      heroSlides: nextHeroSlides,
      floatingSlides: nextFloatingSlides,
      styleConfig: {
        ...cloudConfig.styleConfig,
        ...(localConfig.styleConfig?.desktopOverride &&
        !cloudConfig.styleConfig?.desktopOverride
          ? { desktopOverride: localConfig.styleConfig.desktopOverride }
          : {}),
        ...(localConfig.styleConfig?.mobileOverride &&
        !cloudConfig.styleConfig?.mobileOverride
          ? { mobileOverride: localConfig.styleConfig.mobileOverride }
          : {}),
        ...(keepVisualImg && cloudVisualCard
          ? {
              visualCard: {
                ...cloudVisualCard,
                image: localVisualImg || '',
              },
            }
          : {}),
        ...(Array.isArray(mergedSecondaryBanners)
          ? { secondaryBanners: mergedSecondaryBanners }
          : {}),
      },
    };
  }

  return merged;
}
