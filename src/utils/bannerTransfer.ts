import type {
  HeroDesignStyle,
  HeroOverlayLayoutConfig,
  HeroSecondaryBannerConfig,
  HeroSlideConfig,
} from '../config/heroBannerConfig';
import {
  normalizeHeroDesignStyle,
  sanitizeHeroOverlayLayout,
} from '../config/heroBannerConfig';
import type {
  CategoryFloatingSlide,
  CategoryHeroSlide,
  CategorySecondaryBannerConfig,
} from '../config/categoryBannerConfig';
import type { PromoBannerItem } from '../components/PromoBannerGrid';
import {
  BannerCloudinaryVideoConfig,
  sanitizeCloudinaryVideoConfig,
} from './video';

export interface TransferableBannerData {
  title: string;
  badge?: string;
  subtitle?: string;
  extra?: string;
  ctaText?: string;
  image: string;
  images?: string[];
  carouselEnabled?: boolean;
  carouselIntervalSeconds?: number;
  mobileImage?: string;
  videoUrl?: string;
  mobileVideoUrl?: string;
  mediaMode?: 'image' | 'video';
  videoLayout?: 'background' | 'thumbnail';
  videoCloudinary?: BannerCloudinaryVideoConfig;
  overlayLayout?: HeroOverlayLayoutConfig;
  designStyle?: HeroDesignStyle;
  secondaryCta?: string;
  secondaryProductId?: string;
  secondaryLinkUrl?: string;
  productId?: string;
  linkUrl?: string;
  categoryId?: string;
  bgColor?: string;
  bgColorEnd?: string;
  titleColor?: string;
  subtitleColor?: string;
  badgeColor?: string;
  extraColor?: string;
  isActive?: boolean;
  customPrice?: number;
  customOriginalPrice?: number;
}

const makeTransferId = (prefix: string): string =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export function fromHeroSlide(slide: HeroSlideConfig): TransferableBannerData {
  return {
    title: slide.title || '',
    badge: slide.badge || '',
    subtitle: slide.subtitle || '',
    extra: slide.extra || '',
    ctaText: slide.ctaText || '',
    image: slide.image || '',
    mobileImage: slide.mobileImage,
    videoUrl: slide.videoUrl,
    mobileVideoUrl: slide.mobileVideoUrl,
    mediaMode: slide.mediaMode,
    videoLayout: slide.videoLayout,
    videoCloudinary: sanitizeCloudinaryVideoConfig(slide.videoCloudinary),
    overlayLayout: sanitizeHeroOverlayLayout(slide.overlayLayout),
    designStyle: normalizeHeroDesignStyle(slide.designStyle),
    secondaryCta: slide.secondaryCta,
    secondaryProductId: slide.secondaryProductId,
    secondaryLinkUrl: slide.secondaryLinkUrl,
    productId: slide.productId,
    linkUrl: slide.linkUrl,
    categoryId: slide.targetCategory,
    bgColor: slide.bgColor,
    bgColorEnd: slide.bgColorEnd,
    titleColor: slide.titleColor,
    subtitleColor: slide.subtitleColor,
    badgeColor: slide.badgeColor,
    extraColor: slide.extraColor,
    isActive: slide.isActive !== false,
  };
}

export function fromHeroSecondary(sec: HeroSecondaryBannerConfig): TransferableBannerData {
  return {
    title: sec.title || '',
    badge: sec.promoText || sec.eyebrow || '',
    subtitle: sec.subtitle || '',
    extra: sec.eyebrow || '',
    ctaText: sec.ctaText || '',
    image: sec.image || '',
    images: sec.images,
    carouselEnabled: sec.carouselEnabled,
    carouselIntervalSeconds: sec.carouselIntervalSeconds,
    videoUrl: sec.videoUrl,
    mediaMode: sec.mediaMode,
    videoLayout: sec.videoLayout,
    videoCloudinary: sanitizeCloudinaryVideoConfig(sec.videoCloudinary),
    productId: sec.productId,
    linkUrl: sec.linkUrl,
    categoryId: sec.categoryId,
    bgColor: sec.bgColor,
    bgColorEnd: sec.bgColorEnd,
    titleColor: sec.titleColor,
    badgeColor: sec.accentColor,
    extraColor: sec.eyebrowColor,
    isActive: sec.isActive !== false,
  };
}

