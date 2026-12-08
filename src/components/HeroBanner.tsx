import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Clock,
  Play,
  Volume2,
  VolumeX,
  Zap,
  Sparkles,
  EyeOff,
} from 'lucide-react';
import {
  DEFAULT_HERO_COUNTDOWN,
  DEFAULT_HERO_SLIDES,
  DEFAULT_HERO_STYLE_CONFIG,
  HERO_AUTOPLAY_SECONDS,
  HERO_NO_BACKGROUND_VALUE,
  HeroBannerStyleConfig,
  HeroDesignStyle,
  HeroInactiveMode,
  HeroPromoCountdownConfig,
  HeroShapePreset,
  HeroSizePreset,
  HeroSlideConfig,
  HeroWidthMode,
  normalizeHeroStyleConfig,
} from '../config/heroBannerConfig';
import { Product, ProductCardBackgroundConfig } from '../types';
import { FlashBannerResolvedPalette } from '../config/productCardCustomization';
import { ProductCard } from './ProductCard';
import {
  ResolvedBannerDestination,
  resolveBannerDestination,
} from '../utils/bannerLinks';
import { CountdownTimer } from './CountdownTimer';
import { OptimizedImage } from './OptimizedImage';
import { parseVideoSource } from './PromoBannerGrid';
import {
  ResponsiveBannerVideo,
  ResponsiveVideoAspectMap,
} from './ResponsiveBannerVideo';
import {
  useCarouselRuntimeGuards,
  useGpuSwipeTrack,
  useSharedNowMs,
} from '../utils/usePerformanceTimers';
import {
  getSlideImageLoadingProps,
  useCarouselImagePreload,
} from '../hooks/useCarouselImagePreload';
import { FlashTimerColorId, resolveFlashTimerTheme } from '../utils/timerTheme';
import {
  getContrastTextColor,
  getShippingLabelStyle,
  getSolidBadgeStyle,
  hexToRgba,
  sanitizeHexColor,
  toColorWithOpacity,
} from '../utils/badgeColors';

const pad2 = (n: number) => String(Math.max(0, n)).padStart(2, '0');

function isLightOpaqueColor(raw?: string): boolean {
  const clean = sanitizeHexColor(raw);
  if (!clean) return false;
  const rgba = hexToRgba(clean);
  const alpha = rgba ? rgba.a : 1;
  return alpha >= 0.45 && getContrastTextColor(clean) === '#0F172A';
}

