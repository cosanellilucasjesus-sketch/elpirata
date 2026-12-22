import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  LayoutGrid,
  Monitor,
  Palette,
  Plus,
  RotateCcw,
  Sliders,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DEFAULT_HERO_SECONDARY_BANNERS,
  HERO_ASPECT_OPTIONS,
  HERO_DESKTOP_LAYOUT_OPTIONS,
  HERO_DESKTOP_SPLIT_OPTIONS,
  HERO_SECONDARY_ASPECT_OPTIONS,
  HERO_WIDTH_OPTIONS,
  HeroAspectPreset,
  HeroBannerSettings,
  HeroBannerStyleConfig,
  HeroDesktopGridLayout,
  HeroDesktopSplitPreset,
  HeroSecondaryAspectPreset,
  HeroSecondaryBannerConfig,
  HeroSlideConfig,
} from '../../../config/heroBannerConfig';
import { PromoGridBlock } from '../../PromoBannerGrid';
import { CategoryItem, Product } from '../../../types';
import {
  TransferableBannerData,
  fromHeroSecondary,
} from '../../../utils/bannerTransfer';
import {
  BannerTransferControls,
  BannerTransferDestination,
} from '../BannerTransferControls';
import { ColorAlphaPicker } from '../ColorAlphaPicker';
import { CloudinaryVideoControls } from '../CloudinaryVideoControls';
import {
  extractProductIdFromLink,
  inferBannerRedirectType,
} from '../../../utils/bannerLinks';
import {
  HeroDraftUpdater,
  QuickImagePoolEntry,
  SwitchToggle,
} from './BannerStudioShared';
import { BannerRedirectSelector } from './BannerRedirectSelector';
import { SecondaryCarouselControls } from './SecondaryCarouselControls';

interface HeroGridAndSecondariesPanelProps {
  embedded: boolean;
  heroDraft: HeroBannerSettings;
  setHeroDraft: HeroDraftUpdater;
  selectedHeroIdx: number;
  activeSlide: HeroSlideConfig | undefined;
  currentHeroStyle: HeroBannerStyleConfig;
  heroSecondaryList: HeroSecondaryBannerConfig[];
  selectedSecondaryIdx: number;
  setSelectedSecondaryIdx: React.Dispatch<React.SetStateAction<number>>;
  activeSecondaryBanner: HeroSecondaryBannerConfig | undefined;
  inspectedPcSlot: 'hero' | number;
  setInspectedPcSlot: React.Dispatch<React.SetStateAction<'hero' | number>>;
  heroVideoUploadProgress: number | null;
  heroMobileVideoUploadProgress: number | null;
  heroSecondaryVideoUploadProgress: number | null;
  quickImagePool: QuickImagePoolEntry[];
  categories: CategoryItem[];
  selectableCategories: CategoryItem[];
  products: Product[];
  promoBlocks: PromoGridBlock[];
  updateHeroStyle: (patch: Partial<HeroBannerStyleConfig>) => void;
  updateSlide: (index: number, patch: Partial<HeroSlideConfig>) => void;
  updateHeroSecondary: (
    index: number,
    patch: Partial<HeroSecondaryBannerConfig>
  ) => void;
  handleAddHeroSlide: () => void;
  handleAddHeroSecondary: () => void;
  handleMoveHeroSecondary: (index: number, dir: -1 | 1) => void;
  handleJumpHeroSecondary: (index: number, targetIndex: number) => void;
  handleRemoveHeroSecondary: (index: number) => void;
  handleSwapPrimaryAndSecondary: (secIdx: number) => void;
  onTriggerHeroVideoUpload: () => void;
  onTriggerHeroMobileVideoUpload: () => void;
  onTriggerHeroImageUpload: () => void;
  onTriggerHeroMobileImageUpload: () => void;
  onTriggerSecondaryImageUpload: (idx: number) => void;
  onTriggerSecondaryVideoUpload: (idx: number) => void;
  onOpenHeroPreviewModal: () => void;
  transferBannerToDestination: (
    sourceData: TransferableBannerData,
    destination: BannerTransferDestination,
    mode: 'move' | 'copy',
    onRemoveSource?: () => void
  ) => void;
  showToast: (msg: string) => void;
  secondarySectionTitle?: string;
  secondaryEmptyText?: string;
  transferSectionKey?: string;
}

