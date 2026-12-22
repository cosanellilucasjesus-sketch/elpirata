import React, { useState } from 'react';
import { ChevronRight, Volume2, VolumeX } from 'lucide-react';
import { Product } from '../types';
import { OptimizedImage } from './OptimizedImage';
import {
  ResponsiveBannerVideo,
  ResponsiveVideoAspectMap,
} from './ResponsiveBannerVideo';
import { HeroStyleGridCarousel } from './HeroStyleGridCarousel';
import {
  BannerRedirectType,
  resolveBannerDestination,
} from '../utils/bannerLinks';
import { sanitizeHexColor } from '../utils/badgeColors';
import {
  BannerCloudinaryVideoConfig,
  parseBannerVideoSource,
} from '../utils/video';

export interface SecondaryBannerCardData {
  id: string;
  isActive?: boolean;
  eyebrow?: string;
  title: string;
  promoText?: string;
  subtitle?: string;
  ctaText?: string;
  image: string;
  images?: string[];
  carouselEnabled?: boolean;
  carouselIntervalSeconds?: number;
  mediaMode?: 'image' | 'video';
  videoUrl?: string;
  videoLayout?: 'background' | 'thumbnail';
  videoCloudinary?: BannerCloudinaryVideoConfig;
  redirectType?: BannerRedirectType;
  productId?: string;
  linkUrl?: string;
  categoryId?: string;
  bgColor?: string;
  bgColorEnd?: string;
  titleColor?: string;
  accentColor?: string;
  eyebrowColor?: string;
  desktopHeightPx?: number;
  widthPercent?: number;
  aspectPreset?: 'auto' | '16/9' | '4/3' | '3/2' | '21/9' | '1/1' | '3/4';
  colSpan?: number;
  heightWeight?: number;
}

interface SecondaryBannersStackProps {
  banners: SecondaryBannerCardData[];
  products?: Product[];
  onSelectProduct?: (product: Product) => void;
  onSelectCategory?: (categoryId: string) => void;
  onNavigateLink?: (href: string) => void;
  isPreviewMode?: boolean;
  compact?: boolean;
  className?: string;
  layout?: 'stack' | 'row' | 'bento';
  columns?: number;
  gapPx?: number;
  defaultRowHeightPx?: number;
  bentoDefaultColSpan?: number;
  maxItems?: number;
  previewViewport?: 'mobile' | 'desktop';
  disableShading?: boolean;
  noShadow?: boolean;
}

const LG_BENTO_SPAN_MAP: Record<number, string> = {
  2: 'lg:col-span-2',
  3: 'lg:col-span-3',
  4: 'lg:col-span-4',
  5: 'lg:col-span-5',
  6: 'lg:col-span-6',
  7: 'lg:col-span-7',
  8: 'lg:col-span-8',
  9: 'lg:col-span-9',
  10: 'lg:col-span-10',
  11: 'lg:col-span-11',
  12: 'lg:col-span-12',
};

const DESKTOP_BENTO_SPAN_MAP: Record<number, string> = {
  2: 'col-span-2',
  3: 'col-span-3',
  4: 'col-span-4',
  5: 'col-span-5',
  6: 'col-span-6',
  7: 'col-span-7',
  8: 'col-span-8',
  9: 'col-span-9',
  10: 'col-span-10',
  11: 'col-span-11',
  12: 'col-span-12',
};

const ROW_COLS_MAP: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
};

const ROW_COLS_RESPONSIVE_MAP: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
};

