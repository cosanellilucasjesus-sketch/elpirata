import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  useCarouselRuntimeGuards,
  useGpuSwipeTrack,
} from '../utils/usePerformanceTimers';
import { useCarouselImagePreload } from '../hooks/useCarouselImagePreload';

export interface HeroStyleGridCarouselSlideMeta {
  src: string;
  realIndex: number;
  isClone: boolean;
  isActive: boolean;
  loading: 'eager' | 'lazy';
  decoding: 'sync' | 'async';
  fetchPriority: 'high' | 'low' | 'auto';
}

interface HeroStyleGridCarouselProps {
  images: string[];
  intervalSeconds?: number;
  className?: string;
  pauseOnHover?: boolean;
  interactive?: boolean;
  onImageError?: (src: string) => void;
  renderImage: (meta: HeroStyleGridCarouselSlideMeta) => React.ReactNode;
}

const DEFAULT_INTERVAL_SECONDS = 3.5;
const TRANSITION_SNAP_SAFETY_MS = 580;
const SWIPE_RESUME_DELAY_MS = 1500;

export const HeroStyleGridCarousel: React.FC<HeroStyleGridCarouselProps> = React.memo(
  ({
    images,
    intervalSeconds = DEFAULT_INTERVAL_SECONDS,
    className = '',
    pauseOnHover = true,
    interactive = true,
    renderImage,
  }) => {
    const rootRef = useRef<HTMLDivElement>(null);
    const trackRef = useRef<HTMLDivElement>(null);
    const resumeTimerRef = useRef<number | null>(null);
    const snapTimerRef = useRef<number | null>(null);

    const uniqueImages = useMemo(
      () =>
        Array.from(
          new Set(
            images
              .map((src) => (typeof src === 'string' ? src.trim() : ''))
              .filter(Boolean)
          )
        ),
      [images]
    );

    const count = uniqueImages.length;
    const hasMultiple = count > 1;
    const imagesKey = uniqueImages.join('|');

    const { canAutoplay, isInViewport, prefersReducedMotion, prefersSaveData } =
      useCarouselRuntimeGuards(rootRef);

    // Track uses [lastClone, ...uniqueImages, firstClone] so forward & backward
    // sliding wraps seamlessly with zero rewind jump.
    const [trackIndex, setTrackIndex] = useState<number>(hasMultiple ? 1 : 0);
    const [isInstantReset, setIsInstantReset] = useState(false);
    const [isHovered, setIsHovered] = useState(false);
    const [isInteractionPaused, setIsInteractionPaused] = useState(false);
    const [timerResetKey, setTimerResetKey] = useState(0);

    const effectiveIntervalMs = useMemo(() => {
      const numeric = Number(intervalSeconds);
      const safeSec = Number.isFinite(numeric)
        ? Math.max(2, Math.min(10, Math.round(numeric * 10) / 10))
        : DEFAULT_INTERVAL_SECONDS;
      return Math.round(safeSec * 1000);
    }, [intervalSeconds]);

    // Reset safely whenever slide set or motion mode changes
    useEffect(() => {
      setTrackIndex(hasMultiple && !prefersReducedMotion ? 1 : 0);
      setIsInstantReset(false);
    }, [imagesKey, hasMultiple, prefersReducedMotion]);

    // Cleanup timers on unmount
    useEffect(() => {
      return () => {
        if (resumeTimerRef.current !== null) {
          window.clearTimeout(resumeTimerRef.current);
        }
        if (snapTimerRef.current !== null) {
          window.clearTimeout(snapTimerRef.current);
        }
      };
    }, []);

    // Map track index to real 0..count-1 index
    const activeIndex = useMemo(() => {
      if (!hasMultiple) return 0;
      if (prefersReducedMotion) {
        return ((trackIndex % count) + count) % count;
      }
      if (trackIndex <= 0) return count - 1;
      if (trackIndex >= count + 1) return 0;
      return trackIndex - 1;
    }, [trackIndex, count, hasMultiple, prefersReducedMotion]);

    // Smart idle preloading of next & previous slide images (respects Save-Data & viewport)
    useCarouselImagePreload({
      imageUrls: uniqueImages,
      currentIndex: activeIndex,
      enabled: isInViewport && hasMultiple,
      prefersSaveData,
    });

    const performCloneSnap = useCallback(() => {
      if (snapTimerRef.current !== null) {
        window.clearTimeout(snapTimerRef.current);
        snapTimerRef.current = null;
      }
      if (!hasMultiple || prefersReducedMotion) return;
      setTrackIndex((current) => {
        if (current === 0) {
          setIsInstantReset(true);
          return count;
        }
        if (current === count + 1) {
          setIsInstantReset(true);
          return 1;
        }
        return current;
      });
    }, [count, hasMultiple, prefersReducedMotion]);

    // Re-enable smooth easing after the browser paints the snapped frame
    useEffect(() => {
      if (!isInstantReset) return;
      let innerRaf = 0;
      const outerRaf = window.requestAnimationFrame(() => {
        innerRaf = window.requestAnimationFrame(() => {
          setIsInstantReset(false);
        });
      });
      return () => {
        window.cancelAnimationFrame(outerRaf);
        if (innerRaf) window.cancelAnimationFrame(innerRaf);
      };
    }, [isInstantReset]);

    // Safety fallback timeout in case transitionend is skipped (background throttling, etc.)
    useEffect(() => {
      if (!hasMultiple || prefersReducedMotion) return;
      if (trackIndex === 0 || trackIndex === count + 1) {
        if (snapTimerRef.current !== null) {
          window.clearTimeout(snapTimerRef.current);
        }
        snapTimerRef.current = window.setTimeout(() => {
          performCloneSnap();
        }, TRANSITION_SNAP_SAFETY_MS);
        return () => {
          if (snapTimerRef.current !== null) {
            window.clearTimeout(snapTimerRef.current);
            snapTimerRef.current = null;
          }
        };
      }
    }, [trackIndex, count, hasMultiple, prefersReducedMotion, performCloneSnap]);

    const handleTrackTransitionEnd = useCallback(
      (e: React.TransitionEvent<HTMLDivElement>) => {
        if (e.target !== trackRef.current || e.propertyName !== 'transform') return;
        if (trackIndex === 0 || trackIndex === count + 1) {
          performCloneSnap();
        }
      },
      [trackIndex, count, performCloneSnap]
    );

    const isEffectivelyPaused =
      isInteractionPaused || (pauseOnHover && isHovered);

    // Viewport- & visibility-aware autoplay (same guard pattern as HeroBanner)
    useEffect(() => {
      if (!hasMultiple || isEffectivelyPaused || !canAutoplay) return;

      const timer = window.setInterval(() => {
        if (prefersReducedMotion) {
          setTrackIndex((prev) => (prev + 1) % count);
          return;
        }
        setTrackIndex((prev) => {
          if (prev <= 0 || prev >= count + 1) return prev;
          return prev + 1;
        });
      }, effectiveIntervalMs);

      return () => window.clearInterval(timer);
    }, [
      hasMultiple,
      isEffectivelyPaused,
      canAutoplay,
      effectiveIntervalMs,
      count,
      prefersReducedMotion,
      timerResetKey,
    ]);

    const handleInteractionStart = useCallback(() => {
      if (resumeTimerRef.current !== null) {
        window.clearTimeout(resumeTimerRef.current);
        resumeTimerRef.current = null;
      }
      setIsInteractionPaused(true);
    }, []);

    const handleInteractionEnd = useCallback(() => {
      if (resumeTimerRef.current !== null) {
        window.clearTimeout(resumeTimerRef.current);
      }
      resumeTimerRef.current = window.setTimeout(() => {
        resumeTimerRef.current = null;
        setIsInteractionPaused(false);
      }, SWIPE_RESUME_DELAY_MS);
    }, []);

    const handleSwipeIndexChange = useCallback(
      (next: number) => {
        if (!hasMultiple) return;
        if (prefersReducedMotion) {
          setTrackIndex(((next % count) + count) % count);
        } else {
          setIsInstantReset(false);
          setTrackIndex(Math.max(0, Math.min(count + 1, next)));
        }
        setTimerResetKey((k) => k + 1);
      },
      [hasMultiple, prefersReducedMotion, count]
    );

    const { isDragging, touchHandlers, trackTransform } = useGpuSwipeTrack({
      slideCount: prefersReducedMotion ? count : hasMultiple ? count + 2 : count,
      currentIndex: trackIndex,
      onChangeIndex: handleSwipeIndexChange,
      onInteractionStart: handleInteractionStart,
      onInteractionEnd: handleInteractionEnd,
    });

    const handlePointerEnter = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        if (pauseOnHover && e.pointerType === 'mouse') {
          setIsHovered(true);
        }
      },
      [pauseOnHover]
    );

    const handlePointerLeave = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        if (pauseOnHover && e.pointerType === 'mouse') {
          setIsHovered(false);
        }
      },
      [pauseOnHover]
    );

    if (count === 0) return null;

    const getLoadingProps = (realIndex: number, isClone: boolean) => {
      const isCurrent = realIndex === activeIndex;
      const nextIdx = (activeIndex + 1) % count;
      const prevIdx = (activeIndex - 1 + count) % count;
      const isAdjacent = realIndex === nextIdx || realIndex === prevIdx;

      if (isCurrent || isClone) {
        return {
          loading: 'eager' as const,
          decoding: 'sync' as const,
          fetchPriority: 'auto' as const,
        };
      }
      if (isAdjacent) {
        return {
          loading: 'eager' as const,
          decoding: 'async' as const,
          fetchPriority: 'low' as const,
        };
      }
      return {
        loading: 'lazy' as const,
        decoding: 'async' as const,
        fetchPriority: 'low' as const,
      };
    };

    const hasExplicitPosition = /\b(?:absolute|fixed|sticky|relative)\b/.test(className);
    const rootBaseClass = `${hasExplicitPosition ? '' : 'relative '}overflow-hidden`;

    if (!hasMultiple) {
      return (
        <div ref={rootRef} className={`${rootBaseClass} ${className}`}>
          {renderImage({
            src: uniqueImages[0],
            realIndex: 0,
            isClone: false,
            isActive: true,
            loading: 'eager',
            decoding: 'async',
            fetchPriority: 'auto',
          })}
        </div>
      );
    }

    if (prefersReducedMotion) {
      return (
        <div
          ref={rootRef}
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
          {...(interactive ? touchHandlers : {})}
          className={`${rootBaseClass} ${
            interactive ? 'touch-pan-y select-none' : ''
          } ${className}`}
        >
          {uniqueImages.map((src, idx) => {
            const isActive = idx === activeIndex;
            const loadProps = getLoadingProps(idx, false);
            return (
              <div
                key={`rm-slide-${idx}-${src.slice(-12)}`}
                aria-hidden={!isActive}
                className={`absolute inset-0 w-full h-full ${
                  isActive ? 'opacity-100 z-[1]' : 'opacity-0 z-0 pointer-events-none'
                }`}
              >
                {renderImage({
                  src,
                  realIndex: idx,
                  isClone: false,
                  isActive,
                  ...loadProps,
                })}
              </div>
            );
          })}
        </div>
      );
    }

    const trackSlides = [
      { src: uniqueImages[count - 1], realIndex: count - 1, isClone: true, key: 'clone-prev' },
      ...uniqueImages.map((src, idx) => ({
        src,
        realIndex: idx,
        isClone: false,
        key: `real-${idx}-${src.slice(-12)}`,
      })),
      { src: uniqueImages[0], realIndex: 0, isClone: true, key: 'clone-next' },
    ];

    return (
      <div
        ref={rootRef}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        className={`${rootBaseClass} ${className}`}
      >
        <div
          ref={trackRef}
          {...(interactive ? touchHandlers : {})}
          onTransitionEnd={handleTrackTransitionEnd}
          style={{ transform: trackTransform }}
          className={`flex w-full h-full gpu-carousel-track ${
            interactive
              ? isDragging
                ? 'touch-pan-y cursor-grabbing select-none'
                : 'touch-pan-y cursor-grab select-none'
              : 'pointer-events-none select-none'
          } ${
            isDragging || isInstantReset
              ? 'transition-none'
              : 'transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]'
          }`}
        >
          {trackSlides.map((slide) => {
            const isActive = !slide.isClone && slide.realIndex === activeIndex;
            const loadProps = getLoadingProps(slide.realIndex, slide.isClone);
            return (
              <div
                key={slide.key}
                aria-hidden={slide.isClone || !isActive}
                className="flex-[0_0_100%] w-full min-w-full h-full overflow-hidden backface-hidden"
              >
                {renderImage({
                  src: slide.src,
                  realIndex: slide.realIndex,
                  isClone: slide.isClone,
                  isActive,
                  ...loadProps,
                })}
              </div>
            );
          })}
        </div>
      </div>
    );
  }
);
