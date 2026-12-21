import React, { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  LayoutGrid,
  Package,
} from 'lucide-react';
import { CategoryItem, Product } from '../types';
import {
  CategoryBannersMap,
  CategoryVisualCardTheme,
  ResolvedCategoryVisualCard,
  resolveCategoryBannerConfig,
  resolveCategoryVisualCard,
} from '../config/categoryBannerConfig';
import { OptimizedImage } from './OptimizedImage';
import type { VisualCategoriesSectionStyle } from './PromoBannerGrid';
import {
  getContrastTextColor,
  hexToRgba,
  sanitizeHexColor,
  toColorWithOpacity,
} from '../utils/badgeColors';
import { resolveCategoryBannerForDevice } from '../config/responsiveBannerConfig';
import { useStorefrontViewport } from '../utils/useStorefrontViewport';

function isDarkOpaqueHex(raw?: string): boolean {
  const clean = sanitizeHexColor(raw);
  if (!clean) return false;
  const rgba = hexToRgba(clean);
  const alpha = rgba ? rgba.a : 1;
  return alpha >= 0.45 && getContrastTextColor(clean) === '#FFFFFF';
}

interface VisualThemeStyles {
  surfaceClass: string;
  accentGlowClass: string;
  titleClass: string;
  eyebrowClass: string;
  promoClass: string;
  subtitleClass: string;
  metaClass: string;
  placeholderBgClass: string;
  bottomStripClass: string;
}

const VISUAL_THEME_MAP: Record<CategoryVisualCardTheme, VisualThemeStyles> = {
  'pirata-sky': {
    surfaceClass:
      'bg-gradient-to-br from-[#F0F9FF]/84 via-white/76 to-[#BAE6FD]/78 dark:from-sky-950/78 dark:via-slate-900/74 dark:to-sky-900/58 border-white/85 dark:border-sky-400/25 hover:border-[#0EA5E9] dark:hover:border-sky-400',
    accentGlowClass:
      'from-[#0EA5E9]/25 via-sky-300/20 to-transparent dark:from-sky-400/20 dark:via-sky-500/10',
    titleClass: 'text-slate-900 dark:text-white',
    eyebrowClass: 'text-[#0284C7] dark:text-sky-300',
    promoClass: 'text-[#0C4A6E] dark:text-sky-200',
    subtitleClass: 'text-slate-600 dark:text-slate-300',
    metaClass: 'text-[#0284C7] dark:text-sky-400',
    placeholderBgClass:
      'bg-sky-100/80 dark:bg-sky-900/55 text-[#0284C7] dark:text-sky-300 border-sky-200/80 dark:border-sky-700/70',
    bottomStripClass: 'bg-[#0EA5E9]',
  },
  'pirata-orange': {
    surfaceClass:
      'bg-gradient-to-br from-[#FFF7ED]/84 via-white/76 to-[#FED7AA]/74 dark:from-orange-950/72 dark:via-slate-900/74 dark:to-amber-950/55 border-white/85 dark:border-orange-400/25 hover:border-[#EA580C] dark:hover:border-orange-400',
    accentGlowClass:
      'from-[#EA580C]/20 via-orange-300/20 to-transparent dark:from-orange-500/20 dark:via-amber-500/10',
    titleClass: 'text-slate-900 dark:text-white',
    eyebrowClass: 'text-[#C2410C] dark:text-orange-300',
    promoClass: 'text-[#9A3412] dark:text-orange-200',
    subtitleClass: 'text-slate-600 dark:text-slate-300',
    metaClass: 'text-[#EA580C] dark:text-orange-400',
    placeholderBgClass:
      'bg-orange-100/80 dark:bg-orange-900/50 text-[#EA580C] dark:text-orange-300 border-orange-200/80 dark:border-orange-700/70',
    bottomStripClass: 'bg-[#EA580C]',
  },
  'pirata-navy': {
    surfaceClass:
      'bg-gradient-to-br from-[#0F172A]/88 via-[#0C4A6E]/84 to-[#0369A1]/82 dark:from-[#020617]/88 dark:via-[#0C4A6E]/82 dark:to-[#0284C7]/78 border-white/25 dark:border-sky-400/30 hover:border-sky-300',
    accentGlowClass:
      'from-sky-400/25 via-orange-400/15 to-transparent',
    titleClass: 'text-white',
    eyebrowClass: 'text-orange-300',
    promoClass: 'text-sky-200',
    subtitleClass: 'text-sky-100/85',
    metaClass: 'text-orange-300',
    placeholderBgClass:
      'bg-white/12 text-sky-200 border-white/22',
    bottomStripClass: 'bg-[#EA580C]',
  },
  'pirata-clean': {
    surfaceClass:
      'bg-gradient-to-br from-white/84 via-[#F8FAFC]/76 to-[#E0F2FE]/74 dark:from-slate-900/78 dark:via-slate-900/72 dark:to-slate-800/78 border-white/88 dark:border-white/15 hover:border-[#0EA5E9] dark:hover:border-sky-400',
    accentGlowClass:
      'from-sky-200/35 via-slate-200/25 to-transparent dark:from-sky-500/15 dark:via-slate-700/20',
    titleClass: 'text-slate-900 dark:text-white',
    eyebrowClass: 'text-[#0284C7] dark:text-sky-400',
    promoClass: 'text-slate-900 dark:text-white',
    subtitleClass: 'text-slate-500 dark:text-slate-400',
    metaClass: 'text-[#0284C7] dark:text-sky-400',
    placeholderBgClass:
      'bg-white/75 dark:bg-slate-800/65 text-[#0284C7] dark:text-sky-400 border-white/80 dark:border-white/15',
    bottomStripClass: 'bg-[#0284C7]',
  },
  'pirata-amber': {
    surfaceClass:
      'bg-gradient-to-br from-[#FFFBEB]/84 via-[#FEF3C7]/72 to-[#FDE68A]/68 dark:from-amber-950/70 dark:via-slate-900/74 dark:to-orange-950/50 border-white/85 dark:border-amber-500/25 hover:border-[#EA580C] dark:hover:border-amber-400',
    accentGlowClass:
      'from-amber-400/25 via-orange-300/20 to-transparent dark:from-amber-500/20 dark:via-orange-500/10',
    titleClass: 'text-slate-900 dark:text-white',
    eyebrowClass: 'text-[#B45309] dark:text-amber-300',
    promoClass: 'text-[#92400E] dark:text-amber-200',
    subtitleClass: 'text-slate-700 dark:text-slate-300',
    metaClass: 'text-[#C2410C] dark:text-amber-300',
    placeholderBgClass:
      'bg-amber-100/80 dark:bg-amber-900/50 text-[#B45309] dark:text-amber-300 border-amber-200/80 dark:border-amber-700/70',
    bottomStripClass: 'bg-[#F59E0B]',
  },
};

