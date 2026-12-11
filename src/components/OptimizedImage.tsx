 /// <reference types="vite/client" />import Compressor from 'compressorjs'
import React, { useEffect, useState } from 'react';
import {
  getCachedDataUrlThumbnail,
  requestDataUrlThumbnail,
  shouldDownscaleDataUrl,
} from '../utils/thumbnailCache';

const LOCAL_BUNDLED_IMAGES = import.meta.glob<string>(
  '/src/assets/images/*.webp',
  { eager: true, import: 'default' }
);

const LOCAL_THUMB_IMAGES = import.meta.glob<string>(
  '/src/assets/images/thumbs/*.webp',
  { eager: true, import: 'default' }
);

export type OptimizedImageVariant = 'full' | 'card' | 'thumb';

export interface ResolveImageOptions {
  variant?: OptimizedImageVariant;
  targetWidth?: number;
}

export interface ResolvedImageSources {
  webpSrc: string | null;
  fallbackSrc: string;
}

/**
 * Resuelve rutas de imágenes locales (/src/assets/images/* o /assets/aistudio/*)
 * y externas hacia su versión WebP optimizada por tamaño (full, card o thumb).
 */
export function resolveOptimizedImageSources(
  rawSrc?: string | null,
  options?: ResolveImageOptions
): ResolvedImageSources {
  const src = (rawSrc || '').trim();
  if (!src) {
    return { webpSrc: null, fallbackSrc: '' };
  }

  const variant: OptimizedImageVariant = options?.variant ?? 'full';
  const useThumbAsset = variant === 'card' || variant === 'thumb';

  // Data URLs, Blob URLs y SVG no necesitan conversión por URL
  if (
    src.startsWith('data:') ||
    src.startsWith('blob:') ||
    /\.svg(?:$|\?)/i.test(src)
  ) {
    return { webpSrc: null, fallbackSrc: src };
  }

  // Imágenes en /src/assets/images/* empaquetadas por Vite en formato WebP con hash en build
  if (src.startsWith('/src/assets/images/')) {
    const baseWithoutExt = src.replace(/\.(jpg|jpeg|png|webp)$/i, '');
    const fileName = baseWithoutExt.split('/').pop();

    if (useThumbAsset && fileName) {
      const thumbBundled = LOCAL_THUMB_IMAGES[`/src/assets/images/thumbs/${fileName}.webp`];
      if (thumbBundled) {
        return { webpSrc: null, fallbackSrc: thumbBundled };
      }
    }

    const webpBundled =
      LOCAL_BUNDLED_IMAGES[`${baseWithoutExt}.webp`] ||
      LOCAL_BUNDLED_IMAGES[src];

    if (webpBundled) {
      return { webpSrc: null, fallbackSrc: webpBundled };
    }
  }

  // Arte de marca público en /assets/aistudio/1794456050777_22d370c3.(jpg|webp)
  if (/^\/assets\/aistudio\/1794456050777_22d370c3\.(jpg|webp)$/i.test(src)) {
    return {
      webpSrc: useThumbAsset
        ? '/assets/aistudio/1794456050777_22d370c3-sm.webp'
        : '/assets/aistudio/1794456050777_22d370c3.webp',
      fallbackSrc: '/assets/aistudio/1794456050777_22d370c3.jpg',
    };
  }

  // Si ya es WebP explícito
  if (/\.webp(?:$|\?)/i.test(src)) {
    return { webpSrc: null, fallbackSrc: src };
  }

  // URLs remotas con soporte de negociación WebP y resize (ej. Unsplash / Imgix)
  if (/^https:\/\/images\.unsplash\.com\//i.test(src)) {
    try {
      const url = new URL(src);
      const desiredW =
        options?.targetWidth ??
        (variant === 'thumb' ? 160 : variant === 'card' ? 400 : 0);

      if (desiredW > 0) {
        const existingW = Number(url.searchParams.get('w') || '0');
        if (!existingW || existingW > desiredW) {
          url.searchParams.set('w', String(desiredW));
        }
        url.searchParams.set('fit', 'max');
      }

      const fallbackUrl = new URL(url.toString());
      fallbackUrl.searchParams.set('auto', 'format');
      fallbackUrl.searchParams.set('q', useThumbAsset ? '76' : '80');

      url.searchParams.set('fm', 'webp');
      url.searchParams.set('auto', 'format');
      url.searchParams.set('q', useThumbAsset ? '74' : url.searchParams.get('q') || '80');

      return { webpSrc: url.toString(), fallbackSrc: fallbackUrl.toString() };
    } catch {
      return { webpSrc: null, fallbackSrc: src };
    }
  }

  return { webpSrc: null, fallbackSrc: src };
}

