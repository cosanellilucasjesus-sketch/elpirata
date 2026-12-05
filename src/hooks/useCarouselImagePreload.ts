import { useEffect, useMemo } from 'react';
import { resolveOptimizedImageSources } from '../components/OptimizedImage';

const MAX_PRELOADED_URLS = 160;
const preloadedImageUrls = new Set<string>();
const inFlightImageUrls = new Set<string>();

/**
 * Precarga una sola URL (preferentemente su versión WebP resuelta) sin duplicar
 * descargas ni bloquear el hilo principal.
 */
export function preloadCarouselImage(rawUrl?: string | null): void {
  if (typeof window === 'undefined') return;
  const cleanRaw = (rawUrl || '').trim();
  if (!cleanRaw) return;

  const { webpSrc, fallbackSrc } = resolveOptimizedImageSources(cleanRaw);
  const targetUrl = webpSrc || fallbackSrc || cleanRaw;
  if (!targetUrl || preloadedImageUrls.has(targetUrl) || inFlightImageUrls.has(targetUrl)) {
    return;
  }

  inFlightImageUrls.add(targetUrl);
  const img = new window.Image();
  img.referrerPolicy = 'no-referrer';
  img.decoding = 'async';

  const markDone = () => {
    img.onload = null;
    img.onerror = null;
    inFlightImageUrls.delete(targetUrl);
    if (preloadedImageUrls.size >= MAX_PRELOADED_URLS) {
      const oldest = preloadedImageUrls.values().next().value;
      if (oldest) preloadedImageUrls.delete(oldest);
    }
    preloadedImageUrls.add(targetUrl);
  };

  img.onload = () => {
    if (typeof img.decode === 'function') {
      void img.decode().catch(() => {}).finally(markDone);
    } else {
      markDone();
    }
  };
  img.onerror = () => {
    img.onload = null;
    img.onerror = null;
    inFlightImageUrls.delete(targetUrl);
  };
  img.src = targetUrl;
}

export interface SlideImageLoadingProps {
  priority: boolean;
  loading: 'eager' | 'lazy';
  decoding: 'sync' | 'async';
  fetchPriority: 'high' | 'low' | 'auto';
}

/**
 * Calcula atributos óptimos de carga por diapositiva:
 * - Slide 0 (crítica LCP): máxima prioridad (high + eager + sync)
 * - Diapositivas no críticas (índice > 0): loading="lazy" + decoding="async"
 *   para no bloquear la carga inicial; useCarouselImagePreload prepara la siguiente en idle.
 */
export function getSlideImageLoadingProps(
  index: number,
  currentIndex: number,
  _totalSlides: number,
  _prefersSaveData = false
): SlideImageLoadingProps {
  const isFirst = index === 0;
  const isCurrent = index === currentIndex;

  if (isFirst) {
    return {
      priority: true,
      loading: 'eager',
      decoding: isCurrent ? 'sync' : 'async',
      fetchPriority: 'high',
    };
  }

  return {
    priority: false,
    loading: 'lazy',
    decoding: 'async',
    fetchPriority: isCurrent ? 'auto' : 'low',
  };
}

interface UseCarouselImagePreloadOptions {
  /** Lista ordenada de URLs de imagen correspondientes a cada diapositiva */
  imageUrls: Array<string | undefined | null>;
  /** Índice actualmente visible */
  currentIndex: number;
  /** Habilita la precarga (desactivar si está fuera de viewport o en ahorro de datos) */
  enabled?: boolean;
  /** Respeta Save-Data / 2G evitando descargas anticipadas */
  prefersSaveData?: boolean;
  /** Milisegundos de cortesía para no competir con el primer pintado LCP */
  idleDelayMs?: number;
}

/**
 * Precarga en segundo plano únicamente la diapositiva siguiente y la anterior
 * (sin descargar el carrusel entero al abrir la tienda).
 */
export function useCarouselImagePreload({
  imageUrls,
  currentIndex,
  enabled = true,
  prefersSaveData = false,
  idleDelayMs = 180,
}: UseCarouselImagePreloadOptions): void {
  const normalizedKey = useMemo(
    () => imageUrls.map((u) => (u || '').trim()).join('|'),
    [imageUrls]
  );

  useEffect(() => {
    if (!enabled || prefersSaveData || typeof window === 'undefined') return;
    const total = imageUrls.length;
    if (total <= 1) return;

    const safeIndex = ((currentIndex % total) + total) % total;
    const nextIdx = (safeIndex + 1) % total;
    const prevIdx = (safeIndex - 1 + total) % total;

    const candidates = [imageUrls[nextIdx]];
    if (prevIdx !== nextIdx && prevIdx !== safeIndex) {
      candidates.push(imageUrls[prevIdx]);
    }

    const activeSrc = (imageUrls[safeIndex] || '').trim();
    const toPreload = candidates
      .map((u) => (u || '').trim())
      .filter((u) => Boolean(u) && u !== activeSrc);

    if (toPreload.length === 0) return;

    const runPreload = () => {
      toPreload.forEach((url) => preloadCarouselImage(url));
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    let idleId: number | null = null;
    const timerId = window.setTimeout(() => {
      if (typeof win.requestIdleCallback === 'function') {
        idleId = win.requestIdleCallback(runPreload, { timeout: 600 });
      } else {
        runPreload();
      }
    }, idleDelayMs);

    return () => {
      window.clearTimeout(timerId);
      if (idleId !== null && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      }
    };
  }, [normalizedKey, currentIndex, enabled, prefersSaveData, idleDelayMs, imageUrls]);
}
