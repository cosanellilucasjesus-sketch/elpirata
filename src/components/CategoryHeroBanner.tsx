import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CATEGORY_BANNER_RADII,
  CATEGORY_FONT_FAMILIES,
  CATEGORY_ROW_BUTTON_RADIUS_OPTIONS,
  CATEGORY_ROW_RADIUS_OPTIONS,
  CategoryBannerConfig,
  CategoryBannerStyleConfig,
  CategoryFloatingSlide,
  CategoryHeroSlide,
  CategorySecondaryBannerConfig,
  DEFAULT_CATEGORY_STYLE_CONFIG,
  categoryConfigToHeroSettings,
} from '../config/categoryBannerConfig';
import {
  DEFAULT_HERO_COUNTDOWN,
  HERO_AUTOPLAY_SECONDS,
  HeroInactiveMode,
  HeroPromoCountdownConfig,
} from '../config/heroBannerConfig';
import { HeroBanner } from './HeroBanner';
import { SubcategoryIconKey, SubcategoryOption } from '../utils/categoryCatalog';
import {
  useCarouselRuntimeGuards,
  useGpuSwipeTrack,
} from '../utils/usePerformanceTimers';
import {
  getSlideImageLoadingProps,
  useCarouselImagePreload,
} from '../hooks/useCarouselImagePreload';
import { renderSubcategoryIcon } from './CategoryDetailHeader';
import { OptimizedImage } from './OptimizedImage';
import { parseVideoSource } from './PromoBannerGrid';
import {
  ResponsiveBannerVideo,
  ResponsiveVideoAspectMap,
} from './ResponsiveBannerVideo';
import { BannerCloudinaryVideoConfig } from '../utils/video';
import {
  getContrastTextColor,
  getShippingLabelStyle,
  hexToRgba,
  sanitizeHexColor,
} from '../utils/badgeColors';
import {
  buildMarbleBevelOverlayStyle,
  buildPirateTextureStyle,
} from '../utils/pirateTextures';
import { Product, ProductCardBackgroundConfig } from '../types';
import { FlashBannerResolvedPalette } from '../config/productCardCustomization';
import { resolveBannerDestination } from '../utils/bannerLinks';
import {
  resolveCategoryFloatingSlideForDevice,
  resolveCategoryHeroSlideForDevice,
} from '../config/responsiveBannerConfig';
import { useStorefrontViewport } from '../utils/useStorefrontViewport';

function isLightOpaqueBg(raw?: string): boolean {
  const clean = sanitizeHexColor(raw);
  if (!clean) return false;
  const rgba = hexToRgba(clean);
  const alpha = rgba ? rgba.a : 1;
  return alpha >= 0.45 && getContrastTextColor(clean) === '#0F172A';
}

export interface CategoryHeroBannerProps {
  categoryId?: string;
  title: string;
  description?: string;
  kicker?: string;
  backgroundImage?: string;
  heroSlides?: CategoryHeroSlide[];
  activeSlideIndex?: number;
  showHeroBanner?: boolean;
  heroAutoplaySeconds?: number;
  heroCountdown?: HeroPromoCountdownConfig;
  heroInactiveMode?: HeroInactiveMode;
  heroReplacementGridTitle?: string;
  heroReplacementGridSubtitle?: string;
  heroReplacementProductIds?: string[];
  heroReplacementMaxItems?: number;
  // Banner 2 (inferior / flotante)
  showFloatingCarousel?: boolean;
  floatingSlides?: CategoryFloatingSlide[];
  activeFloatingSlideIndex?: number;
  // Subcategorías superiores compactas
  showSubcategories?: boolean;
  subcategoriesTitle?: string;
  subcategoriesSubtitle?: string;
  showCategorySubtitle?: boolean;
  subcategories: SubcategoryOption[];
  selectedSubcategoryId?: string | null;
  onSelectSubcategory?: (subcategoryId: string | null) => void;
  onSubcategoryPhotoUpload?: (subcategoryId: string, file: File) => void;
  styleConfig?: Partial<CategoryBannerStyleConfig>;
  showSecondaryBanners?: boolean;
  secondaryBanners?: CategorySecondaryBannerConfig[];
  products?: Product[];
  onSelectCategory?: (category: string) => void;
  onSelectProduct?: (product: Product) => void;
  onNavigateLink?: (href: string) => void;
  scrollToCatalog?: () => void;
  favoritesSet?: Set<string>;
  onToggleFavorite?: (product: Product) => void;
  onAddToCart?: (product: Product) => void;
  onBuyNow?: (product: Product) => void;
  storeCardBackground?: ProductCardBackgroundConfig;
  flashBannerPalette?: FlashBannerResolvedPalette;
  previewViewport?: 'mobile' | 'desktop';
  subcategoriesPlacement?: 'top' | 'bottom' | 'hidden';
  betweenHeroAndSubcategoriesSlot?: React.ReactNode;
  className?: string;
}

export interface CategorySubcategoriesStripProps {
  title: string;
  showSubcategories?: boolean;
  subcategoriesTitle?: string;
  subcategoriesSubtitle?: string;
  showCategorySubtitle?: boolean;
  subcategories: SubcategoryOption[];
  selectedSubcategoryId?: string | null;
  onSelectSubcategory?: (subcategoryId: string | null) => void;
  onSubcategoryPhotoUpload?: (subcategoryId: string, file: File) => void;
  styleConfig?: Partial<CategoryBannerStyleConfig>;
  className?: string;
}

