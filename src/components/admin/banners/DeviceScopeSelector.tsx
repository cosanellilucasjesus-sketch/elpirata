import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  Layers,
  Monitor,
  Smartphone,
} from 'lucide-react';
import type {
  BannerDeviceViewport,
  BannerEditScope,
} from '../../../config/responsiveBannerConfig';

interface DeviceScopeSelectorProps {
  activeDevice: BannerDeviceViewport;
  onSelectDevice: (device: BannerDeviceViewport) => void;
  editScope: BannerEditScope;
  onSelectScope: (scope: BannerEditScope) => void;
  hasDifferences: boolean;
  hasPendingDesktop?: boolean;
  hasPendingMobile?: boolean;
  onCopyDesktopToMobile: () => void;
  onCopyMobileToDesktop: () => void;
  onSyncBoth: () => void;
  contextLabel?: string;
  compact?: boolean;
}

export const DeviceScopeSelector: React.FC<DeviceScopeSelectorProps> = ({
  activeDevice,
  onSelectDevice,
  editScope,
  onSelectScope,
  hasDifferences,
  hasPendingDesktop = false,
  hasPendingMobile = false,
  onCopyDesktopToMobile,
  onCopyMobileToDesktop,
  onSyncBoth,
  contextLabel = 'esta sección',
  compact = false,
}) => {
  const isSimultaneous = editScope === 'both';

  const handleSelectEditMode = (simultaneous: boolean) => {
    onSelectScope(simultaneous ? 'both' : activeDevice);
  };

  const scopeHint = isSimultaneous
    ? `Modo simultáneo activo: cualquier cambio en ${contextLabel} actualiza Escritorio y Móvil al mismo tiempo.`
    : activeDevice === 'desktop'
      ? `Editando Escritorio (≥ 768px) en ${contextLabel}. Contenidos, estilos y dimensiones de Móvil quedan intactos.`
      : `Editando Móvil (< 768px) en ${contextLabel}. Contenidos, estilos y dimensiones de Escritorio quedan intactos.`;

  return (
    <section
      aria-label="Separación de vistas entre Escritorio y Móvil"
      className={`rounded-xl border transition-colors ${
        isSimultaneous
          ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
          : activeDevice === 'desktop'
            ? 'border-sky-200 dark:border-sky-900/70 bg-sky-50/40 dark:bg-sky-950/20'
            : 'border-orange-200 dark:border-orange-900/70 bg-orange-50/40 dark:bg-orange-950/20'
      } ${compact ? 'p-3 space-y-2.5' : 'p-3.5 sm:p-4 space-y-3'}`}
    >
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-3">
        {/* Left: Primary View Selector (Desktop vs Mobile) + Edit Isolation Mode */}
        <div className="flex flex-wrap items-end gap-3.5">
          <div className="space-y-1">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Vista activa
            </span>
            <div
              role="group"
              aria-label="Alternar entre vista de escritorio y móvil"
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            >
              <button
                type="button"
                onClick={() => onSelectDevice('desktop')}
                aria-pressed={activeDevice === 'desktop'}
                className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4BA2B6] ${
                  activeDevice === 'desktop'
                    ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6] shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white/75 dark:hover:bg-slate-700'
                }`}
              >
                <Monitor className="w-3.5 h-3.5 shrink-0" />
                <span>Escritorio</span>
                <span
                  className={`text-[10px] font-semibold tabular-nums ${
                    activeDevice === 'desktop'
                      ? 'text-sky-100'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  ≥768px
                </span>
                {hasPendingDesktop && (
                  <span
                    aria-label="Cambios sin guardar en Escritorio"
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      activeDevice === 'desktop' ? 'bg-amber-200' : 'bg-amber-500'
                    }`}
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => onSelectDevice('mobile')}
                aria-pressed={activeDevice === 'mobile'}
                className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4BA2B6] ${
                  activeDevice === 'mobile'
                    ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6] shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white/75 dark:hover:bg-slate-700'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5 shrink-0" />
                <span>Móvil</span>
                <span
                  className={`text-[10px] font-semibold tabular-nums ${
                    activeDevice === 'mobile'
                      ? 'text-orange-100'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  &lt;768px
                </span>
                {hasPendingMobile && (
                  <span
                    aria-label="Cambios sin guardar en Móvil"
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      activeDevice === 'mobile' ? 'bg-amber-200' : 'bg-amber-500'
                    }`}
                  />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Alcance al editar
            </span>
            <div
              role="group"
              aria-label="Seleccionar si las ediciones son independientes por vista o simultáneas"
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            >
              <button
                type="button"
                onClick={() => handleSelectEditMode(false)}
                aria-pressed={!isSimultaneous}
                className={`min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4BA2B6] ${
                  !isSimultaneous
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-600 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white/75 dark:hover:bg-slate-700'
                }`}
              >
                {activeDevice === 'desktop' ? (
                  <Monitor className="w-3.5 h-3.5 text-[#0EA5E9] shrink-0" />
                ) : (
                  <Smartphone className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                )}
                <span>
                  Independiente ({activeDevice === 'desktop' ? 'Escritorio' : 'Móvil'})
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectEditMode(true)}
                aria-pressed={isSimultaneous}
                className={`min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4BA2B6] ${
                  isSimultaneous
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white/75 dark:hover:bg-slate-700'
                }`}
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>Simultáneo en ambos</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Unboxed Sync Status + Quick Copy Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold whitespace-nowrap">
            {hasDifferences ? (
              <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                <span>Escritorio y Móvil independientes</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Mismo contenido en ambos</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onCopyDesktopToMobile}
              title="Copiar contenidos, estilos y dimensiones actuales de Escritorio hacia Móvil"
              className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Copy className="w-3 h-3 text-[#0EA5E9] shrink-0" />
              <span>Escritorio</span>
              <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
              <span>Móvil</span>
            </button>

            <button
              type="button"
              onClick={onCopyMobileToDesktop}
              title="Copiar contenidos, estilos y dimensiones actuales de Móvil hacia Escritorio"
              className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Copy className="w-3 h-3 text-[#EA580C] shrink-0" />
              <span>Móvil</span>
              <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
              <span>Escritorio</span>
            </button>

            {hasDifferences && (
              <button
                type="button"
                onClick={onSyncBoth}
                title={`Unificar ambos formatos usando la configuración actual de ${
                  activeDevice === 'desktop' ? 'Escritorio' : 'Móvil'
                }`}
                className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/70 text-[11px] font-bold text-[#0284C7] dark:text-sky-300 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Layers className="w-3 h-3 shrink-0" />
                <span>Igualar ambos</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Contextual guidance line */}
      <div className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300 pt-1.5 border-t border-slate-200/70 dark:border-slate-800/80">
        {isSimultaneous ? (
          <Layers className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300 shrink-0" />
        ) : activeDevice === 'desktop' ? (
          <Monitor className="w-3.5 h-3.5 text-[#0EA5E9] shrink-0" />
        ) : (
          <Smartphone className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
        )}
        <span>{scopeHint}</span>
      </div>
    </section>
  );
};
