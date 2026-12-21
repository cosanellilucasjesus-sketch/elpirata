import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clock,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Link2,
  Maximize2,
  Monitor,
  Palette,
  Plus,
  RotateCcw,
  Sliders,
  Smartphone,
  Sparkles,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DEFAULT_HERO_STYLE_CONFIG,
  HERO_ASPECT_OPTIONS,
  HERO_DESIGN_OPTIONS,
  HERO_MODERN_PRESETS,
  HERO_NO_BACKGROUND_VALUE,
  HERO_SHAPE_OPTIONS,
  HERO_SIZE_OPTIONS,
  HERO_WIDTH_OPTIONS,
  HeroAspectPreset,
  HeroBannerSettings,
  HeroBannerStyleConfig,
  HeroDesignStyle,
  HeroOverlayLayoutConfig,
  HeroPromoCountdownConfig,
  HeroSecondaryBannerConfig,
  HeroSlideConfig,
  HeroInactiveMode,
  sanitizeHeroOverlayLayout,
} from '../../../config/heroBannerConfig';
import { PromoGridBlock } from '../../PromoBannerGrid';
import { HeroBanner } from '../../HeroBanner';
import { CategoryItem, Product } from '../../../types';
import {
  TransferableBannerData,
  fromHeroSlide,
} from '../../../utils/bannerTransfer';
import {
  BannerTransferControls,
  BannerTransferDestination,
} from '../BannerTransferControls';
import { BadgeColorControl } from '../BadgeColorControl';
import { ColorAlphaPicker } from '../ColorAlphaPicker';
import { CloudinaryVideoControls } from '../CloudinaryVideoControls';
import {
  FREE_SHIPPING_COLOR_PRESETS,
  OFFER_BADGE_COLOR_PRESETS,
  sanitizeHexColor,
} from '../../../utils/badgeColors';
import {
  buildProductDetailHref,
  extractProductIdFromLink,
  inferBannerRedirectType,
} from '../../../utils/bannerLinks';
import { normalizeFlashTimerColor } from '../../../utils/timerTheme';
import {
  FlashTimerColorSelector,
  HERO_GRADIENT_PRESETS,
  HeroDraftUpdater,
  SwitchToggle,
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from './BannerStudioShared';
import { BannerRedirectSelector } from './BannerRedirectSelector';

interface HeroMainSectionPanelProps {
  embedded: boolean;
  heroDraft: HeroBannerSettings;
  setHeroDraft: HeroDraftUpdater;
  selectedHeroIdx: number;
  setSelectedHeroIdx: React.Dispatch<React.SetStateAction<number>>;
  activeSlide: HeroSlideConfig | undefined;
  currentCountdown: HeroPromoCountdownConfig;
  currentHeroStyle: HeroBannerStyleConfig;
  heroSecondaryList: HeroSecondaryBannerConfig[];
  heroManualHours: string;
  setHeroManualHours: React.Dispatch<React.SetStateAction<string>>;
  heroInlineViewport: 'desktop' | 'mobile';
  setHeroInlineViewport: (viewport: 'desktop' | 'mobile') => void;
  heroVideoUploadProgress: number | null;
  heroMobileVideoUploadProgress: number | null;
  categories: CategoryItem[];
  products: Product[];
  promoBlocks: PromoGridBlock[];
  updateSlide: (index: number, patch: Partial<HeroSlideConfig>) => void;
  updateHeroStyle: (patch: Partial<HeroBannerStyleConfig>) => void;
  updateCountdown: (patch: Partial<HeroPromoCountdownConfig>) => void;
  applyHeroSlideTimerHours: (
    index: number,
    slide: HeroSlideConfig,
    hours: number
  ) => void;
  handleAddHeroSlide: () => void;
  handleMoveHeroSlide: (index: number, dir: -1 | 1) => void;
  handleJumpHeroSlide: (index: number, targetIndex: number) => void;
  handleRemoveHeroSlide: (index: number) => void;
  onTriggerHeroVideoUpload: () => void;
  onTriggerHeroMobileVideoUpload: () => void;
  onTriggerHeroImageUpload: () => void;
  onTriggerHeroMobileImageUpload: () => void;
  onOpenHeroPreviewModal: () => void;
  onOpenHeroGridSection?: () => void;
  transferBannerToDestination: (
    sourceData: TransferableBannerData,
    destination: BannerTransferDestination,
    mode: 'move' | 'copy',
    onRemoveSource?: () => void
  ) => void;
  showToast: (msg: string) => void;
  sectionTitle?: string;
  sectionDescription?: string;
  transferSectionKey?: string;
  moveDisabledReason?: string;
  hideTimers?: boolean;
}

export const HeroMainSectionPanel: React.FC<HeroMainSectionPanelProps> = ({
  embedded,
  heroDraft,
  setHeroDraft,
  selectedHeroIdx,
  setSelectedHeroIdx,
  activeSlide,
  currentCountdown,
  currentHeroStyle,
  heroSecondaryList,
  heroManualHours,
  setHeroManualHours,
  heroInlineViewport,
  setHeroInlineViewport,
  heroVideoUploadProgress,
  heroMobileVideoUploadProgress,
  categories,
  products,
  promoBlocks,
  updateSlide,
  updateHeroStyle,
  updateCountdown,
  applyHeroSlideTimerHours,
  handleAddHeroSlide,
  handleMoveHeroSlide,
  handleJumpHeroSlide,
  handleRemoveHeroSlide,
  onTriggerHeroVideoUpload,
  onTriggerHeroMobileVideoUpload,
  onTriggerHeroImageUpload,
  onTriggerHeroMobileImageUpload,
  onOpenHeroPreviewModal,
  onOpenHeroGridSection,
  transferBannerToDestination,
  showToast,
  sectionTitle = 'Banner Hero Principal — Placas, Estilo y Temporizador',
  sectionDescription = 'Configurá las diapositivas del carrusel grande, su diseño visual, videos, textos y botones de acción.',
  transferSectionKey = 'hero-main',
  moveDisabledReason = 'La Portada necesita al menos 1 placa principal activa',
  hideTimers = false,
}) => {
  const isCleanDesign = currentHeroStyle.designStyle === 'clean-image';
  const isNoShape = currentHeroStyle.shapePreset === 'none';

  return (
    <div className={embedded ? 'space-y-3 text-xs' : 'space-y-5 text-xs'}>
      {/* Adaptable Hero Switch + Inactive Behavior (Hide or Product Grid) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {sectionTitle}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {sectionDescription}
            </p>
          </div>
          {onOpenHeroGridSection && (
            <button
              type="button"
              onClick={onOpenHeroGridSection}
              className="min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-[#3E8DA0] text-[11px] font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Monitor className="w-3.5 h-3.5 text-[#0EA5E9]" />
              <span>Ir a Cuadrícula 4 Bloques PC</span>
            </button>
          )}
        </div>

        <SwitchToggle
          checked={heroDraft.isActive !== false}
          onChange={(active) => {
            setHeroDraft((prev) => ({
              ...prev,
              isActive: active,
              inactiveMode: prev.inactiveMode || 'product-grid',
            }));
            showToast(
              active
                ? 'Banner Hero principal activado'
                : heroDraft.inactiveMode === 'hidden'
                  ? 'Banner Hero oculto en portada'
                  : 'Banner Hero reemplazado por cuadrícula de productos'
            );
          }}
          label="Banner Hero principal activo en la portada"
          description="Desactivalo para ocultarlo o mostrar una cuadrícula de productos del catálogo en su lugar."
        />

        {heroDraft.isActive === false && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(
                [
                  {
                    id: 'product-grid' as HeroInactiveMode,
                    label: 'Reemplazar por cuadrícula de productos',
                    hint: 'Muestra tarjetas reales del catálogo en lugar del banner.',
                  },
                  {
                    id: 'hidden' as HeroInactiveMode,
                    label: 'Ocultar completamente',
                    hint: 'La portada inicia directamente con los bloques promocionales.',
                  },
                ]
              ).map((opt) => {
                const selected =
                  (heroDraft.inactiveMode || 'product-grid') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setHeroDraft((prev) => ({
                        ...prev,
                        inactiveMode: opt.id,
                      }))
                    }
                    className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/50 text-[#0284C7] dark:text-sky-300'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="block text-xs font-bold">{opt.label}</span>
                    <span className="block text-[10.5px] opacity-80 mt-0.5">
                      {opt.hint}
                    </span>
                  </button>
                );
              })}
            </div>

            {(heroDraft.inactiveMode || 'product-grid') !== 'hidden' && (
              <div className="p-3 rounded-xl border border-sky-200/80 dark:border-sky-900/50 bg-sky-50/45 dark:bg-sky-950/20 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                      Título de la cuadrícula
                    </label>
                    <input
                      type="text"
                      value={heroDraft.replacementGridTitle || ''}
                      onChange={(e) =>
                        setHeroDraft((prev) => ({
                          ...prev,
                          replacementGridTitle: e.target.value,
                        }))
                      }
                      placeholder="Selección Destacada de la Tienda"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                      Subtítulo
                    </label>
                    <input
                      type="text"
                      value={heroDraft.replacementGridSubtitle || ''}
                      onChange={(e) =>
                        setHeroDraft((prev) => ({
                          ...prev,
                          replacementGridSubtitle: e.target.value,
                        }))
                      }
                      placeholder="Productos seleccionados con entrega rápida"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                      Cantidad de tarjetas
                    </label>
                    <div className="grid grid-cols-3 gap-1 p-0.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md">
                      {[4, 6, 8].map((count) => {
                        const selected =
                          (heroDraft.replacementMaxItems || 4) === count;
                        return (
                          <button
                            key={count}
                            type="button"
                            onClick={() =>
                              setHeroDraft((prev) => ({
                                ...prev,
                                replacementMaxItems: count,
                              }))
                            }
                            className={`py-1 rounded text-[11px] font-bold cursor-pointer tabular-nums ${
                              selected
                                ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {count}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {products.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                        Productos elegidos ({(heroDraft.replacementProductIds || []).length || 'automático'})
                      </span>
                      {(heroDraft.replacementProductIds || []).length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setHeroDraft((prev) => ({
                              ...prev,
                              replacementProductIds: [],
                            }))
                          }
                          className="text-[10px] font-bold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer"
                        >
                          Usar selección automática
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1.5 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700">
                      {products
                        .filter((p) => p.isActive !== false)
                        .slice(0, 20)
                        .map((prod) => {
                          const currentIds = heroDraft.replacementProductIds || [];
                          const isChosen = currentIds.includes(prod.id);
                          return (
                            <button
                              key={prod.id}
                              type="button"
                              onClick={() => {
                                setHeroDraft((prev) => {
                                  const prevIds = prev.replacementProductIds || [];
                                  const exists = prevIds.includes(prod.id);
                                  const nextIds = exists
                                    ? prevIds.filter((id) => id !== prod.id)
                                    : [...prevIds, prod.id].slice(0, 8);
                                  return {
                                    ...prev,
                                    replacementProductIds: nextIds,
                                  };
                                });
                              }}
                              className={`px-2 py-1 rounded-md border text-[10.5px] font-semibold transition-colors cursor-pointer truncate max-w-[180px] ${
                                isChosen
                                  ? 'border-[#4BA2B6] bg-sky-100 dark:bg-sky-950 text-[#0284C7] dark:text-sky-300'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                              }`}
                            >
                              {prod.title}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Global Hero Bar: Autoplay + optional Global Countdown Switch */}
      <div
        className={
          hideTimers
            ? 'grid grid-cols-1 gap-3'
            : embedded
              ? 'grid grid-cols-1 lg:grid-cols-2 gap-3'
              : 'grid grid-cols-1 lg:grid-cols-2 gap-4'
        }
      >
        <section className={embedded ? 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 space-y-2.5' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3'}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-[#0EA5E9] mt-0.5 shrink-0" />
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                  Rotación automática (Autoplay)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Segundos por diapositiva (0 desactiva el cambio automático).
                </p>
              </div>
            </div>
            <input
              type="number"
              min={0}
              max={60}
              value={heroDraft.autoplaySeconds}
              onChange={(e) =>
                setHeroDraft((prev) => ({
                  ...prev,
                  autoplaySeconds: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              aria-label="Segundos de autoplay"
              className="w-20 px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-bold text-center text-slate-900 dark:text-white tabular-nums"
            />
          </div>
        </section>

        {!hideTimers && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
          <SwitchToggle
            checked={Boolean(currentCountdown.enabled)}
            onChange={(next) => updateCountdown({ enabled: next })}
            label="Temporizador superior global del HeroBanner"
            description="Muestra una barra superior fija con cuenta regresiva sobre todo el banner principal."
          />
          {currentCountdown.enabled && (
            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={currentCountdown.title}
                  onChange={(e) =>
                    updateCountdown({ title: e.target.value })
                  }
                  placeholder="Título del temporizador global..."
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md text-[11px] text-slate-900 dark:text-white"
                />
                <input
                  type="datetime-local"
                  value={toDateTimeLocalValue(currentCountdown.expiresAt)}
                  onChange={(e) =>
                    updateCountdown({
                      expiresAt: fromDateTimeLocalValue(e.target.value),
                    })
                  }
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md text-[11px] text-slate-900 dark:text-white tabular-nums"
                />
              </div>
              <FlashTimerColorSelector
                label="Color del temporizador superior"
                value={currentCountdown.timerColor}
                defaultColor="orange"
                onChange={(color) => updateCountdown({ timerColor: color })}
                opacity={currentCountdown.timerOpacity ?? 100}
                onOpacityChange={(val) => updateCountdown({ timerOpacity: val })}
              />
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-[#0EA5E9]" />
                    <span>Color de fondo de la barra superior (con transparencia)</span>
                  </span>
                  {(currentCountdown.bgColor || currentCountdown.bgColorEnd) && (
                    <button
                      type="button"
                      onClick={() =>
                        updateCountdown({
                          bgColor: undefined,
                          bgColorEnd: undefined,
                        })
                      }
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Limpiar fondo</span>
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <ColorAlphaPicker
                    compact
                    label="Fondo barra"
                    value={currentCountdown.bgColor}
                    defaultHex="#0F172A"
                    onChange={(c) => updateCountdown({ bgColor: c })}
                  />
                  <ColorAlphaPicker
                    compact
                    label="Fondo 2 (degradado)"
                    value={currentCountdown.bgColorEnd}
                    defaultHex="#1E293B"
                    onChange={(c) => updateCountdown({ bgColorEnd: c })}
                  />
                </div>
              </div>
            </div>
          )}
        </section>
        )}
      </div>

      {/* Modern Hero Designs, Sizes & Shapes Selector */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#0EA5E9]" />
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                Diseños, tamaños y formas modernas del Hero
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Elegí un estilo prearmado, combiná diseño/ancho/forma, o quitá el diseño manteniendo el mismo tamaño.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (isCleanDesign) {
                  updateHeroStyle({
                    designStyle: DEFAULT_HERO_STYLE_CONFIG.designStyle,
                  });
                  showToast('Diseño visual del banner restaurado');
                } else {
                  updateHeroStyle({ designStyle: 'clean-image' });
                  showToast(
                    'Diseño visual quitado: el banner conserva el mismo tamaño y forma'
                  );
                }
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                isCleanDesign
                  ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-[#3E8DA0] hover:text-[#0284C7]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>
                {isCleanDesign
                  ? 'Imagen limpia activa'
                  : 'Quitar diseño (Imagen limpia)'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                updateHeroStyle(DEFAULT_HERO_STYLE_CONFIG);
                showToast('Estilo del banner restablecido a Curva Categorías');
              }}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Estilo estándar
            </button>
          </div>
        </div>

        {/* 1-Click Modern Presets */}
        <div className="space-y-1.5">
          <span className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
            Estilos listos para elegir (1 clic)
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {HERO_MODERN_PRESETS.map((preset) => {
              const isActivePreset =
                currentHeroStyle.designStyle === preset.style.designStyle &&
                currentHeroStyle.sizePreset === preset.style.sizePreset &&
                currentHeroStyle.widthMode === preset.style.widthMode &&
                currentHeroStyle.shapePreset === preset.style.shapePreset;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    updateHeroStyle(preset.style);
                    showToast(`Estilo "${preset.label}" aplicado`);
                  }}
                  className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                    isActivePreset
                      ? 'border-[#4BA2B6] bg-sky-50/90 dark:bg-sky-950/50 ring-1 ring-[#0EA5E9]/40'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <span className="block text-[11px] font-bold text-slate-900 dark:text-white truncate">
                    {preset.label}
                  </span>
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5 line-clamp-2">
                    {preset.tagline}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Granular Design + Size + Width + Shape */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          {/* Diseño visual */}
          <div className="lg:col-span-6 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                <Layers className="w-3.5 h-3.5 text-[#0EA5E9]" />
                <span>Diseño visual</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  if (isCleanDesign) {
                    updateHeroStyle({ designStyle: DEFAULT_HERO_STYLE_CONFIG.designStyle });
                    showToast('Diseño visual activado');
                  } else {
                    updateHeroStyle({ designStyle: 'clean-image' });
                    showToast('Diseño visual quitado · Solo imagen limpia');
                  }
                }}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-bold transition-colors cursor-pointer ${
                  isCleanDesign
                    ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-[#3E8DA0]'
                }`}
              >
                <X className="w-3 h-3" />
                <span>
                  {isCleanDesign ? 'Sin diseño (Imagen limpia)' : 'Quitar diseño visual'}
                </span>
              </button>
            </div>
            {isCleanDesign && (
              <div className="px-2.5 py-1.5 rounded-lg bg-sky-50/80 dark:bg-sky-950/40 border border-sky-200/80 dark:border-sky-800/60 text-[10.5px] text-[#0369A1] dark:text-sky-300">
                Sin diseño visual activo: se muestra tu imagen limpia detrás, conservando el mismo tamaño, letras, textos y botones del banner.
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {HERO_DESIGN_OPTIONS.map((opt) => {
                const selected = currentHeroStyle.designStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateHeroStyle({ designStyle: opt.id })}
                    className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/50 text-[#0284C7] dark:text-sky-300'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    <div className="relative h-7 w-full rounded-md overflow-hidden bg-slate-200 dark:bg-slate-700 mb-1.5 border border-black/5">
                      <div className="absolute inset-0 bg-gradient-to-r from-[#0284C7] to-[#EA580C] opacity-40" />
                      {opt.id === 'curved-split' && (
                        <div className="absolute -left-2 -top-2 w-3/4 h-[140%] rounded-full bg-[#0369A1]" />
                      )}
                      {opt.id === 'bento-glass' && (
                        <div className="absolute left-1.5 top-1.5 bottom-1.5 w-3/5 rounded-sm bg-slate-900/55 border border-white/40" />
                      )}
                      {opt.id === 'angled-diagonal' && (
                        <div
                          className="absolute inset-0 bg-[#0369A1]"
                          style={{ clipPath: 'polygon(0 0, 68% 0, 48% 100%, 0 100%)' }}
                        />
                      )}
                      {opt.id === 'split-editorial' && (
                        <>
                          <div className="absolute inset-y-0 left-0 w-1/2 bg-[#0369A1]" />
                          <div className="absolute inset-y-0 right-0 w-1/2 bg-sky-200 dark:bg-slate-600" />
                        </>
                      )}
                      {opt.id === 'bottom-vignette' && (
                        <div className="absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-slate-950/90 to-transparent" />
                      )}
                      {opt.id === 'minimal-aurora' && (
                        <>
                          <div className="absolute inset-0 bg-gradient-to-br from-[#0369A1] via-[#0284C7] to-[#EA580C]" />
                          <div className="absolute right-1.5 top-1.5 bottom-1.5 w-2/5 rounded-sm bg-white/85 border border-white" />
                        </>
                      )}
                    </div>
                    <span className="block text-[11px] font-bold leading-tight truncate">
                      {opt.label}
                    </span>
                    <span className="block text-[9.5px] opacity-75 leading-tight mt-0.5 line-clamp-1">
                      {opt.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tamaño + Ancho + Forma */}
          <div className="lg:col-span-6 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Tamaño (Alto) */}
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  <Maximize2 className="w-3.5 h-3.5 text-[#0EA5E9]" />
                  <span>Tamaño (Alto)</span>
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {HERO_SIZE_OPTIONS.map((sz) => {
                    const selected = currentHeroStyle.sizePreset === sz.id;
                    return (
                      <button
                        key={sz.id}
                        type="button"
                        onClick={() => updateHeroStyle({ sizePreset: sz.id })}
                        className={`px-2.5 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/50 text-[#0284C7] dark:text-sky-300'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="block text-[11px] font-bold leading-tight">
                          {sz.label}
                        </span>
                        <span className="block text-[9.5px] opacity-75">
                          {sz.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ancho */}
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  <LayoutGrid className="w-3.5 h-3.5 text-[#0EA5E9]" />
                  <span>Ancho en pantalla</span>
                </span>
                <div className="grid grid-cols-1 gap-1">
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
                        className={`px-2.5 py-1 rounded-lg border flex items-center justify-between transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/50 text-[#0284C7] dark:text-sky-300'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="text-[11px] font-bold">{w.label}</span>
                        <span className="text-[9.5px] opacity-75">{w.hint}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Dimensiones Precisas */}
            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-100">
                  <Sliders className="w-3.5 h-3.5 text-[#0EA5E9]" />
                  <span>Dimensiones precisas y proporción (PC / Móvil)</span>
                </span>
                {(currentHeroStyle.aspectPreset &&
                  currentHeroStyle.aspectPreset !== 'auto') ||
                currentHeroStyle.desktopHeightPx ||
                currentHeroStyle.mobileHeightPx ||
                currentHeroStyle.customMaxWidthPx ? (
                  <button
                    type="button"
                    onClick={() =>
                      updateHeroStyle({
                        aspectPreset: 'auto',
                        desktopHeightPx: undefined,
                        mobileHeightPx: undefined,
                        customMaxWidthPx: undefined,
                        widthMode:
                          currentHeroStyle.widthMode === 'custom'
                            ? 'contained'
                            : currentHeroStyle.widthMode,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Restablecer medidas</span>
                  </button>
                ) : null}
              </div>

              <div className="space-y-1">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Proporción predeterminada
                </span>
                <div className="flex flex-wrap gap-1">
                  {HERO_ASPECT_OPTIONS.map((opt) => {
                    const selected =
                      (currentHeroStyle.aspectPreset || 'auto') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        title={opt.hint}
                        onClick={() =>
                          updateHeroStyle({
                            aspectPreset: opt.id as HeroAspectPreset,
                            ...(opt.id !== 'custom' && opt.id !== 'auto'
                              ? heroInlineViewport === 'desktop'
                                ? { desktopHeightPx: undefined }
                                : { mobileHeightPx: undefined }
                              : {}),
                          })
                        }
                        className={`px-2 py-1 rounded-md border text-[10.5px] font-bold cursor-pointer transition-colors ${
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Alto PC */}
                <div
                  className={`space-y-1 p-2 rounded-lg border transition-colors ${
                    heroInlineViewport === 'desktop'
                      ? 'border-sky-300 dark:border-sky-800 bg-sky-50/45 dark:bg-sky-950/20'
                      : 'border-slate-200/70 dark:border-slate-800/70 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1">
                      <Monitor className="w-3 h-3 text-[#0EA5E9]" />
                      <span>Alto Escritorio:</span>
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
                        className="text-[10px] font-semibold text-slate-500 hover:text-slate-200 cursor-pointer"
                      >
                        Auto
                      </button>
                    )}
                  </div>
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
                    aria-label="Alto del banner Hero en Escritorio"
                    className="w-full accent-[#0EA5E9] cursor-pointer"
                  />
                </div>

                {/* Alto Móvil */}
                <div
                  className={`space-y-1 p-2 rounded-lg border transition-colors ${
                    heroInlineViewport === 'mobile'
                      ? 'border-orange-300 dark:border-orange-800 bg-orange-50/45 dark:bg-orange-950/20'
                      : 'border-slate-200/70 dark:border-slate-800/70 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1">
                      <Smartphone className="w-3 h-3 text-[#EA580C]" />
                      <span>Alto Móvil:</span>
                      <span className="text-[#EA580C] tabular-nums">
                        {currentHeroStyle.mobileHeightPx
                          ? `${currentHeroStyle.mobileHeightPx} px`
                          : 'Auto'}
                      </span>
                    </span>
                    {currentHeroStyle.mobileHeightPx && (
                      <button
                        type="button"
                        onClick={() => updateHeroStyle({ mobileHeightPx: undefined })}
                        className="text-[10px] font-semibold text-slate-500 hover:text-slate-200 cursor-pointer"
                      >
                        Auto
                      </button>
                    )}
                  </div>
                  <input
                    type="range"
                    min={130}
                    max={420}
                    step={4}
                    value={currentHeroStyle.mobileHeightPx ?? 200}
                    onChange={(e) =>
                      updateHeroStyle({ mobileHeightPx: Number(e.target.value) })
                    }
                    aria-label="Alto del banner Hero en Móvil"
                    className="w-full accent-[#EA580C] cursor-pointer"
                  />
                </div>
              </div>

              {currentHeroStyle.widthMode === 'custom' && (
                <div className="space-y-1 pt-1 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      Ancho máximo personalizado (PC):{' '}
                      <span className="text-[#0EA5E9] tabular-nums">
                        {currentHeroStyle.customMaxWidthPx ?? 1280} px
                      </span>
                    </span>
                    <div className="flex items-center gap-1">
                      {[960, 1140, 1280, 1440].map((px) => (
                        <button
                          key={px}
                          type="button"
                          onClick={() => updateHeroStyle({ customMaxWidthPx: px })}
                          className="px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-[9.5px] font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
                        >
                          {px}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="range"
                    min={720}
                    max={1600}
                    step={10}
                    value={currentHeroStyle.customMaxWidthPx ?? 1280}
                    onChange={(e) =>
                      updateHeroStyle({ customMaxWidthPx: Number(e.target.value) })
                    }
                    aria-label="Ancho máximo personalizado del Hero"
                    className="w-full accent-[#0EA5E9] cursor-pointer"
                  />
                </div>
              )}
            </div>

            {/* Forma del contenedor */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  <Square className="w-3.5 h-3.5 text-[#0EA5E9]" />
                  <span>Forma del banner</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (isNoShape) {
                      updateHeroStyle({ shapePreset: DEFAULT_HERO_STYLE_CONFIG.shapePreset });
                      showToast('Forma del contenedor restaurada');
                    } else {
                      updateHeroStyle({ shapePreset: 'none' });
                      showToast('Forma del contenedor quitada');
                    }
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-bold transition-colors cursor-pointer ${
                    isNoShape
                      ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-[#3E8DA0]'
                  }`}
                >
                  <X className="w-3 h-3" />
                  <span>{isNoShape ? 'Sin forma (Limpia)' : 'Quitar forma'}</span>
                </button>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {HERO_SHAPE_OPTIONS.map((sh) => {
                  const selected = currentHeroStyle.shapePreset === sh.id;
                  const previewShapeClass =
                    sh.id === 'pill-organic'
                      ? 'rounded-xl'
                      : sh.id === 'sharp-editorial'
                        ? 'rounded-none'
                        : sh.id === 'asymmetric-wave'
                          ? 'rounded-tl-xl rounded-tr-xs rounded-br-xl rounded-bl-xs'
                          : sh.id === 'framed-floating'
                            ? 'rounded-lg ring-1 ring-inset ring-white/70'
                            : sh.id === 'chamfer-tech'
                              ? 'rounded-none'
                              : 'rounded-lg';
                  return (
                    <button
                      key={sh.id}
                      type="button"
                      onClick={() => updateHeroStyle({ shapePreset: sh.id })}
                      title={sh.description}
                      className={`p-2 rounded-lg border flex flex-col items-center gap-1 text-center transition-all cursor-pointer ${
                        selected
                          ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/50 text-[#0284C7] dark:text-sky-300'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                      }`}
                    >
                      <span
                        style={
                          sh.id === 'chamfer-tech'
                            ? {
                                clipPath:
                                  'polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)',
                              }
                            : undefined
                        }
                        className={`w-10 h-5 bg-gradient-to-r from-[#0284C7] to-[#EA580C] block ${previewShapeClass}`}
                      />
                      <span className="text-[10px] font-bold leading-tight truncate max-w-full">
                        {sh.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Hero Slides Selector Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {heroDraft.slides.map((s, idx) => {
              const selected = idx === selectedHeroIdx;
              const slideVisible = s.isActive !== false;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedHeroIdx(idx)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-left transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                    selected
                      ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/50 text-[#0284C7] dark:text-sky-300 font-bold'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium'
                  } ${!slideVisible ? 'opacity-60' : ''}`}
                >
                  <span className="text-[10px] opacity-75 tabular-nums">#{idx + 1}</span>
                  <span className="max-w-[140px] truncate">
                    {s.title || `Diapositiva ${idx + 1}`}
                  </span>
                  {!slideVisible && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[9px] font-bold">
                      Oculta
                    </span>
                  )}
                  {!hideTimers && s.showTimer && <Clock className="w-3 h-3 text-[#EA580C]" />}
                  {s.mobileImage?.trim() && (
                    <span
                      title="Tiene imagen optimizada para móvil"
                      className="inline-flex items-center"
                    >
                      <Smartphone className="w-3 h-3 text-emerald-500" />
                    </span>
                  )}
                  {s.mediaMode === 'video' && s.videoUrl && (
                    <Film className="w-3 h-3 text-[#0EA5E9]" />
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleAddHeroSlide}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 border border-sky-200 dark:border-sky-800 text-[#0284C7] dark:text-sky-300 font-bold whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nueva diapositiva</span>
          </button>
        </div>

        {activeSlide && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Hero Live Preview + Controls */}
            <div className="xl:col-span-5 space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    Vista previa en vivo (Placa #{selectedHeroIdx + 1})
                  </span>
                  <div
                    role="group"
                    aria-label="Cambiar vista previa entre Escritorio y Móvil"
                    className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    <button
                      type="button"
                      onClick={() => setHeroInlineViewport('desktop')}
                      aria-pressed={heroInlineViewport === 'desktop'}
                      className={`px-2 py-0.5 rounded text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                        heroInlineViewport === 'desktop'
                          ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Monitor className="w-3 h-3" />
                      <span>Escritorio</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeroInlineViewport('mobile')}
                      aria-pressed={heroInlineViewport === 'mobile'}
                      className={`px-2 py-0.5 rounded text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                        heroInlineViewport === 'mobile'
                          ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Smartphone className="w-3 h-3" />
                      <span>Móvil</span>
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1 max-w-full">
                  <button
                    type="button"
                    onClick={() => {
                      const nextVisible = activeSlide.isActive === false;
                      updateSlide(selectedHeroIdx, { isActive: nextVisible });
                      showToast(
                        nextVisible
                          ? `Placa #${selectedHeroIdx + 1} activada`
                          : `Placa #${selectedHeroIdx + 1} ocultada sin borrar su diseño`
                      );
                    }}
                    className={`min-h-[28px] inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10.5px] font-bold cursor-pointer mr-1 ${
                      activeSlide.isActive === false
                        ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                        : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                    }`}
                    title="Activar o desactivar esta diapositiva sin perder su configuración"
                  >
                    {activeSlide.isActive === false ? (
                      <EyeOff className="w-3 h-3" />
                    ) : (
                      <Eye className="w-3 h-3" />
                    )}
                    <span>{activeSlide.isActive === false ? 'Oculta' : 'Activa'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenHeroPreviewModal}
                    className="min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 text-[#0284C7] dark:text-sky-300 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 mr-1"
                    title="Abrir vista previa exacta con dimensiones del sitio"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Vista Previa</span>
                  </button>
                  {heroDraft.slides.length > 1 && (
                    <select
                      value={selectedHeroIdx}
                      onChange={(e) =>
                        handleJumpHeroSlide(selectedHeroIdx, Number(e.target.value))
                      }
                      aria-label="Elegir posición secuencial de esta placa"
                      title="Mover directamente a posición"
                      className="h-7 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10.5px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      {heroDraft.slides.map((_, posIdx) => (
                        <option key={posIdx} value={posIdx}>
                          Pos #{posIdx + 1}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    disabled={selectedHeroIdx === 0}
                    onClick={() => handleMoveHeroSlide(selectedHeroIdx, -1)}
                    aria-label="Mover diapositiva antes"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={selectedHeroIdx === heroDraft.slides.length - 1}
                    onClick={() => handleMoveHeroSlide(selectedHeroIdx, 1)}
                    aria-label="Mover diapositiva después"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={heroDraft.slides.length <= 1}
                    onClick={() => handleRemoveHeroSlide(selectedHeroIdx)}
                    aria-label="Eliminar diapositiva"
                    className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 disabled:opacity-35 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-950/60 overflow-hidden p-2">
                <div
                  className={
                    heroInlineViewport === 'mobile'
                      ? 'max-w-[390px] mx-auto rounded-[20px] border-2 border-slate-700/80 dark:border-slate-600 bg-white dark:bg-slate-950 shadow-md overflow-hidden transition-all'
                      : 'w-full transition-all'
                  }
                >
                  {(() => {
                    const visibleSlides = heroDraft.slides.filter(
                      (s) => s.isActive !== false
                    );
                    const previewSlides =
                      activeSlide.isActive === false
                        ? [{ ...activeSlide, isActive: true }]
                        : visibleSlides.length > 0
                          ? visibleSlides
                          : [{ ...activeSlide, isActive: true }];
                    const visibleIdx = Math.max(
                      0,
                      previewSlides.findIndex((s) => s.id === activeSlide.id)
                    );
                    return (
                      <HeroBanner
                        slides={previewSlides}
                        initialSlideIndex={visibleIdx}
                        autoplaySeconds={0}
                        countdown={currentCountdown}
                        styleConfig={currentHeroStyle}
                        isActive={heroDraft.isActive !== false}
                        inactiveMode={heroDraft.inactiveMode || 'product-grid'}
                        replacementGridTitle={heroDraft.replacementGridTitle}
                        replacementGridSubtitle={heroDraft.replacementGridSubtitle}
                        replacementProductIds={heroDraft.replacementProductIds}
                        replacementMaxItems={heroDraft.replacementMaxItems}
                        showSecondaryBanners={heroDraft.showSecondaryBanners !== false}
                        secondaryBanners={heroSecondaryList}
                        products={products}
                        previewViewport={heroInlineViewport}
                        onSelectCategory={() => {}}
                      />
                    );
                  })()}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300 px-0.5">
                {(() => {
                  const primaryType = inferBannerRedirectType({
                    redirectType: activeSlide.redirectType,
                    productId: activeSlide.productId,
                    categoryId: activeSlide.targetCategory,
                    linkUrl: activeSlide.linkUrl,
                  });
                  const prodId =
                    (activeSlide.productId || '').trim() ||
                    extractProductIdFromLink(activeSlide.linkUrl);
                  const prod = prodId
                    ? products.find((p) => p.id === prodId)
                    : undefined;
                  const cat = categories.find(
                    (c) => c.id === (activeSlide.targetCategory || 'all')
                  );
                  return (
                    <span className="truncate font-semibold">
                      {primaryType === 'product'
                        ? prod
                          ? `Destino: Producto · ${prod.title}`
                          : 'Destino: Producto sin asignar'
                        : `Destino: Categoría · ${cat?.label || 'Toda la tienda'}`}
                    </span>
                  );
                })()}
              </div>
            </div>

            {/* Hero Slide Config Columns */}
            <div className="xl:col-span-7 space-y-4 min-w-0">
              {/* 1. Custom Design / Colors Toggle */}
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-3">
                <SwitchToggle
                  checked={
                    activeSlide.customColorsEnabled !== false &&
                    activeSlide.bgGradient !== HERO_NO_BACKGROUND_VALUE
                  }
                  onChange={(enabled) => {
                    updateSlide(selectedHeroIdx, {
                      customColorsEnabled: enabled,
                      bgGradient:
                        enabled &&
                        (!activeSlide.bgGradient ||
                          activeSlide.bgGradient === HERO_NO_BACKGROUND_VALUE)
                          ? HERO_GRADIENT_PRESETS[0].value
                          : activeSlide.bgGradient,
                    });
                    showToast(
                      enabled
                        ? 'Diseño y colores personalizados activados'
                        : 'Banner vuelto al estado limpio neutro'
                    );
                  }}
                  label="Diseño y colores personalizados"
                  description="Al desactivar, el banner vuelve a un estado limpio neutro sin degradados ni colores llamativos."
                />

                {activeSlide.customColorsEnabled !== false &&
                  activeSlide.bgGradient !== HERO_NO_BACKGROUND_VALUE && (
                    <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-700">
                      <div className="flex flex-wrap items-center gap-2">
                        <Palette className="w-4 h-4 text-[#0EA5E9] shrink-0" />
                        <select
                          value={
                            activeSlide.bgGradient === HERO_NO_BACKGROUND_VALUE
                              ? HERO_GRADIENT_PRESETS[0].value
                              : activeSlide.bgGradient
                          }
                          onChange={(e) =>
                            updateSlide(selectedHeroIdx, {
                              customColorsEnabled: true,
                              bgGradient: e.target.value,
                            })
                          }
                          className="flex-1 min-w-0 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white cursor-pointer"
                        >
                          {HERO_GRADIENT_PRESETS.map((g) => (
                            <option key={g.value} value={g.value}>
                              {g.label}
                            </option>
                          ))}
                        </select>
                        {heroDraft.slides.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const copiedBg = sanitizeHexColor(activeSlide.bgColor);
                              const copiedBgEnd = sanitizeHexColor(
                                activeSlide.bgColorEnd
                              );
                              setHeroDraft((prev) => ({
                                ...prev,
                                slides: prev.slides.map((s) => ({
                                  ...s,
                                  customColorsEnabled: true,
                                  bgOpacity: activeSlide.bgOpacity,
                                  bgColor: copiedBg,
                                  bgColorEnd: copiedBgEnd,
                                  bgGradient:
                                    activeSlide.bgGradient ===
                                    HERO_NO_BACKGROUND_VALUE
                                      ? HERO_GRADIENT_PRESETS[0].value
                                      : activeSlide.bgGradient,
                                })),
                              }));
                              showToast(
                                'Estilo y fondo aplicados a todas las diapositivas'
                              );
                            }}
                            className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
                          >
                            Aplicar a todas
                          </button>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                            Color de fondo personalizado (con transparencia)
                          </span>
                          {(activeSlide.bgColor || activeSlide.bgColorEnd) && (
                            <button
                              type="button"
                              onClick={() =>
                                updateSlide(selectedHeroIdx, {
                                  bgColor: undefined,
                                  bgColorEnd: undefined,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Limpiar fondo</span>
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <ColorAlphaPicker
                            compact
                            label="Fondo principal"
                            value={activeSlide.bgColor}
                            defaultHex="#0F172A"
                            onChange={(c) =>
                              updateSlide(selectedHeroIdx, {
                                customColorsEnabled: true,
                                bgColor: c,
                              })
                            }
                          />
                          <ColorAlphaPicker
                            compact
                            label="Fondo 2 (degradado)"
                            value={activeSlide.bgColorEnd}
                            defaultHex="#0284C7"
                            onChange={(c) =>
                              updateSlide(selectedHeroIdx, {
                                customColorsEnabled: true,
                                bgColorEnd: c,
                              })
                            }
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 shrink-0">
                          Transparencia fondo/color:
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={Math.round(
                            (typeof activeSlide.bgOpacity === 'number'
                              ? activeSlide.bgOpacity
                              : 0.95) * 100
                          )}
                          onChange={(e) =>
                            updateSlide(selectedHeroIdx, {
                              bgOpacity: Number(e.target.value) / 100,
                            })
                          }
                          className="flex-1 h-1.5 accent-[#0EA5E9] cursor-pointer"
                        />
                        <span className="text-[11px] font-bold tabular-nums text-slate-700 dark:text-slate-200 w-9 text-right">
                          {Math.round(
                            (typeof activeSlide.bgOpacity === 'number'
                              ? activeSlide.bgOpacity
                              : 0.95) * 100
                          )}
                          %
                        </span>
                      </div>
                    </div>
                  )}

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                  <Layers className="w-4 h-4 text-[#0EA5E9] shrink-0" />
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Diseño de esta placa:
                  </span>
                  <select
                    value={activeSlide.designStyle || ''}
                    onChange={(e) =>
                      updateSlide(selectedHeroIdx, {
                        designStyle: e.target.value
                          ? (e.target.value as HeroDesignStyle)
                          : undefined,
                      })
                    }
                    className="flex-1 min-w-0 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white cursor-pointer"
                  >
                    <option value="">
                      Usar diseño global ({currentHeroStyle.designStyle === 'clean-image' ? 'Imagen limpia · Sin diseño' : HERO_DESIGN_OPTIONS.find((o) => o.id === currentHeroStyle.designStyle)?.label || 'Curva Orgánica'})
                    </option>
                    <option value="clean-image">
                      Solo esta placa: Sin diseño (Imagen limpia)
                    </option>
                    {HERO_DESIGN_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        Solo esta placa: {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 2. Per-Banner Timer Toggle & Settings */}
              {!hideTimers && (
              <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20 space-y-3">
                <SwitchToggle
                  checked={Boolean(activeSlide.showTimer)}
                  onChange={(enabled) => {
                    if (enabled) {
                      applyHeroSlideTimerHours(
                        selectedHeroIdx,
                        activeSlide,
                        activeSlide.timerHours || 24
                      );
                    } else {
                      updateSlide(selectedHeroIdx, { showTimer: false });
                    }
                  }}
                  label="Activar temporizador en este banner"
                  description="Mostrá un reloj de cuenta regresiva individual dentro de esta diapositiva."
                />

                {activeSlide.showTimer && (
                  <div className="space-y-2 pt-2 border-t border-amber-200/70 dark:border-amber-900/40">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {([24, 48, 72] as const).map((h) => (
                        <button
                          key={h}
                          type="button"
                          onClick={() =>
                            applyHeroSlideTimerHours(
                              selectedHeroIdx,
                              activeSlide,
                              h
                            )
                          }
                          className={`px-2.5 py-1 rounded-md font-bold text-[11px] border cursor-pointer tabular-nums ${
                            activeSlide.timerHours === h
                              ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                              : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {h}h
                        </button>
                      ))}
                      <div className="flex flex-wrap items-center gap-1 sm:ml-auto">
                        <input
                          type="number"
                          min={1}
                          max={999}
                          value={heroManualHours}
                          onChange={(e) => setHeroManualHours(e.target.value)}
                          className="w-16 px-2 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-[11px] font-semibold tabular-nums text-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const parsed = Number(heroManualHours);
                            if (!Number.isFinite(parsed) || parsed < 1) {
                              showToast('Ingresá horas entre 1 y 999');
                              return;
                            }
                            applyHeroSlideTimerHours(
                              selectedHeroIdx,
                              activeSlide,
                              parsed
                            );
                          }}
                          className="px-2.5 py-1 rounded-md bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] font-bold text-[11px] cursor-pointer"
                        >
                          Fijar horas
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={activeSlide.timerLabel || ''}
                        onChange={(e) =>
                          updateSlide(selectedHeroIdx, {
                            timerLabel: e.target.value,
                          })
                        }
                        placeholder="Etiqueta (ej: Termina en)"
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-[11px] text-slate-900 dark:text-white"
                      />
                      <input
                        type="datetime-local"
                        value={toDateTimeLocalValue(activeSlide.timerExpiresAt)}
                        onChange={(e) => {
                          const parsed = new Date(e.target.value);
                          if (Number.isNaN(parsed.getTime())) return;
                          const diffHrs = Math.max(
                            1,
                            Math.round((parsed.getTime() - Date.now()) / 3600_000)
                          );
                          setHeroManualHours(String(diffHrs));
                          updateSlide(selectedHeroIdx, {
                            showTimer: true,
                            timerHours: diffHrs,
                            timerExpiresAt: parsed.toISOString(),
                          });
                        }}
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-[11px] tabular-nums text-slate-900 dark:text-white"
                      />
                    </div>

                    <FlashTimerColorSelector
                      label="Color del temporizador de esta placa"
                      value={activeSlide.timerColor}
                      defaultColor={
                        activeSlide.customColorsEnabled === false ||
                        activeSlide.bgGradient === HERO_NO_BACKGROUND_VALUE
                          ? 'clean'
                          : 'amber'
                      }
                      onChange={(color) =>
                        updateSlide(selectedHeroIdx, { timerColor: color })
                      }
                      opacity={activeSlide.timerOpacity ?? 100}
                      onOpacityChange={(val) =>
                        updateSlide(selectedHeroIdx, { timerOpacity: val })
                      }
                      onApplyAll={
                        heroDraft.slides.length > 1
                          ? () => {
                              const targetColor =
                                normalizeFlashTimerColor(activeSlide.timerColor) ||
                                'amber';
                              const targetOpacity = activeSlide.timerOpacity ?? 100;
                              setHeroDraft((prev) => ({
                                ...prev,
                                slides: prev.slides.map((s) => ({
                                  ...s,
                                  timerColor: targetColor,
                                  timerOpacity: targetOpacity,
                                })),
                              }));
                              showToast('Color y transparencia aplicados a todas las placas');
                            }
                          : undefined
                      }
                      applyAllLabel="Aplicar a todas las placas"
                    />
                  </div>
                )}
              </div>
              )}

              {/* 3. Video/Image Upload, Cloudinary Framing & PC->Mobile Sync */}
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5">
                <CloudinaryVideoControls
                  label={`Video o Imagen — Placa Principal #${selectedHeroIdx + 1}`}
                  mediaMode={activeSlide.mediaMode === 'video' ? 'video' : 'image'}
                  onChangeMediaMode={(mode) =>
                    updateSlide(selectedHeroIdx, { mediaMode: mode })
                  }
                  imageUrl={activeSlide.image}
                  mobileImageUrl={
                    activeSlide.mobileIndependent ? activeSlide.mobileImage : undefined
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
                      val === '[Archivo de video guardado en almacenamiento local]' ||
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
                    updateSlide(selectedHeroIdx, { videoCloudinary: nextCfg })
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
                />

                {/* Imagen / póster de la vista activa */}
                <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-100">
                      {heroInlineViewport === 'mobile' ? (
                        <Smartphone className="w-3.5 h-3.5 text-[#EA580C]" />
                      ) : (
                        <Monitor className="w-3.5 h-3.5 text-[#0EA5E9]" />
                      )}
                      <span>
                        Imagen principal / póster ({heroInlineViewport === 'mobile' ? 'Vista Móvil' : 'Vista Escritorio'})
                      </span>
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      WebP automático
                    </span>
                  </div>
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                    <div className="w-14 h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
                      {activeSlide.image ? (
                        <img
                          src={activeSlide.image}
                          alt="Vista principal"
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <ImageIcon className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                    <input
                      type="text"
                      value={activeSlide.image}
                      onChange={(e) => {
                        updateSlide(selectedHeroIdx, { image: e.target.value });
                      }}
                      placeholder="URL o ruta de imagen / póster..."
                      className="flex-1 min-w-0 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-[11px] text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={onTriggerHeroImageUpload}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-[11px] cursor-pointer whitespace-nowrap"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Subir foto</span>
                    </button>
                  </div>
                </div>

                {/* Sincronización automática PC -> Móvil */}
                <div className="p-2.5 rounded-lg border border-sky-200/80 dark:border-sky-900/50 bg-sky-50/45 dark:bg-sky-950/20 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-100">
                        <Smartphone className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400" />
                        <span>
                          {activeSlide.mobileIndependent
                            ? 'Móvil con archivo multimedia propio (manual)'
                            : 'Móvil sincronizado automáticamente con PC'}
                        </span>
                      </span>
                      <p className="text-[10px] text-slate-600 dark:text-slate-400">
                        {activeSlide.mobileIndependent
                          ? 'Los enlaces, colores y textos siguen sincronizados, pero el archivo móvil es independiente.'
                          : 'Cada cambio de enlace, tarjeta, recorte o multimedia en PC actualiza Móvil manteniendo su propio alto y diseño.'}
                      </p>
                    </div>
                    <SwitchToggle
                      checked={Boolean(activeSlide.mobileIndependent)}
                      onChange={(independent) => {
                        updateSlide(selectedHeroIdx, {
                          mobileIndependent: independent,
                          ...(!independent
                            ? { mobileImage: undefined, mobileVideoUrl: undefined }
                            : {}),
                        });
                        showToast(
                          independent
                            ? 'Modo archivo móvil propio activado'
                            : 'Móvil resincronizado automáticamente con PC'
                        );
                      }}
                      label="Archivo distinto en Móvil"
                    />
                  </div>

                  {activeSlide.mobileIndependent && (
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-1 border-t border-sky-200/60 dark:border-sky-900/40">
                      <div className="w-11 h-11 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shrink-0 flex items-center justify-center">
                        {activeSlide.mobileImage?.trim() ? (
                          <img
                            src={activeSlide.mobileImage}
                            alt="Vista móvil"
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <Smartphone className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                      <input
                        type="text"
                        value={activeSlide.mobileImage || ''}
                        onChange={(e) => {
                          updateSlide(selectedHeroIdx, {
                            mobileIndependent: true,
                            mobileImage: e.target.value,
                          });
                          if (e.target.value.trim()) {
                            setHeroInlineViewport('mobile');
                          }
                        }}
                        placeholder="URL o subí imagen exclusiva solo para teléfonos (máx. 720px WebP)..."
                        className="flex-1 min-w-0 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-[11px] text-slate-900 dark:text-white"
                      />
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={onTriggerHeroMobileImageUpload}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] font-semibold text-[11px] cursor-pointer whitespace-nowrap"
                        >
                          <Upload className="w-3 h-3" />
                          <span>Subir Móvil</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateSlide(selectedHeroIdx, {
                              mobileIndependent: false,
                              mobileImage: undefined,
                              mobileVideoUrl: undefined,
                            });
                            showToast('Móvil sincronizado nuevamente con PC');
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 font-semibold text-[11px] cursor-pointer whitespace-nowrap"
                        >
                          <X className="w-3 h-3" />
                          <span>Sincronizar</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 3B. Overlay Card Size, Position & Distribution Studio */}
              {(() => {
                const ol: HeroOverlayLayoutConfig = activeSlide.overlayLayout || {};
                const updateOverlay = (patch: Partial<HeroOverlayLayoutConfig>) => {
                  updateSlide(selectedHeroIdx, {
                    overlayLayout: sanitizeHeroOverlayLayout({
                      ...(activeSlide.overlayLayout || {}),
                      ...patch,
                    }),
                  });
                };
                const hPos = ol.horizontalAlign || 'left';
                const vPos = ol.verticalAlign || 'center';
                const textAlign = ol.textAlign || 'left';
                const cardWidthPct = ol.cardWidthPct;
                const cardScale = ol.cardScale || 'standard';
                const mediaSide = ol.mediaSide || 'right';
                const cardSurface = ol.cardSurface || 'auto';
                const cardOpacity =
                  typeof ol.cardOpacity === 'number' ? ol.cardOpacity : 88;

                return (
                  <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/90 text-slate-100 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] font-extrabold text-white">
                        <LayoutGrid className="w-3.5 h-3.5 text-sky-400" />
                        <span>
                          Tarjeta Superpuesta: Tamaño, Posición y Distribución
                        </span>
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {heroDraft.slides.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const syncedLayout = sanitizeHeroOverlayLayout(
                                activeSlide.overlayLayout
                              );
                              setHeroDraft((prev) => ({
                                ...prev,
                                slides: prev.slides.map((s) => ({
                                  ...s,
                                  overlayLayout: syncedLayout,
                                })),
                              }));
                              showToast(
                                'Distribución de tarjeta aplicada a todas las placas'
                              );
                            }}
                            className="px-2 py-1 rounded-md border border-sky-500/40 bg-[#4BA2B6]/15 hover:bg-[#3E8DA0]/25 text-sky-300 text-[10px] font-bold cursor-pointer"
                          >
                            Aplicar a todas
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            updateSlide(selectedHeroIdx, {
                              overlayLayout: undefined,
                            });
                            showToast('Tarjeta restablecida a valores automáticos');
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 text-[10px] font-semibold cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Restablecer</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {/* Matriz 3x3 Posición en el banner */}
                      <div className="p-2.5 rounded-lg border border-slate-800 bg-slate-900/80 space-y-2">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Posición en el Banner (3×3)
                        </span>
                        <div className="grid grid-cols-3 gap-1 max-w-[210px]">
                          {(
                            [
                              ['top', 'left', 'Sup. Izq'],
                              ['top', 'center', 'Sup. Centro'],
                              ['top', 'right', 'Sup. Der'],
                              ['center', 'left', 'Centro Izq'],
                              ['center', 'center', 'Centro'],
                              ['center', 'right', 'Centro Der'],
                              ['bottom', 'left', 'Inf. Izq'],
                              ['bottom', 'center', 'Inf. Centro'],
                              ['bottom', 'right', 'Inf. Der'],
                            ] as const
                          ).map(([v, h, label]) => {
                            const active = vPos === v && hPos === h;
                            return (
                              <button
                                key={`${v}-${h}`}
                                type="button"
                                onClick={() =>
                                  updateOverlay({
                                    verticalAlign: v,
                                    horizontalAlign: h,
                                  })
                                }
                                title={label}
                                className={`h-7 rounded border text-[9.5px] font-bold cursor-pointer transition-colors ${
                                  active
                                    ? 'border-[#4BA2B6] bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                                    : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-[#4BA2B6] hover:border-slate-500'
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                        <div className="space-y-1 pt-1">
                          <span className="block text-[10px] font-bold text-slate-400">
                            Alineación interna del texto y botones
                          </span>
                          <div className="grid grid-cols-3 gap-1">
                            {(
                              [
                                { id: 'left', label: 'Izquierda' },
                                { id: 'center', label: 'Centrado' },
                                { id: 'right', label: 'Derecha' },
                              ] as const
                            ).map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => updateOverlay({ textAlign: opt.id })}
                                className={`py-1 rounded border text-[10px] font-bold cursor-pointer ${
                                  textAlign === opt.id
                                    ? 'border-[#4BA2B6] bg-[#4BA2B6]/20 text-sky-300'
                                    : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-white'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Ancho, Escala & Lado de Media */}
                      <div className="p-2.5 rounded-lg border border-slate-800 bg-slate-900/80 space-y-2.5">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="font-bold text-slate-300">
                              Ancho de la tarjeta:{' '}
                              <span className="text-sky-400 tabular-nums">
                                {typeof cardWidthPct === 'number'
                                  ? `${cardWidthPct}%`
                                  : 'Auto'}
                              </span>
                            </span>
                            {typeof cardWidthPct === 'number' && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateOverlay({ cardWidthPct: undefined })
                                }
                                className="text-[10px] font-semibold text-slate-400 hover:text-white cursor-pointer"
                              >
                                Auto
                              </button>
                            )}
                          </div>
                          <input
                            type="range"
                            min={35}
                            max={100}
                            step={1}
                            value={typeof cardWidthPct === 'number' ? cardWidthPct : 60}
                            onChange={(e) =>
                              updateOverlay({
                                cardWidthPct: Number(e.target.value),
                              })
                            }
                            aria-label="Ancho de la tarjeta superpuesta en porcentaje"
                            className="w-full h-1.5 accent-[#0EA5E9] cursor-pointer"
                          />
                        </div>

                        <div className="space-y-1">
                          <span className="block text-[10px] font-bold text-slate-400">
                            Tamaño y espaciado de la tarjeta
                          </span>
                          <div className="grid grid-cols-3 gap-1">
                            {(
                              [
                                { id: 'compact', label: 'Compacto' },
                                { id: 'standard', label: 'Estándar' },
                                { id: 'large', label: 'Grande' },
                              ] as const
                            ).map((sc) => (
                              <button
                                key={sc.id}
                                type="button"
                                onClick={() => updateOverlay({ cardScale: sc.id })}
                                className={`py-1 rounded border text-[10px] font-bold cursor-pointer ${
                                  cardScale === sc.id
                                    ? 'border-[#4BA2B6] bg-[#4BA2B6]/20 text-sky-300'
                                    : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-white'
                                }`}
                              >
                                {sc.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <span className="block text-[10px] font-bold text-slate-400">
                            Lado del medio destacado (Split / Miniatura)
                          </span>
                          <div className="grid grid-cols-2 gap-1">
                            {(
                              [
                                { id: 'left', label: 'Imagen/Video Izquierda' },
                                { id: 'right', label: 'Imagen/Video Derecha' },
                              ] as const
                            ).map((ms) => (
                              <button
                                key={ms.id}
                                type="button"
                                onClick={() => updateOverlay({ mediaSide: ms.id })}
                                className={`py-1 px-1.5 rounded border text-[10px] font-bold cursor-pointer ${
                                  mediaSide === ms.id
                                    ? 'border-[#4BA2B6] bg-[#4BA2B6]/20 text-sky-300'
                                    : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-white'
                                }`}
                              >
                                {ms.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Superficie de caja + Opacidad + Visibilidad de elementos */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="p-2.5 rounded-lg border border-slate-800 bg-slate-900/80 space-y-2">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Estilo y opacidad de caja contenedora
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {(
                            [
                              { id: 'auto', label: 'Auto' },
                              { id: 'glass', label: 'Cristal' },
                              { id: 'solid-dark', label: 'Oscura' },
                              { id: 'solid-light', label: 'Clara' },
                              { id: 'none', label: 'Sin caja' },
                            ] as const
                          ).map((sf) => (
                            <button
                              key={sf.id}
                              type="button"
                              onClick={() => updateOverlay({ cardSurface: sf.id })}
                              className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                                cardSurface === sf.id
                                  ? 'border-[#4BA2B6] bg-[#4BA2B6]/20 text-sky-300'
                                  : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-white'
                              }`}
                            >
                              {sf.label}
                            </button>
                          ))}
                        </div>
                        {cardSurface !== 'none' && (
                          <div className="space-y-1 pt-0.5">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="text-slate-400 font-semibold">
                                Opacidad de fondo de tarjeta
                              </span>
                              <span className="text-sky-400 font-bold tabular-nums">
                                {cardOpacity}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              step={2}
                              value={cardOpacity}
                              onChange={(e) =>
                                updateOverlay({
                                  cardOpacity: Number(e.target.value),
                                })
                              }
                              aria-label="Opacidad de caja de tarjeta"
                              className="w-full h-1.5 accent-[#0EA5E9] cursor-pointer"
                            />
                          </div>
                        )}
                      </div>

                      <div className="p-2.5 rounded-lg border border-slate-800 bg-slate-900/80 space-y-2">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Elementos visibles en la tarjeta
                        </span>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              {
                                key: 'showBadge',
                                label: 'Badge superior',
                                val: ol.showBadge !== false,
                              },
                              {
                                key: 'showSubtitle',
                                label: 'Subtítulo',
                                val: ol.showSubtitle !== false,
                              },
                              {
                                key: 'showExtra',
                                label: 'Texto extra / Envío',
                                val: ol.showExtra !== false,
                              },
                              {
                                key: 'showButtons',
                                label: 'Botones CTA',
                                val: ol.showButtons !== false,
                              },
                            ] as const
                          ).map((item) => (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() =>
                                updateOverlay({ [item.key]: !item.val })
                              }
                              className={`flex items-center justify-between px-2 py-1.5 rounded border text-[10px] font-bold cursor-pointer transition-colors ${
                                item.val
                                  ? 'border-emerald-500/40 bg-[#4BA2B6]/15 text-emerald-300'
                                  : 'border-slate-700 bg-slate-950 text-slate-500'
                              }`}
                            >
                              <span className="truncate">{item.label}</span>
                              {item.val ? (
                                <Eye className="w-3 h-3 shrink-0" />
                              ) : (
                                <EyeOff className="w-3 h-3 shrink-0" />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 4. Text Content & CTAs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Título principal
                  </label>
                  <input
                    type="text"
                    value={activeSlide.title}
                    onChange={(e) =>
                      updateSlide(selectedHeroIdx, { title: e.target.value })
                    }
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Etiqueta superior (Badge)
                  </label>
                  <input
                    type="text"
                    value={activeSlide.badge}
                    onChange={(e) =>
                      updateSlide(selectedHeroIdx, { badge: e.target.value })
                    }
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Subtítulo
                  </label>
                  <input
                    type="text"
                    value={activeSlide.subtitle}
                    onChange={(e) =>
                      updateSlide(selectedHeroIdx, {
                        subtitle: e.target.value,
                      })
                    }
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Texto extra / Envío gratis
                  </label>
                  <input
                    type="text"
                    value={activeSlide.extra || ''}
                    onChange={(e) =>
                      updateSlide(selectedHeroIdx, {
                        extra: e.target.value,
                      })
                    }
                    placeholder="Ej: Envíos gratis a todo el país · Garantía directa"
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5 text-[#0EA5E9]" />
                      <span>Colores de título y subtítulo (con transparencia)</span>
                    </span>
                    {(activeSlide.titleColor ||
                      activeSlide.subtitleColor ||
                      activeSlide.badgeColor ||
                      activeSlide.extraColor) && (
                      <button
                        type="button"
                        onClick={() =>
                          updateSlide(selectedHeroIdx, {
                            titleColor: undefined,
                            subtitleColor: undefined,
                            badgeColor: undefined,
                            extraColor: undefined,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-600 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Limpiar colores de texto</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <ColorAlphaPicker
                        compact
                        label="Título principal"
                        value={activeSlide.titleColor}
                        defaultHex="#FFFFFF"
                        onChange={(c) =>
                          updateSlide(selectedHeroIdx, { titleColor: c })
                        }
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const targetColor = sanitizeHexColor(activeSlide.titleColor);
                          setHeroDraft((prev) => ({
                            ...prev,
                            slides: prev.slides.map((s) => ({
                              ...s,
                              titleColor: targetColor,
                            })),
                          }));
                          showToast('Color de título aplicado a todas las placas');
                        }}
                        className="text-[10px] font-bold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer"
                      >
                        Aplicar título a todas
                      </button>
                    </div>

                    <div className="space-y-1">
                      <ColorAlphaPicker
                        compact
                        label="Subtítulo"
                        value={activeSlide.subtitleColor}
                        defaultHex="#E2E8F0"
                        onChange={(c) =>
                          updateSlide(selectedHeroIdx, { subtitleColor: c })
                        }
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const targetColor = sanitizeHexColor(
                            activeSlide.subtitleColor
                          );
                          setHeroDraft((prev) => ({
                            ...prev,
                            slides: prev.slides.map((s) => ({
                              ...s,
                              subtitleColor: targetColor,
                            })),
                          }));
                          showToast('Color de subtítulo aplicado a todas las placas');
                        }}
                        className="text-[10px] font-bold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer"
                      >
                        Aplicar subtítulo a todas
                      </button>
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <BadgeColorControl
                    label="Color de etiqueta (% OFF / promo)"
                    value={activeSlide.badgeColor}
                    presets={OFFER_BADGE_COLOR_PRESETS}
                    previewText={activeSlide.badge || '40% OFF'}
                    previewMode="pill"
                    defaultHexHint="#F97316"
                    onChange={(next) =>
                      updateSlide(selectedHeroIdx, { badgeColor: next })
                    }
                    applyAllLabel="Aplicar a todos"
                    onApplyAll={() => {
                      const targetColor = sanitizeHexColor(activeSlide.badgeColor);
                      setHeroDraft((prev) => ({
                        ...prev,
                        slides: prev.slides.map((s) => ({
                          ...s,
                          badgeColor: targetColor,
                        })),
                      }));
                      showToast('Color de etiqueta aplicado a todas las placas');
                    }}
                  />
                  <BadgeColorControl
                    label="Color de Envío gratis / texto extra"
                    value={activeSlide.extraColor}
                    presets={FREE_SHIPPING_COLOR_PRESETS}
                    previewText={activeSlide.extra || 'Envío gratis'}
                    previewMode="text"
                    defaultHexHint="#0284C7"
                    onChange={(next) =>
                      updateSlide(selectedHeroIdx, { extraColor: next })
                    }
                    applyAllLabel="Aplicar a todos"
                    onApplyAll={() => {
                      const targetColor = sanitizeHexColor(activeSlide.extraColor);
                      setHeroDraft((prev) => ({
                        ...prev,
                        slides: prev.slides.map((s) => ({
                          ...s,
                          extraColor: targetColor,
                        })),
                      }));
                      showToast('Color de envío aplicado a todas las placas');
                    }}
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Texto del Botón Principal
                  </label>
                  <input
                    type="text"
                    value={activeSlide.ctaText}
                    onChange={(e) =>
                      updateSlide(selectedHeroIdx, {
                        ctaText: e.target.value,
                      })
                    }
                    placeholder="Ej: Ver oferta"
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Texto del Botón Secundario
                  </label>
                  <input
                    type="text"
                    value={activeSlide.secondaryCta}
                    onChange={(e) =>
                      updateSlide(selectedHeroIdx, {
                        secondaryCta: e.target.value,
                      })
                    }
                    placeholder="Vacío = ocultar"
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                  />
                </div>

                {/* Selector unificado de redirección (Producto específico vs Categoría) */}
                <div className="sm:col-span-2 space-y-2.5">
                  <BannerRedirectSelector
                    label="Redirección al hacer clic (Banner y Botón Principal)"
                    redirectType={activeSlide.redirectType}
                    productId={activeSlide.productId}
                    categoryId={activeSlide.targetCategory}
                    linkUrl={activeSlide.linkUrl}
                    products={products}
                    categories={categories}
                    defaultCategoryId="all"
                    showCustomLink
                    onChange={(next) =>
                      updateSlide(selectedHeroIdx, {
                        redirectType: next.redirectType,
                        productId: next.productId,
                        targetCategory: next.categoryId || 'all',
                        linkUrl: next.linkUrl,
                      })
                    }
                  />

                  {activeSlide.secondaryCta?.trim() && (
                    <BannerRedirectSelector
                      compact
                      label="Redirección del Botón Secundario"
                      redirectType={activeSlide.secondaryRedirectType}
                      productId={activeSlide.secondaryProductId}
                      categoryId={activeSlide.secondaryCategory}
                      linkUrl={activeSlide.secondaryLinkUrl}
                      products={products}
                      categories={categories}
                      defaultCategoryId="all"
                      showCustomLink
                      onChange={(next) =>
                        updateSlide(selectedHeroIdx, {
                          secondaryRedirectType: next.redirectType,
                          secondaryProductId: next.productId,
                          secondaryCategory: next.categoryId || 'all',
                          secondaryLinkUrl: next.linkUrl,
                        })
                      }
                    />
                  )}
                </div>

                <BannerTransferControls
                  currentSectionKey={transferSectionKey}
                  categories={categories}
                  promoBlocks={promoBlocks}
                  canMoveOut={heroDraft.slides.length > 1}
                  moveDisabledReason={moveDisabledReason}
                  onTransfer={(dest, mode) =>
                    transferBannerToDestination(
                      fromHeroSlide(activeSlide),
                      dest,
                      mode,
                      () => handleRemoveHeroSlide(selectedHeroIdx)
                    )
                  }
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
