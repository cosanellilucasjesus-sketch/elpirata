import React from 'react';
import { Check, Layers, Monitor, Smartphone } from 'lucide-react';
import type { BannerEditScope } from '../../../config/responsiveBannerConfig';

interface SaveScopeControlsProps {
  saveScope: BannerEditScope;
  onSelectSaveScope: (scope: BannerEditScope) => void;
  onSave: (scope: BannerEditScope) => void;
  hasPendingDesktop?: boolean;
  hasPendingMobile?: boolean;
  compact?: boolean;
}

export const SaveScopeControls: React.FC<SaveScopeControlsProps> = ({
  saveScope,
  onSelectSaveScope,
  onSave,
  hasPendingDesktop = false,
  hasPendingMobile = false,
  compact = false,
}) => {
  const heightClass = compact ? 'min-h-[34px]' : 'min-h-[38px]';

  const saveLabel =
    saveScope === 'desktop'
      ? 'Guardar solo Escritorio'
      : saveScope === 'mobile'
        ? 'Guardar solo Móvil'
        : 'Guardar en ambos';

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5 max-w-full">
      <div
        role="group"
        aria-label="Seleccionar formato donde aplicar al guardar"
        className="inline-flex flex-wrap items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 max-w-full"
      >
        <button
          type="button"
          onClick={() => onSelectSaveScope('desktop')}
          aria-pressed={saveScope === 'desktop'}
          title="Aplicar los cambios únicamente a Escritorio al guardar (Móvil publicado se mantiene intacto)"
          className={`${compact ? 'min-h-[28px] px-2' : 'min-h-[32px] px-2.5'} py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4BA2B6] ${
            saveScope === 'desktop'
              ? 'bg-white dark:bg-slate-900 text-[#0284C7] dark:text-sky-300 shadow-2xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Monitor className="w-3 h-3 text-[#0EA5E9] shrink-0" />
          <span>Solo Escritorio</span>
          {hasPendingDesktop && (
            <span
              aria-hidden="true"
              className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"
            />
          )}
        </button>

        <button
          type="button"
          onClick={() => onSelectSaveScope('mobile')}
          aria-pressed={saveScope === 'mobile'}
          title="Aplicar los cambios únicamente a Móvil al guardar (Escritorio publicado se mantiene intacto)"
          className={`${compact ? 'min-h-[28px] px-2' : 'min-h-[32px] px-2.5'} py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4BA2B6] ${
            saveScope === 'mobile'
              ? 'bg-white dark:bg-slate-900 text-[#C2410C] dark:text-orange-300 shadow-2xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Smartphone className="w-3 h-3 text-[#EA580C] shrink-0" />
          <span>Solo Móvil</span>
          {hasPendingMobile && (
            <span
              aria-hidden="true"
              className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"
            />
          )}
        </button>

        <button
          type="button"
          onClick={() => onSelectSaveScope('both')}
          aria-pressed={saveScope === 'both'}
          title="Guardar Escritorio y Móvil simultáneamente"
          className={`${compact ? 'min-h-[28px] px-2' : 'min-h-[32px] px-2.5'} py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4BA2B6] ${
            saveScope === 'both'
              ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-2xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Layers className="w-3 h-3 shrink-0" />
          <span>Ambos</span>
        </button>
      </div>

      <button
        type="button"
        onClick={() => onSave(saveScope)}
        className={`${heightClass} inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 ${
          saveScope === 'desktop'
            ? 'bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] focus-visible:ring-[#4BA2B6]'
            : 'bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] focus-visible:ring-[#4BA2B6]'
        }`}
      >
        <Check className="w-3.5 h-3.5 shrink-0" />
        <span>{saveLabel}</span>
      </button>
    </div>
  );
};
