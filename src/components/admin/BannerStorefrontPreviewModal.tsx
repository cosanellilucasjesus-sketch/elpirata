import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Eye,
  Monitor,
  Maximize2,
  Smartphone,
  X,
} from 'lucide-react';

import type { BannerEditScope } from '../../config/responsiveBannerConfig';
import { SaveScopeControls } from './banners/SaveScopeControls';

export type PreviewViewportMode = 'desktop' | 'mobile';

interface MeasuredBox {
  width: number;
  height: number;
}

interface BannerStorefrontPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  initialViewport?: PreviewViewportMode;
  onSaveAndPublish?: () => void;
  saveButtonLabel?: string;
  saveScope?: BannerEditScope;
  onSelectSaveScope?: (scope: BannerEditScope) => void;
  onSaveWithScope?: (scope: BannerEditScope) => void;
  hasPendingDesktop?: boolean;
  hasPendingMobile?: boolean;
  hasUnsavedChanges?: boolean;
  extraToolbarContent?: React.ReactNode;
  children: (viewport: PreviewViewportMode) => React.ReactNode;
}

export const BannerStorefrontPreviewModal: React.FC<
  BannerStorefrontPreviewModalProps
> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  initialViewport = 'desktop',
  onSaveAndPublish,
  saveButtonLabel = 'Guardar y publicar',
  saveScope = 'both',
  onSelectSaveScope,
  onSaveWithScope,
  hasPendingDesktop = false,
  hasPendingMobile = false,
  hasUnsavedChanges = true,
  extraToolbarContent,
  children,
}) => {
  const [viewport, setViewport] = useState<PreviewViewportMode>(initialViewport);
  const [measured, setMeasured] = useState<MeasuredBox>({ width: 0, height: 0 });
  const measuredTargetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setViewport(initialViewport);
    }
  }, [isOpen, initialViewport]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const node = measuredTargetRef.current;
    if (!node) return;

    const updateMeasure = () => {
      const rect = node.getBoundingClientRect();
      setMeasured({
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      });
    };

    updateMeasure();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => {
        updateMeasure();
      });
      observer.observe(node);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateMeasure);
    return () => window.removeEventListener('resize', updateMeasure);
  }, [isOpen, viewport]);

  if (!isOpen) return null;

  const aspectText =
    measured.width > 0 && measured.height > 0
      ? `${(measured.width / measured.height).toFixed(2)}:1`
      : '—';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 lg:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[1440px] max-h-[94dvh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Top Modal Header */}
        <header className="px-3 sm:px-5 py-2.5 sm:py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 sm:gap-3 shrink-0">
          <div className="min-w-0 flex-1 basis-[200px] space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <Eye className="w-4 h-4 text-[#0EA5E9] shrink-0" />
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight truncate">
                {title}
              </h2>
              {hasUnsavedChanges && (
                <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 whitespace-nowrap">
                  · Borrador sin guardar
                </span>
              )}
            </div>
            {subtitle && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {subtitle}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 max-w-full">
            {/* Viewport Switcher */}
            <div
              role="group"
              aria-label="Seleccionar resolución de vista previa"
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 max-w-full"
            >
              <button
                type="button"
                onClick={() => setViewport('desktop')}
                aria-pressed={viewport === 'desktop'}
                className={`min-h-[34px] px-2 sm:px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  viewport === 'desktop'
                    ? 'bg-white dark:bg-slate-900 text-[#0284C7] dark:text-sky-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Monitor className="w-3.5 h-3.5 shrink-0" />
                <span className="sm:hidden">1280px</span>
                <span className="hidden sm:inline">Escritorio (1280px)</span>
              </button>

              <button
                type="button"
                onClick={() => setViewport('mobile')}
                aria-pressed={viewport === 'mobile'}
                className={`min-h-[34px] px-2 sm:px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  viewport === 'mobile'
                    ? 'bg-white dark:bg-slate-900 text-[#0284C7] dark:text-sky-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5 shrink-0" />
                <span className="sm:hidden">390px</span>
                <span className="hidden sm:inline">Móvil (390px)</span>
              </button>
            </div>

            {onSaveWithScope && onSelectSaveScope ? (
              <SaveScopeControls
                compact
                saveScope={saveScope}
                onSelectSaveScope={onSelectSaveScope}
                onSave={(scope) => {
                  onSaveWithScope(scope);
                  onClose();
                }}
                hasPendingDesktop={hasPendingDesktop}
                hasPendingMobile={hasPendingMobile}
              />
            ) : onSaveAndPublish ? (
              <button
                type="button"
                onClick={() => {
                  onSaveAndPublish();
                  onClose();
                }}
                className="min-h-[36px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-lg bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>{saveButtonLabel}</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar vista previa"
              className="min-h-[36px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="w-3.5 h-3.5 shrink-0" />
              <span>Cerrar</span>
            </button>
          </div>
        </header>

        {/* Dimensions & Optional Context Sub-bar */}
        <div className="px-4 sm:px-5 py-2 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0">
          <div className="flex flex-wrap items-center gap-2 text-slate-600 dark:text-slate-300 tabular-nums">
            <Maximize2 className="w-3.5 h-3.5 text-[#0EA5E9] shrink-0" />
            <span className="font-semibold text-slate-800 dark:text-slate-100">
              Dimensiones reales en sitio:
            </span>
            <span className="font-mono font-bold text-[#0284C7] dark:text-sky-300">
              {measured.width > 0
                ? `${measured.width} × ${measured.height} px`
                : viewport === 'mobile'
                ? '390 px ancho'
                : '1280 px ancho'}
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
              ·
            </span>
            <span>Proporción {aspectText}</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
              ·
            </span>
            <span>
              {viewport === 'mobile'
                ? 'Simulación teléfono 390px'
                : 'Simulación pantalla escritorio 1280px'}
            </span>
          </div>

          {extraToolbarContent && (
            <div className="flex flex-wrap items-center gap-2">
              {extraToolbarContent}
            </div>
          )}
        </div>

        {/* Storefront Canvas */}
        <div className="flex-1 overflow-auto bg-[#F4F8FB] dark:bg-slate-950 p-3 sm:p-5 lg:p-6">
          <div
            className={`mx-auto transition-all duration-200 ${
              viewport === 'mobile'
                ? 'w-[390px] max-w-full rounded-[24px] border-[6px] border-slate-800 dark:border-slate-700 bg-white dark:bg-slate-950 shadow-2xl overflow-hidden'
                : 'w-[1280px] max-w-none bg-[#F4F8FB] dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden'
            }`}
          >
            {/* Minimal Storefront Browser Context Bar */}
            <div className="px-3.5 py-2 bg-[#0EA5E9] text-white flex items-center justify-between gap-2 text-[11px] font-bold">
              <div className="flex items-center gap-2 min-w-0">
                <span className="tracking-tight truncate">
                  EL PIRATA CBA · Vista en tienda
                </span>
              </div>
              <span className="font-mono text-[10px] opacity-90 tabular-nums shrink-0">
                {viewport === 'mobile' ? '390px Móvil' : '1280px Escritorio'}
              </span>
            </div>

            {/* Measured Storefront Render Area */}
            <div ref={measuredTargetRef} className="w-full bg-[#F4F8FB] dark:bg-slate-950">
              {children(viewport)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
