import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Heart,
  Zap,
  Star,
  ShoppingCart,
  ShoppingBag,
  Play,
  Tag,
  Package,
  Palette,
} from 'lucide-react';
import { Product, ProductCardBackgroundConfig } from '../types';
import { OptimizedImage } from './OptimizedImage';
import { getShippingLabelStyle, getSolidBadgeStyle } from '../utils/badgeColors';
import { formatARS } from '../utils/formatters';
import {
  FlashBannerResolvedPalette,
  resolveCardBackgroundVisual,
  resolveEffectiveCardBackground,
} from '../config/productCardCustomization';

interface ProductCardProps {
  product: Product;
  isFavorite: boolean;
  onToggleFavorite: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onBuyNow?: (product: Product) => void;
  variant?: 'default' | 'category';
  storeCardBackground?: ProductCardBackgroundConfig;
  overrideCardBackground?: ProductCardBackgroundConfig;
  flashBannerPalette?: FlashBannerResolvedPalette;
  canCustomize?: boolean;
  onCustomizeCard?: (product: Product) => void;
  isPreviewMode?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = React.memo(({
  product,
  isFavorite,
  onToggleFavorite,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
  variant = 'default',
  storeCardBackground,
  overrideCardBackground,
  flashBannerPalette,
  canCustomize = false,
  onCustomizeCard,
  isPreviewMode = false,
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

  const effectiveBg = useMemo(
    () =>
      overrideCardBackground ??
      resolveEffectiveCardBackground(product.cardBackground, storeCardBackground, {
        id: product.id,
        category: product.category,
        categoryLabel: product.categoryLabel,
        title: product.title,
      }),
    [
      overrideCardBackground,
      product.id,
      product.cardBackground,
      product.category,
      product.categoryLabel,
      product.title,
      storeCardBackground,
    ]
  );

  const bgVisual = useMemo(
    () => resolveCardBackgroundVisual(effectiveBg, flashBannerPalette),
    [effectiveBg, flashBannerPalette]
  );

  const hasCustomMedia = Boolean(bgVisual.hasMediaLayer && bgVisual.src);
  const hasStyledSurface = Boolean(bgVisual.stylePreset);
  const hasCustomBgFill = Boolean(bgVisual.customBgCss);
  const hasCustomSurface = hasCustomMedia || hasStyledSurface || hasCustomBgFill;
  const useDarkCardInk = hasCustomSurface && bgVisual.resolvedTone === 'dark';
  const useLightCardInk = hasCustomSurface && bgVisual.resolvedTone === 'light';

  const articleInlineStyle = useMemo<React.CSSProperties | undefined>(() => {
    const preset = bgVisual.stylePreset;
    const style: React.CSSProperties = {};

    if (preset) {
      style.background = preset.cardBackgroundCss;
      style.border = preset.cardBorderCss;
      style.boxShadow = preset.cardShadowCss;
      if (preset.backdropFilterCss) {
        style.backdropFilter = preset.backdropFilterCss;
        style.WebkitBackdropFilter = preset.backdropFilterCss;
      }
    }

    if (bgVisual.customBgCss) {
      style.background = bgVisual.customBgCss;
      if (!preset?.backdropFilterCss && bgVisual.customBackdropFilterCss) {
        style.backdropFilter = bgVisual.customBackdropFilterCss;
        style.WebkitBackdropFilter = bgVisual.customBackdropFilterCss;
      }
    }

    if (bgVisual.customBorderColor) {
      style.border = `1.5px solid ${bgVisual.customBorderColor}`;
    }

    if (bgVisual.customShadowCss) {
      style.boxShadow = bgVisual.customShadowCss;
    } else if ((bgVisual.customBgCss || bgVisual.customBorderColor) && !style.boxShadow) {
      style.boxShadow =
        bgVisual.resolvedTone === 'dark'
          ? '0 14px 32px -12px rgba(2, 6, 23, 0.56), inset 0 1px 0 rgba(255, 255, 255, 0.14)'
          : '0 10px 26px -12px rgba(217, 119, 6, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.72)';
    }

    return Object.keys(style).length > 0 ? style : undefined;
  }, [
    bgVisual.stylePreset,
    bgVisual.customBgCss,
    bgVisual.customBorderColor,
    bgVisual.customShadowCss,
    bgVisual.customBackdropFilterCss,
    bgVisual.resolvedTone,
  ]);

  const scrimGradientStyle = useMemo<React.CSSProperties | undefined>(() => {
    if (!hasCustomMedia) return undefined;
    const s = bgVisual.scrimRatio;
    if (useDarkCardInk) {
      const top = (s * 0.28).toFixed(3);
      const mid = (s * 0.56).toFixed(3);
      const bottom = Math.min(0.88, s + 0.34).toFixed(3);
      return {
        background: `linear-gradient(180deg, rgba(2, 6, 23, ${top}) 0%, rgba(2, 6, 23, ${mid}) 46%, rgba(2, 6, 23, ${bottom}) 100%)`,
      };
    }
    const top = (s * 0.18).toFixed(3);
    const mid = (s * 0.44).toFixed(3);
    const bottom = Math.min(0.88, s + 0.28).toFixed(3);
    return {
      background: `linear-gradient(180deg, rgba(255, 255, 255, ${top}) 0%, rgba(255, 255, 255, ${mid}) 46%, rgba(255, 255, 255, ${bottom}) 100%)`,
    };
  }, [hasCustomMedia, bgVisual.scrimRatio, useDarkCardInk]);

  const imageAreaSurfaceClass = !hasCustomSurface
    ? 'bg-white/75 dark:bg-slate-900/55 border-b border-amber-200/65 dark:border-amber-400/20'
    : bgVisual.imageSurface === 'solid'
      ? useDarkCardInk
        ? 'bg-slate-900/80 border-b border-white/10'
        : 'bg-white/95 border-b border-amber-200/60'
      : bgVisual.imageSurface === 'transparent'
        ? useDarkCardInk
          ? 'bg-transparent border-b border-white/14'
          : 'bg-transparent border-b border-slate-900/10'
        : useDarkCardInk
          ? 'bg-slate-950/32 backdrop-blur-[2px] border-b border-white/15'
          : 'bg-white/58 backdrop-blur-[2px] border-b border-amber-200/45';

  const articleFrameClass = hasCustomMedia
    ? useDarkCardInk
      ? 'bg-slate-950 border border-amber-400/45 shadow-[0_12px_30px_-10px_rgba(2,6,23,0.48)] hover:border-amber-300/80 hover:shadow-[0_20px_42px_-12px_rgba(250,204,21,0.22)]'
      : 'bg-white border border-amber-200/90 shadow-[0_12px_28px_-10px_rgba(217,119,6,0.18)] hover:border-amber-400/85 hover:shadow-[0_20px_42px_-12px_rgba(217,119,6,0.24)]'
    : hasStyledSurface || hasCustomBgFill
      ? useDarkCardInk
        ? 'hover:brightness-[1.06]'
        : 'border border-amber-200/85 hover:shadow-[0_18px_38px_-12px_rgba(217,119,6,0.22)]'
      : 'glass-product-card';

  const categoryMetaClass = useDarkCardInk
    ? 'text-slate-200/90'
    : useLightCardInk
      ? 'text-slate-700'
      : 'text-slate-500 dark:text-slate-400';

  const conditionTextClass = useDarkCardInk
    ? 'text-sky-300'
    : useLightCardInk
      ? 'text-[#0369A1]'
      : 'text-[#0284C7] dark:text-sky-400';

  const titleTextClass = useDarkCardInk
    ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]'
    : useLightCardInk
      ? 'text-slate-950'
      : 'text-slate-900 dark:text-slate-100';

  const titleHoverClass = useDarkCardInk
    ? 'group-hover:text-sky-300'
    : 'group-hover:text-[#0284C7] dark:group-hover:text-sky-400';

  const originalPriceClass = useDarkCardInk
    ? 'text-slate-300/85'
    : useLightCardInk
      ? 'text-slate-600'
      : 'text-slate-400 dark:text-slate-500';

  const currentPriceClass = useDarkCardInk
    ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]'
    : useLightCardInk
      ? 'text-slate-950'
      : 'text-slate-900 dark:text-white';

  const installmentTextClass = useDarkCardInk
    ? 'text-sky-300'
    : useLightCardInk
      ? 'text-[#0369A1]'
      : 'text-[#0284C7] dark:text-sky-400';

  const wholesaleTextClass = useDarkCardInk
    ? 'text-amber-300'
    : useLightCardInk
      ? 'text-[#C2410C]'
      : 'text-[#EA580C] dark:text-orange-400';

  const footerBorderClass = useDarkCardInk
    ? 'border-white/20'
    : useLightCardInk
      ? 'border-amber-900/12'
      : 'border-amber-200/65 dark:border-amber-400/20';

  const mutedFooterTextClass = useDarkCardInk
    ? 'text-slate-200'
    : useLightCardInk
      ? 'text-slate-700'
      : 'text-slate-500 dark:text-slate-400';

  const ratingScoreTextClass = useDarkCardInk
    ? 'text-white'
    : useLightCardInk
      ? 'text-slate-900'
      : 'text-slate-700 dark:text-slate-200';

  return (
    <article
      style={articleInlineStyle}
      className={`card-perf-contain group ${articleFrameClass} rounded-2xl hover:z-10 hover:-translate-y-0.5 transition-[transform,box-shadow,border-color,filter] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col justify-between overflow-hidden relative min-w-0`}
    >
      {/* Crystallized Glass Specular Glint Layer */}
      {hasStyledSurface && bgVisual.stylePreset?.glintOverlayCss && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-0 pointer-events-none rounded-[inherit] opacity-85 transition-opacity duration-300 group-hover:opacity-100"
          style={{ background: bgVisual.stylePreset.glintOverlayCss }}
        />
      )}

      {/* Full-Bleed High-Definition Custom Texture / Design Background Layer */}
      {hasCustomMedia && bgVisual.src && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-0 pointer-events-none overflow-hidden rounded-[inherit]"
        >
          {bgVisual.fit === 'tile' ? (
            <div
              className="w-full h-full"
              style={{
                backgroundImage: `url("${bgVisual.src}")`,
                backgroundRepeat: 'repeat',
                backgroundSize: '240px auto',
                backgroundPosition: 'center',
                opacity: bgVisual.opacityRatio,
              }}
            />
          ) : (
            <img
              src={bgVisual.src}
              alt=""
              loading={isPreviewMode ? 'eager' : 'lazy'}
              decoding="async"
              fetchPriority={isPreviewMode ? 'high' : 'low'}
              referrerPolicy="no-referrer"
              style={{ opacity: bgVisual.opacityRatio }}
              className={`w-full h-full ${
                bgVisual.fit === 'contain' ? 'object-contain' : 'object-cover'
              } object-center select-none transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.03]`}
            />
          )}
          <div className="absolute inset-0" style={scrimGradientStyle} />
        </div>
      )}

