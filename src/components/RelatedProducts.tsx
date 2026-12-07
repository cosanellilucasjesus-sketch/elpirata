import React, { useMemo, useState } from 'react';
import { Package, RefreshCw, ArrowRight } from 'lucide-react';
import { Product, ProductCardBackgroundConfig } from '../types';
import { OptimizedImage } from './OptimizedImage';
import { getShippingLabelStyle } from '../utils/badgeColors';
import {
  FlashBannerResolvedPalette,
  resolveCardBackgroundVisual,
  resolveEffectiveCardBackground,
} from '../config/productCardCustomization';

interface RelatedProductsProps {
  currentProduct: Product;
  allProducts: Product[];
  onSelectProduct: (product: Product) => void;
  storeCardBackground?: ProductCardBackgroundConfig;
  flashBannerPalette?: FlashBannerResolvedPalette;
}

function shuffleWithRandom<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getRelatedSuggestions(
  currentProduct: Product,
  allProducts: Product[],
  limit = 3
): { products: Product[]; hasFallbackItems: boolean } {
  const activeOthers = allProducts.filter(
    (p) => p.isActive !== false && p.id !== currentProduct.id
  );

  const sameCategory = shuffleWithRandom(
    activeOthers.filter((p) => p.category === currentProduct.category)
  );

  if (sameCategory.length >= limit) {
    return {
      products: sameCategory.slice(0, limit),
      hasFallbackItems: false,
    };
  }

  const otherCategories = shuffleWithRandom(
    activeOthers.filter((p) => p.category !== currentProduct.category)
  );

  const combined = [...sameCategory, ...otherCategories].slice(0, limit);
  return {
    products: combined,
    hasFallbackItems: combined.length > sameCategory.length,
  };
}

function RelatedThumbnail({ src, alt }: { src: string; alt: string }) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-50 text-slate-400">
        <Package className="w-8 h-8" />
      </div>
    );
  }

  return (
    <OptimizedImage
      src={src}
      alt={alt}
      imageVariant="card"
      width={240}
      height={180}
      onError={() => setHasError(true)}
      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
    />
  );
}

