import type {
  HeroBannerSettings,
  HeroBannerStyleConfig,
  HeroDesignStyle,
  HeroInactiveMode,
  HeroOverlayLayoutConfig,
  HeroPromoCountdownConfig,
  HeroSecondaryBannerConfig,
  HeroSlideConfig,
} from '../config/heroBannerConfig';
import type {
  CategoryBannerConfig,
  CategoryBannerStyleConfig,
  CategoryBannerSurfaceTheme,
  CategoryFloatingSlide,
  CategoryHeroSlide,
  CategoryQuickFilterConfig,
  CategorySecondaryBannerConfig,
} from '../config/categoryBannerConfig';
import type {
  HomeBannerSectionId,
  PromoBannerGridConfig,
  PromoBannerItem,
  PromoBannerVariant,
  PromoBlockWidthMode,
  PromoCardAspectPreset,
  PromoGridBlock,
  PromoGridBlockStyle,
  PromoGridColumns,
  VisualCategoriesSectionStyle,
} from '../components/PromoBannerGrid';
import type {
  BenefitStripItem,
  PirataPlusBannerConfig,
} from '../components/PirataPlusBanner';
import type { BannerCloudinaryVideoConfig } from '../utils/video';
import type { FlashTimerColorId } from '../utils/timerTheme';
import type { SubcategoryOption } from '../utils/categoryCatalog';

export type BannerDeviceViewport = 'desktop' | 'mobile';
export type BannerEditScope = 'desktop' | 'mobile' | 'both';

export interface HeroSlideDeviceOverride {
  badge?: string;
  title?: string;
  subtitle?: string;
  extra?: string;
  image?: string;
  isBrandArt?: boolean;
  mediaMode?: 'image' | 'video';
  videoLayout?: 'background' | 'thumbnail';
  videoUrl?: string;
  videoCloudinary?: BannerCloudinaryVideoConfig;
  overlayLayout?: HeroOverlayLayoutConfig;
  designStyle?: HeroDesignStyle;
  showTimer?: boolean;
  timerHours?: number;
  timerExpiresAt?: string;
  timerLabel?: string;
  timerColor?: FlashTimerColorId;
  timerOpacity?: number;
  ctaText?: string;
  targetCategory?: string;
  redirectType?: 'product' | 'category';
  productId?: string;
  linkUrl?: string;
  secondaryCta?: string;
  secondaryCategory?: string;
  secondaryRedirectType?: 'product' | 'category';
  secondaryProductId?: string;
  secondaryLinkUrl?: string;
  bgGradient?: string;
  bgColor?: string;
  bgColorEnd?: string;
  bgOpacity?: number;
  customColorsEnabled?: boolean;
  badgeColor?: string;
  titleColor?: string;
  subtitleColor?: string;
  extraColor?: string;
}

export interface HeroDeviceSettingsOverride {
  isActive?: boolean;
  inactiveMode?: HeroInactiveMode;
  replacementGridTitle?: string;
  replacementGridSubtitle?: string;
  replacementProductIds?: string[];
  replacementMaxItems?: number;
  autoplaySeconds?: number;
  showSecondaryBanners?: boolean;
  secondaryBanners?: HeroSecondaryBannerConfig[];
  countdown?: HeroPromoCountdownConfig;
  style?: Partial<HeroBannerStyleConfig>;
  slides?: HeroSlideConfig[];
}

export interface PromoItemDeviceOverride {
  variant?: PromoBannerVariant;
  badge?: string;
  title?: string;
  subtitle?: string;
  installmentsText?: string;
  ctaLabel?: string;
  image?: string;
  images?: string[];
  videoUrl?: string;
  mediaMode?: 'images' | 'video';
  videoLayout?: 'background' | 'thumbnail';
  videoCloudinary?: BannerCloudinaryVideoConfig;
  imageAlt?: string;
  redirectType?: 'product' | 'category';
  categoryId?: string;
  productId?: string;
  flashProductIds?: string[];
  showFlashTimer?: boolean;
  timerHours?: number;
  timerExpiresAt?: string;
  timerColor?: FlashTimerColorId;
  timerOpacity?: number;
  colSpan?: 1 | 2;
  themeStyle?: PromoBannerItem['themeStyle'];
  customColorsEnabled?: boolean;
  titleColor?: string;
  badgeColor?: string;
  subtitleColor?: string;
  extraColor?: string;
  offerBadgeColor?: string;
  freeShippingColor?: string;
  cardBgColor?: string;
  cardBgColorEnd?: string;
  cardBorderColor?: string;
  isFreeCard?: boolean;
  customPrice?: number;
  customOriginalPrice?: number;
  linkUrl?: string;
}

export interface PromoGridBlockDeviceOverride {
  title?: string;
  subtitle?: string;
  badgeText?: string;
  blockStyle?: PromoGridBlockStyle;
  desktopColumns?: PromoGridColumns;
  mobileColumns?: 2 | 3;
  showHeader?: boolean;
  showBlockTimer?: boolean;
  timerHours?: number;
  timerExpiresAt?: string;
  timerColor?: FlashTimerColorId;
  timerOpacity?: number;
  showViewAllButton?: boolean;
  viewAllFilterMode?: 'all' | 'offers' | 'category';
  viewAllCategoryId?: string;
  widthMode?: PromoBlockWidthMode;
  cardAspectPreset?: PromoCardAspectPreset;
  mediaHeightPx?: number;
  bgColor?: string;
  bgColorEnd?: string;
  borderColor?: string;
  bgOpacity?: number;
  bgNoShadow?: boolean;
  titleColor?: string;
  subtitleColor?: string;
  badgeColor?: string;
  isHidden?: boolean;
  items?: PromoBannerItem[];
}

export interface PirataPlusDeviceOverride {
  enabled?: boolean;
  brandText?: string;
  tagline?: string;
  bgColorFrom?: string;
  bgColorMid?: string;
  bgColorTo?: string;
  textColor?: string;
  redirectType?: 'product' | 'category';
  productId?: string;
  categoryId?: string;
  linkUrl?: string;
  actionMode?: PirataPlusBannerConfig['actionMode'];
  homeCount?: number;
  categoryCount?: number;
  strips?: BenefitStripItem[];
}

export interface PromoConfigDeviceOverride {
  showVisualCategoriesOnHome?: boolean;
  visualCategoriesSectionStyle?: VisualCategoriesSectionStyle;
  homeSectionsOrder?: HomeBannerSectionId[];
  pirataPlusBanner?: PirataPlusBannerConfig;
  blocks?: PromoGridBlock[];
}

export interface CategoryFloatingSlideDeviceOverride {
  image?: string;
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
  redirectType?: 'product' | 'category';
  productId?: string;
  categoryId?: string;
  linkUrl?: string;
  isActive?: boolean;
}

export type CategoryStyleFieldsOnly = Omit<
  CategoryBannerStyleConfig,
  'desktopOverride' | 'mobileOverride'
>;

export interface CategoryDeviceBannerOverride {
  enabled?: boolean;
  showHeroBanner?: boolean;
  heroKicker?: string;
  heroTitle?: string;
  heroDescription?: string;
  heroBackgroundImage?: string;
  heroAutoplaySeconds?: number;
  heroCountdown?: HeroPromoCountdownConfig;
  heroInactiveMode?: HeroInactiveMode;
  heroReplacementGridTitle?: string;
  heroReplacementGridSubtitle?: string;
  heroReplacementProductIds?: string[];
  heroReplacementMaxItems?: number;
  heroSlides?: CategoryHeroSlide[];
  showFloatingCarousel?: boolean;
  floatingSlides?: CategoryFloatingSlide[];
  showBrandFilter?: boolean;
  showFiltersButton?: boolean;
  showQuickFilters?: boolean;
  quickFilters?: CategoryQuickFilterConfig[];
  showSubcategories?: boolean;
  subcategories?: SubcategoryOption[];
  subcategoriesTitle?: string;
  subcategoriesSubtitle?: string;
  showCategorySubtitle?: boolean;
  surfaceTheme?: CategoryBannerSurfaceTheme;
  showSecondaryBanners?: boolean;
  secondaryBanners?: CategorySecondaryBannerConfig[];
  style?: Partial<CategoryStyleFieldsOnly>;
}

const HERO_SLIDE_OVERRIDE_KEYS: ReadonlyArray<keyof HeroSlideDeviceOverride> = [
  'badge',
  'title',
  'subtitle',
  'extra',
  'image',
  'isBrandArt',
  'mediaMode',
  'videoLayout',
  'videoUrl',
  'videoCloudinary',
  'overlayLayout',
  'designStyle',
  'showTimer',
  'timerHours',
  'timerExpiresAt',
  'timerLabel',
  'timerColor',
  'timerOpacity',
  'ctaText',
  'targetCategory',
  'redirectType',
  'productId',
  'linkUrl',
  'secondaryCta',
  'secondaryCategory',
  'secondaryRedirectType',
  'secondaryProductId',
  'secondaryLinkUrl',
  'bgGradient',
  'bgColor',
  'bgColorEnd',
  'bgOpacity',
  'customColorsEnabled',
  'badgeColor',
  'titleColor',
  'subtitleColor',
  'extraColor',
];

const PROMO_ITEM_OVERRIDE_KEYS: ReadonlyArray<keyof PromoItemDeviceOverride> = [
  'variant',
  'badge',
  'title',
  'subtitle',
  'installmentsText',
  'ctaLabel',
  'image',
  'images',
  'videoUrl',
  'mediaMode',
  'videoLayout',
  'videoCloudinary',
  'imageAlt',
  'redirectType',
  'categoryId',
  'productId',
  'flashProductIds',
  'showFlashTimer',
  'timerHours',
  'timerExpiresAt',
  'timerColor',
  'timerOpacity',
  'colSpan',
  'themeStyle',
  'customColorsEnabled',
  'titleColor',
  'badgeColor',
  'subtitleColor',
  'extraColor',
  'offerBadgeColor',
  'freeShippingColor',
  'cardBgColor',
  'cardBgColorEnd',
  'cardBorderColor',
  'isFreeCard',
  'customPrice',
  'customOriginalPrice',
  'linkUrl',
];

const PROMO_BLOCK_OVERRIDE_KEYS: ReadonlyArray<keyof PromoGridBlockDeviceOverride> = [
  'title',
  'subtitle',
  'badgeText',
  'blockStyle',
  'desktopColumns',
  'mobileColumns',
  'showHeader',
  'showBlockTimer',
  'timerHours',
  'timerExpiresAt',
  'timerColor',
  'timerOpacity',
  'showViewAllButton',
  'viewAllFilterMode',
  'viewAllCategoryId',
  'widthMode',
  'cardAspectPreset',
  'mediaHeightPx',
  'bgColor',
  'bgColorEnd',
  'borderColor',
  'bgOpacity',
  'bgNoShadow',
  'titleColor',
  'subtitleColor',
  'badgeColor',
  'isHidden',
];

