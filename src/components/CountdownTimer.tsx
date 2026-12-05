import React, { useMemo } from 'react';
import { Flame, Clock, ArrowRight } from 'lucide-react';
import { useSharedNowMs } from '../utils/usePerformanceTimers';
import { FlashTimerColorId, resolveFlashTimerTheme } from '../utils/timerTheme';

interface CountdownTimerProps {
  enabled: boolean;
  title?: string;
  expiresAt: string;
  timerColor?: FlashTimerColorId;
  timerOpacity?: number;
  isLightBackground?: boolean;
  onActionClick?: () => void;
}

interface TimeRemaining {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function calculateRemaining(expiresAt: string, nowMs: number): TimeRemaining {
  const targetMs = new Date(expiresAt).getTime();
  if (!Number.isFinite(targetMs)) {
    return { totalMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  const diff = Math.max(0, targetMs - nowMs);
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = diffSecMod(totalSeconds);

  return {
    totalMs: diff,
    days,
    hours,
    minutes,
    seconds,
  };
}

function diffSecMod(totalSeconds: number): number {
  return totalSeconds % 60;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  enabled,
  title = 'La oferta relámpago termina en',
  expiresAt,
  timerColor,
  timerOpacity,
  isLightBackground = false,
  onActionClick,
}) => {
  const nowMs = useSharedNowMs(enabled);
  const remaining = useMemo(
    () => calculateRemaining(expiresAt, nowMs),
    [expiresAt, nowMs]
  );

  if (!enabled) return null;

  const timerTheme = resolveFlashTimerTheme(timerColor, 'orange');

  const isExpired = remaining.totalMs <= 0;
  const trimmedTitle = title.trim();
  const hasCustomPromoName =
    trimmedTitle.length > 0 &&
    trimmedTitle.toLowerCase() !== 'la oferta relámpago termina en';

  const dynamicHeadline = isExpired
    ? 'La oferta relámpago finalizó'
    : trimmedTitle && trimmedTitle.toLowerCase().includes('termina en')
    ? trimmedTitle
    : 'La oferta relámpago termina en';

  const dynamicUrgencyNote = isExpired
    ? 'Volvé pronto para aprovechar la próxima campaña de importación'
    : remaining.totalMs < 3600_000
    ? '¡Últimos minutos para aprovechar precios directos!'
    : remaining.totalMs < 86400_000
    ? '¡Últimas horas de descuento por tiempo limitado!'
    : hasCustomPromoName
    ? trimmedTitle
    : 'Precios directos de importación por tiempo limitado';

  const timeUnits = [
    ...(remaining.days > 0
      ? [{ id: 'days', label: remaining.days === 1 ? 'Día' : 'Días', value: pad2(remaining.days), isSeconds: false }]
      : []),
    { id: 'hours', label: 'Horas', value: pad2(remaining.hours), isSeconds: false },
    { id: 'minutes', label: 'Minutos', value: pad2(remaining.minutes), isSeconds: false },
    { id: 'seconds', label: 'Segundos', value: pad2(remaining.seconds), isSeconds: true },
  ];

  return (
    <div
      role="region"
      aria-label="Contador regresivo de oferta relámpago"
      style={
        typeof timerOpacity === 'number'
          ? { opacity: Math.max(0, Math.min(1, timerOpacity / 100)) }
          : undefined
      }
      className={`relative bg-transparent ${
        isLightBackground
          ? 'text-slate-900 border-b border-slate-900/15'
          : 'text-white border-b border-white/20'
      } px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3`}
    >
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-4">
        {/* Dynamic Flash-Offer Message */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl backdrop-blur-md flex items-center justify-center shrink-0 shadow-[0_6px_16px_-6px_rgba(15,23,42,0.35),inset_0_1px_0_rgba(255,255,255,0.28)] border ${
              isExpired
                ? 'bg-slate-950/35 border-white/25 text-white/80'
                : timerTheme.countdownIconBoxClass
            }`}
          >
            {isExpired ? (
              <Clock className="w-4 h-4" />
            ) : (
              <Flame className="w-4 h-4 fill-current" />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span
                className={`text-xs sm:text-sm font-extrabold tracking-tight ${
                  isLightBackground ? 'text-slate-900' : 'text-white drop-shadow-2xs'
                }`}
              >
                {dynamicHeadline}
              </span>
              {!isExpired && remaining.totalMs < 86400_000 && (
                <span
                  className={`inline-flex items-center px-1.5 py-0.5 rounded-xs border text-[10px] font-bold uppercase tracking-wider ${timerTheme.countdownUrgentBadgeClass}`}
                >
                  Urgente
                </span>
              )}
            </div>
            <p
              className={`text-[11px] sm:text-xs font-medium truncate ${
                isLightBackground ? 'text-slate-700' : 'text-white/90 drop-shadow-2xs'
              }`}
            >
              {dynamicUrgencyNote}
            </p>
          </div>
        </div>

        {/* Separated Time-Box Cards & CTA */}
        <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5 sm:gap-4 shrink-0">
          {isExpired ? (
            <div
              className={`px-3 py-1.5 rounded-sm backdrop-blur-xs border text-xs font-semibold ${
                isLightBackground
                  ? 'bg-slate-900/10 border-slate-900/20 text-slate-800'
                  : 'bg-slate-950/30 border-white/25 text-orange-100'
              }`}
            >
              Promoción finalizada
            </div>
          ) : (
            <div
              className="flex items-center gap-1 sm:gap-2"
              aria-live="off"
              aria-label={`Tiempo restante: ${
                remaining.days > 0 ? `${remaining.days} días, ` : ''
              }${remaining.hours} horas, ${remaining.minutes} minutos, ${
                remaining.seconds
              } segundos`}
            >
              {timeUnits.map((unit, idx) => (
                <React.Fragment key={unit.id}>
                  <div
                    className={`relative min-w-[48px] sm:min-w-[62px] px-1.5 sm:px-2 py-1.5 rounded-xl border backdrop-blur-md shadow-[0_6px_16px_-6px_rgba(15,23,42,0.35),inset_0_1px_0_rgba(255,255,255,0.25)] flex flex-col items-center justify-center overflow-hidden ${
                      unit.isSeconds
                        ? timerTheme.countdownSecondsClass
                        : timerTheme.countdownUnitClass
                    }`}
                  >
                    {/* Subtle flip-card horizontal split line */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-white/15"
                    />
                    <span
                      className={`relative text-base sm:text-xl font-black tabular-nums leading-none tracking-tight ${
                        unit.isSeconds ? timerTheme.countdownSecondsTextClass : 'text-white'
                      }`}
                    >
                      {unit.value}
                    </span>
                    <span className="relative mt-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-sky-100 leading-none">
                      {unit.label}
                    </span>
                  </div>

                  {idx < timeUnits.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={`text-sm sm:text-base font-black select-none leading-none ${
                        isLightBackground ? 'text-slate-900/80' : 'text-white/90 drop-shadow-2xs'
                      }`}
                    >
                      :
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
          )}

          {onActionClick && !isExpired && (
            <button
              type="button"
              onClick={onActionClick}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl backdrop-blur-md border border-white/30 text-xs font-bold shadow-[0_8px_20px_-6px_rgba(15,23,42,0.32),inset_0_1px_0_rgba(255,255,255,0.35)] transition-all whitespace-nowrap shrink-0 cursor-pointer ${timerTheme.countdownActionClass}`}
            >
              <span>Ver ofertas</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
