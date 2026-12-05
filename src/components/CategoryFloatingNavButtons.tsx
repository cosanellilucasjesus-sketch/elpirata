import React from 'react';
import { ArrowLeft, Home } from 'lucide-react';

export interface CategoryFloatingNavButtonsProps {
  onReturnHome?: () => void;
  onReturnToAdmin?: () => void;
  className?: string;
}

const FLOATING_CAT_BTN_CLASS =
  'min-h-[40px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl glass-btn-surface text-xs font-semibold text-slate-800 dark:text-slate-100 hover:text-[#0284C7] dark:hover:text-sky-300 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer whitespace-nowrap shrink-0';

export const CategoryFloatingNavButtons: React.FC<
  CategoryFloatingNavButtonsProps
> = React.memo(({ onReturnHome, className = '' }) => {
  if (!onReturnHome) return null;

  return (
    <div
      className={`max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2.5 pointer-events-none ${className}`}
    >
      <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto pointer-events-auto">
        <button
          type="button"
          onClick={onReturnHome}
          aria-label="Volver a la página principal"
          className={`${FLOATING_CAT_BTN_CLASS} flex-1 sm:flex-none`}
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          <Home className="w-3.5 h-3.5 shrink-0 text-[#0EA5E9]" />
          <span>Volver al inicio</span>
        </button>
      </div>
    </div>
  );
});