const PIRATA_PLUS_OVERRIDE_KEYS: ReadonlyArray<keyof PirataPlusDeviceOverride> = [
  'enabled',
  'brandText',
  'tagline',
  'bgColorFrom',
  'bgColorMid',
  'bgColorTo',
  'textColor',
  'redirectType',
  'productId',
  'categoryId',
  'linkUrl',
  'actionMode',
  'homeCount',
  'categoryCount',
  'strips',
];

const CATEGORY_FLOATING_OVERRIDE_KEYS: ReadonlyArray<
  keyof CategoryFloatingSlideDeviceOverride
> = [
  'image',
  'mediaMode',
  'videoLayout',
  'videoUrl',
  'videoCloudinary',
  'title',
  'caption',
  'extra',
  'titleColor',
  'captionColor',
  'extraColor',
  'bgColor',
  'bgColorEnd',
  'redirectType',
  'productId',
  'categoryId',
  'linkUrl',
  'isActive',
];

const CATEGORY_SCALAR_OVERRIDE_KEYS: ReadonlyArray<
  Exclude<
    keyof CategoryDeviceBannerOverride,
    'style' | 'heroSlides' | 'floatingSlides' | 'secondaryBanners' | 'showSecondaryBanners'
  >
> = [
  'enabled',
  'showHeroBanner',
  'heroKicker',
  'heroTitle',
  'heroDescription',
  'heroBackgroundImage',
  'heroAutoplaySeconds',
  'heroCountdown',
  'heroInactiveMode',
  'heroReplacementGridTitle',
  'heroReplacementGridSubtitle',
  'heroReplacementProductIds',
  'heroReplacementMaxItems',
  'showFloatingCarousel',
  'showBrandFilter',
  'showFiltersButton',
  'showQuickFilters',
  'quickFilters',
  'showSubcategories',
  'subcategories',
  'subcategoriesTitle',
  'subcategoriesSubtitle',
  'showCategorySubtitle',
  'surfaceTheme',
];

function stableEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a == null || b == null) return false;
  if (typeof a !== typeof b) return false;
  if (typeof a !== 'object') return false;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

function cleanObjectKeys<T extends Record<string, any>>(
  obj: T | undefined | null
): T | undefined {
  if (!obj || typeof obj !== 'object') return undefined;
  const out: Record<string, any> = {};
  let hasKeys = false;
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
      hasKeys = true;
    }
  }
  return hasKeys ? (out as T) : undefined;
}

function applyDefinedOverride<T extends Record<string, any>>(
  base: T,
  override?: Partial<T> | null
): T {
  if (!override || typeof override !== 'object') return { ...base };
  const next: Record<string, any> = { ...base };
  for (const [k, v] of Object.entries(override)) {
    if (v !== undefined) {
      next[k] = v;
    }
  }
  return next as T;
}

function stripOverrideMeta<T extends { desktopOverride?: any; mobileOverride?: any }>(
  item: T
): Omit<T, 'desktopOverride' | 'mobileOverride'> {
  const { desktopOverride: _d, mobileOverride: _m, ...rest } = item;
  return rest;
}

function writeScopedPatchToRecord<
  TRecord extends Record<string, any>,
  TOverride extends Record<string, any>
>(
  record: TRecord & { desktopOverride?: TOverride; mobileOverride?: TOverride },
  scope: BannerEditScope,
  patch: Partial<TOverride>,
  allowedKeys: ReadonlyArray<keyof TOverride>
): TRecord & { desktopOverride?: TOverride; mobileOverride?: TOverride } {
  const keySet = new Set<string>(allowedKeys as string[]);
  const patchEntries = Object.entries(patch).filter(([k]) => keySet.has(k));
  if (patchEntries.length === 0) return record;

  if (scope === 'both') {
    const next: Record<string, any> = { ...record };
    const nextDesktop = record.desktopOverride ? { ...record.desktopOverride } : undefined;
    const nextMobile = record.mobileOverride ? { ...record.mobileOverride } : undefined;

    for (const [k, v] of patchEntries) {
      if (v === undefined) {
        delete next[k];
      } else {
        next[k] = v;
      }
      if (nextDesktop) delete nextDesktop[k];
      if (nextMobile) delete nextMobile[k];
    }

    const cleanD = cleanObjectKeys(nextDesktop);
    const cleanM = cleanObjectKeys(nextMobile);
    if (cleanD) next.desktopOverride = cleanD;
    else delete next.desktopOverride;
    if (cleanM) next.mobileOverride = cleanM;
    else delete next.mobileOverride;
    return next as TRecord & { desktopOverride?: TOverride; mobileOverride?: TOverride };
  }

  const ovKey = scope === 'desktop' ? 'desktopOverride' : 'mobileOverride';
  const nextOv: Record<string, any> = { ...(record[ovKey] || {}) };
  for (const [k, v] of patchEntries) {
    if (v === undefined) {
      if (record[k] !== undefined) {
        nextOv[k] = typeof record[k] === 'string' ? '' : undefined;
      } else {
        delete nextOv[k];
      }
    } else {
      nextOv[k] = v;
    }
  }
  const cleanOv = cleanObjectKeys(nextOv);
  const next: Record<string, any> = { ...record };
  if (cleanOv) next[ovKey] = cleanOv;
  else delete next[ovKey];
  return next as TRecord & { desktopOverride?: TOverride; mobileOverride?: TOverride };
}

function diffFlatKeys<T extends Record<string, any>>(
  prev: T,
  next: T,
  keys: ReadonlyArray<keyof T>
): Partial<T> | null {
  const patch: Partial<T> = {};
  let changed = false;
  for (const key of keys) {
    if (!stableEqual(prev[key], next[key])) {
      patch[key] = next[key];
      changed = true;
    }
  }
  return changed ? patch : null;
}

// =====================================================================
// 1. HERO BANNER RESOLUTION & SCOPED MUTATIONS
// =====================================================================

export function resolveHeroSlideForDevice(
  slide: HeroSlideConfig,
  viewport: BannerDeviceViewport
): HeroSlideConfig {
  const base = stripOverrideMeta(slide) as HeroSlideConfig;
  if (viewport === 'desktop') {
    const merged = applyDefinedOverride(base, slide.desktopOverride);
    return {
      ...merged,
      ...(slide.desktopOverride ? { desktopOverride: slide.desktopOverride } : {}),
      ...(slide.mobileOverride ? { mobileOverride: slide.mobileOverride } : {}),
    };
  }

  const legacyMobilePatch: Partial<HeroSlideConfig> = {};
  if (slide.mobileIndependent) {
    if (slide.mobileImage?.trim()) legacyMobilePatch.image = slide.mobileImage;
    if (slide.mobileVideoUrl?.trim()) legacyMobilePatch.videoUrl = slide.mobileVideoUrl;
  }
  const withLegacy = applyDefinedOverride(base, legacyMobilePatch);
  const merged = applyDefinedOverride(withLegacy, slide.mobileOverride);
  return {
    ...merged,
    ...(slide.desktopOverride ? { desktopOverride: slide.desktopOverride } : {}),
    ...(slide.mobileOverride ? { mobileOverride: slide.mobileOverride } : {}),
  };
}

export function resolveHeroSettingsForDevice(
  settings: HeroBannerSettings,
  viewport: BannerDeviceViewport
): HeroBannerSettings {
  const ov =
    viewport === 'desktop' ? settings.desktopOverride : settings.mobileOverride;
  const rawSlides = Array.isArray(ov?.slides) ? ov!.slides! : settings.slides;
  const resolvedSlides = (rawSlides || []).map((s) =>
    resolveHeroSlideForDevice(s, viewport)
  );

  return {
    ...settings,
    isActive: ov?.isActive !== undefined ? ov.isActive : settings.isActive,
    inactiveMode:
      ov?.inactiveMode !== undefined ? ov.inactiveMode : settings.inactiveMode,
    replacementGridTitle:
      ov?.replacementGridTitle !== undefined
        ? ov.replacementGridTitle
        : settings.replacementGridTitle,
    replacementGridSubtitle:
      ov?.replacementGridSubtitle !== undefined
        ? ov.replacementGridSubtitle
        : settings.replacementGridSubtitle,
    replacementProductIds:
      ov?.replacementProductIds !== undefined
        ? ov.replacementProductIds
        : settings.replacementProductIds,
    replacementMaxItems:
      ov?.replacementMaxItems !== undefined
        ? ov.replacementMaxItems
        : settings.replacementMaxItems,
    autoplaySeconds:
      ov?.autoplaySeconds !== undefined
        ? ov.autoplaySeconds
        : settings.autoplaySeconds,
    showSecondaryBanners:
      ov?.showSecondaryBanners !== undefined
        ? ov.showSecondaryBanners
        : settings.showSecondaryBanners,
    secondaryBanners:
      ov?.secondaryBanners !== undefined
        ? ov.secondaryBanners
        : settings.secondaryBanners,
    countdown:
      ov?.countdown !== undefined ? ov.countdown : settings.countdown,
    style:
      ov?.style && settings.style
        ? { ...settings.style, ...cleanObjectKeys(ov.style) }
        : ov?.style
          ? ({ ...ov.style } as HeroBannerStyleConfig)
          : settings.style,
    slides: resolvedSlides,
  };
}

export function updateHeroSlideByScope(
  slide: HeroSlideConfig,
  scope: BannerEditScope,
  patch: Partial<HeroSlideDeviceOverride> & {
    mobileIndependent?: boolean;
    mobileImage?: string;
    mobileVideoUrl?: string;
  }
): HeroSlideConfig {
  const { mobileIndependent, mobileImage, mobileVideoUrl, ...devicePatch } = patch;
  let next = writeScopedPatchToRecord<HeroSlideConfig, HeroSlideDeviceOverride>(
    slide,
    scope,
    devicePatch,
    HERO_SLIDE_OVERRIDE_KEYS
  );

  if (scope === 'mobile') {
    if ('image' in devicePatch && devicePatch.image !== undefined) {
      next = {
        ...next,
        mobileIndependent: true,
        mobileImage: devicePatch.image,
      };
    }
    if ('videoUrl' in devicePatch && devicePatch.videoUrl !== undefined) {
      next = {
        ...next,
        mobileIndependent: true,
        mobileVideoUrl: devicePatch.videoUrl,
      };
    }
  } else if (scope === 'both') {
    if ('image' in devicePatch) {
      next = { ...next, mobileImage: undefined };
    }
    if ('videoUrl' in devicePatch) {
      next = { ...next, mobileVideoUrl: undefined };
    }
    if ('image' in devicePatch || 'videoUrl' in devicePatch) {
      next = { ...next, mobileIndependent: false };
    }
  }

  if (mobileIndependent !== undefined || mobileImage !== undefined || mobileVideoUrl !== undefined) {
    next = {
      ...next,
      ...(mobileIndependent !== undefined ? { mobileIndependent } : {}),
      ...(mobileImage !== undefined ? { mobileImage } : {}),
      ...(mobileVideoUrl !== undefined ? { mobileVideoUrl } : {}),
    };
  }
  return next;
}