export function fromCategoryHeroSlide(
  slide: CategoryHeroSlide,
  categoryId?: string
): TransferableBannerData {
  return {
    title: slide.title || '',
    badge: slide.kicker || '',
    subtitle: slide.description || '',
    extra: slide.extra || '',
    ctaText: slide.ctaText || '',
    image: slide.backgroundImage || '',
    mobileImage: slide.mobileImage,
    videoUrl: slide.videoUrl,
    mobileVideoUrl: slide.mobileVideoUrl,
    mediaMode: slide.mediaMode,
    videoLayout: slide.videoLayout,
    videoCloudinary: sanitizeCloudinaryVideoConfig(slide.videoCloudinary),
    overlayLayout: sanitizeHeroOverlayLayout(slide.overlayLayout),
    designStyle: normalizeHeroDesignStyle(slide.designStyle),
    secondaryCta: slide.secondaryCta,
    secondaryProductId: slide.secondaryProductId,
    secondaryLinkUrl: slide.secondaryLinkUrl,
    productId: slide.productId,
    linkUrl: slide.linkUrl,
    categoryId: slide.targetCategory || categoryId,
    bgColor: slide.bgColor,
    bgColorEnd: slide.bgColorEnd,
    titleColor: slide.titleColor,
    subtitleColor: slide.descriptionColor,
    badgeColor: slide.kickerColor,
    extraColor: slide.extraColor,
    isActive: slide.isActive !== false,
  };
}

export function fromCategorySecondary(
  sec: CategorySecondaryBannerConfig,
  categoryId?: string
): TransferableBannerData {
  return {
    title: sec.title || '',
    badge: sec.promoText || sec.eyebrow || '',
    subtitle: sec.subtitle || '',
    extra: sec.eyebrow || '',
    ctaText: sec.ctaText || '',
    image: sec.image || '',
    videoUrl: sec.videoUrl,
    mediaMode: sec.mediaMode,
    videoLayout: sec.videoLayout,
    videoCloudinary: sanitizeCloudinaryVideoConfig(sec.videoCloudinary),
    productId: sec.productId,
    linkUrl: sec.linkUrl,
    categoryId: sec.categoryId || categoryId,
    bgColor: sec.bgColor,
    bgColorEnd: sec.bgColorEnd,
    titleColor: sec.titleColor,
    badgeColor: sec.accentColor,
    extraColor: sec.eyebrowColor,
    isActive: sec.isActive !== false,
  };
}

export function fromCategoryFloatingSlide(
  slide: CategoryFloatingSlide,
  categoryId?: string
): TransferableBannerData {
  return {
    title: slide.title || '',
    badge: slide.extra || '',
    subtitle: slide.caption || '',
    extra: slide.extra || '',
    ctaText: '',
    image: slide.image || '',
    videoUrl: slide.videoUrl,
    mediaMode: slide.mediaMode,
    videoLayout: slide.videoLayout,
    videoCloudinary: sanitizeCloudinaryVideoConfig(slide.videoCloudinary),
    productId: slide.productId,
    linkUrl: slide.linkUrl,
    categoryId,
    bgColor: slide.bgColor,
    bgColorEnd: slide.bgColorEnd,
    titleColor: slide.titleColor,
    subtitleColor: slide.captionColor,
    extraColor: slide.extraColor,
    isActive: slide.isActive !== false,
  };
}

export function fromPromoItem(item: PromoBannerItem): TransferableBannerData {
  return {
    title: item.title || '',
    badge: item.badge || '',
    subtitle: item.subtitle || '',
    extra: item.installmentsText || '',
    ctaText: item.ctaLabel || '',
    image: item.image || (item.images && item.images[0]) || '',
    videoUrl: item.videoUrl,
    mediaMode: item.mediaMode === 'video' ? 'video' : 'image',
    videoLayout: item.videoLayout,
    videoCloudinary: sanitizeCloudinaryVideoConfig(item.videoCloudinary),
    productId: item.productId,
    linkUrl: item.linkUrl,
    categoryId: item.categoryId,
    bgColor: item.cardBgColor,
    bgColorEnd: item.cardBgColorEnd,
    titleColor: item.titleColor,
    subtitleColor: item.subtitleColor,
    badgeColor: item.badgeColor,
    extraColor: item.extraColor,
    isActive: true,
    customPrice: item.customPrice,
    customOriginalPrice: item.customOriginalPrice,
  };
}