      {/* Top badges, Customize trigger & Favorite Heart */}
      <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1 z-10 pointer-events-none">
        {product.isBestSeller ? (
          <span className="pointer-events-auto glass-badge-orange text-[9px] font-bold px-2 py-0.5 rounded-md tracking-wide uppercase leading-none">
            MÁS VENDIDO
          </span>
        ) : (
          <span />
        )}

        <div className="flex items-center gap-1 pointer-events-auto shrink-0">
          {canCustomize && onCustomizeCard && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCustomizeCard(product);
              }}
              className={`w-7 h-7 rounded-full glass-btn-icon text-slate-600 dark:text-slate-200 hover:text-[#0284C7] dark:hover:text-sky-300 flex items-center justify-center cursor-pointer shrink-0 transition-opacity duration-150 ${
                hasCustomSurface
                  ? 'opacity-95'
                  : 'sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100'
              }`}
              title="Personalizar fondo de tarjeta"
              aria-label={`Personalizar fondo de ${product.title}`}
            >
              <Palette className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(product);
            }}
            className="w-7 h-7 rounded-full glass-btn-icon text-slate-400 hover:text-[#EA580C] flex items-center justify-center cursor-pointer shrink-0"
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
      </div>

      {/* Product Image Area */}
      <div
        className={`relative z-[1] p-2.5 sm:p-3 flex items-center justify-center overflow-hidden aspect-4/3 transition-colors duration-200 ${imageAreaSurfaceClass}`}
      >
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
                className="w-full h-full object-contain drop-shadow-[0_6px_14px_rgba(15,23,42,0.14)] transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.08] motion-safe:group-focus-within:scale-[1.04]"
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
      <div className="relative z-[1] p-2.5 sm:p-3 flex-1 flex flex-col justify-between space-y-2 min-w-0">
        {/* Title & Category */}
        <div className="space-y-1 min-w-0">
          {!isCategoryVariant && (
            <div className={`flex items-center gap-1 text-[10px] truncate ${categoryMetaClass}`}>
              <span className="truncate">{product.categoryLabel}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-semibold shrink-0 ${conditionTextClass}`}>
                {product.condition}
              </span>
            </div>
          )}

          <h3 className={`text-xs sm:text-[13px] xl:text-sm font-medium leading-snug ${titleTextClass}`}>
            <button
              type="button"
              onClick={() => onSelectProduct(product)}
              className={`text-left w-full line-clamp-2 transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0EA5E9] rounded-xs ${titleHoverClass}`}
            >
              {product.title}
            </button>
          </h3>

          {isCategoryVariant && (
            <div className={`flex items-center gap-1 text-[10.5px] sm:text-[11px] pt-0.5 ${mutedFooterTextClass}`}>
              <Star className="w-3 h-3 text-[#0EA5E9] fill-[#0EA5E9] shrink-0" />
              <span className={`font-semibold tabular-nums ${ratingScoreTextClass}`}>
                {product.rating}
              </span>
              <span className={useDarkCardInk ? 'text-white/30' : 'text-slate-300 dark:text-slate-600'}>
                |
              </span>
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
              <span className={`text-[11px] line-through tabular-nums truncate ${originalPriceClass}`}>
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
            <span className={`text-base sm:text-lg lg:text-base xl:text-lg font-bold tabular-nums tracking-tight truncate ${currentPriceClass}`}>
              {formattedPrice}
            </span>
          </div>

          <p className={`text-[10.5px] sm:text-[11px] font-semibold leading-tight line-clamp-1 ${installmentTextClass}`}>
            {isCategoryVariant && !product.installments.hasInterest
              ? `${product.installments.quantity}x ${formattedInstallment}`
              : `${product.installments.quantity}x ${formattedInstallment} ${
                  product.installments.hasInterest ? 'cuotas fijas' : 'sin interés'
                }`}
          </p>

          {!isCategoryVariant && product.wholesaleNote && (
            <p className={`text-[10.5px] sm:text-[11px] font-semibold leading-tight truncate ${wholesaleTextClass}`}>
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
              <span className={`inline-flex items-center font-black text-[10.5px] sm:text-[11px] italic tracking-tighter shrink-0 ${wholesaleTextClass}`}>
                <Zap className="w-3 h-3 fill-current stroke-[3]" />
                CBA
              </span>
            )}
          </div>
        </div>

        {/* Bottom row: Rating, Buy Now button & Quick add button */}
        {isCategoryVariant ? (
          <div className={`pt-1.5 border-t flex items-center justify-between gap-1.5 ${footerBorderClass}`}>
            <span className={`text-[10px] truncate ${mutedFooterTextClass}`}>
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
          <div className={`pt-2 border-t space-y-2 ${footerBorderClass}`}>
            <div className="flex items-center justify-between gap-1">
              <div className={`flex items-center gap-1 text-xs ${mutedFooterTextClass}`}>
                <Star className="w-3.5 h-3.5 text-[#0EA5E9] fill-[#0EA5E9]" />
                <span className={`font-semibold tabular-nums ${ratingScoreTextClass}`}>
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