export function updateHeroSettingsByScope(
  settings: HeroBannerSettings,
  scope: BannerEditScope,
  patch: Partial<Omit<HeroDeviceSettingsOverride, 'style'>> & {
    style?: Partial<HeroBannerStyleConfig>;
  }
): HeroBannerSettings {
  const scalarKeys: Array<keyof Omit<HeroDeviceSettingsOverride, 'style'>> = [
    'isActive',
    'inactiveMode',
    'replacementGridTitle',
    'replacementGridSubtitle',
    'replacementProductIds',
    'replacementMaxItems',
    'autoplaySeconds',
    'showSecondaryBanners',
    'secondaryBanners',
    'countdown',
    'slides',
  ];

  const mergeOverrideStyle = (
    currentOvStyle: Partial<HeroBannerStyleConfig> | undefined,
    stylePatch: Partial<HeroBannerStyleConfig>,
    baseStyle: HeroBannerStyleConfig | undefined
  ) => {
    const nextStyle: Record<string, any> = { ...(currentOvStyle || {}) };
    for (const [k, v] of Object.entries(stylePatch)) {
      if (v === undefined) {
        if (baseStyle && (baseStyle as Record<string, any>)[k] !== undefined) {
          nextStyle[k] = typeof (baseStyle as Record<string, any>)[k] === 'number' ? 0 : '';
        } else {
          delete nextStyle[k];
        }
      } else {
        nextStyle[k] = v;
      }
    }
    return cleanObjectKeys(nextStyle) as Partial<HeroBannerStyleConfig> | undefined;
  };

  if (scope === 'both') {
    const next: HeroBannerSettings = { ...settings };
    const nextDesktop = settings.desktopOverride ? { ...settings.desktopOverride } : undefined;
    const nextMobile = settings.mobileOverride ? { ...settings.mobileOverride } : undefined;

    for (const k of scalarKeys) {
      if (!(k in patch)) continue;
      (next as any)[k] = (patch as any)[k];
      if (nextDesktop) delete (nextDesktop as any)[k];
      if (nextMobile) delete (nextMobile as any)[k];
    }

    if (patch.style) {
      const mergedRootStyle: Record<string, any> = { ...(settings.style || {}) };
      for (const [k, v] of Object.entries(patch.style)) {
        if (v === undefined) delete mergedRootStyle[k];
        else mergedRootStyle[k] = v;
      }
      next.style = mergedRootStyle as HeroBannerStyleConfig;

      if (nextDesktop?.style) {
        const dStyle = { ...nextDesktop.style };
        for (const k of Object.keys(patch.style)) delete (dStyle as any)[k];
        const cleanDStyle = cleanObjectKeys(dStyle);
        if (cleanDStyle) nextDesktop.style = cleanDStyle;
        else delete nextDesktop.style;
      }
      if (nextMobile?.style) {
        const mStyle = { ...nextMobile.style };
        for (const k of Object.keys(patch.style)) delete (mStyle as any)[k];
        const cleanMStyle = cleanObjectKeys(mStyle);
        if (cleanMStyle) nextMobile.style = cleanMStyle;
        else delete nextMobile.style;
      }
    }

    next.desktopOverride = cleanObjectKeys(nextDesktop);
    next.mobileOverride = cleanObjectKeys(nextMobile);
    return next;
  }

  const ovKey = scope === 'desktop' ? 'desktopOverride' : 'mobileOverride';
  const nextOv: HeroDeviceSettingsOverride = { ...(settings[ovKey] || {}) };
  for (const k of scalarKeys) {
    if (!(k in patch)) continue;
    const v = (patch as any)[k];
    if (v === undefined) {
      if ((settings as any)[k] !== undefined) {
        (nextOv as any)[k] = typeof (settings as any)[k] === 'string' ? '' : undefined;
      } else {
        delete (nextOv as any)[k];
      }
    } else {
      (nextOv as any)[k] = v;
    }
  }
  if (patch.style) {
    const mergedOvStyle = mergeOverrideStyle(nextOv.style, patch.style, settings.style);
    if (mergedOvStyle) nextOv.style = mergedOvStyle;
    else delete nextOv.style;
  }

  return {
    ...settings,
    [ovKey]: cleanObjectKeys(nextOv),
  };
}

export function applyHeroResolvedChange(
  actual: HeroBannerSettings,
  activeDevice: BannerDeviceViewport,
  editScope: BannerEditScope,
  nextResolved: HeroBannerSettings
): HeroBannerSettings {
  const prevResolved = resolveHeroSettingsForDevice(actual, activeDevice);
  let nextActual = actual;

  const settingsPatch: Partial<Omit<HeroDeviceSettingsOverride, 'style'>> & {
    style?: Partial<HeroBannerStyleConfig>;
  } = {};
  let hasSettingsPatch = false;

  const topKeys: Array<
    keyof Omit<HeroDeviceSettingsOverride, 'style' | 'slides'>
  > = [
    'isActive',
    'inactiveMode',
    'replacementGridTitle',
    'replacementGridSubtitle',
    'replacementProductIds',
    'replacementMaxItems',
    'autoplaySeconds',
    'showSecondaryBanners',
    'secondaryBanners',
    'countdown',
  ];

  for (const key of topKeys) {
    if (!stableEqual(prevResolved[key], nextResolved[key])) {
      (settingsPatch as any)[key] = nextResolved[key];
      hasSettingsPatch = true;
    }
  }

  if (!stableEqual(prevResolved.style, nextResolved.style) && nextResolved.style) {
    const styleDiff = diffFlatKeys(
      (prevResolved.style || {}) as Record<string, any>,
      (nextResolved.style || {}) as Record<string, any>,
      Array.from(
        new Set([
          ...Object.keys(prevResolved.style || {}),
          ...Object.keys(nextResolved.style || {}),
        ])
      )
    );
    if (styleDiff) {
      settingsPatch.style = styleDiff as Partial<HeroBannerStyleConfig>;
      hasSettingsPatch = true;
    }
  }

  if (hasSettingsPatch) {
    nextActual = updateHeroSettingsByScope(nextActual, editScope, settingsPatch);
  }

  const prevSlides = prevResolved.slides || [];
  const nextSlides = nextResolved.slides || [];
  const sameSlideOrder =
    prevSlides.length === nextSlides.length &&
    prevSlides.every((s, idx) => s.id === nextSlides[idx]?.id);

  if (sameSlideOrder) {
    const changedPairs: Array<{ id: string; patch: Partial<HeroSlideDeviceOverride> }> = [];
    for (let i = 0; i < prevSlides.length; i++) {
      const p = diffFlatKeys(prevSlides[i], nextSlides[i], HERO_SLIDE_OVERRIDE_KEYS);
      if (p) changedPairs.push({ id: prevSlides[i].id, patch: p });
    }
    if (changedPairs.length > 0) {
      const patchById = new Map(changedPairs.map((c) => [c.id, c.patch]));
      const patchSlidesArray = (list: HeroSlideConfig[]) =>
        list.map((s) => {
          const p = patchById.get(s.id);
          return p ? updateHeroSlideByScope(s, editScope, p) : s;
        });

      if (editScope === 'both') {
        nextActual = {
          ...nextActual,
          slides: patchSlidesArray(nextActual.slides),
          ...(nextActual.desktopOverride?.slides
            ? {
                desktopOverride: {
                  ...nextActual.desktopOverride,
                  slides: patchSlidesArray(nextActual.desktopOverride.slides),
                },
              }
            : {}),
          ...(nextActual.mobileOverride?.slides
            ? {
                mobileOverride: {
                  ...nextActual.mobileOverride,
                  slides: patchSlidesArray(nextActual.mobileOverride.slides),
                },
              }
            : {}),
        };
      } else {
        const ovKey = editScope === 'desktop' ? 'desktopOverride' : 'mobileOverride';
        const ovSlides = nextActual[ovKey]?.slides;
        if (Array.isArray(ovSlides)) {
          nextActual = {
            ...nextActual,
            [ovKey]: {
              ...nextActual[ovKey],
              slides: patchSlidesArray(ovSlides),
            },
          };
        } else {
          nextActual = {
            ...nextActual,
            slides: patchSlidesArray(nextActual.slides),
          };
        }
      }
    }
  } else {
    const strippedSlides = nextSlides.map(
      (s) => stripOverrideMeta(s) as HeroSlideConfig
    );
    nextActual = updateHeroSettingsByScope(nextActual, editScope, {
      slides: strippedSlides,
    });
  }

  return nextActual;
}

export function hasHeroDeviceDifferences(settings: HeroBannerSettings): boolean {
  const desktop = resolveHeroSettingsForDevice(settings, 'desktop');
  const mobile = resolveHeroSettingsForDevice(settings, 'mobile');
  const stripMetaList = (slides: HeroSlideConfig[]) =>
    slides.map((s) => {
      const clean = stripOverrideMeta(s) as any;
      delete clean.mobileIndependent;
      delete clean.mobileImage;
      delete clean.mobileVideoUrl;
      return clean;
    });
  return !stableEqual(
    { ...desktop, desktopOverride: undefined, mobileOverride: undefined, slides: stripMetaList(desktop.slides) },
    { ...mobile, desktopOverride: undefined, mobileOverride: undefined, slides: stripMetaList(mobile.slides) }
  );
}