function extractGradientHexColors(bgGradient?: string): {
  from: string;
  via: string;
  to: string;
} {
  const defaults = { from: '#0369A1', via: '#0284C7', to: '#EA580C' };
  if (!bgGradient || bgGradient === HERO_NO_BACKGROUND_VALUE) return defaults;
  const matches = bgGradient.match(/#[0-9A-Fa-f]{3,8}/g);
  if (!matches || matches.length === 0) return defaults;
  const from = matches[0];
  const via = matches[1] || matches[0];
  const to = matches[2] || matches[1] || matches[0];
  return { from, via, to };
}

function resolveSlideColors(slide?: HeroSlideConfig): {
  from: string;
  via: string;
  to: string;
  hasCustomBg: boolean;
} {
  const base = extractGradientHexColors(slide?.bgGradient);
  const c1 = sanitizeHexColor(slide?.bgColor);
  const c2 = sanitizeHexColor(slide?.bgColorEnd);
  if (!c1 && !c2) {
    return { ...base, hasCustomBg: false };
  }
  const from = c1 || c2!;
  const to = c2 || c1!;
  const via = c1 && c2 ? c1 : from;
  return { from, via, to, hasCustomBg: true };
}

function getWidthWrapperClass(
  widthMode: HeroWidthMode,
  previewViewport?: 'mobile' | 'desktop'
): string {
  if (widthMode === 'none') {
    return previewViewport === 'mobile' ? 'w-full pt-2 mb-4' : 'w-full pt-3 mb-6';
  }
  if (previewViewport === 'mobile') {
    return widthMode === 'full' ? 'w-full px-0 pt-0 mb-4' : 'max-w-7xl mx-auto px-3 pt-3 mb-4';
  }
  switch (widthMode) {
    case 'wide':
      return 'max-w-[1560px] mx-auto px-3 sm:px-5 pt-3 mb-6';
    case 'full':
      return 'w-full px-0 pt-0 mb-6';
    case 'contained':
    default:
      return 'max-w-7xl mx-auto px-3 sm:px-4 pt-3 mb-6';
  }
}

function getHeroSizeAspectConfig(
  previewViewport?: 'mobile' | 'desktop'
): {
  aspectClass: string;
  responsiveAspectRatios: ResponsiveVideoAspectMap;
} {
  if (previewViewport === 'mobile') {
    return {
      aspectClass: 'aspect-video',
      responsiveAspectRatios: { mobile: '16/9', tablet: '16/9', desktop: '16/9' },
    };
  }
  if (previewViewport === 'desktop') {
    return {
      aspectClass: 'aspect-[32/9]',
      responsiveAspectRatios: { mobile: '16/9', tablet: '16/9', desktop: '32/9' },
    };
  }
  return {
    aspectClass: 'aspect-video lg:aspect-[32/9]',
    responsiveAspectRatios: { mobile: '16/9', tablet: '16/9', desktop: '32/9' },
  };
}

function getTitleSizeClass(
  sizePreset: HeroSizePreset,
  previewViewport?: 'mobile' | 'desktop'
): string {
  if (sizePreset === 'compact') {
    if (previewViewport === 'mobile') return 'text-base leading-[1.08]';
    if (previewViewport === 'desktop') return 'text-xl leading-[1.05]';
    return 'text-base sm:text-xl lg:text-xl leading-[1.05]';
  }
  if (sizePreset === 'expanded' || sizePreset === 'cinematic') {
    if (previewViewport === 'mobile') return 'text-xl leading-[1.04]';
    if (previewViewport === 'desktop') return 'text-[2rem] leading-[1.02]';
    return 'text-xl sm:text-3xl lg:text-[2rem] leading-[1.03]';
  }
  if (previewViewport === 'mobile') return 'text-[17px] leading-[1.06]';
  if (previewViewport === 'desktop') return 'text-[1.65rem] leading-[1.04]';
  return 'text-[17px] sm:text-2xl lg:text-[1.65rem] leading-[1.04]';
}

function getShapeClasses(
  shapePreset: HeroShapePreset,
  widthMode: HeroWidthMode,
  isActiveNoBg: boolean
): {
  outerShadowStyle?: React.CSSProperties;
  containerRadiusClass: string;
  containerClipStyle?: React.CSSProperties;
  borderClass: string;
} {
  if (shapePreset === 'none') {
    return {
      containerRadiusClass: 'rounded-none',
      borderClass: '',
    };
  }

  if (shapePreset === 'chamfer-tech') {
    return {
      outerShadowStyle: {
        filter: 'drop-shadow(0 12px 24px rgba(15, 23, 42, 0.22))',
      },
      containerRadiusClass: 'rounded-none',
      containerClipStyle: {
        clipPath:
          'polygon(22px 0, 100% 0, 100% calc(100% - 22px), calc(100% - 22px) 100%, 0 100%, 0 22px)',
      },
      borderClass: '',
    };
  }

  if (shapePreset === 'sharp-editorial') {
    return {
      containerRadiusClass: 'rounded-none',
      borderClass:
        widthMode === 'full'
          ? 'border-b border-slate-200/80 dark:border-slate-700/80 shadow-[0_10px_24px_-8px_rgba(15,23,42,0.2)]'
          : 'border border-slate-200/80 dark:border-slate-700/80 shadow-[0_12px_28px_-8px_rgba(15,23,42,0.24)]',
    };
  }

  if (shapePreset === 'pill-organic') {
    return {
      containerRadiusClass: 'rounded-[28px] sm:rounded-[38px]',
      borderClass:
        'border border-slate-200/80 dark:border-slate-700/80 shadow-[0_14px_32px_-8px_rgba(15,23,42,0.26)]',
    };
  }

  if (shapePreset === 'asymmetric-wave') {
    return {
      containerRadiusClass:
        'rounded-tl-[38px] rounded-tr-[10px] rounded-br-[38px] rounded-bl-[10px]',
      borderClass:
        'border border-slate-200/80 dark:border-slate-700/80 shadow-[0_14px_30px_-8px_rgba(15,23,42,0.24)]',
    };
  }

  if (shapePreset === 'framed-floating') {
    return {
      containerRadiusClass: 'rounded-[24px]',
      borderClass: isActiveNoBg
        ? 'border-2 border-slate-300/90 dark:border-slate-700 shadow-[0_16px_36px_-10px_rgba(15,23,42,0.22)] ring-1 ring-slate-200/60 dark:ring-slate-700/60'
        : 'border border-white/30 shadow-[0_16px_36px_-10px_rgba(15,23,42,0.34)] ring-1 ring-white/20',
    };
  }

  return {
    containerRadiusClass:
      widthMode === 'full' ? 'rounded-none sm:rounded-[20px]' : 'rounded-[20px]',
    borderClass:
      'border border-slate-200/80 dark:border-slate-700/80 shadow-[0_12px_28px_-8px_rgba(15,23,42,0.24),0_4px_12px_-4px_rgba(15,23,42,0.12)]',
  };
}

const HeroSlideTimerBadge: React.FC<{
  expiresAt?: string;
  timerHours?: number;
  label?: string;
  timerColor?: FlashTimerColorId;
  timerOpacity?: number;
  cleanStyle?: boolean;
  isActiveSlide?: boolean;
}> = ({
  expiresAt,
  timerHours,
  label,
  timerColor,
  timerOpacity,
  cleanStyle = false,
  isActiveSlide = true,
}) => {
  const anchoredHoursTargetMs = useMemo(() => {
    if (typeof timerHours === 'number' && timerHours > 0) {
      return Date.now() + timerHours * 3600_000;
    }
    return null;
  }, [timerHours]);

  const nowMs = useSharedNowMs(isActiveSlide);

  const timeLeft = useMemo(() => {
    let targetMs: number | null = null;
    if (expiresAt) {
      const parsed = new Date(expiresAt).getTime();
      if (Number.isFinite(parsed)) targetMs = parsed;
    }
    if (targetMs === null && anchoredHoursTargetMs !== null) {
      targetMs = anchoredHoursTargetMs;
    }
    if (targetMs === null) {
      targetMs = nowMs + 24 * 3600_000;
    }
    const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
    const hours = Math.min(999, Math.floor(diffSec / 3600));
    const minutes = Math.floor((diffSec % 3600) / 60);
    const seconds = diffSec % 60;
    return { hours, minutes, seconds };
  }, [expiresAt, anchoredHoursTargetMs, nowMs]);

  const timerTheme = resolveFlashTimerTheme(
    timerColor,
    cleanStyle ? 'clean' : 'amber'
  );
  const useWhiteDigitBoxes =
    timerTheme.id === 'clean' ||
    timerTheme.id === 'orange' ||
    timerTheme.id === 'sky' ||
    timerTheme.id === 'rose' ||
    timerTheme.id === 'emerald' ||
    timerTheme.id === 'violet';
  const digitBoxSurfaceClass =
    timerTheme.id === 'clean'
      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700'
      : useWhiteDigitBoxes
        ? 'bg-slate-950/30 text-white border border-white/25'
        : 'bg-slate-950 text-white border border-slate-900';

  return (
    <div
      aria-label={`${label || 'Oferta por tiempo limitado'} ${pad2(timeLeft.hours)}:${pad2(timeLeft.minutes)}:${pad2(timeLeft.seconds)}`}
      style={
        typeof timerOpacity === 'number'
          ? { opacity: Math.max(0, Math.min(1, timerOpacity / 100)) }
          : undefined
      }
      className={`inline-flex flex-wrap items-center gap-2 px-2.5 py-1 rounded-md shadow-xs border ${timerTheme.badgeClass}`}
    >
      <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs font-extrabold uppercase tracking-wide">
        <Clock
          className={`w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 ${
            timerTheme.id === 'clean'
              ? 'text-slate-600 dark:text-slate-300'
              : timerTheme.id === 'amber'
                ? 'text-[#EA580C]'
                : 'text-current'
          }`}
        />
        <span>{label?.trim() || 'Termina en'}</span>
      </span>
      <div className="inline-flex items-center gap-1 font-mono text-xs sm:text-sm font-black tabular-nums">
        <span className={`px-1.5 py-0.5 rounded-xs ${digitBoxSurfaceClass}`}>
          {pad2(timeLeft.hours)}
        </span>
        <span>:</span>
        <span className={`px-1.5 py-0.5 rounded-xs ${digitBoxSurfaceClass}`}>
          {pad2(timeLeft.minutes)}
        </span>
        <span>:</span>
        <span className={`px-1.5 py-0.5 rounded-xs ${digitBoxSurfaceClass}`}>
          {pad2(timeLeft.seconds)}
        </span>
      </div>
    </div>
  );
};

interface HeroBannerVideoLayerProps {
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
  muteButtonPositionClass?: string;
}

const HeroBannerVideoLayer: React.FC<HeroBannerVideoLayerProps> = ({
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
  muteButtonPositionClass = 'bottom-2.5 right-2.5 sm:right-4',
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
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full aspect-video min-h-full border-0 pointer-events-none scale-[1.08]"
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
          aspectRatio={aspectRatio || '16/9'}
          responsiveAspectRatios={responsiveAspectRatios}
          previewViewport={previewViewport}
          fillContainer
          className="w-full h-full object-cover"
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
      <div className={`absolute ${muteButtonPositionClass} z-30 flex items-center gap-1.5 pointer-events-auto`}>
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

interface HeroBannerProps {
  onSelectCategory: (category: string) => void;
  scrollToCatalog?: () => void;
  products?: Product[];
  onSelectProduct?: (product: Product) => void;
  onNavigateLink?: (href: string) => void;
  slides?: HeroSlideConfig[];
  autoplaySeconds?: number;
  countdown?: HeroPromoCountdownConfig;
  styleConfig?: HeroBannerStyleConfig;
  isActive?: boolean;
  inactiveMode?: HeroInactiveMode;
  replacementGridTitle?: string;
  replacementGridSubtitle?: string;
  replacementProductIds?: string[];
  replacementMaxItems?: number;
  favoritesSet?: Set<string>;
  onToggleFavorite?: (product: Product) => void;
  onAddToCart?: (product: Product) => void;
  onBuyNow?: (product: Product) => void;
  storeCardBackground?: ProductCardBackgroundConfig;
  flashBannerPalette?: FlashBannerResolvedPalette;
  initialSlideIndex?: number;
  previewViewport?: 'mobile' | 'desktop';
  previewOnly?: boolean;
}

export const HeroBanner: React.FC<HeroBannerProps> = React.memo(({
  onSelectCategory,
  scrollToCatalog,
  products = [],
  onSelectProduct,
  onNavigateLink,
  slides: propSlides,
  autoplaySeconds = HERO_AUTOPLAY_SECONDS,
  countdown = DEFAULT_HERO_COUNTDOWN,
  styleConfig,
  isActive = true,
  inactiveMode = 'product-grid',
  replacementGridTitle,
  replacementGridSubtitle,
  replacementProductIds,
  replacementMaxItems = 4,
  favoritesSet,
  onToggleFavorite,
  onAddToCart,
  onBuyNow,
  storeCardBackground,
  flashBannerPalette,
  initialSlideIndex,
  previewViewport,
  previewOnly = false,
}) => {
  const slides =
    propSlides && propSlides.length > 0 ? propSlides : DEFAULT_HERO_SLIDES;
  const isPreviewMode = Boolean(previewOnly || previewViewport);

  const resolvedStyle = useMemo(
    () => normalizeHeroStyleConfig(styleConfig || DEFAULT_HERO_STYLE_CONFIG),
    [styleConfig]
  );

  const replacementProducts = useMemo(() => {
    const maxItems =
      typeof replacementMaxItems === 'number' && Number.isFinite(replacementMaxItems)
        ? Math.max(2, Math.min(8, Math.round(replacementMaxItems)))
        : 4;
    const activePool = products.filter((p) => p.isActive !== false);
    const chosen: Product[] = [];
    const seen = new Set<string>();
    if (Array.isArray(replacementProductIds)) {
      for (const pid of replacementProductIds) {
        const match = activePool.find((p) => p.id === pid);
        if (match && !seen.has(match.id)) {
          chosen.push(match);
          seen.add(match.id);
        }
        if (chosen.length >= maxItems) return chosen;
      }
    }
    const rankedFallback = [...activePool].sort((a, b) => {
      const bestDiff = Number(Boolean(b.isBestSeller)) - Number(Boolean(a.isBestSeller));
      if (bestDiff !== 0) return bestDiff;
      const discA =
        a.originalPrice && a.originalPrice > a.price
          ? (a.originalPrice - a.price) / a.originalPrice
          : 0;
      const discB =
        b.originalPrice && b.originalPrice > b.price
          ? (b.originalPrice - b.price) / b.originalPrice
          : 0;
      return discB - discA;
    });
    for (const candidate of rankedFallback) {
      if (chosen.length >= maxItems) break;
      if (!seen.has(candidate.id)) {
        chosen.push(candidate);
        seen.add(candidate.id);
      }
    }
    return chosen;
  }, [products, replacementProductIds, replacementMaxItems]);

  const [currentSlide, setCurrentSlide] = useState(() =>
    typeof initialSlideIndex === 'number' &&
    initialSlideIndex >= 0 &&
    initialSlideIndex < slides.length
      ? initialSlideIndex
      : 0
  );
  const [isPaused, setIsPaused] = useState(false);
  const [timerResetKey, setTimerResetKey] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [failedVideoUrls, setFailedVideoUrls] = useState<Record<string, string>>({});
  const [matchesMobileMedia, setMatchesMobileMedia] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(max-width: 639px)').matches;
  });
  const sectionRef = useRef<HTMLElement>(null);
  const resumeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (
      previewViewport ||
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return;
    }
    const mq = window.matchMedia('(max-width: 639px)');
    const updateMatch = () => setMatchesMobileMedia(mq.matches);
    updateMatch();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', updateMatch);
      return () => mq.removeEventListener('change', updateMatch);
    }
    mq.addListener(updateMatch);
    return () => mq.removeListener(updateMatch);
  }, [previewViewport]);

  const isMobileViewport = previewViewport
    ? previewViewport === 'mobile'
    : matchesMobileMedia;

  const isEffectivelyPaused = isPaused;

  const { canAutoplay, isInViewport, prefersReducedMotion, prefersSaveData } =
    useCarouselRuntimeGuards(sectionRef);

  const heroSlideImages = useMemo(
    () =>
      slides.map((s) =>
        isMobileViewport && s.mobileImage?.trim()
          ? s.mobileImage.trim()
          : s.image
      ),
    [slides, isMobileViewport]
  );

  useCarouselImagePreload({
    imageUrls: heroSlideImages,
    currentIndex: currentSlide,
    enabled: isInViewport && slides.length > 1,
    prefersSaveData,
  });

  useEffect(() => {
    if (
      typeof initialSlideIndex === 'number' &&
      initialSlideIndex >= 0 &&
      initialSlideIndex < slides.length
    ) {
      setCurrentSlide(initialSlideIndex);
    }
  }, [initialSlideIndex, slides.length]);

  useEffect(() => {
    if (currentSlide >= slides.length) {
      setCurrentSlide(0);
    }
  }, [slides.length, currentSlide]);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) {
        window.clearTimeout(resumeTimerRef.current);
      }
    };
  }, []);

  const goToSlide = useCallback(
    (index: number, isManual = true) => {
      if (slides.length === 0) return;
      const wrapped = ((index % slides.length) + slides.length) % slides.length;
      setCurrentSlide(wrapped);
      if (isManual) {
        setTimerResetKey((k) => k + 1);
      }
    },
    [slides.length]
  );

  const effectiveAutoplaySeconds = useMemo(() => {
    if (autoplaySeconds === undefined || autoplaySeconds === null) {
      return HERO_AUTOPLAY_SECONDS;
    }
    const numeric = Number(autoplaySeconds);
    if (!Number.isFinite(numeric)) return HERO_AUTOPLAY_SECONDS;
    return Math.max(0, Math.min(60, numeric));
  }, [autoplaySeconds]);

  useEffect(() => {
    if (
      slides.length <= 1 ||
      isEffectivelyPaused ||
      !canAutoplay ||
      effectiveAutoplaySeconds <= 0
    ) {
      return;
    }

    const intervalMs = Math.max(1000, effectiveAutoplaySeconds * 1000);
    const timer = window.setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [slides.length, isEffectivelyPaused, canAutoplay, effectiveAutoplaySeconds, timerResetKey]);

  const handleTouchInteractionStart = useCallback(() => {
    if (resumeTimerRef.current) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
    setIsPaused(true);
  }, []);

  const handleTouchInteractionEnd = useCallback(() => {
    if (resumeTimerRef.current) {
      window.clearTimeout(resumeTimerRef.current);
    }
    resumeTimerRef.current = window.setTimeout(() => {
      setIsPaused(false);
    }, 1500);
  }, []);

  const { isDragging, touchHandlers, trackTransform } = useGpuSwipeTrack({
    slideCount: slides.length,
    currentIndex: currentSlide,
    onChangeIndex: (next) => goToSlide(next, true),
    onInteractionStart: handleTouchInteractionStart,
    onInteractionEnd: handleTouchInteractionEnd,
  });

  const handleCarouselKeyDown = (e: React.KeyboardEvent) => {
    if (slides.length <= 1) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goToSlide(currentSlide - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goToSlide(currentSlide + 1);
    }
  };

  const activeSlide = slides[currentSlide];
  const rawActiveGradient = activeSlide?.bgGradient;
  const isActiveNoBg =
    activeSlide?.customColorsEnabled === false ||
    rawActiveGradient === HERO_NO_BACKGROUND_VALUE;
  const activeSlideGradient =
    rawActiveGradient && !isActiveNoBg
      ? rawActiveGradient
      : 'from-[#0369A1] via-[#0284C7] to-[#EA580C]';
  const activeColors = resolveSlideColors(activeSlide);
  const activeSlideBgOpacity =
    typeof activeSlide?.bgOpacity === 'number' && Number.isFinite(activeSlide.bgOpacity)
      ? Math.max(0, Math.min(1, activeSlide.bgOpacity))
      : 1;
  const isActiveCleanImage =
    (activeSlide?.designStyle || resolvedStyle.designStyle) === 'clean-image';

  const countdownBg1 = sanitizeHexColor(countdown?.bgColor);
  const countdownBg2 = sanitizeHexColor(countdown?.bgColorEnd);
  const hasCustomCountdownBg = Boolean(countdownBg1 || countdownBg2);
  const countdownFrom = countdownBg1 || countdownBg2 || activeColors.from;
  const countdownVia =
    countdownBg1 && countdownBg2
      ? countdownBg1
      : countdownBg1 || countdownBg2 || activeColors.via;
  const countdownTo = countdownBg2 || countdownBg1 || activeColors.to;
  const isLightCountdownBg = hasCustomCountdownBg
    ? isLightOpaqueColor(countdownBg1 || countdownBg2)
    : !isActiveNoBg && activeColors.hasCustomBg && isLightOpaqueColor(activeColors.from);

  const countdownWrapperStyle: React.CSSProperties | undefined = hasCustomCountdownBg
    ? countdownBg1 && countdownBg2
      ? {
          background: `linear-gradient(to right, ${countdownBg1}, ${countdownBg2})`,
        }
      : {
          backgroundColor: countdownBg1 || countdownBg2,
        }
    : isActiveNoBg
      ? undefined
      : activeColors.hasCustomBg || activeSlideBgOpacity < 1
        ? {
            background: `linear-gradient(to right, ${toColorWithOpacity(activeColors.from, activeSlideBgOpacity)}, ${toColorWithOpacity(activeColors.via, activeSlideBgOpacity)}, ${toColorWithOpacity(activeColors.to, activeSlideBgOpacity)})`,
          }
        : undefined;

  const hasMultipleSlides = slides.length > 1;
  const widthWrapperClass = getWidthWrapperClass(
    resolvedStyle.widthMode,
    previewViewport
  );
  const { aspectClass: heroAspectClass, responsiveAspectRatios: heroAspectRatios } =
    getHeroSizeAspectConfig(previewViewport);
  const titleSizeClass = getTitleSizeClass(
    resolvedStyle.sizePreset,
    previewViewport
  );
  const shapeClasses = getShapeClasses(
    resolvedStyle.shapePreset,
    resolvedStyle.widthMode,
    isActiveNoBg
  );
  const isMobilePreview = previewViewport === 'mobile';
  const isDesktopPreview = previewViewport === 'desktop';
  const isCategorySized =
    resolvedStyle.sizePreset === 'compact' ||
    resolvedStyle.sizePreset === 'standard';

  if (isActive === false) {
    if (inactiveMode === 'hidden') {
      if (!isPreviewMode) {
        return null;
      }
      return (
        <section className={widthWrapperClass} aria-label="Banner principal oculto">
          <div className="glass-promo-block rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-900/70 p-6 text-center space-y-1.5">
            <div className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <EyeOff className="w-4 h-4" />
            </div>
            <h3 className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-100">
              Banner Hero oculto en la tienda
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Activá el interruptor o elegí &quot;Reemplazar por cuadrícula de productos&quot; para mostrar contenido en esta posición.
            </p>
          </div>
        </section>
      );
    }

    const gridColsClass = isMobilePreview
      ? 'grid-cols-2'
      : isDesktopPreview
        ? replacementProducts.length <= 4
          ? 'grid-cols-4'
          : 'grid-cols-4'
        : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4';
    const resolvedGridTitle =
      replacementGridTitle?.trim() || 'Selección Destacada de la Tienda';
    const resolvedGridSubtitle =
      replacementGridSubtitle?.trim() ||
      'Productos seleccionados con stock inmediato y entrega rápida';

    return (
      <section
        ref={sectionRef}
        className={widthWrapperClass}
        aria-label={resolvedGridTitle}
      >
        {countdown?.enabled && (
          <div
            style={countdownWrapperStyle}
            className={`mb-2.5 rounded-2xl overflow-hidden border border-white/35 dark:border-white/15 backdrop-blur-md shadow-[0_12px_30px_-10px_rgba(2,132,199,0.28),inset_0_1px_0_rgba(255,255,255,0.3)] ${
              hasCustomCountdownBg
                ? ''
                : isActiveNoBg
                  ? 'bg-slate-900/90 dark:bg-slate-900/90'
                  : activeColors.hasCustomBg || activeSlideBgOpacity < 1
                    ? ''
                    : `bg-gradient-to-r ${activeSlideGradient}`
            }`}
          >
            <CountdownTimer
              enabled={Boolean(countdown?.enabled)}
              title={countdown?.title}
              expiresAt={countdown?.expiresAt || DEFAULT_HERO_COUNTDOWN.expiresAt}
              timerColor={countdown?.timerColor}
              timerOpacity={countdown?.timerOpacity}
              isLightBackground={isLightCountdownBg}
              onActionClick={scrollToCatalog || (() => onSelectCategory('all'))}
            />
          </div>
        )}

        <div className="glass-promo-block rounded-2xl border border-white/85 dark:border-white/14 bg-gradient-to-b from-sky-50/80 via-white/75 to-white/85 dark:from-slate-900/80 dark:via-slate-900/72 dark:to-slate-950/78 p-3 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-sky-100/80 dark:border-white/10">
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#0284C7] dark:text-sky-400 shrink-0" />
                <h2 className="text-sm sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                  {resolvedGridTitle}
                </h2>
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md leading-none glass-badge-sky shrink-0">
                  DESTACADOS
                </span>
              </div>
              {resolvedGridSubtitle && (
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                  {resolvedGridSubtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                if (isPreviewMode) return;
                if (scrollToCatalog) {
                  scrollToCatalog();
                } else {
                  onSelectCategory('all');
                }
              }}
              className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg glass-btn-surface text-[11px] font-bold text-[#0284C7] dark:text-sky-400 whitespace-nowrap cursor-pointer"
            >
              <span>Ver catálogo</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {replacementProducts.length > 0 ? (
            <div className={`grid ${gridColsClass} gap-2.5 sm:gap-4 items-stretch`}>
              {replacementProducts.map((prod) => (
                <ProductCard
                  key={prod.id}
                  product={prod}
                  isFavorite={favoritesSet ? favoritesSet.has(prod.id) : false}
                  onToggleFavorite={(p) => {
                    if (!isPreviewMode) onToggleFavorite?.(p);
                  }}
                  onSelectProduct={(p) => {
                    if (!isPreviewMode) onSelectProduct?.(p);
                  }}
                  onAddToCart={(p) => {
                    if (!isPreviewMode) onAddToCart?.(p);
                  }}
                  onBuyNow={
                    onBuyNow
                      ? (p) => {
                          if (!isPreviewMode) onBuyNow(p);
                        }
                      : undefined
                  }
                  storeCardBackground={storeCardBackground}
                  flashBannerPalette={flashBannerPalette}
                  isPreviewMode={isPreviewMode}
                />
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No hay productos activos disponibles para mostrar en la cuadrícula.
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      className={widthWrapperClass}
      aria-roledescription="carrusel"
      aria-label="Banner principal de ofertas"
    >
      {/* Active Promotion Countdown Widget (separated above so the hero card maintains exact Category Banner height) */}
      {countdown?.enabled && (
        <div
          style={countdownWrapperStyle}
          className={`mb-2.5 rounded-2xl overflow-hidden border border-white/35 dark:border-white/15 backdrop-blur-md shadow-[0_12px_30px_-10px_rgba(2,132,199,0.28),inset_0_1px_0_rgba(255,255,255,0.3)] ${
            hasCustomCountdownBg
              ? ''
              : isActiveNoBg
                ? 'bg-slate-900/90 dark:bg-slate-900/90'
                : activeColors.hasCustomBg || activeSlideBgOpacity < 1
                  ? ''
                  : `bg-gradient-to-r ${activeSlideGradient}`
          }`}
        >
          <CountdownTimer
            enabled={Boolean(countdown?.enabled)}
            title={countdown?.title}
            expiresAt={countdown?.expiresAt || DEFAULT_HERO_COUNTDOWN.expiresAt}
            timerColor={countdown?.timerColor}
            timerOpacity={countdown?.timerOpacity}
            isLightBackground={isLightCountdownBg}
            onActionClick={scrollToCatalog || (() => onSelectCategory('all'))}
          />
        </div>
      )}

      <div style={shapeClasses.outerShadowStyle}>
        <div
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') {
              setIsPaused(true);
            }
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') {
              setIsPaused(false);
            }
          }}
          onFocus={(e) => {
            try {
              if (e.target instanceof HTMLElement && e.target.matches(':focus-visible')) {
                setIsPaused(true);
              }
            } catch {
              // Ignore unsupported selector
            }
          }}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setIsPaused(false);
            }
          }}
          onKeyDown={handleCarouselKeyDown}
          style={shapeClasses.containerClipStyle}
          className={`group/hero relative w-full ${heroAspectClass} ${shapeClasses.containerRadiusClass} ${shapeClasses.borderClass} ring-1 ring-inset ring-white/25 dark:ring-white/12 overflow-hidden transition-all duration-300 ${
            isActiveNoBg
              ? 'bg-white/82 dark:bg-slate-950/78 backdrop-blur-xl'
              : activeColors.hasCustomBg || activeSlideBgOpacity < 1 || isActiveCleanImage
                ? 'bg-transparent'
                : `bg-gradient-to-r ${activeSlideGradient}`
          }`}
        >
          {/* Decorative inner floating frame when shapePreset === 'framed-floating' */}
          {resolvedStyle.shapePreset === 'framed-floating' && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-2.5 sm:inset-3.5 z-20 rounded-[16px] border ${
                isActiveNoBg
                  ? 'border-slate-300/75 dark:border-slate-700/75'
                  : 'border-white/25'
              }`}
            />
          )}

          {/* Pista GPU 60fps */}
          <div className="relative w-full h-full overflow-hidden">
            <div
              {...touchHandlers}
              style={{ transform: trackTransform }}
              className={`flex w-full h-full gpu-carousel-track touch-pan-y ${
                hasMultipleSlides
                  ? isDragging
                    ? 'cursor-grabbing select-none'
                    : 'cursor-grab select-none'
                  : ''
              } ${
                isDragging || prefersReducedMotion
                  ? 'transition-none'
                  : 'transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]'
              }`}
            >
              {slides.map((slide, idx) => {
                const isNoBg =
                  slide.customColorsEnabled === false ||
                  slide.bgGradient === HERO_NO_BACKGROUND_VALUE;
                const isCurrent = idx === currentSlide;
                const slideKey = slide.id || `hero-slide-${idx}`;
                const colors = resolveSlideColors(slide);
                const slideBgOpacity =
                  typeof slide.bgOpacity === 'number' && Number.isFinite(slide.bgOpacity)
                    ? Math.max(0, Math.min(1, slide.bgOpacity))
                    : undefined;
                const designStyle: HeroDesignStyle =
                  slide.designStyle || resolvedStyle.designStyle;
                const useLightContrast =
                  !isNoBg &&
                  colors.hasCustomBg &&
                  isLightOpaqueColor(colors.from) &&
                  designStyle !== 'clean-image';

                const parsedVideo = parseVideoSource(slide.videoUrl);
                const cleanVideoUrl = (slide.videoUrl || '').trim();
                const isVideoMode =
                  Boolean(parsedVideo) &&
                  failedVideoUrls[slideKey] !== cleanVideoUrl &&
                  (slide.mediaMode === 'video' ||
                    (slide.mediaMode !== 'image' && Boolean(cleanVideoUrl)));

                const cleanDesktopImage = (slide.image || '').trim();
                const cleanMobileImage = (slide.mobileImage || '').trim();
                const desktopFailed = Boolean(failedImages[`${slideKey}:desktop`]);
                const mobileFailed = Boolean(failedImages[`${slideKey}:mobile`]);
                const activeMobileSrc =
                  cleanMobileImage && !mobileFailed ? cleanMobileImage : '';
                const resolvedPrimaryImageSrc =
                  previewViewport === 'mobile'
                    ? activeMobileSrc || (!desktopFailed ? cleanDesktopImage : '')
                    : previewViewport === 'desktop'
                      ? !desktopFailed
                        ? cleanDesktopImage
                        : ''
                      : !desktopFailed
                        ? cleanDesktopImage
                        : activeMobileSrc;
                const responsiveMobileSrc =
                  !previewViewport && activeMobileSrc && !desktopFailed
                    ? activeMobileSrc
                    : undefined;
                const resolvedPosterUrl =
                  isMobileViewport && activeMobileSrc
                    ? activeMobileSrc
                    : cleanDesktopImage;
                const handleSlideImageError = () => {
                  if (isMobileViewport && activeMobileSrc) {
                    setFailedImages((prev) => ({
                      ...prev,
                      [`${slideKey}:mobile`]: true,
                    }));
                  } else {
                    setFailedImages((prev) => ({
                      ...prev,
                      [`${slideKey}:desktop`]: true,
                    }));
                  }
                };

                const hasImage = Boolean(
                  resolvedPrimaryImageSrc || responsiveMobileSrc
                );
                const hasMedia = isVideoMode || hasImage;

                const primaryDestination = resolveBannerDestination(products, {
                  productId: slide.productId,
                  linkUrl: slide.linkUrl,
                  categoryId: slide.targetCategory || 'all',
                  image: slide.isBrandArt ? undefined : slide.image,
                  title: slide.isBrandArt ? undefined : slide.title,
                  matchByImage: !slide.isBrandArt && (!slide.targetCategory || slide.targetCategory === 'all'),
                });

                const secondaryDestination = slide.secondaryCta
                  ? resolveBannerDestination(products, {
                      productId: slide.secondaryProductId,
                      linkUrl: slide.secondaryLinkUrl,
                      categoryId: slide.secondaryCategory || 'all',
                    })
                  : null;

                const handleDestinationClick = (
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
                  if (dest.type === 'category') {
                    onSelectCategory(dest.categoryId);
                    return;
                  }
                  if (onNavigateLink) {
                    onNavigateLink(dest.href);
                  }
                };

                const renderSlideOverlayAnchor = () => {
                  if (!primaryDestination) return null;
                  const isExt =
                    primaryDestination.type === 'link' &&
                    primaryDestination.kind === 'external';
                  const ariaTarget =
                    primaryDestination.type === 'product'
                      ? `${slide.title || primaryDestination.product.title} — Ver detalles del producto`
                      : `${slide.title || 'Banner promocional'} — Abrir enlace`;
                  return (
                    <a
                      data-swipe-slide="true"
                      href={primaryDestination.href}
                      draggable={false}
                      tabIndex={-1}
                      aria-label={ariaTarget}
                      {...(isExt && !isPreviewMode
                        ? { target: '_blank', rel: 'noopener noreferrer' }
                        : {})}
                      onClick={(e) => handleDestinationClick(e, primaryDestination)}
                      className={`absolute inset-0 z-[5] block focus:outline-hidden ${
                        isPreviewMode ? 'pointer-events-none' : 'cursor-pointer'
                      }`}
                    />
                  );
                };

                const renderTextColumnContent = () => {
                  const customTitleColor = sanitizeHexColor(slide.titleColor);
                  const customSubtitleColor = sanitizeHexColor(slide.subtitleColor);
                  return (
                    <>
                      {slide.badge && (() => {
                        const customBadgeStyle = getSolidBadgeStyle(slide.badgeColor);
                        return (
                          <div
                            style={customBadgeStyle}
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-xs ${
                              isCategorySized
                                ? 'text-[9.5px] sm:text-[11px]'
                                : 'text-[10px] sm:text-xs'
                            } font-extrabold uppercase tracking-[0.08em] border ${
                              customBadgeStyle
                                ? 'shadow-xs'
                                : isNoBg
                                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                                  : 'bg-[#F97316] text-white shadow-xs border-white/25'
                            }`}
                          >
                            <Zap
                              className={`w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0 ${
                                customBadgeStyle
                                  ? 'fill-current'
                                  : isNoBg
                                    ? 'text-slate-600 dark:text-slate-300'
                                    : 'fill-white text-white'
                              }`}
                            />
                            <span className="truncate max-w-[230px] sm:max-w-none">{slide.badge}</span>
                          </div>
                        );
                      })()}

                      {idx === 0 ? (
                        <h1
                          style={customTitleColor ? { color: customTitleColor } : undefined}
                          className={`${titleSizeClass} tracking-tight font-black uppercase text-balance ${
                            customTitleColor
                              ? 'drop-shadow-xs'
                              : isNoBg || useLightContrast
                                ? 'text-slate-900 dark:text-white'
                                : 'text-white drop-shadow-xs'
                          }`}
                        >
                          {slide.title}
                        </h1>
                      ) : (
                        <h2
                          style={customTitleColor ? { color: customTitleColor } : undefined}
                          className={`${titleSizeClass} tracking-tight font-black uppercase text-balance ${
                            customTitleColor
                              ? 'drop-shadow-xs'
                              : isNoBg || useLightContrast
                                ? 'text-slate-900 dark:text-white'
                                : 'text-white drop-shadow-xs'
                          }`}
                        >
                          {slide.title}
                        </h2>
                      )}

                      {slide.subtitle && (
                        <p
                          style={customSubtitleColor ? { color: customSubtitleColor } : undefined}
                          className={`${
                            isCategorySized
                              ? 'text-[11px] sm:text-xs leading-snug line-clamp-1 sm:line-clamp-2'
                              : 'text-xs sm:text-sm leading-relaxed line-clamp-2 sm:line-clamp-3'
                          } font-normal max-w-xl ${
                            customSubtitleColor
                              ? ''
                              : isNoBg || useLightContrast
                                ? 'text-slate-700 dark:text-slate-300'
                                : 'text-white/90'
                          }`}
                        >
                          {slide.subtitle}
                        </p>
                      )}

                    {slide.extra && (() => {
                      const customExtra = getShippingLabelStyle(slide.extraColor);
                      return (
                        <div
                          style={customExtra.isLightPill ? undefined : customExtra.style}
                          className={`flex items-center gap-1.5 ${
                            isCategorySized
                              ? 'text-[10px] sm:text-[11px]'
                              : 'text-[11px] sm:text-xs'
                          } font-medium ${
                            customExtra.style && !customExtra.isLightPill
                              ? ''
                              : isNoBg || useLightContrast
                                ? 'text-slate-700 dark:text-slate-300'
                                : 'text-white/90'
                          }`}
                        >
                          <ShieldCheck
                            className={`w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 ${
                              customExtra.style && !customExtra.isLightPill
                                ? ''
                                : isNoBg || useLightContrast
                                  ? 'text-slate-600 dark:text-slate-400'
                                  : 'text-orange-200'
                            }`}
                          />
                          <span
                            style={customExtra.isLightPill ? customExtra.style : undefined}
                            className={`line-clamp-1 ${
                              customExtra.isLightPill
                                ? 'px-2 py-0.5 rounded-xs border font-bold'
                                : ''
                            }`}
                          >
                            {slide.extra}
                          </span>
                        </div>
                      );
                    })()}

                    {slide.showTimer && (
                      <div className="pt-0.5 pointer-events-auto relative z-20">
                        <HeroSlideTimerBadge
                          expiresAt={slide.timerExpiresAt}
                          timerHours={slide.timerHours}
                          label={slide.timerLabel}
                          timerColor={slide.timerColor}
                          timerOpacity={slide.timerOpacity}
                          cleanStyle={isNoBg}
                          isActiveSlide={isCurrent}
                        />
                      </div>
                    )}

                    {(slide.ctaText || slide.secondaryCta) && (
                      <div className="pt-0.5 flex flex-wrap items-center gap-1.5 sm:gap-2.5 pointer-events-auto relative z-20">
                        {slide.ctaText && primaryDestination && (
                          <a
                            href={primaryDestination.href}
                            draggable={false}
                            tabIndex={isCurrent ? 0 : -1}
                            {...(primaryDestination.type === 'link' &&
                            primaryDestination.kind === 'external' &&
                            !isPreviewMode
                              ? { target: '_blank', rel: 'noopener noreferrer' }
                              : {})}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDestinationClick(e, primaryDestination);
                            }}
                            className={`inline-flex items-center justify-center no-underline ${
                              isCategorySized
                                ? 'min-h-[30px] sm:min-h-[34px] px-3 sm:px-4 py-1 text-[11px] sm:text-xs'
                                : 'min-h-[38px] sm:min-h-[42px] px-4 sm:px-5 py-2 text-xs sm:text-sm'
                            } font-bold rounded-xl cursor-pointer ${
                              isNoBg || useLightContrast
                                ? 'glass-btn-dark'
                                : 'glass-btn-hero-light'
                            }`}
                          >
                            {slide.ctaText}
                          </a>
                        )}

                        {slide.secondaryCta && secondaryDestination && (
                          <a
                            href={secondaryDestination.href}
                            draggable={false}
                            tabIndex={isCurrent ? 0 : -1}
                            {...(secondaryDestination.type === 'link' &&
                            secondaryDestination.kind === 'external' &&
                            !isPreviewMode
                              ? { target: '_blank', rel: 'noopener noreferrer' }
                              : {})}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDestinationClick(e, secondaryDestination);
                            }}
                            className={`inline-flex items-center justify-center no-underline ${
                              isCategorySized
                                ? 'min-h-[30px] sm:min-h-[34px] px-2.5 sm:px-3.5 py-1 text-[11px] sm:text-xs'
                                : 'min-h-[38px] sm:min-h-[42px] px-3.5 sm:px-4 py-2 text-xs sm:text-sm'
                            } font-semibold rounded-xl cursor-pointer ${
                              isNoBg || useLightContrast
                                ? 'glass-btn-surface text-slate-800 dark:text-slate-100'
                                : 'glass-btn-accent'
                            }`}
                          >
                            {slide.secondaryCta}
                          </a>
                        )}
                      </div>
                    )}
                    </>
                  );
                };

                // ------------------------------------------------------------
                // DISEÑO 4: EDITORIAL 50/50 (SPLIT SIN SUPERPOSICIÓN)
                // ------------------------------------------------------------
                if (designStyle === 'split-editorial') {
                  return (
                    <div
                      key={slideKey}
                      role="group"
                      aria-roledescription="diapositiva"
                      aria-label={`${idx + 1} de ${slides.length}: ${slide.title}`}
                      aria-hidden={!isCurrent}
                      style={
                        isNoBg
                          ? undefined
                          : {
                              background: `linear-gradient(135deg, ${toColorWithOpacity(colors.from, slideBgOpacity ?? 1)} 0%, ${toColorWithOpacity(colors.to, slideBgOpacity ?? 1)} 100%)`,
                            }
                      }
                      className={`relative w-full h-full shrink-0 grid ${
                        isMobilePreview
                          ? 'grid-cols-1'
                          : isDesktopPreview
                            ? 'grid-cols-12'
                            : 'grid-cols-1 sm:grid-cols-12'
                      } items-stretch overflow-hidden ${
                        isNoBg || useLightContrast
                          ? `${isNoBg ? 'bg-white dark:bg-slate-950' : ''} text-slate-900 dark:text-slate-100`
                          : 'text-white'
                      }`}
                    >
                      {renderSlideOverlayAnchor()}
                      <div
                        className={`relative z-10 pointer-events-none ${
                          isMobilePreview
                            ? 'order-2'
                            : isDesktopPreview
                              ? 'col-span-7 order-1'
                              : 'order-2 sm:order-1 sm:col-span-7'
                        } flex items-center ${
                          isMobilePreview
                            ? hasMultipleSlides
                              ? 'px-11 pt-3 pb-8'
                              : 'px-4 py-4'
                            : isDesktopPreview
                              ? hasMultipleSlides
                                ? 'px-14 pt-3 pb-7'
                                : 'px-10 py-4'
                              : hasMultipleSlides
                                ? 'px-11 sm:px-14 lg:pl-16 lg:pr-6 pt-3 pb-8 lg:py-4 lg:pb-8'
                                : 'px-5 sm:px-8 py-4'
                        }`}
                      >
                        <div className="space-y-1 lg:space-y-1.5 max-w-xl">
                          {renderTextColumnContent()}
                        </div>
                      </div>

                      <div
                        className={`relative ${
                          isMobilePreview
                            ? 'order-1 h-24'
                            : isDesktopPreview
                              ? 'col-span-5 order-2 h-full min-h-full'
                              : 'order-1 h-24 sm:order-2 sm:h-full sm:min-h-full sm:col-span-5'
                        } overflow-hidden ${
                          slide.isBrandArt
                            ? 'bg-white'
                            : 'bg-slate-950/15 dark:bg-slate-900'
                        }`}
                      >
                        {hasMedia ? (
                          isVideoMode ? (
                            <HeroBannerVideoLayer
                              videoUrl={slide.videoUrl}
                              posterUrl={resolvedPosterUrl}
                              title={slide.title || `Slide ${idx + 1}`}
                              isActiveSlide={isCurrent}
                              isViewportVisible={isInViewport}
                              prefersSaveData={prefersSaveData}
                              previewViewport={previewViewport}
                              aspectRatio="16/9"
                              responsiveAspectRatios={heroAspectRatios}
                              onVideoError={() =>
                                setFailedVideoUrls((prev) => ({
                                  ...prev,
                                  [slideKey]: cleanVideoUrl,
                                }))
                              }
                            />
                          ) : (
                            <OptimizedImage
                              src={resolvedPrimaryImageSrc}
                              mobileSrc={responsiveMobileSrc}
                              alt={slide.title}
                              {...getSlideImageLoadingProps(
                                idx,
                                currentSlide,
                                slides.length,
                                prefersSaveData
                              )}
                              priority={idx === 0}
                              loading={idx === 0 ? 'eager' : 'lazy'}
                              onError={handleSlideImageError}
                              draggable={false}
                              className={`w-full h-full ${
                                slide.isBrandArt
                                  ? 'object-contain p-3 sm:p-4'
                                  : 'object-cover object-center group-hover/hero:scale-[1.03] transition-transform duration-700'
                              }`}
                            />
                          )
                        ) : (
                          <div className="w-full h-full flex items-center justify-center p-6">
                            <Zap className="w-10 h-10 opacity-40" />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }

                // ------------------------------------------------------------
                // DISEÑO 6: AURORA MESH CON TARJETA FLOTANTE
                // ------------------------------------------------------------
                if (designStyle === 'minimal-aurora') {
                  return (
                    <div
                      key={slideKey}
                      role="group"
                      aria-roledescription="diapositiva"
                      aria-label={`${idx + 1} de ${slides.length}: ${slide.title}`}
                      aria-hidden={!isCurrent}
                      style={
                        isNoBg
                          ? undefined
                          : {
                              backgroundColor: toColorWithOpacity(colors.from, slideBgOpacity ?? 1),
                              backgroundImage: `radial-gradient(at 14% 20%, ${toColorWithOpacity(colors.via, slideBgOpacity ?? 1)} 0%, transparent 56%), radial-gradient(at 88% 18%, ${toColorWithOpacity(colors.to, slideBgOpacity ?? 1)} 0%, transparent 52%), radial-gradient(at 72% 88%, ${toColorWithOpacity(colors.from, slideBgOpacity ?? 1)} 0%, transparent 55%)`,
                            }
                      }
                      className={`relative w-full h-full shrink-0 flex items-center overflow-hidden ${
                        isNoBg
                          ? 'bg-gradient-to-br from-slate-50 via-white to-sky-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 text-slate-900 dark:text-slate-100'
                          : 'text-white'
                      }`}
                    >
                      {renderSlideOverlayAnchor()}
                      <div
                        className={`relative z-10 pointer-events-none w-full max-w-7xl mx-auto grid ${
                          isMobilePreview
                            ? 'grid-cols-1 gap-4'
                            : isDesktopPreview
                              ? 'grid-cols-12 gap-8 items-center'
                              : 'grid-cols-1 sm:grid-cols-12 gap-4 sm:gap-6 items-center'
                        } ${
                          isMobilePreview
                            ? hasMultipleSlides
                              ? isCategorySized
                                ? 'px-11 pt-3.5 pb-8'
                                : 'px-11 pt-5 pb-11'
                              : 'px-4 py-5'
                            : isDesktopPreview
                              ? hasMultipleSlides
                                ? 'px-16 pt-3 pb-7'
                                : 'px-8 py-4'
                              : hasMultipleSlides
                                ? 'px-11 sm:px-14 lg:px-16 pt-3.5 pb-8 sm:pt-4 sm:pb-8 lg:pt-3 lg:pb-7'
                                : 'px-4 sm:px-6 lg:px-8 py-4 sm:py-5 lg:py-4'
                        }`}
                      >
                        <div
                          className={`${
                            isMobilePreview
                              ? ''
                              : isDesktopPreview
                                ? 'col-span-7'
                                : 'sm:col-span-7'
                          } space-y-1 sm:space-y-1.5`}
                        >
                          {renderTextColumnContent()}
                        </div>

                        {hasMedia && (
                          <div
                            className={`${
                              isMobilePreview
                                ? 'w-full'
                                : isDesktopPreview
                                  ? 'col-span-5 flex justify-end'
                                  : 'sm:col-span-5 flex sm:justify-end'
                            }`}
                          >
                            <div
                              className={`relative aspect-video w-full ${
                                isMobilePreview
                                  ? 'max-w-full'
                                  : isDesktopPreview
                                    ? 'max-w-[260px]'
                                    : isCategorySized
                                      ? 'max-w-[280px] lg:max-w-[240px]'
                                      : 'max-w-[340px] lg:max-w-[260px]'
                              } rounded-2xl overflow-hidden backdrop-blur-md shadow-[0_18px_36px_-12px_rgba(15,23,42,0.45),inset_0_1px_0_rgba(255,255,255,0.36)] border ${
                                isNoBg
                                  ? 'border-white/80 dark:border-white/15 bg-white/75 dark:bg-slate-900/70'
                                  : 'border-white/30 bg-white/12'
                              }`}
                            >
                              {isVideoMode ? (
                                <HeroBannerVideoLayer
                                  videoUrl={slide.videoUrl}
                                  posterUrl={resolvedPosterUrl}
                                  title={slide.title || `Slide ${idx + 1}`}
                                  isActiveSlide={isCurrent}
                                  isViewportVisible={isInViewport}
                                  prefersSaveData={prefersSaveData}
                                  previewViewport={previewViewport}
                                  aspectRatio="16/9"
                                  responsiveAspectRatios={heroAspectRatios}
                                  muteButtonPositionClass="bottom-2 right-2"
                                  onVideoError={() =>
                                    setFailedVideoUrls((prev) => ({
                                      ...prev,
                                      [slideKey]: cleanVideoUrl,
                                    }))
                                  }
                                />
                              ) : (
                                <OptimizedImage
                                  src={resolvedPrimaryImageSrc}
                                  mobileSrc={responsiveMobileSrc}
                                  alt={slide.title}
                                  {...getSlideImageLoadingProps(
                                    idx,
                                    currentSlide,
                                    slides.length,
                                    prefersSaveData
                                  )}
                                  priority={idx === 0}
                                  loading={idx === 0 ? 'eager' : 'lazy'}
                                  onError={handleSlideImageError}
                                  draggable={false}
                                  className={`w-full h-full ${
                                    slide.isBrandArt
                                      ? 'object-contain bg-white p-2'
                                      : 'object-cover object-center'
                                  }`}
                                />
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }

                // ------------------------------------------------------------
                // DISEÑOS FULL-BLEED:
                // - curved-split (Curva Orgánica)
                // - bento-glass (Cristal Flotante)
                // - angled-diagonal (Diagonal Tech)
                // - bottom-vignette (Cinemático Inferior)
                // ------------------------------------------------------------
                const isCleanImage = designStyle === 'clean-image';
                const isBottomVignette = designStyle === 'bottom-vignette';
                const isBentoGlass = designStyle === 'bento-glass';
                const isAngledDiagonal = designStyle === 'angled-diagonal';

                return (
                  <div
                    key={slideKey}
                    role="group"
                    aria-roledescription="diapositiva"
                    aria-label={`${idx + 1} de ${slides.length}: ${slide.title}`}
                    aria-hidden={!isCurrent}
                    style={
                      isNoBg
                        ? undefined
                        : {
                            backgroundColor:
                              isCleanImage && !colors.hasCustomBg
                                ? 'transparent'
                                : toColorWithOpacity(colors.from, slideBgOpacity ?? 1),
                          }
                    }
                    className={`relative w-full h-full shrink-0 ${heroAspectClass} flex ${
                      isBottomVignette ? 'items-end' : 'items-center'
                    } overflow-hidden ${
                      isNoBg
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100'
                        : useLightContrast
                          ? 'text-slate-900 dark:text-slate-100'
                          : 'text-white'
                    }`}
                  >
                    {/* Fondo multimedia full-bleed o degradado */}
                    {renderSlideOverlayAnchor()}
                    {hasMedia ? (
                      <>
                        {isVideoMode ? (
                          <HeroBannerVideoLayer
                            videoUrl={slide.videoUrl}
                            posterUrl={resolvedPosterUrl}
                            title={slide.title || `Slide ${idx + 1}`}
                            isActiveSlide={isCurrent}
                            isViewportVisible={isInViewport}
                            prefersSaveData={prefersSaveData}
                            previewViewport={previewViewport}
                            responsiveAspectRatios={heroAspectRatios}
                            onVideoError={() =>
                              setFailedVideoUrls((prev) => ({
                                ...prev,
                                [slideKey]: cleanVideoUrl,
                              }))
                            }
                          />
                        ) : (
                          <div
                            className={`absolute inset-0 pointer-events-none select-none ${
                              slide.isBrandArt && !isBottomVignette && !isCleanImage
                                ? isMobilePreview
                                  ? 'inset-0 bg-white'
                                  : 'inset-0 sm:left-auto sm:right-0 sm:w-[54%] lg:w-[48%] bg-white'
                                : ''
                            }`}
                          >
                            <OptimizedImage
                              src={resolvedPrimaryImageSrc}
                              mobileSrc={responsiveMobileSrc}
                              alt={slide.title}
                              {...getSlideImageLoadingProps(
                                idx,
                                currentSlide,
                                slides.length,
                                prefersSaveData
                              )}
                              priority={idx === 0}
                              loading={idx === 0 ? 'eager' : 'lazy'}
                              onError={handleSlideImageError}
                              draggable={false}
                              className={`w-full h-full ${
                                slide.isBrandArt || isCleanImage
                                  ? 'object-cover object-center'
                                  : 'object-cover object-center sm:object-right scale-[1.02] transition-transform duration-700'
                              }`}
                            />
                          </div>
                        )}

                        {/* Scrim específico del diseño */}
                        {designStyle === 'curved-split' &&
                          (isNoBg ? (
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 pointer-events-none"
                              style={{ opacity: slideBgOpacity ?? 0.95 }}
                            >
                              <div className="absolute inset-0 bg-gradient-to-r from-white via-white/90 via-45% to-white/20 dark:from-slate-950 dark:via-slate-950/90 dark:to-slate-950/20" />
                              <div
                                className={`${
                                  isMobilePreview
                                    ? 'block -left-[18%] -top-[24%] w-[78%] h-[148%]'
                                    : isDesktopPreview
                                      ? 'block -left-[12%] -top-[28%] w-[64%] h-[156%]'
                                      : 'hidden sm:block -left-[12%] -top-[28%] w-[64%] h-[156%]'
                                } absolute rounded-[50%] bg-white dark:bg-slate-950 pointer-events-none`}
                              />
                              {!previewViewport && (
                                <div className="sm:hidden absolute -left-[18%] -top-[24%] w-[78%] h-[148%] rounded-[50%] bg-white dark:bg-slate-950 pointer-events-none" />
                              )}
                            </div>
                          ) : (
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 pointer-events-none"
                              style={{ opacity: slideBgOpacity ?? 0.94 }}
                            >
                              <div
                                className="absolute inset-0"
                                style={{
                                  background: `linear-gradient(96deg, ${colors.from} 0%, ${colors.via} 44%, color-mix(in srgb, ${colors.via} 82%, transparent) 64%, color-mix(in srgb, ${colors.to} 22%, transparent) 100%)`,
                                }}
                              />
                              <div
                                className={`${
                                  isMobilePreview
                                    ? 'hidden'
                                    : isDesktopPreview
                                      ? 'block'
                                      : 'hidden sm:block'
                                } absolute -left-[12%] -top-[28%] w-[64%] h-[156%] rounded-[50%] pointer-events-none`}
                                style={{
                                  background: `linear-gradient(135deg, ${colors.from} 0%, ${colors.via} 100%)`,
                                }}
                              />
                              <div
                                className={`${
                                  isMobilePreview
                                    ? 'block'
                                    : isDesktopPreview
                                      ? 'hidden'
                                      : 'sm:hidden'
                                } absolute -left-[18%] -top-[24%] w-[78%] h-[148%] rounded-[50%] pointer-events-none`}
                                style={{
                                  background: `linear-gradient(135deg, ${colors.from} 0%, ${colors.via} 100%)`,
                                }}
                              />
                            </div>
                          ))}

                        {isAngledDiagonal && (
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 pointer-events-none"
                            style={{ opacity: slideBgOpacity ?? 0.95 }}
                          >
                            <div
                              className={`${
                                isMobilePreview
                                  ? 'hidden'
                                  : isDesktopPreview
                                    ? 'block'
                                    : 'hidden sm:block'
                              } absolute inset-0`}
                              style={{
                                background: isNoBg
                                  ? 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)'
                                  : `linear-gradient(135deg, ${colors.from} 0%, ${colors.via} 100%)`,
                                clipPath: 'polygon(0 0, 65% 0, 48% 100%, 0 100%)',
                              }}
                            />
                            <div
                              className={`${
                                isMobilePreview
                                  ? 'block'
                                  : isDesktopPreview
                                    ? 'hidden'
                                    : 'sm:hidden'
                              } absolute inset-0`}
                              style={{
                                background: isNoBg
                                  ? 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)'
                                  : `linear-gradient(135deg, ${colors.from} 0%, ${colors.via} 100%)`,
                                clipPath: 'polygon(0 0, 84% 0, 64% 100%, 0 100%)',
                              }}
                            />
                            <div
                              className="absolute inset-0"
                              style={{
                                background: isNoBg
                                  ? 'linear-gradient(95deg, rgba(255,255,255,0.45) 45%, transparent 82%)'
                                  : `linear-gradient(95deg, color-mix(in srgb, ${colors.to} 36%, transparent) 44%, transparent 82%)`,
                              }}
                            />
                          </div>
                        )}

                        {isBottomVignette && (
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 pointer-events-none"
                            style={{ opacity: slideBgOpacity ?? 0.96 }}
                          >
                            <div
                              className="absolute inset-0"
                              style={{
                                background: isNoBg
                                  ? 'linear-gradient(0deg, #ffffff 0%, rgba(255,255,255,0.9) 46%, rgba(255,255,255,0.28) 78%, transparent 100%)'
                                  : `linear-gradient(0deg, ${colors.from} 0%, color-mix(in srgb, ${colors.via} 88%, transparent) 48%, color-mix(in srgb, ${colors.from} 24%, transparent) 80%, transparent 100%)`,
                              }}
                            />
                          </div>
                        )}

                        {isBentoGlass && (
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 pointer-events-none"
                            style={{
                              opacity: slideBgOpacity ?? 1,
                              background: isNoBg
                                ? 'linear-gradient(95deg, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0.08) 75%)'
                                : `linear-gradient(95deg, color-mix(in srgb, ${colors.from} 35%, rgba(15,23,42,0.38)) 0%, color-mix(in srgb, ${colors.to} 16%, transparent) 80%)`,
                            }}
                          />
                        )}
                      </>
                    ) : (
                      !isNoBg && (
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 pointer-events-none"
                          style={{
                            opacity: slideBgOpacity ?? 0.94,
                            background: `radial-gradient(circle at 85% 30%, color-mix(in srgb, ${colors.to} 65%, #ffffff 10%) 0%, ${colors.from} 70%)`,
                          }}
                        />
                      )
                    )}

                    {/* Contenido tipográfico */}
                    <div
                      className={`relative z-10 pointer-events-none w-full max-w-7xl mx-auto ${
                        isMobilePreview
                          ? hasMultipleSlides
                            ? isCategorySized
                              ? 'px-11 pt-3.5 pb-8'
                              : 'px-11 pt-5 pb-11'
                            : 'px-4 py-5'
                          : isDesktopPreview
                            ? hasMultipleSlides
                              ? isBottomVignette
                                ? 'px-16 pt-6 pb-8'
                                : 'px-16 pt-3 pb-7'
                              : 'px-8 py-4'
                            : hasMultipleSlides
                              ? isBottomVignette
                                ? 'px-11 sm:px-14 lg:px-16 pt-10 pb-8 sm:pt-12 sm:pb-9 lg:pt-6 lg:pb-8'
                                : 'px-11 sm:px-14 lg:px-16 pt-3.5 pb-8 sm:pt-5 sm:pb-9 lg:pt-3 lg:pb-7'
                              : 'px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-4'
                      }`}
                    >
                      <div
                        style={
                          isBentoGlass && !isNoBg
                            ? {
                                background: toColorWithOpacity(
                                  colors.from,
                                  0.56 * (slideBgOpacity ?? 1)
                                ),
                              }
                            : undefined
                        }
                        className={`${
                          isBottomVignette
                            ? isMobilePreview
                              ? 'max-w-[96%]'
                              : isDesktopPreview
                                ? 'max-w-[68%]'
                                : 'max-w-[96%] sm:max-w-[74%] lg:max-w-[68%]'
                            : isMobilePreview
                              ? 'max-w-[94%]'
                              : isDesktopPreview
                                ? 'max-w-[56%]'
                                : 'max-w-[94%] sm:max-w-[64%] lg:max-w-[56%]'
                        } ${isCategorySized ? 'space-y-1 sm:space-y-1.5' : 'space-y-2 sm:space-y-2.5'} ${
                          isBentoGlass
                            ? `backdrop-blur-xl rounded-2xl ${isCategorySized ? 'p-3 sm:p-4' : 'p-4 sm:p-5'} border shadow-[0_18px_42px_-12px_rgba(15,23,42,0.48),inset_0_1px_0_rgba(255,255,255,0.32)] ${
                                isNoBg
                                  ? 'bg-white/78 dark:bg-slate-950/78 border-white/80 dark:border-white/15'
                                  : 'border-white/30'
                              }`
                            : ''
                        }`}
                      >
                        {renderTextColumnContent()}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Flechas sutiles e indicadores de puntos */}
            {hasMultipleSlides && (
              <>
                <button
                  type="button"
                  onClick={() => goToSlide(currentSlide - 1)}
                  className={`flex items-center justify-center absolute left-2 sm:left-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full cursor-pointer sm:opacity-80 group-hover/hero:opacity-100 ${
                    isActiveNoBg
                      ? 'glass-btn-icon text-slate-800 dark:text-white'
                      : 'glass-btn-overlay'
                  }`}
                  title="Diapositiva anterior"
                  aria-label="Diapositiva anterior"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => goToSlide(currentSlide + 1)}
                  className={`flex items-center justify-center absolute right-2 sm:right-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full cursor-pointer sm:opacity-80 group-hover/hero:opacity-100 ${
                    isActiveNoBg
                      ? 'glass-btn-icon text-slate-800 dark:text-white'
                      : 'glass-btn-overlay'
                  }`}
                  title="Diapositiva siguiente"
                  aria-label="Diapositiva siguiente"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>

                <div
                  role="tablist"
                  aria-label="Selector de diapositivas"
                  className={`absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full ${
                    isActiveNoBg
                      ? 'bg-white/78 dark:bg-slate-900/78 backdrop-blur-md border border-white/85 dark:border-white/15 shadow-sm'
                      : 'glass-carousel-dots'
                  }`}
                >
                  {slides.map((slide, idx) => {
                    const isActive = currentSlide === idx;
                    const showAnimatedProgress =
                      isActive && !prefersReducedMotion && effectiveAutoplaySeconds > 0;
                    return (
                      <button
                        key={slide.id || idx}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`Ir a la diapositiva ${idx + 1}: ${slide.title}`}
                        onClick={() => goToSlide(idx)}
                        className={`relative overflow-hidden h-1.5 rounded-full transition-all cursor-pointer ${
                          isActive
                            ? isActiveNoBg
                              ? 'w-7 bg-slate-300/90 dark:bg-slate-700'
                              : 'w-7 bg-white/35 shadow-xs'
                            : isActiveNoBg
                              ? 'w-1.5 bg-slate-400/75 hover:bg-slate-600'
                              : 'w-1.5 bg-white/55 hover:bg-white/85'
                        }`}
                        title={`Placa ${idx + 1}`}
                      >
                        {isActive &&
                          (showAnimatedProgress ? (
                            <span
                              key={`hero-dot-${currentSlide}-${timerResetKey}`}
                              style={{
                                animationDuration: `${Math.max(1, effectiveAutoplaySeconds)}s`,
                                animationPlayState:
                                  isEffectivelyPaused || !canAutoplay ? 'paused' : 'running',
                              }}
                              className={`block w-full h-full rounded-full carousel-dot-progress ${
                                isActiveNoBg ? 'bg-slate-800 dark:bg-white' : 'bg-white'
                              }`}
                            />
                          ) : (
                            <span
                              className={`block w-full h-full rounded-full ${
                                isActiveNoBg ? 'bg-slate-800 dark:bg-white' : 'bg-white'
                              }`}
                            />
                          ))}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
});
