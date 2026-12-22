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
  HeroSecondaryBannerConfig,
  HeroShapePreset,
  HeroSizePreset,
  HeroSlideConfig,
  HeroWidthMode,
  normalizeHeroStyleConfig,
} from '../config/heroBannerConfig';
import {
  HeroDeviceSettingsOverride,
  resolveHeroSettingsForDevice,
  resolveHeroSlideForDevice,
} from '../config/responsiveBannerConfig';
import { useStorefrontViewport } from '../utils/useStorefrontViewport';
import { SecondaryBannersStack } from './SecondaryBannersStack';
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
import { BannerCloudinaryVideoConfig } from '../utils/video';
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
    case 'custom':
      return 'w-full mx-auto px-3 sm:px-4 pt-3 mb-6';
    case 'contained':
    default:
      return 'max-w-7xl mx-auto px-3 sm:px-4 pt-3 mb-6';
  }
}

const DESKTOP_SPAN_MAP: Record<number, string> = {
  2: 'col-span-2',
  3: 'col-span-3',
  4: 'col-span-4',
  5: 'col-span-5',
  6: 'col-span-6',
  7: 'col-span-7',
  8: 'col-span-8',
  9: 'col-span-9',
  10: 'col-span-10',
  11: 'col-span-11',
  12: 'col-span-12',
};

const LG_SPAN_MAP: Record<number, string> = {
  2: 'lg:col-span-2',
  3: 'lg:col-span-3',
  4: 'lg:col-span-4',
  5: 'lg:col-span-5',
  6: 'lg:col-span-6',
  7: 'lg:col-span-7',
  8: 'lg:col-span-8',
  9: 'lg:col-span-9',
  10: 'lg:col-span-10',
  11: 'lg:col-span-11',
  12: 'lg:col-span-12',
};

function getHeroSizeAspectConfig(
  style: HeroBannerStyleConfig,
  previewViewport?: 'mobile' | 'desktop',
  hasSideBySideSecondaryStack?: boolean,
  secondarySpanCols = 4,
  hasIndependentSecondaryHeight = false,
  heroSpanCols = 12
): {
  aspectClass: string;
  secondaryStackClass: string;
  dimensionStyle: React.CSSProperties;
  responsiveAspectRatios: ResponsiveVideoAspectMap;
} {
  const aspectPreset = style.aspectPreset || 'auto';
  const hasFixedAspectRatio = aspectPreset !== 'auto' && aspectPreset !== 'custom';
  const defaultStackHeight =
    style.sizePreset === 'compact'
      ? 268
      : style.sizePreset === 'expanded'
        ? 404
        : style.sizePreset === 'cinematic'
          ? 460
          : 344;
  const resolvedDesktopPx =
    typeof style.desktopHeightPx === 'number' && style.desktopHeightPx > 0
      ? style.desktopHeightPx
      : aspectPreset === 'custom'
        ? 344
        : hasSideBySideSecondaryStack
          ? defaultStackHeight
          : style.sizePreset === 'compact'
            ? 220
            : style.sizePreset === 'expanded'
              ? 380
              : style.sizePreset === 'cinematic'
                ? 440
                : undefined;

  const hasExplicitDesktopHeight =
    Boolean(resolvedDesktopPx) ||
    aspectPreset === 'custom' ||
    (!hasFixedAspectRatio &&
      (Boolean(hasSideBySideSecondaryStack) || style.sizePreset !== 'standard'));

  const resolvedMobilePx =
    typeof style.mobileHeightPx === 'number' && style.mobileHeightPx > 0
      ? style.mobileHeightPx
      : undefined;

  const dimensionStyle: React.CSSProperties = {
    ...(resolvedDesktopPx
      ? ({ '--hero-h-d': `${resolvedDesktopPx}px` } as React.CSSProperties)
      : {}),
    ...(resolvedMobilePx
      ? ({ '--hero-h-m': `${resolvedMobilePx}px` } as React.CSSProperties)
      : {}),
  };

  const aspectClassMap: Record<string, string> = {
    '16/9': 'lg:aspect-video',
    '21/9': 'lg:aspect-[21/9]',
    '32/9': 'lg:aspect-[32/9]',
    '4/3': 'lg:aspect-[4/3]',
    '3/1': 'lg:aspect-[3/1]',
    '1/1': 'lg:aspect-square',
  };
  const previewDesktopAspectMap: Record<string, string> = {
    '16/9': 'aspect-video',
    '21/9': 'aspect-[21/9]',
    '32/9': 'aspect-[32/9]',
    '4/3': 'aspect-[4/3]',
    '3/1': 'aspect-[3/1]',
    '1/1': 'aspect-square',
  };

  const mobileAspectMap: Record<string, string> = {
    '16/9': 'aspect-video',
    '4/3': 'aspect-[4/3]',
    '1/1': 'aspect-square',
    '21/9': 'aspect-[21/9]',
    '32/9': 'aspect-[32/9]',
    '3/1': 'aspect-[3/1]',
  };

  const mobileClass = resolvedMobilePx
    ? 'h-[var(--hero-h-m)]'
    : aspectPreset !== 'auto' &&
        aspectPreset !== 'custom' &&
        mobileAspectMap[aspectPreset]
      ? mobileAspectMap[aspectPreset]
      : 'aspect-video';

  const resolvedMobileAspectRatio =
    aspectPreset !== 'auto' &&
    aspectPreset !== 'custom' &&
    mobileAspectMap[aspectPreset]
      ? aspectPreset
      : '16/9';

  if (previewViewport === 'mobile') {
    return {
      aspectClass: mobileClass,
      secondaryStackClass: 'hidden',
      dimensionStyle,
      responsiveAspectRatios: {
        mobile: resolvedMobileAspectRatio,
        tablet: resolvedMobileAspectRatio,
        desktop: resolvedMobileAspectRatio,
      },
    };
  }

  const desktopOnlyClass = hasExplicitDesktopHeight
    ? 'h-[var(--hero-h-d)]'
    : aspectPreset !== 'auto' && previewDesktopAspectMap[aspectPreset]
      ? previewDesktopAspectMap[aspectPreset]
      : 'aspect-[32/9]';

  const dSecSpan = DESKTOP_SPAN_MAP[secondarySpanCols] || 'col-span-4';
  const lgSecSpan = LG_SPAN_MAP[secondarySpanCols] || 'lg:col-span-4';

  const defaultAutoDesktopRatio =
    hasSideBySideSecondaryStack
      ? heroSpanCols <= 6
        ? '16/9'
        : '21/9'
      : '32/9';
  const resolvedDesktopAspectRatio =
    aspectPreset !== 'auto' && aspectPreset !== 'custom'
      ? aspectPreset
      : defaultAutoDesktopRatio;

  if (previewViewport === 'desktop') {
    return {
      aspectClass: desktopOnlyClass,
      secondaryStackClass: hasIndependentSecondaryHeight
        ? `${dSecSpan} min-h-[var(--hero-h-d)]`
        : hasFixedAspectRatio
          ? `${dSecSpan} h-full`
          : `${dSecSpan} h-[var(--hero-h-d)]`,
      dimensionStyle,
      responsiveAspectRatios: {
        mobile: '16/9',
        tablet: '16/9',
        desktop: resolvedDesktopAspectRatio,
      },
    };
  }

  const responsiveDesktopClass = hasExplicitDesktopHeight
    ? 'lg:aspect-auto lg:h-[var(--hero-h-d)]'
    : aspectPreset !== 'auto' && aspectClassMap[aspectPreset]
      ? `lg:h-auto ${aspectClassMap[aspectPreset]}`
      : 'lg:h-auto lg:aspect-[32/9]';

  const secondaryStackClass = hasIndependentSecondaryHeight
    ? `hidden lg:block ${lgSecSpan} lg:min-h-[var(--hero-h-d)]`
    : hasFixedAspectRatio
      ? `hidden lg:block ${lgSecSpan} lg:h-full`
      : hasSideBySideSecondaryStack &&
          !resolvedDesktopPx &&
          style.sizePreset === 'standard'
        ? `hidden lg:block ${lgSecSpan} lg:h-[344px] xl:h-[368px]`
        : `hidden lg:block ${lgSecSpan} lg:h-[var(--hero-h-d)]`;

  const heroClass =
    hasSideBySideSecondaryStack &&
    !resolvedDesktopPx &&
    !resolvedMobilePx &&
    style.sizePreset === 'standard' &&
    aspectPreset === 'auto'
      ? 'aspect-video lg:aspect-auto lg:h-[344px] xl:h-[368px]'
      : `${mobileClass} ${responsiveDesktopClass}`;

  return {
    aspectClass: heroClass,
    secondaryStackClass,
    dimensionStyle,
    responsiveAspectRatios: {
      mobile: '16/9',
      tablet: '16/9',
      desktop: resolvedDesktopAspectRatio,
    },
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
          ? 'border-b border-slate-200/80 dark:border-slate-700/80'
          : 'border border-slate-200/80 dark:border-slate-700/80',
    };
  }

  if (shapePreset === 'pill-organic') {
    return {
      containerRadiusClass: 'rounded-[28px] sm:rounded-[38px]',
      borderClass: 'border border-slate-200/80 dark:border-slate-700/80',
    };
  }

  if (shapePreset === 'asymmetric-wave') {
    return {
      containerRadiusClass:
        'rounded-tl-[38px] rounded-tr-[10px] rounded-br-[38px] rounded-bl-[10px]',
      borderClass: 'border border-slate-200/80 dark:border-slate-700/80',
    };
  }

  if (shapePreset === 'framed-floating') {
    return {
      containerRadiusClass: 'rounded-[24px]',
      borderClass: isActiveNoBg
        ? 'border-2 border-slate-300/90 dark:border-slate-700 ring-1 ring-slate-200/60 dark:ring-slate-700/60'
        : 'border border-white/30 ring-1 ring-white/20',
    };
  }

  return {
    containerRadiusClass:
      widthMode === 'full' ? 'rounded-none sm:rounded-[20px]' : 'rounded-[20px]',
    borderClass: 'border border-slate-200/80 dark:border-slate-700/80',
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
  mobileVideoUrl?: string;
  posterUrl?: string;
  title: string;
  isActiveSlide: boolean;
  isViewportVisible?: boolean;
  prefersSaveData?: boolean;
  isMobileViewport?: boolean;
  aspectRatio?: string;
  responsiveAspectRatios?: ResponsiveVideoAspectMap;
  cloudinaryConfig?: BannerCloudinaryVideoConfig;
  previewViewport?: 'mobile' | 'desktop';
  onVideoError: () => void;
  muteButtonPositionClass?: string;
}