export function copyHeroDeviceConfig(
  settings: HeroBannerSettings,
  from: BannerDeviceViewport,
  to: BannerDeviceViewport
): HeroBannerSettings {
  if (from === to) return settings;
  const sourceResolved = resolveHeroSettingsForDevice(settings, from);
  const cleanSlides = sourceResolved.slides.map((s) => {
    const { desktopOverride: _d, mobileOverride: _m, ...rest } = s;
    return rest as HeroSlideConfig;
  });

  const targetOv: HeroDeviceSettingsOverride = {
    isActive: sourceResolved.isActive,
    inactiveMode: sourceResolved.inactiveMode,
    replacementGridTitle: sourceResolved.replacementGridTitle,
    replacementGridSubtitle: sourceResolved.replacementGridSubtitle,
    replacementProductIds: sourceResolved.replacementProductIds
      ? [...sourceResolved.replacementProductIds]
      : undefined,
    replacementMaxItems: sourceResolved.replacementMaxItems,
    autoplaySeconds: sourceResolved.autoplaySeconds,
    showSecondaryBanners: sourceResolved.showSecondaryBanners,
    secondaryBanners: sourceResolved.secondaryBanners?.map((b) => ({ ...b })),
    countdown: sourceResolved.countdown ? { ...sourceResolved.countdown } : undefined,
    style: sourceResolved.style ? { ...sourceResolved.style } : undefined,
    slides: cleanSlides,
  };

  if (to === 'desktop') {
    return {
      ...settings,
      desktopOverride: cleanObjectKeys(targetOv),
    };
  }
  return {
    ...settings,
    mobileOverride: cleanObjectKeys(targetOv),
  };
}

export function syncHeroDeviceBoth(
  settings: HeroBannerSettings,
  sourceViewport: BannerDeviceViewport
): HeroBannerSettings {
  const sourceResolved = resolveHeroSettingsForDevice(settings, sourceViewport);
  const cleanSlides = sourceResolved.slides.map((s) => {
    const {
      desktopOverride: _d,
      mobileOverride: _m,
      mobileIndependent: _mi,
      mobileImage: _mimg,
      mobileVideoUrl: _mv,
      ...rest
    } = s;
    return rest as HeroSlideConfig;
  });
  return {
    ...sourceResolved,
    slides: cleanSlides,
    desktopOverride: undefined,
    mobileOverride: undefined,
  };
}

// =====================================================================
// 2. PIRATA+ & PROMO GRID RESOLUTION & SCOPED MUTATIONS
// =====================================================================

export function resolvePirataPlusForDevice(
  config: PirataPlusBannerConfig,
  viewport: BannerDeviceViewport
): PirataPlusBannerConfig {
  const base = stripOverrideMeta(config) as PirataPlusBannerConfig;
  const ov =
    viewport === 'desktop' ? config.desktopOverride : config.mobileOverride;
  const merged = applyDefinedOverride(base, ov);
  return {
    ...merged,
    ...(config.desktopOverride ? { desktopOverride: config.desktopOverride } : {}),
    ...(config.mobileOverride ? { mobileOverride: config.mobileOverride } : {}),
  };
}

export function updatePirataPlusByScope(
  config: PirataPlusBannerConfig,
  scope: BannerEditScope,
  patch: Partial<PirataPlusDeviceOverride>
): PirataPlusBannerConfig {
  return writeScopedPatchToRecord<PirataPlusBannerConfig, PirataPlusDeviceOverride>(
    config,
    scope,
    patch,
    PIRATA_PLUS_OVERRIDE_KEYS
  );
}

export function resolvePromoItemForDevice(
  item: PromoBannerItem,
  viewport: BannerDeviceViewport
): PromoBannerItem {
  const base = stripOverrideMeta(item) as PromoBannerItem;
  const ov =
    viewport === 'desktop' ? item.desktopOverride : item.mobileOverride;
  const merged = applyDefinedOverride(base, ov);
  return {
    ...merged,
    ...(item.desktopOverride ? { desktopOverride: item.desktopOverride } : {}),
    ...(item.mobileOverride ? { mobileOverride: item.mobileOverride } : {}),
  };
}

export function updatePromoItemByScope(
  item: PromoBannerItem,
  scope: BannerEditScope,
  patch: Partial<PromoItemDeviceOverride>
): PromoBannerItem {
  return writeScopedPatchToRecord<PromoBannerItem, PromoItemDeviceOverride>(
    item,
    scope,
    patch,
    PROMO_ITEM_OVERRIDE_KEYS
  );
}

export function resolvePromoBlockForDevice(
  block: PromoGridBlock,
  viewport: BannerDeviceViewport
): PromoGridBlock {
  const ov =
    viewport === 'desktop' ? block.desktopOverride : block.mobileOverride;
  const base = stripOverrideMeta(block) as PromoGridBlock;
  const merged = applyDefinedOverride(base, ov);
  const rawItems = Array.isArray(ov?.items) ? ov!.items! : block.items;
  const resolvedItems = (rawItems || []).map((item) =>
    resolvePromoItemForDevice(item, viewport)
  );
  return {
    ...merged,
    items: resolvedItems,
    ...(block.desktopOverride ? { desktopOverride: block.desktopOverride } : {}),
    ...(block.mobileOverride ? { mobileOverride: block.mobileOverride } : {}),
  };
}

export function updatePromoBlockByScope(
  block: PromoGridBlock,
  scope: BannerEditScope,
  patch: Partial<PromoGridBlockDeviceOverride>
): PromoGridBlock {
  return writeScopedPatchToRecord<PromoGridBlock, PromoGridBlockDeviceOverride>(
    block,
    scope,
    patch,
    [...PROMO_BLOCK_OVERRIDE_KEYS, 'items']
  );
}

export function resolvePromoConfigForDevice(
  config: PromoBannerGridConfig,
  viewport: BannerDeviceViewport
): PromoBannerGridConfig {
  const ov =
    viewport === 'desktop' ? config.desktopOverride : config.mobileOverride;
  const rawBlocks = Array.isArray(ov?.blocks)
    ? ov!.blocks!
    : Array.isArray(config.blocks)
      ? config.blocks
      : [];
  const resolvedBlocks = rawBlocks.map((b) =>
    resolvePromoBlockForDevice(b, viewport)
  );

  const resolvedPirataPlus = config.pirataPlusBanner
    ? resolvePirataPlusForDevice(
        ov?.pirataPlusBanner
          ? { ...config.pirataPlusBanner, ...ov.pirataPlusBanner }
          : config.pirataPlusBanner,
        viewport
      )
    : ov?.pirataPlusBanner
      ? resolvePirataPlusForDevice(ov.pirataPlusBanner, viewport)
      : undefined;

  return {
    ...config,
    blocks: resolvedBlocks,
    items: resolvedBlocks[0]?.items ?? config.items,
    desktopColumns: resolvedBlocks[0]?.desktopColumns ?? config.desktopColumns,
    showVisualCategoriesOnHome:
      ov?.showVisualCategoriesOnHome !== undefined
        ? ov.showVisualCategoriesOnHome
        : config.showVisualCategoriesOnHome,
    visualCategoriesSectionStyle:
      ov?.visualCategoriesSectionStyle !== undefined
        ? ov.visualCategoriesSectionStyle
        : config.visualCategoriesSectionStyle,
    homeSectionsOrder:
      ov?.homeSectionsOrder !== undefined
        ? ov.homeSectionsOrder
        : config.homeSectionsOrder,
    ...(resolvedPirataPlus ? { pirataPlusBanner: resolvedPirataPlus } : {}),
  };
}

export function updatePromoConfigByScope(
  config: PromoBannerGridConfig,
  scope: BannerEditScope,
  patch: Partial<PromoConfigDeviceOverride>
): PromoBannerGridConfig {
  return writeScopedPatchToRecord<PromoBannerGridConfig, PromoConfigDeviceOverride>(
    config,
    scope,
    patch,
    [
      'showVisualCategoriesOnHome',
      'visualCategoriesSectionStyle',
      'homeSectionsOrder',
      'pirataPlusBanner',
      'blocks',
    ]
  );
}