export function toHeroSlide(src: TransferableBannerData): HeroSlideConfig {
  return {
    id: makeTransferId('slide'),
    badge: (src.badge || '').slice(0, 60),
    title: (src.title || '').slice(0, 110),
    subtitle: (src.subtitle || '').slice(0, 180),
    extra: (src.extra || '').slice(0, 120),
    image: src.image || '',
    mobileImage: src.mobileImage,
    isBrandArt: false,
    mediaMode: src.mediaMode === 'video' ? 'video' : 'image',
    videoLayout: src.videoLayout,
    videoUrl: src.videoUrl || '',
    mobileVideoUrl: src.mobileVideoUrl,
    videoCloudinary: sanitizeCloudinaryVideoConfig(src.videoCloudinary),
    overlayLayout: sanitizeHeroOverlayLayout(src.overlayLayout),
    designStyle: normalizeHeroDesignStyle(src.designStyle),
    ctaText: (src.ctaText || '').slice(0, 40),
    targetCategory: src.categoryId || 'all',
    productId: src.productId,
    linkUrl: src.linkUrl,
    secondaryCta: src.secondaryCta ?? '',
    secondaryCategory: src.categoryId || 'all',
    secondaryProductId: src.secondaryProductId,
    secondaryLinkUrl: src.secondaryLinkUrl,
    bgGradient: 'from-[#0369A1] via-[#0284C7] to-[#EA580C]',
    bgColor: src.bgColor,
    bgColorEnd: src.bgColorEnd,
    badgeColor: src.badgeColor,
    titleColor: src.titleColor,
    subtitleColor: src.subtitleColor,
    extraColor: src.extraColor,
    customColorsEnabled: Boolean(src.bgColor || src.bgColorEnd || src.titleColor),
    isActive: src.isActive !== false,
  };
}

export function toHeroSecondary(src: TransferableBannerData): HeroSecondaryBannerConfig {
  return {
    id: makeTransferId('hero-sec'),
    isActive: src.isActive !== false,
    eyebrow: (src.extra || '').slice(0, 40),
    title: (src.title || '').slice(0, 90),
    promoText: (src.badge || '').slice(0, 40),
    subtitle: (src.subtitle || '').slice(0, 80),
    ctaText: (src.ctaText || '').slice(0, 40),
    image: src.image || '',
    images: src.images,
    carouselEnabled: src.carouselEnabled,
    carouselIntervalSeconds: src.carouselIntervalSeconds,
    mediaMode: src.mediaMode === 'video' ? 'video' : 'image',
    videoUrl: src.videoUrl,
    videoLayout: src.videoLayout,
    videoCloudinary: sanitizeCloudinaryVideoConfig(src.videoCloudinary),
    productId: src.productId,
    linkUrl: src.linkUrl,
    categoryId: src.categoryId,
    bgColor: src.bgColor,
    bgColorEnd: src.bgColorEnd,
    titleColor: src.titleColor,
    accentColor: src.badgeColor,
    eyebrowColor: src.extraColor,
  };
}

export function toCategoryHeroSlide(src: TransferableBannerData): CategoryHeroSlide {
  const hasMobile = Boolean(src.mobileImage || src.mobileVideoUrl);
  return {
    id: makeTransferId('cat-hero'),
    kicker: (src.badge || '').slice(0, 60),
    title: (src.title || '').slice(0, 120),
    description: (src.subtitle || '').slice(0, 220),
    extra: src.extra?.slice(0, 100),
    kickerColor: src.badgeColor,
    titleColor: src.titleColor,
    descriptionColor: src.subtitleColor,
    extraColor: src.extraColor,
    bgColor: src.bgColor,
    bgColorEnd: src.bgColorEnd,
    backgroundImage: src.image || '',
    mobileImage: src.mobileImage,
    mediaMode: src.mediaMode === 'video' ? 'video' : 'image',
    videoLayout: src.videoLayout,
    videoUrl: src.videoUrl || '',
    mobileVideoUrl: src.mobileVideoUrl,
    mobileIndependent: hasMobile || undefined,
    videoCloudinary: sanitizeCloudinaryVideoConfig(src.videoCloudinary),
    overlayLayout: sanitizeHeroOverlayLayout(src.overlayLayout),
    designStyle: normalizeHeroDesignStyle(src.designStyle),
    productId: src.productId,
    linkUrl: src.linkUrl,
    ctaText: src.ctaText?.slice(0, 40),
    targetCategory: src.categoryId,
    secondaryCta: src.secondaryCta,
    secondaryCategory: src.categoryId,
    secondaryProductId: src.secondaryProductId,
    secondaryLinkUrl: src.secondaryLinkUrl,
    isActive: src.isActive !== false,
  };
}