const HeroBannerVideoLayer: React.FC<HeroBannerVideoLayerProps> = ({
  videoUrl,
  mobileVideoUrl,
  posterUrl,
  title,
  isActiveSlide,
  isViewportVisible = true,
  prefersSaveData = false,
  isMobileViewport = false,
  aspectRatio,
  responsiveAspectRatios,
  cloudinaryConfig,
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

  const effectiveVideoUrl =
    isMobileViewport && mobileVideoUrl?.trim()
      ? mobileVideoUrl.trim()
      : (videoUrl || '').trim();
  const parsedVideo = useMemo(
    () => parseVideoSource(effectiveVideoUrl),
    [effectiveVideoUrl]
  );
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
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full aspect-video min-h-full border-0 pointer-events-none scale-[1.08]"
        />
      </div>
    );
  }

  return (
    <>
      <div className="absolute inset-0 w-full h-full overflow-hidden bg-transparent pointer-events-none select-none">
        <ResponsiveBannerVideo
          src={effectiveVideoUrl || parsedVideo.src}
          poster={posterUrl || undefined}
          title={title}
          aspectRatio={aspectRatio || '16/9'}
          responsiveAspectRatios={responsiveAspectRatios}
          cloudinaryConfig={cloudinaryConfig}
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
          className="absolute inset-0 z-25 flex items-center justify-center bg-transparent transition-colors cursor-pointer pointer-events-auto"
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
  showSecondaryBanners?: boolean;
  secondaryBanners?: HeroSecondaryBannerConfig[];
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
  desktopOverride?: HeroDeviceSettingsOverride;
  mobileOverride?: HeroDeviceSettingsOverride;
}

