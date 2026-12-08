import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CloudinaryVideoTransformOptions,
  buildCloudinaryPosterUrl,
  formatCloudinaryAspectRatio,
  normalizeCloudinaryVideoUrl,
} from '../utils/video';

export type ResponsiveVideoBreakpoint = 'mobile' | 'tablet' | 'desktop';

export interface ResponsiveVideoAspectMap {
  /** Relación de aspecto en móvil (< 640px), ej. "16/9" o "4/3" */
  mobile: string;
  /** Relación de aspecto en tablet (640px - 1023px), ej. "16/9" o "21/9" */
  tablet?: string;
  /** Relación de aspecto en escritorio (>= 1024px), ej. "21/9" o "4/1" */
  desktop: string;
}

export interface ResponsiveVideoWidthMap {
  mobile?: number;
  tablet?: number;
  desktop?: number;
}

const DEFAULT_CLOUDINARY_WIDTHS: Required<ResponsiveVideoWidthMap> = {
  mobile: 720,
  tablet: 1280,
  desktop: 1600,
};

function detectViewportBreakpoint(): ResponsiveVideoBreakpoint {
  if (typeof window === 'undefined') return 'desktop';
  const width = window.innerWidth;
  if (width < 640) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

function toCssAspectRatio(ratio?: string): string | undefined {
  const clean = (ratio || '').trim().replace(/\s+/g, '');
  if (!clean) return undefined;
  const parts = clean.split(/[:/]/);
  if (parts.length === 2 && Number(parts[0]) > 0 && Number(parts[1]) > 0) {
    return `${parts[0]} / ${parts[1]}`;
  }
  if (/^\d+(?:\.\d+)?$/.test(clean) && Number(clean) > 0) {
    return clean;
  }
  return undefined;
}

export interface ResponsiveBannerVideoProps {
  /** URL del video (Cloudinary, MP4, WebM, Firebase Storage, Data URL o blob) */
  src: string;
  /** Imagen póster opcional mientras carga o en modo ahorro de datos */
  poster?: string;
  /** Título accesible del video para lectores de pantalla */
  title?: string;
  /** Relación de aspecto fija para el contenedor y recorte Cloudinary (ej. "16/9", "4/3", "3/4") */
  aspectRatio?: string;
  /** Relaciones de aspecto dinámicas por tamaño de pantalla (mobile / tablet / desktop) */
  responsiveAspectRatios?: ResponsiveVideoAspectMap;
  /** Clases Tailwind responsive de aspect-ratio aplicadas al contenedor (ej. "aspect-[16/9] sm:aspect-[21/9]") */
  aspectClassName?: string;
  /** Modo de recorte en Cloudinary cuando se aplica relación de aspecto (por defecto "fill" -> c_fill) */
  cloudinaryCrop?: CloudinaryVideoTransformOptions['crop'];
  /** Gravedad del recorte en Cloudinary (por defecto "center" -> g_center) */
  cloudinaryGravity?: string;
  /** Anchos máximos por breakpoint para optimizar peso en Cloudinary */
  cloudinaryWidths?: ResponsiveVideoWidthMap;
  /** Desactiva entrega adaptativa por ancho en Cloudinary si se requiere ancho completo */
  disableResponsiveCloudinaryWidth?: boolean;
  /** Fuerza el breakpoint de vista previa en el panel admin */
  previewViewport?: 'mobile' | 'desktop';
  /** Cuando true, el contenedor llena un padre posicionado (ej. absolute inset-0) manteniendo el recorte dinámico en Cloudinary */
  fillContainer?: boolean;
  /** Habilita reproducción automática (por defecto true) */
  autoPlay?: boolean;
  /** Repetición continua sin cortes (por defecto true) */
  loop?: boolean;
  /** Video silenciado para garantizar autoplay en web y móvil (por defecto true) */
  muted?: boolean;
  /** Estrategia de precarga HTML5 */
  preload?: 'none' | 'metadata' | 'auto';
  /** Clases adicionales sobre el elemento <video> */
  className?: string;
  /** Clases del contenedor responsive exterior */
  containerClassName?: string;
  /** Ref opcional hacia el elemento <video> subyacente */
  videoRef?: React.MutableRefObject<HTMLVideoElement | null>;
  /** Callbacks nativos de reproducción y error */
  onLoadedData?: React.ReactEventHandler<HTMLVideoElement>;
  onCanPlay?: React.ReactEventHandler<HTMLVideoElement>;
  onPlay?: React.ReactEventHandler<HTMLVideoElement>;
  onPause?: React.ReactEventHandler<HTMLVideoElement>;
  onError?: React.ReactEventHandler<HTMLVideoElement>;
}

/**
 * Reproductor de video responsive para banners (Cloudinary, Firebase Storage y MP4/WebM directos).
 * Aplica aspect-ratio fijo o responsivo al contenedor, object-fit: cover sin deformaciones,
 * transforma dinámicamente las URLs de Cloudinary con c_fill y ar_<proporción> según la pantalla
 * y cuenta con respaldo automático a la URL base/original ante errores de transformación.
 */
export const ResponsiveBannerVideo: React.FC<ResponsiveBannerVideoProps> = ({
  src,
  poster,
  title,
  aspectRatio,
  responsiveAspectRatios,
  aspectClassName = '',
  cloudinaryCrop = 'fill',
  cloudinaryGravity = 'center',
  cloudinaryWidths,
  disableResponsiveCloudinaryWidth = false,
  previewViewport,
  fillContainer = false,
  autoPlay = true,
  loop = true,
  muted = true,
  preload = 'auto',
  className = '',
  containerClassName = '',
  videoRef,
  onLoadedData,
  onCanPlay,
  onPlay,
  onPause,
  onError,
}) => {
  const [viewportBreakpoint, setViewportBreakpoint] = useState<ResponsiveVideoBreakpoint>(() =>
    detectViewportBreakpoint()
  );
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const internalVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    setFailedUrls([]);
  }, [src]);

  useEffect(() => {
    if (previewViewport || typeof window === 'undefined') return;
    const updateBreakpoint = () => {
      const next = detectViewportBreakpoint();
      setViewportBreakpoint((prev) => (prev === next ? prev : next));
    };
    updateBreakpoint();

    const mobileMq = window.matchMedia('(max-width: 639px)');
    const tabletMq = window.matchMedia('(min-width: 640px) and (max-width: 1023px)');

    if (typeof mobileMq.addEventListener === 'function') {
      mobileMq.addEventListener('change', updateBreakpoint);
      tabletMq.addEventListener('change', updateBreakpoint);
      return () => {
        mobileMq.removeEventListener('change', updateBreakpoint);
        tabletMq.removeEventListener('change', updateBreakpoint);
      };
    }

    window.addEventListener('resize', updateBreakpoint);
    return () => {
      window.removeEventListener('resize', updateBreakpoint);
    };
  }, [previewViewport]);

  const activeBreakpoint: ResponsiveVideoBreakpoint = previewViewport || viewportBreakpoint;

  const activeAspectRatio = useMemo(() => {
    if (responsiveAspectRatios) {
      if (activeBreakpoint === 'mobile') return responsiveAspectRatios.mobile;
      if (activeBreakpoint === 'tablet') {
        return responsiveAspectRatios.tablet || responsiveAspectRatios.desktop;
      }
      return responsiveAspectRatios.desktop;
    }
    return aspectRatio;
  }, [responsiveAspectRatios, aspectRatio, activeBreakpoint]);

  const activeCloudinaryWidth = useMemo(() => {
    if (disableResponsiveCloudinaryWidth) return undefined;
    const mergedWidths = { ...DEFAULT_CLOUDINARY_WIDTHS, ...cloudinaryWidths };
    return mergedWidths[activeBreakpoint];
  }, [disableResponsiveCloudinaryWidth, cloudinaryWidths, activeBreakpoint]);

  const cloudinaryOptions = useMemo<CloudinaryVideoTransformOptions | undefined>(() => {
    const formattedAr = formatCloudinaryAspectRatio(activeAspectRatio);
    if (!formattedAr && !activeCloudinaryWidth) return undefined;
    return {
      aspectRatio: formattedAr,
      crop: cloudinaryCrop,
      gravity: cloudinaryGravity,
      width: activeCloudinaryWidth,
    };
  }, [activeAspectRatio, cloudinaryCrop, cloudinaryGravity, activeCloudinaryWidth]);

  const candidateSrcs = useMemo(() => {
    const candidates: string[] = [];
    const pushUnique = (u?: string) => {
      const clean = (u || '').trim();
      if (clean && !candidates.includes(clean)) {
        candidates.push(clean);
      }
    };
    pushUnique(normalizeCloudinaryVideoUrl(src, cloudinaryOptions));
    pushUnique(normalizeCloudinaryVideoUrl(src));
    if (!/player\.cloudinary\.com\/embed/i.test(src)) {
      pushUnique(src);
    }
    return candidates;
  }, [src, cloudinaryOptions]);

  const activeSrc = useMemo(
    () => candidateSrcs.find((candidate) => !failedUrls.includes(candidate)) || '',
    [candidateSrcs, failedUrls]
  );

  const effectivePoster = useMemo(() => {
    const cleanPoster = (poster || '').trim();
    if (cleanPoster) return cleanPoster;
    return buildCloudinaryPosterUrl(src, cloudinaryOptions);
  }, [poster, src, cloudinaryOptions]);

  const tryPlayElement = useCallback(
    (el: HTMLVideoElement | null) => {
      if (!el) return;
      el.defaultMuted = muted;
      el.muted = muted;
      el.playsInline = true;
      if (!autoPlay) return;
      if (el.paused) {
        const playPromise = el.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      }
    },
    [autoPlay, muted]
  );

  const setRef = useCallback(
    (el: HTMLVideoElement | null) => {
      internalVideoRef.current = el;
      if (videoRef) {
        videoRef.current = el;
      }
      if (!el) return;
      el.defaultMuted = muted;
      el.muted = muted;
      el.playsInline = true;
      if (muted) {
        el.setAttribute('muted', '');
      } else {
        el.removeAttribute('muted');
      }
      if (autoPlay) {
        el.setAttribute('autoplay', '');
      } else {
        el.removeAttribute('autoplay');
      }
      el.setAttribute('playsinline', '');
      el.setAttribute('webkit-playsinline', 'true');
      if (loop) {
        el.setAttribute('loop', '');
      }
    },
    [videoRef, muted, autoPlay, loop]
  );

  useEffect(() => {
    const el = internalVideoRef.current;
    if (!el) return;
    el.defaultMuted = muted;
    el.muted = muted;
    if (muted) {
      el.setAttribute('muted', '');
    } else {
      el.removeAttribute('muted');
    }
    if (autoPlay && el.paused) {
      tryPlayElement(el);
    } else if (!autoPlay && !el.paused) {
      el.pause();
    }
  }, [muted, autoPlay, activeSrc, tryPlayElement]);

  if (!activeSrc) return null;

  const cssAspectRatio = !fillContainer && !aspectClassName ? toCssAspectRatio(activeAspectRatio) : undefined;
  const shouldUseFullHeight = fillContainer || (!cssAspectRatio && !aspectClassName);

  const containerStyle: React.CSSProperties = {
    width: '100%',
    ...(shouldUseFullHeight ? { height: '100%' } : {}),
    ...(cssAspectRatio ? { aspectRatio: cssAspectRatio } : {}),
  };

  return (
    <div
      className={`relative w-full overflow-hidden ${shouldUseFullHeight ? 'h-full' : ''} ${aspectClassName} ${containerClassName}`.trim()}
      style={containerStyle}
    >
      <video
        key={activeSrc}
        ref={setRef}
        src={activeSrc}
        poster={effectivePoster || undefined}
        aria-label={title || 'Video promocional de banner'}
        autoPlay={autoPlay}
        loop={loop}
        muted={muted}
        playsInline
        preload={autoPlay && preload === 'metadata' ? 'auto' : preload}
        onLoadedData={(e) => {
          tryPlayElement(e.currentTarget);
          onLoadedData?.(e);
        }}
        onCanPlay={(e) => {
          tryPlayElement(e.currentTarget);
          onCanPlay?.(e);
        }}
        onPlay={onPlay}
        onPause={onPause}
        onError={(e) => {
          const remaining = candidateSrcs.filter(
            (candidate) => candidate !== activeSrc && !failedUrls.includes(candidate)
          );
          if (remaining.length > 0) {
            setFailedUrls((prev) =>
              prev.includes(activeSrc) ? prev : [...prev, activeSrc]
            );
            return;
          }
          onError?.(e);
        }}
        className={`block w-full h-full object-cover object-center ${className}`.trim()}
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          minWidth: '100%',
          minHeight: '100%',
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'center',
        }}
      />
    </div>
  );
};