export function applyPromoResolvedChange(
  actual: PromoBannerGridConfig,
  activeDevice: BannerDeviceViewport,
  editScope: BannerEditScope,
  nextResolved: PromoBannerGridConfig
): PromoBannerGridConfig {
  const prevResolved = resolvePromoConfigForDevice(actual, activeDevice);
  let nextActual: PromoBannerGridConfig = { ...actual };

  // 1. Config-level fields (visual categories + order)
  const configPatch: Partial<PromoConfigDeviceOverride> = {};
  let hasConfigPatch = false;
  if (
    !stableEqual(
      prevResolved.showVisualCategoriesOnHome,
      nextResolved.showVisualCategoriesOnHome
    )
  ) {
    configPatch.showVisualCategoriesOnHome = nextResolved.showVisualCategoriesOnHome;
    hasConfigPatch = true;
  }
  if (
    !stableEqual(
      prevResolved.visualCategoriesSectionStyle,
      nextResolved.visualCategoriesSectionStyle
    )
  ) {
    configPatch.visualCategoriesSectionStyle =
      nextResolved.visualCategoriesSectionStyle;
    hasConfigPatch = true;
  }
  if (!stableEqual(prevResolved.homeSectionsOrder, nextResolved.homeSectionsOrder)) {
    configPatch.homeSectionsOrder = nextResolved.homeSectionsOrder;
    hasConfigPatch = true;
  }
  if (hasConfigPatch) {
    nextActual = updatePromoConfigByScope(nextActual, editScope, configPatch);
  }

  // 2. Pirata+ Benefit Strips
  if (
    !stableEqual(prevResolved.pirataPlusBanner, nextResolved.pirataPlusBanner) &&
    nextResolved.pirataPlusBanner
  ) {
    const prevPlus = (prevResolved.pirataPlusBanner || {}) as Record<string, any>;
    const nextPlus = nextResolved.pirataPlusBanner as Record<string, any>;
    const plusDiff = diffFlatKeys(prevPlus, nextPlus, PIRATA_PLUS_OVERRIDE_KEYS);
    if (plusDiff && nextActual.pirataPlusBanner) {
      nextActual = {
        ...nextActual,
        pirataPlusBanner: updatePirataPlusByScope(
          nextActual.pirataPlusBanner,
          editScope,
          plusDiff
        ),
      };
    } else if (plusDiff) {
      nextActual = {
        ...nextActual,
        pirataPlusBanner: updatePirataPlusByScope(
          nextResolved.pirataPlusBanner,
          editScope,
          plusDiff
        ),
      };
    }
  }

  // 3. Modular Blocks & Items
  const prevBlocks = prevResolved.blocks || [];
  const nextBlocks = nextResolved.blocks || [];
  const sameBlockOrder =
    prevBlocks.length === nextBlocks.length &&
    prevBlocks.every((b, idx) => b.id === nextBlocks[idx]?.id);

  if (sameBlockOrder) {
    const blockPatchesById = new Map<string, Partial<PromoGridBlockDeviceOverride>>();
    const itemPatchesByBlockId = new Map<
      string,
      {
        structuralItems?: PromoBannerItem[];
        itemPatches?: Map<string, Partial<PromoItemDeviceOverride>>;
      }
    >();

    for (let i = 0; i < prevBlocks.length; i++) {
      const pb = prevBlocks[i];
      const nb = nextBlocks[i];
      const bp = diffFlatKeys(pb, nb, PROMO_BLOCK_OVERRIDE_KEYS);
      if (bp) blockPatchesById.set(pb.id, bp);

      const sameItemOrder =
        pb.items.length === nb.items.length &&
        pb.items.every((it, idx) => it.id === nb.items[idx]?.id);

      if (sameItemOrder) {
        const ipMap = new Map<string, Partial<PromoItemDeviceOverride>>();
        for (let j = 0; j < pb.items.length; j++) {
          const ip = diffFlatKeys(
            pb.items[j],
            nb.items[j],
            PROMO_ITEM_OVERRIDE_KEYS
          );
          if (ip) ipMap.set(pb.items[j].id, ip);
        }
        if (ipMap.size > 0) {
          itemPatchesByBlockId.set(pb.id, { itemPatches: ipMap });
        }
      } else {
        itemPatchesByBlockId.set(pb.id, {
          structuralItems: nb.items.map(
            (it) => stripOverrideMeta(it) as PromoBannerItem
          ),
        });
      }
    }

    if (blockPatchesById.size > 0 || itemPatchesByBlockId.size > 0) {
      const patchBlocksArray = (blocksList: PromoGridBlock[]): PromoGridBlock[] =>
        blocksList.map((blk) => {
          let updated = blk;
          const bp = blockPatchesById.get(blk.id);
          if (bp) updated = updatePromoBlockByScope(updated, editScope, bp);

          const itemInfo = itemPatchesByBlockId.get(blk.id);
          if (itemInfo?.structuralItems) {
            updated = updatePromoBlockByScope(updated, editScope, {
              items: itemInfo.structuralItems,
            });
          } else if (itemInfo?.itemPatches) {
            const patchItemList = (items: PromoBannerItem[]) =>
              items.map((it) => {
                const ip = itemInfo.itemPatches!.get(it.id);
                return ip ? updatePromoItemByScope(it, editScope, ip) : it;
              });

            if (editScope === 'both') {
              updated = {
                ...updated,
                items: patchItemList(updated.items),
                ...(updated.desktopOverride?.items
                  ? {
                      desktopOverride: {
                        ...updated.desktopOverride,
                        items: patchItemList(updated.desktopOverride.items),
                      },
                    }
                  : {}),
                ...(updated.mobileOverride?.items
                  ? {
                      mobileOverride: {
                        ...updated.mobileOverride,
                        items: patchItemList(updated.mobileOverride.items),
                      },
                    }
                  : {}),
              };
            } else {
              const bOvKey =
                editScope === 'desktop' ? 'desktopOverride' : 'mobileOverride';
              const ovItems = updated[bOvKey]?.items;
              if (Array.isArray(ovItems)) {
                updated = {
                  ...updated,
                  [bOvKey]: {
                    ...updated[bOvKey],
                    items: patchItemList(ovItems),
                  },
                };
              } else {
                updated = {
                  ...updated,
                  items: patchItemList(updated.items),
                };
              }
            }
          }
          return updated;
        });

      if (editScope === 'both') {
        nextActual = {
          ...nextActual,
          blocks: patchBlocksArray(nextActual.blocks || []),
          ...(nextActual.desktopOverride?.blocks
            ? {
                desktopOverride: {
                  ...nextActual.desktopOverride,
                  blocks: patchBlocksArray(nextActual.desktopOverride.blocks),
                },
              }
            : {}),
          ...(nextActual.mobileOverride?.blocks
            ? {
                mobileOverride: {
                  ...nextActual.mobileOverride,
                  blocks: patchBlocksArray(nextActual.mobileOverride.blocks),
                },
              }
            : {}),
        };
      } else {
        const cOvKey =
          editScope === 'desktop' ? 'desktopOverride' : 'mobileOverride';
        const ovBlocks = nextActual[cOvKey]?.blocks;
        if (Array.isArray(ovBlocks)) {
          nextActual = {
            ...nextActual,
            [cOvKey]: {
              ...nextActual[cOvKey],
              blocks: patchBlocksArray(ovBlocks),
            },
          };
        } else {
          nextActual = {
            ...nextActual,
            blocks: patchBlocksArray(nextActual.blocks || []),
          };
        }
      }
      nextActual.items =
        nextActual.blocks?.[0]?.items ?? nextActual.items ?? [];
      nextActual.desktopColumns =
        nextActual.blocks?.[0]?.desktopColumns ?? nextActual.desktopColumns;
    }
  } else {
    const cleanBlocks = nextBlocks.map((b) => ({
      ...(stripOverrideMeta(b) as PromoGridBlock),
      items: b.items.map((it) => stripOverrideMeta(it) as PromoBannerItem),
    }));
    nextActual = updatePromoConfigByScope(nextActual, editScope, {
      blocks: cleanBlocks,
    });
  }

  return nextActual;
}

export function hasPromoDeviceDifferences(config: PromoBannerGridConfig): boolean {
  const desktop = resolvePromoConfigForDevice(config, 'desktop');
  const mobile = resolvePromoConfigForDevice(config, 'mobile');
  const normalizeForCmp = (cfg: PromoBannerGridConfig) => ({
    showVisualCategoriesOnHome: cfg.showVisualCategoriesOnHome,
    visualCategoriesSectionStyle: cfg.visualCategoriesSectionStyle,
    homeSectionsOrder: cfg.homeSectionsOrder,
    pirataPlusBanner: cfg.pirataPlusBanner
      ? stripOverrideMeta(cfg.pirataPlusBanner)
      : undefined,
    blocks: (cfg.blocks || []).map((b) => ({
      ...stripOverrideMeta(b),
      items: b.items.map((it) => stripOverrideMeta(it)),
    })),
  });
  return !stableEqual(normalizeForCmp(desktop), normalizeForCmp(mobile));
}

export function copyPromoDeviceConfig(
  config: PromoBannerGridConfig,
  from: BannerDeviceViewport,
  to: BannerDeviceViewport
): PromoBannerGridConfig {
  if (from === to) return config;
  const sourceResolved = resolvePromoConfigForDevice(config, from);
  const cleanBlocks = (sourceResolved.blocks || []).map((b) => ({
    ...(stripOverrideMeta(b) as PromoGridBlock),
    items: b.items.map((it) => stripOverrideMeta(it) as PromoBannerItem),
  }));
  const cleanPlus = sourceResolved.pirataPlusBanner
    ? (stripOverrideMeta(sourceResolved.pirataPlusBanner) as PirataPlusBannerConfig)
    : undefined;

  const targetOv: PromoConfigDeviceOverride = {
    showVisualCategoriesOnHome: sourceResolved.showVisualCategoriesOnHome,
    visualCategoriesSectionStyle: sourceResolved.visualCategoriesSectionStyle
      ? { ...sourceResolved.visualCategoriesSectionStyle }
      : undefined,
    homeSectionsOrder: sourceResolved.homeSectionsOrder
      ? [...sourceResolved.homeSectionsOrder]
      : undefined,
    ...(cleanPlus ? { pirataPlusBanner: cleanPlus } : {}),
    blocks: cleanBlocks,
  };

  if (to === 'desktop') {
    return { ...config, desktopOverride: cleanObjectKeys(targetOv) };
  }
  return { ...config, mobileOverride: cleanObjectKeys(targetOv) };
}

export function syncPromoDeviceBoth(
  config: PromoBannerGridConfig,
  sourceViewport: BannerDeviceViewport
): PromoBannerGridConfig {
  const sourceResolved = resolvePromoConfigForDevice(config, sourceViewport);
  const cleanBlocks = (sourceResolved.blocks || []).map((b) => ({
    ...(stripOverrideMeta(b) as PromoGridBlock),
    items: b.items.map((it) => stripOverrideMeta(it) as PromoBannerItem),
  }));
  const cleanPlus = sourceResolved.pirataPlusBanner
    ? (stripOverrideMeta(sourceResolved.pirataPlusBanner) as PirataPlusBannerConfig)
    : undefined;

  return {
    ...sourceResolved,
    blocks: cleanBlocks,
    items: cleanBlocks[0]?.items ?? [],
    desktopColumns: cleanBlocks[0]?.desktopColumns ?? 6,
    ...(cleanPlus ? { pirataPlusBanner: cleanPlus } : {}),
    desktopOverride: undefined,
    mobileOverride: undefined,
  };
}

// =====================================================================
// 3. CATEGORY BANNER RESOLUTION & SCOPED MUTATIONS
// (Stored inside styleConfig.desktopOverride / styleConfig.mobileOverride
//  and per-slide overrides so top-level categoryBanners Firestore rules remain intact)
// =====================================================================

export function resolveCategoryHeroSlideForDevice(
  slide: CategoryHeroSlide,
  viewport: BannerDeviceViewport
): CategoryHeroSlide {
  const base = stripOverrideMeta(slide) as CategoryHeroSlide;
  const ov =
    viewport === 'desktop' ? slide.desktopOverride : slide.mobileOverride;
  const mappedLegacy: Partial<CategoryHeroSlide> = {};
  if (viewport === 'mobile' && slide.mobileIndependent) {
    if (slide.mobileImage?.trim()) mappedLegacy.backgroundImage = slide.mobileImage;
    if (slide.mobileVideoUrl?.trim()) mappedLegacy.videoUrl = slide.mobileVideoUrl;
  }
  const ovMapped: Partial<CategoryHeroSlide> = {};
  if (ov) {
    for (const [k, v] of Object.entries(ov)) {
      if (v === undefined) continue;
      if (k === 'image') ovMapped.backgroundImage = v as string;
      else if (k === 'subtitle') ovMapped.description = v as string;
      else if (k === 'badge') ovMapped.kicker = v as string;
      else if (k === 'subtitleColor') ovMapped.descriptionColor = v as string;
      else if (k === 'badgeColor') ovMapped.kickerColor = v as string;
      else (ovMapped as any)[k] = v;
    }
  }
  const merged = applyDefinedOverride(
    applyDefinedOverride(base, mappedLegacy),
    ovMapped
  );
  return {
    ...merged,
    ...(slide.desktopOverride ? { desktopOverride: slide.desktopOverride } : {}),
    ...(slide.mobileOverride ? { mobileOverride: slide.mobileOverride } : {}),
  };
}

