import React, { useMemo, useState } from 'react';
import { Package, RefreshCw, ArrowRight } from 'lucide-react';
import { Product } from '../types';
import { OptimizedImage } from './OptimizedImage';
import { getShippingLabelStyle } from '../utils/badgeColors';

interface RelatedProductsProps {
  currentProduct: Product;
  allProducts: Product[];
  onSelectProduct: (product: Product) => void;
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
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectProduct(item)}
              className="group text-left glass-product-card rounded-2xl overflow-hidden hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200 flex flex-col cursor-pointer"
            >
              <div className="aspect-4/3 w-full bg-white/70 dark:bg-slate-900/55 p-3 border-b border-sky-100/75 dark:border-white/10 flex items-center justify-center overflow-hidden">
                <RelatedThumbnail src={item.image} alt={item.title} />
              </div>

              <div className="p-3.5 flex-1 flex flex-col justify-between gap-2 w-full">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    <span className="truncate">{item.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        outOfStock
                          ? 'text-rose-600 dark:text-rose-400 font-medium'
                          : 'text-emerald-700 dark:text-emerald-400 font-medium'
                      }
                    >
                      {outOfStock ? 'Sin stock' : 'Disponible'}
                    </span>
                  </div>

                  <h5 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#0284C7] dark:group-hover:text-sky-400 line-clamp-2 leading-snug transition-colors">
                    {item.title}
                  </h5>
                </div>

                <div className="pt-1 flex items-end justify-between gap-2 border-t border-sky-100/75 dark:border-white/10">
                  <div>
                    <span className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white tabular-nums block">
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
                                : 'text-[#0284C7] dark:text-sky-400'
                          }`}
                        >
                          Envío gratis
                        </span>
                      );
                    })()}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0284C7] dark:text-sky-400 group-hover:translate-x-0.5 transition-transform whitespace-nowrap shrink-0">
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