export const HeroGridAndSecondariesPanel: React.FC<HeroGridAndSecondariesPanelProps> = ({
  embedded,
  heroDraft,
  setHeroDraft,
  selectedHeroIdx,
  activeSlide,
  currentHeroStyle,
  heroSecondaryList,
  selectedSecondaryIdx,
  setSelectedSecondaryIdx,
  activeSecondaryBanner,
  inspectedPcSlot,
  setInspectedPcSlot,
  heroVideoUploadProgress,
  heroMobileVideoUploadProgress,
  heroSecondaryVideoUploadProgress,
  quickImagePool,
  categories,
  selectableCategories,
  products,
  promoBlocks,
  updateHeroStyle,
  updateSlide,
  updateHeroSecondary,
  handleAddHeroSlide,
  handleAddHeroSecondary,
  handleMoveHeroSecondary,
  handleJumpHeroSecondary,
  handleRemoveHeroSecondary,
  handleSwapPrimaryAndSecondary,
  onTriggerHeroVideoUpload,
  onTriggerHeroMobileVideoUpload,
  onTriggerHeroImageUpload,
  onTriggerHeroMobileImageUpload,
  onTriggerSecondaryImageUpload,
  onTriggerSecondaryVideoUpload,
  onOpenHeroPreviewModal,
  transferBannerToDestination,
  showToast,
  secondarySectionTitle = 'Composición PC (4 Bloques) · Banners Secundarios de Portada',
  secondaryEmptyText = 'No hay banners secundarios configurados en Portada.',
  transferSectionKey = 'hero-secondary',
}) => {
  const pcLayout: HeroDesktopGridLayout =
    currentHeroStyle.desktopGridLayout || 'hero-left';
  const pcSplit: HeroDesktopSplitPreset =
    currentHeroStyle.desktopSplitPreset || '8-4';
  const pcHeroCols =
    pcSplit === '9-3'
      ? 9
      : pcSplit === '7-5'
        ? 7
        : pcSplit === '6-6'
          ? 6
          : pcSplit === 'custom'
            ? Math.max(4, Math.min(10, currentHeroStyle.desktopHeroColSpan ?? 8))
            : 8;
  const pcGridGap = currentHeroStyle.desktopGridGapPx ?? 14;
  const isSplitOrBento =
    pcLayout === 'hero-left' ||
    pcLayout === 'hero-right' ||
    pcLayout === 'bento-split';
  const isStackedRow = pcLayout === 'hero-top' || pcLayout === 'hero-bottom';
  const inspectedSecIdx =
    typeof inspectedPcSlot === 'number' &&
    inspectedPcSlot >= 0 &&
    inspectedPcSlot < heroSecondaryList.length
      ? inspectedPcSlot
      : null;
  const inspectedSec =
    inspectedSecIdx !== null ? heroSecondaryList[inspectedSecIdx] : null;
  const visibleSecCount = heroSecondaryList.filter(
    (b) => b.isActive !== false
  ).length;

  const renderSecondarySlotCard = (
    sec: HeroSecondaryBannerConfig,
    idx: number
  ) => {
    const isSel = inspectedSecIdx === idx;
    const isAct = sec.isActive !== false;
    const isVisibleInPc =
      isAct &&
      heroDraft.showSecondaryBanners !== false &&
      pcLayout !== 'hero-only' &&
      idx < 6;
    return (
      <div
        key={sec.id || idx}
        className={`rounded-xl border p-2 transition-all flex flex-col justify-between gap-2 ${
          isSel
            ? 'border-[#0EA5E9] bg-sky-50/90 dark:bg-sky-950/55 ring-1 ring-[#0EA5E9]/40'
            : 'border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-600'
        } ${!isAct ? 'opacity-55' : ''}`}
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            setInspectedPcSlot(idx);
            setSelectedSecondaryIdx(idx);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setInspectedPcSlot(idx);
              setSelectedSecondaryIdx(idx);
            }
          }}
          className="flex items-center gap-2 text-left cursor-pointer min-w-0"
        >
          <div className="relative w-11 h-9 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-900 shrink-0">
            {(() => {
              const secImages = Array.from(
                new Set(
                  [
                    ...(Array.isArray(sec.images) ? sec.images : []),
                    ...(sec.image ? [sec.image] : []),
                  ]
                    .map((u) => (typeof u === 'string' ? u.trim() : ''))
                    .filter(Boolean)
                )
              ).slice(0, 4);
              const showSecCarousel =
                sec.mediaMode !== 'video' &&
                sec.carouselEnabled === true &&
                secImages.length > 1;
              if (showSecCarousel) {
                const countClass =
                  secImages.length >= 4
                    ? 'css-grid-carousel-n4'
                    : secImages.length === 3
                      ? 'css-grid-carousel-n3'
                      : 'css-grid-carousel-n2';
                const stepSec =
                  typeof sec.carouselIntervalSeconds === 'number' &&
                  Number.isFinite(sec.carouselIntervalSeconds)
                    ? Math.max(2, Math.min(10, Math.round(sec.carouselIntervalSeconds * 10) / 10))
                    : 3.5;
                const totalDur = Number((stepSec * secImages.length).toFixed(2));
                return (
                  <div className={`css-grid-carousel ${countClass} relative w-full h-full`}>
                    <div
                      className="css-grid-carousel-track"
                      style={{ animationDuration: `${totalDur}s` }}
                    >
                      {secImages.map((src, sIdx) => (
                        <div
                          key={`slot-car-${idx}-${sIdx}-${src.slice(-10)}`}
                          style={{
                            animationDuration: `${totalDur}s`,
                            animationDelay: `${sIdx === 0 ? 0 : Number((-(secImages.length - sIdx) * stepSec).toFixed(2))}s`,
                          }}
                          className="css-grid-carousel-slide"
                        >
                          <img
                            src={src}
                            alt={`${sec.title || `Secundario #${idx + 1}`} (${sIdx + 1})`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ))}
                      <div
                        key={`slot-car-${idx}-clone`}
                        aria-hidden="true"
                        className="css-grid-carousel-slide css-grid-carousel-clone"
                      >
                        <img
                          src={secImages[0]}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  </div>
                );
              }
              if (sec.image) {
                return (
                  <img
                    src={sec.image}
                    alt={sec.title}
                    className="w-full h-full object-cover"
                  />
                );
              }
              return (
                <div className="w-full h-full flex items-center justify-center text-slate-400">
                  {sec.mediaMode === 'video' ? (
                    <Film className="w-3.5 h-3.5 text-violet-400" />
                  ) : (
                    <ImageIcon className="w-3.5 h-3.5" />
                  )}
                </div>
              );
            })()}
            <span className="absolute top-0.5 left-0.5 z-10 px-1 rounded bg-slate-950/75 text-white text-[8.5px] font-black tabular-nums">
              #{idx + 1}
            </span>
            {sec.mediaMode === 'video' && sec.videoUrl?.trim() ? (
              <span className="absolute bottom-0.5 right-0.5 z-10 px-1 rounded bg-violet-600/90 text-white text-[7.5px] font-black">
                VID
              </span>
            ) : sec.carouselEnabled &&
              Array.isArray(sec.images) &&
              sec.images.filter(Boolean).length > 1 ? (
              <span className="absolute bottom-0.5 right-0.5 z-10 px-1 rounded bg-sky-600/90 text-white text-[7.5px] font-black tabular-nums">
                {Math.min(4, sec.images.filter(Boolean).length)}F
              </span>
            ) : null}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                {sec.title || `Secundario #${idx + 1}`}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1 text-[9.5px] text-slate-500 dark:text-slate-400 tabular-nums">
              <span>{sec.desktopHeightPx ? `${sec.desktopHeightPx}px` : 'Alto auto'}</span>
              <span>·</span>
              <span>{sec.widthPercent ? `${sec.widthPercent}%` : '100%'}</span>
              {sec.aspectPreset && sec.aspectPreset !== 'auto' && (
                <>
                  <span>·</span>
                  <span className="text-[#0EA5E9] font-bold">{sec.aspectPreset}</span>
                </>
              )}
              {!isVisibleInPc && (
                <span className="text-amber-500 font-semibold">· Oculto</span>
              )}
            </div>
          </div>
        </div>

        {/* Selector multimedia independiente por espacio */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-slate-200/70 dark:border-slate-700/70">
          <div
            className="inline-flex rounded-md bg-slate-900 p-0.5 border border-slate-700 shrink-0"
            role="group"
            aria-label={`Selector multimedia Secundario #${idx + 1}`}
          >
            <button
              type="button"
              onClick={() => {
                setInspectedPcSlot(idx);
                setSelectedSecondaryIdx(idx);
                updateHeroSecondary(idx, { mediaMode: 'image' });
              }}
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9.5px] font-bold whitespace-nowrap cursor-pointer ${
                sec.mediaMode !== 'video'
                  ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                  : 'text-slate-300 hover:text-[#4BA2B6]'
              }`}
            >
              <ImageIcon className="w-2.5 h-2.5 shrink-0" />
              <span>Imagen</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setInspectedPcSlot(idx);
                setSelectedSecondaryIdx(idx);
                updateHeroSecondary(idx, { mediaMode: 'video' });
              }}
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9.5px] font-bold whitespace-nowrap cursor-pointer ${
                sec.mediaMode === 'video'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Film className="w-2.5 h-2.5 shrink-0" />
              <span>Video</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1 pt-1 border-t border-slate-200/70 dark:border-slate-700/70">
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => {
                handleMoveHeroSecondary(idx, -1);
                setInspectedPcSlot(idx - 1);
              }}
              title="Mover espacio antes"
              className="p-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
            >
              <ArrowLeft className="w-3 h-3" />
            </button>
            <button
              type="button"
              disabled={idx === heroSecondaryList.length - 1}
              onClick={() => {
                handleMoveHeroSecondary(idx, 1);
                setInspectedPcSlot(idx + 1);
              }}
              title="Mover espacio después"
              className="p-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
            >
              <ArrowRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => handleSwapPrimaryAndSecondary(idx)}
              title="Reubicar al espacio Principal (intercambiar con Hero)"
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300 text-[9.5px] font-bold whitespace-nowrap cursor-pointer"
            >
              <ArrowLeftRight className="w-2.5 h-2.5" />
              <span>Al Hero</span>
            </button>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => updateHeroSecondary(idx, { isActive: !isAct })}
              title={isAct ? 'Ocultar en PC' : 'Mostrar en PC'}
              className={`p-1 rounded border cursor-pointer ${
                isAct
                  ? 'border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/40'
                  : 'border-slate-300 dark:border-slate-700 text-slate-400'
              }`}
            >
              {isAct ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            </button>
            <button
              type="button"
              onClick={() => {
                handleRemoveHeroSecondary(idx);
                setInspectedPcSlot('hero');
              }}
              title="Eliminar espacio"
              className="p-1 rounded border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={embedded ? 'space-y-3 text-xs' : 'space-y-5 text-xs'}>
      {/* Interactive PC Grid Layout Builder + Independent Slot Dimensions */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Monitor className="w-4 h-4 text-[#0EA5E9]" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Constructor Flexible de Cuadrícula PC (Tiempo Real)
              </h3>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Reubicá espacios, cargá imagen o video independiente en los 4 bloques y ajustá medidas en escritorio sin afectar la vista móvil.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenHeroPreviewModal}
              className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300 text-[11px] font-bold whitespace-nowrap cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Vista Previa PC</span>
            </button>
            <button
              type="button"
              onClick={handleAddHeroSecondary}
              className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-[11px] font-bold whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar bloque</span>
            </button>
            <button
              type="button"
              onClick={() => {
                updateHeroStyle({
                  desktopGridLayout: 'hero-left',
                  desktopSplitPreset: '8-4',
                  desktopHeroColSpan: undefined,
                  desktopGridGapPx: undefined,
                  desktopSecondaryColumns: undefined,
                  desktopSecondaryHeightPx: undefined,
                  desktopHeroWidthPct: undefined,
                });
                showToast('Distribución de cuadrícula PC restablecida');
              }}
              className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-semibold whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Cuadrícula clásica</span>
            </button>
          </div>
        </div>

        {/* 1. Grid Distribution Selector */}
        <div className="space-y-2">
          <span className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            1. Distribución y ubicación de espacios en PC
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {HERO_DESKTOP_LAYOUT_OPTIONS.map((opt) => {
              const selected = pcLayout === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    updateHeroStyle({
                      desktopGridLayout: opt.id,
                    });
                    if (
                      opt.id !== 'hero-only' &&
                      heroDraft.showSecondaryBanners === false
                    ) {
                      setHeroDraft((prev) => ({
                        ...prev,
                        showSecondaryBanners: true,
                      }));
                    }
                    showToast(`Distribución PC: ${opt.label}`);
                  }}
                  className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-[#4BA2B6] bg-sky-50/90 dark:bg-sky-950/55 text-[#0284C7] dark:text-sky-300 ring-1 ring-[#0EA5E9]/40'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="h-8 w-full rounded-md bg-slate-200/80 dark:bg-slate-900 border border-slate-300/70 dark:border-slate-700 p-1 mb-1.5 flex gap-0.5">
                    {opt.id === 'hero-left' && (
                      <>
                        <span className="w-2/3 h-full rounded-xs bg-[#0EA5E9]" />
                        <span className="w-1/3 h-full flex flex-col gap-0.5">
                          <span className="flex-1 rounded-xs bg-amber-400" />
                          <span className="flex-1 rounded-xs bg-amber-400" />
                        </span>
                      </>
                    )}
                    {opt.id === 'hero-right' && (
                      <>
                        <span className="w-1/3 h-full flex flex-col gap-0.5">
                          <span className="flex-1 rounded-xs bg-amber-400" />
                          <span className="flex-1 rounded-xs bg-amber-400" />
                        </span>
                        <span className="w-2/3 h-full rounded-xs bg-[#0EA5E9]" />
                      </>
                    )}
                    {opt.id === 'hero-top' && (
                      <span className="w-full h-full flex flex-col gap-0.5">
                        <span className="h-3/5 w-full rounded-xs bg-[#0EA5E9]" />
                        <span className="h-2/5 w-full grid grid-cols-3 gap-0.5">
                          <span className="rounded-xs bg-amber-400" />
                          <span className="rounded-xs bg-amber-400" />
                          <span className="rounded-xs bg-amber-400" />
                        </span>
                      </span>
                    )}
                    {opt.id === 'hero-bottom' && (
                      <span className="w-full h-full flex flex-col gap-0.5">
                        <span className="h-2/5 w-full grid grid-cols-3 gap-0.5">
                          <span className="rounded-xs bg-amber-400" />
                          <span className="rounded-xs bg-amber-400" />
                          <span className="rounded-xs bg-amber-400" />
                        </span>
                        <span className="h-3/5 w-full rounded-xs bg-[#0EA5E9]" />
                      </span>
                    )}
                    {opt.id === 'bento-split' && (
                      <span className="w-full h-full grid grid-cols-3 gap-0.5">
                        <span className="col-span-2 rounded-xs bg-[#0EA5E9]" />
                        <span className="rounded-xs bg-amber-400" />
                        <span className="rounded-xs bg-amber-400" />
                        <span className="col-span-2 rounded-xs bg-amber-400/80" />
                      </span>
                    )}
                    {opt.id === 'hero-only' && (
                      <span className="w-full h-full rounded-xs bg-[#0EA5E9]" />
                    )}
                  </div>
                  <span className="block text-[10.5px] font-bold leading-tight truncate">
                    {opt.label}
                  </span>
                  <span className="block text-[9.5px] opacity-75 truncate">
                    {opt.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Split Ratio, Row Columns & Gap Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
          {isSplitOrBento ? (
            <div className="space-y-1.5">
              <span className="block text-[10.5px] font-bold text-slate-700 dark:text-slate-200">
                Proporción Principal / Secundarios ({pcHeroCols} / {12 - pcHeroCols} cols)
              </span>
              <div className="flex flex-wrap gap-1">
                {HERO_DESKTOP_SPLIT_OPTIONS.map((sp) => {
                  const selected = pcSplit === sp.id;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() =>
                        updateHeroStyle({
                          desktopSplitPreset: sp.id,
                          ...(sp.id !== 'custom'
                            ? { desktopHeroColSpan: sp.heroCols }
                            : {}),
                        })
                      }
                      className={`px-2 py-1 rounded-md border text-[10px] font-bold cursor-pointer ${
                        selected
                          ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {sp.label}
                    </button>
                  );
                })}
              </div>
              <input
                type="range"
                min={4}
                max={10}
                step={1}
                value={pcHeroCols}
                onChange={(e) =>
                  updateHeroStyle({
                    desktopSplitPreset: 'custom',
                    desktopHeroColSpan: Number(e.target.value),
                  })
                }
                aria-label="Columnas del Banner Principal en PC"
                className="w-full h-1.5 accent-[#0EA5E9] cursor-pointer"
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  Ancho del Principal en PC:
                </span>
                <span className="font-bold text-[#0EA5E9] tabular-nums">
                  {currentHeroStyle.desktopHeroWidthPct ?? 100}%
                </span>
              </div>
              <input
                type="range"
                min={40}
                max={100}
                step={2}
                value={currentHeroStyle.desktopHeroWidthPct ?? 100}
                onChange={(e) =>
                  updateHeroStyle({
                    desktopHeroWidthPct: Number(e.target.value),
                  })
                }
                aria-label="Porcentaje de ancho del banner principal en PC"
                className="w-full h-1.5 accent-[#0EA5E9] cursor-pointer"
              />
              <span className="block text-[9.5px] text-slate-500 dark:text-slate-400">
                Centra el bloque principal entre 40% y 100% del contenedor.
              </span>
            </div>
          )}

          {isStackedRow ? (
            <div className="space-y-1.5">
              <span className="block text-[10.5px] font-bold text-slate-700 dark:text-slate-200">
                Columnas de la fila secundaria
              </span>
              <div className="grid grid-cols-5 gap-1">
                {([undefined, 1, 2, 3, 4] as const).map((colOpt) => {
                  const selected = currentHeroStyle.desktopSecondaryColumns === colOpt;
                  return (
                    <button
                      key={String(colOpt ?? 'auto')}
                      type="button"
                      onClick={() =>
                        updateHeroStyle({
                          desktopSecondaryColumns: colOpt,
                        })
                      }
                      className={`py-1 rounded-md border text-[10px] font-bold cursor-pointer ${
                        selected
                          ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {colOpt ? `${colOpt}c` : 'Auto'}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <span className="block text-[10.5px] font-bold text-slate-700 dark:text-slate-200">
                Bloques secundarios activos ({visibleSecCount})
              </span>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Se muestran hasta 6 secundarios activos. Hacé clic en cualquier tarjeta debajo para ajustar su ancho y alto individual.
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="font-bold text-slate-700 dark:text-slate-200">
                Separación de cuadrícula (Gap):
              </span>
              <span className="font-bold text-[#0EA5E9] tabular-nums">
                {pcGridGap} px
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={32}
              step={2}
              value={pcGridGap}
              onChange={(e) =>
                updateHeroStyle({ desktopGridGapPx: Number(e.target.value) })
              }
              aria-label="Separación entre bloques de la cuadrícula PC"
              className="w-full h-1.5 accent-[#0EA5E9] cursor-pointer"
            />
          </div>
        </div>

        {/* 2b. Grid Background Color & Transparency Selector */}
        {(() => {
          const defaultHeroGridPct =
            heroDraft.isActive === false && heroDraft.inactiveMode !== 'hidden'
              ? 80
              : 0;
          const heroGridOpacityPct =
            typeof currentHeroStyle.gridBgOpacity === 'number'
              ? Math.round(currentHeroStyle.gridBgOpacity * 100)
              : currentHeroStyle.gridBgColor || currentHeroStyle.gridBgColorEnd
                ? 100
                : defaultHeroGridPct;
          const hasHeroGridSurfaceCustomization = Boolean(
            typeof currentHeroStyle.gridBgOpacity === 'number' ||
              currentHeroStyle.gridBgColor ||
              currentHeroStyle.gridBgColorEnd ||
              currentHeroStyle.gridBorderColor ||
              currentHeroStyle.gridNoShadow
          );
          const isTransparentNoShadowActive =
            heroGridOpacityPct === 0 &&
            Boolean(currentHeroStyle.gridNoShadow) &&
            !currentHeroStyle.gridBgColor &&
            !currentHeroStyle.gridBgColorEnd &&
            !currentHeroStyle.gridBorderColor;
          return (
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-100">
                    <Palette className="w-3.5 h-3.5 text-[#0EA5E9]" />
                    <span>Fondo y transparencia de la cuadrícula principal</span>
                  </span>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Ajustá la transparencia (0%–100%), quitá sombras o cambiá el color del fondo contenedor sin opacar los banners ni productos internos.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      updateHeroStyle({
                        gridBgOpacity: 0,
                        gridBgColor: undefined,
                        gridBgColorEnd: undefined,
                        gridBorderColor: undefined,
                        gridNoShadow: true,
                      });
                      showToast('Fondo transparente y sombras de cuadrícula quitadas');
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[10px] font-bold cursor-pointer transition-colors ${
                      isTransparentNoShadowActive
                        ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/70 text-[#0284C7] dark:text-sky-300'
                        : 'border-sky-200 dark:border-sky-800 bg-white dark:bg-slate-900 text-[#0284C7] dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40'
                    }`}
                  >
                    <EyeOff className="w-3 h-3" />
                    <span>Transparente (sin sombras)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextNoShadow = !currentHeroStyle.gridNoShadow;
                      updateHeroStyle({
                        gridNoShadow: nextNoShadow ? true : undefined,
                      });
                      showToast(
                        nextNoShadow
                          ? 'Sombras de cuadrícula quitadas'
                          : 'Sombras de cuadrícula restauradas'
                      );
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[10px] font-bold cursor-pointer transition-colors ${
                      currentHeroStyle.gridNoShadow
                        ? 'border-[#4BA2B6] bg-orange-50 dark:bg-orange-950/50 text-[#C2410C] dark:text-orange-300'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    <span>
                      {currentHeroStyle.gridNoShadow ? 'Sin sombras ✓' : 'Quitar sombras'}
                    </span>
                  </button>
                  {hasHeroGridSurfaceCustomization && (
                    <button
                      type="button"
                      onClick={() => {
                        updateHeroStyle({
                          gridBgOpacity: undefined,
                          gridBgColor: undefined,
                          gridBgColorEnd: undefined,
                          gridBorderColor: undefined,
                          gridNoShadow: undefined,
                        });
                        showToast('Fondo de cuadrícula principal restaurado');
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Restaurar fondo</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10.5px] font-bold text-slate-700 dark:text-slate-200">
                    Transparencia del fondo de cuadrícula:
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    {[
                      { pct: 0, label: '0% Transparente' },
                      { pct: 50, label: '50% Cristal' },
                      { pct: 80, label: '80% Esmerilado' },
                      { pct: 100, label: '100% Sólido' },
                    ].map((preset) => {
                      const active = heroGridOpacityPct === preset.pct;
                      return (
                        <button
                          key={preset.pct}
                          type="button"
                          onClick={() =>
                            updateHeroStyle({
                              gridBgOpacity: preset.pct / 100,
                              ...(preset.pct === 0 ? { gridNoShadow: true } : {}),
                            })
                          }
                          className={`px-2 py-0.5 rounded-md border text-[9.5px] font-bold tabular-nums cursor-pointer transition-colors ${
                            active
                              ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={heroGridOpacityPct}
                    onChange={(e) =>
                      updateHeroStyle({
                        gridBgOpacity: Number(e.target.value) / 100,
                      })
                    }
                    aria-label="Transparencia del fondo de cuadrícula del banner principal"
                    className="flex-1 h-1.5 accent-[#0EA5E9] cursor-pointer"
                  />
                  <span className="text-[11px] font-extrabold text-[#0EA5E9] tabular-nums w-10 text-right">
                    {heroGridOpacityPct}%
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <ColorAlphaPicker
                  compact
                  label="Fondo cuadrícula"
                  value={currentHeroStyle.gridBgColor}
                  defaultHex="#FFFFFF"
                  onChange={(c) =>
                    updateHeroStyle({
                      gridBgColor: c,
                      ...(currentHeroStyle.gridBgOpacity === undefined
                        ? { gridBgOpacity: 0.85 }
                        : {}),
                    })
                  }
                />
                <div className="space-y-1">
                  <ColorAlphaPicker
                    compact
                    label="Fondo 2 (degradado)"
                    value={currentHeroStyle.gridBgColorEnd}
                    defaultHex="#F0F9FF"
                    onChange={(c) =>
                      updateHeroStyle({
                        gridBgColorEnd: c,
                        ...(currentHeroStyle.gridBgOpacity === undefined
                          ? { gridBgOpacity: 0.85 }
                          : {}),
                      })
                    }
                  />
                  {currentHeroStyle.gridBgColorEnd && (
                    <button
                      type="button"
                      onClick={() => updateHeroStyle({ gridBgColorEnd: undefined })}
                      className="text-[10px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      Usar color sólido
                    </button>
                  )}
                </div>
                <ColorAlphaPicker
                  compact
                  label="Borde cuadrícula"
                  value={currentHeroStyle.gridBorderColor}
                  defaultHex="#E2E8F0"
                  onChange={(c) => updateHeroStyle({ gridBorderColor: c })}
                />
              </div>
            </div>
          );
        })()}

        {/* 3. Interactive Visual Blueprint + Independent Dimensions Inspector */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Visual Spatial Grid Map */}
          <div className="xl:col-span-7 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                2. Mapa espacial interactivo (clic para dimensionar o reubicar)
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                {pcLayout === 'hero-only'
                  ? 'Modo solo Hero activo'
                  : `${heroSecondaryList.length} ${
                      heroSecondaryList.length === 1 ? 'bloque' : 'bloques'
                    } secundarios`}
              </span>
            </div>

            <div
              className={`p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-950/70 grid gap-2.5 ${
                pcLayout === 'hero-left' ||
                pcLayout === 'hero-right' ||
                pcLayout === 'bento-split'
                  ? 'grid-cols-12 items-stretch'
                  : 'grid-cols-1'
              }`}
            >
              {/* Main Hero Spatial Slot */}
              {(() => {
                const isHeroSel = inspectedPcSlot === 'hero';
                const heroSpanCls =
                  pcLayout === 'hero-left' ||
                  pcLayout === 'hero-right' ||
                  pcLayout === 'bento-split'
                    ? pcHeroCols >= 9
                      ? 'col-span-12 md:col-span-9'
                      : pcHeroCols === 8
                        ? 'col-span-12 md:col-span-8'
                        : pcHeroCols === 7
                          ? 'col-span-12 md:col-span-7'
                          : pcHeroCols === 6
                            ? 'col-span-12 md:col-span-6'
                            : 'col-span-12 md:col-span-5'
                    : 'col-span-1';
                const heroOrderCls =
                  pcLayout === 'hero-right' || pcLayout === 'hero-bottom'
                    ? 'order-2'
                    : 'order-1';
                return (
                  <div
                    className={`${heroSpanCls} ${heroOrderCls} rounded-xl border p-2.5 flex flex-col justify-between gap-2 transition-all ${
                      isHeroSel
                        ? 'border-[#0EA5E9] bg-sky-50/90 dark:bg-sky-950/60 ring-1 ring-[#0EA5E9]/45'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => setInspectedPcSlot('hero')}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setInspectedPcSlot('hero');
                        }
                      }}
                      className="flex items-start gap-2.5 cursor-pointer text-left"
                    >
                      <div className="relative w-20 h-14 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-900 shrink-0">
                        {activeSlide?.image ? (
                          <img
                            src={activeSlide.image}
                            alt={activeSlide?.title || 'Hero Principal'}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400">
                            <Film className="w-5 h-5 text-violet-400" />
                          </div>
                        )}
                        <span className="absolute top-0.5 left-0.5 px-1.5 py-0.5 rounded bg-[#0EA5E9] text-white text-[8.5px] font-black uppercase">
                          Principal
                        </span>
                        {activeSlide?.mediaMode === 'video' &&
                          activeSlide?.videoUrl?.trim() && (
                            <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-violet-600/90 text-white text-[8px] font-black">
                              VID
                            </span>
                          )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <span className="block text-xs font-extrabold text-slate-900 dark:text-white truncate">
                          {activeSlide?.title || 'Banner Principal'}
                        </span>
                        <span className="block text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                          Placa #{selectedHeroIdx + 1} ·{' '}
                          {isSplitOrBento
                            ? `${pcHeroCols}/12 cols`
                            : `${currentHeroStyle.desktopHeroWidthPct ?? 100}% ancho`}{' '}
                          ·{' '}
                          {currentHeroStyle.desktopHeightPx
                            ? `${currentHeroStyle.desktopHeightPx} px`
                            : currentHeroStyle.aspectPreset &&
                                currentHeroStyle.aspectPreset !== 'auto'
                              ? `Prop. ${currentHeroStyle.aspectPreset}`
                              : 'Alto auto'}
                        </span>
                      </div>
                    </div>

                    {/* Selector multimedia independiente del espacio Principal */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                      <div
                        className="inline-flex rounded-md bg-slate-900 p-0.5 border border-slate-700 shrink-0"
                        role="group"
                        aria-label="Selector multimedia Banner Principal"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setInspectedPcSlot('hero');
                            updateSlide(selectedHeroIdx, { mediaMode: 'image' });
                          }}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap cursor-pointer ${
                            activeSlide?.mediaMode !== 'video'
                              ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                              : 'text-slate-300 hover:text-[#4BA2B6]'
                          }`}
                        >
                          <ImageIcon className="w-3 h-3 shrink-0" />
                          <span>Imagen</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setInspectedPcSlot('hero');
                            updateSlide(selectedHeroIdx, { mediaMode: 'video' });
                          }}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap cursor-pointer ${
                            activeSlide?.mediaMode === 'video'
                              ? 'bg-violet-600 text-white'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          <Film className="w-3 h-3 shrink-0" />
                          <span>Video</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setInspectedPcSlot('hero');
                            onTriggerHeroImageUpload();
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[9.5px] font-bold text-slate-700 dark:text-slate-200 hover:border-[#3E8DA0] whitespace-nowrap cursor-pointer"
                        >
                          <Upload className="w-2.5 h-2.5 shrink-0" />
                          <span>Subir foto</span>
                        </button>
                        <button
                          type="button"
                          disabled={heroVideoUploadProgress !== null}
                          onClick={() => {
                            setInspectedPcSlot('hero');
                            onTriggerHeroVideoUpload();
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white text-[9.5px] font-bold whitespace-nowrap cursor-pointer"
                        >
                          <Film className="w-2.5 h-2.5 shrink-0" />
                          <span>
                            {heroVideoUploadProgress !== null
                              ? `Subiendo ${Math.round(heroVideoUploadProgress)}%`
                              : 'Subir video'}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-slate-200/70 dark:border-slate-700/70">
                      <div className="flex flex-wrap items-center gap-1">
                        {(pcLayout === 'hero-left' || pcLayout === 'hero-right') && (
                          <button
                            type="button"
                            onClick={() =>
                              updateHeroStyle({
                                desktopGridLayout:
                                  pcLayout === 'hero-left'
                                    ? 'hero-right'
                                    : 'hero-left',
                              })
                            }
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[9.5px] font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
                          >
                            <ArrowLeftRight className="w-2.5 h-2.5" />
                            <span>Invertir lado</span>
                          </button>
                        )}
                        {isStackedRow && (
                          <button
                            type="button"
                            onClick={() =>
                              updateHeroStyle({
                                desktopGridLayout:
                                  pcLayout === 'hero-top'
                                    ? 'hero-bottom'
                                    : 'hero-top',
                              })
                            }
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[9.5px] font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
                          >
                            <ArrowLeftRight className="w-2.5 h-2.5" />
                            <span>Arriba ↔ Abajo</span>
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={handleAddHeroSlide}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#4BA2B6]/15 text-[#0284C7] dark:text-sky-300 text-[9.5px] font-bold whitespace-nowrap cursor-pointer"
                      >
                        <Plus className="w-2.5 h-2.5" />
                        <span>Nueva placa</span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Secondary Spatial Slots */}
              {pcLayout !== 'hero-only' && (
                <div
                  className={`${
                    pcLayout === 'hero-left' ||
                    pcLayout === 'hero-right' ||
                    pcLayout === 'bento-split'
                      ? pcHeroCols >= 9
                        ? 'col-span-12 md:col-span-3 flex flex-col gap-2'
                        : pcHeroCols === 8
                          ? 'col-span-12 md:col-span-4 flex flex-col gap-2'
                          : pcHeroCols === 7
                            ? 'col-span-12 md:col-span-5 flex flex-col gap-2'
                            : pcHeroCols === 6
                              ? 'col-span-12 md:col-span-6 flex flex-col gap-2'
                              : 'col-span-12 md:col-span-7 flex flex-col gap-2'
                      : 'col-span-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2'
                  } ${
                    pcLayout === 'hero-right' || pcLayout === 'hero-bottom'
                      ? 'order-1'
                      : 'order-2'
                  }`}
                >
                  {heroSecondaryList.slice(0, 6).map((sec, idx) =>
                    renderSecondarySlotCard(sec, idx)
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      handleAddHeroSecondary();
                      setInspectedPcSlot(heroSecondaryList.length);
                    }}
                    className="p-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-[#3E8DA0] text-[10.5px] font-bold text-slate-600 dark:text-slate-300 hover:text-[#0EA5E9] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar espacio secundario</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Independent Per-Slot Dimension & Proportion Inspector */}
          <div className="xl:col-span-5 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-950/70 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                <Sliders className="w-3.5 h-3.5 text-[#0EA5E9]" />
                <span>
                  {inspectedSecIdx !== null
                    ? `Espacio #${inspectedSecIdx + 1} · Medidas y Multimedia`
                    : 'Espacio Principal · Medidas y Multimedia'}
                </span>
              </span>
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setInspectedPcSlot('hero')}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                    inspectedSecIdx === null
                      ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                      : 'bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Principal
                </button>
                {heroSecondaryList.slice(0, 6).map((_, idx) => (
                  <button
                    key={`tab-slot-${idx}`}
                    type="button"
                    onClick={() => {
                      setInspectedPcSlot(idx);
                      setSelectedSecondaryIdx(idx);
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer tabular-nums ${
                      inspectedSecIdx === idx
                        ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                        : 'bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    #{idx + 1}
                  </button>
                ))}
              </div>
            </div>

            {inspectedSecIdx !== null && inspectedSec ? (
              <div className="space-y-3">
                {/* Independent Height */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      Alto independiente (PC):{' '}
                      <span className="text-[#0EA5E9] tabular-nums">
                        {inspectedSec.desktopHeightPx
                          ? `${inspectedSec.desktopHeightPx} px`
                          : 'Auto'}
                      </span>
                    </span>
                    {inspectedSec.desktopHeightPx && (
                      <button
                        type="button"
                        onClick={() =>
                          updateHeroSecondary(inspectedSecIdx, {
                            desktopHeightPx: undefined,
                          })
                        }
                        className="text-[10px] font-semibold text-slate-500 hover:text-white cursor-pointer"
                      >
                        Auto
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={72}
                      max={380}
                      step={4}
                      value={inspectedSec.desktopHeightPx ?? 112}
                      onChange={(e) =>
                        updateHeroSecondary(inspectedSecIdx, {
                          desktopHeightPx: Number(e.target.value),
                        })
                      }
                      aria-label="Alto independiente del banner secundario en PC"
                      className="flex-1 h-1.5 accent-[#0EA5E9] cursor-pointer"
                    />
                    <input
                      type="number"
                      min={72}
                      max={380}
                      value={inspectedSec.desktopHeightPx ?? ''}
                      placeholder="Auto"
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        updateHeroSecondary(inspectedSecIdx, {
                          desktopHeightPx: raw
                            ? Math.max(72, Math.min(380, Number(raw) || 112))
                            : undefined,
                        });
                      }}
                      className="w-16 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10.5px] font-bold text-center text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                </div>

                {/* Independent Width % */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      Ancho relativo del bloque:{' '}
                      <span className="text-[#0EA5E9] tabular-nums">
                        {inspectedSec.widthPercent ?? 100}%
                      </span>
                    </span>
                    {inspectedSec.widthPercent && inspectedSec.widthPercent < 100 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateHeroSecondary(inspectedSecIdx, {
                            widthPercent: undefined,
                          })
                        }
                        className="text-[10px] font-semibold text-slate-500 hover:text-white cursor-pointer"
                      >
                        100%
                      </button>
                    )}
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={100}
                    step={5}
                    value={inspectedSec.widthPercent ?? 100}
                    onChange={(e) => {
                      const pct = Number(e.target.value);
                      updateHeroSecondary(inspectedSecIdx, {
                        widthPercent: pct >= 100 ? undefined : pct,
                      });
                    }}
                    aria-label="Ancho porcentual independiente del secundario"
                    className="w-full h-1.5 accent-[#0EA5E9] cursor-pointer"
                  />
                </div>

                {/* Independent Aspect Ratio */}
                <div className="space-y-1">
                  <span className="block text-[10.5px] font-bold text-slate-700 dark:text-slate-200">
                    Proporción independiente
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {HERO_SECONDARY_ASPECT_OPTIONS.map((asp) => {
                      const selected =
                        (inspectedSec.aspectPreset || 'auto') === asp.id;
                      return (
                        <button
                          key={asp.id}
                          type="button"
                          onClick={() =>
                            updateHeroSecondary(inspectedSecIdx, {
                              aspectPreset: asp.id as HeroSecondaryAspectPreset,
                              ...(asp.id !== 'auto'
                                ? { desktopHeightPx: undefined }
                                : {}),
                            })
                          }
                          className={`px-2 py-1 rounded-md border text-[10px] font-bold cursor-pointer ${
                            selected
                              ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {asp.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Stack Weight OR Grid Column Span */}
                {(isStackedRow || pcLayout === 'bento-split') && (
                  <div className="space-y-1">
                    <span className="block text-[10.5px] font-bold text-slate-700 dark:text-slate-200">
                      {pcLayout === 'bento-split'
                        ? 'Columnas en Bento (de 12)'
                        : 'Columnas en fila'}
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {(pcLayout === 'bento-split'
                        ? [2, 3, 4, 6, 8, 12]
                        : [1, 2, 3, 4]
                      ).map((spanVal) => {
                        const selected = (inspectedSec.colSpan || 1) === spanVal;
                        return (
                          <button
                            key={spanVal}
                            type="button"
                            onClick={() =>
                              updateHeroSecondary(inspectedSecIdx, {
                                colSpan: spanVal,
                              })
                            }
                            className={`px-2 py-1 rounded-md border text-[10px] font-bold cursor-pointer tabular-nums ${
                              selected
                                ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {spanVal} col{spanVal > 1 ? 's' : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {!isStackedRow &&
                  pcLayout !== 'bento-split' &&
                  !inspectedSec.desktopHeightPx &&
                  (!inspectedSec.aspectPreset ||
                    inspectedSec.aspectPreset === 'auto') && (
                    <div className="space-y-1">
                      <span className="block text-[10.5px] font-bold text-slate-700 dark:text-slate-200">
                        Peso de altura vertical (cuando es Auto)
                      </span>
                      <div className="grid grid-cols-4 gap-1">
                        {[0.5, 1, 1.5, 2].map((w) => {
                          const selected = (inspectedSec.heightWeight ?? 1) === w;
                          return (
                            <button
                              key={w}
                              type="button"
                              onClick={() =>
                                updateHeroSecondary(inspectedSecIdx, {
                                  heightWeight: w,
                                })
                              }
                              className={`py-1 rounded-md border text-[10px] font-bold cursor-pointer tabular-nums ${
                                selected
                                  ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {w}x
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setHeroDraft((prev) => ({
                        ...prev,
                        secondaryBanners: (
                          prev.secondaryBanners || DEFAULT_HERO_SECONDARY_BANNERS
                        ).map((b) => ({
                          ...b,
                          desktopHeightPx: inspectedSec.desktopHeightPx,
                          aspectPreset: inspectedSec.aspectPreset,
                        })),
                      }));
                      showToast(
                        'Alto y proporción aplicados a todos los secundarios'
                      );
                    }}
                    className="px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Aplicar medidas a todos
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateHeroSecondary(inspectedSecIdx, {
                        desktopHeightPx: undefined,
                        widthPercent: undefined,
                        aspectPreset: undefined,
                        colSpan: undefined,
                        heightWeight: undefined,
                      });
                      showToast('Dimensiones del secundario restablecidas');
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Restablecer</span>
                  </button>
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <CloudinaryVideoControls
                    compact
                    label={`Multimedia — Espacio #${inspectedSecIdx + 1}`}
                    mediaMode={
                      inspectedSec.mediaMode === 'video' ? 'video' : 'image'
                    }
                    onChangeMediaMode={(mode) =>
                      updateHeroSecondary(inspectedSecIdx, {
                        mediaMode: mode,
                      })
                    }
                    imageUrl={inspectedSec.image}
                    videoUrl={inspectedSec.videoUrl || ''}
                    onChangeVideoUrl={(val) =>
                      updateHeroSecondary(inspectedSecIdx, {
                        videoUrl: val,
                        mediaMode: val.trim() ? 'video' : 'image',
                      })
                    }
                    allowVideoLayout
                    videoLayout={
                      inspectedSec.videoLayout ??
                      (inspectedSec.mediaMode === 'video'
                        ? 'background'
                        : 'thumbnail')
                    }
                    onChangeVideoLayout={(layout) =>
                      updateHeroSecondary(inspectedSecIdx, {
                        videoLayout: layout,
                      })
                    }
                    cloudinaryConfig={inspectedSec.videoCloudinary}
                    onChangeCloudinaryConfig={(nextCfg) =>
                      updateHeroSecondary(inspectedSecIdx, {
                        videoCloudinary: nextCfg,
                      })
                    }
                    onRequestUploadVideo={() =>
                      onTriggerSecondaryVideoUpload(inspectedSecIdx)
                    }
                    uploadProgress={heroSecondaryVideoUploadProgress}
                    defaultDesktopAspect={
                      inspectedSec.aspectPreset &&
                      inspectedSec.aspectPreset !== 'auto'
                        ? inspectedSec.aspectPreset
                        : '16/9'
                    }
                    defaultMobileAspect="16/9"
                    imageSlot={
                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          type="text"
                          value={inspectedSec.image}
                          onChange={(e) => {
                            const nextUrl = e.target.value;
                            const nextImages =
                              inspectedSec.carouselEnabled && Array.isArray(inspectedSec.images)
                                ? [nextUrl, ...inspectedSec.images.slice(1)]
                                : inspectedSec.images;
                            updateHeroSecondary(inspectedSecIdx, {
                              image: nextUrl,
                              ...(nextImages ? { images: nextImages } : {}),
                            });
                          }}
                          placeholder="URL de imagen..."
                          className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-md border border-slate-700 bg-slate-950 text-[11px] text-slate-100 placeholder:text-slate-500"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onTriggerSecondaryImageUpload(inspectedSecIdx)
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white text-slate-900 text-[11px] font-bold whitespace-nowrap cursor-pointer"
                        >
                          <Upload className="w-3 h-3" />
                          <span>Subir foto</span>
                        </button>
                      </div>
                    }
                  />

                  {inspectedSec.mediaMode === 'video' && (
                    <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 p-2">
                      <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        Póster:
                      </span>
                      <input
                        type="text"
                        value={inspectedSec.image}
                        onChange={(e) =>
                          updateHeroSecondary(inspectedSecIdx, {
                            image: e.target.value,
                          })
                        }
                        placeholder="URL imagen póster..."
                        className="flex-1 min-w-[120px] px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[10.5px] text-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onTriggerSecondaryImageUpload(inspectedSecIdx)
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-white text-[10px] font-bold whitespace-nowrap cursor-pointer"
                      >
                        <Upload className="w-3 h-3" />
                        <span>Foto</span>
                      </button>
                    </div>
                  )}

                  <SecondaryCarouselControls
                    compact
                    banner={inspectedSec}
                    onUpdate={(patch) =>
                      updateHeroSecondary(inspectedSecIdx, patch)
                    }
                    quickImagePool={quickImagePool}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      Alto independiente del Principal (PC):{' '}
                      <span className="text-[#0EA5E9] tabular-nums">
                        {currentHeroStyle.desktopHeightPx
                          ? `${currentHeroStyle.desktopHeightPx} px`
                          : 'Auto'}
                      </span>
                    </span>
                    {currentHeroStyle.desktopHeightPx && (
                      <button
                        type="button"
                        onClick={() =>
                          updateHeroStyle({
                            desktopHeightPx: undefined,
                            aspectPreset:
                              currentHeroStyle.aspectPreset === 'custom'
                                ? 'auto'
                                : currentHeroStyle.aspectPreset,
                          })
                        }
                        className="text-[10px] font-semibold text-slate-500 hover:text-white cursor-pointer"
                      >
                        Auto
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={160}
                      max={640}
                      step={4}
                      value={currentHeroStyle.desktopHeightPx ?? 344}
                      onChange={(e) =>
                        updateHeroStyle({
                          desktopHeightPx: Number(e.target.value),
                          aspectPreset: 'custom',
                        })
                      }
                      aria-label="Alto independiente del Hero en PC"
                      className="flex-1 h-1.5 accent-[#0EA5E9] cursor-pointer"
                    />
                    <input
                      type="number"
                      min={160}
                      max={640}
                      value={currentHeroStyle.desktopHeightPx ?? ''}
                      placeholder="Auto"
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        if (!raw) {
                          updateHeroStyle({
                            desktopHeightPx: undefined,
                            aspectPreset:
                              currentHeroStyle.aspectPreset === 'custom'
                                ? 'auto'
                                : currentHeroStyle.aspectPreset,
                          });
                        } else {
                          updateHeroStyle({
                            desktopHeightPx: Math.max(
                              160,
                              Math.min(640, Number(raw) || 344)
                            ),
                            aspectPreset: 'custom',
                          });
                        }
                      }}
                      className="w-16 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10.5px] font-bold text-center text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="block text-[10.5px] font-bold text-slate-700 dark:text-slate-200">
                    Proporción del Principal (PC)
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {HERO_ASPECT_OPTIONS.map((opt) => {
                      const selected =
                        (currentHeroStyle.aspectPreset || 'auto') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            updateHeroStyle({
                              aspectPreset: opt.id as HeroAspectPreset,
                              ...(opt.id !== 'custom' && opt.id !== 'auto'
                                ? { desktopHeightPx: undefined }
                                : {}),
                            })
                          }
                          className={`px-2 py-1 rounded-md border text-[10px] font-bold cursor-pointer ${
                            selected
                              ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="block text-[10.5px] font-bold text-slate-700 dark:text-slate-200">
                    Ancho total en pantalla
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {HERO_WIDTH_OPTIONS.map((w) => {
                      const selected = currentHeroStyle.widthMode === w.id;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() =>
                            updateHeroStyle({
                              widthMode: w.id,
                              ...(w.id === 'custom' && !currentHeroStyle.customMaxWidthPx
                                ? { customMaxWidthPx: 1280 }
                                : {}),
                            })
                          }
                          className={`px-2 py-1 rounded-md border text-[10px] font-bold cursor-pointer ${
                            selected
                              ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {w.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {activeSlide && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                    <CloudinaryVideoControls
                      compact
                      label={`Multimedia — Principal (Placa #${selectedHeroIdx + 1})`}
                      mediaMode={
                        activeSlide.mediaMode === 'video' ? 'video' : 'image'
                      }
                      onChangeMediaMode={(mode) =>
                        updateSlide(selectedHeroIdx, { mediaMode: mode })
                      }
                      imageUrl={activeSlide.image}
                      mobileImageUrl={
                        activeSlide.mobileIndependent
                          ? activeSlide.mobileImage
                          : undefined
                      }
                      videoUrl={
                        activeSlide.videoUrl?.startsWith('data:video/')
                          ? '[Archivo de video guardado en almacenamiento local]'
                          : activeSlide.videoUrl?.startsWith('blob:')
                            ? '[Video temporal de esta sesión]'
                            : activeSlide.videoUrl || ''
                      }
                      onChangeVideoUrl={(val) => {
                        if (
                          val ===
                            '[Archivo de video guardado en almacenamiento local]' ||
                          val === '[Video temporal de esta sesión]'
                        ) {
                          return;
                        }
                        updateSlide(selectedHeroIdx, {
                          videoUrl: val,
                          mediaMode: val.trim() ? 'video' : 'image',
                        });
                      }}
                      allowVideoLayout
                      videoLayout={activeSlide.videoLayout || 'background'}
                      onChangeVideoLayout={(layout) =>
                        updateSlide(selectedHeroIdx, { videoLayout: layout })
                      }
                      allowMobileVideo={Boolean(activeSlide.mobileIndependent)}
                      mobileVideoUrl={
                        activeSlide.mobileVideoUrl?.startsWith('data:video/')
                          ? '[Archivo de video móvil guardado]'
                          : activeSlide.mobileVideoUrl || ''
                      }
                      onChangeMobileVideoUrl={(val) => {
                        if (val === '[Archivo de video móvil guardado]') return;
                        updateSlide(selectedHeroIdx, {
                          mobileIndependent: true,
                          mobileVideoUrl: val.trim() ? val : undefined,
                        });
                      }}
                      cloudinaryConfig={activeSlide.videoCloudinary}
                      onChangeCloudinaryConfig={(nextCfg) =>
                        updateSlide(selectedHeroIdx, {
                          videoCloudinary: nextCfg,
                        })
                      }
                      onRequestUploadVideo={onTriggerHeroVideoUpload}
                      onRequestUploadMobileVideo={onTriggerHeroMobileVideoUpload}
                      uploadProgress={heroVideoUploadProgress}
                      mobileUploadProgress={heroMobileVideoUploadProgress}
                      defaultDesktopAspect={
                        currentHeroStyle.aspectPreset &&
                        currentHeroStyle.aspectPreset !== 'auto'
                          ? currentHeroStyle.aspectPreset
                          : (currentHeroStyle.desktopHeroColSpan ?? 9) <= 6
                            ? '16/9'
                            : '21/9'
                      }
                      defaultMobileAspect="16/9"
                      imageSlot={
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="text"
                              value={activeSlide.image}
                              onChange={(e) =>
                                updateSlide(selectedHeroIdx, {
                                  image: e.target.value,
                                })
                              }
                              placeholder="URL de imagen PC..."
                              className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-md border border-slate-700 bg-slate-950 text-[11px] text-slate-100 placeholder:text-slate-500"
                            />
                            <button
                              type="button"
                              onClick={onTriggerHeroImageUpload}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white text-slate-900 text-[11px] font-bold whitespace-nowrap cursor-pointer"
                            >
                              <Upload className="w-3 h-3" />
                              <span>Foto PC</span>
                            </button>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="text"
                              value={activeSlide.mobileImage || ''}
                              onChange={(e) =>
                                updateSlide(selectedHeroIdx, {
                                  mobileIndependent: Boolean(e.target.value.trim()),
                                  mobileImage: e.target.value,
                                })
                              }
                              placeholder="Móvil sincronizado con PC (pegá URL si querés archivo distinto)..."
                              className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-md border border-slate-700 bg-slate-950 text-[11px] text-slate-100 placeholder:text-slate-500"
                            />
                            <button
                              type="button"
                              onClick={onTriggerHeroMobileImageUpload}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-[11px] font-bold whitespace-nowrap cursor-pointer"
                            >
                              <Smartphone className="w-3 h-3" />
                              <span>Móvil</span>
                            </button>
                          </div>
                        </div>
                      }
                    />

                    {activeSlide.mediaMode === 'video' && (
                      <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 p-2">
                        <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          Póster:
                        </span>
                        <input
                          type="text"
                          value={activeSlide.image}
                          onChange={(e) =>
                            updateSlide(selectedHeroIdx, {
                              image: e.target.value,
                            })
                          }
                          placeholder="URL imagen póster..."
                          className="flex-1 min-w-[120px] px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[10.5px] text-slate-900 dark:text-slate-100"
                        />
                        <button
                          type="button"
                          onClick={onTriggerHeroImageUpload}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-white text-[10px] font-bold whitespace-nowrap cursor-pointer"
                        >
                          <Upload className="w-3 h-3" />
                          <span>Foto</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Portada PC 4-Block Composition: 3 Secondary Banners Manager */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <LayoutGrid className="w-4 h-4 text-[#0EA5E9]" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {secondarySectionTitle}
              </h3>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              En PC se muestran los primeros banners secundarios activos junto al Banner Principal. En Móvil se mantiene intacto el carrusel clásico.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SwitchToggle
              checked={heroDraft.showSecondaryBanners !== false}
              onChange={(checked) =>
                setHeroDraft((prev) => ({
                  ...prev,
                  showSecondaryBanners: checked,
                }))
              }
              label={
                heroDraft.showSecondaryBanners !== false
                  ? 'Activos en PC'
                  : 'Ocultos en PC'
              }
            />
            <button
              type="button"
              onClick={handleAddHeroSecondary}
              className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar secundario</span>
            </button>
          </div>
        </div>

        {heroSecondaryList.length === 0 ? (
          <div className="p-5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {secondaryEmptyText}
            </p>
            <button
              type="button"
              onClick={() =>
                setHeroDraft((prev) => ({
                  ...prev,
                  showSecondaryBanners: true,
                  secondaryBanners: DEFAULT_HERO_SECONDARY_BANNERS,
                }))
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/50 text-[#0284C7] dark:text-sky-300 text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Cargar 3 predeterminados</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            {/* Secondary Slots List */}
            <div className="xl:col-span-5 space-y-2">
              {heroSecondaryList.map((sec, idx) => {
                const isSelected = idx === selectedSecondaryIdx;
                const isSecActive = sec.isActive !== false;
                return (
                  <div
                    key={sec.id || idx}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border transition-colors ${
                      isSelected
                        ? 'border-[#0EA5E9] bg-sky-50/70 dark:bg-sky-950/40'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40'
                    } ${!isSecActive ? 'opacity-60' : ''}`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedSecondaryIdx(idx)}
                      className="relative w-14 h-12 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-900 shrink-0 cursor-pointer"
                    >
                      {sec.image ? (
                        <img
                          src={sec.image}
                          alt={sec.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                          <Film className="w-4 h-4 text-violet-400" />
                        </div>
                      )}
                      <span className="absolute top-0.5 left-0.5 px-1 rounded bg-black/70 text-white text-[9px] font-bold">
                        #{idx + 1}
                      </span>
                      {sec.mediaMode === 'video' && sec.videoUrl?.trim() ? (
                        <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-violet-600/90 text-white text-[8px] font-black">
                          VID
                        </span>
                      ) : sec.carouselEnabled &&
                        Array.isArray(sec.images) &&
                        sec.images.filter(Boolean).length > 1 ? (
                        <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-sky-600/90 text-white text-[8px] font-black">
                          {Math.min(4, sec.images.filter(Boolean).length)}F
                        </span>
                      ) : null}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSecondaryIdx(idx);
                        setInspectedPcSlot(idx);
                      }}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900 dark:text-white truncate">
                          {sec.title || `Secundario #${idx + 1}`}
                        </span>
                        {sec.promoText && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[9.5px] font-extrabold shrink-0">
                            {sec.promoText}
                          </span>
                        )}
                      </div>
                      <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                        {idx < 6 && isSecActive
                          ? `Visible en posición PC #${idx + 1}${sec.desktopHeightPx ? ` · ${sec.desktopHeightPx}px` : ''}`
                          : isSecActive
                            ? 'En reserva (pos. > 6)'
                            : 'Oculto (sin perder config)'}
                      </p>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSwapPrimaryAndSecondary(idx)}
                        title="Pasar este secundario al Banner Grande activo (e intercambiar)"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/50 text-[#0284C7] dark:text-sky-300 text-[10px] font-bold hover:bg-sky-100 cursor-pointer"
                      >
                        <ArrowLeftRight className="w-3 h-3" />
                        <span className="hidden sm:inline">Al Grande</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateHeroSecondary(idx, {
                            isActive: !isSecActive,
                          })
                        }
                        title={isSecActive ? 'Desactivar' : 'Activar'}
                        className={`p-1.5 rounded-md border cursor-pointer ${
                          isSecActive
                            ? 'border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/40'
                            : 'border-slate-300 dark:border-slate-700 text-slate-400'
                        }`}
                      >
                        {isSecActive ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveHeroSecondary(idx, -1)}
                        aria-label="Subir banner secundario"
                        className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === heroSecondaryList.length - 1}
                        onClick={() => handleMoveHeroSecondary(idx, 1)}
                        aria-label="Bajar banner secundario"
                        className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveHeroSecondary(idx)}
                        aria-label="Eliminar banner secundario"
                        className="p-1.5 rounded-md border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Selected Secondary Editor */}
            {activeSecondaryBanner && (
              <div className="xl:col-span-7 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-700">
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">
                      Editando Banner Secundario #{selectedSecondaryIdx + 1}
                    </span>
                    {(() => {
                      const rType = inferBannerRedirectType({
                        redirectType: activeSecondaryBanner.redirectType,
                        productId: activeSecondaryBanner.productId,
                        categoryId: activeSecondaryBanner.categoryId,
                        linkUrl: activeSecondaryBanner.linkUrl,
                      });
                      const prodId =
                        (activeSecondaryBanner.productId || '').trim() ||
                        extractProductIdFromLink(activeSecondaryBanner.linkUrl);
                      const prod = prodId
                        ? products.find((p) => p.id === prodId)
                        : undefined;
                      const cat = categories.find(
                        (c) =>
                          c.id === (activeSecondaryBanner.categoryId || 'all')
                      );
                      return (
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {rType === 'product'
                            ? prod
                              ? `Destino: Producto · ${prod.title}`
                              : 'Destino: Producto sin asignar'
                            : `Destino: Categoría · ${cat?.label || 'Toda la tienda'}`}
                        </p>
                      );
                    })()}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {heroSecondaryList.length > 1 && (
                      <select
                        value={selectedSecondaryIdx}
                        onChange={(e) =>
                          handleJumpHeroSecondary(
                            selectedSecondaryIdx,
                            Number(e.target.value)
                          )
                        }
                        aria-label="Posición del banner secundario"
                        className="h-7 px-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10.5px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        {heroSecondaryList.map((_, posIdx) => (
                          <option key={posIdx} value={posIdx}>
                            Pos #{posIdx + 1}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        handleSwapPrimaryAndSecondary(selectedSecondaryIdx)
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-[11px] font-bold cursor-pointer"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      <span>
                        Intercambiar con Banner Grande (#{selectedHeroIdx + 1})
                      </span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                      Título principal
                    </label>
                    <input
                      type="text"
                      value={activeSecondaryBanner.title}
                      onChange={(e) =>
                        updateHeroSecondary(selectedSecondaryIdx, {
                          title: e.target.value,
                        })
                      }
                      placeholder="Ej: Smartphones y audio"
                      className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Prefijo (HASTA)
                      </label>
                      <input
                        type="text"
                        value={activeSecondaryBanner.eyebrow || ''}
                        onChange={(e) =>
                          updateHeroSecondary(selectedSecondaryIdx, {
                            eyebrow: e.target.value,
                          })
                        }
                        placeholder="HASTA"
                        className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Promo (% OFF)
                      </label>
                      <input
                        type="text"
                        value={activeSecondaryBanner.promoText || ''}
                        onChange={(e) =>
                          updateHeroSecondary(selectedSecondaryIdx, {
                            promoText: e.target.value,
                          })
                        }
                        placeholder="50% OFF"
                        className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                      Subtítulo corto
                    </label>
                    <input
                      type="text"
                      value={activeSecondaryBanner.subtitle || ''}
                      onChange={(e) =>
                        updateHeroSecondary(selectedSecondaryIdx, {
                          subtitle: e.target.value,
                        })
                      }
                      placeholder="Cuotas sin interés"
                      className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                      Texto botón CTA
                    </label>
                    <input
                      type="text"
                      value={activeSecondaryBanner.ctaText || ''}
                      onChange={(e) =>
                        updateHeroSecondary(selectedSecondaryIdx, {
                          ctaText: e.target.value,
                        })
                      }
                      placeholder="Ver"
                      className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                {/* Multimedia del Banner Secundario */}
                <div className="space-y-2 pt-1">
                  <CloudinaryVideoControls
                    compact
                    label={`Multimedia — Secundario #${selectedSecondaryIdx + 1}`}
                    mediaMode={
                      activeSecondaryBanner.mediaMode === 'video'
                        ? 'video'
                        : 'image'
                    }
                    onChangeMediaMode={(mode) =>
                      updateHeroSecondary(selectedSecondaryIdx, {
                        mediaMode: mode,
                      })
                    }
                    imageUrl={activeSecondaryBanner.image}
                    videoUrl={activeSecondaryBanner.videoUrl || ''}
                    onChangeVideoUrl={(val) =>
                      updateHeroSecondary(selectedSecondaryIdx, {
                        videoUrl: val,
                        mediaMode: val.trim() ? 'video' : 'image',
                      })
                    }
                    allowVideoLayout
                    videoLayout={
                      activeSecondaryBanner.videoLayout ??
                      (activeSecondaryBanner.mediaMode === 'video'
                        ? 'background'
                        : 'thumbnail')
                    }
                    onChangeVideoLayout={(layout) =>
                      updateHeroSecondary(selectedSecondaryIdx, {
                        videoLayout: layout,
                      })
                    }
                    cloudinaryConfig={activeSecondaryBanner.videoCloudinary}
                    onChangeCloudinaryConfig={(nextCfg) =>
                      updateHeroSecondary(selectedSecondaryIdx, {
                        videoCloudinary: nextCfg,
                      })
                    }
                    onRequestUploadVideo={() =>
                      onTriggerSecondaryVideoUpload(selectedSecondaryIdx)
                    }
                    uploadProgress={heroSecondaryVideoUploadProgress}
                    defaultDesktopAspect={
                      activeSecondaryBanner.aspectPreset &&
                      activeSecondaryBanner.aspectPreset !== 'auto'
                        ? activeSecondaryBanner.aspectPreset
                        : '16/9'
                    }
                    defaultMobileAspect="16/9"
                    imageSlot={
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={activeSecondaryBanner.image}
                            onChange={(e) => {
                              const nextUrl = e.target.value;
                              const nextImages =
                                activeSecondaryBanner.carouselEnabled &&
                                Array.isArray(activeSecondaryBanner.images)
                                  ? [nextUrl, ...activeSecondaryBanner.images.slice(1)]
                                  : activeSecondaryBanner.images;
                              updateHeroSecondary(selectedSecondaryIdx, {
                                image: nextUrl,
                                ...(nextImages ? { images: nextImages } : {}),
                              });
                            }}
                            placeholder="URL de imagen..."
                            className="flex-1 min-w-[180px] px-2.5 py-1.5 rounded-md border border-slate-700 bg-slate-950 text-xs text-slate-100 placeholder:text-slate-500"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onTriggerSecondaryImageUpload(selectedSecondaryIdx)
                            }
                            className="min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white text-slate-900 text-xs font-bold whitespace-nowrap cursor-pointer"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>Subir foto</span>
                          </button>
                        </div>
                        {quickImagePool.length > 0 && (
                          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                            {quickImagePool.map((item, qIdx) => (
                              <button
                                key={`sec-pool-${qIdx}`}
                                type="button"
                                onClick={() => {
                                  const nextImages =
                                    activeSecondaryBanner.carouselEnabled &&
                                    Array.isArray(activeSecondaryBanner.images)
                                      ? [item.src, ...activeSecondaryBanner.images.slice(1)]
                                      : activeSecondaryBanner.images;
                                  updateHeroSecondary(selectedSecondaryIdx, {
                                    image: item.src,
                                    ...(nextImages ? { images: nextImages } : {}),
                                  });
                                }}
                                title={`Usar imagen "${item.label}"`}
                                className="w-10 h-8 rounded border border-slate-700 overflow-hidden bg-white shrink-0 hover:border-[#3E8DA0] cursor-pointer"
                              >
                                <img
                                  src={item.src}
                                  alt={item.label}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    }
                  />

                  {activeSecondaryBanner.mediaMode === 'video' && (
                    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 p-2">
                      <span className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        Póster / respaldo:
                      </span>
                      <input
                        type="text"
                        value={activeSecondaryBanner.image}
                        onChange={(e) =>
                          updateHeroSecondary(selectedSecondaryIdx, {
                            image: e.target.value,
                          })
                        }
                        placeholder="URL imagen de póster..."
                        className="flex-1 min-w-[140px] px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px] text-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onTriggerSecondaryImageUpload(selectedSecondaryIdx)
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-white text-[10.5px] font-bold whitespace-nowrap cursor-pointer"
                      >
                        <Upload className="w-3 h-3" />
                        <span>Subir póster</span>
                      </button>
                    </div>
                  )}

                  <SecondaryCarouselControls
                    banner={activeSecondaryBanner}
                    onUpdate={(patch) =>
                      updateHeroSecondary(selectedSecondaryIdx, patch)
                    }
                    quickImagePool={quickImagePool}
                  />
                </div>

                {/* Redirección al hacer clic */}
                <BannerRedirectSelector
                  compact
                  label="Redirección al hacer clic"
                  redirectType={activeSecondaryBanner.redirectType}
                  productId={activeSecondaryBanner.productId}
                  categoryId={activeSecondaryBanner.categoryId}
                  linkUrl={activeSecondaryBanner.linkUrl}
                  products={products}
                  categories={categories}
                  defaultCategoryId="all"
                  showCustomLink
                  onChange={(next) =>
                    updateHeroSecondary(selectedSecondaryIdx, {
                      redirectType: next.redirectType,
                      productId: next.productId,
                      categoryId: next.categoryId || 'all',
                      linkUrl: next.linkUrl,
                    })
                  }
                />

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                  <ColorAlphaPicker
                    compact
                    label="Fondo inicio"
                    value={activeSecondaryBanner.bgColor}
                    defaultHex="#FFF3A8"
                    onChange={(c) =>
                      updateHeroSecondary(selectedSecondaryIdx, {
                        bgColor: c,
                      })
                    }
                  />
                  <ColorAlphaPicker
                    compact
                    label="Fondo fin"
                    value={activeSecondaryBanner.bgColorEnd}
                    defaultHex="#FFE047"
                    onChange={(c) =>
                      updateHeroSecondary(selectedSecondaryIdx, {
                        bgColorEnd: c,
                      })
                    }
                  />
                  <ColorAlphaPicker
                    compact
                    label="Título"
                    value={activeSecondaryBanner.titleColor}
                    defaultHex="#0F172A"
                    onChange={(c) =>
                      updateHeroSecondary(selectedSecondaryIdx, {
                        titleColor: c,
                      })
                    }
                  />
                  <ColorAlphaPicker
                    compact
                    label="Acento % OFF"
                    value={activeSecondaryBanner.accentColor}
                    defaultHex="#111827"
                    onChange={(c) =>
                      updateHeroSecondary(selectedSecondaryIdx, {
                        accentColor: c,
                      })
                    }
                  />
                </div>

                <BannerTransferControls
                  currentSectionKey={transferSectionKey}
                  categories={categories}
                  promoBlocks={promoBlocks}
                  onTransfer={(dest, mode) =>
                    transferBannerToDestination(
                      fromHeroSecondary(activeSecondaryBanner),
                      dest,
                      mode,
                      () => handleRemoveHeroSecondary(selectedSecondaryIdx)
                    )
                  }
                />
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
