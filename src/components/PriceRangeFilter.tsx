import React from 'react';
import { DollarSign, RotateCcw } from 'lucide-react';

interface PriceRangeFilterProps {
  minBound: number;
  maxBound: number;
  step: number;
  minPrice: number | null | undefined;
  maxPrice: number | null | undefined;
  onChange: (nextMin: number | null, nextMax: number | null) => void;
}

export const PriceRangeFilter: React.FC<PriceRangeFilterProps> = ({
  minBound,
  maxBound,
  step,
  minPrice,
  maxPrice,
  onChange,
}) => {
  const safeMaxBound = Math.max(minBound + step, maxBound);
  const currentMin =
    minPrice != null ? Math.max(minBound, Math.min(minPrice, safeMaxBound - step)) : minBound;
  const currentMax =
    maxPrice != null ? Math.min(safeMaxBound, Math.max(maxPrice, currentMin + step)) : safeMaxBound;

  const isFiltered = minPrice != null || maxPrice != null;
  const totalSpan = safeMaxBound - minBound || 1;
  const minPercent = ((currentMin - minBound) / totalSpan) * 100;
  const maxPercent = ((currentMax - minBound) / totalSpan) * 100;

  const formatArs = (value: number) =>
    `$${Math.round(value).toLocaleString('es-AR')}`;

  const handleMinSliderChange = (rawValue: number) => {
    const clamped = Math.min(rawValue, currentMax - step);
    const nextMin = clamped <= minBound ? null : clamped;
    const nextMax = currentMax >= safeMaxBound ? null : currentMax;
    onChange(nextMin, nextMax);
  };

  const handleMaxSliderChange = (rawValue: number) => {
    const clamped = Math.max(rawValue, currentMin + step);
    const nextMin = currentMin <= minBound ? null : currentMin;
    const nextMax = clamped >= safeMaxBound ? null : clamped;
    onChange(nextMin, nextMax);
  };

  const handleMinInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '');
    if (!digits) {
      onChange(null, maxPrice ?? null);
      return;
    }
    const parsed = Number(digits);
    const clamped = Math.max(minBound, Math.min(parsed, currentMax - step));
    onChange(clamped <= minBound ? null : clamped, maxPrice ?? null);
  };

  const handleMaxInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '');
    if (!digits) {
      onChange(minPrice ?? null, null);
      return;
    }
    const parsed = Number(digits);
    const clamped = Math.min(safeMaxBound, Math.max(parsed, currentMin + step));
    onChange(minPrice ?? null, clamped >= safeMaxBound ? null : clamped);
  };

  return (
    <div className="space-y-3 pt-3 border-t border-sky-100/80 dark:border-white/10">
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold uppercase tracking-wider text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
          <DollarSign className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400" />
          <span>Rango de precio</span>
        </span>
        {isFiltered && (
          <button
            type="button"
            onClick={() => onChange(null, null)}
            className="glass-btn-subtle-orange inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold text-[#EA580C] dark:text-orange-400 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Todo</span>
          </button>
        )}
      </div>

      {/* Live Selected Range Summary */}
      <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-100 tabular-nums">
        <span>{formatArs(currentMin)}</span>
        <span className="text-slate-400 dark:text-slate-500 font-normal">—</span>
        <span>{formatArs(currentMax)}</span>
      </div>

      {/* Dual-Thumb Range Slider */}
      <div className="relative h-7 flex items-center select-none">
        {/* Base Track */}
        <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 relative overflow-hidden">
          <div
            className="absolute top-0 bottom-0 bg-[#0EA5E9] dark:bg-sky-400 rounded-full"
            style={{
              left: `${minPercent}%`,
              width: `${Math.max(0, maxPercent - minPercent)}%`,
            }}
          />
        </div>

        {/* Min Thumb */}
        <input
          type="range"
          min={minBound}
          max={safeMaxBound}
          step={step}
          value={currentMin}
          onChange={(e) => handleMinSliderChange(Number(e.target.value))}
          aria-label="Precio mínimo"
          className={`price-range-input absolute inset-x-0 w-full h-7 m-0 ${
            currentMin > minBound + totalSpan * 0.65 ? 'z-30' : 'z-20'
          }`}
        />

        {/* Max Thumb */}
        <input
          type="range"
          min={minBound}
          max={safeMaxBound}
          step={step}
          value={currentMax}
          onChange={(e) => handleMaxSliderChange(Number(e.target.value))}
          aria-label="Precio máximo"
          className="price-range-input absolute inset-x-0 w-full h-7 m-0 z-20"
        />
      </div>

      {/* Precision Min / Max Inputs */}
      <div className="grid grid-cols-2 gap-2">
        <label className="block space-y-1">
          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block">
            Mínimo
          </span>
          <div className="relative flex items-center">
            <span className="absolute left-2 text-[11px] font-semibold text-slate-400 pointer-events-none">
              $
            </span>
            <input
              type="text"
              inputMode="numeric"
              value={minPrice != null ? String(minPrice) : ''}
              placeholder={String(minBound)}
              onChange={handleMinInputChange}
              aria-label="Ingresar precio mínimo"
              className="w-full min-h-[36px] pl-5 pr-2 py-1 glass-input-surface rounded-xl text-base sm:text-xs font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 tabular-nums focus:outline-hidden focus:border-[#0EA5E9]"
            />
          </div>
        </label>

        <label className="block space-y-1">
          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block">
            Máximo
          </span>
          <div className="relative flex items-center">
            <span className="absolute left-2 text-[11px] font-semibold text-slate-400 pointer-events-none">
              $
            </span>
            <input
              type="text"
              inputMode="numeric"
              value={maxPrice != null ? String(maxPrice) : ''}
              placeholder={String(safeMaxBound)}
              onChange={handleMaxInputChange}
              aria-label="Ingresar precio máximo"
              className="w-full min-h-[36px] pl-5 pr-2 py-1 glass-input-surface rounded-xl text-base sm:text-xs font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 tabular-nums focus:outline-hidden focus:border-[#0EA5E9]"
            />
          </div>
        </label>
      </div>
    </div>
  );
};
