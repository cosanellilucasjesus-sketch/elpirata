import React, { useEffect, useState } from 'react';
import {
  composeHexWithAlpha,
  sanitizeHexColor,
  splitColorAndAlpha,
} from '../../utils/badgeColors';

interface ColorAlphaPickerProps {
  label: string;
  value?: string;
  defaultHex?: string;
  onChange: (nextColor: string) => void;
  compact?: boolean;
  className?: string;
}

export const ColorAlphaPicker: React.FC<ColorAlphaPickerProps> = ({
  label,
  value,
  defaultHex = '#0284C7',
  onChange,
  compact = false,
  className = '',
}) => {
  const { hex, opacity } = splitColorAndAlpha(value, defaultHex);
  const displayColor = composeHexWithAlpha(hex, opacity);
  const [hexDraft, setHexDraft] = useState(hex);

  useEffect(() => {
    setHexDraft(hex);
  }, [hex]);

  const handleHexInputChange = (raw: string) => {
    setHexDraft(raw);
    const cleaned = sanitizeHexColor(raw);
    if (cleaned) {
      onChange(composeHexWithAlpha(cleaned.slice(0, 7), opacity));
    }
  };

  return (
    <div
      className={`rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/60 ${
        compact ? 'p-1.5 space-y-1' : 'p-2 space-y-1.5'
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-1.5 min-w-0">
        <span className="text-[10px] sm:text-[11px] font-medium text-slate-700 dark:text-slate-200 truncate">
          {label}
        </span>

        <div className="flex items-center gap-1 shrink-0">
          <input
            type="text"
            value={hexDraft}
            onChange={(e) => handleHexInputChange(e.target.value)}
            onBlur={() => setHexDraft(hex)}
            maxLength={7}
            aria-label={`Código hex de ${label}`}
            className="w-[54px] px-1 py-0.5 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[9.5px] font-mono uppercase text-slate-700 dark:text-slate-200 text-center focus:outline-hidden focus:border-[#0EA5E9]"
          />
          <span className="text-[9.5px] font-bold tabular-nums text-slate-500 dark:text-slate-400">
            {opacity}%
          </span>
          <label
            title={`Elegir ${label}`}
            className="relative w-6 h-6 rounded-md border border-slate-300 dark:border-slate-600 overflow-hidden cursor-pointer shrink-0"
            style={{
              backgroundImage:
                'linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)',
              backgroundSize: '8px 8px',
              backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0',
              backgroundColor: '#ffffff',
            }}
          >
            <span
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{ backgroundColor: displayColor }}
            />
            <input
              type="color"
              value={hex}
              aria-label={label}
              onInput={(e) =>
                onChange(
                  composeHexWithAlpha((e.target as HTMLInputElement).value, opacity)
                )
              }
              onChange={(e) => onChange(composeHexWithAlpha(e.target.value, opacity))}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </label>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <span className="text-[9px] font-medium text-slate-400 dark:text-slate-500 shrink-0">
          Transp.
        </span>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={opacity}
          aria-label={`Opacidad de ${label}`}
          onChange={(e) => onChange(composeHexWithAlpha(hex, Number(e.target.value)))}
          className="w-full h-1.5 accent-[#0EA5E9] cursor-pointer"
        />
      </div>
    </div>
  );
};