export interface CategoryVisualBannerCardProps {
  card: ResolvedCategoryVisualCard;
  size?: 'compact' | 'expanded';
  isSelected?: boolean;
  noShadow?: boolean;
  onSelect: (categoryId: string) => void;
}

export const CategoryVisualBannerCard: React.FC<CategoryVisualBannerCardProps> = React.memo(({
  card,
  size = 'compact',
  isSelected = false,
  onSelect,
}) => {
  const palette = VISUAL_THEME_MAP[card.theme] || VISUAL_THEME_MAP['pirata-sky'];
  const isCompact = size === 'compact';
  const hasImage = Boolean(card.image && card.image.trim());

  const customBg = sanitizeHexColor(card.bgColor);
  const customBgEnd = sanitizeHexColor(card.bgColorEnd);
  const customBorder = sanitizeHexColor(card.borderColor);
  const customTitleColor = sanitizeHexColor(card.titleColor);
  const customEyebrowColor = sanitizeHexColor(card.eyebrowColor);
  const customMetaColor = sanitizeHexColor(card.metaColor);
  const customStripColor = sanitizeHexColor(card.stripColor);
  const hasCustomCardBg = Boolean(customBg || customBgEnd);
  const isDarkCard = isDarkOpaqueHex(customBg || customBgEnd);

  const cardSurfaceStyle: React.CSSProperties | undefined =
    hasCustomCardBg || customBorder
      ? {
          ...(customBg && customBgEnd
            ? {
                backgroundImage: `linear-gradient(135deg, ${customBg}, ${customBgEnd})`,
                backgroundColor: 'transparent',
              }
            : customBg
              ? { backgroundColor: customBg, backgroundImage: 'none' }
              : customBgEnd
                ? { backgroundColor: customBgEnd, backgroundImage: 'none' }
                : {}),
          ...(customBorder ? { borderColor: customBorder } : {}),
        }
      : undefined;

  return (
    <button
      type="button"
      onClick={() => onSelect(card.categoryId)}
      aria-label={`Explorar categoría ${card.title}`}
      style={cardSurfaceStyle}
      className={`group relative w-full text-left overflow-hidden border transition-all duration-200 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#4BA2B6] ${
        isCompact
          ? 'rounded-xl min-h-[86px] sm:min-h-[104px] p-2 sm:p-2.5'
          : 'rounded-2xl min-h-[124px] sm:min-h-[144px] p-3.5 sm:p-4'
      } ${
        hasCustomCardBg
          ? customBorder
            ? ''
            : 'border-white/75 dark:border-white/15 hover:border-[#3E8DA0]'
          : palette.surfaceClass
      } ${
        isSelected ? 'ring-2 ring-[#0EA5E9] ring-offset-1 dark:ring-offset-slate-950' : ''
      }`}
    >

      {/* Crisp bottom brand strip */}
      <div
        aria-hidden="true"
        style={customStripColor ? { backgroundColor: customStripColor } : undefined}
        className={`absolute inset-x-0 bottom-0 h-[3px] opacity-85 transition-opacity group-hover:opacity-100 ${
          customStripColor ? '' : palette.bottomStripClass
        }`}
      />

      <div
        className={`relative z-10 h-full flex items-stretch justify-between ${
          isCompact ? 'gap-1.5 sm:gap-2' : 'gap-3 sm:gap-4'
        }`}
      >
        {/* Left Copy Column */}
        <div
          className={`flex-1 min-w-0 flex flex-col justify-between ${
            isCompact ? 'py-0.5' : 'py-0.5'
          }`}
        >
          {Boolean(card.title.trim()) && (
            <h3
              style={customTitleColor ? { color: customTitleColor } : undefined}
              className={`font-extrabold tracking-tight line-clamp-2 ${
                isCompact
                  ? 'text-[10.5px] sm:text-xs leading-[1.12]'
                  : 'text-sm sm:text-base leading-tight'
              } ${
                customTitleColor
                  ? ''
                  : hasCustomCardBg
                    ? isDarkCard
                      ? 'text-white'
                      : 'text-slate-900 dark:text-white'
                    : palette.titleClass
              }`}
            >
              {card.title}
            </h3>
          )}

          <div className={isCompact ? 'mt-1.5' : 'mt-2 space-y-1'}>
            {card.eyebrow.trim() && (
              <span
                style={customEyebrowColor ? { color: customEyebrowColor } : undefined}
                className={`block font-extrabold uppercase tracking-wider leading-none ${
                  isCompact ? 'text-[8px] sm:text-[9px]' : 'text-[10px]'
                } ${
                  customEyebrowColor
                    ? ''
                    : hasCustomCardBg && isDarkCard
                      ? 'text-sky-200'
                      : palette.eyebrowClass
                }`}
              >
                {card.eyebrow}
              </span>
            )}
            {card.promoText.trim() && (() => {
              const customPromoColor = sanitizeHexColor(card.promoColor);
              return (
                <p
                  style={customPromoColor ? { color: customPromoColor } : undefined}
                  className={`font-['Oswald',sans-serif] font-bold uppercase tracking-tight leading-none ${
                    isCompact
                      ? 'text-[13px] sm:text-[17px] mt-0.5'
                      : 'text-xl sm:text-2xl mt-0.5'
                  } ${
                    customPromoColor
                      ? ''
                      : hasCustomCardBg && isDarkCard
                        ? 'text-white'
                        : palette.promoClass
                  }`}
                >
                  {card.promoText}
                </p>
              );
            })()}
            {!isCompact && card.subtitle.trim() && (() => {
              const customSubtitleColor = sanitizeHexColor(card.subtitleColor);
              return (
                <p
                  style={customSubtitleColor ? { color: customSubtitleColor } : undefined}
                  className={`text-[11px] sm:text-xs font-medium line-clamp-1 pt-0.5 ${
                    customSubtitleColor
                      ? ''
                      : hasCustomCardBg && isDarkCard
                        ? 'text-slate-200'
                        : palette.subtitleClass
                  }`}
                >
                  {card.subtitle}
                </p>
              );
            })()}
          </div>

          {!isCompact && (
            <div className="pt-2.5 flex items-center gap-2 text-[11px] font-bold">
              <span
                style={customMetaColor ? { color: customMetaColor } : undefined}
                className={`tabular-nums ${
                  customMetaColor
                    ? ''
                    : hasCustomCardBg && isDarkCard
                      ? 'text-sky-300'
                      : palette.metaClass
                }`}
              >
                {card.productCount}{' '}
                {card.productCount === 1 ? 'artículo' : 'artículos'}
              </span>
              <span
                aria-hidden="true"
                style={customMetaColor ? { color: customMetaColor } : undefined}
                className={`inline-flex items-center gap-0.5 opacity-80 group-hover:translate-x-0.5 transition-transform ${
                  customMetaColor
                    ? ''
                    : hasCustomCardBg && isDarkCard
                      ? 'text-sky-300'
                      : palette.metaClass
                }`}
              >
                <span>Ver</span>
                <ArrowRight className="w-3 h-3" />
              </span>
            </div>
          )}
        </div>

        {/* Right Visual Slot */}
        <div
          className={`shrink-0 flex items-center justify-center self-center ${
            isCompact
              ? 'w-[42px] h-[54px] sm:w-[62px] sm:h-[72px]'
              : 'w-[92px] h-[96px] sm:w-[116px] sm:h-[112px]'
          }`}
        >
          {hasImage ? (
            <div
              className={`w-full h-full overflow-hidden flex items-center justify-center bg-transparent border border-black/5 dark:border-white/10 ${
                isCompact ? 'rounded-md' : 'rounded-lg'
              }`}
            >
              <OptimizedImage
                src={card.image}
                alt={card.title}
                imageVariant={isCompact ? 'thumb' : 'card'}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
              />
            </div>
          ) : (
            <div
              className={`w-full h-full border flex flex-col items-center justify-center gap-1 ${
                isCompact ? 'rounded-md' : 'rounded-lg'
              } ${palette.placeholderBgClass}`}
            >
              <Package className={isCompact ? 'w-4 h-4' : 'w-6 h-6'} />
              {!isCompact && (
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  {card.title.slice(0, 3)}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </button>
  );
});

interface CategoryVisualBannersViewProps {
  mode: 'home-grid' | 'full-view';
  categories: CategoryItem[];
  products: Product[];
  categoryBannersMap: CategoryBannersMap;
  sectionStyle?: VisualCategoriesSectionStyle;
  previewViewport?: 'mobile' | 'desktop';
  embedded?: boolean;
  onSelectCategory: (categoryId: string) => void;
  onOpenFullView?: () => void;
  onReturnHome?: () => void;
}

export const CategoryVisualBannersView: React.FC<CategoryVisualBannersViewProps> = React.memo(({
  mode,
  categories,
  products,
  categoryBannersMap,
  sectionStyle,
  previewViewport,
  embedded = false,
  onSelectCategory,
  onOpenFullView,
  onReturnHome,
}) => {
  const { productsByCategory, totalProducts } = useMemo(() => {
    const grouped = new Map<string, Product[]>();
    let activeTotal = 0;
    for (const p of products) {
      if (p.isActive === false) continue;
      activeTotal += 1;
      const list = grouped.get(p.category);
      if (list) {
        list.push(p);
      } else {
        grouped.set(p.category, [p]);
      }
    }
    return { productsByCategory: grouped, totalProducts: activeTotal };
  }, [products]);

  const activeViewport = useStorefrontViewport(previewViewport);

  const visualCards = useMemo(() => {
    const resolved: ResolvedCategoryVisualCard[] = [];

    for (const cat of categories) {
      if (cat.id === 'all') continue;
      const catProds = productsByCategory.get(cat.id) || [];
      const rawBannerConfig = resolveCategoryBannerConfig(
        categoryBannersMap,
        cat,
        catProds
      );
      const bannerConfig = rawBannerConfig
        ? resolveCategoryBannerForDevice(rawBannerConfig, activeViewport)
        : null;
      const card = resolveCategoryVisualCard(bannerConfig, cat, catProds);
      if (card.enabled) {
        resolved.push(card);
      }
    }

    return resolved;
  }, [categories, productsByCategory, categoryBannersMap, activeViewport]);

  if (visualCards.length === 0) {
    if (mode === 'home-grid') return null;
    return (
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6">
        <div className="glass-sidebar-panel rounded-2xl p-8 text-center space-y-3">
          <LayoutGrid className="w-8 h-8 text-[#0EA5E9] mx-auto" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            No hay categorías visuales activas en este momento
          </h2>
          {onReturnHome && (
            <button
              type="button"
              onClick={onReturnHome}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#4BA2B6] hover:bg-[#3E8DA0] border border-[#4BA2B6] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-white" />
              <span>Volver al inicio</span>
            </button>
          )}
        </div>
      </section>
    );
  }

  if (mode === 'home-grid') {
    const homeColsClass =
      previewViewport === 'mobile'
        ? visualCards.length <= 2 || visualCards.length === 4
          ? 'grid-cols-2'
          : 'grid-cols-3'
        : previewViewport === 'desktop'
          ? visualCards.length <= 2
            ? 'grid-cols-2'
            : visualCards.length === 4
              ? 'grid-cols-4'
              : 'grid-cols-6'
          : visualCards.length <= 2
            ? 'grid-cols-2'
            : visualCards.length === 4
              ? 'grid-cols-2 sm:grid-cols-4'
              : 'grid-cols-3 lg:grid-cols-6';

    const secBg = sanitizeHexColor(sectionStyle?.bgColor);
    const secBgEnd = sanitizeHexColor(sectionStyle?.bgColorEnd);
    const secBorder = sanitizeHexColor(sectionStyle?.borderColor);
    const secTitleColor = sanitizeHexColor(sectionStyle?.titleColor);
    const secIconColor = sanitizeHexColor(sectionStyle?.iconColor);
    const secBg1Alpha = secBg ? (hexToRgba(secBg)?.a ?? 1) : 0;
    const secBg2Alpha = secBgEnd ? (hexToRgba(secBgEnd)?.a ?? 1) : 0;
    const hasVisibleCustomSecBg = secBg1Alpha > 0 || secBg2Alpha > 0;
    const secBorderAlpha = secBorder ? (hexToRgba(secBorder)?.a ?? 1) : 0;
    const hasVisibleSecBorder = Boolean(secBorder) && secBorderAlpha > 0;
    const secOpacity =
      typeof sectionStyle?.bgOpacity === 'number' &&
      Number.isFinite(sectionStyle.bgOpacity)
        ? Math.max(0, Math.min(1, sectionStyle.bgOpacity))
        : undefined;
    const secNoShadow = Boolean(sectionStyle?.bgNoShadow);
    const hasCustomSecBg = Boolean(secBg || secBgEnd);
    const effectiveSecOp =
      secOpacity !== undefined
        ? hasCustomSecBg && !hasVisibleCustomSecBg
          ? 0
          : secOpacity
        : hasCustomSecBg
          ? Math.max(secBg1Alpha, secBg2Alpha)
          : undefined;
    const isDarkSec =
      (effectiveSecOp ?? 1) >= 0.45 && isDarkOpaqueHex(secBg || secBgEnd);

    const sectionContainerStyle: React.CSSProperties | undefined =
      hasCustomSecBg || secBorder || secOpacity !== undefined || secNoShadow
        ? {
            ...(hasVisibleCustomSecBg
              ? secBg && secBgEnd
                ? {
                    backgroundImage: `linear-gradient(to bottom, ${toColorWithOpacity(secBg, secOpacity ?? 1)}, ${toColorWithOpacity(secBgEnd, secOpacity ?? 1)})`,
                    backgroundColor: 'transparent',
                  }
                : {
                    backgroundColor: toColorWithOpacity(
                      (secBg || secBgEnd)!,
                      secOpacity ?? 1
                    ),
                    backgroundImage: 'none',
                  }
              : hasCustomSecBg
                ? { backgroundColor: 'transparent', backgroundImage: 'none' }
                : secOpacity !== undefined
                  ? ({
                      '--cat-grid-a': String(secOpacity),
                      '--cat-grid-border-a': String(
                        Math.min(1, Number((secOpacity * 1.1).toFixed(2)))
                      ),
                    } as React.CSSProperties)
                  : {}),
            ...(secBorder ? { borderColor: secBorder } : {}),
            ...(effectiveSecOp === 0 || secNoShadow
              ? {
                  ...(effectiveSecOp === 0
                    ? { backdropFilter: 'none', WebkitBackdropFilter: 'none' }
                    : {}),
                  boxShadow: 'none',
                }
              : {}),
          }
        : undefined;

    return (
      <section
        aria-label="Categorías visuales destacadas"
        className={`${previewViewport ? '' : 'perf-section-auto '}${
          secNoShadow ? 'no-grid-shadows ' : ''
        }max-w-7xl mx-auto ${
          previewViewport === 'mobile'
            ? embedded
              ? 'px-3'
              : 'px-3 pt-3'
            : previewViewport === 'desktop'
              ? embedded
                ? 'px-8'
                : 'px-8 pt-4'
              : embedded
                ? 'px-3 sm:px-6 lg:px-8'
                : 'px-3 sm:px-6 lg:px-8 pt-3 sm:pt-4'
        }`}
      >
        <div
          style={sectionContainerStyle}
          className={`${
            hasVisibleCustomSecBg
              ? ''
              : hasCustomSecBg
                ? ''
                : secOpacity !== undefined
                  ? 'bg-[rgba(255,255,255,var(--cat-grid-a))] dark:bg-[rgba(15,23,42,var(--cat-grid-a))]'
                  : 'bg-white/78 dark:bg-slate-900/76'
          } border ${
            hasVisibleSecBorder
              ? ''
              : effectiveSecOp === 0
                ? 'border-transparent'
                : secOpacity !== undefined
                  ? 'border-[rgba(255,255,255,var(--cat-grid-border-a))] dark:border-[rgba(255,255,255,0.12)]'
                  : 'border-white/85 dark:border-white/12'
          } rounded-2xl ${
            previewViewport === 'mobile'
              ? 'p-2.5 space-y-2.5'
              : 'p-2.5 sm:p-4 space-y-2.5 sm:space-y-3'
          } transition-colors`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <LayoutGrid
                style={secIconColor ? { color: secIconColor } : undefined}
                className={`w-4 h-4 shrink-0 ${
                  secIconColor
                    ? ''
                    : isDarkSec
                      ? 'text-sky-300'
                      : 'text-[#0EA5E9]'
                }`}
              />
              <h2
                style={secTitleColor ? { color: secTitleColor } : undefined}
                className={`${
                  previewViewport === 'mobile' ? 'text-xs' : 'text-xs sm:text-sm'
                } font-extrabold tracking-tight truncate ${
                  secTitleColor
                    ? ''
                    : isDarkSec
                      ? 'text-white'
                      : 'text-slate-900 dark:text-white'
                }`}
              >
                Categorías del catálogo
              </h2>
            </div>

            {onOpenFullView && (
              <button
                type="button"
                onClick={onOpenFullView}
                className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold cursor-pointer shrink-0 py-1 px-2.5 rounded-lg bg-[#4BA2B6] hover:bg-[#3E8DA0] border border-[#4BA2B6] text-white transition-colors"
              >
                <span>Ver todas</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div
            className={`grid ${
              previewViewport === 'mobile' ? 'gap-2' : 'gap-2 sm:gap-2.5'
            } ${homeColsClass}`}
          >
            {visualCards.map((card) => (
              <CategoryVisualBannerCard
                key={card.categoryId}
                card={card}
                size="compact"
                noShadow={secNoShadow}
                onSelect={onSelectCategory}
              />
            ))}
          </div>
        </div>
      </section>
    );
  }

  const fullColsClass =
    previewViewport === 'mobile'
      ? 'grid-cols-1 gap-3'
      : previewViewport === 'desktop'
        ? 'grid-cols-3 gap-4'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4';

  const fullSecBg = sanitizeHexColor(sectionStyle?.bgColor);
  const fullSecBgEnd = sanitizeHexColor(sectionStyle?.bgColorEnd);
  const fullSecBorder = sanitizeHexColor(sectionStyle?.borderColor);
  const fullSecTitleColor = sanitizeHexColor(sectionStyle?.titleColor);
  const fullSecActionColor = sanitizeHexColor(sectionStyle?.actionColor);
  const fullBg1Alpha = fullSecBg ? (hexToRgba(fullSecBg)?.a ?? 1) : 0;
  const fullBg2Alpha = fullSecBgEnd ? (hexToRgba(fullSecBgEnd)?.a ?? 1) : 0;
  const hasVisibleFullCustomBg = fullBg1Alpha > 0 || fullBg2Alpha > 0;
  const hasVisibleFullBorder =
    Boolean(fullSecBorder) && (hexToRgba(fullSecBorder!)?.a ?? 1) > 0;
  const fullSecOpacity =
    typeof sectionStyle?.bgOpacity === 'number' &&
    Number.isFinite(sectionStyle.bgOpacity)
      ? Math.max(0, Math.min(1, sectionStyle.bgOpacity))
      : undefined;
  const fullNoShadow = Boolean(sectionStyle?.bgNoShadow);
  const hasFullCustomBg = Boolean(fullSecBg || fullSecBgEnd);
  const effectiveFullOp =
    fullSecOpacity !== undefined
      ? hasFullCustomBg && !hasVisibleFullCustomBg
        ? 0
        : fullSecOpacity
      : hasFullCustomBg
        ? Math.max(fullBg1Alpha, fullBg2Alpha)
        : 0;
  const hasFullBox =
    (hasVisibleFullCustomBg && effectiveFullOp > 0) ||
    hasVisibleFullBorder ||
    (fullSecOpacity !== undefined && fullSecOpacity > 0);
  const isDarkFullSec =
    (fullSecOpacity ?? 1) >= 0.45 && isDarkOpaqueHex(fullSecBg || fullSecBgEnd);

  const fullContainerStyle: React.CSSProperties | undefined = hasFullBox
    ? {
        ...(hasVisibleFullCustomBg
          ? fullSecBg && fullSecBgEnd
            ? {
                backgroundImage: `linear-gradient(to bottom, ${toColorWithOpacity(fullSecBg, fullSecOpacity ?? 1)}, ${toColorWithOpacity(fullSecBgEnd, fullSecOpacity ?? 1)})`,
                backgroundColor: 'transparent',
              }
            : {
                backgroundColor: toColorWithOpacity(
                  (fullSecBg || fullSecBgEnd)!,
                  fullSecOpacity ?? 1
                ),
                backgroundImage: 'none',
              }
          : fullSecOpacity !== undefined && fullSecOpacity > 0
            ? ({
                '--cat-full-a': String(fullSecOpacity),
              } as React.CSSProperties)
            : {}),
        ...(hasVisibleFullBorder ? { borderColor: fullSecBorder } : {}),
        ...(fullNoShadow ? { boxShadow: 'none' } : {}),
      }
    : undefined;

  return (
    <section
      aria-label="Vista completa de categorías visuales"
      className={`${previewViewport ? '' : 'perf-section-auto '}${
        fullNoShadow ? 'no-grid-shadows ' : ''
      }max-w-7xl mx-auto ${
        previewViewport === 'mobile'
          ? 'px-3 py-4'
          : 'px-3 sm:px-6 lg:px-8 py-4 sm:py-6'
      }`}
    >
      <div
        style={fullContainerStyle}
        className={`${
          hasFullBox
            ? `rounded-2xl border p-3 sm:p-5 transition-colors ${
                !hasVisibleFullCustomBg && fullSecOpacity !== undefined && fullSecOpacity > 0
                  ? 'bg-[rgba(255,255,255,var(--cat-full-a))] dark:bg-[rgba(15,23,42,var(--cat-full-a))]'
                  : ''
              } ${
                !hasVisibleFullBorder ? 'border-white/85 dark:border-white/12' : ''
              }`
            : ''
        } space-y-4 sm:space-y-5`}
      >
        {/* Minimal Top Bar without Main Banner */}
        {onReturnHome && (
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={onReturnHome}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#4BA2B6] hover:bg-[#3E8DA0] border border-[#4BA2B6] text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-white" />
                <span>Inicio</span>
              </button>
              <div className="flex items-baseline gap-2 min-w-0">
                <h1
                  style={fullSecTitleColor ? { color: fullSecTitleColor } : undefined}
                  className={`text-base sm:text-lg font-extrabold tracking-tight truncate ${
                    fullSecTitleColor
                      ? ''
                      : isDarkFullSec
                        ? 'text-white'
                        : 'text-slate-900 dark:text-white'
                  }`}
                >
                  Categorías
                </h1>
                <span
                  className={`text-xs tabular-nums whitespace-nowrap hidden sm:inline ${
                    isDarkFullSec
                      ? 'text-slate-200'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  · {visualCards.length}{' '}
                  {visualCards.length === 1 ? 'categoría' : 'categorías'} ·{' '}
                  {totalProducts} productos
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Responsive Visual Banners Grid */}
        <div className={`grid ${fullColsClass}`}>
          {visualCards.map((card) => (
            <CategoryVisualBannerCard
              key={card.categoryId}
              card={card}
              size="expanded"
              noShadow={fullNoShadow}
              onSelect={onSelectCategory}
            />
          ))}
        </div>
      </div>
    </section>
  );
});