export function buildCategoryBannerCssVars(
  overrides?: Partial<CategoryBannerStyleConfig>
): React.CSSProperties {
  const merged: CategoryBannerStyleConfig = {
    ...DEFAULT_CATEGORY_STYLE_CONFIG,
    ...(overrides || {}),
  };

  const fontDef =
    CATEGORY_FONT_FAMILIES.find((f) => f.id === merged.fontFamily) ||
    CATEGORY_FONT_FAMILIES[0];
  const radiusDef =
    CATEGORY_BANNER_RADII.find((r) => r.id === merged.bannerRadius) ||
    CATEGORY_BANNER_RADII[0];

  const isCarouselTransparent = Boolean(
    merged.carouselTransparent || merged.carouselBgMode === 'transparent'
  );
  const carouselMode = isCarouselTransparent
    ? 'transparent'
    : merged.carouselBgMode || 'solid';
  const carouselStart = merged.carouselBgColor || '#FFFFFF';
  const carouselEnd = merged.carouselBgColorEnd || carouselStart;
  const carouselDir = merged.carouselBgDirection || 'to right';
  const carouselBackground = isCarouselTransparent
    ? 'transparent'
    : carouselMode === 'gradient'
      ? `linear-gradient(${carouselDir}, ${carouselStart}, ${carouselEnd})`
      : carouselStart;

  return {
    ['--cat-banner-bg' as string]: merged.bannerBgColor,
    ['--cat-banner-scrim' as string]: merged.bannerScrimColor,
    ['--cat-banner-overlay-opacity' as string]: String(
      typeof merged.bannerScrimOpacity === 'number'
        ? Math.max(0, Math.min(1, merged.bannerScrimOpacity))
        : 0.94
    ),
    ['--cat-banner-border-color' as string]: merged.bannerBorderColor,
    ['--cat-banner-border-width' as string]: `${merged.bannerBorderWidth}px`,
    ['--cat-banner-radius' as string]: radiusDef.cssValue,
    ['--cat-banner-font-family' as string]: fontDef.cssFontFamily,
    ['--cat-banner-kicker-color' as string]: merged.kickerColor,
    ['--cat-banner-title-color' as string]: merged.titleColor,
    ['--cat-banner-desc-color' as string]: merged.descriptionColor,
    ['--cat-carousel-bg' as string]: isCarouselTransparent
      ? 'transparent'
      : carouselStart,
    ['--cat-carousel-bg-end' as string]: isCarouselTransparent
      ? 'transparent'
      : carouselMode === 'gradient'
        ? carouselEnd
        : carouselStart,
    ['--cat-carousel-background' as string]: carouselBackground,
    ['--cat-carousel-border' as string]: isCarouselTransparent
      ? 'transparent'
      : merged.carouselBorderColor,
    ['--cat-section-title-color' as string]: merged.sectionTitleColor,
    ['--cat-sub-bg' as string]: merged.itemCircleBg,
    ['--cat-sub-border' as string]: merged.itemBorderColor,
    ['--cat-sub-hover-border' as string]: merged.itemHoverBorderColor,
    ['--cat-sub-active-bg' as string]: merged.itemActiveBg,
    ['--cat-sub-active-border' as string]: merged.itemActiveBorderColor,
    ['--cat-sub-title-color' as string]: merged.itemTitleColor,
    ['--cat-sub-active-title-color' as string]: merged.itemActiveTitleColor,
  };
}

interface CategoryBannerVideoLayerProps {
  videoUrl?: string;
  posterUrl?: string;
  title: string;
  isActiveSlide: boolean;
  isViewportVisible?: boolean;
  prefersSaveData?: boolean;
  aspectRatio?: string;
  responsiveAspectRatios?: ResponsiveVideoAspectMap;
  cloudinaryConfig?: BannerCloudinaryVideoConfig;
  previewViewport?: 'mobile' | 'desktop';
  onVideoError: () => void;
}

const CategoryBannerVideoLayer: React.FC<CategoryBannerVideoLayerProps> = ({
  videoUrl,
  posterUrl,
  title,
  isActiveSlide,
  isViewportVisible = true,
  prefersSaveData = false,
  aspectRatio,
  responsiveAspectRatios,
  cloudinaryConfig,
  previewViewport,
  onVideoError,
}) => {
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isAutoplayBlocked, setIsAutoplayBlocked] = useState(false);
  const [saveDataUnlocked, setSaveDataUnlocked] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const shouldPlayNow = isActiveSlide && isViewportVisible;
  const shouldPlayRef = useRef(shouldPlayNow);
  shouldPlayRef.current = shouldPlayNow;

  const parsedVideo = useMemo(() => parseVideoSource(videoUrl), [videoUrl]);
  const deferredForSaveData = prefersSaveData && !saveDataUnlocked;

  const attemptPlay = useCallback(() => {
    const el = videoRef.current;
    if (!el || !shouldPlayRef.current) return;
    el.defaultMuted = isMuted;
    el.muted = isMuted;
    const playPromise = el.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          setIsAutoplayBlocked(false);
          setIsPaused(false);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'NotAllowedError') {
            setIsAutoplayBlocked(true);
            setIsPaused(true);
          }
        });
    }
  }, [isMuted]);

  useEffect(() => {
    setIsPaused(false);
    setIsAutoplayBlocked(false);
    setSaveDataUnlocked(false);
  }, [parsedVideo?.src, parsedVideo?.type]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || parsedVideo?.type !== 'video' || deferredForSaveData) return;
    el.defaultMuted = isMuted;
    el.muted = isMuted;
    if (isMuted) {
      el.setAttribute('muted', '');
    } else {
      el.removeAttribute('muted');
    }
    el.setAttribute('autoplay', '');
    if (!shouldPlayNow) {
      if (!el.paused) el.pause();
    } else if (!isPaused && !isAutoplayBlocked && el.paused) {
      attemptPlay();
    }
  }, [
    shouldPlayNow,
    isPaused,
    isAutoplayBlocked,
    parsedVideo?.src,
    parsedVideo?.type,
    isMuted,
    deferredForSaveData,
    attemptPlay,
  ]);

  if (!parsedVideo) return null;

  if (deferredForSaveData) {
    return (
      <div className="absolute inset-0 overflow-hidden bg-transparent select-none">
        {posterUrl && (
          <img
            src={posterUrl}
            alt={title}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSaveDataUnlocked(true);
            setIsPaused(false);
          }}
          className="absolute inset-0 z-25 flex items-center justify-center bg-transparent transition-colors cursor-pointer"
          aria-label="Reproducir video (ahorro de datos)"
        >
          <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full glass-btn-overlay text-xs font-bold">
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Reproducir video (ahorro de datos)</span>
          </span>
        </button>
      </div>
    );
  }

  const handleTogglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      setIsAutoplayBlocked(false);
      setIsPaused(false);
      el.defaultMuted = isMuted;
      el.muted = isMuted;
      void el.play().catch(() => {
        setIsPaused(true);
      });
    } else {
      el.pause();
      setIsPaused(true);
    }
  };

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.defaultMuted = nextMuted;
      videoRef.current.muted = nextMuted;
    }
  };

  if (parsedVideo.type === 'iframe') {
    return (
      <div className="absolute inset-0 overflow-hidden bg-transparent pointer-events-none select-none">
        <iframe
          key={parsedVideo.src}
          src={parsedVideo.src}
          title={title}
          loading={shouldPlayNow ? 'eager' : 'lazy'}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          className="w-full h-full border-0 pointer-events-none scale-[1.08]"
        />
      </div>
    );
  }

  return (
    <>
      <div className="absolute inset-0 w-full h-full overflow-hidden bg-transparent pointer-events-none select-none">
        <ResponsiveBannerVideo
          src={(videoUrl || '').trim() || parsedVideo.src}
          poster={posterUrl || undefined}
          title={title}
          aspectRatio={aspectRatio}
          responsiveAspectRatios={responsiveAspectRatios}
          cloudinaryConfig={cloudinaryConfig}
          previewViewport={previewViewport}
          fillContainer
          videoRef={videoRef}
          autoPlay={shouldPlayNow}
          muted={isMuted}
          loop
          preload={shouldPlayNow ? 'metadata' : 'none'}
          onLoadedData={() => {
            if (shouldPlayRef.current && !isPaused) {
              attemptPlay();
            }
          }}
          onCanPlay={() => {
            if (shouldPlayRef.current && !isPaused) {
              attemptPlay();
            }
          }}
          onPlay={() => {
            setIsPaused(false);
            setIsAutoplayBlocked(false);
          }}
          onPause={() => {
            if (shouldPlayRef.current) {
              setIsPaused(true);
            }
          }}
          onError={onVideoError}
        />
      </div>
      {isAutoplayBlocked && isPaused && (
        <button
          type="button"
          onClick={handleTogglePlay}
          className="absolute inset-0 z-25 flex items-center justify-center bg-transparent transition-colors cursor-pointer pointer-events-auto"
          aria-label="Reproducir video"
        >
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-btn-overlay text-xs font-bold">
            <Play className="w-4 h-4 fill-current" />
            <span>Reproducir video</span>
          </span>
        </button>
      )}
      <div className="absolute bottom-2.5 right-2.5 sm:right-4 z-30 flex items-center gap-1.5 pointer-events-auto">
        <button
          type="button"
          onClick={handleToggleMute}
          aria-label={isMuted ? 'Activar sonido' : 'Silenciar video'}
          className="w-7 h-7 sm:w-8 sm:h-8 rounded-full glass-btn-overlay flex items-center justify-center cursor-pointer"
        >
          {isMuted ? (
            <VolumeX className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          ) : (
            <Volume2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          )}
        </button>
      </div>
    </>
  );
};

