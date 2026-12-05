import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Package,
} from 'lucide-react';

interface FullscreenGalleryLightboxProps {
  isOpen: boolean;
  images: string[];
  title: string;
  initialIndex: number;
  onIndexChange?: (index: number) => void;
  onClose: () => void;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function getTouchDistance(t1: React.Touch, t2: React.Touch): number {
  const dx = t1.clientX - t2.clientX;
  const dy = t1.clientY - t2.clientY;
  return Math.hypot(dx, dy);
}

export const FullscreenGalleryLightbox: React.FC<
  FullscreenGalleryLightboxProps
> = ({ isOpen, images, title, initialIndex, onIndexChange, onClose }) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [scale, setScale] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const [isInteracting, setIsInteracting] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  const stageRef = useRef<HTMLDivElement>(null);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef<number>(1);
  const panStartPointRef = useRef<{ x: number; y: number } | null>(null);
  const panStartTranslateRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const swipeStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const lastTapTimeRef = useRef<number>(0);
  const isMouseDraggingRef = useRef(false);

  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(clamp(initialIndex, 0, Math.max(0, images.length - 1)));
      setScale(1);
      setTranslate({ x: 0, y: 0 });
    }
  }, [isOpen, initialIndex, images.length]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  const resetZoom = useCallback(() => {
    setScale(1);
    setTranslate({ x: 0, y: 0 });
  }, []);

  const goToIndex = useCallback(
    (next: number) => {
      if (images.length === 0) return;
      const wrapped =
        next < 0 ? images.length - 1 : next >= images.length ? 0 : next;
      setCurrentIndex(wrapped);
      resetZoom();
      onIndexChange?.(wrapped);
    },
    [images.length, onIndexChange, resetZoom]
  );

  const clampTranslate = useCallback(
    (x: number, y: number, targetScale: number) => {
      if (targetScale <= 1) return { x: 0, y: 0 };
      const stage = stageRef.current;
      const maxX = stage ? (stage.clientWidth * (targetScale - 1)) / 2 : 300;
      const maxY = stage ? (stage.clientHeight * (targetScale - 1)) / 2 : 300;
      return {
        x: clamp(x, -maxX, maxX),
        y: clamp(y, -maxY, maxY),
      };
    },
    []
  );

  const applyZoom = useCallback(
    (nextScale: number) => {
      const clampedScale = Number(clamp(nextScale, MIN_SCALE, MAX_SCALE).toFixed(2));
      setScale(clampedScale);
      setTranslate((prev) => clampTranslate(prev.x, prev.y, clampedScale));
    },
    [clampTranslate]
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.key === 'ArrowLeft' && images.length > 1) {
        e.preventDefault();
        goToIndex(currentIndex - 1);
      } else if (e.key === 'ArrowRight' && images.length > 1) {
        e.preventDefault();
        goToIndex(currentIndex + 1);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        applyZoom(scale + 0.5);
      } else if (e.key === '-') {
        e.preventDefault();
        applyZoom(scale - 0.5);
      } else if (e.key === '0') {
        e.preventDefault();
        resetZoom();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, currentIndex, images.length, scale, goToIndex, applyZoom, resetZoom, onClose]);

  const toggleDoubleTapZoom = (clientX?: number, clientY?: number) => {
    if (scale > 1.05) {
      resetZoom();
      return;
    }
    const targetScale = 2.25;
    const stage = stageRef.current;
    if (stage && clientX !== undefined && clientY !== undefined) {
      const rect = stage.getBoundingClientRect();
      const offsetX = (rect.left + rect.width / 2 - clientX) * 0.7;
      const offsetY = (rect.top + rect.height / 2 - clientY) * 0.7;
      setScale(targetScale);
      setTranslate(clampTranslate(offsetX, offsetY, targetScale));
    } else {
      setScale(targetScale);
      setTranslate({ x: 0, y: 0 });
    }
  };

  // Touch handlers: 2-finger pinch zoom + 1-finger pan (zoomed) or swipe (1x) + double-tap zoom
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      setIsInteracting(true);
      pinchStartDistRef.current = getTouchDistance(e.touches[0], e.touches[1]);
      pinchStartScaleRef.current = scale;
      panStartPointRef.current = null;
      swipeStartRef.current = null;
      return;
    }

    if (e.touches.length === 1) {
      const touch = e.touches[0];
      const now = Date.now();
      if (now - lastTapTimeRef.current < 280) {
        lastTapTimeRef.current = 0;
        toggleDoubleTapZoom(touch.clientX, touch.clientY);
        return;
      }
      lastTapTimeRef.current = now;

      if (scale > 1.02) {
        setIsInteracting(true);
        panStartPointRef.current = { x: touch.clientX, y: touch.clientY };
        panStartTranslateRef.current = translate;
        swipeStartRef.current = null;
      } else {
        swipeStartRef.current = {
          x: touch.clientX,
          y: touch.clientY,
          time: now,
        };
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      const currentDist = getTouchDistance(e.touches[0], e.touches[1]);
      const ratio = currentDist / pinchStartDistRef.current;
      const nextScale = clamp(
        pinchStartScaleRef.current * ratio,
        MIN_SCALE,
        MAX_SCALE
      );
      setScale(nextScale);
      setTranslate((prev) => clampTranslate(prev.x, prev.y, nextScale));
      return;
    }

    if (e.touches.length === 1 && scale > 1.02 && panStartPointRef.current) {
      const touch = e.touches[0];
      const dx = touch.clientX - panStartPointRef.current.x;
      const dy = touch.clientY - panStartPointRef.current.y;
      setTranslate(
        clampTranslate(
          panStartTranslateRef.current.x + dx,
          panStartTranslateRef.current.y + dy,
          scale
        )
      );
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length < 2) {
      pinchStartDistRef.current = null;
    }

    if (
      e.touches.length === 0 &&
      scale <= 1.02 &&
      swipeStartRef.current &&
      images.length > 1
    ) {
      const changed = e.changedTouches[0];
      if (changed) {
        const dx = changed.clientX - swipeStartRef.current.x;
        const dy = changed.clientY - swipeStartRef.current.y;
        const elapsed = Date.now() - swipeStartRef.current.time;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2 && elapsed < 700) {
          goToIndex(dx < 0 ? currentIndex + 1 : currentIndex - 1);
        }
      }
    }

    if (e.touches.length === 0) {
      setIsInteracting(false);
      panStartPointRef.current = null;
      swipeStartRef.current = null;
      if (scale <= 1.04) {
        resetZoom();
      }
    }
  };

  // Mouse pan & wheel zoom for desktop convenience
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (scale <= 1.02) return;
    isMouseDraggingRef.current = true;
    setIsInteracting(true);
    panStartPointRef.current = { x: e.clientX, y: e.clientY };
    panStartTranslateRef.current = translate;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isMouseDraggingRef.current || !panStartPointRef.current) return;
    const dx = e.clientX - panStartPointRef.current.x;
    const dy = e.clientY - panStartPointRef.current.y;
    setTranslate(
      clampTranslate(
        panStartTranslateRef.current.x + dx,
        panStartTranslateRef.current.y + dy,
        scale
      )
    );
  };

  const handleMouseUp = () => {
    isMouseDraggingRef.current = false;
    setIsInteracting(false);
    panStartPointRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.deltaY === 0) return;
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    applyZoom(scale + delta);
  };

  if (!isOpen || images.length === 0) return null;

  const activeImage = images[currentIndex] || images[0];
  const hasMultiple = images.length > 1;
  const zoomPercent = Math.round(scale * 100);

  return (
    <div
      className="fixed inset-0 z-70 bg-slate-950/97 text-white flex flex-col justify-between select-none animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label={`Galería en pantalla completa: ${title}`}
      onClick={onClose}
    >
      {/* Top Toolbar */}
      <div
        className="flex items-center justify-between gap-2 px-3 sm:px-5 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] border-b border-white/10 bg-slate-950/80 backdrop-blur-xs"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <span className="font-bold text-white tabular-nums shrink-0">
              {currentIndex + 1} / {images.length}
            </span>
            <span aria-hidden="true" className="text-slate-500">
              ·
            </span>
            <span className="truncate">{title}</span>
          </div>
          <p className="text-[11px] text-slate-400 hidden sm:block mt-0.5">
            Pellizcá o hacé doble toque para hacer zoom · Deslizá para cambiar de foto
          </p>
        </div>

        {/* Zoom Controls + Close */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => applyZoom(scale - 0.5)}
            disabled={scale <= MIN_SCALE}
            aria-label="Alejar imagen"
            title="Alejar"
            className="glass-btn-overlay min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center rounded-lg disabled:opacity-35 disabled:pointer-events-none text-white cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <span className="min-w-[46px] text-center text-xs font-bold tabular-nums text-slate-200">
            {zoomPercent}%
          </span>

          <button
            type="button"
            onClick={() => applyZoom(scale + 0.5)}
            disabled={scale >= MAX_SCALE}
            aria-label="Acercar imagen"
            title="Acercar"
            className="glass-btn-overlay min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center rounded-lg disabled:opacity-35 disabled:pointer-events-none text-white cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          {scale > 1.02 && (
            <button
              type="button"
              onClick={resetZoom}
              aria-label="Restablecer zoom"
              title="Restablecer zoom (100%)"
              className="glass-btn-primary min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center rounded-lg text-white cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar galería"
            title="Cerrar galería"
            className="glass-btn-overlay min-w-[44px] min-h-[44px] ml-1 flex items-center justify-center rounded-full text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Interactive Zoom & Touch Stage */}
      <div
        ref={stageRef}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => toggleDoubleTapZoom(e.clientX, e.clientY)}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        style={{ touchAction: 'none' }}
        className={`relative flex-1 flex items-center justify-center overflow-hidden p-3 sm:p-8 ${
          scale > 1.02 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
        }`}
      >
        {failedImages[currentIndex] ? (
          <div className="flex flex-col items-center justify-center gap-2 text-slate-400">
            <Package className="w-12 h-12" />
            <span className="text-xs">No se pudo cargar la imagen</span>
          </div>
        ) : (
          <div
            style={{
              transform: `translate3d(${translate.x}px, ${translate.y}px, 0) scale(${scale})`,
              transition: isInteracting
                ? 'none'
                : 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            className="w-full h-full flex items-center justify-center will-change-transform"
          >
            <div className="bg-white rounded-xs p-2 sm:p-4 shadow-2xl max-w-full max-h-full flex items-center justify-center">
              <img
                src={activeImage}
                alt={`${title} - vista ${currentIndex + 1}`}
                referrerPolicy="no-referrer"
                draggable={false}
                onError={() =>
                  setFailedImages((prev) => ({ ...prev, [currentIndex]: true }))
                }
                className="max-w-[90vw] max-h-[68dvh] sm:max-h-[72dvh] object-contain pointer-events-none"
              />
            </div>
          </div>
        )}

        {/* Mobile hint banner when unzoomed */}
        {scale <= 1.02 && (
          <div className="sm:hidden absolute bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/60 border border-white/10 text-[11px] text-slate-300 whitespace-nowrap pointer-events-none">
            Pellizcá o doble toque para zoom{hasMultiple ? ' · Deslizá' : ''}
          </div>
        )}

        {/* Prev / Next Navigation Buttons */}
        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goToIndex(currentIndex - 1);
              }}
              aria-label="Foto anterior"
              className="glass-btn-overlay flex absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] rounded-full text-white items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goToIndex(currentIndex + 1);
              }}
              aria-label="Siguiente foto"
              className="glass-btn-overlay flex absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] rounded-full text-white items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}
      </div>

      {/* Bottom Thumbnail Strip & Pagination */}
      <div
        className="px-3 sm:px-6 pt-2 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-white/10 bg-slate-950/85 backdrop-blur-xs"
        onClick={(e) => e.stopPropagation()}
      >
        {hasMultiple ? (
          <div className="flex items-center justify-center gap-2 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {images.map((img, idx) => {
              const isActive = idx === currentIndex;
              return (
                <button
                  key={`fullscreen-thumb-${idx}`}
                  type="button"
                  onClick={() => goToIndex(idx)}
                  aria-label={`Ver imagen ${idx + 1} de ${images.length}`}
                  aria-current={isActive ? 'true' : 'false'}
                  className={`w-13 h-13 sm:w-14 sm:h-14 rounded-xs p-0.5 bg-white border-2 shrink-0 overflow-hidden transition-all cursor-pointer ${
                    isActive
                      ? 'border-[#0EA5E9] ring-2 ring-[#0EA5E9]/40 scale-105'
                      : 'border-white/25 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${title} miniatura ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-center text-[11px] text-slate-400 py-1">
            Tocá + / - o usá zoom táctil para ver los detalles de cerca
          </p>
        )}
      </div>
    </div>
  );
};