export function resolveCategoryFloatingSlideForDevice(
  slide: CategoryFloatingSlide,
  viewport: BannerDeviceViewport
): CategoryFloatingSlide {
  const base = stripOverrideMeta(slide) as CategoryFloatingSlide;
  const ov =
    viewport === 'desktop' ? slide.desktopOverride : slide.mobileOverride;
  const merged = applyDefinedOverride(base, ov);
  return {
    ...merged,
    ...(slide.desktopOverride ? { desktopOverride: slide.desktopOverride } : {}),
    ...(slide.mobileOverride ? { mobileOverride: slide.mobileOverride } : {}),
  };
}

export function resolveCategoryBannerForDevice(
  config: CategoryBannerConfig,
  viewport: BannerDeviceViewport
): CategoryBannerConfig {
  const ov =
    viewport === 'desktop'
      ? config.styleConfig?.desktopOverride
      : config.styleConfig?.mobileOverride;

  const baseStyle = config.styleConfig;
  const resolvedStyle: CategoryBannerStyleConfig = {
    ...baseStyle,
    ...(ov?.style ? cleanObjectKeys(ov.style) : {}),
    ...(ov?.showSecondaryBanners !== undefined
      ? { showSecondaryBanners: ov.showSecondaryBanners }
      : {}),
    ...(ov?.secondaryBanners !== undefined
      ? { secondaryBanners: ov.secondaryBanners }
      : {}),
    ...(baseStyle?.desktopOverride
      ? { desktopOverride: baseStyle.desktopOverride }
      : {}),
    ...(baseStyle?.mobileOverride
      ? { mobileOverride: baseStyle.mobileOverride }
      : {}),
  };

  const rawHeroSlides = Array.isArray(ov?.heroSlides)
    ? ov!.heroSlides!
    : config.heroSlides;
  const rawFloatingSlides = Array.isArray(ov?.floatingSlides)
    ? ov!.floatingSlides!
    : config.floatingSlides;

  const next: CategoryBannerConfig = {
    ...config,
    styleConfig: resolvedStyle,
    heroSlides: (rawHeroSlides || []).map((s) =>
      resolveCategoryHeroSlideForDevice(s, viewport)
    ),
    floatingSlides: (rawFloatingSlides || []).map((s) =>
      resolveCategoryFloatingSlideForDevice(s, viewport)
    ),
  };

  for (const key of CATEGORY_SCALAR_OVERRIDE_KEYS) {
    if (ov && (ov as any)[key] !== undefined) {
      (next as any)[key] = (ov as any)[key];
    }
  }

  return next;
}

export function updateCategoryBannerByScope(
  config: CategoryBannerConfig,
  scope: BannerEditScope,
  patch: Partial<CategoryDeviceBannerOverride>
): CategoryBannerConfig {
  const styleConfig = config.styleConfig;
  if (scope === 'both') {
    const next: CategoryBannerConfig = { ...config };
    const nextStyle: CategoryBannerStyleConfig = { ...styleConfig };
    const nextDesktop = styleConfig.desktopOverride
      ? { ...styleConfig.desktopOverride }
      : undefined;
    const nextMobile = styleConfig.mobileOverride
      ? { ...styleConfig.mobileOverride }
      : undefined;

    for (const key of CATEGORY_SCALAR_OVERRIDE_KEYS) {
      if (!(key in patch)) continue;
      (next as any)[key] = (patch as any)[key];
      if (nextDesktop) delete (nextDesktop as any)[key];
      if (nextMobile) delete (nextMobile as any)[key];
    }

    if ('heroSlides' in patch && patch.heroSlides) {
      next.heroSlides = patch.heroSlides;
      if (nextDesktop) delete nextDesktop.heroSlides;
      if (nextMobile) delete nextMobile.heroSlides;
    }
    if ('floatingSlides' in patch && patch.floatingSlides) {
      next.floatingSlides = patch.floatingSlides;
      if (nextDesktop) delete nextDesktop.floatingSlides;
      if (nextMobile) delete nextMobile.floatingSlides;
    }
    if ('showSecondaryBanners' in patch) {
      nextStyle.showSecondaryBanners = patch.showSecondaryBanners;
      if (nextDesktop) delete nextDesktop.showSecondaryBanners;
      if (nextMobile) delete nextMobile.showSecondaryBanners;
    }
    if ('secondaryBanners' in patch) {
      nextStyle.secondaryBanners = patch.secondaryBanners;
      if (nextDesktop) delete nextDesktop.secondaryBanners;
      if (nextMobile) delete nextMobile.secondaryBanners;
    }
    if (patch.style) {
      for (const [k, v] of Object.entries(patch.style)) {
        if (k === 'desktopOverride' || k === 'mobileOverride') continue;
        if (v === undefined) delete (nextStyle as any)[k];
        else (nextStyle as any)[k] = v;
      }
      if (nextDesktop?.style) {
        const dStyle = { ...nextDesktop.style };
        for (const k of Object.keys(patch.style)) delete (dStyle as any)[k];
        const cleanDStyle = cleanObjectKeys(dStyle);
        if (cleanDStyle) nextDesktop.style = cleanDStyle;
        else delete nextDesktop.style;
      }
      if (nextMobile?.style) {
        const mStyle = { ...nextMobile.style };
        for (const k of Object.keys(patch.style)) delete (mStyle as any)[k];
        const cleanMStyle = cleanObjectKeys(mStyle);
        if (cleanMStyle) nextMobile.style = cleanMStyle;
        else delete nextMobile.style;
      }
    }

    const cleanD = cleanObjectKeys(nextDesktop);
    const cleanM = cleanObjectKeys(nextMobile);
    if (cleanD) nextStyle.desktopOverride = cleanD;
    else delete nextStyle.desktopOverride;
    if (cleanM) nextStyle.mobileOverride = cleanM;
    else delete nextStyle.mobileOverride;
    next.styleConfig = nextStyle;
    return next;
  }

  const ovKey = scope === 'desktop' ? 'desktopOverride' : 'mobileOverride';
  const nextOv: CategoryDeviceBannerOverride = {
    ...(styleConfig[ovKey] || {}),
  };

  for (const key of CATEGORY_SCALAR_OVERRIDE_KEYS) {
    if (!(key in patch)) continue;
    const v = (patch as any)[key];
    if (v === undefined) {
      if ((config as any)[key] !== undefined) {
        (nextOv as any)[key] = typeof (config as any)[key] === 'string' ? '' : undefined;
      } else {
        delete (nextOv as any)[key];
      }
    } else {
      (nextOv as any)[key] = v;
    }
  }
  if ('heroSlides' in patch) nextOv.heroSlides = patch.heroSlides;
  if ('floatingSlides' in patch) nextOv.floatingSlides = patch.floatingSlides;
  if ('showSecondaryBanners' in patch) {
    nextOv.showSecondaryBanners = patch.showSecondaryBanners;
  }
  if ('secondaryBanners' in patch) {
    nextOv.secondaryBanners = patch.secondaryBanners;
  }
  if (patch.style) {
    const nextOvStyle: Record<string, any> = { ...(nextOv.style || {}) };
    for (const [k, v] of Object.entries(patch.style)) {
      if (k === 'desktopOverride' || k === 'mobileOverride') continue;
      if (v === undefined) {
        if ((styleConfig as any)[k] !== undefined) {
          nextOvStyle[k] =
            typeof (styleConfig as any)[k] === 'number' ? 0 : '';
        } else {
          delete nextOvStyle[k];
        }
      } else {
        nextOvStyle[k] = v;
      }
    }
    const cleanOvStyle = cleanObjectKeys(nextOvStyle);
    if (cleanOvStyle) nextOv.style = cleanOvStyle as any;
    else delete nextOv.style;
  }

  const nextStyleConfig: CategoryBannerStyleConfig = { ...styleConfig };
  const cleanOv = cleanObjectKeys(nextOv);
  if (cleanOv) {
    nextStyleConfig[ovKey] = cleanOv;
  } else {
    delete nextStyleConfig[ovKey];
  }
  return {
    ...config,
    styleConfig: nextStyleConfig,
  };
}

export function updateCategoryHeroSlideByScope(
  slide: CategoryHeroSlide,
  scope: BannerEditScope,
  patch: Partial<CategoryHeroSlide>
): CategoryHeroSlide {
  // Map CategoryHeroSlide fields to HeroSlideDeviceOverride fields when writing overrides
  const ovPatch: Partial<HeroSlideDeviceOverride> = {};
  const extraBasePatch: Partial<CategoryHeroSlide> = {};

  for (const [k, v] of Object.entries(patch)) {
    if (k === 'desktopOverride' || k === 'mobileOverride') continue;
    if (k === 'backgroundImage') {
      ovPatch.image = v as string;
      extraBasePatch.backgroundImage = v as string;
    } else if (k === 'description') {
      ovPatch.subtitle = v as string;
      extraBasePatch.description = v as string;
    } else if (k === 'kicker') {
      ovPatch.badge = v as string;
      extraBasePatch.kicker = v as string;
    } else if (k === 'descriptionColor') {
      ovPatch.subtitleColor = v as string;
      extraBasePatch.descriptionColor = v as string;
    } else if (k === 'kickerColor') {
      ovPatch.badgeColor = v as string;
      extraBasePatch.kickerColor = v as string;
    } else if (k === 'id' || k === 'isActive') {
      (extraBasePatch as any)[k] = v;
    } else if (k === 'mobileIndependent' || k === 'mobileImage' || k === 'mobileVideoUrl') {
      (extraBasePatch as any)[k] = v;
    } else if ((HERO_SLIDE_OVERRIDE_KEYS as ReadonlyArray<string>).includes(k)) {
      (ovPatch as any)[k] = v;
      (extraBasePatch as any)[k] = v;
    } else {
      (extraBasePatch as any)[k] = v;
    }
  }

  if (scope === 'both') {
    const next: CategoryHeroSlide = { ...slide, ...extraBasePatch };
    const clearKeys = Object.keys(ovPatch);
    if (next.desktopOverride) {
      const d = { ...next.desktopOverride };
      for (const k of clearKeys) delete (d as any)[k];
      const cleanD = cleanObjectKeys(d);
      if (cleanD) next.desktopOverride = cleanD;
      else delete next.desktopOverride;
    }
    if (next.mobileOverride) {
      const m = { ...next.mobileOverride };
      for (const k of clearKeys) delete (m as any)[k];
      const cleanM = cleanObjectKeys(m);
      if (cleanM) next.mobileOverride = cleanM;
      else delete next.mobileOverride;
    }
    if ('backgroundImage' in extraBasePatch) {
      next.mobileIndependent = false;
      delete next.mobileImage;
    }
    if ('videoUrl' in extraBasePatch) {
      next.mobileIndependent = false;
      delete next.mobileVideoUrl;
    }
    return next;
  }

  const ovKey = scope === 'desktop' ? 'desktopOverride' : 'mobileOverride';
  const nextOv: Record<string, any> = { ...(slide[ovKey] || {}) };
  for (const [k, v] of Object.entries(ovPatch)) {
    if (v === undefined) {
      const baseVal =
        k === 'image'
          ? slide.backgroundImage
          : k === 'subtitle'
            ? slide.description
            : k === 'badge'
              ? slide.kicker
              : k === 'subtitleColor'
                ? slide.descriptionColor
                : k === 'badgeColor'
                  ? slide.kickerColor
                  : (slide as any)[k];
      if (baseVal !== undefined) {
        nextOv[k] = typeof baseVal === 'string' ? '' : undefined;
      } else {
        delete nextOv[k];
      }
    } else {
      nextOv[k] = v;
    }
  }

  const next: CategoryHeroSlide = { ...slide };
  if ('isActive' in patch && patch.isActive !== undefined) {
    // Store isActive diff at slide level if both share or inside mobile/desktop if needed
    next.isActive = patch.isActive;
  }
  const cleanOv = cleanObjectKeys(nextOv);
  if (cleanOv) next[ovKey] = cleanOv;
  else delete next[ovKey];

  if (scope === 'mobile') {
    if (ovPatch.image !== undefined) {
      next.mobileIndependent = true;
      next.mobileImage = ovPatch.image;
    }
    if (ovPatch.videoUrl !== undefined) {
      next.mobileIndependent = true;
      next.mobileVideoUrl = ovPatch.videoUrl;
    }
  }
  return next;
}

