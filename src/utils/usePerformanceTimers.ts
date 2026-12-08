import { useCallback, useEffect, useRef, useState } from 'react';

// ============================================================================
// 1. RELOJ ÚNICO COMPARTIDO DE 1 SEGUNDO (evita N setInterval simultáneos)
// ============================================================================
type TickListener = (nowMs: number) => void;

const tickListeners = new Set<TickListener>();
let sharedIntervalId: number | null = null;
let visibilityListenerAttached = false;

function notifyAllListeners() {
  const now = Date.now();
  tickListeners.forEach((fn) => {
    try {
      fn(now);
    } catch {
      // Ignorar errores aislados en suscriptores
    }
  });
}

function syncSharedIntervalState() {
  if (typeof window === 'undefined') return;
  const isDocHidden = typeof document !== 'undefined' && document.hidden;

  if (tickListeners.size > 0 && !isDocHidden) {
    if (sharedIntervalId === null) {
      sharedIntervalId = window.setInterval(notifyAllListeners, 1000);
    }
  } else if (sharedIntervalId !== null) {
    window.clearInterval(sharedIntervalId);
    sharedIntervalId = null;
  }
}

function handleDocumentVisibilityForTick() {
  if (typeof document !== 'undefined' && !document.hidden) {
    notifyAllListeners();
  }
  syncSharedIntervalState();
}

export function subscribeSharedSecondTick(listener: TickListener): () => void {
  tickListeners.add(listener);

  if (typeof document !== 'undefined' && !visibilityListenerAttached) {
    document.addEventListener('visibilitychange', handleDocumentVisibilityForTick);
    visibilityListenerAttached = true;
  }

  syncSharedIntervalState();

  return () => {
    tickListeners.delete(listener);
    syncSharedIntervalState();

    if (
      tickListeners.size === 0 &&
      typeof document !== 'undefined' &&
      visibilityListenerAttached
    ) {
      document.removeEventListener(
        'visibilitychange',
        handleDocumentVisibilityForTick
      );
      visibilityListenerAttached = false;
    }
  };
}

export function useSharedNowMs(enabled = true): number {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!enabled) return;
    setNowMs(Date.now());
    return subscribeSharedSecondTick(setNowMs);
  }, [enabled]);

  return nowMs;
}

// ============================================================================
// 2. VISIBILIDAD DE CARRUSEL Y PREFERENCIA DE MOVIMIENTO REDUCIDO
// ============================================================================
interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
  addEventListener?: (type: 'change', listener: () => void) => void;
  removeEventListener?: (type: 'change', listener: () => void) => void;
}

function getNetworkConnection(): NetworkInformationLike | undefined {
  if (typeof navigator === 'undefined') return undefined;
  const nav = navigator as Navigator & {
    connection?: NetworkInformationLike;
    mozConnection?: NetworkInformationLike;
    webkitConnection?: NetworkInformationLike;
  };
  return nav.connection || nav.mozConnection || nav.webkitConnection;
}

export function getPrefersSaveData(): boolean {
  const conn = getNetworkConnection();
  if (!conn) return false;
  if (conn.saveData) return true;
  return conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g';
}

export function usePrefersSaveData(): boolean {
  const [prefersSaveData, setPrefersSaveData] = useState<boolean>(() =>
    getPrefersSaveData()
  );

  useEffect(() => {
    const conn = getNetworkConnection();
    if (!conn || !conn.addEventListener) return;
    const onChange = () => setPrefersSaveData(getPrefersSaveData());
    conn.addEventListener('change', onChange);
    return () => conn.removeEventListener?.('change', onChange);
  }, []);

  return prefersSaveData;
}

export function useElementViewportVisibility(
  elementRef: React.RefObject<HTMLElement | null>,
  threshold = 0.08
): boolean {
  const [isDocumentHidden, setIsDocumentHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );
  const [isInViewport, setIsInViewport] = useState<boolean>(true);

  useEffect(() => {
    const onVisibility = () => setIsDocumentHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    const el = elementRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInViewport(entry.isIntersecting);
        }
      },
      { threshold }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [elementRef, threshold]);

  return !isDocumentHidden && isInViewport;
}

export function useCarouselRuntimeGuards(
  containerRef: React.RefObject<HTMLElement | null>
) {
  const [isDocumentHidden, setIsDocumentHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );
  const [isInViewport, setIsInViewport] = useState<boolean>(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const prefersSaveData = usePrefersSaveData();

  useEffect(() => {
    const onVisibility = () => setIsDocumentHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setPrefersReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInViewport(entry.isIntersecting);
        }
      },
      { threshold: 0.01 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef]);

  return {
    canAutoplay: !isDocumentHidden && isInViewport,
    isInViewport: !isDocumentHidden && isInViewport,
    isDocumentHidden,
    prefersReducedMotion,
    prefersSaveData,
  };
}

