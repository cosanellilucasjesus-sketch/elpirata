import React, { useEffect, useRef, useState } from 'react';
import { Heart, Zap, Star, ShoppingCart, ShoppingBag, Play, Tag, Package } from 'lucide-react';
import { Product } from '../types';
import { OptimizedImage } from './OptimizedImage';
import { getShippingLabelStyle, getSolidBadgeStyle } from '../utils/badgeColors';
import { formatARS } from '../utils/formatters';

interface ProductCardProps {
  product: Product;
  isFavorite: boolean;
  onToggleFavorite: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onBuyNow?: (product: Product) => void;
  variant?: 'default' | 'category';
}

export const ProductCard: React.FC<ProductCardProps> = React.memo(({
  product,
  isFavorite,
  onToggleFavorite,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
  variant = 'default',
}) => {
  const hasDiscount = Boolean(
    product.originalPrice && product.originalPrice > product.price
  );
  const discountPercent =
    hasDiscount && product.originalPrice
      ? Math.round(
          ((product.originalPrice - product.price) / product.originalPrice) * 100
        )
      : 0;
  const showOfferTag = hasDiscount && discountPercent > 0;

  const formattedPrice = formatARS(product.price);
  const formattedOriginalPrice =
    hasDiscount && product.originalPrice
      ? formatARS(product.originalPrice)
      : null;
  const formattedInstallment = formatARS(product.installments.amount);

  const imgRef = useRef<HTMLImageElement>(null);
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [hasImageError, setHasImageError] = useState(false);

  useEffect(() => {
    if (!product.image) {
      setIsImageLoaded(true);
      setHasImageError(true);
      return;
    }
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setIsImageLoaded(true);
      setHasImageError(false);
    } else {
      setIsImageLoaded(false);
      setHasImageError(false);
    }
  }, [product.image]);

  const isCategoryVariant = variant === 'category';
  const customOfferStyle = getSolidBadgeStyle(product.offerBadgeColor);
  const customShipping = product.freeShipping
    ? getShippingLabelStyle(product.freeShippingBadgeColor)
    : { style: undefined, isLightPill: false };

  return (
    <article
      className="card-perf-contain group glass-product-card rounded-2xl hover:z-10 hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col justify-between overflow-hidden relative min-w-0"
    >
      {/* Top badges & Favorite Heart */}
      <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1 z-10 pointer-events-none">
        {product.isBestSeller ? (
          <span className="pointer-events-auto glass-badge-orange text-[9px] font-bold px-2 py-0.5 rounded-md tracking-wide uppercase leading-none">
            MÁS VENDIDO
          </span>
        ) : (
          <span />
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(product);
          }}
          className="pointer-events-auto w-7 h-7 rounded-full glass-btn-icon text-slate-400 hover:text-[#EA580C] flex items-center justify-center cursor-pointer shrink-0"
          title={isFavorite ? 'Eliminar de favoritos' : 'Agregar a favoritos'}
          aria-label={isFavorite ? 'Eliminar de favoritos' : 'Agregar a favoritos'}
        >
          <span className="inline-flex items-center justify-center transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-125">
            <Heart
              className={`w-3.5 h-3.5 transition-[transform,color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isFavorite ? 'text-[#EA580C] fill-[#EA580C] scale-110' : 'text-slate-400'
              }`}
            />
          </span>
        </button>
      </div>

      {/* Product Image Area */}
      <div className="relative p-2.5 sm:p-3 flex items-center justify-center bg-white/70 dark:bg-slate-900/55 border-b border-sky-100/75 dark:border-white/10 overflow-hidden aspect-4/3">
        {!isImageLoaded && !hasImageError && (
          <div
            aria-hidden="true"
            className="skeleton-shimmer absolute inset-0 z-[1] bg-slate-100 dark:bg-slate-800/90 flex flex-col items-center justify-center p-4 overflow-hidden pointer-events-none"
          >
            <div className="w-full h-full flex flex-col items-center justify-center gap-2.5">
              <div className="w-3/5 h-3/5 rounded-md bg-slate-200/90 dark:bg-slate-700/80 flex items-center justify-center">
                <Package className="w-7 h-7 text-slate-300 dark:text-slate-600" />
              </div>
              <div className="w-2/5 h-2 rounded-full bg-slate-200/80 dark:bg-slate-700/70" />
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          aria-label={`Ver detalles de ${product.title}`}
          className="w-full h-full flex items-center justify-center cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0EA5E9] rounded-xs"
        >
          {hasImageError ? (
            <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800/50 rounded-xs">
              <Package className="w-8 h-8 opacity-60" />
              <span className="text-[10px] font-medium">Sin imagen</span>
            </div>
          ) : (
            <div
              className={`w-full h-full flex items-center justify-center transition-[opacity,transform] duration-200 ease-out ${
                isImageLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
              }`}
            >
              <OptimizedImage
                imgRef={imgRef}
                src={product.image}
                alt={product.title}
                imageVariant="card"
                width={400}
                height={300}
                onLoad={() => {
                  setIsImageLoaded(true);
                  setHasImageError(false);
                }}
                onError={() => {
                  setHasImageError(true);
                  setIsImageLoaded(true);
                }}
                className="w-full h-full object-contain transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.08] motion-safe:group-focus-within:scale-[1.04]"
              />
            </div>
          )}
        </button>
        {product.videoUrl && (
          <span className="hidden sm:inline-flex absolute bottom-2 left-2 items-center gap-1 px-2 py-0.5 rounded-md bg-slate-900/60 backdrop-blur-md border border-white/25 text-white text-[10px] font-semibold shadow-xs pointer-events-none">
            <Play className="w-2.5 h-2.5 fill-white" />
            <span>Video</span>
          </span>
        )}

        {isCategoryVariant && (
          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={(e) => {
              e.stopPropagation();
              onAddToCart(product);
            }}
            aria-label={
              product.stock <= 0
                ? 'Sin stock'
                : `Agregar ${product.title} al carrito`
            }
            title={product.stock <= 0 ? 'Sin stock' : 'Agregar rápido al carrito'}
            className="absolute bottom-2 right-2 w-8 h-8 rounded-full glass-btn-icon hover:bg-[#0EA5E9] hover:border-[#0EA5E9] hover:text-white disabled:opacity-45 disabled:pointer-events-none text-[#0284C7] dark:text-sky-400 flex items-center justify-center cursor-pointer z-10"
          >
            <ShoppingCart className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Content Body */}
      <div className="p-2.5 sm:p-3 flex-1 flex flex-col justify-between space-y-2 min-w-0">
        {/* Title & Category */}
        <div className="space-y-1 min-w-0">
          {!isCategoryVariant && (
            <div className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400 truncate">
              <span className="truncate">{product.categoryLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#0284C7] dark:text-sky-400 shrink-0">
                {product.condition}
              </span>
            </div>
          )}

          <h3 className="text-xs sm:text-[13px] xl:text-sm text-slate-900 dark:text-slate-100 font-medium leading-snug">
            <button
              type="button"
              onClick={() => onSelectProduct(product)}
              className="text-left w-full line-clamp-2 group-hover:text-[#0284C7] dark:group-hover:text-sky-400 transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0EA5E9] rounded-xs"
            >
              {product.title}
            </button>
          </h3>

          {isCategoryVariant && (
            <div className="flex items-center gap-1 text-[10.5px] sm:text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
              <Star className="w-3 h-3 text-[#0EA5E9] fill-[#0EA5E9] shrink-0" />
              <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                {product.rating}
              </span>
              <span className="text-slate-300 dark:text-slate-600">|</span>
              <span className="truncate">+{product.soldQuantity} vendidos</span>
            </div>
          )}
        </div>

        {/* Pricing Area */}
        <div
          onClick={() => onSelectProduct(product)}
          className="cursor-pointer space-y-1 min-w-0"
        >
          {formattedOriginalPrice && (
            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <span className="text-[11px] text-slate-400 dark:text-slate-500 line-through tabular-nums truncate">
                {formattedOriginalPrice}
              </span>
              {showOfferTag && (
                <span
                  aria-label={`Oferta con ${discountPercent}% de descuento`}
                  style={customOfferStyle}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] sm:text-[10.5px] font-black tracking-tight tabular-nums leading-none whitespace-nowrap shrink-0 ${
                    customOfferStyle
                      ? 'glass-badge-custom'
                      : 'glass-badge-amber'
                  }`}
                >
                  <Tag
                    className={`w-2.5 h-2.5 stroke-[2.5] shrink-0 ${
                      customOfferStyle ? '' : 'text-[#C2410C]'
                    }`}
                  />
                  <span>OFERTA -{discountPercent}%</span>
                </span>
              )}
            </div>
          )}

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-base sm:text-lg lg:text-base xl:text-lg font-bold text-slate-900 dark:text-white tabular-nums tracking-tight truncate">
              {formattedPrice}
            </span>
          </div>

          <p className="text-[10.5px] sm:text-[11px] text-[#0284C7] dark:text-sky-400 font-semibold leading-tight line-clamp-1">
            {isCategoryVariant && !product.installments.hasInterest
              ? `${product.installments.quantity}x ${formattedInstallment}`
              : `${product.installments.quantity}x ${formattedInstallment} ${
                  product.installments.hasInterest ? 'cuotas fijas' : 'sin interés'
                }`}
          </p>

          {!isCategoryVariant && product.wholesaleNote && (
            <p className="text-[10.5px] sm:text-[11px] text-[#EA580C] dark:text-orange-400 font-semibold leading-tight truncate">
              {product.wholesaleNote}
            </p>
          )}

          {/* Shipping badge */}
          <div className="flex items-center gap-1 pt-0.5 flex-wrap">
            <span
              style={customShipping.style}
              className={`inline-flex items-center text-[10px] sm:text-[10.5px] font-bold truncate leading-none ${
                customShipping.isLightPill
                  ? 'glass-badge-custom px-2 py-0.5 rounded-md border'
                  : customShipping.style
                    ? 'px-1.5 py-0.5 rounded-md glass-badge-neutral'
                    : product.freeShipping
                      ? 'glass-badge-sky px-2 py-0.5 rounded-md'
                      : 'glass-badge-neutral px-2 py-0.5 rounded-md text-slate-600 dark:text-slate-300'
              }`}
            >
              {product.freeShipping ? 'Envío gratis' : 'Envío rápido'}
            </span>
            {product.isFull && (
              <span className="inline-flex items-center text-[#EA580C] dark:text-orange-400 font-black text-[10.5px] sm:text-[11px] italic tracking-tighter shrink-0">
                <Zap className="w-3 h-3 fill-[#EA580C] dark:fill-orange-400 text-[#EA580C] dark:text-orange-400 stroke-[3]" />
                CBA
              </span>
            )}
          </div>
        </div>

        {/* Bottom row: Rating, Buy Now button & Quick add button */}
        {isCategoryVariant ? (
          <div className="pt-1.5 border-t border-sky-100/75 dark:border-white/10 flex items-center justify-between gap-1.5">
            <span className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
              {product.stock <= 0 ? 'Sin stock' : `Stock: ${product.stock}`}
            </span>
            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={(e) => {
                e.stopPropagation();
                if (onBuyNow) {
                  onBuyNow(product);
                } else {
                  onAddToCart(product);
                }
              }}
              title={product.stock <= 0 ? 'Sin stock' : 'Comprar ahora'}
              className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-lg glass-btn-accent text-[10px] sm:text-[11px] font-bold cursor-pointer shrink-0 disabled:opacity-45 disabled:pointer-events-none"
            >
              <ShoppingBag className="w-3 h-3 shrink-0" />
              <span className="truncate">
                {product.stock <= 0 ? 'Sin stock' : 'Comprar'}
              </span>
            </button>
          </div>
        ) : (
          <div className="pt-2 border-t border-sky-100/75 dark:border-white/10 space-y-2">
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <Star className="w-3.5 h-3.5 text-[#0EA5E9] fill-[#0EA5E9]" />
                <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                  {product.rating}
                </span>
                <span className="text-[11px]">({product.reviewCount})</span>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={(e) => {
                  e.stopPropagation();
                  if (onBuyNow) {
                    onBuyNow(product);
                  } else {
                    onAddToCart(product);
                  }
                }}
                title={product.stock <= 0 ? 'Sin stock' : 'Comprar ahora'}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg glass-btn-accent text-[10px] sm:text-[11px] font-bold cursor-pointer shrink-0 disabled:opacity-45 disabled:pointer-events-none"
              >
                <ShoppingBag className="w-3 h-3 shrink-0" />
                <span>{product.stock <= 0 ? 'Sin stock' : 'Comprar'}</span>
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={(e) => {
                e.stopPropagation();
                onAddToCart(product);
              }}
              className="w-full min-h-[34px] sm:min-h-[36px] flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 glass-btn-primary text-xs font-semibold rounded-lg cursor-pointer"
              title={product.stock <= 0 ? 'Sin stock' : 'Agregar al carrito'}
            >
              <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {product.stock <= 0 ? 'Sin stock' : 'Agregar'}
              </span>
            </button>
          </div>
        )}
      </div>
    </article>
  );
});