export function updateCategoryFloatingSlideByScope(
  slide: CategoryFloatingSlide,
  scope: BannerEditScope,
  patch: Partial<CategoryFloatingSlideDeviceOverride>
): CategoryFloatingSlide {
  return writeScopedPatchToRecord<
    CategoryFloatingSlide,
    CategoryFloatingSlideDeviceOverride
  >(slide, scope, patch, CATEGORY_FLOATING_OVERRIDE_KEYS);
}

const CATEGORY_HERO_SLIDE_DIFF_KEYS: ReadonlyArray<keyof CategoryHeroSlide> = [
  'kicker',
  'title',
  'description',
  'extra',
  'backgroundImage',
  'isBrandArt',
  'mediaMode',
  'videoLayout',
  'videoUrl',
  'videoCloudinary',
  'overlayLayout',
  'designStyle',
  'showTimer',
  'timerHours',
  'timerExpiresAt',
  'timerLabel',
  'timerColor',
  'timerOpacity',
  'ctaText',
  'targetCategory',
  'redirectType',
  'productId',
  'linkUrl',
  'secondaryCta',
  'secondaryCategory',
  'secondaryRedirectType',
  'secondaryProductId',
  'secondaryLinkUrl',
  'bgGradient',
  'bgColor',
  'bgColorEnd',
  'bgOpacity',
  'customColorsEnabled',
  'kickerColor',
  'titleColor',
  'descriptionColor',
  'extraColor',
  'isActive',
];

export function applyCategoryResolvedChange(
  actual: CategoryBannerConfig,
  activeDevice: BannerDeviceViewport,
  editScope: BannerEditScope,
  nextResolved: CategoryBannerConfig
): CategoryBannerConfig {
  const prevResolved = resolveCategoryBannerForDevice(actual, activeDevice);
  let nextActual = actual;

  const bannerPatch: Partial<CategoryDeviceBannerOverride> = {};
  let hasBannerPatch = false;

  for (const key of CATEGORY_SCALAR_OVERRIDE_KEYS) {
    if (!stableEqual((prevResolved as any)[key], (nextResolved as any)[key])) {
      (bannerPatch as any)[key] = (nextResolved as any)[key];
      hasBannerPatch = true;
    }
  }

  if (
    !stableEqual(
      prevResolved.styleConfig?.showSecondaryBanners,
      nextResolved.styleConfig?.showSecondaryBanners
    )
  ) {
    bannerPatch.showSecondaryBanners =
      nextResolved.styleConfig?.showSecondaryBanners;
    hasBannerPatch = true;
  }
  if (
    !stableEqual(
      prevResolved.styleConfig?.secondaryBanners,
      nextResolved.styleConfig?.secondaryBanners
    )
  ) {
    bannerPatch.secondaryBanners = nextResolved.styleConfig?.secondaryBanners;
    hasBannerPatch = true;
  }

  const prevStyleClean = stripOverrideMeta(
    (prevResolved.styleConfig || {}) as CategoryBannerStyleConfig
  ) as Record<string, any>;
  const nextStyleClean = stripOverrideMeta(
    (nextResolved.styleConfig || {}) as CategoryBannerStyleConfig
  ) as Record<string, any>;
  delete prevStyleClean.showSecondaryBanners;
  delete prevStyleClean.secondaryBanners;
  delete nextStyleClean.showSecondaryBanners;
  delete nextStyleClean.secondaryBanners;

  const styleKeys = Array.from(
    new Set([...Object.keys(prevStyleClean), ...Object.keys(nextStyleClean)])
  );
  const styleDiff = diffFlatKeys(prevStyleClean, nextStyleClean, styleKeys);
  if (styleDiff) {
    bannerPatch.style = styleDiff as Partial<CategoryStyleFieldsOnly>;
    hasBannerPatch = true;
  }

  if (hasBannerPatch) {
    nextActual = updateCategoryBannerByScope(nextActual, editScope, bannerPatch);
  }

  // Hero slides diff vs structural change
  const prevHero = prevResolved.heroSlides || [];
  const nextHero = nextResolved.heroSlides || [];
  const sameHeroOrder =
    prevHero.length === nextHero.length &&
    prevHero.every((s, idx) => s.id === nextHero[idx]?.id);

  if (sameHeroOrder) {
    const heroPatches = new Map<string, Partial<CategoryHeroSlide>>();
    for (let i = 0; i < prevHero.length; i++) {
      const p = diffFlatKeys(
        prevHero[i],
        nextHero[i],
        CATEGORY_HERO_SLIDE_DIFF_KEYS
      );
      if (p) heroPatches.set(prevHero[i].id, p);
    }
    if (heroPatches.size > 0) {
      const patchHeroList = (list: CategoryHeroSlide[]) =>
        list.map((s) => {
          const p = heroPatches.get(s.id);
          return p ? updateCategoryHeroSlideByScope(s, editScope, p) : s;
        });

      if (editScope === 'both') {
        const nextDesktopOv = nextActual.styleConfig.desktopOverride?.heroSlides
          ? {
              ...nextActual.styleConfig.desktopOverride,
              heroSlides: patchHeroList(
                nextActual.styleConfig.desktopOverride.heroSlides
              ),
            }
          : nextActual.styleConfig.desktopOverride;
        const nextMobileOv = nextActual.styleConfig.mobileOverride?.heroSlides
          ? {
              ...nextActual.styleConfig.mobileOverride,
              heroSlides: patchHeroList(
                nextActual.styleConfig.mobileOverride.heroSlides
              ),
            }
          : nextActual.styleConfig.mobileOverride;
        nextActual = {
          ...nextActual,
          heroSlides: patchHeroList(nextActual.heroSlides || []),
          styleConfig: {
            ...nextActual.styleConfig,
            ...(nextDesktopOv ? { desktopOverride: nextDesktopOv } : {}),
            ...(nextMobileOv ? { mobileOverride: nextMobileOv } : {}),
          },
        };
      } else {
        const ovKey =
          editScope === 'desktop' ? 'desktopOverride' : 'mobileOverride';
        const ovSlides = nextActual.styleConfig[ovKey]?.heroSlides;
        if (Array.isArray(ovSlides)) {
          nextActual = {
            ...nextActual,
            styleConfig: {
              ...nextActual.styleConfig,
              [ovKey]: {
                ...nextActual.styleConfig[ovKey],
                heroSlides: patchHeroList(ovSlides),
              },
            },
          };
        } else {
          nextActual = {
            ...nextActual,
            heroSlides: patchHeroList(nextActual.heroSlides || []),
          };
        }
      }
    }
  } else {
    const prevById = new Map(
      (actual.heroSlides || []).map((s) => [s.id, s])
    );
    const nextHeroList = nextHero.map((s) => {
      const clean = stripOverrideMeta(s) as CategoryHeroSlide;
      if (editScope !== 'both') return clean;
      const existing = prevById.get(s.id);
      if (!existing) return clean;
      return {
        ...clean,
        ...(existing.desktopOverride
          ? { desktopOverride: existing.desktopOverride }
          : {}),
        ...(existing.mobileOverride
          ? { mobileOverride: existing.mobileOverride }
          : {}),
      };
    });
    nextActual = updateCategoryBannerByScope(nextActual, editScope, {
      heroSlides: nextHeroList,
    });
  }

  // Floating slides diff vs structural change
  const prevFloat = prevResolved.floatingSlides || [];
  const nextFloat = nextResolved.floatingSlides || [];
  const sameFloatOrder =
    prevFloat.length === nextFloat.length &&
    prevFloat.every((s, idx) => s.id === nextFloat[idx]?.id);

  if (sameFloatOrder) {
    const floatPatches = new Map<
      string,
      Partial<CategoryFloatingSlideDeviceOverride>
    >();
    for (let i = 0; i < prevFloat.length; i++) {
      const p = diffFlatKeys(
        prevFloat[i],
        nextFloat[i],
        CATEGORY_FLOATING_OVERRIDE_KEYS
      );
      if (p) floatPatches.set(prevFloat[i].id, p);
    }
    if (floatPatches.size > 0) {
      const patchFloatList = (list: CategoryFloatingSlide[]) =>
        list.map((s) => {
          const p = floatPatches.get(s.id);
          return p ? updateCategoryFloatingSlideByScope(s, editScope, p) : s;
        });

      if (editScope === 'both') {
        const nextDesktopOv = nextActual.styleConfig.desktopOverride?.floatingSlides
          ? {
              ...nextActual.styleConfig.desktopOverride,
              floatingSlides: patchFloatList(
                nextActual.styleConfig.desktopOverride.floatingSlides
              ),
            }
          : nextActual.styleConfig.desktopOverride;
        const nextMobileOv = nextActual.styleConfig.mobileOverride?.floatingSlides
          ? {
              ...nextActual.styleConfig.mobileOverride,
              floatingSlides: patchFloatList(
                nextActual.styleConfig.mobileOverride.floatingSlides
              ),
            }
          : nextActual.styleConfig.mobileOverride;
        nextActual = {
          ...nextActual,
          floatingSlides: patchFloatList(nextActual.floatingSlides || []),
          styleConfig: {
            ...nextActual.styleConfig,
            ...(nextDesktopOv ? { desktopOverride: nextDesktopOv } : {}),
            ...(nextMobileOv ? { mobileOverride: nextMobileOv } : {}),
          },
        };
      } else {
        const ovKey =
          editScope === 'desktop' ? 'desktopOverride' : 'mobileOverride';
        const ovSlides = nextActual.styleConfig[ovKey]?.floatingSlides;
        if (Array.isArray(ovSlides)) {
          nextActual = {
            ...nextActual,
            styleConfig: {
              ...nextActual.styleConfig,
              [ovKey]: {
                ...nextActual.styleConfig[ovKey],
                floatingSlides: patchFloatList(ovSlides),
              },
            },
          };
        } else {
          nextActual = {
            ...nextActual,
            floatingSlides: patchFloatList(nextActual.floatingSlides || []),
          };
        }
      }
    }
  } else {
    const prevById = new Map(
      (actual.floatingSlides || []).map((s) => [s.id, s])
    );
    const nextFloatList = nextFloat.map((s) => {
      const clean = stripOverrideMeta(s) as CategoryFloatingSlide;
      if (editScope !== 'both') return clean;
      const existing = prevById.get(s.id);
      if (!existing) return clean;
      return {
        ...clean,
        ...(existing.desktopOverride
          ? { desktopOverride: existing.desktopOverride }
          : {}),
        ...(existing.mobileOverride
          ? { mobileOverride: existing.mobileOverride }
          : {}),
      };
    });
    nextActual = updateCategoryBannerByScope(nextActual, editScope, {
      floatingSlides: nextFloatList,
    });
  }

  return nextActual;
}