export const HeroBanner: React.FC<HeroBannerProps> = React.memo(({
  onSelectCategory,
  scrollToCatalog,
  products = [],
  onSelectProduct,
  onNavigateLink,
  slides: propSlides,
  showSecondaryBanners = true,
  secondaryBanners,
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
  desktopOverride,
  mobileOverride,
}) => {
  const activeViewport = useStorefrontViewport(previewViewport);

  const deviceResolvedProps = useMemo(() => {
    if (!desktopOverride && !mobileOverride) return null;
    return resolveHeroSettingsForDevice(
      {
        isActive,
        inactiveMode,
        replacementGridTitle,
        replacementGridSubtitle,
        replacementProductIds,
        replacementMaxItems,
        autoplaySeconds,
        showSecondaryBanners,
        secondaryBanners,
        countdown,
        style: styleConfig || DEFAULT_HERO_STYLE_CONFIG,
        slides:
          propSlides && propSlides.length > 0 ? propSlides : DEFAULT_HERO_SLIDES,
        desktopOverride,
        mobileOverride,
      },
      activeViewport
    );
  }, [
    desktopOverride,
    mobileOverride,
    isActive,
    inactiveMode,
    replacementGridTitle,
    replacementGridSubtitle,
    replacementProductIds,
    replacementMaxItems,
    autoplaySeconds,
    showSecondaryBanners,
    secondaryBanners,
    countdown,
    styleConfig,
    propSlides,
    activeViewport,
  ]);

  const effectiveIsActive = deviceResolvedProps
    ? deviceResolvedProps.isActive !== false
    : isActive;
  const effectiveInactiveMode = deviceResolvedProps
    ? deviceResolvedProps.inactiveMode || 'product-grid'
    : inactiveMode;
  const effectiveReplacementGridTitle = deviceResolvedProps
    ? deviceResolvedProps.replacementGridTitle
    : replacementGridTitle;
  const effectiveReplacementGridSubtitle = deviceResolvedProps
    ? deviceResolvedProps.replacementGridSubtitle
    : replacementGridSubtitle;
  const effectiveReplacementProductIds = deviceResolvedProps
    ? deviceResolvedProps.replacementProductIds
    : replacementProductIds;
  const effectiveReplacementMaxItems = deviceResolvedProps
    ? deviceResolvedProps.replacementMaxItems ?? 4
    : replacementMaxItems;
  const effectiveAutoplayProp = deviceResolvedProps
    ? deviceResolvedProps.autoplaySeconds ?? HERO_AUTOPLAY_SECONDS
    : autoplaySeconds;
  const effectiveCountdown = deviceResolvedProps
    ? deviceResolvedProps.countdown || DEFAULT_HERO_COUNTDOWN
    : countdown;
  const effectiveShowSecondary = deviceResolvedProps
    ? deviceResolvedProps.showSecondaryBanners !== false
    : showSecondaryBanners !== false;
  const effectiveSecondaryList = deviceResolvedProps
    ? deviceResolvedProps.secondaryBanners
    : secondaryBanners;
  const effectiveStyleProp = deviceResolvedProps
    ? deviceResolvedProps.style
    : styleConfig;

  const rawSlides = deviceResolvedProps
    ? deviceResolvedProps.slides
    : propSlides && propSlides.length > 0
      ? propSlides
      : DEFAULT_HERO_SLIDES;
  const slides = useMemo(
    () =>
      rawSlides
        .map((s) => resolveHeroSlideForDevice(s, activeViewport))
        .filter((s) => s.isActive !== false),
    [rawSlides, activeViewport]
  );
  const activeSecondaryBanners = useMemo(
    () =>
      effectiveShowSecondary && Array.isArray(effectiveSecondaryList)
        ? effectiveSecondaryList.filter((b) => b.isActive !== false).slice(0, 6)
        : [],
    [effectiveShowSecondary, effectiveSecondaryList]
  );
  const isPreviewMode = Boolean(previewOnly || previewViewport);

  const resolvedStyle = useMemo(
    () => normalizeHeroStyleConfig(effectiveStyleProp || DEFAULT_HERO_STYLE_CONFIG),
    [effectiveStyleProp]
  );
  const desktopGridLayout = resolvedStyle.desktopGridLayout || 'hero-left';
  const isHeroOnlyLayout = desktopGridLayout === 'hero-only';
  const hasDesktopSecondaryStack =
    activeSecondaryBanners.length > 0 &&
    previewViewport !== 'mobile' &&
    !isHeroOnlyLayout;
  const isSideBySideLayout =
    hasDesktopSecondaryStack &&
    (desktopGridLayout === 'hero-left' || desktopGridLayout === 'hero-right');
  const isStackedRowLayout =
    hasDesktopSecondaryStack &&
    (desktopGridLayout === 'hero-top' || desktopGridLayout === 'hero-bottom');
  const isBentoSplitLayout =
    hasDesktopSecondaryStack && desktopGridLayout === 'bento-split';

  const replacementProducts = useMemo(() => {
    const maxItems =
      typeof effectiveReplacementMaxItems === 'number' &&
      Number.isFinite(effectiveReplacementMaxItems)
        ? Math.max(2, Math.min(8, Math.round(effectiveReplacementMaxItems)))
        : 4;
    const activePool = products.filter((p) => p.isActive !== false);
    const chosen: Product[] = [];
    const seen = new Set<string>();
    if (Array.isArray(effectiveReplacementProductIds)) {
      for (const pid of effectiveReplacementProductIds) {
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
  }, [products, effectiveReplacementProductIds, effectiveReplacementMaxItems]);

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

  const sectionRef = useRef<HTMLElement>(null);
  const resumeTimerRef = useRef<number | null>(null);

  const isMobileViewport = activeViewport === 'mobile';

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
    if (effectiveAutoplayProp === undefined || effectiveAutoplayProp === null) {
      return HERO_AUTOPLAY_SECONDS;
    }
    const numeric = Number(effectiveAutoplayProp);
    if (!Number.isFinite(numeric)) return HERO_AUTOPLAY_SECONDS;
    return Math.max(0, Math.min(60, numeric));
  }, [effectiveAutoplayProp]);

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

  const countdownBg1 = sanitizeHexColor(effectiveCountdown?.bgColor);
  const countdownBg2 = sanitizeHexColor(effectiveCountdown?.bgColorEnd);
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
            background: `linear-gradient(to right, ${toColorWithOpacity(countdownFrom, activeSlideBgOpacity)}, ${toColorWithOpacity(countdownVia, activeSlideBgOpacity)}, ${toColorWithOpacity(countdownTo, activeSlideBgOpacity)})`,
          }
        : undefined;

  const hasMultipleSlides = slides.length > 1;
  const splitPreset = resolvedStyle.desktopSplitPreset || '8-4';
  const heroSpanCols =
    splitPreset === '9-3'
      ? 9
      : splitPreset === '7-5'
        ? 7
        : splitPreset === '6-6'
          ? 6
          : splitPreset === 'custom'
            ? Math.max(4, Math.min(10, resolvedStyle.desktopHeroColSpan ?? 8))
            : 8;
  const secondarySpanCols = Math.max(2, 12 - heroSpanCols);
  const desktopGridGapPx = resolvedStyle.desktopGridGapPx ?? 14;
  const hasIndependentSecondaryHeight = activeSecondaryBanners.some(
    (b) =>
      (typeof b.desktopHeightPx === 'number' && Number.isFinite(b.desktopHeightPx)) ||
      (b.aspectPreset && b.aspectPreset !== 'auto')
  );

  const widthWrapperClass = getWidthWrapperClass(
    resolvedStyle.widthMode,
    previewViewport
  );
  const {
    aspectClass: heroAspectClass,
    secondaryStackClass,
    dimensionStyle: heroDimensionStyle,
    responsiveAspectRatios: heroAspectRatios,
  } = getHeroSizeAspectConfig(
    resolvedStyle,
    previewViewport,
    isSideBySideLayout,
    secondarySpanCols,
    hasIndependentSecondaryHeight,
    heroSpanCols
  );
  const customWidthSectionStyle: React.CSSProperties | undefined =
    resolvedStyle.widthMode === 'custom' &&
    typeof resolvedStyle.customMaxWidthPx === 'number' &&
    previewViewport !== 'mobile'
      ? { maxWidth: `${resolvedStyle.customMaxWidthPx}px` }
      : undefined;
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

  const gridBgColor = sanitizeHexColor(resolvedStyle.gridBgColor);
  const gridBgColorEnd = sanitizeHexColor(resolvedStyle.gridBgColorEnd);
  const gridBorderColor = sanitizeHexColor(resolvedStyle.gridBorderColor);
  const gridBg1Alpha = gridBgColor ? (hexToRgba(gridBgColor)?.a ?? 1) : 0;
  const gridBg2Alpha = gridBgColorEnd ? (hexToRgba(gridBgColorEnd)?.a ?? 1) : 0;
  const hasVisibleCustomGridBg = gridBg1Alpha > 0 || gridBg2Alpha > 0;
  const hasCustomGridBg = Boolean(gridBgColor || gridBgColorEnd);
  const hasCustomGridBorder =
    Boolean(gridBorderColor) && (hexToRgba(gridBorderColor!)?.a ?? 1) > 0;
  const gridNoShadow = Boolean(resolvedStyle.gridNoShadow);
  const explicitGridBgOpacity =
    typeof resolvedStyle.gridBgOpacity === 'number' &&
    Number.isFinite(resolvedStyle.gridBgOpacity)
      ? Math.max(0, Math.min(1, resolvedStyle.gridBgOpacity))
      : undefined;

  if (effectiveIsActive === false) {
    if (effectiveInactiveMode === 'hidden') {
      if (!isPreviewMode) {
        return null;
      }
      return (
        <section className={widthWrapperClass} aria-label="Banner principal oculto">
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/40 p-6 text-center space-y-1.5">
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
      typeof effectiveReplacementGridTitle === 'string'
        ? effectiveReplacementGridTitle.trim()
        : 'Selección Destacada de la Tienda';
    const resolvedGridSubtitle =
      typeof effectiveReplacementGridSubtitle === 'string'
        ? effectiveReplacementGridSubtitle.trim()
        : 'Productos seleccionados con stock inmediato y entrega rápida';

    const repOp =
      explicitGridBgOpacity !== undefined
        ? hasCustomGridBg && !hasVisibleCustomGridBg
          ? 0
          : explicitGridBgOpacity
        : hasCustomGridBg
          ? Math.max(gridBg1Alpha, gridBg2Alpha)
          : 1;
    const hasCustomRepSettings =
      explicitGridBgOpacity !== undefined ||
      hasCustomGridBg ||
      hasCustomGridBorder ||
      gridNoShadow;
    const useGlassRep = !hasCustomRepSettings || repOp >= 0.15;
    const isDarkRepCustom =
      hasVisibleCustomGridBg &&
      repOp >= 0.45 &&
      !isLightOpaqueColor(gridBgColor || gridBgColorEnd);

    const repContainerStyle: React.CSSProperties | undefined = hasCustomRepSettings
      ? {
          ...(hasVisibleCustomGridBg
            ? gridBgColor && gridBgColorEnd
              ? {
                  backgroundImage: `linear-gradient(to bottom, ${toColorWithOpacity(gridBgColor, explicitGridBgOpacity ?? 1)}, ${toColorWithOpacity(gridBgColorEnd, explicitGridBgOpacity ?? 1)})`,
                  backgroundColor: 'transparent',
                }
              : {
                  backgroundColor: toColorWithOpacity(
                    (gridBgColor || gridBgColorEnd)!,
                    explicitGridBgOpacity ?? 1
                  ),
                  backgroundImage: 'none',
                }
            : hasCustomGridBg
              ? { backgroundColor: 'transparent', backgroundImage: 'none' }
              : ({
                  '--hero-rep-a': String(repOp),
                } as React.CSSProperties)),
          ...(hasCustomGridBorder ? { borderColor: gridBorderColor } : {}),
          ...(repOp === 0 || gridNoShadow
            ? {
                ...(repOp === 0
                  ? { backdropFilter: 'none', WebkitBackdropFilter: 'none' }
                  : {}),
                boxShadow: 'none',
              }
            : {}),
        }
      : undefined;

    return (
      <section
        ref={sectionRef}
        className={`${widthWrapperClass}${gridNoShadow ? ' no-grid-shadows' : ''}`}
        aria-label={resolvedGridTitle}
      >
        {effectiveCountdown?.enabled && (
          <div
            style={countdownWrapperStyle}
            className={`mb-2.5 rounded-2xl overflow-hidden border border-white/35 dark:border-white/15 backdrop-blur-md ${
              hasCustomCountdownBg
                ? ''
                : isActiveNoBg
                  ? 'bg-transparent'
                  : activeColors.hasCustomBg || activeSlideBgOpacity < 1
                    ? ''
                    : `bg-gradient-to-r ${activeSlideGradient}`
            }`}
          >
            <CountdownTimer
              enabled={Boolean(effectiveCountdown?.enabled)}
              title={effectiveCountdown?.title}
              expiresAt={effectiveCountdown?.expiresAt || DEFAULT_HERO_COUNTDOWN.expiresAt}
              timerColor={effectiveCountdown?.timerColor}
              timerOpacity={effectiveCountdown?.timerOpacity}
              isLightBackground={isLightCountdownBg}
              onActionClick={scrollToCatalog || (() => onSelectCategory('all'))}
            />
          </div>
        )}

        <div
          style={repContainerStyle}
          className={`rounded-2xl border ${
            hasCustomGridBorder
              ? ''
              : hasCustomRepSettings && repOp === 0
                ? 'border-transparent'
                : 'border-white/85 dark:border-white/14'
          } ${
            hasVisibleCustomGridBg
              ? ''
              : hasCustomRepSettings
                ? 'bg-[rgba(248,250,252,var(--hero-rep-a))] dark:bg-[rgba(15,23,42,var(--hero-rep-a))]'
                : 'bg-transparent'
          } p-3 sm:p-4 space-y-3 transition-colors`}
        >
          <div
            className={`flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b ${
              isDarkRepCustom
                ? 'border-white/15'
                : 'border-sky-100/80 dark:border-white/10'
            }`}
          >
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <Sparkles
                  className={`w-4 h-4 shrink-0 ${
                    isDarkRepCustom
                      ? 'text-sky-300'
                      : 'text-[#0284C7] dark:text-sky-400'
                  }`}
                />
                {Boolean(resolvedGridTitle) && (
                  <h2
                    className={`text-sm sm:text-lg font-extrabold tracking-tight truncate ${
                      isDarkRepCustom ? 'text-white' : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {resolvedGridTitle}
                  </h2>
                )}
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md leading-none glass-badge-sky shrink-0">
                  DESTACADOS
                </span>
              </div>
              {resolvedGridSubtitle && (
                <p
                  className={`text-[11px] sm:text-xs line-clamp-1 ${
                    isDarkRepCustom
                      ? 'text-slate-200'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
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
      style={customWidthSectionStyle}
      className={`${widthWrapperClass}${gridNoShadow ? ' no-grid-shadows' : ''}`}
      aria-roledescription="carrusel"
      aria-label="Banner principal de ofertas"
    >
      {/* Active Promotion Countdown Widget (separated above so the hero card maintains exact Category Banner height) */}
      {effectiveCountdown?.enabled && (
        <div
          style={countdownWrapperStyle}
          className={`mb-2.5 rounded-2xl overflow-hidden border border-white/35 dark:border-white/15 backdrop-blur-md ${
            hasCustomCountdownBg
              ? ''
              : isActiveNoBg
                ? 'bg-transparent'
                : activeColors.hasCustomBg || activeSlideBgOpacity < 1
                  ? ''
                  : `bg-gradient-to-r ${activeSlideGradient}`
          }`}
        >
          <CountdownTimer
            enabled={Boolean(effectiveCountdown?.enabled)}
            title={effectiveCountdown?.title}
            expiresAt={effectiveCountdown?.expiresAt || DEFAULT_HERO_COUNTDOWN.expiresAt}
            timerColor={effectiveCountdown?.timerColor}
            timerOpacity={effectiveCountdown?.timerOpacity}
            isLightBackground={isLightCountdownBg}
            onActionClick={scrollToCatalog || (() => onSelectCategory('all'))}
          />
        </div>
      )}

      {(() => {
        const heroWidthPct =
          !isSideBySideLayout &&
          !isBentoSplitLayout &&
          previewViewport !== 'mobile' &&
          typeof resolvedStyle.desktopHeroWidthPct === 'number' &&
          resolvedStyle.desktopHeroWidthPct < 100
            ? resolvedStyle.desktopHeroWidthPct
            : undefined;
        const heroColsDesktopClass = DESKTOP_SPAN_MAP[heroSpanCols] || 'col-span-8';
        const heroColsLgClass = LG_SPAN_MAP[heroSpanCols] || 'lg:col-span-8';

        const activeGridOp =
          explicitGridBgOpacity !== undefined
            ? hasCustomGridBg && !hasVisibleCustomGridBg
              ? 0
              : explicitGridBgOpacity
            : hasCustomGridBg
              ? Math.max(gridBg1Alpha, gridBg2Alpha)
              : 0;
        const showGridSurface = activeGridOp > 0 || hasCustomGridBorder;
        const useGlassGrid = showGridSurface && activeGridOp >= 0.15;

        const baseLayoutClass = isBentoSplitLayout
          ? previewViewport === 'desktop'
            ? 'grid grid-cols-12 grid-flow-dense items-stretch'
            : 'grid grid-cols-1 lg:grid-cols-12 lg:grid-flow-dense lg:items-stretch lg:[gap:var(--hero-grid-gap)]'
          : isStackedRowLayout
            ? previewViewport === 'desktop'
              ? 'flex flex-col'
              : 'flex flex-col lg:[gap:var(--hero-grid-gap)]'
            : isSideBySideLayout
              ? previewViewport === 'desktop'
                ? 'grid grid-cols-12 items-stretch'
                : 'grid grid-cols-1 lg:grid-cols-12 lg:[gap:var(--hero-grid-gap)] lg:items-stretch'
              : '';

        const gridSurfaceClass = showGridSurface
          ? `rounded-2xl border ${
              hasCustomGridBorder
                ? ''
                : activeGridOp > 0
                  ? 'border-white/75 dark:border-white/12'
                  : 'border-transparent'
            } ${
              activeGridOp > 0 && !hasVisibleCustomGridBg
                ? 'bg-[rgba(255,255,255,var(--hero-grid-a))] dark:bg-[rgba(15,23,42,var(--hero-grid-a))]'
                : ''
            } p-2 sm:p-3 transition-colors`
          : '';

        const outerContainerClass = [baseLayoutClass, gridSurfaceClass]
          .filter(Boolean)
          .join(' ');

        const gapStyle: React.CSSProperties | undefined =
          hasDesktopSecondaryStack
            ? previewViewport === 'desktop'
              ? { gap: `${desktopGridGapPx}px` }
              : ({ '--hero-grid-gap': `${desktopGridGapPx}px` } as React.CSSProperties)
            : undefined;

        const gridSurfaceStyle: React.CSSProperties | undefined = showGridSurface
          ? {
              ...(activeGridOp > 0
                ? hasVisibleCustomGridBg
                  ? gridBgColor && gridBgColorEnd
                    ? {
                        backgroundImage: `linear-gradient(to bottom, ${toColorWithOpacity(gridBgColor, explicitGridBgOpacity ?? 1)}, ${toColorWithOpacity(gridBgColorEnd, explicitGridBgOpacity ?? 1)})`,
                        backgroundColor: 'transparent',
                      }
                    : {
                        backgroundColor: toColorWithOpacity(
                          (gridBgColor || gridBgColorEnd)!,
                          explicitGridBgOpacity ?? 1
                        ),
                        backgroundImage: 'none',
                      }
                  : ({ '--hero-grid-a': String(activeGridOp) } as React.CSSProperties)
                : { backgroundColor: 'transparent', backgroundImage: 'none' }),
              ...(hasCustomGridBorder ? { borderColor: gridBorderColor } : {}),
              ...(activeGridOp === 0 || gridNoShadow
                ? {
                    ...(activeGridOp === 0
                      ? { backdropFilter: 'none', WebkitBackdropFilter: 'none' }
                      : {}),
                    boxShadow: 'none',
                  }
                : {}),
            }
          : undefined;

        const outerContainerStyle: React.CSSProperties | undefined =
          gapStyle || gridSurfaceStyle
            ? { ...(gapStyle || {}), ...(gridSurfaceStyle || {}) }
            : undefined;

        const heroCellClass = [
          isSideBySideLayout
            ? previewViewport === 'desktop'
              ? `${heroColsDesktopClass} h-full ${desktopGridLayout === 'hero-right' ? 'order-2' : 'order-1'}`
              : `${heroColsLgClass} lg:h-full ${desktopGridLayout === 'hero-right' ? 'order-1 lg:order-2' : 'order-1'}`
            : isBentoSplitLayout
              ? previewViewport === 'desktop'
                ? `${heroColsDesktopClass} h-full`
                : `${heroColsLgClass} lg:h-full`
              : isStackedRowLayout
                ? desktopGridLayout === 'hero-bottom'
                  ? previewViewport === 'desktop'
                    ? 'order-2'
                    : 'order-1 lg:order-2'
                  : 'order-1'
                : '',
          heroWidthPct
            ? previewViewport === 'desktop'
              ? 'w-[var(--hero-w-d)] mx-auto'
              : 'w-full lg:w-[var(--hero-w-d)] lg:mx-auto'
            : '',
        ]
          .filter(Boolean)
          .join(' ');

        const effectiveOuterShadow = gridNoShadow ? undefined : shapeClasses.outerShadowStyle;
        const heroCellStyle: React.CSSProperties | undefined =
          effectiveOuterShadow || heroWidthPct
            ? {
                ...(effectiveOuterShadow || {}),
                ...(heroWidthPct
                  ? ({ '--hero-w-d': `${heroWidthPct}%` } as React.CSSProperties)
                  : {}),
              }
            : undefined;

        return (
      <div style={outerContainerStyle} className={outerContainerClass}>
        <div style={heroCellStyle} className={heroCellClass}>
        {slides.length === 0 ? (
          <div
            className={`w-full ${heroAspectClass} ${shapeClasses.containerRadiusClass} border border-dashed border-slate-300 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-900/70 flex flex-col items-center justify-center p-6 text-center`}
          >
            <EyeOff className="w-5 h-5 text-slate-400 mb-1.5" />
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
              Todos los slides principales están desactivados
            </p>
          </div>
        ) : (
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
          style={{ ...shapeClasses.containerClipStyle, ...heroDimensionStyle }}
          className={`group/hero relative w-full ${heroAspectClass} ${shapeClasses.containerRadiusClass} ${shapeClasses.borderClass} overflow-hidden transition-all duration-300 ${
            isActiveNoBg
              ? 'bg-transparent'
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

                const cleanDesktopVideoUrl = (slide.videoUrl || '').trim();
                const cleanMobileVideoUrl = (slide.mobileVideoUrl || '').trim();
                const cleanVideoUrl =
                  isMobileViewport && cleanMobileVideoUrl
                    ? cleanMobileVideoUrl
                    : cleanDesktopVideoUrl;
                const parsedVideo = parseVideoSource(cleanVideoUrl);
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
                  redirectType: slide.redirectType,
                  productId: slide.productId,
                  linkUrl: slide.linkUrl,
                  categoryId: slide.targetCategory || 'all',
                  image: slide.isBrandArt ? undefined : slide.image,
                  title: slide.isBrandArt ? undefined : slide.title,
                  matchByImage: false,
                });

                const secondaryDestination = slide.secondaryCta
                  ? resolveBannerDestination(products, {
                      redirectType: slide.secondaryRedirectType,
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

                const overlay = slide.overlayLayout;
                const overlayHoriz = overlay?.horizontalAlign || 'left';
                const overlayVert =
                  overlay?.verticalAlign ||
                  (designStyle === 'bottom-vignette' ? 'bottom' : 'center');
                const overlayTextAlign = overlay?.textAlign || 'left';
                const overlayScale = overlay?.cardScale || 'standard';
                const overlaySurface = overlay?.cardSurface || 'auto';
                const overlayOpacityPct =
                  typeof overlay?.cardOpacity === 'number'
                    ? overlay.cardOpacity
                    : overlaySurface === 'solid-dark'
                      ? 86
                      : overlaySurface === 'solid-light'
                        ? 92
                        : 58;
                const overlayWidthPct =
                  typeof overlay?.cardWidthPct === 'number'
                    ? Math.max(35, Math.min(100, overlay.cardWidthPct))
                    : undefined;
                const overlayMediaSide = overlay?.mediaSide || 'right';
                const showOverlayBadge = overlay?.showBadge !== false;
                const showOverlaySubtitle = overlay?.showSubtitle !== false;
                const showOverlayExtra = overlay?.showExtra !== false;
                const showOverlayButtons = overlay?.showButtons !== false;

                const effectiveLightCardText =
                  overlaySurface === 'solid-light'
                    ? true
                    : overlaySurface === 'solid-dark'
                      ? false
                      : isNoBg || useLightContrast;

                const textAlignFlexClass =
                  overlayTextAlign === 'center'
                    ? 'text-center items-center'
                    : overlayTextAlign === 'right'
                      ? 'text-right items-end'
                      : 'text-left items-start';
                const buttonRowJustifyClass =
                  overlayTextAlign === 'center'
                    ? 'justify-center'
                    : overlayTextAlign === 'right'
                      ? 'justify-end'
                      : 'justify-start';
                const cardHorizMarginClass =
                  overlayHoriz === 'center'
                    ? 'mx-auto'
                    : overlayHoriz === 'right'
                      ? 'ml-auto'
                      : 'mr-auto';
                const cardVertFlexClass =
                  overlayVert === 'top'
                    ? 'items-start'
                    : overlayVert === 'bottom'
                      ? 'items-end'
                      : 'items-center';
                const scaleSpacingClass =
                  overlayScale === 'compact'
                    ? 'space-y-1'
                    : overlayScale === 'large'
                      ? 'space-y-2.5 sm:space-y-3'
                      : isCategorySized
                        ? 'space-y-1 sm:space-y-1.5'
                        : 'space-y-2 sm:space-y-2.5';
                const scalePaddingClass =
                  overlayScale === 'compact'
                    ? 'p-2.5 sm:p-3.5'
                    : overlayScale === 'large'
                      ? 'p-4 sm:p-6'
                      : isCategorySized
                        ? 'p-3 sm:p-4'
                        : 'p-4 sm:p-5';

                const resolveOverlayBoxPresentation = (defaultIsBoxed: boolean): {
                  className: string;
                  style?: React.CSSProperties;
                } => {
                  const isBoxed =
                    overlaySurface === 'none'
                      ? false
                      : overlaySurface === 'auto'
                        ? defaultIsBoxed
                        : true;
                  const widthStyle: React.CSSProperties | undefined = overlayWidthPct
                    ? { width: '100%', maxWidth: `${overlayWidthPct}%` }
                    : undefined;
                  if (!isBoxed) {
                    return { className: '', style: widthStyle };
                  }
                  const alpha = Math.max(0, Math.min(1, overlayOpacityPct / 100));
                  const surfaceType =
                    overlaySurface === 'auto' ? 'glass' : overlaySurface;

                  if (surfaceType === 'solid-dark') {
                    return {
                      className: `rounded-2xl ${scalePaddingClass} border border-white/15 backdrop-blur-md`,
                      style: {
                        ...widthStyle,
                        backgroundColor: `rgba(15, 23, 42, ${alpha})`,
                      },
                    };
                  }
                  if (surfaceType === 'solid-light') {
                    return {
                      className: `rounded-2xl ${scalePaddingClass} border border-slate-200/90 backdrop-blur-md`,
                      style: {
                        ...widthStyle,
                        backgroundColor: `rgba(255, 255, 255, ${alpha})`,
                      },
                    };
                  }
                  // glass
                  return {
                    className: `backdrop-blur-xl rounded-2xl ${scalePaddingClass} border ${
                      isNoBg
                        ? 'border-white/80 dark:border-white/15'
                        : 'border-white/30'
                    }`,
                    style: {
                      ...widthStyle,
                      background: isNoBg
                        ? `rgba(255, 255, 255, ${alpha})`
                        : toColorWithOpacity(
                            colors.from,
                            alpha * (slideBgOpacity ?? 1)
                          ),
                    },
                  };
                };

                const renderTextColumnContent = () => {
                  const customTitleColor = sanitizeHexColor(slide.titleColor);
                  const customSubtitleColor = sanitizeHexColor(slide.subtitleColor);
                  return (
                    <div className={`flex flex-col ${textAlignFlexClass} ${scaleSpacingClass}`}>
                      {showOverlayBadge && slide.badge && (() => {
                        const customBadgeStyle = getSolidBadgeStyle(slide.badgeColor);
                        return (
                          <div
                            style={customBadgeStyle}
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-xs ${
                              isCategorySized || overlayScale === 'compact'
                                ? 'text-[9.5px] sm:text-[11px]'
                                : overlayScale === 'large'
                                  ? 'text-[11px] sm:text-[13px]'
                                  : 'text-[10px] sm:text-xs'
                            } font-extrabold uppercase tracking-[0.08em] border ${
                              customBadgeStyle
                                ? ''
                                : effectiveLightCardText
                                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                                  : 'bg-[#F97316] text-white border-white/25'
                            }`}
                          >
                            <Zap
                              className={`w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0 ${
                                customBadgeStyle
                                  ? 'fill-current'
                                  : effectiveLightCardText
                                    ? 'text-slate-600 dark:text-slate-300'
                                    : 'fill-white text-white'
                              }`}
                            />
                            <span className="truncate max-w-[230px] sm:max-w-none">{slide.badge}</span>
                          </div>
                        );
                      })()}

                      {Boolean(slide.title?.trim()) &&
                        (idx === 0 ? (
                          <h1
                            style={customTitleColor ? { color: customTitleColor } : undefined}
                            className={`${titleSizeClass} tracking-tight font-black uppercase text-balance ${
                              customTitleColor
                                ? ''
                                : effectiveLightCardText
                                  ? 'text-slate-900'
                                  : 'text-white'
                            }`}
                          >
                            {slide.title}
                          </h1>
                        ) : (
                          <h2
                            style={customTitleColor ? { color: customTitleColor } : undefined}
                            className={`${titleSizeClass} tracking-tight font-black uppercase text-balance ${
                              customTitleColor
                                ? ''
                                : effectiveLightCardText
                                  ? 'text-slate-900'
                                  : 'text-white'
                            }`}
                          >
                            {slide.title}
                          </h2>
                        ))}

                      {showOverlaySubtitle && slide.subtitle && (
                        <p
                          style={customSubtitleColor ? { color: customSubtitleColor } : undefined}
                          className={`${
                            isCategorySized || overlayScale === 'compact'
                              ? 'text-[11px] sm:text-xs leading-snug line-clamp-1 sm:line-clamp-2'
                              : overlayScale === 'large'
                                ? 'text-sm sm:text-base leading-relaxed line-clamp-2 sm:line-clamp-3'
                                : 'text-xs sm:text-sm leading-relaxed line-clamp-2 sm:line-clamp-3'
                          } font-normal max-w-xl ${
                            customSubtitleColor
                              ? ''
                              : effectiveLightCardText
                                ? 'text-slate-700'
                                : 'text-white/90'
                          }`}
                        >
                          {slide.subtitle}
                        </p>
                      )}

                    {showOverlayExtra && slide.extra && (() => {
                      const customExtra = getShippingLabelStyle(slide.extraColor);
                      return (
                        <div
                          style={customExtra.isLightPill ? undefined : customExtra.style}
                          className={`flex items-center gap-1.5 ${buttonRowJustifyClass} ${
                            isCategorySized || overlayScale === 'compact'
                              ? 'text-[10px] sm:text-[11px]'
                              : 'text-[11px] sm:text-xs'
                          } font-medium ${
                            customExtra.style && !customExtra.isLightPill
                              ? ''
                              : effectiveLightCardText
                                ? 'text-slate-700'
                                : 'text-white/90'
                          }`}
                        >
                          <ShieldCheck
                            className={`w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 ${
                              customExtra.style && !customExtra.isLightPill
                                ? ''
                                : effectiveLightCardText
                                  ? 'text-slate-600'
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
                          cleanStyle={effectiveLightCardText}
                          isActiveSlide={isCurrent}
                        />
                      </div>
                    )}

                    {showOverlayButtons && (slide.ctaText || slide.secondaryCta) && (
                      <div className={`pt-0.5 flex flex-wrap items-center ${buttonRowJustifyClass} gap-1.5 sm:gap-2.5 pointer-events-auto relative z-20`}>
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
                              isCategorySized || overlayScale === 'compact'
                                ? 'min-h-[30px] sm:min-h-[34px] px-3 sm:px-4 py-1 text-[11px] sm:text-xs'
                                : 'min-h-[38px] sm:min-h-[42px] px-4 sm:px-5 py-2 text-xs sm:text-sm'
                            } font-bold rounded-xl cursor-pointer ${
                              effectiveLightCardText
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
                              isCategorySized || overlayScale === 'compact'
                                ? 'min-h-[30px] sm:min-h-[34px] px-2.5 sm:px-3.5 py-1 text-[11px] sm:text-xs'
                                : 'min-h-[38px] sm:min-h-[42px] px-3.5 sm:px-4 py-2 text-xs sm:text-sm'
                            } font-semibold rounded-xl cursor-pointer ${
                              effectiveLightCardText
                                ? 'glass-btn-surface text-slate-800 dark:text-slate-100'
                                : 'glass-btn-accent'
                            }`}
                          >
                            {slide.secondaryCta}
                          </a>
                        )}
                      </div>
                    )}
                    </div>
                  );
                };

                // ------------------------------------------------------------
                // DISEÑO 4: EDITORIAL 50/50 (SPLIT SIN SUPERPOSICIÓN)
                // ------------------------------------------------------------
                if (designStyle === 'split-editorial') {
                  const splitBox = resolveOverlayBoxPresentation(false);
                  const textOrderDesktop =
                    overlayMediaSide === 'left' ? 'order-2' : 'order-1';
                  const mediaOrderDesktop =
                    overlayMediaSide === 'left' ? 'order-1' : 'order-2';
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
                              ? `col-span-7 ${textOrderDesktop}`
                              : `order-2 sm:col-span-7 ${overlayMediaSide === 'left' ? 'sm:order-2' : 'sm:order-1'}`
                        } flex ${cardVertFlexClass} ${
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
                        <div
                          style={splitBox.style}
                          className={`${overlayWidthPct ? '' : 'max-w-xl w-full'} ${cardHorizMarginClass} ${splitBox.className}`}
                        >
                          {renderTextColumnContent()}
                        </div>
                      </div>

                      <div
                        className={`relative ${
                          isMobilePreview
                            ? 'order-1 h-24'
                            : isDesktopPreview
                              ? `col-span-5 ${mediaOrderDesktop} h-full min-h-full`
                              : `order-1 h-24 ${overlayMediaSide === 'left' ? 'sm:order-1' : 'sm:order-2'} sm:h-full sm:min-h-full sm:col-span-5`
                        } overflow-hidden ${
                          slide.isBrandArt
                            ? 'bg-white'
                            : 'bg-transparent'
                        }`}
                      >
                        {hasMedia ? (
                          isVideoMode ? (
                            <HeroBannerVideoLayer
                              videoUrl={slide.videoUrl}
                              mobileVideoUrl={slide.mobileVideoUrl}
                              posterUrl={resolvedPosterUrl}
                              title={slide.title || `Slide ${idx + 1}`}
                              isActiveSlide={isCurrent}
                              isViewportVisible={isInViewport}
                              prefersSaveData={prefersSaveData}
                              isMobileViewport={isMobileViewport}
                              previewViewport={previewViewport}
                              aspectRatio="16/9"
                              responsiveAspectRatios={{
                                mobile: '16/9',
                                tablet: '16/9',
                                desktop: '16/9',
                              }}
                              cloudinaryConfig={slide.videoCloudinary}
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
                              cloudinaryConfig={slide.videoCloudinary}
                              responsiveAspectRatios={{
                                mobile: '16/9',
                                tablet: '16/9',
                                desktop: '16/9',
                              }}
                              previewViewport={previewViewport}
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
                              className="w-full h-full object-cover"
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
                // DISEÑO 6: AURORA MESH O MODO MINIATURA INTEGRADA
                // ------------------------------------------------------------
                const useThumbnailShowcase =
                  designStyle === 'minimal-aurora' ||
                  slide.videoLayout === 'thumbnail';

                if (useThumbnailShowcase) {
                  const thumbBox = resolveOverlayBoxPresentation(
                    designStyle === 'bento-glass'
                  );
                  const auroraTextCol =
                    isMobilePreview
                      ? ''
                      : isDesktopPreview
                        ? `col-span-7 ${overlayMediaSide === 'left' ? 'order-2' : 'order-1'}`
                        : `sm:col-span-7 ${overlayMediaSide === 'left' ? 'sm:order-2' : 'sm:order-1'}`;
                  const auroraMediaCol =
                    isMobilePreview
                      ? 'w-full'
                      : isDesktopPreview
                        ? `col-span-5 flex ${overlayMediaSide === 'left' ? 'order-1 justify-start' : 'order-2 justify-end'}`
                        : `sm:col-span-5 flex ${overlayMediaSide === 'left' ? 'sm:order-1 sm:justify-start' : 'sm:order-2 sm:justify-end'}`;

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
                      className={`relative w-full h-full shrink-0 flex ${cardVertFlexClass} overflow-hidden ${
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
                        <div className={auroraTextCol}>
                          <div
                            style={thumbBox.style}
                            className={`${cardHorizMarginClass} ${thumbBox.className}`}
                          >
                            {renderTextColumnContent()}
                          </div>
                        </div>

                        {hasMedia && (
                          <div className={auroraMediaCol}>
                            <div
                              style={
                                slide.videoCloudinary?.aspectRatio &&
                                slide.videoCloudinary.aspectRatio !== 'auto'
                                  ? { aspectRatio: slide.videoCloudinary.aspectRatio }
                                  : undefined
                              }
                              className={`relative ${
                                slide.videoCloudinary?.aspectRatio &&
                                slide.videoCloudinary.aspectRatio !== 'auto'
                                  ? ''
                                  : 'aspect-video'
                              } w-full ${
                                isMobilePreview
                                  ? 'max-w-full'
                                  : isDesktopPreview
                                    ? 'max-w-[260px]'
                                    : isCategorySized
                                      ? 'max-w-[280px] lg:max-w-[240px]'
                                      : 'max-w-[340px] lg:max-w-[260px]'
                              } rounded-2xl overflow-hidden border ${
                                isNoBg
                                  ? 'border-white/80 dark:border-white/15 bg-transparent'
                                  : 'border-white/30 bg-transparent'
                              }`}
                            >
                              {isVideoMode ? (
                                <HeroBannerVideoLayer
                                  videoUrl={slide.videoUrl}
                                  mobileVideoUrl={slide.mobileVideoUrl}
                                  posterUrl={resolvedPosterUrl}
                                  title={slide.title || `Slide ${idx + 1}`}
                                  isActiveSlide={isCurrent}
                                  isViewportVisible={isInViewport}
                                  prefersSaveData={prefersSaveData}
                                  isMobileViewport={isMobileViewport}
                                  previewViewport={previewViewport}
                                  aspectRatio="16/9"
                                  responsiveAspectRatios={{
                                    mobile: '16/9',
                                    tablet: '16/9',
                                    desktop: '16/9',
                                  }}
                                  cloudinaryConfig={slide.videoCloudinary}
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
                                  cloudinaryConfig={slide.videoCloudinary}
                                  responsiveAspectRatios={{
                                    mobile: '16/9',
                                    tablet: '16/9',
                                    desktop: '16/9',
                                  }}
                                  previewViewport={previewViewport}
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
                                  className="w-full h-full object-cover"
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
                // - clean-image (Solo Fondo Limpio)
                // ------------------------------------------------------------
                const isCleanImage = designStyle === 'clean-image';
                const isBottomVignette = designStyle === 'bottom-vignette';
                const isBentoGlass = designStyle === 'bento-glass';
                const fullBleedBox = resolveOverlayBoxPresentation(isBentoGlass);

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
                    className={`relative w-full h-full shrink-0 ${heroAspectClass} flex ${cardVertFlexClass} overflow-hidden ${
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
                            mobileVideoUrl={slide.mobileVideoUrl}
                            posterUrl={resolvedPosterUrl}
                            title={slide.title || `Slide ${idx + 1}`}
                            isActiveSlide={isCurrent}
                            isViewportVisible={isInViewport}
                            prefersSaveData={prefersSaveData}
                            isMobileViewport={isMobileViewport}
                            previewViewport={previewViewport}
                            responsiveAspectRatios={heroAspectRatios}
                            cloudinaryConfig={slide.videoCloudinary}
                            onVideoError={() =>
                              setFailedVideoUrls((prev) => ({
                                ...prev,
                                [slideKey]: cleanVideoUrl,
                              }))
                            }
                          />
                        ) : (
                          <div className="absolute inset-0 pointer-events-none select-none flex items-center justify-center">
                            <OptimizedImage
                              src={resolvedPrimaryImageSrc}
                              mobileSrc={responsiveMobileSrc}
                              alt={slide.title}
                              cloudinaryConfig={slide.videoCloudinary}
                              responsiveAspectRatios={heroAspectRatios}
                              previewViewport={previewViewport}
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
                              className="w-full h-full object-cover"
                            />
                          </div>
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

                    {/* Contenido tipográfico (tarjeta superpuesta controlable) */}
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
                        style={fullBleedBox.style}
                        className={`${cardHorizMarginClass} ${
                          overlayWidthPct
                            ? ''
                            : isBottomVignette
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
                        } ${fullBleedBox.className}`}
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
                  className={`hidden items-center justify-center absolute left-2 sm:left-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full cursor-pointer sm:opacity-80 group-hover/hero:opacity-100 ${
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
                  className={`hidden items-center justify-center absolute right-2 sm:right-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full cursor-pointer sm:opacity-80 group-hover/hero:opacity-100 ${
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
                  className={`hidden absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 items-center gap-1.5 px-2.5 py-1 rounded-full ${
                    isActiveNoBg
                      ? 'bg-white/78 dark:bg-slate-900/78 backdrop-blur-md border border-white/85 dark:border-white/15'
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
                              : 'w-7 bg-white/35'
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
        )}
        </div>

        {hasDesktopSecondaryStack && isBentoSplitLayout && (
          <SecondaryBannersStack
            banners={activeSecondaryBanners}
            products={products}
            onSelectProduct={onSelectProduct}
            onSelectCategory={onSelectCategory}
            onNavigateLink={onNavigateLink}
            isPreviewMode={isPreviewMode}
            layout="bento"
            bentoDefaultColSpan={Math.max(3, 12 - heroSpanCols)}
            defaultRowHeightPx={resolvedStyle.desktopSecondaryHeightPx}
            gapPx={desktopGridGapPx}
            previewViewport={previewViewport}
            noShadow={gridNoShadow}
          />
        )}

        {hasDesktopSecondaryStack && isStackedRowLayout && (
          <div
            className={
              previewViewport === 'desktop'
                ? desktopGridLayout === 'hero-bottom'
                  ? 'order-1'
                  : 'order-2'
                : desktopGridLayout === 'hero-bottom'
                  ? 'hidden lg:block lg:order-1'
                  : 'hidden lg:block lg:order-2'
            }
          >
            <SecondaryBannersStack
              banners={activeSecondaryBanners}
              products={products}
              onSelectProduct={onSelectProduct}
              onSelectCategory={onSelectCategory}
              onNavigateLink={onNavigateLink}
              isPreviewMode={isPreviewMode}
              layout="row"
              columns={
                resolvedStyle.desktopSecondaryColumns ||
                Math.min(Math.max(1, activeSecondaryBanners.length), 4)
              }
              gapPx={desktopGridGapPx}
              defaultRowHeightPx={resolvedStyle.desktopSecondaryHeightPx}
              previewViewport={previewViewport}
              noShadow={gridNoShadow}
            />
          </div>
        )}

        {hasDesktopSecondaryStack && isSideBySideLayout && (
          <div
            style={heroDimensionStyle}
            className={`${secondaryStackClass} ${
              desktopGridLayout === 'hero-right'
                ? previewViewport === 'desktop'
                  ? 'order-1'
                  : 'lg:order-1'
                : previewViewport === 'desktop'
                  ? 'order-2'
                  : 'lg:order-2'
            }`}
          >
            <SecondaryBannersStack
              banners={activeSecondaryBanners}
              products={products}
              onSelectProduct={onSelectProduct}
              onSelectCategory={onSelectCategory}
              onNavigateLink={onNavigateLink}
              isPreviewMode={isPreviewMode}
              layout="stack"
              gapPx={Math.min(desktopGridGapPx, 24)}
              previewViewport={previewViewport}
              noShadow={gridNoShadow}
            />
          </div>
        )}
      </div>
        );
      })()}
    </section>
  );
});
