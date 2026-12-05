import React from 'react';
import { Palette, RotateCcw, Check } from 'lucide-react';
import {
  BadgeColorPreset,
  composeHexWithAlpha,
  getContrastTextColor,
  sanitizeHexColor,
  splitColorAndAlpha,
} from '../../utils/badgeColors';

interface BadgeColorControlProps {
  label: string;
  value?: string;
  presets: BadgeColorPreset[];
  previewText: string;
  previewMode?: 'pill' | 'text';
  defaultHexHint?: string;
  onChange: (nextColor: string | undefined) => void;
  onApplyAll?: () => void;
  applyAllLabel?: string;
}

export const BadgeColorControl: React.FC<BadgeColorControlProps> = ({
  label,
  value,
  presets,
  previewText,
  previewMode = 'pill',
  defaultHexHint = '#FFE600',
  onChange,
  onApplyAll,
  applyAllLabel = 'Aplicar a todos',
}) => {
  const normalized = sanitizeHexColor(value);
  const { hex: baseHex, opacity } = splitColorAndAlpha(normalized, defaultHexHint);

  return (
    <div className="space-y-2 p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
          <Palette className="w-3.5 h-3.5 text-[#0EA5E9] shrink-0" />
          <span>{label}</span>
        </span>

        <div className="flex items-center gap-1.5">
          {previewMode === 'pill' ? (
            <span
              className="px-1.5 py-0.5 rounded-xs text-[10px] font-extrabold leading-none border tabular-nums"
              style={
                normalized
                  ? {
                      backgroundColor: normalized,
                      color: getContrastTextColor(normalized),
                      borderColor:
                        getContrastTextColor(normalized) === '#0F172A'
                          ? 'rgba(15,23,42,0.22)'
                          : opacity < 100
                            ? 'rgba(255,255,255,0.35)'
                            : normalized,
                    }
                  : undefined
              }
            >
              {previewText}
            </span>
          ) : (
            <span
              className="text-[11px] font-bold leading-none px-1 py-0.5 rounded-xs"
              style={normalized ? { color: normalized } : undefined}
            >
              {previewText}
            </span>
          )}

          {normalized && (
            <button
              type="button"
              onClick={() => onChange(undefined)}
              title="Restaurar color por defecto"
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>Auto</span>
            </button>
          )}

          {onApplyAll && (
            <button
              type="button"
              onClick={onApplyAll}
              className="px-2 py-0.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[10px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              {applyAllLabel}
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {presets.map((preset) => {
          const isSelected = Boolean(normalized) && baseHex === preset.hex.toUpperCase();
          const fg = getContrastTextColor(preset.hex);
          return (
            <button
              key={preset.hex}
              type="button"
              title={preset.label}
              aria-label={`${label}: ${preset.label}`}
              onClick={() => onChange(composeHexWithAlpha(preset.hex, opacity))}
              style={{ backgroundColor: preset.hex }}
              className={`w-6 h-6 rounded-full border flex items-center justify-center transition-transform cursor-pointer ${
                isSelected
                  ? 'ring-2 ring-[#0EA5E9] ring-offset-1 dark:ring-offset-slate-900 scale-110 border-white'
                  : 'border-black/15 dark:border-white/20 hover:scale-105'
              }`}
            >
              {isSelected && (
                <Check className="w-3 h-3 stroke-[3]" style={{ color: fg }} />
              )}
            </button>
          );
        })}

        <label
          title="Elegir color personalizado"
          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[10px] font-semibold text-slate-700 dark:text-slate-200 hover:border-[#0EA5E9] cursor-pointer ml-auto"
        >
          <input
            type="color"
            value={baseHex}
            onChange={(e) => {
              const sanitized = sanitizeHexColor(e.target.value);
              if (sanitized) onChange(composeHexWithAlpha(sanitized, opacity));
            }}
            aria-label={`Selector libre para ${label}`}
            className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer rounded-xs"
          />
          <span className="tabular-nums">
            {normalized ? normalized : 'Personalizado'}
          </span>
        </label>
      </div>

      {/* Transparency / Opacity Slider */}
      <div className="flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
        <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
          Transparencia
        </span>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={opacity}
          aria-label={`Transparencia para ${label}`}
          onChange={(e) => onChange(composeHexWithAlpha(baseHex, Number(e.target.value)))}
          className="flex-1 h-1.5 accent-[#0EA5E9] cursor-pointer"
        />
        <span className="text-[10px] font-bold tabular-nums text-slate-600 dark:text-slate-300 w-8 text-right">
          {opacity}%
        </span>
      </div>
    </div>
  );
};
