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
  CategoryBannerFontFamily,
  CategoryBannerStyleConfig,
  CategoryBannerTitleScale,
  CategoryFloatingSlide,
  CategoryHeroSlide,
  DEFAULT_CATEGORY_STYLE_CONFIG,
} from '../config/categoryBannerConfig';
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
import { Product } from '../types';
import {
  ResolvedBannerDestination,
  resolveBannerDestination,
} from '../utils/bannerLinks';

function isLightOpaqueBg(raw?: string): boolean {
  const clean = sanitizeHexColor(raw);
  if (!clean) return false;
  const rgba = hexToRgba(clean);
  const alpha = rgba ? rgba.a : 1;
  return alpha >= 0.45 && getContrastTextColor(clean) === '#0F172A';
}

export interface CategoryHeroBannerProps {
  title: string;
  description?: string;
  kicker?: string;
  backgroundImage?: string;
  heroSlides?: CategoryHeroSlide[];
  activeSlideIndex?: number;
  showHeroBanner?: boolean;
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
  products?: Product[];
  onSelectProduct?: (product: Product) => void;
  onNavigateLink?: (href: string) => void;
  previewViewport?: 'mobile' | 'desktop';
  className?: string;
}

const FONT_TRACKING_CLASS: Record<CategoryBannerFontFamily, string> = {
  sans: 'tracking-tight',
  display: 'tracking-tight',
  impact: 'tracking-wide',
  condensed: 'tracking-normal',
  outfit: 'tracking-tight',
  syne: 'tracking-tighter',
  serif: 'tracking-normal',
  mono: 'tracking-tight',
};

const TITLE_SCALE_CLASS: Record<CategoryBannerTitleScale, string> = {
  compact: 'text-xl sm:text-2xl lg:text-3xl leading-[1.08]',
  standard: 'text-2xl sm:text-3xl lg:text-[2.35rem] leading-[1.05]',
  large: 'text-[1.7rem] sm:text-4xl lg:text-[2.85rem] leading-[1.02]',
};

const TITLE_SCALE_MOBILE_CLASS: Record<CategoryBannerTitleScale, string> = {
  compact: 'text-xl leading-[1.08]',
  standard: 'text-2xl leading-[1.05]',
  large: 'text-[1.7rem] leading-[1.02]',
};

const TITLE_SCALE_DESKTOP_CLASS: Record<CategoryBannerTitleScale, string> = {
  compact: 'text-3xl leading-[1.08]',
  standard: 'text-[2.35rem] leading-[1.05]',
  large: 'text-[2.85rem] leading-[1.02]',
};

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
      <div className="absolute inset-0 overflow-hidden bg-slate-950 select-none">
        {posterUrl && (
          <img
            src={posterUrl}
            alt={title}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover opacity-75"
          />
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSaveDataUnlocked(true);
            setIsPaused(false);
          }}
          className="absolute inset-0 z-25 flex items-center justify-center bg-slate-950/35 hover:bg-slate-950/45 transition-colors cursor-pointer"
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
      <div className="absolute inset-0 overflow-hidden bg-slate-950 pointer-events-none select-none">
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
      <div className="absolute inset-0 w-full h-full overflow-hidden bg-slate-950 pointer-events-none select-none">
        <ResponsiveBannerVideo
          src={(videoUrl || '').trim() || parsedVideo.src}
          poster={posterUrl || undefined}
          title={title}
          aspectRatio={aspectRatio}
          responsiveAspectRatios={responsiveAspectRatios}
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
          className="absolute inset-0 z-25 flex items-center justify-center bg-slate-950/35 hover:bg-slate-950/45 transition-colors cursor-pointer pointer-events-auto"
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