export const CategorySubcategoriesStrip: React.FC<CategorySubcategoriesStripProps> = React.memo(({
  title,
  showSubcategories = true,
  subcategoriesTitle = '¿Qué categoría buscás?',
  subcategoriesSubtitle,
  showCategorySubtitle = true,
  subcategories,
  selectedSubcategoryId = null,
  onSelectSubcategory,
  onSubcategoryPhotoUpload,
  styleConfig,
  className = '',
}) => {
  const subCarouselRef = useRef<HTMLDivElement>(null);
  const [subScrollState, setSubScrollState] = useState({ left: false, right: false });
  const { prefersReducedMotion } = useCarouselRuntimeGuards(subCarouselRef);

  const resolvedStyle: CategoryBannerStyleConfig = useMemo(
    () => ({
      ...DEFAULT_CATEGORY_STYLE_CONFIG,
      ...(styleConfig || {}),
    }),
    [styleConfig]
  );

  const cssVars = useMemo(
    () => buildCategoryBannerCssVars(resolvedStyle),
    [resolvedStyle]
  );

  const visibleSubcategories = useMemo(
    () => subcategories.filter((s) => s.isActive !== false),
    [subcategories]
  );

  const updateSubScrollState = useCallback(() => {
    const el = subCarouselRef.current;
    if (!el) {
      setSubScrollState({ left: false, right: false });
      return;
    }
    const maxScroll = el.scrollWidth - el.clientWidth;
    const canLeft = el.scrollLeft > 4;
    const canRight = maxScroll > 4 && el.scrollLeft < maxScroll - 4;
    setSubScrollState((prev) =>
      prev.left === canLeft && prev.right === canRight
        ? prev
        : { left: canLeft, right: canRight }
    );
  }, []);

  useEffect(() => {
    const el = subCarouselRef.current;
    if (!el) return;
    updateSubScrollState();
    const handleScroll = () => updateSubScrollState();
    el.addEventListener('scroll', handleScroll, { passive: true });
    let resizeObs: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObs = new ResizeObserver(() => updateSubScrollState());
      resizeObs.observe(el);
    } else {
      window.addEventListener('resize', updateSubScrollState);
    }
    return () => {
      el.removeEventListener('scroll', handleScroll);
      if (resizeObs) {
        resizeObs.disconnect();
      } else {
        window.removeEventListener('resize', updateSubScrollState);
      }
    };
  }, [updateSubScrollState, visibleSubcategories.length, showSubcategories]);

  const scrollSubCarousel = (direction: 'left' | 'right') => {
    const el = subCarouselRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction === 'left' ? -200 : 200,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  if (!showSubcategories || visibleSubcategories.length === 0) {
    return null;
  }

  const isTransparentRow = Boolean(
    resolvedStyle.carouselTransparent ||
      resolvedStyle.carouselBgMode === 'transparent'
  );
  const pirateTextureStyle = buildPirateTextureStyle({
    texture: resolvedStyle.carouselTexture,
    color: resolvedStyle.carouselTextureColor,
    opacityPct: resolvedStyle.carouselTextureOpacity,
    bgHex: resolvedStyle.carouselBgColor,
    isTransparentBg: isTransparentRow,
  });
  const marbleBevelStyle =
    pirateTextureStyle && !isTransparentRow
      ? buildMarbleBevelOverlayStyle(
          resolvedStyle.carouselTexture,
          resolvedStyle.carouselTextureColor
        )
      : undefined;

  const rowLayout = resolvedStyle.carouselRowLayout || 'floating';
  const isFloatingRow = rowLayout === 'floating';
  const rowRadiusId = resolvedStyle.carouselRowRadius || 'rounded';
  const rowRadiusDef =
    CATEGORY_ROW_RADIUS_OPTIONS.find((r) => r.id === rowRadiusId) ||
    CATEGORY_ROW_RADIUS_OPTIONS[2];
  const rowBorderWidth =
    typeof resolvedStyle.carouselRowBorderWidth === 'number' &&
    Number.isFinite(resolvedStyle.carouselRowBorderWidth)
      ? Math.max(0, Math.min(4, Math.round(resolvedStyle.carouselRowBorderWidth)))
      : 1;
  const buttonRadiusId = resolvedStyle.carouselButtonRadius || 'pill';
  const buttonRadiusClass =
    CATEGORY_ROW_BUTTON_RADIUS_OPTIONS.find((r) => r.id === buttonRadiusId)
      ?.className || 'rounded-full';
  const isPillContainer = isFloatingRow && rowRadiusId === 'pill';

  const stripContent = (
    <div
      style={{
        ...cssVars,
        fontFamily: 'var(--cat-banner-font-family)',
        background: 'var(--cat-carousel-background)',
        borderStyle: 'solid',
        borderColor: isTransparentRow
          ? 'transparent'
          : marbleBevelStyle
            ? 'rgba(255, 255, 255, 0.35)'
            : 'var(--cat-carousel-border)',
        ...(isFloatingRow
          ? {
              borderWidth: isTransparentRow ? '0px' : `${rowBorderWidth}px`,
            }
          : {
              borderTopWidth: isTransparentRow ? '0px' : `${rowBorderWidth}px`,
              borderBottomWidth: isTransparentRow ? '0px' : `${rowBorderWidth}px`,
              borderLeftWidth: '0px',
              borderRightWidth: '0px',
            }),
      }}
      className={`relative z-20 overflow-hidden transition-all py-2 sm:py-2.5 ${
        isFloatingRow
          ? `max-w-5xl mx-auto w-full ${rowRadiusDef.className} ${
              isTransparentRow
                ? ''
                : 'shadow-[0_8px_24px_rgba(15,23,42,0.10)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.45)]'
            }`
          : 'w-full'
      } ${!isFloatingRow ? className : ''}`}
    >
      {pirateTextureStyle && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={pirateTextureStyle}
        />
      )}
      {marbleBevelStyle && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={marbleBevelStyle}
        />
      )}
      <div
        className={`relative z-10 ${
          isFloatingRow
            ? isPillContainer
              ? 'px-4 sm:px-7'
              : 'px-3 sm:px-5'
            : 'max-w-5xl mx-auto px-2.5 sm:px-5'
        }`}
      >
        {subcategoriesTitle.trim() && (
          <h2 className="sr-only">
            {subcategoriesTitle}{' '}
            {showCategorySubtitle && subcategoriesSubtitle
              ? subcategoriesSubtitle
              : ''}
          </h2>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => scrollSubCarousel('left')}
            disabled={!subScrollState.left}
            aria-label="Desplazar subcategorías a la izquierda"
            className={`hidden md:flex shrink-0 w-8 h-8 ${buttonRadiusClass} bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-100 hover:bg-[#4BA2B6] hover:border-[#4BA2B6] hover:text-white disabled:bg-slate-100 disabled:dark:bg-slate-800 disabled:border-slate-200 disabled:dark:border-slate-700 disabled:text-slate-300 disabled:dark:text-slate-600 disabled:pointer-events-none shadow-xs items-center justify-center transition-colors cursor-pointer`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="relative flex-1 min-w-0">
            {!isTransparentRow && !pirateTextureStyle && subScrollState.left && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-[var(--cat-carousel-bg)] to-transparent"
              />
            )}
            {!isTransparentRow && !pirateTextureStyle && subScrollState.right && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-gradient-to-l from-[var(--cat-carousel-bg-end)] to-transparent"
              />
            )}
            <div
              ref={subCarouselRef}
              role="listbox"
              aria-label={`Subcategorías de ${title}`}
              className="w-full flex items-start gap-2 sm:gap-3 overflow-x-auto touch-scroll-x snap-x snap-mandatory py-0.5 px-0.5"
            >
              {visibleSubcategories.map((sub) => {
                const isSelected = selectedSubcategoryId === sub.id;
                const displayImage = sub.preferIcon ? undefined : sub.image;

                return (
                  <div
                    key={sub.id}
                    className="relative shrink-0 w-[64px] sm:w-[72px] snap-start flex flex-col items-center"
                  >
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() =>
                        onSelectSubcategory?.(isSelected ? null : sub.id)
                      }
                      className={`group w-full flex flex-col items-center gap-1 text-center cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--cat-sub-active-border)] ${buttonRadiusClass} py-1 px-0.5`}
                    >
                      {(() => {
                        const shape = resolvedStyle.subItemShape || 'circle';
                        const shapeRadiusClass =
                          shape === 'squircle' ? 'rounded-xl' : 'rounded-full';
                        const shapeBorderClass =
                          shape === 'dashed-circle'
                            ? 'border-2 border-dashed'
                            : shape === 'double-ring'
                              ? isSelected
                                ? 'border-2 ring-2 ring-offset-1 ring-[var(--cat-sub-active-border)]'
                                : 'border ring-1 ring-offset-1 ring-[var(--cat-sub-border)]'
                              : isSelected
                                ? 'border-2'
                                : 'border';

                        return (
                          <div
                            className={`relative w-[50px] h-[50px] sm:w-[56px] sm:h-[56px] ${shapeRadiusClass} ${shapeBorderClass} flex items-center justify-center overflow-hidden transition-all duration-200 ${
                              isSelected
                                ? 'bg-[var(--cat-sub-active-bg)] border-[var(--cat-sub-active-border)] shadow-sm scale-[1.04]'
                                : 'bg-[var(--cat-sub-bg)] border-[var(--cat-sub-border)] shadow-xs group-hover:-translate-y-0.5 group-hover:shadow-sm group-hover:border-[var(--cat-sub-hover-border)]'
                            }`}
                            style={
                              isSelected && shape !== 'double-ring'
                                ? {
                                    boxShadow:
                                      '0 0 0 2px color-mix(in srgb, var(--cat-sub-active-border) 28%, transparent)',
                                  }
                                : undefined
                            }
                          >
                            {displayImage ? (
                              <OptimizedImage
                                src={displayImage}
                                alt={sub.label}
                                imageVariant="thumb"
                                loading="lazy"
                                width={56}
                                height={56}
                                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-108"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center p-1.5">
                                {renderSubcategoryIcon(
                                  sub.iconKey as SubcategoryIconKey,
                                  isSelected,
                                  `w-5 h-5 sm:w-6 sm:h-6 transition-colors ${
                                    isSelected
                                      ? 'text-[var(--cat-sub-active-title-color)]'
                                      : 'text-slate-600 dark:text-slate-300 group-hover:text-[var(--cat-sub-active-title-color)]'
                                  }`
                                )}
                              </div>
                            )}

                            {isSelected && (
                              <span
                                aria-hidden="true"
                                className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-[var(--cat-sub-active-border)] text-white flex items-center justify-center shadow-xs ring-1 ring-white"
                              >
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              </span>
                            )}
                          </div>
                        );
                      })()}

                      <div className="w-full flex flex-col items-center gap-0.5">
                        <span
                          className={`text-[10px] sm:text-[11px] leading-[1.15] line-clamp-1 transition-colors ${
                            isSelected
                              ? 'font-bold text-[var(--cat-sub-active-title-color)]'
                              : `font-medium text-[var(--cat-sub-title-color)] ${
                                  isTransparentRow
                                    ? 'dark:text-slate-200'
                                    : ''
                                } group-hover:text-[var(--cat-sub-active-title-color)]`
                          }`}
                        >
                          {sub.label}
                        </span>
                        <span
                          aria-hidden="true"
                          className={`h-0.5 rounded-full transition-all duration-200 ${
                            isSelected
                              ? 'w-5 bg-[var(--cat-sub-active-border)]'
                              : 'w-0 bg-transparent group-hover:w-3 group-hover:bg-[var(--cat-sub-hover-border)]'
                          }`}
                        />
                      </div>
                    </button>

                    {onSubcategoryPhotoUpload && (
                      <label
                        title={`Subir foto para ${sub.label}`}
                        className="absolute top-0 right-0.5 z-30 w-5 h-5 rounded-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-[#4BA2B6] hover:bg-[#4BA2B6] hover:text-white hover:border-[#4BA2B6] flex items-center justify-center shadow-xs cursor-pointer transition-colors"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Camera className="w-3 h-3" />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (file) {
                              onSubcategoryPhotoUpload(sub.id, file);
                            }
                          }}
                        />
                      </label>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {selectedSubcategoryId && onSelectSubcategory && (
              <button
                type="button"
                onClick={() => onSelectSubcategory(null)}
                className={`min-h-[30px] inline-flex items-center gap-1 px-3 py-1 ${buttonRadiusClass} bg-[#4BA2B6] hover:bg-[#3E8DA0] border border-[#4BA2B6] text-[10.5px] font-bold text-white shadow-xs transition-colors cursor-pointer`}
                title="Limpiar subcategoría"
              >
                <span className="hidden sm:inline">Todas</span>
                <X className="w-3 h-3" />
              </button>
            )}

            <button
              type="button"
              onClick={() => scrollSubCarousel('right')}
              disabled={!subScrollState.right}
              aria-label="Desplazar subcategorías a la derecha"
              className={`hidden md:flex w-8 h-8 ${buttonRadiusClass} bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-100 hover:bg-[#4BA2B6] hover:border-[#4BA2B6] hover:text-white disabled:bg-slate-100 disabled:dark:bg-slate-800 disabled:border-slate-200 disabled:dark:border-slate-700 disabled:text-slate-300 disabled:dark:text-slate-600 disabled:pointer-events-none shadow-xs items-center justify-center transition-colors cursor-pointer`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  if (isFloatingRow) {
    return (
      <div className={`w-full px-2.5 sm:px-4 py-2 sm:py-2.5 ${className}`}>
        {stripContent}
      </div>
    );
  }

  return stripContent;
});

export const CategoryHeroBanner: React.FC<CategoryHeroBannerProps> = React.memo(({
  categoryId = 'all',
  title,
  description,
  kicker,
  backgroundImage,
  heroSlides,
  activeSlideIndex: controlledHeroIndex,
  showHeroBanner = true,
  heroAutoplaySeconds = HERO_AUTOPLAY_SECONDS,
  heroCountdown = DEFAULT_HERO_COUNTDOWN,
  heroInactiveMode = 'hidden',
  heroReplacementGridTitle,
  heroReplacementGridSubtitle,
  heroReplacementProductIds,
  heroReplacementMaxItems,
  showFloatingCarousel = true,
  floatingSlides,
  activeFloatingSlideIndex: controlledFloatingIndex,
  showSubcategories = true,
  subcategoriesTitle = '¿Qué categoría buscás?',
  subcategoriesSubtitle,
  showCategorySubtitle = true,
  subcategories,
  selectedSubcategoryId = null,
  onSelectSubcategory,
  onSubcategoryPhotoUpload,
  styleConfig,
  showSecondaryBanners = true,
  secondaryBanners,
  products = [],
  onSelectCategory,
  onSelectProduct,
  onNavigateLink,
  scrollToCatalog,
  favoritesSet,
  onToggleFavorite,
  onAddToCart,
  onBuyNow,
  storeCardBackground,
  flashBannerPalette,
  previewViewport,
  subcategoriesPlacement = 'bottom',
  betweenHeroAndSubcategoriesSlot,
  className = '',
}) => {
  const rootRef = useRef<HTMLDivElement>(null);

  const [currentFloatingIdx, setCurrentFloatingIdx] = useState(0);
  const [isFloatingPaused, setIsFloatingPaused] = useState(false);
  const [floatingTimerResetKey, setFloatingTimerResetKey] = useState(0);

  const { canAutoplay, isInViewport, prefersReducedMotion, prefersSaveData } =
    useCarouselRuntimeGuards(rootRef);

  const isFloatingEffectivelyPaused = isFloatingPaused;

  const activeViewport = useStorefrontViewport(previewViewport);

  const resolvedStyle: CategoryBannerStyleConfig = useMemo(() => {
    const devOv =
      activeViewport === 'desktop'
        ? styleConfig?.desktopOverride?.style
        : styleConfig?.mobileOverride?.style;
    return {
      ...DEFAULT_CATEGORY_STYLE_CONFIG,
      ...(styleConfig || {}),
      ...(devOv || {}),
    };
  }, [styleConfig, activeViewport]);

  const cssVars = useMemo(
    () => buildCategoryBannerCssVars(resolvedStyle),
    [resolvedStyle]
  );

  const visibleSubcategories = useMemo(
    () => subcategories.filter((s) => s.isActive !== false),
    [subcategories]
  );

  // Banner 1 (Superior): soporta múltiples slides independientes
  const resolvedHeroSlides = useMemo<CategoryHeroSlide[]>(() => {
    if (Array.isArray(heroSlides)) {
      return heroSlides
        .map((s) => resolveCategoryHeroSlideForDevice(s, activeViewport))
        .filter((s) => s.isActive !== false);
    }
    return [
      {
        id: 'primary',
        kicker: kicker || '',
        title,
        description: description || '',
        backgroundImage: backgroundImage || '',
        isActive: true,
      },
    ];
  }, [heroSlides, activeViewport, kicker, title, description, backgroundImage]);

  // Banner 2 (Inferior / Flotante): segundo carrusel independiente (acepta imágenes o videos)
  const resolvedFloatingSlides = useMemo<CategoryFloatingSlide[]>(() => {
    if (Array.isArray(floatingSlides)) {
      return floatingSlides
        .map((s) => resolveCategoryFloatingSlideForDevice(s, activeViewport))
        .filter(
          (s) =>
            s.isActive !== false &&
            (Boolean(s.image?.trim()) || Boolean(s.videoUrl?.trim()))
        );
    }
    if (backgroundImage) {
      return [
        {
          id: 'float-default',
          image: backgroundImage,
          title,
          caption: description,
          isActive: true,
        },
      ];
    }
    return [];
  }, [floatingSlides, activeViewport, backgroundImage, title, description]);

  const [failedVideoUrls, setFailedVideoUrls] = useState<Record<string, string>>({});
  const markVideoFailed = useCallback((id: string, rawUrl?: string) => {
    const clean = (rawUrl || '').trim();
    if (!clean) return;
    setFailedVideoUrls((prev) => (prev[id] === clean ? prev : { ...prev, [id]: clean }));
  }, []);

  useEffect(() => {
    if (currentFloatingIdx >= resolvedFloatingSlides.length) {
      setCurrentFloatingIdx(Math.max(0, resolvedFloatingSlides.length - 1));
    }
  }, [resolvedFloatingSlides.length, currentFloatingIdx]);

  useEffect(() => {
    if (
      typeof controlledFloatingIndex === 'number' &&
      controlledFloatingIndex >= 0 &&
      controlledFloatingIndex < resolvedFloatingSlides.length
    ) {
      setCurrentFloatingIdx(controlledFloatingIndex);
    }
  }, [controlledFloatingIndex, resolvedFloatingSlides.length]);

  // Navegación independiente Carrusel 2 (Banner Flotante Inferior)
  const goToFloatingSlide = useCallback(
    (targetIndex: number, isManual = true) => {
      if (resolvedFloatingSlides.length === 0) return;
      const clamped =
        (targetIndex + resolvedFloatingSlides.length) %
        resolvedFloatingSlides.length;
      setCurrentFloatingIdx(clamped);
      if (isManual) {
        setFloatingTimerResetKey((k) => k + 1);
      }
    },
    [resolvedFloatingSlides.length]
  );

  const floatingSwipe = useGpuSwipeTrack({
    slideCount: resolvedFloatingSlides.length,
    currentIndex: currentFloatingIdx,
    onChangeIndex: (next) => goToFloatingSlide(next, true),
    onInteractionStart: () => setIsFloatingPaused(true),
    onInteractionEnd: () => {
      setIsFloatingPaused(false);
      setFloatingTimerResetKey((k) => k + 1);
    },
  });

  const hasVisibleHero =
    (showHeroBanner && resolvedHeroSlides.length > 0) ||
    (!showHeroBanner && heroInactiveMode === 'product-grid');
  const hasVisibleFloating =
    showFloatingCarousel && resolvedFloatingSlides.length > 0;

  const floatingSlideImages = useMemo(
    () => resolvedFloatingSlides.map((s) => s.image),
    [resolvedFloatingSlides]
  );

  useCarouselImagePreload({
    imageUrls: floatingSlideImages,
    currentIndex: currentFloatingIdx,
    enabled:
      hasVisibleFloating && isInViewport && resolvedFloatingSlides.length > 1,
    prefersSaveData,
  });

  const heroDelegateSettings = useMemo(() => {
    const categoryProducts =
      categoryId && categoryId !== 'all'
        ? products.filter((p) => p.category === categoryId)
        : products;
    const syntheticConfig: CategoryBannerConfig = {
      categoryId: categoryId || 'all',
      enabled: true,
      showHeroBanner,
      heroKicker: kicker || '',
      heroTitle: title,
      heroDescription: description || '',
      heroBackgroundImage: backgroundImage || '',
      heroSlides: resolvedHeroSlides,
      heroAutoplaySeconds,
      heroCountdown,
      heroInactiveMode,
      heroReplacementGridTitle,
      heroReplacementGridSubtitle,
      heroReplacementProductIds,
      heroReplacementMaxItems,
      showFloatingCarousel,
      floatingSlides: resolvedFloatingSlides,
      styleConfig: {
        ...resolvedStyle,
        showSecondaryBanners: showSecondaryBanners !== false,
        secondaryBanners,
      },
      showBrandFilter: true,
      showFiltersButton: true,
      showQuickFilters: true,
      quickFilters: [],
      showSubcategories,
      subcategoriesTitle,
      subcategoriesSubtitle: subcategoriesSubtitle || '',
      showCategorySubtitle,
      surfaceTheme: 'sky',
      subcategories,
    };
    return categoryConfigToHeroSettings(
      syntheticConfig,
      { id: categoryId || 'all', label: title },
      categoryProducts
    );
  }, [
    categoryId,
    products,
    showHeroBanner,
    kicker,
    title,
    description,
    backgroundImage,
    resolvedHeroSlides,
    heroAutoplaySeconds,
    heroCountdown,
    heroInactiveMode,
    heroReplacementGridTitle,
    heroReplacementGridSubtitle,
    heroReplacementProductIds,
    heroReplacementMaxItems,
    showFloatingCarousel,
    resolvedFloatingSlides,
    resolvedStyle,
    showSecondaryBanners,
    secondaryBanners,
    showSubcategories,
    subcategoriesTitle,
    subcategoriesSubtitle,
    showCategorySubtitle,
    subcategories,
  ]);

  // Rotación automática cada 5s independiente para Carrusel Banner Flotante (pausada si está oculto o pausado)
  useEffect(() => {
    if (
      !hasVisibleFloating ||
      resolvedFloatingSlides.length <= 1 ||
      isFloatingEffectivelyPaused ||
      !canAutoplay
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setCurrentFloatingIdx(
        (prev) => (prev + 1) % resolvedFloatingSlides.length
      );
    }, 5000);
    return () => window.clearInterval(timer);
  }, [
    hasVisibleFloating,
    resolvedFloatingSlides.length,
    isFloatingEffectivelyPaused,
    canAutoplay,
    floatingTimerResetKey,
  ]);

  const showSubStripHere =
    subcategoriesPlacement !== 'hidden' &&
    showSubcategories &&
    visibleSubcategories.length > 0;

  if (
    !hasVisibleHero &&
    !hasVisibleFloating &&
    !showSubStripHere &&
    !betweenHeroAndSubcategoriesSlot
  ) {
    return null;
  }

  const hasMultipleFloatingSlides = resolvedFloatingSlides.length > 1;

  return (
    <div
      ref={rootRef}
      style={{
        ...cssVars,
        fontFamily: 'var(--cat-banner-font-family)',
      }}
      className={`w-full overflow-hidden ${className}`}
    >
      {/* 1. FRANJA DE PRECATEGORÍAS (solo arriba si subcategoriesPlacement === 'top') */}
      {subcategoriesPlacement === 'top' && showSubStripHere && (
        <CategorySubcategoriesStrip
          title={title}
          showSubcategories={showSubcategories}
          subcategoriesTitle={subcategoriesTitle}
          subcategoriesSubtitle={subcategoriesSubtitle}
          showCategorySubtitle={showCategorySubtitle}
          subcategories={subcategories}
          selectedSubcategoryId={selectedSubcategoryId}
          onSelectSubcategory={onSelectSubcategory}
          onSubcategoryPhotoUpload={onSubcategoryPhotoUpload}
          styleConfig={resolvedStyle}
        />
      )}

      {/* 2. BANNER 1 (SUPERIOR): RÉPLICA EXACTA DE DISEÑO, DIMENSIONES Y FUNCIONES DEL BANNER PRINCIPAL */}
      {hasVisibleHero && (
        <div
          style={
            resolvedStyle.fontFamily !== 'sans'
              ? { fontFamily: 'var(--cat-banner-font-family)' }
              : undefined
          }
        >
          <HeroBanner
            slides={heroDelegateSettings.slides}
            showSecondaryBanners={heroDelegateSettings.showSecondaryBanners}
            secondaryBanners={heroDelegateSettings.secondaryBanners}
            autoplaySeconds={heroDelegateSettings.autoplaySeconds}
            countdown={heroDelegateSettings.countdown}
            styleConfig={heroDelegateSettings.style}
            isActive={heroDelegateSettings.isActive}
            inactiveMode={heroDelegateSettings.inactiveMode}
            replacementGridTitle={heroDelegateSettings.replacementGridTitle}
            replacementGridSubtitle={heroDelegateSettings.replacementGridSubtitle}
            replacementProductIds={heroDelegateSettings.replacementProductIds}
            replacementMaxItems={heroDelegateSettings.replacementMaxItems}
            initialSlideIndex={controlledHeroIndex}
            previewViewport={previewViewport}
            previewOnly={Boolean(previewViewport)}
            products={products}
            onSelectCategory={onSelectCategory || (() => {})}
            onSelectProduct={onSelectProduct}
            onNavigateLink={onNavigateLink}
            scrollToCatalog={scrollToCatalog}
            favoritesSet={favoritesSet}
            onToggleFavorite={onToggleFavorite}
            onAddToCart={onAddToCart}
            onBuyNow={onBuyNow}
            storeCardBackground={storeCardBackground}
            flashBannerPalette={flashBannerPalette}
          />
        </div>
      )}

      {/* 2A. FRANJA DE BENEFICIOS (entre el banner principal y la fila de precategorías) */}
      {betweenHeroAndSubcategoriesSlot}

      {/* 2B. BANNER DE SUBCATEGORÍAS DEBAJO DEL BANNER PRINCIPAL DE LA SECCIÓN */}
      {subcategoriesPlacement === 'bottom' && showSubStripHere && (
        <CategorySubcategoriesStrip
          title={title}
          showSubcategories={showSubcategories}
          subcategoriesTitle={subcategoriesTitle}
          subcategoriesSubtitle={subcategoriesSubtitle}
          showCategorySubtitle={showCategorySubtitle}
          subcategories={subcategories}
          selectedSubcategoryId={selectedSubcategoryId}
          onSelectSubcategory={onSelectSubcategory}
          onSubcategoryPhotoUpload={onSubcategoryPhotoUpload}
          styleConfig={resolvedStyle}
          className={
            hasVisibleHero && !betweenHeroAndSubcategoriesSlot ? 'mt-2' : ''
          }
        />
      )}

      {/* 3. BANNER 2 (INFERIOR / FLOTANTE): SEGUNDO CARRUSEL INDEPENDIENTE */}
      {hasVisibleFloating && (() => {
        const floatWidthMode = resolvedStyle.floatingWidthMode || 'contained';
        const floatWrapperClass =
          previewViewport === 'mobile'
            ? floatWidthMode === 'full'
              ? 'w-full px-0'
              : 'max-w-7xl mx-auto px-3'
            : floatWidthMode === 'full'
              ? 'w-full px-0'
              : floatWidthMode === 'wide'
                ? 'max-w-[1560px] mx-auto px-3 sm:px-5'
                : floatWidthMode === 'custom'
                  ? 'w-full mx-auto px-3 sm:px-4'
                  : 'max-w-7xl mx-auto px-3 sm:px-4';
        const floatWrapperStyle: React.CSSProperties | undefined =
          floatWidthMode === 'custom' &&
          typeof resolvedStyle.heroMaxWidthPx === 'number' &&
          previewViewport !== 'mobile'
            ? { maxWidth: `${resolvedStyle.heroMaxWidthPx}px` }
            : undefined;
        const customFloatHeightPx =
          typeof resolvedStyle.floatingHeightPx === 'number' &&
          resolvedStyle.floatingHeightPx > 0
            ? resolvedStyle.floatingHeightPx
            : undefined;

        return (
        <div
          style={floatWrapperStyle}
          className={`${floatWrapperClass} ${
            hasVisibleHero ? 'mt-1' : 'mt-3'
          } mb-1.5`}
        >
          <div
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') {
                setIsFloatingPaused(true);
              }
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') {
                setIsFloatingPaused(false);
              }
            }}
            onFocus={(e) => {
              try {
                if (e.target instanceof HTMLElement && e.target.matches(':focus-visible')) {
                  setIsFloatingPaused(true);
                }
              } catch {
                // Ignore unsupported selector
              }
            }}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setIsFloatingPaused(false);
              }
            }}
            onKeyDown={(e) => {
              if (!hasMultipleFloatingSlides) return;
              if (e.key === 'ArrowLeft') {
                e.preventDefault();
                goToFloatingSlide(currentFloatingIdx - 1);
              } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                goToFloatingSlide(currentFloatingIdx + 1);
              }
            }}
            className="group/floating relative rounded-[20px] overflow-hidden bg-transparent border border-white/35 dark:border-white/15"
          >
            {/* Pista GPU 60fps del Carrusel 2 */}
            <div
              {...floatingSwipe.touchHandlers}
              role="region"
              aria-roledescription="carrusel"
              aria-label={`Banner promocional flotante de ${title}`}
              style={{ transform: floatingSwipe.trackTransform }}
              className={`flex gpu-carousel-track touch-pan-y ${
                hasMultipleFloatingSlides
                  ? floatingSwipe.isDragging
                    ? 'cursor-grabbing select-none'
                    : 'cursor-grab select-none'
                  : ''
              } ${
                floatingSwipe.isDragging || prefersReducedMotion
                  ? 'transition-none'
                  : 'transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]'
              }`}
            >
              {resolvedFloatingSlides.map((slide, idx) => {
                const hasOverlayText = Boolean(
                  slide.title?.trim() || slide.caption?.trim() || slide.extra?.trim()
                );
                const floatKey = slide.id || `float-${idx}`;
                const parsedFloatVideo = parseVideoSource(slide.videoUrl);
                const cleanFloatVideoUrl = (slide.videoUrl || '').trim();
                const isVideoMode =
                  Boolean(parsedFloatVideo) &&
                  failedVideoUrls[floatKey] !== cleanFloatVideoUrl &&
                  (slide.mediaMode === 'video' ||
                    (slide.mediaMode !== 'image' && Boolean(cleanFloatVideoUrl)));

                const floatBg1 = sanitizeHexColor(slide.bgColor);
                const floatBg2 = sanitizeHexColor(slide.bgColorEnd);
                const hasCustomFloatBg = Boolean(floatBg1 || floatBg2);
                const isLightFloatBg =
                  hasCustomFloatBg && isLightOpaqueBg(floatBg1 || floatBg2);
                const floatSurfaceStyle: React.CSSProperties | undefined =
                  hasCustomFloatBg
                    ? floatBg1 && floatBg2
                      ? {
                          backgroundImage: `linear-gradient(135deg, ${floatBg1}, ${floatBg2})`,
                          backgroundColor: 'transparent',
                        }
                      : {
                          backgroundColor: floatBg1 || floatBg2,
                        }
                    : undefined;

                const floatDest = resolveBannerDestination(products, {
                  redirectType: slide.redirectType,
                  productId: slide.productId,
                  linkUrl: slide.linkUrl,
                  categoryId: slide.categoryId,
                  image: slide.image,
                  title: slide.title,
                  matchByImage: false,
                });
                const isPreviewMode = Boolean(previewViewport);

                return (
                  <div
                    key={slide.id || idx}
                    role="group"
                    aria-roledescription="diapositiva"
                    aria-label={`${idx + 1} de ${resolvedFloatingSlides.length}`}
                    aria-hidden={idx !== currentFloatingIdx}
                    style={{
                      ...(customFloatHeightPx
                        ? ({ '--cat-float-h': `${customFloatHeightPx}px` } as React.CSSProperties)
                        : {}),
                      ...floatSurfaceStyle,
                    }}
                    className={`relative w-full shrink-0 ${
                      previewViewport === 'mobile'
                        ? customFloatHeightPx
                          ? 'h-[var(--cat-float-h)]'
                          : 'h-[156px]'
                        : previewViewport === 'desktop'
                          ? customFloatHeightPx
                            ? 'h-[var(--cat-float-h)]'
                            : 'h-[232px]'
                          : customFloatHeightPx
                            ? 'h-[156px] sm:h-[var(--cat-float-h)]'
                            : 'h-[156px] sm:h-[204px] lg:h-[232px]'
                    } overflow-hidden bg-transparent`}
                  >
                    {floatDest && (
                      <a
                        data-swipe-slide="true"
                        href={floatDest.href}
                        draggable={false}
                        tabIndex={-1}
                        aria-label={
                          floatDest.type === 'product'
                            ? `${slide.title || floatDest.product.title} — Ver detalles del producto`
                            : `${slide.title || 'Banner destacado'} — Abrir enlace`
                        }
                        {...(floatDest.type === 'link' &&
                        floatDest.kind === 'external' &&
                        !isPreviewMode
                          ? { target: '_blank', rel: 'noopener noreferrer' }
                          : {})}
                        onClick={(e) => {
                          if (isPreviewMode) {
                            e.preventDefault();
                            return;
                          }
                          if (floatDest.type === 'link' && floatDest.kind === 'external') {
                            return;
                          }
                          e.preventDefault();
                          if (floatDest.type === 'product') {
                            if (onSelectProduct) {
                              onSelectProduct(floatDest.product);
                            } else if (onNavigateLink) {
                              onNavigateLink(floatDest.href);
                            }
                            return;
                          }
                          if (floatDest.type === 'category') {
                            if (onSelectCategory) {
                              onSelectCategory(floatDest.categoryId);
                            } else if (onNavigateLink) {
                              onNavigateLink(floatDest.href);
                            }
                            return;
                          }
                          onNavigateLink?.(floatDest.href);
                        }}
                        className={`absolute inset-0 z-[5] block focus:outline-hidden ${
                          isPreviewMode ? 'pointer-events-none' : 'cursor-pointer'
                        }`}
                      />
                    )}
                    {isVideoMode ? (
                      <CategoryBannerVideoLayer
                        videoUrl={slide.videoUrl}
                        posterUrl={slide.image}
                        title={slide.title || `Video destacado ${idx + 1} de ${title}`}
                        isActiveSlide={idx === currentFloatingIdx}
                        isViewportVisible={isInViewport}
                        prefersSaveData={prefersSaveData}
                        previewViewport={previewViewport}
                        cloudinaryConfig={slide.videoCloudinary}
                        responsiveAspectRatios={{
                          mobile: '16/9',
                          tablet: '3/1',
                          desktop: '4/1',
                        }}
                        onVideoError={() => markVideoFailed(floatKey, slide.videoUrl)}
                      />
                    ) : slide.image ? (
                      <OptimizedImage
                        src={slide.image}
                        alt={slide.title || `Destacado ${idx + 1} de ${title}`}
                        cloudinaryConfig={slide.videoCloudinary}
                        responsiveAspectRatios={{
                          mobile: '16/9',
                          tablet: '3/1',
                          desktop: '4/1',
                        }}
                        previewViewport={previewViewport}
                        {...getSlideImageLoadingProps(
                          idx,
                          currentFloatingIdx,
                          resolvedFloatingSlides.length,
                          prefersSaveData
                        )}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    ) : null}

                    {hasOverlayText && (
                      <>
                        <div className="absolute inset-x-0 bottom-7 sm:bottom-8 px-4 sm:px-6 pointer-events-none">
                          <div className="max-w-lg space-y-0.5">
                            {slide.caption && slide.caption.trim() && (() => {
                              const floatCaptionColor = sanitizeHexColor(slide.captionColor);
                              return (
                                <p
                                  style={floatCaptionColor ? { color: floatCaptionColor } : undefined}
                                  className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider truncate ${
                                    floatCaptionColor
                                      ? ''
                                      : isLightFloatBg
                                        ? 'text-[#0284C7]'
                                        : 'text-sky-300'
                                  }`}
                                >
                                  {slide.caption}
                                </p>
                              );
                            })()}
                            {slide.title && slide.title.trim() && (() => {
                              const floatTitleColor = sanitizeHexColor(slide.titleColor);
                              return (
                                <p
                                  style={floatTitleColor ? { color: floatTitleColor } : undefined}
                                  className={`text-sm sm:text-base font-extrabold line-clamp-1 ${
                                    floatTitleColor
                                      ? ''
                                      : isLightFloatBg
                                        ? 'text-slate-900'
                                        : 'text-white'
                                  }`}
                                >
                                  {slide.title}
                                </p>
                              );
                            })()}
                            {slide.extra && slide.extra.trim() && (() => {
                              const floatExtra = getShippingLabelStyle(slide.extraColor);
                              return (
                                <p
                                  style={floatExtra.style}
                                  className={`text-[10px] sm:text-xs font-semibold truncate ${
                                    floatExtra.isLightPill
                                      ? 'inline-block px-1.5 py-0.5 rounded-xs border font-bold'
                                      : floatExtra.style
                                        ? ''
                                        : isLightFloatBg
                                          ? 'text-slate-700'
                                          : 'text-orange-200'
                                  }`}
                                >
                                  {slide.extra}
                                </p>
                              );
                            })()}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Flechas sutiles e indicadores de puntos propios del Carrusel 2 */}
            {hasMultipleFloatingSlides && (
              <>
                <button
                  type="button"
                  onClick={() => goToFloatingSlide(currentFloatingIdx - 1)}
                  aria-label="Foto anterior del banner flotante"
                  className="hidden items-center justify-center absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full glass-btn-overlay sm:opacity-85 group-hover/floating:opacity-100 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => goToFloatingSlide(currentFloatingIdx + 1)}
                  aria-label="Foto siguiente del banner flotante"
                  className="hidden items-center justify-center absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full glass-btn-overlay sm:opacity-85 group-hover/floating:opacity-100 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>

                <div
                  className="hidden absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 items-center gap-1.5 px-2.5 py-1 rounded-full glass-carousel-dots"
                  role="tablist"
                  aria-label="Diapositivas del banner flotante"
                >
                  {resolvedFloatingSlides.map((slide, idx) => {
                    const isActiveDot = idx === currentFloatingIdx;
                    return (
                      <button
                        key={slide.id || idx}
                        type="button"
                        role="tab"
                        aria-selected={isActiveDot}
                        aria-label={`Ir a foto ${idx + 1} del banner flotante`}
                        onClick={() => goToFloatingSlide(idx)}
                        className={`relative overflow-hidden h-1.5 rounded-full transition-all cursor-pointer ${
                          isActiveDot
                            ? 'w-7 bg-white/35 shadow-xs'
                            : 'w-1.5 bg-white/55 hover:bg-white/85'
                        }`}
                      >
                        {isActiveDot &&
                          (!prefersReducedMotion ? (
                            <span
                              key={`cat-float-dot-${currentFloatingIdx}-${floatingTimerResetKey}`}
                              style={{
                                animationDuration: '5s',
                                animationPlayState:
                                  isFloatingEffectivelyPaused || !canAutoplay
                                    ? 'paused'
                                    : 'running',
                              }}
                              className="block w-full h-full rounded-full bg-white carousel-dot-progress"
                            />
                          ) : (
                            <span className="block w-full h-full rounded-full bg-white" />
                          ))}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
        );
      })()}
    </div>
  );
});