// ============================================================================
// 3. SWIPE TÁCTIL Y ARRASTRE MOUSE 60FPS CON ACELERACIÓN GPU (translate3d + rAF)
// ============================================================================
interface UseGpuSwipeTrackOptions {
  slideCount: number;
  currentIndex: number;
  onChangeIndex: (nextIndex: number) => void;
  onInteractionStart?: () => void;
  onInteractionEnd?: () => void;
}

export function useGpuSwipeTrack({
  slideCount,
  currentIndex,
  onChangeIndex,
  onInteractionStart,
  onInteractionEnd,
}: UseGpuSwipeTrackOptions) {
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const activePointerIdRef = useRef<number | null>(null);
  const activePointerTypeRef = useRef<string>('touch');
  const dragStartXRef = useRef<number | null>(null);
  const dragStartYRef = useRef<number | null>(null);
  const gestureAxisRef = useRef<'x' | 'y' | null>(null);
  const didNotifyInteractionRef = useRef(false);
  const pendingOffsetRef = useRef(0);
  const rafIdRef = useRef<number | null>(null);
  const suppressNextClickRef = useRef(false);
  const suppressClickTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
      }
      if (suppressClickTimerRef.current !== null) {
        window.clearTimeout(suppressClickTimerRef.current);
        suppressClickTimerRef.current = null;
      }
    };
  }, []);

  const scheduleOffsetUpdate = useCallback((offset: number) => {
    pendingOffsetRef.current = offset;
    if (rafIdRef.current !== null) return;
    rafIdRef.current = window.requestAnimationFrame(() => {
      rafIdRef.current = null;
      setDragOffsetPx(pendingOffsetRef.current);
    });
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (slideCount <= 1) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl?.closest(
          'button, a:not([data-swipe-slide="true"]), input, select, textarea, label, [role="button"], [role="tab"]'
        )
      ) {
        return;
      }

      activePointerIdRef.current = e.pointerId;
      activePointerTypeRef.current = e.pointerType || 'touch';
      dragStartXRef.current = e.clientX;
      dragStartYRef.current = e.clientY;
      gestureAxisRef.current = null;
      didNotifyInteractionRef.current = false;
      pendingOffsetRef.current = 0;
      suppressNextClickRef.current = false;
    },
    [slideCount]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (
        slideCount <= 1 ||
        activePointerIdRef.current !== e.pointerId ||
        dragStartXRef.current === null ||
        dragStartYRef.current === null
      ) {
        return;
      }

      const dx = e.clientX - dragStartXRef.current;
      const dy = e.clientY - dragStartYRef.current;

      if (gestureAxisRef.current === null) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        gestureAxisRef.current = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (gestureAxisRef.current === 'x') {
          if (!didNotifyInteractionRef.current) {
            didNotifyInteractionRef.current = true;
            onInteractionStart?.();
          }
          if (activePointerTypeRef.current === 'mouse') {
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Ignore if element is detached
            }
          }
        }
      }

      if (gestureAxisRef.current === 'x') {
        setIsDragging(true);
        if (Math.abs(dx) > 10) {
          suppressNextClickRef.current = true;
        }
        scheduleOffsetUpdate(dx);
      }
    },
    [slideCount, scheduleOffsetUpdate, onInteractionStart]
  );

  const finishPointer = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (activePointerIdRef.current !== e.pointerId) return;

      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }

      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
      }

      const finalDx = pendingOffsetRef.current;
      const wasHorizontal = gestureAxisRef.current === 'x';
      const shouldNotifyEnd = didNotifyInteractionRef.current;

      activePointerIdRef.current = null;
      dragStartXRef.current = null;
      dragStartYRef.current = null;
      gestureAxisRef.current = null;
      didNotifyInteractionRef.current = false;
      pendingOffsetRef.current = 0;
      setIsDragging(false);
      setDragOffsetPx(0);

      if (wasHorizontal && slideCount > 1 && Math.abs(finalDx) > 42) {
        const direction = finalDx < 0 ? 1 : -1;
        const wrapped = (currentIndex + direction + slideCount) % slideCount;
        onChangeIndex(wrapped);
      }

      if (suppressNextClickRef.current) {
        if (suppressClickTimerRef.current !== null) {
          window.clearTimeout(suppressClickTimerRef.current);
        }
        suppressClickTimerRef.current = window.setTimeout(() => {
          suppressClickTimerRef.current = null;
          suppressNextClickRef.current = false;
        }, 60);
      }

      if (shouldNotifyEnd) {
        onInteractionEnd?.();
      }
    },
    [slideCount, currentIndex, onChangeIndex, onInteractionEnd]
  );

  const handleClickCapture = useCallback((e: React.MouseEvent<HTMLElement>) => {
    if (suppressNextClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressNextClickRef.current = false;
    }
  }, []);

  const handleDragStart = useCallback((e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
  }, []);

  const trackTransform = `translate3d(calc(-${currentIndex * 100}% + ${dragOffsetPx}px), 0, 0)`;

  return {
    isDragging,
    trackTransform,
    touchHandlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: finishPointer,
      onPointerCancel: finishPointer,
      onClickCapture: handleClickCapture,
      onDragStart: handleDragStart,
    },
  };
}