export const CategoryHeroBanner: React.FC<CategoryHeroBannerProps> = React.memo(({
  title,
  description,
  kicker,
  backgroundImage,
  heroSlides,
  activeSlideIndex: controlledHeroIndex,
  showHeroBanner = true,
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
  products = [],
  onSelectProduct,
  onNavigateLink,
  previewViewport,
  className = '',
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const subCarouselRef = useRef<HTMLDivElement>(null);

  const [currentHeroIdx, setCurrentHeroIdx] = useState(0);
  const [currentFloatingIdx, setCurrentFloatingIdx] = useState(0);
  const [isHeroPaused, setIsHeroPaused] = useState(false);
  const [isFloatingPaused, setIsFloatingPaused] = useState(false);
  const [heroTimerResetKey, setHeroTimerResetKey] = useState(0);
  const [floatingTimerResetKey, setFloatingTimerResetKey] = useState(0);
  const [subScrollState, setSubScrollState] = useState({ left: false, right: false });

  const { canAutoplay, isInViewport, prefersReducedMotion, prefersSaveData } =
    useCarouselRuntimeGuards(rootRef);

  const isHeroEffectivelyPaused = isHeroPaused;
  const isFloatingEffectivelyPaused = isFloatingPaused;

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

  // Banner 1 (Superior): soporta múltiples slides independientes
  const resolvedHeroSlides = useMemo<CategoryHeroSlide[]>(() => {
    if (Array.isArray(heroSlides)) {
      return heroSlides.filter((s) => s.isActive !== false);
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
  }, [heroSlides, kicker, title, description, backgroundImage]);

  // Banner 2 (Inferior / Flotante): segundo carrusel independiente (acepta imágenes o videos)
  const resolvedFloatingSlides = useMemo<CategoryFloatingSlide[]>(() => {
    if (Array.isArray(floatingSlides)) {
      return floatingSlides.filter(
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
  }, [floatingSlides, backgroundImage, title, description]);

  const [failedVideoUrls, setFailedVideoUrls] = useState<Record<string, string>>({});
  const markVideoFailed = useCallback((id: string, rawUrl?: string) => {
    const clean = (rawUrl || '').trim();
    if (!clean) return;
    setFailedVideoUrls((prev) => (prev[id] === clean ? prev : { ...prev, [id]: clean }));
  }, []);

  useEffect(() => {
    if (currentHeroIdx >= resolvedHeroSlides.length) {
      setCurrentHeroIdx(Math.max(0, resolvedHeroSlides.length - 1));
    }
  }, [resolvedHeroSlides.length, currentHeroIdx]);

  useEffect(() => {
    if (currentFloatingIdx >= resolvedFloatingSlides.length) {
      setCurrentFloatingIdx(Math.max(0, resolvedFloatingSlides.length - 1));
    }
  }, [resolvedFloatingSlides.length, currentFloatingIdx]);

  useEffect(() => {
    if (
      typeof controlledHeroIndex === 'number' &&
      controlledHeroIndex >= 0 &&
      controlledHeroIndex < resolvedHeroSlides.length
    ) {
      setCurrentHeroIdx(controlledHeroIndex);
    }
  }, [controlledHeroIndex, resolvedHeroSlides.length]);

  useEffect(() => {
    if (
      typeof controlledFloatingIndex === 'number' &&
      controlledFloatingIndex >= 0 &&
      controlledFloatingIndex < resolvedFloatingSlides.length
    ) {
      setCurrentFloatingIdx(controlledFloatingIndex);
    }
  }, [controlledFloatingIndex, resolvedFloatingSlides.length]);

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

  // Navegación independiente Carrusel 1 (Banner Superior)
  const goToHeroSlide = useCallback(
    (targetIndex: number, isManual = true) => {
      if (resolvedHeroSlides.length === 0) return;
      const clamped =
        (targetIndex + resolvedHeroSlides.length) % resolvedHeroSlides.length;
      setCurrentHeroIdx(clamped);
      if (isManual) {
        setHeroTimerResetKey((k) => k + 1);
      }
    },
    [resolvedHeroSlides.length]
  );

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

  const heroSwipe = useGpuSwipeTrack({
    slideCount: resolvedHeroSlides.length,
    currentIndex: currentHeroIdx,
    onChangeIndex: (next) => goToHeroSlide(next, true),
    onInteractionStart: () => setIsHeroPaused(true),
    onInteractionEnd: () => {
      setIsHeroPaused(false);
      setHeroTimerResetKey((k) => k + 1);
    },
  });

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

  const hasVisibleHero = showHeroBanner && resolvedHeroSlides.length > 0;
  const hasVisibleFloating =
    showFloatingCarousel && resolvedFloatingSlides.length > 0;

  const heroSlideImages = useMemo(
    () => resolvedHeroSlides.map((s) => s.backgroundImage),
    [resolvedHeroSlides]
  );
  const floatingSlideImages = useMemo(
    () => resolvedFloatingSlides.map((s) => s.image),
    [resolvedFloatingSlides]
  );

  useCarouselImagePreload({
    imageUrls: heroSlideImages,
    currentIndex: currentHeroIdx,
    enabled: hasVisibleHero && isInViewport && resolvedHeroSlides.length > 1,
    prefersSaveData,
  });

  useCarouselImagePreload({
    imageUrls: floatingSlideImages,
    currentIndex: currentFloatingIdx,
    enabled:
      hasVisibleFloating && isInViewport && resolvedFloatingSlides.length > 1,
    prefersSaveData,
  });

  // Rotación automática cada 5s independiente para Carrusel Banner Superior (pausada si está oculto o pausado)
  useEffect(() => {
    if (
      !hasVisibleHero ||
      resolvedHeroSlides.length <= 1 ||
      isHeroEffectivelyPaused ||
      !canAutoplay
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setCurrentHeroIdx((prev) => (prev + 1) % resolvedHeroSlides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [
    hasVisibleHero,
    resolvedHeroSlides.length,
    isHeroEffectivelyPaused,
    canAutoplay,
    heroTimerResetKey,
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

  if (
    !hasVisibleHero &&
    !hasVisibleFloating &&
    (!showSubcategories || visibleSubcategories.length === 0)
  ) {
    return null;
  }

  const titleTrackingClass = FONT_TRACKING_CLASS[resolvedStyle.fontFamily];
  const titleSizeClass =
    previewViewport === 'mobile'
      ? TITLE_SCALE_MOBILE_CLASS[resolvedStyle.titleScale]
      : previewViewport === 'desktop'
        ? TITLE_SCALE_DESKTOP_CLASS[resolvedStyle.titleScale]
        : TITLE_SCALE_CLASS[resolvedStyle.titleScale];

  const effectiveBorderWidth = Math.max(0, resolvedStyle.bannerBorderWidth || 0);
  const hasRadius = resolvedStyle.bannerRadius !== 'none';
  const effectiveBannerRadius = hasRadius ? 'var(--cat-banner-radius)' : '20px';

  const heroBorderInlineStyle: React.CSSProperties = (() => {
    const base: React.CSSProperties = {
      borderRadius: effectiveBannerRadius,
      borderColor: 'var(--cat-banner-border-color)',
    };
    const w = effectiveBorderWidth;
    switch (resolvedStyle.bannerBorderStyle) {
      case 'dashed':
        return {
          ...base,
          borderStyle: 'dashed',
          borderWidth: `${Math.max(1, w)}px`,
        };
      case 'dotted':
        return {
          ...base,
          borderStyle: 'dotted',
          borderWidth: `${Math.max(2, w)}px`,
        };
      case 'double':
        return {
          ...base,
          borderStyle: 'double',
          borderWidth: `${Math.max(3, w + 2)}px`,
        };
      case 'accent-left':
        return {
          ...base,
          borderStyle: 'solid',
          borderTopWidth: `${Math.min(1, w)}px`,
          borderBottomWidth: `${Math.min(1, w)}px`,
          borderRightWidth: '0px',
          borderLeftWidth: `${Math.max(5, w * 2)}px`,
        };
      case 'glow-ring':
        return {
          ...base,
          borderStyle: 'solid',
          borderWidth: `${Math.max(1, w)}px`,
          boxShadow:
            '0 0 0 3px color-mix(in srgb, var(--cat-banner-border-color) 28%, transparent), 0 12px 26px -10px color-mix(in srgb, var(--cat-banner-border-color) 45%, transparent)',
        };
      case 'offset-frame':
        return {
          ...base,
          borderStyle: 'solid',
          borderWidth: `${Math.max(1, w)}px`,
        };
      case 'solid':
      default:
        if (w <= 0) {
          return {
            borderRadius: effectiveBannerRadius,
          };
        }
        return {
          ...base,
          borderStyle: 'solid',
          borderWidth: `${w}px`,
        };
    }
  })();

  const hasMultipleHeroSlides = resolvedHeroSlides.length > 1;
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
      {/* 1. FRANJA SUPERIOR COMPACTA Y FINA DE SUBCATEGORÍAS CIRCULARES */}
      {showSubcategories && visibleSubcategories.length > 0 && (() => {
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
        return (
        <div
          style={{ background: 'var(--cat-carousel-background)' }}
          className={`relative z-20 overflow-hidden backdrop-blur-md ${
            isTransparentRow
              ? 'border-b-0'
              : marbleBevelStyle
                ? 'border-y border-white/30 dark:border-white/15 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.18)]'
                : 'border-b border-[var(--cat-carousel-border)] shadow-[0_6px_20px_-8px_rgba(15,23,42,0.12)]'
          } transition-colors py-1.5 sm:py-2`}
        >
          {pirateTextureStyle && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0"
              style={pirateTextureStyle}
            />
          )}
          {pirateTextureStyle && !marbleBevelStyle && !isTransparentRow && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-b from-white/15 via-transparent to-slate-950/10"
            />
          )}
          {marbleBevelStyle && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0"
              style={marbleBevelStyle}
            />
          )}
          <div className="relative z-10 max-w-5xl mx-auto px-2.5 sm:px-5">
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
                className="hidden md:flex shrink-0 w-7 h-7 rounded-full glass-btn-icon text-slate-600 dark:text-slate-300 hover:border-[var(--cat-sub-active-border)] hover:text-[var(--cat-sub-active-title-color)] disabled:opacity-35 disabled:pointer-events-none items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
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
                      className="relative shrink-0 w-[62px] sm:w-[70px] snap-start flex flex-col items-center"
                    >
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() =>
                          onSelectSubcategory?.(isSelected ? null : sub.id)
                        }
                        className="group w-full flex flex-col items-center gap-1 text-center cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--cat-sub-active-border)] rounded-lg py-0.5"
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
                                  : 'bg-[var(--cat-sub-bg)] border-[var(--cat-sub-border)] shadow-2xs group-hover:-translate-y-0.5 group-hover:shadow-sm group-hover:border-[var(--cat-sub-hover-border)]'
                              }`}
                              style={
                                isSelected && shape !== 'double-ring'
                                  ? {
                                      boxShadow:
                                        '0 0 0 2px color-mix(in srgb, var(--cat-sub-active-border) 24%, transparent)',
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
                                ? 'w-5 bg-[var(--cat-sub-active-border)] opacity-100'
                                : 'w-0 bg-transparent opacity-0 group-hover:w-3 group-hover:bg-[var(--cat-sub-hover-border)] group-hover:opacity-60'
                            }`}
                          />
                        </div>
                      </button>

                      {onSubcategoryPhotoUpload && (
                        <label
                          title={`Subir foto para ${sub.label}`}
                          className="absolute top-0 right-0.5 z-30 w-5 h-5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-[#0284C7] dark:text-sky-300 hover:bg-sky-50 flex items-center justify-center shadow-sm cursor-pointer transition-transform hover:scale-105"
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

              <div className="flex items-center gap-1 shrink-0">
                {selectedSubcategoryId && onSelectSubcategory && (
                  <button
                    type="button"
                    onClick={() => onSelectSubcategory(null)}
                    className="min-h-[28px] inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full glass-btn-surface text-[10px] font-semibold text-[var(--cat-sub-active-title-color)] cursor-pointer"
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
                  className="hidden md:flex w-7 h-7 rounded-full glass-btn-icon text-slate-600 dark:text-slate-300 hover:border-[var(--cat-sub-active-border)] hover:text-[var(--cat-sub-active-title-color)] disabled:opacity-35 disabled:pointer-events-none items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
        );
      })()}

      {/* 2. BANNER 1 (SUPERIOR - TARJETA REDONDEADA): CARRUSEL INDEPENDIENTE */}
      {hasVisibleHero && (
        <div className="max-w-7xl mx-auto px-3 sm:px-4 pt-3">
          <div
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') {
                setIsHeroPaused(true);
              }
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') {
                setIsHeroPaused(false);
              }
            }}
            onFocus={(e) => {
              try {
                if (e.target instanceof HTMLElement && e.target.matches(':focus-visible')) {
                  setIsHeroPaused(true);
                }
              } catch {
                // Ignore unsupported selector
              }
            }}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setIsHeroPaused(false);
              }
            }}
            onKeyDown={(e) => {
              if (!hasMultipleHeroSlides) return;
              if (e.key === 'ArrowLeft') {
                e.preventDefault();
                goToHeroSlide(currentHeroIdx - 1);
              } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                goToHeroSlide(currentHeroIdx + 1);
              }
            }}
            className="group/hero relative w-full rounded-[20px] overflow-hidden bg-[var(--cat-banner-bg)] border border-white/35 dark:border-white/15 ring-1 ring-inset ring-white/25 dark:ring-white/12 shadow-[0_16px_38px_-10px_rgba(15,23,42,0.28),0_4px_12px_-4px_rgba(2,132,199,0.16)] transition-all duration-300"
            style={heroBorderInlineStyle}
          >
            {resolvedStyle.bannerBorderStyle === 'offset-frame' && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-2.5 sm:inset-3.5 z-20 border border-dashed"
                style={{
                  borderColor:
                    'color-mix(in srgb, var(--cat-banner-border-color) 75%, white 25%)',
                  borderRadius: hasRadius
                    ? 'max(0px, calc(var(--cat-banner-radius) - 8px))'
                    : '12px',
                }}
              />
            )}

            {/* Pista GPU 60fps del Carrusel 1 */}
            <div
              {...heroSwipe.touchHandlers}
              role="region"
              aria-roledescription="carrusel"
              aria-label={`Banner principal de ${title}`}
              style={{ transform: heroSwipe.trackTransform }}
              className={`flex gpu-carousel-track touch-pan-y ${
                hasMultipleHeroSlides
                  ? heroSwipe.isDragging
                    ? 'cursor-grabbing select-none'
                    : 'cursor-grab select-none'
                  : ''
              } ${
                heroSwipe.isDragging || prefersReducedMotion
                  ? 'transition-none'
                  : 'transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]'
              }`}
            >
              {resolvedHeroSlides.map((slide, idx) => {
                const hasText = Boolean(
                  slide.kicker?.trim() ||
                    slide.title?.trim() ||
                    slide.description?.trim() ||
                    slide.extra?.trim()
                );
                const slideKey = slide.id || `hero-${idx}`;
                const parsedHeroVideo = parseVideoSource(slide.videoUrl);
                const cleanHeroVideoUrl = (slide.videoUrl || '').trim();
                const isVideoMode =
                  Boolean(parsedHeroVideo) &&
                  failedVideoUrls[slideKey] !== cleanHeroVideoUrl &&
                  (slide.mediaMode === 'video' ||
                    (slide.mediaMode !== 'image' && Boolean(cleanHeroVideoUrl)));

                const slideBg1 = sanitizeHexColor(slide.bgColor);
                const slideBg2 = sanitizeHexColor(slide.bgColorEnd);
                const hasCustomHeroSlideBg = Boolean(slideBg1 || slideBg2);
                const heroSlideScrimColor = slideBg1 || slideBg2;
                const heroSlideBgCss =
                  slideBg1 && slideBg2
                    ? `linear-gradient(135deg, ${slideBg1}, ${slideBg2})`
                    : slideBg1 || slideBg2;
                const isLightHeroSlideBg =
                  hasCustomHeroSlideBg && isLightOpaqueBg(slideBg1 || slideBg2);
                const heroSlideInlineStyle: React.CSSProperties | undefined =
                  hasCustomHeroSlideBg
                    ? ({
                        '--cat-banner-bg': heroSlideScrimColor,
                        '--cat-banner-scrim': heroSlideScrimColor,
                        ...(isLightHeroSlideBg
                          ? {
                              '--cat-banner-title-color': '#0F172A',
                              '--cat-banner-desc-color': '#334155',
                              '--cat-banner-kicker-color': '#0284C7',
                            }
                          : {}),
                        background: heroSlideBgCss,
                      } as React.CSSProperties)
                    : undefined;

                const heroSlideDest = resolveBannerDestination(products, {
                  productId: slide.productId,
                  linkUrl: slide.linkUrl,
                  image: slide.backgroundImage,
                  title: slide.title,
                  matchByImage: true,
                });
                const isPreviewMode = Boolean(previewViewport);

                const handleCategoryBannerNav = (
                  e: React.MouseEvent,
                  dest: ResolvedBannerDestination | null
                ) => {
                  if (isPreviewMode || !dest) {
                    e.preventDefault();
                    return;
                  }
                  if (dest.type === 'link' && dest.kind === 'external') {
                    return;
                  }
                  e.preventDefault();
                  if (dest.type === 'product') {
                    if (onSelectProduct) {
                      onSelectProduct(dest.product);
                    } else if (onNavigateLink) {
                      onNavigateLink(dest.href);
                    }
                    return;
                  }
                  if (onNavigateLink) {
                    onNavigateLink(dest.href);
                  }
                };

                return (
                  <div
                    key={slide.id || idx}
                    role="group"
                    aria-roledescription="diapositiva"
                    aria-label={`${idx + 1} de ${resolvedHeroSlides.length}`}
                    aria-hidden={idx !== currentHeroIdx}
                    style={heroSlideInlineStyle}
                    className={`relative w-full shrink-0 ${
                      previewViewport === 'mobile'
                        ? 'aspect-[16/9] min-h-[156px]'
                        : previewViewport === 'desktop'
                          ? 'aspect-[4/1] min-h-[232px]'
                          : 'aspect-[16/9] sm:aspect-[8/3] lg:aspect-[4/1] min-h-[156px] sm:min-h-[204px] lg:min-h-[232px]'
                    } flex items-center overflow-hidden ${
                      hasCustomHeroSlideBg ? '' : 'bg-[var(--cat-banner-bg)]'
                    }`}
                  >
                    {heroSlideDest && (
                      <a
                        data-swipe-slide="true"
                        href={heroSlideDest.href}
                        draggable={false}
                        tabIndex={-1}
                        aria-label={
                          heroSlideDest.type === 'product'
                            ? `${slide.title || heroSlideDest.product.title} — Ver detalles del producto`
                            : `${slide.title || title} — Abrir enlace`
                        }
                        {...(heroSlideDest.type === 'link' &&
                        heroSlideDest.kind === 'external' &&
                        !isPreviewMode
                          ? { target: '_blank', rel: 'noopener noreferrer' }
                          : {})}
                        onClick={(e) => handleCategoryBannerNav(e, heroSlideDest)}
                        className={`absolute inset-0 z-[5] block focus:outline-hidden ${
                          isPreviewMode ? 'pointer-events-none' : 'cursor-pointer'
                        }`}
                      />
                    )}
                    {isVideoMode || slide.backgroundImage ? (
                      <>
                        {isVideoMode ? (
                          <CategoryBannerVideoLayer
                            videoUrl={slide.videoUrl}
                            posterUrl={slide.backgroundImage}
                            title={slide.title || `${title} · Slide ${idx + 1}`}
                            isActiveSlide={idx === currentHeroIdx}
                            isViewportVisible={isInViewport}
                            prefersSaveData={prefersSaveData}
                            previewViewport={previewViewport}
                            responsiveAspectRatios={{
                              mobile: '16/9',
                              tablet: '8/3',
                              desktop: '4/1',
                            }}
                            onVideoError={() => markVideoFailed(slideKey, slide.videoUrl)}
                          />
                        ) : (
                          <div className="absolute inset-0 pointer-events-none select-none">
                            <OptimizedImage
                              src={slide.backgroundImage}
                              alt={slide.title || `${title} · Slide ${idx + 1}`}
                              {...getSlideImageLoadingProps(
                                idx,
                                currentHeroIdx,
                                resolvedHeroSlides.length,
                                prefersSaveData
                              )}
                              className="w-full h-full object-cover object-center sm:object-right scale-[1.02] transition-transform duration-700"
                            />
                          </div>
                        )}
                        {hasText && (
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 pointer-events-none transition-opacity duration-150"
                            style={{
                              opacity: 'var(--cat-banner-overlay-opacity)',
                            }}
                          >
                            {resolvedStyle.heroDesignStyle === 'curved-split' && (
                              <>
                                <div
                                  className="absolute inset-0"
                                  style={{
                                    background:
                                      'linear-gradient(96deg, var(--cat-banner-scrim) 0%, var(--cat-banner-scrim) 44%, color-mix(in srgb, var(--cat-banner-scrim) 82%, transparent) 64%, color-mix(in srgb, var(--cat-banner-scrim) 22%, transparent) 100%)',
                                  }}
                                />
                                <div
                                  className="hidden sm:block absolute -left-[12%] -top-[28%] w-[64%] h-[156%] rounded-[50%] pointer-events-none"
                                  style={{ background: 'var(--cat-banner-scrim)' }}
                                />
                                <div
                                  className="sm:hidden absolute -left-[18%] -top-[24%] w-[78%] h-[148%] rounded-[50%] pointer-events-none"
                                  style={{ background: 'var(--cat-banner-scrim)' }}
                                />
                              </>
                            )}

                            {resolvedStyle.heroDesignStyle === 'linear-fade' && (
                              <div
                                className="absolute inset-0"
                                style={{
                                  background:
                                    'linear-gradient(92deg, var(--cat-banner-scrim) 0%, color-mix(in srgb, var(--cat-banner-scrim) 92%, transparent) 38%, color-mix(in srgb, var(--cat-banner-scrim) 48%, transparent) 70%, transparent 100%)',
                                }}
                              />
                            )}

                            {resolvedStyle.heroDesignStyle ===
                              'angled-diagonal' && (
                              <>
                                <div
                                  className="hidden sm:block absolute inset-0"
                                  style={{
                                    background: 'var(--cat-banner-scrim)',
                                    clipPath:
                                      'polygon(0 0, 62% 0, 46% 100%, 0 100%)',
                                  }}
                                />
                                <div
                                  className="sm:hidden absolute inset-0"
                                  style={{
                                    background: 'var(--cat-banner-scrim)',
                                    clipPath:
                                      'polygon(0 0, 78% 0, 60% 100%, 0 100%)',
                                  }}
                                />
                                <div
                                  className="absolute inset-0"
                                  style={{
                                    background:
                                      'linear-gradient(95deg, color-mix(in srgb, var(--cat-banner-scrim) 45%, transparent) 45%, transparent 82%)',
                                  }}
                                />
                              </>
                            )}

                            {resolvedStyle.heroDesignStyle ===
                              'bottom-vignette' && (
                              <div
                                className="absolute inset-0"
                                style={{
                                  background:
                                    'linear-gradient(0deg, var(--cat-banner-scrim) 0%, color-mix(in srgb, var(--cat-banner-scrim) 84%, transparent) 46%, color-mix(in srgb, var(--cat-banner-scrim) 24%, transparent) 82%, transparent 100%)',
                                }}
                              />
                            )}

                            {resolvedStyle.heroDesignStyle === 'full-tint' && (
                              <div
                                className="absolute inset-0"
                                style={{ background: 'var(--cat-banner-scrim)' }}
                              />
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      <div
                        className="absolute inset-0 pointer-events-none transition-opacity duration-150"
                        style={{
                          opacity: 'var(--cat-banner-overlay-opacity)',
                          background:
                            resolvedStyle.heroDesignStyle === 'bottom-vignette'
                              ? 'linear-gradient(0deg, var(--cat-banner-scrim) 0%, var(--cat-banner-bg) 100%)'
                              : resolvedStyle.heroDesignStyle === 'linear-fade'
                              ? 'linear-gradient(95deg, var(--cat-banner-scrim) 0%, var(--cat-banner-bg) 100%)'
                              : 'radial-gradient(circle at 85% 30%, color-mix(in srgb, var(--cat-banner-scrim) 65%, #ffffff 10%) 0%, var(--cat-banner-bg) 70%)',
                        }}
                      />
                    )}

                    {hasText && (
                      <div
                        className={`relative z-10 pointer-events-none w-full max-w-7xl mx-auto ${
                          previewViewport === 'mobile'
                            ? hasMultipleHeroSlides
                              ? 'px-11 pt-5 pb-8'
                              : 'px-4 py-6'
                            : previewViewport === 'desktop'
                              ? hasMultipleHeroSlides
                                ? 'px-16 pt-7 pb-10'
                                : 'px-8 py-8'
                              : hasMultipleHeroSlides
                                ? 'px-11 sm:px-14 lg:px-16 pt-5 pb-8 sm:pt-7 sm:pb-10'
                                : 'px-4 sm:px-6 lg:px-8 py-6 sm:py-8'
                        }`}
                      >
                        <div
                          className={`${
                            previewViewport === 'mobile'
                              ? 'max-w-[90%] space-y-1.5'
                              : previewViewport === 'desktop'
                                ? 'max-w-[54%] space-y-2'
                                : 'max-w-[90%] sm:max-w-[62%] lg:max-w-[54%] space-y-1.5 sm:space-y-2'
                          } ${
                            resolvedStyle.bannerScrimOpacity < 0.45
                              ? 'drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)]'
                              : ''
                          }`}
                        >
                          {slide.kicker && slide.kicker.trim() && (() => {
                            const slideKickerColor = sanitizeHexColor(slide.kickerColor);
                            return (
                              <p
                                style={slideKickerColor ? { color: slideKickerColor } : undefined}
                                className={`text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.14em] drop-shadow-2xs ${
                                  slideKickerColor ? '' : 'text-[var(--cat-banner-kicker-color)]'
                                }`}
                              >
                                {slide.kicker}
                              </p>
                            );
                          })()}

                          {slide.title &&
                            slide.title.trim() && (() => {
                              const slideTitleColor = sanitizeHexColor(slide.titleColor);
                              const cls = `${titleSizeClass} ${titleTrackingClass} font-black uppercase text-balance drop-shadow-xs ${
                                slideTitleColor ? '' : 'text-[var(--cat-banner-title-color)]'
                              }`;
                              return idx === 0 ? (
                                <h1
                                  style={slideTitleColor ? { color: slideTitleColor } : undefined}
                                  className={cls}
                                >
                                  {slide.title}
                                </h1>
                              ) : (
                                <h2
                                  style={slideTitleColor ? { color: slideTitleColor } : undefined}
                                  className={cls}
                                >
                                  {slide.title}
                                </h2>
                              );
                            })()}

                          {slide.description && slide.description.trim() && (() => {
                            const slideDescColor = sanitizeHexColor(slide.descriptionColor);
                            return (
                              <p
                                style={slideDescColor ? { color: slideDescColor } : undefined}
                                className={`text-xs sm:text-sm font-normal leading-relaxed max-w-xl line-clamp-2 sm:line-clamp-3 ${
                                  slideDescColor ? '' : 'text-[var(--cat-banner-desc-color)]'
                                }`}
                              >
                                {slide.description}
                              </p>
                            );
                          })()}

                          {slide.extra && slide.extra.trim() && (() => {
                            const customExtra = getShippingLabelStyle(slide.extraColor);
                            return (
                              <p
                                style={customExtra.style}
                                className={`text-[10px] sm:text-xs font-semibold line-clamp-1 ${
                                  customExtra.isLightPill
                                    ? 'inline-block px-2 py-0.5 rounded-xs border font-bold'
                                    : customExtra.style
                                      ? ''
                                      : 'text-orange-200'
                                }`}
                              >
                                {slide.extra}
                              </p>
                            );
                          })()}

                          {heroSlideDest && (slide.ctaText?.trim() || heroSlideDest.type === 'product') && (
                            <div className="pt-0.5 pointer-events-auto relative z-20">
                              <a
                                href={heroSlideDest.href}
                                draggable={false}
                                tabIndex={idx === currentHeroIdx ? 0 : -1}
                                {...(heroSlideDest.type === 'link' &&
                                heroSlideDest.kind === 'external' &&
                                !isPreviewMode
                                  ? { target: '_blank', rel: 'noopener noreferrer' }
                                  : {})}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleCategoryBannerNav(e, heroSlideDest);
                                }}
                                className={`inline-flex items-center gap-1.5 min-h-[28px] sm:min-h-[32px] px-3 py-1 rounded-xl text-[11px] sm:text-xs font-bold no-underline cursor-pointer ${
                                  isLightHeroSlideBg
                                    ? 'glass-btn-dark'
                                    : 'glass-btn-hero-light'
                                }`}
                              >
                                <span>{slide.ctaText?.trim() || 'Ver producto'}</span>
                                <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                              </a>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Flechas sutiles e indicadores de puntos propios del Carrusel 1 */}
            {hasMultipleHeroSlides && (
              <>
                <button
                  type="button"
                  onClick={() => goToHeroSlide(currentHeroIdx - 1)}
                  aria-label="Slide anterior del banner principal"
                  className="flex items-center justify-center absolute left-2 sm:left-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full glass-btn-overlay sm:opacity-80 group-hover/hero:opacity-100 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => goToHeroSlide(currentHeroIdx + 1)}
                  aria-label="Slide siguiente del banner principal"
                  className="flex items-center justify-center absolute right-2 sm:right-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full glass-btn-overlay sm:opacity-80 group-hover/hero:opacity-100 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>

                <div
                  className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full glass-carousel-dots"
                  role="tablist"
                  aria-label="Diapositivas del banner principal"
                >
                  {resolvedHeroSlides.map((slide, idx) => {
                    const isActiveDot = idx === currentHeroIdx;
                    return (
                      <button
                        key={slide.id || idx}
                        type="button"
                        role="tab"
                        aria-selected={isActiveDot}
                        aria-label={`Ir al slide ${idx + 1} del banner principal`}
                        onClick={() => goToHeroSlide(idx)}
                        className={`relative overflow-hidden h-1.5 rounded-full transition-all cursor-pointer ${
                          isActiveDot
                            ? 'w-7 bg-white/35 shadow-xs'
                            : 'w-1.5 bg-white/55 hover:bg-white/85'
                        }`}
                      >
                        {isActiveDot &&
                          (!prefersReducedMotion ? (
                            <span
                              key={`cat-hero-dot-${currentHeroIdx}-${heroTimerResetKey}`}
                              style={{
                                animationDuration: '5s',
                                animationPlayState:
                                  isHeroEffectivelyPaused || !canAutoplay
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
      )}

      {/* 3. BANNER 2 (INFERIOR / FLOTANTE): SEGUNDO CARRUSEL INDEPENDIENTE */}
      {hasVisibleFloating && (
        <div
          className={`max-w-7xl mx-auto px-3 sm:px-4 ${
            hasVisibleHero ? 'mt-[15px]' : 'mt-3'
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
            className="group/floating relative rounded-[20px] overflow-hidden bg-slate-900 border border-white/35 dark:border-white/15 ring-1 ring-inset ring-white/25 dark:ring-white/12 shadow-[0_16px_38px_-10px_rgba(15,23,42,0.28),0_4px_12px_-4px_rgba(2,132,199,0.16)]"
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
                  productId: slide.productId,
                  linkUrl: slide.linkUrl,
                  image: slide.image,
                  title: slide.title,
                  matchByImage: true,
                });
                const isPreviewMode = Boolean(previewViewport);

                return (
                  <div
                    key={slide.id || idx}
                    role="group"
                    aria-roledescription="diapositiva"
                    aria-label={`${idx + 1} de ${resolvedFloatingSlides.length}`}
                    aria-hidden={idx !== currentFloatingIdx}
                    style={floatSurfaceStyle}
                    className={`relative w-full shrink-0 ${
                      previewViewport === 'mobile'
                        ? 'h-[156px]'
                        : previewViewport === 'desktop'
                          ? 'h-[232px]'
                          : 'h-[156px] sm:h-[204px] lg:h-[232px]'
                    } overflow-hidden ${hasCustomFloatBg ? '' : 'bg-slate-900'}`}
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
                        onVideoError={() => markVideoFailed(floatKey, slide.videoUrl)}
                      />
                    ) : slide.image ? (
                      <OptimizedImage
                        src={slide.image}
                        alt={slide.title || `Destacado ${idx + 1} de ${title}`}
                        {...getSlideImageLoadingProps(
                          idx,
                          currentFloatingIdx,
                          resolvedFloatingSlides.length,
                          prefersSaveData
                        )}
                        loading="lazy"
                        className="w-full h-full object-cover object-center transition-transform duration-500"
                      />
                    ) : null}

                    {hasCustomFloatBg && (isVideoMode || slide.image) && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background: `linear-gradient(to top, ${floatBg1 || floatBg2} 0%, color-mix(in srgb, ${floatBg2 || floatBg1} 45%, transparent) 55%, color-mix(in srgb, ${floatBg1 || floatBg2} 15%, transparent) 100%)`,
                        }}
                      />
                    )}

                    {hasOverlayText && (
                      <>
                        {!hasCustomFloatBg && (
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent pointer-events-none"
                          />
                        )}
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
                                        : 'text-sky-300 drop-shadow-xs'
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
                                        : 'text-white drop-shadow-sm'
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
                  className="flex items-center justify-center absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full glass-btn-overlay sm:opacity-85 group-hover/floating:opacity-100 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => goToFloatingSlide(currentFloatingIdx + 1)}
                  aria-label="Foto siguiente del banner flotante"
                  className="flex items-center justify-center absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full glass-btn-overlay sm:opacity-85 group-hover/floating:opacity-100 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>

                <div
                  className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full glass-carousel-dots"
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
      )}
    </div>
  );
});