export function hasCategoryDeviceDifferences(config: CategoryBannerConfig): boolean {
  const desktop = resolveCategoryBannerForDevice(config, 'desktop');
  const mobile = resolveCategoryBannerForDevice(config, 'mobile');
  const normalizeCat = (c: CategoryBannerConfig) => {
    const cleanStyle = stripOverrideMeta(c.styleConfig) as any;
    return {
      ...c,
      styleConfig: cleanStyle,
      heroSlides: (c.heroSlides || []).map((s) => {
        const clean = stripOverrideMeta(s) as any;
        delete clean.mobileIndependent;
        delete clean.mobileImage;
        delete clean.mobileVideoUrl;
        return clean;
      }),
      floatingSlides: (c.floatingSlides || []).map((s) => stripOverrideMeta(s)),
    };
  };
  return !stableEqual(normalizeCat(desktop), normalizeCat(mobile));
}

export function copyCategoryDeviceConfig(
  config: CategoryBannerConfig,
  from: BannerDeviceViewport,
  to: BannerDeviceViewport
): CategoryBannerConfig {
  if (from === to) return config;
  const sourceResolved = resolveCategoryBannerForDevice(config, from);
  const { desktopOverride: _d, mobileOverride: _m, ...cleanStyle } =
    sourceResolved.styleConfig;
  const targetOv: CategoryDeviceBannerOverride = {
    enabled: sourceResolved.enabled,
    showHeroBanner: sourceResolved.showHeroBanner,
    heroKicker: sourceResolved.heroKicker,
    heroTitle: sourceResolved.heroTitle,
    heroDescription: sourceResolved.heroDescription,
    heroBackgroundImage: sourceResolved.heroBackgroundImage,
    heroAutoplaySeconds: sourceResolved.heroAutoplaySeconds,
    heroCountdown: sourceResolved.heroCountdown
      ? { ...sourceResolved.heroCountdown }
      : undefined,
    heroInactiveMode: sourceResolved.heroInactiveMode,
    heroReplacementGridTitle: sourceResolved.heroReplacementGridTitle,
    heroReplacementGridSubtitle: sourceResolved.heroReplacementGridSubtitle,
    heroReplacementProductIds: sourceResolved.heroReplacementProductIds
      ? [...sourceResolved.heroReplacementProductIds]
      : undefined,
    heroReplacementMaxItems: sourceResolved.heroReplacementMaxItems,
    heroSlides: (sourceResolved.heroSlides || []).map(
      (s) => stripOverrideMeta(s) as CategoryHeroSlide
    ),
    showFloatingCarousel: sourceResolved.showFloatingCarousel,
    floatingSlides: (sourceResolved.floatingSlides || []).map(
      (s) => stripOverrideMeta(s) as CategoryFloatingSlide
    ),
    showBrandFilter: sourceResolved.showBrandFilter,
    showFiltersButton: sourceResolved.showFiltersButton,
    showQuickFilters: sourceResolved.showQuickFilters,
    quickFilters: sourceResolved.quickFilters.map((q) => ({ ...q })),
    showSubcategories: sourceResolved.showSubcategories,
    subcategories: sourceResolved.subcategories.map((s) => ({ ...s })),
    subcategoriesTitle: sourceResolved.subcategoriesTitle,
    subcategoriesSubtitle: sourceResolved.subcategoriesSubtitle,
    showCategorySubtitle: sourceResolved.showCategorySubtitle,
    surfaceTheme: sourceResolved.surfaceTheme,
    showSecondaryBanners: cleanStyle.showSecondaryBanners,
    secondaryBanners: cleanStyle.secondaryBanners?.map((b) => ({ ...b })),
    style: cleanStyle,
  };
  const ovKey = to === 'desktop' ? 'desktopOverride' : 'mobileOverride';
  return {
    ...config,
    styleConfig: {
      ...config.styleConfig,
      [ovKey]: cleanObjectKeys(targetOv),
    },
  };
}

export function syncCategoryDeviceBoth(
  config: CategoryBannerConfig,
  sourceViewport: BannerDeviceViewport
): CategoryBannerConfig {
  const sourceResolved = resolveCategoryBannerForDevice(config, sourceViewport);
  const { desktopOverride: _d, mobileOverride: _m, ...cleanStyle } =
    sourceResolved.styleConfig;
  return {
    ...sourceResolved,
    styleConfig: cleanStyle,
    heroSlides: (sourceResolved.heroSlides || []).map((s) => {
      const {
        desktopOverride: _sd,
        mobileOverride: _sm,
        mobileIndependent: _mi,
        mobileImage: _mimg,
        mobileVideoUrl: _mv,
        ...rest
      } = s;
      return rest as CategoryHeroSlide;
    }),
    floatingSlides: (sourceResolved.floatingSlides || []).map(
      (s) => stripOverrideMeta(s) as CategoryFloatingSlide
    ),
  };
}

// =====================================================================
// 5. SAVE-SCOPE MERGE & DIRTY-CHECK HELPERS (SOLO PC / SOLO MÓVIL / AMBOS)
// =====================================================================

export function commitHeroChangesBySaveScope(
  published: HeroBannerSettings,
  draft: HeroBannerSettings,
  saveScope: BannerEditScope
): HeroBannerSettings {
  if (saveScope === 'both') return draft;
  const resolvedTarget = resolveHeroSettingsForDevice(draft, saveScope);
  return applyHeroResolvedChange(published, saveScope, saveScope, resolvedTarget);
}

export function commitPromoChangesBySaveScope(
  published: PromoBannerGridConfig,
  draft: PromoBannerGridConfig,
  saveScope: BannerEditScope
): PromoBannerGridConfig {
  if (saveScope === 'both') return draft;
  const resolvedTarget = resolvePromoConfigForDevice(draft, saveScope);
  return applyPromoResolvedChange(published, saveScope, saveScope, resolvedTarget);
}

export function commitCategoryChangesBySaveScope(
  published: CategoryBannerConfig,
  draft: CategoryBannerConfig,
  saveScope: BannerEditScope
): CategoryBannerConfig {
  if (saveScope === 'both') return draft;
  const resolvedTarget = resolveCategoryBannerForDevice(draft, saveScope);
  return applyCategoryResolvedChange(
    published,
    saveScope,
    saveScope,
    resolvedTarget
  );
}

export function hasHeroDevicePendingChanges(
  published: HeroBannerSettings,
  draft: HeroBannerSettings,
  viewport: BannerDeviceViewport
): boolean {
  const pubRes = resolveHeroSettingsForDevice(published, viewport);
  const draftRes = resolveHeroSettingsForDevice(draft, viewport);
  const norm = (h: HeroBannerSettings) => ({
    ...h,
    desktopOverride: undefined,
    mobileOverride: undefined,
    slides: (h.slides || []).map((s) => stripOverrideMeta(s)),
  });
  return !stableEqual(norm(pubRes), norm(draftRes));
}

export function hasPromoDevicePendingChanges(
  published: PromoBannerGridConfig,
  draft: PromoBannerGridConfig,
  viewport: BannerDeviceViewport
): boolean {
  const pubRes = resolvePromoConfigForDevice(published, viewport);
  const draftRes = resolvePromoConfigForDevice(draft, viewport);
  const norm = (cfg: PromoBannerGridConfig) => ({
    showVisualCategoriesOnHome: cfg.showVisualCategoriesOnHome,
    visualCategoriesSectionStyle: cfg.visualCategoriesSectionStyle,
    homeSectionsOrder: cfg.homeSectionsOrder,
    pirataPlusBanner: cfg.pirataPlusBanner
      ? stripOverrideMeta(cfg.pirataPlusBanner)
      : undefined,
    blocks: (cfg.blocks || []).map((b) => ({
      ...stripOverrideMeta(b),
      items: b.items.map((it) => stripOverrideMeta(it)),
    })),
  });
  return !stableEqual(norm(pubRes), norm(draftRes));
}

export function hasCategoryDevicePendingChanges(
  published: CategoryBannerConfig,
  draft: CategoryBannerConfig,
  viewport: BannerDeviceViewport
): boolean {
  const pubRes = resolveCategoryBannerForDevice(published, viewport);
  const draftRes = resolveCategoryBannerForDevice(draft, viewport);
  const norm = (c: CategoryBannerConfig) => ({
    ...c,
    styleConfig: stripOverrideMeta(c.styleConfig),
    heroSlides: (c.heroSlides || []).map((s) => stripOverrideMeta(s)),
    floatingSlides: (c.floatingSlides || []).map((s) => stripOverrideMeta(s)),
  });
  return !stableEqual(norm(pubRes), norm(draftRes));
}