export const RelatedProducts: React.FC<RelatedProductsProps> = ({
  currentProduct,
  allProducts,
  onSelectProduct,
  storeCardBackground,
  flashBannerPalette,
}) => {
  const [shuffleSeed, setShuffleSeed] = useState(0);

  const { products: relatedItems, hasFallbackItems } = useMemo(() => {
    void shuffleSeed;
    return getRelatedSuggestions(currentProduct, allProducts, 3);
  }, [currentProduct, allProducts, shuffleSeed]);

  if (relatedItems.length === 0) return null;

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      maximumFractionDigits: 0,
    }).format(price);

  return (
    <section
      aria-label="Productos relacionados"
      className="pt-6 mt-6 border-t border-slate-200 dark:border-slate-800 space-y-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h4 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Productos relacionados
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {hasFallbackItems
              ? `Sugerencias en ${currentProduct.categoryLabel} y otros destacados del catálogo`
              : `Más artículos de ${currentProduct.categoryLabel}`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShuffleSeed((s) => s + 1)}
          aria-label="Mostrar otras sugerencias"
          title="Actualizar sugerencias"
          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass-btn-surface text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400" />
          <span className="hidden sm:inline">Otras sugerencias</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {relatedItems.map((item) => {
          const outOfStock = item.stock <= 0;
          const bgVisual = resolveCardBackgroundVisual(
            resolveEffectiveCardBackground(item.cardBackground, storeCardBackground, {
              id: item.id,
              category: item.category,
              categoryLabel: item.categoryLabel,
              title: item.title,
            }),
            flashBannerPalette
          );
          const hasMedia = Boolean(bgVisual.hasMediaLayer && bgVisual.src);
          const hasStyled = Boolean(bgVisual.stylePreset);
          const hasCustomBgFill = Boolean(bgVisual.customBgCss);
          const hasCustom = hasMedia || hasStyled || hasCustomBgFill;
          const useDarkInk = hasCustom && bgVisual.resolvedTone === 'dark';

          const styleObj: React.CSSProperties = {};
          if (bgVisual.stylePreset) {
            styleObj.background = bgVisual.stylePreset.cardBackgroundCss;
            styleObj.border = bgVisual.stylePreset.cardBorderCss;
            styleObj.boxShadow = bgVisual.stylePreset.cardShadowCss;
            if (bgVisual.stylePreset.backdropFilterCss) {
              styleObj.backdropFilter = bgVisual.stylePreset.backdropFilterCss;
              styleObj.WebkitBackdropFilter = bgVisual.stylePreset.backdropFilterCss;
            }
          }
          if (bgVisual.customBgCss) {
            styleObj.background = bgVisual.customBgCss;
            if (!bgVisual.stylePreset?.backdropFilterCss && bgVisual.customBackdropFilterCss) {
              styleObj.backdropFilter = bgVisual.customBackdropFilterCss;
              styleObj.WebkitBackdropFilter = bgVisual.customBackdropFilterCss;
            }
          }
          if (bgVisual.customBorderColor) {
            styleObj.border = `1.5px solid ${bgVisual.customBorderColor}`;
          }
          if (bgVisual.customShadowCss) {
            styleObj.boxShadow = bgVisual.customShadowCss;
          } else if ((bgVisual.customBgCss || bgVisual.customBorderColor) && !styleObj.boxShadow) {
            styleObj.boxShadow = useDarkInk
              ? '0 14px 30px -12px rgba(2, 6, 23, 0.52)'
              : '0 10px 24px -12px rgba(217, 119, 6, 0.16)';
          }
          const cardInlineStyle: React.CSSProperties | undefined =
            Object.keys(styleObj).length > 0 ? styleObj : undefined;

          return (
            <button
              key={item.id}
              type="button"
              style={cardInlineStyle}
              onClick={() => onSelectProduct(item)}
              className={`relative group text-left rounded-2xl overflow-hidden hover:-translate-y-0.5 transition-[transform,box-shadow,border-color,filter] duration-200 flex flex-col cursor-pointer ${
                hasMedia
                  ? useDarkInk
                    ? 'bg-slate-950 border border-amber-400/40 shadow-md'
                    : 'bg-white border border-amber-200/85 shadow-md'
                  : hasStyled || hasCustomBgFill
                    ? useDarkInk
                      ? 'hover:brightness-[1.06]'
                      : 'border border-amber-200/80 hover:shadow-md'
                    : 'glass-product-card'
              }`}
            >
              {hasStyled && bgVisual.stylePreset?.glintOverlayCss && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 z-0 pointer-events-none rounded-[inherit] opacity-85"
                  style={{ background: bgVisual.stylePreset.glintOverlayCss }}
                />
              )}

              {hasMedia && bgVisual.src && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 z-0 pointer-events-none overflow-hidden rounded-[inherit]"
                >
                  <img
                    src={bgVisual.src}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    style={{ opacity: bgVisual.opacityRatio }}
                    className={`w-full h-full ${
                      bgVisual.fit === 'contain' ? 'object-contain' : 'object-cover'
                    }`}
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: useDarkInk
                        ? 'linear-gradient(180deg, rgba(2,6,23,0.18) 0%, rgba(2,6,23,0.68) 100%)'
                        : 'linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.65) 100%)',
                    }}
                  />
                </div>
              )}

              <div
                className={`relative z-[1] aspect-4/3 w-full p-3 border-b flex items-center justify-center overflow-hidden ${
                  hasCustom
                    ? useDarkInk
                      ? 'bg-slate-950/30 border-white/15'
                      : 'bg-white/58 border-amber-200/50'
                    : 'bg-white/75 dark:bg-slate-900/55 border-amber-200/65 dark:border-amber-400/20'
                }`}
              >
                <RelatedThumbnail src={item.image} alt={item.title} />
              </div>

              <div className="relative z-[1] p-3.5 flex-1 flex flex-col justify-between gap-2 w-full">
                <div className="space-y-1">
                  <div
                    className={`flex items-center gap-1.5 text-[11px] truncate ${
                      useDarkInk
                        ? 'text-slate-200'
                        : hasCustom
                          ? 'text-slate-700'
                          : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <span className="truncate">{item.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        outOfStock
                          ? 'text-rose-500 font-medium'
                          : useDarkInk
                            ? 'text-emerald-300 font-medium'
                            : 'text-emerald-700 dark:text-emerald-400 font-medium'
                      }
                    >
                      {outOfStock ? 'Sin stock' : 'Disponible'}
                    </span>
                  </div>

                  <h5
                    className={`text-xs sm:text-sm font-semibold line-clamp-2 leading-snug transition-colors ${
                      useDarkInk
                        ? 'text-white group-hover:text-sky-300'
                        : hasCustom
                          ? 'text-slate-950 group-hover:text-[#0284C7]'
                          : 'text-slate-900 dark:text-slate-100 group-hover:text-[#0284C7] dark:group-hover:text-sky-400'
                    }`}
                  >
                    {item.title}
                  </h5>
                </div>

                <div
                  className={`pt-1 flex items-end justify-between gap-2 border-t ${
                    useDarkInk
                      ? 'border-white/20'
                      : 'border-amber-200/65 dark:border-amber-400/20'
                  }`}
                >
                  <div>
                    <span
                      className={`text-sm sm:text-base font-extrabold tabular-nums block ${
                        useDarkInk
                          ? 'text-white'
                          : hasCustom
                            ? 'text-slate-950'
                            : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {formatPrice(item.price)}
                    </span>
                    {item.freeShipping && (() => {
                      const customShipping = getShippingLabelStyle(item.freeShippingBadgeColor);
                      return (
                        <span
                          style={customShipping.style}
                          className={`text-[11px] font-semibold inline-block ${
                            customShipping.isLightPill
                              ? 'px-1.5 py-0.5 rounded-xs border leading-none mt-0.5'
                              : customShipping.style
                                ? ''
                                : useDarkInk
                                  ? 'text-sky-300'
                                  : 'text-[#0284C7] dark:text-sky-400'
                          }`}
                        >
                          Envío gratis
                        </span>
                      );
                    })()}
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold group-hover:translate-x-0.5 transition-transform whitespace-nowrap shrink-0 ${
                      useDarkInk
                        ? 'text-sky-300'
                        : 'text-[#0284C7] dark:text-sky-400'
                    }`}
                  >
                    <span>Ver producto</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};