export function toCategorySecondary(
  src: TransferableBannerData
): CategorySecondaryBannerConfig {
  return {
    id: makeTransferId('cat-sec'),
    isActive: src.isActive !== false,
    eyebrow: (src.extra || '').slice(0, 40),
    title: (src.title || '').slice(0, 90),
    promoText: (src.badge || '').slice(0, 40),
    subtitle: (src.subtitle || '').slice(0, 80),
    ctaText: (src.ctaText || '').slice(0, 40),
    image: src.image || '',
    images: src.images,
    carouselEnabled: src.carouselEnabled,
    carouselIntervalSeconds: src.carouselIntervalSeconds,
    mediaMode: src.mediaMode === 'video' ? 'video' : 'image',
    videoUrl: src.videoUrl,
    videoLayout: src.videoLayout,
    videoCloudinary: sanitizeCloudinaryVideoConfig(src.videoCloudinary),
    productId: src.productId,
    linkUrl: src.linkUrl,
    categoryId: src.categoryId,
    bgColor: src.bgColor,
    bgColorEnd: src.bgColorEnd,
    titleColor: src.titleColor,
    accentColor: src.badgeColor,
    eyebrowColor: src.extraColor,
  };
}

export function toCategoryFloatingSlide(
  src: TransferableBannerData
): CategoryFloatingSlide {
  return {
    id: makeTransferId('cat-float'),
    image: src.image || '',
    mediaMode: src.mediaMode === 'video' ? 'video' : 'image',
    videoLayout: src.videoLayout,
    videoUrl: src.videoUrl || '',
    videoCloudinary: sanitizeCloudinaryVideoConfig(src.videoCloudinary),
    title: (src.title || '').slice(0, 100),
    caption: (src.subtitle || '').slice(0, 160),
    extra: (src.badge || src.extra || '').slice(0, 80),
    titleColor: src.titleColor,
    captionColor: src.subtitleColor,
    extraColor: src.extraColor || src.badgeColor,
    bgColor: src.bgColor,
    bgColorEnd: src.bgColorEnd,
    productId: src.productId,
    linkUrl: src.linkUrl,
    isActive: src.isActive !== false,
  };
}

export function toPromoItem(src: TransferableBannerData): PromoBannerItem {
  const hasVideo = src.mediaMode === 'video' && Boolean(src.videoUrl?.trim());
  const isFree = !src.productId && Boolean(src.linkUrl || src.customPrice);
  return {
    id: makeTransferId('promo'),
    variant: hasVideo ? 'video-promo' : 'editorial-promo',
    badge: (src.badge || '').slice(0, 40),
    title: (src.title || '').slice(0, 100),
    subtitle: (src.subtitle || '').slice(0, 120),
    installmentsText: (src.extra || '').slice(0, 60),
    ctaLabel: (src.ctaText || '').slice(0, 40),
    image: src.image || '',
    images: src.image ? [src.image] : [],
    videoUrl: src.videoUrl || '',
    mediaMode: hasVideo ? 'video' : 'images',
    videoLayout: src.videoLayout,
    videoCloudinary: sanitizeCloudinaryVideoConfig(src.videoCloudinary),
    imageAlt: src.title || '',
    categoryId: src.categoryId && src.categoryId !== 'all' ? src.categoryId : undefined,
    productId: isFree ? undefined : src.productId,
    isFreeCard: isFree || undefined,
    customPrice: src.customPrice,
    customOriginalPrice: src.customOriginalPrice,
    linkUrl: src.linkUrl,
    showFlashTimer: false,
    timerHours: 24,
    colSpan: 1,
    themeStyle: 'warm-cream',
    customColorsEnabled: Boolean(src.bgColor || src.titleColor || src.badgeColor),
    titleColor: src.titleColor,
    badgeColor: src.badgeColor,
    subtitleColor: src.subtitleColor,
    extraColor: src.extraColor,
    cardBgColor: src.bgColor,
    cardBgColorEnd: src.bgColorEnd,
  };
}

export function reorderArrayItem<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    fromIndex >= list.length ||
    toIndex < 0 ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return list;
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}
