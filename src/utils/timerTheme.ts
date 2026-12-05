export type FlashTimerColorId =
  | 'amber'
  | 'orange'
  | 'sky'
  | 'rose'
  | 'emerald'
  | 'violet'
  | 'slate'
  | 'clean';

export interface FlashTimerThemeSpec {
  id: FlashTimerColorId;
  label: string;
  swatchClass: string;
  /** Compact timer badge (Hero slide timer, Promo cards, Spotlight badge) */
  badgeClass: string;
  /** Icon color inside compact timer badge */
  iconClass: string;
  /** Digit box inside HeroSlideTimerBadge & BlockHeaderTimer & flash-list card */
  digitBoxClass: string;
  /** Separator color between digit boxes */
  separatorClass: string;
  /** Global CountdownTimer icon badge */
  countdownIconBoxClass: string;
  /** Global CountdownTimer urgent pill */
  countdownUrgentBadgeClass: string;
  /** Global CountdownTimer unit card */
  countdownUnitClass: string;
  /** Global CountdownTimer seconds highlight card */
  countdownSecondsClass: string;
  /** Global CountdownTimer seconds number color */
  countdownSecondsTextClass: string;
  /** Global CountdownTimer CTA button text accent */
  countdownActionClass: string;
}

export const FLASH_TIMER_COLOR_OPTIONS: FlashTimerThemeSpec[] = [
  {
    id: 'amber',
    label: 'Amarillo Flash',
    swatchClass: 'bg-[#FFE600] border-amber-400',
    badgeClass: 'bg-[#FFE600] text-slate-950 border-amber-300/80',
    iconClass: 'fill-slate-950 text-[#EA580C]',
    digitBoxClass: 'bg-slate-950 text-white border-slate-900',
    separatorClass: 'text-slate-900/80 dark:text-slate-200',
    countdownIconBoxClass:
      'bg-gradient-to-br from-[#FFE600] to-amber-400 border-amber-200/80 text-slate-950',
    countdownUrgentBadgeClass:
      'bg-[#FFE600] border-amber-300 text-slate-950',
    countdownUnitClass: 'bg-slate-950/30 border-amber-300/50',
    countdownSecondsClass: 'bg-[#FFE600]/20 border-[#FFE600]/80',
    countdownSecondsTextClass: 'text-[#FFE600]',
    countdownActionClass: 'bg-[#FFE600] hover:bg-amber-300 text-slate-950',
  },
  {
    id: 'orange',
    label: 'Naranja Oferta',
    swatchClass: 'bg-[#EA580C] border-orange-600',
    badgeClass: 'bg-[#EA580C] text-white border-orange-400/70',
    iconClass: 'fill-white text-white',
    digitBoxClass: 'bg-[#EA580C] text-white border-orange-500',
    separatorClass: 'text-[#EA580C]',
    countdownIconBoxClass:
      'bg-gradient-to-br from-[#F97316] to-[#EA580C] border-orange-200/50 text-white',
    countdownUrgentBadgeClass:
      'bg-slate-950/30 border-white/30 text-orange-200',
    countdownUnitClass: 'bg-slate-950/25 border-white/25',
    countdownSecondsClass: 'bg-slate-950/35 border-orange-300/60',
    countdownSecondsTextClass: 'text-orange-200',
    countdownActionClass: 'bg-white/95 hover:bg-white text-[#EA580C]',
  },
  {
    id: 'sky',
    label: 'Azul Mercado',
    swatchClass: 'bg-[#0284C7] border-sky-700',
    badgeClass: 'bg-[#0284C7] text-white border-sky-400/70',
    iconClass: 'fill-white text-white',
    digitBoxClass: 'bg-[#0284C7] text-white border-sky-500',
    separatorClass: 'text-[#0284C7] dark:text-sky-400',
    countdownIconBoxClass:
      'bg-gradient-to-br from-[#0EA5E9] to-[#0369A1] border-sky-200/60 text-white',
    countdownUrgentBadgeClass:
      'bg-sky-950/50 border-sky-300/50 text-sky-100',
    countdownUnitClass: 'bg-sky-950/35 border-sky-300/35',
    countdownSecondsClass: 'bg-sky-500/30 border-sky-200/70',
    countdownSecondsTextClass: 'text-sky-100',
    countdownActionClass: 'bg-white/95 hover:bg-white text-[#0284C7]',
  },
  {
    id: 'rose',
    label: 'Rojo Urgente',
    swatchClass: 'bg-rose-600 border-rose-700',
    badgeClass: 'bg-rose-600 text-white border-rose-400/70',
    iconClass: 'fill-white text-white',
    digitBoxClass: 'bg-rose-600 text-white border-rose-500',
    separatorClass: 'text-rose-600 dark:text-rose-400',
    countdownIconBoxClass:
      'bg-gradient-to-br from-rose-500 to-rose-700 border-rose-200/60 text-white',
    countdownUrgentBadgeClass:
      'bg-rose-600/90 border-rose-300/60 text-white',
    countdownUnitClass: 'bg-rose-950/40 border-rose-300/35',
    countdownSecondsClass: 'bg-rose-600/45 border-rose-300/80',
    countdownSecondsTextClass: 'text-rose-100',
    countdownActionClass: 'bg-white/95 hover:bg-white text-rose-700',
  },
  {
    id: 'emerald',
    label: 'Verde Oferta',
    swatchClass: 'bg-emerald-600 border-emerald-700',
    badgeClass: 'bg-emerald-600 text-white border-emerald-400/70',
    iconClass: 'fill-white text-white',
    digitBoxClass: 'bg-emerald-600 text-white border-emerald-500',
    separatorClass: 'text-emerald-600 dark:text-emerald-400',
    countdownIconBoxClass:
      'bg-gradient-to-br from-emerald-500 to-emerald-700 border-emerald-200/60 text-white',
    countdownUrgentBadgeClass:
      'bg-emerald-600/90 border-emerald-300/60 text-white',
    countdownUnitClass: 'bg-emerald-950/35 border-emerald-300/35',
    countdownSecondsClass: 'bg-emerald-500/35 border-emerald-200/75',
    countdownSecondsTextClass: 'text-emerald-100',
    countdownActionClass: 'bg-white/95 hover:bg-white text-emerald-700',
  },
  {
    id: 'violet',
    label: 'Violeta Promo',
    swatchClass: 'bg-violet-600 border-violet-700',
    badgeClass: 'bg-violet-600 text-white border-violet-400/70',
    iconClass: 'fill-white text-white',
    digitBoxClass: 'bg-violet-600 text-white border-violet-500',
    separatorClass: 'text-violet-600 dark:text-violet-400',
    countdownIconBoxClass:
      'bg-gradient-to-br from-violet-500 to-purple-700 border-violet-200/60 text-white',
    countdownUrgentBadgeClass:
      'bg-violet-600/90 border-violet-300/60 text-white',
    countdownUnitClass: 'bg-violet-950/40 border-violet-300/35',
    countdownSecondsClass: 'bg-violet-500/40 border-violet-200/75',
    countdownSecondsTextClass: 'text-violet-100',
    countdownActionClass: 'bg-white/95 hover:bg-white text-violet-700',
  },
  {
    id: 'slate',
    label: 'Negro Pizarra',
    swatchClass: 'bg-slate-900 border-slate-700',
    badgeClass: 'bg-slate-900 text-white border-slate-700',
    iconClass: 'fill-[#FFE600] text-[#FFE600]',
    digitBoxClass: 'bg-slate-950 text-white border-slate-800',
    separatorClass: 'text-slate-600 dark:text-slate-300',
    countdownIconBoxClass:
      'bg-slate-950 border-white/25 text-[#FFE600]',
    countdownUrgentBadgeClass:
      'bg-slate-950/75 border-white/25 text-white',
    countdownUnitClass: 'bg-slate-950/60 border-white/20',
    countdownSecondsClass: 'bg-slate-950/80 border-white/45',
    countdownSecondsTextClass: 'text-[#FFE600]',
    countdownActionClass: 'bg-slate-950 hover:bg-slate-900 text-white border border-white/25',
  },
  {
    id: 'clean',
    label: 'Claro Neutro',
    swatchClass: 'bg-white border-slate-300',
    badgeClass:
      'bg-white/95 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-700',
    iconClass: 'text-slate-600 dark:text-slate-300',
    digitBoxClass:
      'bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700',
    separatorClass: 'text-slate-500 dark:text-slate-400',
    countdownIconBoxClass:
      'bg-white/95 border-white/70 text-slate-900',
    countdownUrgentBadgeClass:
      'bg-white/95 border-white text-slate-900',
    countdownUnitClass: 'bg-white/20 border-white/40',
    countdownSecondsClass: 'bg-white/30 border-white/70',
    countdownSecondsTextClass: 'text-white',
    countdownActionClass: 'bg-white hover:bg-slate-50 text-slate-900',
  },
];

const VALID_IDS = new Set<FlashTimerColorId>(
  FLASH_TIMER_COLOR_OPTIONS.map((opt) => opt.id)
);

export function normalizeFlashTimerColor(
  value?: unknown
): FlashTimerColorId | undefined {
  if (typeof value === 'string' && VALID_IDS.has(value as FlashTimerColorId)) {
    return value as FlashTimerColorId;
  }
  return undefined;
}

export function resolveFlashTimerTheme(
  preferredColor?: FlashTimerColorId | string,
  fallback: FlashTimerColorId = 'amber'
): FlashTimerThemeSpec {
  const normalized = normalizeFlashTimerColor(preferredColor);
  const target = normalized || fallback;
  return (
    FLASH_TIMER_COLOR_OPTIONS.find((opt) => opt.id === target) ||
    FLASH_TIMER_COLOR_OPTIONS[0]
  );
}