export interface OptimizedImageProps
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src' | 'loading' | 'decoding'> {
  src: string;
  /** Imagen alternativa opcional para pantallas móviles (< 640px por defecto) */
  mobileSrc?: string;
  /** Media query CSS aplicada a mobileSrc */
  mobileMediaQuery?: string;
  alt: string;
  /** Selecciona resolución WebP acorde al tamaño de renderizado (reduce datos móviles) */
  imageVariant?: OptimizedImageVariant;
  /** Ancho máximo deseado opcional para URLs remotas redimensionables */
  targetWidth?: number;
  /** Marca imágenes above-the-fold (LCP) para carga inmediata y alta prioridad */
  priority?: boolean;
  /** Permite forzar eager/lazy si se necesita sobrescribir el valor derivado de priority */
  loading?: 'eager' | 'lazy';
  decoding?: 'sync' | 'async' | 'auto';
  pictureClassName?: string;
  imgRef?: React.Ref<HTMLImageElement>;
}

export const OptimizedImage: React.FC<OptimizedImageProps> = React.memo(({
  src,
  mobileSrc,
  mobileMediaQuery = '(max-width: 639px)',
  alt,
  imageVariant = 'full',
  targetWidth,
  priority = false,
  loading,
  decoding,
  fetchPriority,
  pictureClassName,
  imgRef,
  className = '',
  referrerPolicy = 'no-referrer',
  ...imgProps
}) => {
  const thumbMaxDim =
    imageVariant === 'thumb' ? 160 : imageVariant === 'card' ? 360 : 0;
  const needsClientThumb =
    imageVariant !== 'full' && thumbMaxDim > 0 && shouldDownscaleDataUrl(src);
  const thumbLookupKey = needsClientThumb
    ? `${src.length}:${src.slice(0, 32)}:${src.slice(-32)}:${thumbMaxDim}`
    : '';
  const syncCachedThumb = needsClientThumb
    ? getCachedDataUrlThumbnail(src, thumbMaxDim)
    : null;

  const [asyncThumb, setAsyncThumb] = useState<{
    key: string;
    url: string;
  } | null>(null);

  useEffect(() => {
    if (!needsClientThumb || syncCachedThumb) return;
    let cancelled = false;
    void requestDataUrlThumbnail(src, thumbMaxDim).then((blobUrl) => {
      if (!cancelled && blobUrl) {
        setAsyncThumb({ key: thumbLookupKey, url: blobUrl });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [needsClientThumb, syncCachedThumb, src, thumbMaxDim, thumbLookupKey]);

  const activeDataThumb =
    syncCachedThumb ||
    (asyncThumb && asyncThumb.key === thumbLookupKey ? asyncThumb.url : null);

  const effectiveSrc = activeDataThumb || src;

  const { webpSrc, fallbackSrc } = resolveOptimizedImageSources(effectiveSrc, {
    variant: imageVariant,
    targetWidth,
  });
  const cleanMobileSrc = (mobileSrc || '').trim();
  const hasDistinctMobileSrc =
    Boolean(cleanMobileSrc) && cleanMobileSrc !== (src || '').trim();
  const mobileResolved = hasDistinctMobileSrc
    ? resolveOptimizedImageSources(cleanMobileSrc, {
        variant: imageVariant,
        targetWidth,
      })
    : null;

  const resolvedLoading = loading ?? (priority ? 'eager' : 'lazy');
  const resolvedDecoding = decoding ?? (priority ? 'sync' : 'async');
  const resolvedFetchPriority = fetchPriority ?? (priority ? 'high' : 'low');

  const imgElement = (
    <img
      ref={imgRef}
      src={fallbackSrc || effectiveSrc}
      alt={alt}
      loading={resolvedLoading}
      decoding={resolvedDecoding}
      fetchPriority={resolvedFetchPriority}
      referrerPolicy={referrerPolicy}
      className={className}
      {...imgProps}
    />
  );

  const hasDesktopWebp = Boolean(webpSrc && webpSrc !== fallbackSrc);
  const hasMobileSource = Boolean(
    mobileResolved && (mobileResolved.webpSrc || mobileResolved.fallbackSrc)
  );

  if (!hasDesktopWebp && !hasMobileSource) {
    return imgElement;
  }

  return (
    <picture className={pictureClassName || 'contents'}>
      {mobileResolved &&
        mobileResolved.webpSrc &&
        mobileResolved.webpSrc !== mobileResolved.fallbackSrc && (
          <source
            media={mobileMediaQuery}
            type="image/webp"
            srcSet={mobileResolved.webpSrc}
          />
        )}
      {mobileResolved && (mobileResolved.fallbackSrc || cleanMobileSrc) && (
        <source
          media={mobileMediaQuery}
          srcSet={mobileResolved.fallbackSrc || cleanMobileSrc}
        />
      )}
      {hasDesktopWebp && webpSrc && (
        <source type="image/webp" srcSet={webpSrc} />
      )}
      {imgElement}
    </picture>
  );
});