export const SecondaryBannersStack: React.FC<SecondaryBannersStackProps> = React.memo(({
  banners,
  products = [],
  onSelectProduct,
  onSelectCategory,
  onNavigateLink,
  isPreviewMode = false,
  compact = false,
  className = '',
  layout = 'stack',
  columns,
  gapPx = 10,
  defaultRowHeightPx,
  bentoDefaultColSpan = 4,
  maxItems = 6,
  previewViewport,
}) => {
  const [failedVideoUrls, setFailedVideoUrls] = useState<Record<string, string>>({});
  const [failedCarouselUrls, setFailedCarouselUrls] = useState<Record<string, string[]>>({});
  const [mutedMap, setMutedMap] = useState<Record<string, boolean>>({});

  const visible = banners.filter((b) => b.isActive !== false).slice(0, maxItems);
  if (visible.length === 0) return null;

  const isRowLayout = layout === 'row';
  const isBentoLayout = layout === 'bento';
  const resolvedRowCols = Math.max(
    1,
    Math.min(4, columns || Math.min(visible.length, 4))
  );
  const resolvedGap = Math.max(0, Math.min(32, Math.round(gapPx)));

  const rowGridColsClass =
    previewViewport === 'desktop'
      ? ROW_COLS_MAP[resolvedRowCols] || 'grid-cols-3'
      : ROW_COLS_RESPONSIVE_MAP[resolvedRowCols] || 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  const containerClass = isBentoLayout
    ? previewViewport === 'desktop'
      ? `contents ${className}`
      : `hidden lg:contents ${className}`
    : isRowLayout
      ? `grid ${rowGridColsClass} items-stretch ${className}`
      : `flex flex-col h-full ${className}`;

  const containerStyle: React.CSSProperties | undefined = isBentoLayout
    ? undefined
    : { gap: `${resolvedGap}px` };

  return (
    <div style={containerStyle} className={containerClass}>
      {visible.map((item, idx) => {
        const itemKey = item.id || `sec-${idx}`;
        const bg1 = sanitizeHexColor(item.bgColor) || '#FFF3A8';
        const bg2 = sanitizeHexColor(item.bgColorEnd) || '#FFE047';
        const rawTitleColor = sanitizeHexColor(item.titleColor) || '#0F172A';
        const rawAccentColor = sanitizeHexColor(item.accentColor) || '#111827';
        const rawEyebrowColor = sanitizeHexColor(item.eyebrowColor) || '#334155';

        const cleanVideoUrl = (item.videoUrl || '').trim();
        const parsedVideo = parseBannerVideoSource(cleanVideoUrl);
        const isVideoMode =
          Boolean(parsedVideo) &&
          failedVideoUrls[itemKey] !== cleanVideoUrl &&
          (item.mediaMode === 'video' ||
            (item.mediaMode !== 'image' && Boolean(cleanVideoUrl)));
        const mediaLayout: 'background' | 'thumbnail' =
          item.videoLayout === 'thumbnail'
            ? 'thumbnail'
            : item.videoLayout === 'background'
              ? 'background'
              : isVideoMode
                ? 'background'
                : 'thumbnail';
        const allCarouselImages = Array.from(
          new Set(
            [
              ...(Array.isArray(item.images) ? item.images : []),
              ...(item.image ? [item.image] : []),
            ]
              .map((src) => (typeof src === 'string' ? src.trim() : ''))
              .filter(Boolean)
          )
        ).slice(0, 4);
        const brokenForItem = failedCarouselUrls[itemKey] || [];
        const resolvedCarouselImages = allCarouselImages.filter(
          (src) => !brokenForItem.includes(src)
        );
        const primaryImage = resolvedCarouselImages[0] || allCarouselImages[0] || '';
        const isCarouselMode =
          !isVideoMode &&
          item.carouselEnabled === true &&
          resolvedCarouselImages.length > 1;
        const carouselStepSec =
          typeof item.carouselIntervalSeconds === 'number' &&
          Number.isFinite(item.carouselIntervalSeconds)
            ? Math.max(2, Math.min(10, Math.round(item.carouselIntervalSeconds * 10) / 10))
            : 3.5;
        const markCarouselImageFailed = (src: string) => {
          setFailedCarouselUrls((prev) => {
            const existing = prev[itemKey] || [];
            if (existing.includes(src)) return prev;
            return { ...prev, [itemKey]: [...existing, src] };
          });
        };

        const hasFullBgMedia =
          mediaLayout === 'background' && (isVideoMode || Boolean(primaryImage));
        const isMuted = mutedMap[itemKey] !== false;

        const titleColor = rawTitleColor;
        const accentColor = rawAccentColor;
        const eyebrowColor = rawEyebrowColor;

        const dest = resolveBannerDestination(products, {
          redirectType: item.redirectType,
          productId: item.productId,
          linkUrl: item.linkUrl,
          categoryId: item.categoryId,
          image: primaryImage,
          title: item.title,
          matchByImage: false,
        });

        const isExternal =
          dest?.type === 'link' && dest.kind === 'external';

        const handleCardClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
          if (isPreviewMode || !dest) {
            e.preventDefault();
            return;
          }
          if (dest.type === 'link' && dest.kind === 'external') {
            return;
          }
          e.preventDefault();
          if (dest.type === 'product') {
            if (onSelectProduct) {
              onSelectProduct(dest.product);
            } else if (onNavigateLink) {
              onNavigateLink(dest.href);
            }
            return;
          }
          if (dest.type === 'category' && onSelectCategory) {
            onSelectCategory(dest.categoryId);
            return;
          }
          onNavigateLink?.(dest.href);
        };

        const customHeight =
          typeof item.desktopHeightPx === 'number' && Number.isFinite(item.desktopHeightPx)
            ? Math.max(72, Math.min(380, Math.round(item.desktopHeightPx)))
            : undefined;
        const customWidthPct =
          typeof item.widthPercent === 'number' &&
          Number.isFinite(item.widthPercent) &&
          item.widthPercent < 100
            ? Math.max(40, Math.min(100, Math.round(item.widthPercent)))
            : undefined;
        const hasAspect = Boolean(item.aspectPreset && item.aspectPreset !== 'auto');
        const heightWeight =
          typeof item.heightWeight === 'number' && Number.isFinite(item.heightWeight)
            ? Math.max(0.5, Math.min(3, item.heightWeight))
            : 1;

        const rowSpanCount =
          isRowLayout && typeof item.colSpan === 'number' && item.colSpan > 1
            ? Math.max(1, Math.min(resolvedRowCols, Math.round(item.colSpan)))
            : undefined;

        const bentoCols =
          typeof item.colSpan === 'number' && item.colSpan > 1
            ? Math.max(2, Math.min(12, Math.round(item.colSpan)))
            : Math.max(2, Math.min(12, bentoDefaultColSpan));

        const bentoSpanClass = isBentoLayout
          ? previewViewport === 'desktop'
            ? DESKTOP_BENTO_SPAN_MAP[bentoCols] || 'col-span-4'
            : LG_BENTO_SPAN_MAP[bentoCols] || 'lg:col-span-4'
          : '';

        const cardResponsiveAspectRatios: ResponsiveVideoAspectMap =
          mediaLayout === 'thumbnail'
            ? { mobile: '1/1', tablet: '1/1', desktop: '1/1' }
            : hasAspect && item.aspectPreset
              ? {
                  mobile: item.aspectPreset === '21/9' ? '16/9' : item.aspectPreset,
                  tablet: item.aspectPreset,
                  desktop: item.aspectPreset,
                }
              : isRowLayout || isBentoLayout
                ? { mobile: '16/9', tablet: '16/9', desktop: '16/9' }
                : { mobile: '16/9', tablet: '21/9', desktop: '21/9' };

        const cardStyle: React.CSSProperties = {
          backgroundImage: `linear-gradient(135deg, ${bg1} 0%, ${bg2} 100%)`,
          ...(isBentoLayout
            ? {
                ...(customHeight
                  ? { height: `${customHeight}px` }
                  : hasAspect
                    ? { aspectRatio: item.aspectPreset }
                    : defaultRowHeightPx
                      ? { minHeight: `${defaultRowHeightPx}px` }
                      : { minHeight: '110px' }),
                ...(customWidthPct
                  ? { width: `${customWidthPct}%`, marginLeft: 'auto', marginRight: 'auto' }
                  : {}),
              }
            : isRowLayout
              ? {
                  ...(rowSpanCount
                    ? { gridColumn: `span ${rowSpanCount} / span ${rowSpanCount}` }
                    : {}),
                  ...(customHeight
                    ? { height: `${customHeight}px` }
                    : hasAspect
                      ? { aspectRatio: item.aspectPreset }
                      : defaultRowHeightPx
                        ? { height: `${defaultRowHeightPx}px` }
                        : { minHeight: '108px' }),
                  ...(customWidthPct
                    ? { width: `${customWidthPct}%`, marginLeft: 'auto', marginRight: 'auto' }
                    : {}),
                }
              : {
                  ...(customHeight
                    ? { flex: '0 0 auto', height: `${customHeight}px` }
                    : hasAspect
                      ? { flex: '0 0 auto', aspectRatio: item.aspectPreset }
                      : { flex: `${heightWeight} 1 0%`, minHeight: '88px' }),
                  ...(customWidthPct
                    ? { width: `${customWidthPct}%`, marginLeft: 'auto', marginRight: 'auto' }
                    : {}),
                }),
        };

        const renderVideoElement = (wrapperClassName: string, showMuteBtn: boolean) => {
          if (!parsedVideo) return null;
          if (parsedVideo.type === 'iframe') {
            return (
              <div className={wrapperClassName}>
                <iframe
                  key={parsedVideo.src}
                  src={parsedVideo.src}
                  title={item.title || `Video ${idx + 1}`}
                  loading="lazy"
                  allow="autoplay; encrypted-media; picture-in-picture"
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full aspect-video min-h-full border-0 pointer-events-none scale-[1.14]"
                />
              </div>
            );
          }

          return (
            <div className={wrapperClassName}>
              <ResponsiveBannerVideo
                src={cleanVideoUrl || parsedVideo.src}
                poster={primaryImage || undefined}
                title={item.title || `Promo video ${idx + 1}`}
                aspectRatio={cardResponsiveAspectRatios.desktop}
                responsiveAspectRatios={cardResponsiveAspectRatios}
                cloudinaryConfig={item.videoCloudinary}
                previewViewport={previewViewport}
                fillContainer
                className="w-full h-full object-cover"
                autoPlay
                muted={isMuted}
                loop
                preload="metadata"
                onError={() =>
                  setFailedVideoUrls((prev) => ({
                    ...prev,
                    [itemKey]: cleanVideoUrl,
                  }))
                }
              />
              {showMuteBtn && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setMutedMap((prev) => ({
                      ...prev,
                      [itemKey]: !(prev[itemKey] !== false),
                    }));
                  }}
                  aria-label={isMuted ? 'Activar sonido' : 'Silenciar video'}
                  className="pointer-events-auto absolute bottom-2 right-2 z-20 w-6 h-6 rounded-full glass-btn-overlay flex items-center justify-center cursor-pointer"
                >
                  {isMuted ? (
                    <VolumeX className="w-3 h-3" />
                  ) : (
                    <Volume2 className="w-3 h-3" />
                  )}
                </button>
              )}
            </div>
          );
        };

        const inner = (
          <>
            {hasFullBgMedia && (
              <>
                {isVideoMode ? (
                  renderVideoElement(
                    'absolute inset-0 w-full h-full overflow-hidden bg-transparent pointer-events-none select-none z-0',
                    true
                  )
                ) : isCarouselMode ? (
                  <HeroStyleGridCarousel
                    images={resolvedCarouselImages}
                    intervalSeconds={carouselStepSec}
                    interactive={!isPreviewMode}
                    className="absolute inset-0 w-full h-full bg-transparent select-none z-0"
                    renderImage={({ src: imgSrc, realIndex: imgIdx, isClone, loading, decoding, fetchPriority }) => (
                      <OptimizedImage
                        src={imgSrc}
                        alt={isClone ? '' : item.title || `Promo ${idx + 1} (${imgIdx + 1})`}
                        imageVariant="card"
                        cloudinaryConfig={item.videoCloudinary}
                        responsiveAspectRatios={cardResponsiveAspectRatios}
                        previewViewport={previewViewport}
                        loading={loading}
                        decoding={decoding}
                        fetchPriority={fetchPriority}
                        onError={isClone ? undefined : () => markCarouselImageFailed(imgSrc)}
                        className="w-full h-full object-cover pointer-events-none"
                      />
                    )}
                  />
                ) : (
                  <div className="absolute inset-0 w-full h-full overflow-hidden bg-transparent pointer-events-none select-none z-0 flex items-center justify-center">
                    <OptimizedImage
                      src={primaryImage}
                      alt={item.title || `Promo ${idx + 1}`}
                      imageVariant="card"
                      cloudinaryConfig={item.videoCloudinary}
                      responsiveAspectRatios={cardResponsiveAspectRatios}
                      previewViewport={previewViewport}
                      loading="eager"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </>
            )}

            <div
              className={`relative z-10 flex-1 min-w-0 flex flex-col justify-between ${
                compact ? 'py-2 pl-3 pr-1.5' : 'py-2.5 pl-3.5 pr-1.5'
              } ${hasFullBgMedia ? 'pr-8' : ''} ${
                hasFullBgMedia && isCarouselMode ? 'pointer-events-none' : ''
              }`}
            >
              <div className="space-y-0.5">
                {Boolean(item.title?.trim()) && (
                  <h3
                    style={{ color: titleColor }}
                    className={`${
                      compact
                        ? 'text-[12.5px] leading-[1.15]'
                        : 'text-[13.5px] xl:text-[14.5px] leading-[1.14]'
                    } font-extrabold tracking-tight line-clamp-2`}
                  >
                    {item.title}
                  </h3>
                )}
                {item.subtitle && item.subtitle.trim() && (
                  <p
                    style={{ color: eyebrowColor }}
                    className="text-[10px] font-semibold truncate opacity-90"
                  >
                    {item.subtitle}
                  </p>
                )}
              </div>

              <div className="flex items-end justify-between gap-1.5 pt-1">
                <div className="min-w-0">
                  {item.eyebrow && item.eyebrow.trim() && (
                    <span
                      style={{ color: eyebrowColor }}
                      className="block text-[9px] font-extrabold uppercase tracking-wider leading-none mb-0.5"
                    >
                      {item.eyebrow}
                    </span>
                  )}
                  {item.promoText && item.promoText.trim() ? (
                    <span
                      style={{ color: accentColor }}
                      className={`block ${
                        compact ? 'text-[15px]' : 'text-[16px] xl:text-[18px]'
                      } font-black tracking-tight leading-none tabular-nums`}
                    >
                      {item.promoText}
                    </span>
                  ) : item.ctaText?.trim() ? (
                    <span
                      style={{ color: accentColor }}
                      className="inline-flex items-center gap-0.5 text-[11px] font-extrabold leading-none"
                    >
                      <span>{item.ctaText}</span>
                      <ChevronRight className="w-3 h-3" />
                    </span>
                  ) : null}
                </div>

                {item.promoText?.trim() && item.ctaText?.trim() && (
                  <span
                    style={{ color: accentColor }}
                    className="hidden xl:inline-flex items-center gap-0.5 text-[10px] font-bold opacity-90 group-hover/sec:opacity-100 group-hover/sec:translate-x-0.5 transition-all shrink-0"
                  >
                    <span>{item.ctaText}</span>
                    <ChevronRight className="w-3 h-3" />
                  </span>
                )}
              </div>
            </div>

            {!hasFullBgMedia && (isVideoMode || Boolean(primaryImage)) && (
              <div
                className={`relative z-10 ${
                  compact ? 'w-[76px]' : 'w-[86px] xl:w-[100px]'
                } shrink-0 self-stretch flex items-center justify-center p-1.5`}
              >
                <div className="relative w-full h-full max-h-[84px] rounded-xl bg-transparent border border-black/5 overflow-hidden flex items-center justify-center">
                  {isVideoMode ? (
                    renderVideoElement(
                      'relative w-full h-full overflow-hidden bg-transparent select-none',
                      true
                    )
                  ) : isCarouselMode ? (
                    <HeroStyleGridCarousel
                      images={resolvedCarouselImages}
                      intervalSeconds={carouselStepSec}
                      interactive={!isPreviewMode}
                      className="relative w-full h-full"
                      renderImage={({ src: imgSrc, realIndex: imgIdx, isClone, loading, decoding, fetchPriority }) => (
                        <OptimizedImage
                          src={imgSrc}
                          alt={isClone ? '' : item.title || `Promo ${idx + 1} (${imgIdx + 1})`}
                          imageVariant="thumb"
                          cloudinaryConfig={item.videoCloudinary}
                          responsiveAspectRatios={cardResponsiveAspectRatios}
                          previewViewport={previewViewport}
                          loading={loading}
                          decoding={decoding}
                          fetchPriority={fetchPriority}
                          onError={isClone ? undefined : () => markCarouselImageFailed(imgSrc)}
                          className="w-full h-full object-cover pointer-events-none"
                        />
                      )}
                    />
                  ) : (
                    <OptimizedImage
                      src={primaryImage}
                      alt={item.title || `Promo ${idx + 1}`}
                      imageVariant="thumb"
                      cloudinaryConfig={item.videoCloudinary}
                      responsiveAspectRatios={cardResponsiveAspectRatios}
                      previewViewport={previewViewport}
                      loading="eager"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              </div>
            )}
          </>
        );

        const cardClass =
          `group/sec relative rounded-[18px] border border-black/10 dark:border-white/15 hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex items-stretch text-left ${bentoSpanClass}`;

        if (dest) {
          return (
            <a
              key={item.id || idx}
              href={dest.href}
              data-swipe-slide={isCarouselMode ? 'true' : undefined}
              style={cardStyle}
              onClick={handleCardClick}
              {...(isExternal && !isPreviewMode
                ? { target: '_blank', rel: 'noopener noreferrer' }
                : {})}
              className={`${cardClass} ${
                isPreviewMode ? 'cursor-default' : 'cursor-pointer'
              }`}
            >
              {inner}
            </a>
          );
        }

        return (
          <div key={item.id || idx} style={cardStyle} className={cardClass}>
            {inner}
          </div>
        );
      })}
    </div>
  );
});
