import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Clock,
  Copy,
  DollarSign,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  Link2,
  Palette,
  Plus,
  RotateCcw,
  ShoppingBag,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import {
  PromoBannerCard,
  PromoBannerGridConfig,
  PromoBannerItem,
  PromoBlockWidthMode,
  PromoCardAspectPreset,
  PromoGridBlock,
  PromoGridBlockStyle,
  PromoGridColumns,
  resolvePromoGridBlocks,
  sanitizePromoLinkUrl,
} from '../../PromoBannerGrid';
import { CategoryItem, Product } from '../../../types';
import {
  TransferableBannerData,
  fromPromoItem,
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
  BannerRedirectType,
  extractCategoryIdFromLink,
  extractProductIdFromLink,
  inferBannerRedirectType,
} from '../../../utils/bannerLinks';
import { normalizeFlashTimerColor } from '../../../utils/timerTheme';
import { BannerCloudinaryVideoConfig } from '../../../utils/video';
import {
  BLOCK_STYLE_OPTIONS,
  FlashTimerColorSelector,
  PROMO_THEME_OPTIONS,
  PROMO_VARIANT_OPTIONS,
  PromoDraftUpdater,
  QuickImagePoolEntry,
  SwitchToggle,
  toDateTimeLocalValue,
} from './BannerStudioShared';
import { BannerRedirectSelector } from './BannerRedirectSelector';

import type { BannerDeviceViewport } from '../../../config/responsiveBannerConfig';

export interface FreeCardDraftState {
  variant: 'product-spotlight' | 'video-promo' | 'editorial-promo';
  title: string;
  subtitle: string;
  badge: string;
  mediaMode: 'images' | 'video';
  image: string;
  videoUrl: string;
  videoCloudinary?: BannerCloudinaryVideoConfig;
  videoLayout?: 'background' | 'thumbnail';
  price: string;
  originalPrice: string;
  redirectType?: BannerRedirectType;
  productId?: string;
  categoryId?: string;
  linkUrl: string;
  ctaLabel: string;
  showFlashTimer: boolean;
}

interface PromoBlocksSectionPanelProps {
  embedded: boolean;
  activeDevice?: BannerDeviceViewport;
  promoBlocks: PromoGridBlock[];
  activePromoBlock: PromoGridBlock | undefined;
  activePromoItems: PromoBannerItem[];
  activePromo: PromoBannerItem | undefined;
  selectedBlockIdx: number;
  setSelectedBlockIdx: React.Dispatch<React.SetStateAction<number>>;
  selectedPromoIdx: number;
  setSelectedPromoIdx: React.Dispatch<React.SetStateAction<number>>;
  promoManualHours: string;
  setPromoManualHours: React.Dispatch<React.SetStateAction<string>>;
  activeEditorialSlot: number;
  setActiveEditorialSlot: React.Dispatch<React.SetStateAction<number>>;
  quickAddProductId: string;
  setQuickAddProductId: React.Dispatch<React.SetStateAction<string>>;
  promoVideoUploadProgress: number | null;
  isCreatingFreeCard: boolean;
  setIsCreatingFreeCard: React.Dispatch<React.SetStateAction<boolean>>;
  freeCardUploadProgress: number | null;
  freeCardDraft: FreeCardDraftState;
  setFreeCardDraft: React.Dispatch<React.SetStateAction<FreeCardDraftState>>;
  quickImagePool: QuickImagePoolEntry[];
  categories: CategoryItem[];
  selectableCategories: CategoryItem[];
  products: Product[];
  setPromoDraft: PromoDraftUpdater;
  rebuildPromoConfig: (
    blocks: PromoGridBlock[],
    base?: Partial<PromoBannerGridConfig> | null
  ) => PromoBannerGridConfig;
  updatePromoBlock: (patch: Partial<PromoGridBlock>) => void;
  updatePromoItem: (patch: Partial<PromoBannerItem>) => void;
  handleToggleBlockHidden: (idx: number) => void;
  handleAddPromoBlock: (presetStyle?: PromoGridBlockStyle) => void;
  handleMovePromoBlock: (index: number, dir: -1 | 1) => void;
  handleJumpPromoBlock: (index: number, targetIndex: number) => void;
  handleDuplicatePromoBlock: (index: number) => void;
  handleDeletePromoBlock: (idx: number) => void;
  handleQuickAddProductToBlock: (productId: string) => void;
  applyPromoTimerHours: (hours: number) => void;
  updateEditorialSlot: (slotIdx: number, nextSrc: string) => void;
  openFreeCardCreator: () => void;
  buildFreeCardItemFromDraft: () => PromoBannerItem;
  handleConfirmCreateFreeCard: (e: React.FormEvent) => void;
  handleMovePromoCard: (index: number, dir: -1 | 1) => void;
  handleJumpPromoCard: (index: number, targetIndex: number) => void;
  handleDuplicatePromoCard: (index: number) => void;
  handleDeletePromoCard: (index: number) => void;
  onTriggerPromoVideoUpload: () => void;
  onTriggerPromoPosterUpload: () => void;
  onTriggerPromoSlotUpload: (slotIdx: number) => void;
  onTriggerFreeCardImageUpload: () => void;
  onTriggerFreeCardVideoUpload: () => void;
  onOpenPromoPreviewModal: (cardOnly: boolean) => void;
  transferBannerToDestination: (
    sourceData: TransferableBannerData,
    destination: BannerTransferDestination,
    mode: 'move' | 'copy',
    onRemoveSource?: () => void
  ) => void;
  showToast: (msg: string) => void;
}

export const PromoBlocksSectionPanel: React.FC<PromoBlocksSectionPanelProps> = ({
  embedded,
  activeDevice = 'desktop',
  promoBlocks,
  activePromoBlock,
  activePromoItems,
  activePromo,
  selectedBlockIdx,
  setSelectedBlockIdx,
  selectedPromoIdx,
  setSelectedPromoIdx,
  promoManualHours,
  setPromoManualHours,
  activeEditorialSlot,
  setActiveEditorialSlot,
  quickAddProductId,
  setQuickAddProductId,
  promoVideoUploadProgress,
  isCreatingFreeCard,
  setIsCreatingFreeCard,
  freeCardUploadProgress,
  freeCardDraft,
  setFreeCardDraft,
  quickImagePool,
  categories,
  selectableCategories,
  products,
  setPromoDraft,
  rebuildPromoConfig,
  updatePromoBlock,
  updatePromoItem,
  handleToggleBlockHidden,
  handleAddPromoBlock,
  handleMovePromoBlock,
  handleJumpPromoBlock,
  handleDuplicatePromoBlock,
  handleDeletePromoBlock,
  handleQuickAddProductToBlock,
  applyPromoTimerHours,
  updateEditorialSlot,
  openFreeCardCreator,
  buildFreeCardItemFromDraft,
  handleConfirmCreateFreeCard,
  handleMovePromoCard,
  handleJumpPromoCard,
  handleDuplicatePromoCard,
  handleDeletePromoCard,
  onTriggerPromoVideoUpload,
  onTriggerPromoPosterUpload,
  onTriggerPromoSlotUpload,
  onTriggerFreeCardImageUpload,
  onTriggerFreeCardVideoUpload,
  onOpenPromoPreviewModal,
  transferBannerToDestination,
  showToast,
}) => {
  return (
    <div
      className={
        embedded
          ? 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-4 space-y-4 text-xs'
          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5 text-xs'
      }
    >
      {/* Dedicated Block Selector Buttons + Quick Create */}
      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">
              Bloques Promocionales y Cuadrículas ({promoBlocks.length})
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Seleccioná un bloque dedicado para configurar su diseño, tarjetas, videos o crear un bloque nuevo.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleAddPromoBlock('flash-offers')}
              className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFE600] hover:bg-amber-300 text-slate-950 font-extrabold cursor-pointer whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>+ Ofertas Relámpago</span>
            </button>
            <button
              type="button"
              onClick={() => handleAddPromoBlock('featured')}
              className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] font-bold cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>+ Destacados</span>
            </button>
            <button
              type="button"
              onClick={() => handleAddPromoBlock('curated')}
              className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-bold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Bloque libre</span>
            </button>
          </div>
        </div>

        {promoBlocks.length === 0 ? (
          <div className="p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/60 text-center space-y-2">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
              No hay bloques promocionales activos en la Home.
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Agregá un bloque nuevo arriba o restaurá los bloques predeterminados.
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {promoBlocks.map((blk, bIdx) => {
              const isSelected = bIdx === selectedBlockIdx;
              const isHidden = Boolean(blk.isHidden);
              return (
                <div
                  key={blk.id}
                  className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-2.5 py-2 rounded-lg border transition-colors ${
                    isSelected
                      ? 'border-[#0EA5E9] bg-sky-50/90 dark:bg-sky-950/45 ring-1 ring-[#0EA5E9]/30'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-600'
                  } ${isHidden ? 'opacity-65' : ''}`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBlockIdx(bIdx);
                      setSelectedPromoIdx(0);
                    }}
                    className="flex-1 min-w-0 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold tabular-nums shrink-0 ${
                        isSelected
                          ? 'bg-[#0EA5E9] text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      #{bIdx + 1}
                    </span>
                    <span
                      className={`font-bold truncate ${
                        isSelected
                          ? 'text-[#0284C7] dark:text-sky-300'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {blk.title}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                      ({blk.items.length} tarjetas)
                    </span>
                    {isHidden && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[9.5px] font-bold shrink-0">
                        Oculto
                      </span>
                    )}
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleBlockHidden(bIdx)}
                      title={isHidden ? 'Mostrar bloque en Home' : 'Ocultar temporalmente'}
                      aria-label={isHidden ? 'Mostrar bloque' : 'Ocultar bloque'}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10.5px] font-bold cursor-pointer ${
                        isHidden
                          ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isHidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      <span className="hidden md:inline">
                        {isHidden ? 'Oculto' : 'Visible'}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={bIdx === 0}
                      onClick={() => handleMovePromoBlock(bIdx, -1)}
                      title="Subir bloque"
                      aria-label="Subir bloque"
                      className="w-7 h-7 flex items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={bIdx === promoBlocks.length - 1}
                      onClick={() => handleMovePromoBlock(bIdx, 1)}
                      title="Bajar bloque"
                      aria-label="Bajar bloque"
                      className="w-7 h-7 flex items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicatePromoBlock(bIdx)}
                      title="Duplicar bloque"
                      aria-label="Duplicar bloque"
                      className="w-7 h-7 flex items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePromoBlock(bIdx)}
                      title="Eliminar bloque"
                      aria-label="Eliminar bloque"
                      className="w-7 h-7 flex items-center justify-center rounded-md border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Selected Block Dedicated Configuration Panel */}
      {activePromoBlock && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/80 dark:border-slate-700">
              <span className="font-bold text-slate-900 dark:text-white text-sm">
                Configuración del Bloque #{selectedBlockIdx + 1}: {activePromoBlock.title}
              </span>
              <div className="flex flex-wrap items-center gap-1.5 max-w-full">
                <button
                  type="button"
                  onClick={() => handleToggleBlockHidden(selectedBlockIdx)}
                  className={`min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                    activePromoBlock.isHidden
                      ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {activePromoBlock.isHidden ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {activePromoBlock.isHidden
                      ? 'Bloque oculto · Mostrar'
                      : 'Ocultar bloque'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPromoPreviewModal(false)}
                  className="min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 text-[#0284C7] dark:text-sky-300 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 mr-1"
                  title="Ver cómo se verá este bloque promocional en la tienda"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Vista Previa</span>
                </button>
                {promoBlocks.length > 1 && (
                  <select
                    value={selectedBlockIdx}
                    onChange={(e) =>
                      handleJumpPromoBlock(selectedBlockIdx, Number(e.target.value))
                    }
                    aria-label="Mover bloque directamente a posición"
                    className="h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    {promoBlocks.map((_, posIdx) => (
                      <option key={posIdx} value={posIdx}>
                        Pos #{posIdx + 1}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  disabled={selectedBlockIdx === 0}
                  onClick={() => handleMovePromoBlock(selectedBlockIdx, -1)}
                  title="Mover bloque antes"
                  aria-label="Mover bloque antes"
                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 disabled:opacity-40 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={selectedBlockIdx === promoBlocks.length - 1}
                  onClick={() => handleMovePromoBlock(selectedBlockIdx, 1)}
                  title="Mover bloque después"
                  aria-label="Mover bloque después"
                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 disabled:opacity-40 cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicatePromoBlock(selectedBlockIdx)}
                  title="Duplicar bloque"
                  aria-label="Duplicar bloque"
                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeletePromoBlock(selectedBlockIdx)}
                  title="Eliminar bloque"
                  aria-label="Eliminar bloque"
                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Título del bloque
                </label>
                <input
                  type="text"
                  value={activePromoBlock.title}
                  onChange={(e) => updatePromoBlock({ title: e.target.value })}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Subtítulo del bloque
                </label>
                <input
                  type="text"
                  value={activePromoBlock.subtitle || ''}
                  onChange={(e) => updatePromoBlock({ subtitle: e.target.value })}
                  placeholder="Ej: Precios por tiempo limitado"
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Etiqueta del bloque
                </label>
                <input
                  type="text"
                  value={activePromoBlock.badgeText || ''}
                  onChange={(e) => updatePromoBlock({ badgeText: e.target.value })}
                  placeholder="Ej: FLASH / DESTACADOS"
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-start">
              <div className="lg:col-span-7">
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Estilo visual del bloque
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  {BLOCK_STYLE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updatePromoBlock({ blockStyle: opt.id })}
                      className={`py-1.5 px-2 rounded-md font-semibold text-center truncate cursor-pointer ${
                        activePromoBlock.blockStyle === opt.id
                          ? 'bg-white dark:bg-slate-900 text-[#0284C7] shadow-2xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div
                className={`lg:col-span-5 rounded-lg p-1.5 transition-colors ${
                  activeDevice === 'mobile'
                    ? 'ring-1 ring-[#EA580C]/40 bg-orange-50/40 dark:bg-orange-950/20'
                    : ''
                }`}
              >
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Columnas móvil (Android/iOS)
                </label>
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  {([2, 3] as const).map((mCols) => (
                    <button
                      key={mCols}
                      type="button"
                      onClick={() => updatePromoBlock({ mobileColumns: mCols })}
                      className={`py-1.5 rounded-md font-semibold cursor-pointer tabular-nums ${
                        activePromoBlock.mobileColumns === mCols
                          ? 'bg-white dark:bg-slate-900 text-[#0284C7] shadow-2xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {mCols} col
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Dimensiones del bloque y sus tarjetas */}
            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/70 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-[#0EA5E9]" />
                  <span>
                    Dimensiones del bloque y tarjetas (
                    {activeDevice === 'mobile' ? 'Vista Móvil' : 'Vista Escritorio'})
                  </span>
                </span>
                {(activePromoBlock.widthMode &&
                  activePromoBlock.widthMode !== 'contained') ||
                (activePromoBlock.cardAspectPreset &&
                  activePromoBlock.cardAspectPreset !== 'auto') ||
                activePromoBlock.mediaHeightPx ? (
                  <button
                    type="button"
                    onClick={() =>
                      updatePromoBlock({
                        widthMode: 'contained',
                        cardAspectPreset: 'auto',
                        mediaHeightPx: undefined,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Auto</span>
                  </button>
                ) : null}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <span className="block text-[10.5px] font-bold text-slate-700 dark:text-slate-300">
                    Ancho del bloque
                  </span>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                    {(
                      [
                        { id: 'contained' as PromoBlockWidthMode, label: 'Centrado' },
                        { id: 'wide' as PromoBlockWidthMode, label: 'Extendido' },
                        { id: 'full' as PromoBlockWidthMode, label: 'Completo' },
                      ]
                    ).map((wOpt) => (
                      <button
                        key={wOpt.id}
                        type="button"
                        onClick={() => updatePromoBlock({ widthMode: wOpt.id })}
                        className={`py-1 px-1.5 rounded text-[10.5px] font-bold cursor-pointer ${
                          (activePromoBlock.widthMode || 'contained') === wOpt.id
                            ? 'bg-white dark:bg-slate-900 text-[#0284C7] dark:text-sky-300 shadow-2xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {wOpt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="block text-[10.5px] font-bold text-slate-700 dark:text-slate-300">
                    Proporción imagen/video
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        { id: 'auto' as PromoCardAspectPreset, label: 'Auto' },
                        { id: '1/1' as PromoCardAspectPreset, label: '1:1' },
                        { id: '4/3' as PromoCardAspectPreset, label: '4:3' },
                        { id: '16/9' as PromoCardAspectPreset, label: '16:9' },
                        { id: '3/4' as PromoCardAspectPreset, label: '3:4' },
                      ]
                    ).map((aOpt) => (
                      <button
                        key={aOpt.id}
                        type="button"
                        onClick={() =>
                          updatePromoBlock({
                            cardAspectPreset: aOpt.id,
                            mediaHeightPx: undefined,
                          })
                        }
                        className={`px-2 py-1 rounded border text-[10.5px] font-bold cursor-pointer ${
                          (activePromoBlock.cardAspectPreset || 'auto') === aOpt.id &&
                          !activePromoBlock.mediaHeightPx
                            ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {aOpt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      Alto de medios:{' '}
                      <span className="text-[#0EA5E9] tabular-nums">
                        {activePromoBlock.mediaHeightPx
                          ? `${activePromoBlock.mediaHeightPx} px`
                          : 'Auto'}
                      </span>
                    </span>
                    {activePromoBlock.mediaHeightPx && (
                      <button
                        type="button"
                        onClick={() => updatePromoBlock({ mediaHeightPx: undefined })}
                        className="text-[10px] font-semibold text-slate-500 hover:text-slate-200 cursor-pointer"
                      >
                        Auto
                      </button>
                    )}
                  </div>
                  <input
                    type="range"
                    min={88}
                    max={340}
                    step={4}
                    value={activePromoBlock.mediaHeightPx ?? 160}
                    onChange={(e) =>
                      updatePromoBlock({ mediaHeightPx: Number(e.target.value) })
                    }
                    aria-label="Altura en píxeles de imágenes y videos del bloque"
                    className="w-full accent-[#0EA5E9] cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Color de fondo, borde y texto del bloque */}
            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/70 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-[#0EA5E9]" />
                  <span>Color de fondo del bloque (con transparencia)</span>
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      updatePromoBlock({
                        bgOpacity: 0,
                        bgColor: undefined,
                        bgColorEnd: undefined,
                        borderColor: undefined,
                        bgNoShadow: true,
                      });
                      showToast('Fondo transparente y sombras del bloque quitadas');
                    }}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer transition-colors ${
                      activePromoBlock.bgOpacity === 0 &&
                      Boolean(activePromoBlock.bgNoShadow) &&
                      !activePromoBlock.bgColor &&
                      !activePromoBlock.bgColorEnd &&
                      !activePromoBlock.borderColor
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
                      const nextNoShadow = !activePromoBlock.bgNoShadow;
                      updatePromoBlock({
                        bgNoShadow: nextNoShadow ? true : undefined,
                      });
                      showToast(
                        nextNoShadow
                          ? 'Sombras del bloque quitadas'
                          : 'Sombras del bloque restauradas'
                      );
                    }}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer transition-colors ${
                      activePromoBlock.bgNoShadow
                        ? 'border-[#4BA2B6] bg-orange-50 dark:bg-orange-950/50 text-[#C2410C] dark:text-orange-300'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    <span>
                      {activePromoBlock.bgNoShadow ? 'Sin sombras ✓' : 'Quitar sombras'}
                    </span>
                  </button>
                  {promoBlocks.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextBg1 = sanitizeHexColor(activePromoBlock.bgColor);
                        const nextBg2 = sanitizeHexColor(activePromoBlock.bgColorEnd);
                        const nextBorder = sanitizeHexColor(activePromoBlock.borderColor);
                        const nextOpacity = activePromoBlock.bgOpacity;
                        const nextNoShadow = activePromoBlock.bgNoShadow;
                        setPromoDraft((prev) => {
                          const nextBlocks = resolvePromoGridBlocks(prev).map((b) => ({
                            ...b,
                            bgColor: nextBg1,
                            bgColorEnd: nextBg2,
                            borderColor: nextBorder,
                            bgOpacity: nextOpacity,
                            bgNoShadow: nextNoShadow,
                          }));
                          return rebuildPromoConfig(nextBlocks, prev);
                        });
                        showToast(
                          'Fondo, transparencia y borde aplicados a todos los bloques'
                        );
                      }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <span>Aplicar fondo a todos los bloques</span>
                    </button>
                  )}
                  {(typeof activePromoBlock.bgOpacity === 'number' ||
                    activePromoBlock.bgNoShadow ||
                    activePromoBlock.bgColor ||
                    activePromoBlock.bgColorEnd ||
                    activePromoBlock.borderColor ||
                    activePromoBlock.titleColor ||
                    activePromoBlock.subtitleColor ||
                    activePromoBlock.badgeColor) && (
                    <button
                      type="button"
                      onClick={() =>
                        updatePromoBlock({
                          bgOpacity: undefined,
                          bgNoShadow: undefined,
                          bgColor: undefined,
                          bgColorEnd: undefined,
                          borderColor: undefined,
                          titleColor: undefined,
                          subtitleColor: undefined,
                          badgeColor: undefined,
                        })
                      }
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Limpiar colores</span>
                    </button>
                  )}
                </div>
              </div>

              {(() => {
                const blockBgOpacityPct =
                  typeof activePromoBlock.bgOpacity === 'number'
                    ? Math.round(activePromoBlock.bgOpacity * 100)
                    : activePromoBlock.bgColor || activePromoBlock.bgColorEnd
                      ? 100
                      : 78;
                return (
                  <div className="p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10.5px] font-bold text-slate-700 dark:text-slate-200">
                        Transparencia del fondo de cuadrícula:
                      </span>
                      <div className="flex flex-wrap items-center gap-1">
                        {[
                          { pct: 0, label: '0% Transparente' },
                          { pct: 50, label: '50% Cristal' },
                          { pct: 80, label: '80% Base' },
                          { pct: 100, label: '100% Sólido' },
                        ].map((preset) => {
                          const active = blockBgOpacityPct === preset.pct;
                          return (
                            <button
                              key={preset.pct}
                              type="button"
                              onClick={() =>
                                updatePromoBlock({
                                  bgOpacity: preset.pct / 100,
                                  ...(preset.pct === 0 ? { bgNoShadow: true } : {}),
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
                        value={blockBgOpacityPct}
                        onChange={(e) =>
                          updatePromoBlock({
                            bgOpacity: Number(e.target.value) / 100,
                          })
                        }
                        aria-label="Transparencia del fondo de cuadrícula del bloque"
                        className="flex-1 h-1.5 accent-[#0EA5E9] cursor-pointer"
                      />
                      <span className="text-[11px] font-extrabold text-[#0EA5E9] tabular-nums w-10 text-right">
                        {blockBgOpacityPct}%
                      </span>
                    </div>
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                <ColorAlphaPicker
                  compact
                  label="Fondo principal"
                  value={activePromoBlock.bgColor}
                  defaultHex={
                    activePromoBlock.blockStyle === 'flash-offers'
                      ? '#FFFBEB'
                      : '#F0F9FF'
                  }
                  onChange={(c) => updatePromoBlock({ bgColor: c })}
                />
                <div className="space-y-1">
                  <ColorAlphaPicker
                    compact
                    label="Fondo 2 (degradado)"
                    value={activePromoBlock.bgColorEnd}
                    defaultHex="#FFFFFF"
                    onChange={(c) => updatePromoBlock({ bgColorEnd: c })}
                  />
                  {activePromoBlock.bgColorEnd && (
                    <button
                      type="button"
                      onClick={() => updatePromoBlock({ bgColorEnd: undefined })}
                      className="text-[10px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      Usar color sólido (sin degradado)
                    </button>
                  )}
                </div>
                <ColorAlphaPicker
                  compact
                  label="Borde del bloque"
                  value={activePromoBlock.borderColor}
                  defaultHex={
                    activePromoBlock.blockStyle === 'flash-offers'
                      ? '#FDE68A'
                      : '#BAE6FD'
                  }
                  onChange={(c) => updatePromoBlock({ borderColor: c })}
                />
                <ColorAlphaPicker
                  compact
                  label="Título del bloque"
                  value={activePromoBlock.titleColor}
                  defaultHex="#0F172A"
                  onChange={(c) => updatePromoBlock({ titleColor: c })}
                />
                <ColorAlphaPicker
                  compact
                  label="Subtítulo del bloque"
                  value={activePromoBlock.subtitleColor}
                  defaultHex="#64748B"
                  onChange={(c) => updatePromoBlock({ subtitleColor: c })}
                />
                <ColorAlphaPicker
                  compact
                  label="Etiqueta superior"
                  value={activePromoBlock.badgeColor}
                  defaultHex="#FFE600"
                  onChange={(c) => updatePromoBlock({ badgeColor: c })}
                />
              </div>
            </div>

            <div className="p-3 rounded-lg border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 space-y-2.5">
              <SwitchToggle
                checked={Boolean(activePromoBlock.showBlockTimer)}
                onChange={(enabled) =>
                  updatePromoBlock({
                    showBlockTimer: enabled,
                    timerHours: activePromoBlock.timerHours || 24,
                    timerExpiresAt:
                      activePromoBlock.timerExpiresAt ||
                      new Date(
                        Date.now() + (activePromoBlock.timerHours || 24) * 3600_000
                      ).toISOString(),
                  })
                }
                label="Temporizador en encabezado del bloque"
                description="Muestra la cuenta regresiva junto al título del bloque (ideal para Ofertas Relámpago)."
              />
              {activePromoBlock.showBlockTimer && (
                <div className="space-y-2 pt-2 border-t border-amber-200/70 dark:border-amber-900/40">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {([24, 48, 72] as const).map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() =>
                          updatePromoBlock({
                            showBlockTimer: true,
                            timerHours: h,
                            timerExpiresAt: new Date(
                              Date.now() + h * 3600_000
                            ).toISOString(),
                          })
                        }
                        className={`px-2.5 py-1 rounded-md font-bold text-[11px] border cursor-pointer tabular-nums ${
                          activePromoBlock.timerHours === h
                            ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                            : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {h}h
                      </button>
                    ))}
                    <input
                      type="datetime-local"
                      value={toDateTimeLocalValue(activePromoBlock.timerExpiresAt)}
                      onChange={(e) => {
                        const parsed = new Date(e.target.value);
                        if (Number.isNaN(parsed.getTime())) return;
                        const diffHrs = Math.max(
                          1,
                          Math.round((parsed.getTime() - Date.now()) / 3600_000)
                        );
                        updatePromoBlock({
                          showBlockTimer: true,
                          timerHours: diffHrs,
                          timerExpiresAt: parsed.toISOString(),
                        });
                      }}
                      className="ml-auto px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-[11px] tabular-nums text-slate-900 dark:text-white"
                    />
                  </div>
                  <FlashTimerColorSelector
                    label="Color del temporizador del bloque"
                    value={activePromoBlock.timerColor}
                    defaultColor={
                      activePromoBlock.blockStyle === 'flash-offers'
                        ? 'slate'
                        : 'sky'
                    }
                    onChange={(color) => updatePromoBlock({ timerColor: color })}
                    opacity={activePromoBlock.timerOpacity ?? 100}
                    onOpacityChange={(val) => updatePromoBlock({ timerOpacity: val })}
                    onApplyAll={() => {
                      const targetColor =
                        normalizeFlashTimerColor(activePromoBlock.timerColor) ||
                        (activePromoBlock.blockStyle === 'flash-offers'
                          ? 'slate'
                          : 'sky');
                      const targetOpacity = activePromoBlock.timerOpacity ?? 100;
                      updatePromoBlock({
                        timerColor: targetColor,
                        timerOpacity: targetOpacity,
                        items: activePromoItems.map((item) => ({
                          ...item,
                          timerColor: targetColor,
                          timerOpacity: targetOpacity,
                        })),
                      });
                      showToast(
                        'Color y transparencia aplicados al bloque y a todas sus tarjetas'
                      );
                    }}
                    applyAllLabel="Aplicar a sus tarjetas"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Columns & Quick Add Product */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div
              className={`flex flex-wrap items-center gap-2 rounded-lg p-1.5 transition-colors ${
                activeDevice === 'desktop'
                  ? 'ring-1 ring-[#0EA5E9]/40 bg-sky-50/40 dark:bg-sky-950/20'
                  : ''
              }`}
            >
              <span className="font-bold text-slate-700 dark:text-slate-200">
                Columnas en escritorio:
              </span>
              <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {([2, 3, 4, 5, 6, 7, 8] as PromoGridColumns[]).map((cols) => (
                  <button
                    key={cols}
                    type="button"
                    onClick={() => updatePromoBlock({ desktopColumns: cols })}
                    className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer tabular-nums ${
                      (activePromoBlock?.desktopColumns || 6) === cols
                        ? 'bg-white dark:bg-slate-900 text-[#0284C7] shadow-2xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {cols} col
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {products.length > 0 && (
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 w-full sm:w-auto max-w-full">
                  <select
                    value={quickAddProductId}
                    onChange={(e) => setQuickAddProductId(e.target.value)}
                    aria-label="Seleccionar producto para agregar al bloque"
                    className="w-full sm:w-auto sm:max-w-[210px] min-w-0 flex-1 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white cursor-pointer"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title.slice(0, 38)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleQuickAddProductToBlock(quickAddProductId)}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>+ Producto</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={openFreeCardCreator}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border font-bold cursor-pointer whitespace-nowrap transition-colors ${
                  isCreatingFreeCard
                    ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                    : 'bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>+ Tarjeta Libre</span>
              </button>
            </div>
          </div>

          {/* Dedicated Creation Flow for "Tarjetas Libres" */}
          {isCreatingFreeCard && (
            <form
              onSubmit={handleConfirmCreateFreeCard}
              className="p-4 rounded-xl border-2 border-emerald-300/80 dark:border-emerald-800 bg-emerald-50/45 dark:bg-emerald-950/20 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-emerald-200/80 dark:border-emerald-900/50">
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Nueva Tarjeta Libre (independiente del catálogo)</span>
                  </h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Configurá manualmente título, subtítulo, imagen o video, precio opcional y enlace de destino sin vincular ningún producto.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreatingFreeCard(false)}
                  aria-label="Cerrar creador de tarjeta libre"
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-8 space-y-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                      Diseño visual de la tarjeta
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 p-1 bg-white/80 dark:bg-slate-900/70 rounded-lg border border-slate-200 dark:border-slate-700">
                      {(
                        [
                          { id: 'product-spotlight', label: 'Tarjeta Clásica' },
                          { id: 'video-promo', label: 'Tarjeta Video / Poster' },
                          { id: 'editorial-promo', label: 'Tarjeta Editorial' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setFreeCardDraft((prev) => ({
                              ...prev,
                              variant: opt.id,
                              mediaMode:
                                opt.id === 'video-promo' && prev.videoUrl.trim()
                                  ? 'video'
                                  : prev.mediaMode,
                            }))
                          }
                          className={`py-1.5 px-2 rounded-md font-semibold text-center truncate cursor-pointer ${
                            freeCardDraft.variant === opt.id
                              ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6] shadow-2xs'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Título *
                      </label>
                      <input
                        type="text"
                        required
                        value={freeCardDraft.title}
                        onChange={(e) =>
                          setFreeCardDraft((prev) => ({ ...prev, title: e.target.value }))
                        }
                        placeholder="Ej: Promo Especial Fin de Semana"
                        className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Etiqueta / Badge
                      </label>
                      <input
                        type="text"
                        value={freeCardDraft.badge}
                        onChange={(e) =>
                          setFreeCardDraft((prev) => ({ ...prev, badge: e.target.value }))
                        }
                        placeholder="Ej: NUEVO / 20% OFF"
                        className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Subtítulo
                      </label>
                      <input
                        type="text"
                        value={freeCardDraft.subtitle}
                        onChange={(e) =>
                          setFreeCardDraft((prev) => ({
                            ...prev,
                            subtitle: e.target.value,
                          }))
                        }
                        placeholder="Ej: Envío gratis en Córdoba o descripción breve"
                        className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Texto acción (opcional)
                      </label>
                      <input
                        type="text"
                        value={freeCardDraft.ctaLabel}
                        onChange={(e) =>
                          setFreeCardDraft((prev) => ({
                            ...prev,
                            ctaLabel: e.target.value,
                          }))
                        }
                        placeholder="Ej: Ver más"
                        className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Precio ($ ARS)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="1"
                        value={freeCardDraft.price}
                        onChange={(e) =>
                          setFreeCardDraft((prev) => ({ ...prev, price: e.target.value }))
                        }
                        placeholder="Opcional"
                        className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Precio anterior
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="1"
                        value={freeCardDraft.originalPrice}
                        onChange={(e) =>
                          setFreeCardDraft((prev) => ({
                            ...prev,
                            originalPrice: e.target.value,
                          }))
                        }
                        placeholder="Opcional"
                        className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white tabular-nums"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <BannerRedirectSelector
                        compact
                        label="Redirección al hacer clic"
                        redirectType={freeCardDraft.redirectType}
                        productId={freeCardDraft.productId}
                        categoryId={freeCardDraft.categoryId}
                        linkUrl={freeCardDraft.linkUrl}
                        products={products}
                        categories={categories}
                        showCustomLink
                        onChange={(next) =>
                          setFreeCardDraft((prev) => ({
                            ...prev,
                            redirectType: next.redirectType,
                            productId: next.productId,
                            categoryId: next.categoryId,
                            linkUrl: next.linkUrl || '',
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <CloudinaryVideoControls
                      compact
                      label="Multimedia de la Tarjeta (Imagen o Video)"
                      mediaMode={
                        freeCardDraft.mediaMode === 'video' ? 'video' : 'image'
                      }
                      onChangeMediaMode={(mode) =>
                        setFreeCardDraft((prev) => ({
                          ...prev,
                          mediaMode: mode === 'video' ? 'video' : 'images',
                          variant:
                            mode === 'video' && prev.variant === 'product-spotlight'
                              ? 'video-promo'
                              : prev.variant,
                        }))
                      }
                      imageUrl={freeCardDraft.image}
                      videoUrl={freeCardDraft.videoUrl}
                      onChangeVideoUrl={(val) =>
                        setFreeCardDraft((prev) => ({
                          ...prev,
                          videoUrl: val,
                          mediaMode: val.trim() ? 'video' : prev.mediaMode,
                        }))
                      }
                      allowVideoLayout
                      videoLayout={
                        freeCardDraft.videoLayout ??
                        (freeCardDraft.variant === 'video-promo' ||
                        freeCardDraft.mediaMode === 'video'
                          ? 'background'
                          : 'thumbnail')
                      }
                      onChangeVideoLayout={(layout) =>
                        setFreeCardDraft((prev) => ({
                          ...prev,
                          videoLayout: layout,
                        }))
                      }
                      cloudinaryConfig={freeCardDraft.videoCloudinary}
                      onChangeCloudinaryConfig={(nextCfg) =>
                        setFreeCardDraft((prev) => ({
                          ...prev,
                          videoCloudinary: nextCfg,
                        }))
                      }
                      onRequestUploadVideo={onTriggerFreeCardVideoUpload}
                      uploadProgress={freeCardUploadProgress}
                      defaultDesktopAspect={
                        activePromoBlock?.cardAspectPreset &&
                        activePromoBlock.cardAspectPreset !== 'auto'
                          ? activePromoBlock.cardAspectPreset
                          : freeCardDraft.variant === 'video-promo'
                            ? '3/4'
                            : '16/9'
                      }
                      defaultMobileAspect="16/9"
                      imageSlot={
                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                          <input
                            type="text"
                            value={freeCardDraft.image}
                            onChange={(e) =>
                              setFreeCardDraft((prev) => ({
                                ...prev,
                                image: e.target.value,
                              }))
                            }
                            placeholder="URL de imagen o portada..."
                            className="flex-1 min-w-0 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-md text-[11px] text-slate-100 placeholder:text-slate-500"
                          />
                          <button
                            type="button"
                            onClick={onTriggerFreeCardImageUpload}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white text-slate-900 font-bold text-[11px] cursor-pointer whitespace-nowrap"
                          >
                            <Upload className="w-3 h-3" />
                            <span>Subir imagen</span>
                          </button>
                        </div>
                      }
                    />

                    {freeCardDraft.mediaMode === 'video' && (
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/85 dark:bg-slate-900/80 p-2">
                        <span className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          Póster / respaldo:
                        </span>
                        <input
                          type="text"
                          value={freeCardDraft.image}
                          onChange={(e) =>
                            setFreeCardDraft((prev) => ({
                              ...prev,
                              image: e.target.value,
                            }))
                          }
                          placeholder="URL de portada opcional..."
                          className="flex-1 min-w-0 px-2 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-[11px] text-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={onTriggerFreeCardImageUpload}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-white font-bold text-[10.5px] cursor-pointer whitespace-nowrap"
                        >
                          <Upload className="w-3 h-3" />
                          <span>Portada</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                      <input
                        type="checkbox"
                        checked={freeCardDraft.showFlashTimer}
                        onChange={(e) =>
                          setFreeCardDraft((prev) => ({
                            ...prev,
                            showFlashTimer: e.target.checked,
                          }))
                        }
                        className="rounded border-slate-300 text-[#0EA5E9] focus:ring-[#0EA5E9]"
                      />
                      <span>Mostrar reloj de oferta relámpago</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsCreatingFreeCard(false)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] font-bold cursor-pointer shadow-xs"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Crear Tarjeta Libre</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Live Free Card Preview */}
                <div className="lg:col-span-4 space-y-2">
                  <span className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 text-center">
                    Vista previa Tarjeta Libre
                  </span>
                  <div className="max-w-[230px] mx-auto">
                    <PromoBannerCard
                      item={buildFreeCardItemFromDraft()}
                      products={products}
                      compactDensity={(activePromoBlock?.desktopColumns || 6) >= 5}
                      previewOnly
                    />
                  </div>
                </div>
              </div>
            </form>
          )}

          {/* Promo Items Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {activePromoItems.map((item, idx) => {
              const selected = idx === selectedPromoIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedPromoIdx(idx)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-left transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    selected
                      ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/50 text-[#0284C7] dark:text-sky-300 font-bold'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium'
                  }`}
                >
                  <span className="text-[10px] opacity-75 tabular-nums">
                    #{idx + 1}
                  </span>
                  <span className="max-w-[140px] truncate">{item.title}</span>
                  {item.isFreeCard && (
                    <span className="text-[9px] px-1.5 py-0.2 rounded-xs bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 font-bold">
                      Libre
                    </span>
                  )}
                  {(item.mediaMode === 'video' ||
                    (item.variant === 'video-promo' && item.mediaMode !== 'images')) &&
                    Boolean(item.videoUrl?.trim()) && (
                      <Film
                        className="w-3 h-3 text-violet-500 shrink-0"
                        aria-label="Con video"
                      />
                    )}
                  {item.showFlashTimer !== false && (
                    <Clock className="w-3 h-3 text-[#EA580C]" />
                  )}
                  {item.customColorsEnabled === false && (
                    <span className="text-[9px] px-1 rounded-xs bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                      Limpio
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {activePromo && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-1">
              {/* Live Card Preview */}
              <div className="lg:col-span-5 space-y-3 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    Vista previa en vivo
                  </span>
                  <div className="flex flex-wrap items-center gap-1 max-w-full">
                    <button
                      type="button"
                      onClick={() => onOpenPromoPreviewModal(true)}
                      className="min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 text-[#0284C7] dark:text-sky-300 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 mr-1"
                      title="Abrir modal de vista previa con dimensiones reales de esta tarjeta"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Vista Previa</span>
                    </button>
                    {activePromoItems.length > 1 && (
                      <select
                        value={selectedPromoIdx}
                        onChange={(e) =>
                          handleJumpPromoCard(selectedPromoIdx, Number(e.target.value))
                        }
                        aria-label="Mover tarjeta directamente a posición"
                        className="h-8 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10.5px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        {activePromoItems.map((_, posIdx) => (
                          <option key={posIdx} value={posIdx}>
                            Pos #{posIdx + 1}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      disabled={selectedPromoIdx === 0}
                      onClick={() => handleMovePromoCard(selectedPromoIdx, -1)}
                      aria-label="Mover antes"
                      className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={selectedPromoIdx === activePromoItems.length - 1}
                      onClick={() => handleMovePromoCard(selectedPromoIdx, 1)}
                      aria-label="Mover después"
                      className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicatePromoCard(selectedPromoIdx)}
                      aria-label="Duplicar"
                      className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePromoCard(selectedPromoIdx)}
                      aria-label="Eliminar tarjeta"
                      className="w-8 h-8 flex items-center justify-center rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div
                  className={`mx-auto transition-all ${
                    activeDevice === 'mobile' ? 'max-w-[185px]' : 'max-w-[240px]'
                  }`}
                >
                  <PromoBannerCard
                    item={activePromo}
                    products={products}
                    compactDensity={
                      activeDevice === 'mobile'
                        ? activePromoBlock?.mobileColumns === 3
                        : (activePromoBlock?.desktopColumns || 6) >= 5
                    }
                    cardAspectPreset={activePromoBlock?.cardAspectPreset}
                    mediaHeightPx={activePromoBlock?.mediaHeightPx}
                    standaloneCardPreview
                    previewOnly
                  />
                  {(() => {
                    const rType = inferBannerRedirectType({
                      redirectType: activePromo.redirectType,
                      productId: activePromo.productId,
                      categoryId: activePromo.categoryId,
                      linkUrl: activePromo.linkUrl,
                    });
                    const prodId =
                      (activePromo.productId || '').trim() ||
                      extractProductIdFromLink(activePromo.linkUrl);
                    const prod = prodId
                      ? products.find((p) => p.id === prodId)
                      : undefined;
                    const catId =
                      (activePromo.categoryId || '').trim() ||
                      extractCategoryIdFromLink(activePromo.linkUrl) ||
                      'all';
                    const cat = categories.find((c) => c.id === catId);
                    return (
                      <p className="mt-2 text-center text-[11px] font-semibold text-slate-600 dark:text-slate-300 truncate">
                        {rType === 'product'
                          ? prod
                            ? `Destino: Producto · ${prod.title}`
                            : 'Destino: Producto sin asignar'
                          : `Destino: Categoría · ${cat?.label || 'Toda la tienda'}`}
                      </p>
                    );
                  })()}
                </div>
              </div>

              {/* Promo Banner Controls */}
              <div className="lg:col-span-7 space-y-4 min-w-0">
                {/* 1. Custom Design & Colors Toggle */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-3">
                  <SwitchToggle
                    checked={activePromo.customColorsEnabled !== false}
                    onChange={(enabled) => {
                      updatePromoItem({ customColorsEnabled: enabled });
                      showToast(
                        enabled
                          ? 'Diseño y colores personalizados activados'
                          : 'Tarjeta vuelta al estado limpio neutro'
                      );
                    }}
                    label="Diseño y colores personalizados"
                    description="Desactivalo para que este banner vuelva al estado limpio blanco/neutro sin fondos ni etiquetas coloridas."
                  />

                  {activePromo.customColorsEnabled !== false && (
                    <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-700">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5">
                          <Palette className="w-3.5 h-3.5 text-[#0EA5E9]" />
                          <span>Estilo y paleta del banner</span>
                        </span>
                        {activePromoItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              updatePromoBlock({
                                items: activePromoItems.map((item) => ({
                                  ...item,
                                  customColorsEnabled: true,
                                  themeStyle: activePromo.themeStyle || 'warm-cream',
                                })),
                              });
                              showToast('Colores aplicados a todo el bloque');
                            }}
                            className="px-2 py-0.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
                          >
                            Aplicar paleta a todos
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {PROMO_THEME_OPTIONS.map((t) => {
                          const isSelected = activePromo.themeStyle === t.id;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() =>
                                updatePromoItem({
                                  customColorsEnabled: true,
                                  themeStyle: t.id,
                                })
                              }
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                                isSelected
                                  ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              <span
                                className={`w-3 h-3 rounded-full border ${t.swatchClass}`}
                              />
                              <span>{t.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700/80 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-slate-700 dark:text-slate-300 text-[11px]">
                            Color de fondo de esta tarjeta (con transparencia)
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {activePromoItems.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const bg1 = sanitizeHexColor(activePromo.cardBgColor);
                                  const bg2 = sanitizeHexColor(activePromo.cardBgColorEnd);
                                  const brd = sanitizeHexColor(activePromo.cardBorderColor);
                                  updatePromoBlock({
                                    items: activePromoItems.map((item) => ({
                                      ...item,
                                      customColorsEnabled: true,
                                      cardBgColor: bg1,
                                      cardBgColorEnd: bg2,
                                      cardBorderColor: brd,
                                    })),
                                  });
                                  showToast('Fondo aplicado a todas las tarjetas del bloque');
                                }}
                                className="px-2 py-0.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
                              >
                                Aplicar fondo al bloque
                              </button>
                            )}
                            {(activePromo.cardBgColor ||
                              activePromo.cardBgColorEnd ||
                              activePromo.cardBorderColor) && (
                              <button
                                type="button"
                                onClick={() =>
                                  updatePromoItem({
                                    cardBgColor: undefined,
                                    cardBgColorEnd: undefined,
                                    cardBorderColor: undefined,
                                  })
                                }
                                className="px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                              >
                                Limpiar fondo
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <ColorAlphaPicker
                            compact
                            label="Fondo tarjeta"
                            value={activePromo.cardBgColor}
                            defaultHex="#FFFFFF"
                            onChange={(c) =>
                              updatePromoItem({
                                customColorsEnabled: true,
                                cardBgColor: c,
                              })
                            }
                          />
                          <div className="space-y-1">
                            <ColorAlphaPicker
                              compact
                              label="Fondo 2 (degradado)"
                              value={activePromo.cardBgColorEnd}
                              defaultHex="#F8FAFC"
                              onChange={(c) =>
                                updatePromoItem({
                                  customColorsEnabled: true,
                                  cardBgColorEnd: c,
                                })
                              }
                            />
                            {activePromo.cardBgColorEnd && (
                              <button
                                type="button"
                                onClick={() =>
                                  updatePromoItem({ cardBgColorEnd: undefined })
                                }
                                className="text-[10px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                              >
                                Quitar degradado
                              </button>
                            )}
                          </div>
                          <ColorAlphaPicker
                            compact
                            label="Borde tarjeta"
                            value={activePromo.cardBorderColor}
                            defaultHex="#E2E8F0"
                            onChange={(c) =>
                              updatePromoItem({
                                customColorsEnabled: true,
                                cardBorderColor: c,
                              })
                            }
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. Per-Card Timer Toggle */}
                <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20 space-y-3">
                  <SwitchToggle
                    checked={activePromo.showFlashTimer !== false}
                    onChange={(enabled) => {
                      if (enabled) {
                        applyPromoTimerHours(activePromo.timerHours || 24);
                      } else {
                        updatePromoItem({ showFlashTimer: false });
                      }
                    }}
                    label="Activar temporizador en este banner"
                    description="Muestra el reloj de oferta relámpago en esta tarjeta."
                  />

                  {activePromo.showFlashTimer !== false && (
                    <div className="space-y-2 pt-2 border-t border-amber-200/70 dark:border-amber-900/40">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {([24, 48, 72] as const).map((h) => (
                          <button
                            key={h}
                            type="button"
                            onClick={() => applyPromoTimerHours(h)}
                            className={`px-2.5 py-1 rounded-md font-bold text-[11px] border cursor-pointer tabular-nums ${
                              activePromo.timerHours === h
                                ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {h}h
                          </button>
                        ))}
                        <div className="flex items-center gap-1 ml-auto">
                          <input
                            type="number"
                            min={1}
                            max={999}
                            value={promoManualHours}
                            onChange={(e) => setPromoManualHours(e.target.value)}
                            className="w-16 px-2 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-[11px] font-semibold tabular-nums text-slate-900 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const parsed = Number(promoManualHours);
                              if (!Number.isFinite(parsed) || parsed < 1) {
                                showToast('Ingresá horas entre 1 y 999');
                                return;
                              }
                              applyPromoTimerHours(parsed);
                            }}
                            className="px-2.5 py-1 rounded-md bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] font-bold text-[11px] cursor-pointer"
                          >
                            Fijar horas
                          </button>
                        </div>
                      </div>

                      <input
                        type="datetime-local"
                        value={toDateTimeLocalValue(activePromo.timerExpiresAt)}
                        onChange={(e) => {
                          const parsed = new Date(e.target.value);
                          if (Number.isNaN(parsed.getTime())) return;
                          const diffHrs = Math.max(
                            1,
                            Math.round((parsed.getTime() - Date.now()) / 3600_000)
                          );
                          setPromoManualHours(String(diffHrs));
                          updatePromoItem({
                            showFlashTimer: true,
                            timerHours: diffHrs,
                            timerExpiresAt: parsed.toISOString(),
                          });
                        }}
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-[11px] tabular-nums text-slate-900 dark:text-white"
                      />

                      <FlashTimerColorSelector
                        label="Color del temporizador de esta tarjeta"
                        value={activePromo.timerColor}
                        defaultColor={
                          activePromo.customColorsEnabled === false
                            ? 'clean'
                            : 'amber'
                        }
                        onChange={(color) => updatePromoItem({ timerColor: color })}
                        opacity={activePromo.timerOpacity ?? 100}
                        onOpacityChange={(val) =>
                          updatePromoItem({ timerOpacity: val })
                        }
                        onApplyAll={
                          activePromoItems.length > 1
                            ? () => {
                                const targetColor =
                                  normalizeFlashTimerColor(activePromo.timerColor) ||
                                  'amber';
                                const targetOpacity = activePromo.timerOpacity ?? 100;
                                updatePromoBlock({
                                  items: activePromoItems.map((item) => ({
                                    ...item,
                                    timerColor: targetColor,
                                    timerOpacity: targetOpacity,
                                  })),
                                });
                                showToast(
                                  'Color y transparencia aplicados a todas las tarjetas del bloque'
                                );
                              }
                            : undefined
                        }
                        applyAllLabel="Aplicar a todo el bloque"
                      />
                    </div>
                  )}
                </div>

                {/* 3. Video Upload, Cloudinary Optimization & Media */}
                {(() => {
                  const isActivePromoVideo =
                    activePromo.mediaMode === 'video' ||
                    (activePromo.variant === 'video-promo' &&
                      activePromo.mediaMode !== 'images' &&
                      Boolean(activePromo.videoUrl?.trim()));
                  return (
                    <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5">
                      <CloudinaryVideoControls
                        label={`Multimedia — Tarjeta #${selectedPromoIdx + 1}`}
                        mediaMode={isActivePromoVideo ? 'video' : 'image'}
                        onChangeMediaMode={(mode) =>
                          updatePromoItem({
                            mediaMode: mode === 'video' ? 'video' : 'images',
                          })
                        }
                        imageUrl={activePromo.image}
                        videoUrl={
                          activePromo.videoUrl?.startsWith('data:video/')
                            ? '[Archivo de video guardado en almacenamiento local]'
                            : activePromo.videoUrl?.startsWith('blob:')
                              ? '[Video temporal de esta sesión]'
                              : activePromo.videoUrl || ''
                        }
                        onChangeVideoUrl={(val) => {
                          if (
                            val ===
                              '[Archivo de video guardado en almacenamiento local]' ||
                            val === '[Video temporal de esta sesión]'
                          ) {
                            return;
                          }
                          updatePromoItem({
                            videoUrl: val,
                            mediaMode: val.trim() ? 'video' : 'images',
                          });
                        }}
                        allowVideoLayout
                        videoLayout={
                          activePromo.videoLayout ??
                          (activePromo.variant === 'video-promo' ||
                          isActivePromoVideo
                            ? 'background'
                            : 'thumbnail')
                        }
                        onChangeVideoLayout={(layout) =>
                          updatePromoItem({ videoLayout: layout })
                        }
                        cloudinaryConfig={activePromo.videoCloudinary}
                        onChangeCloudinaryConfig={(nextCfg) =>
                          updatePromoItem({ videoCloudinary: nextCfg })
                        }
                        onRequestUploadVideo={onTriggerPromoVideoUpload}
                        uploadProgress={promoVideoUploadProgress}
                        defaultDesktopAspect={
                          activePromoBlock?.cardAspectPreset &&
                          activePromoBlock.cardAspectPreset !== 'auto'
                            ? activePromoBlock.cardAspectPreset
                            : activePromo.variant === 'video-promo'
                              ? '3/4'
                              : activePromo.variant === 'product-spotlight'
                                ? '1/1'
                                : '16/9'
                        }
                        defaultMobileAspect={
                          activePromoBlock?.cardAspectPreset &&
                          activePromoBlock.cardAspectPreset !== 'auto'
                            ? activePromoBlock.cardAspectPreset
                            : activePromo.variant === 'video-promo'
                              ? '2/3'
                              : '16/9'
                        }
                        imageSlot={
                          <div className="space-y-2">
                            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                              <input
                                type="text"
                                value={activePromo.image || ''}
                                onChange={(e) =>
                                  updatePromoItem({ image: e.target.value })
                                }
                                placeholder="URL de imagen o portada..."
                                className="flex-1 min-w-0 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-md text-[11px] text-slate-100 placeholder:text-slate-500"
                              />
                              <button
                                type="button"
                                onClick={onTriggerPromoPosterUpload}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white text-slate-900 font-bold text-[11px] cursor-pointer whitespace-nowrap"
                              >
                                <Upload className="w-3 h-3" />
                                <span>Subir imagen</span>
                              </button>
                            </div>
                            {quickImagePool.length > 0 && (
                              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                                {quickImagePool.map((img, i) => (
                                  <button
                                    key={`promo-pool-${i}`}
                                    type="button"
                                    onClick={() => updatePromoItem({ image: img.src })}
                                    title={`Usar "${img.label}"`}
                                    className="w-9 h-9 rounded-md border border-slate-700 overflow-hidden shrink-0 bg-white cursor-pointer hover:border-[#3E8DA0]"
                                  >
                                    <img
                                      src={img.src}
                                      alt={img.label}
                                      className="w-full h-full object-cover"
                                      referrerPolicy="no-referrer"
                                    />
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        }
                      />

                      {isActivePromoVideo && (
                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 p-2">
                          <span className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            Póster / respaldo:
                          </span>
                          <input
                            type="text"
                            value={activePromo.image || ''}
                            onChange={(e) =>
                              updatePromoItem({ image: e.target.value })
                            }
                            placeholder="URL de imagen / portada..."
                            className="flex-1 min-w-0 px-2.5 py-1 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-[11px] text-slate-900 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={onTriggerPromoPosterUpload}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-white font-bold text-[10.5px] cursor-pointer whitespace-nowrap"
                          >
                            <Upload className="w-3 h-3" />
                            <span>Subir póster</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* 4. Variant, Title, Badge & Target */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  {PROMO_VARIANT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updatePromoItem({ variant: opt.id })}
                      className={`py-1.5 px-2 rounded-md font-semibold text-center truncate cursor-pointer ${
                        activePromo.variant === opt.id
                          ? 'bg-white dark:bg-slate-900 text-[#0284C7] shadow-2xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
                      {activePromo.isFreeCard ? (
                        <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <ShoppingBag className="w-3.5 h-3.5 text-[#0EA5E9]" />
                      )}
                      <span>
                        {activePromo.isFreeCard
                          ? 'Modo Tarjeta Libre (sin dependencia del catálogo)'
                          : 'Modo vinculado a producto del catálogo'}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (activePromo.isFreeCard) {
                          updatePromoItem({
                            isFreeCard: false,
                            productId: products[0]?.id,
                          });
                          showToast('Tarjeta vinculada al catálogo de productos');
                        } else {
                          updatePromoItem({
                            isFreeCard: true,
                            productId: undefined,
                          });
                          showToast('Tarjeta convertida a Tarjeta Libre independiente');
                        }
                      }}
                      className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-[#3E8DA0] cursor-pointer"
                    >
                      {activePromo.isFreeCard
                        ? 'Vincular a producto del catálogo'
                        : 'Convertir en Tarjeta Libre'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Título del banner
                    </label>
                    <input
                      type="text"
                      value={activePromo.title}
                      onChange={(e) => updatePromoItem({ title: e.target.value })}
                      className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Etiqueta / Descuento
                    </label>
                    <input
                      type="text"
                      value={activePromo.badge}
                      onChange={(e) => updatePromoItem({ badge: e.target.value })}
                      className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Subtítulo / Envío
                    </label>
                    <input
                      type="text"
                      value={activePromo.subtitle}
                      onChange={(e) =>
                        updatePromoItem({ subtitle: e.target.value })
                      }
                      className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Texto extra / Cuotas
                    </label>
                    <input
                      type="text"
                      value={activePromo.installmentsText || ''}
                      onChange={(e) =>
                        updatePromoItem({ installmentsText: e.target.value })
                      }
                      placeholder="Ej: 6 cuotas sin interés"
                      className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      <span className="inline-flex items-center gap-1">
                        <DollarSign className="w-3 h-3 text-[#0EA5E9]" />
                        <span>Precio manual ($ ARS, opcional)</span>
                      </span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="1"
                      value={
                        typeof activePromo.customPrice === 'number' &&
                        activePromo.customPrice > 0
                          ? activePromo.customPrice
                          : ''
                      }
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        const num = Number(raw);
                        updatePromoItem({
                          customPrice:
                            raw && Number.isFinite(num) && num > 0
                              ? Math.round(num)
                              : undefined,
                        });
                      }}
                      placeholder="Ej: 89900"
                      className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Precio anterior tachado (opcional)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="1"
                      value={
                        typeof activePromo.customOriginalPrice === 'number' &&
                        activePromo.customOriginalPrice > 0
                          ? activePromo.customOriginalPrice
                          : ''
                      }
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        const num = Number(raw);
                        updatePromoItem({
                          customOriginalPrice:
                            raw && Number.isFinite(num) && num > 0
                              ? Math.round(num)
                              : undefined,
                        });
                      }}
                      placeholder="Ej: 119900"
                      className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Texto de botón / acción (CTA)
                    </label>
                    <input
                      type="text"
                      value={activePromo.ctaLabel || ''}
                      onChange={(e) =>
                        updatePromoItem({ ctaLabel: e.target.value })
                      }
                      placeholder="Ej: Ver más / Agregar"
                      className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <BannerRedirectSelector
                      label="Redirección al hacer clic"
                      redirectType={activePromo.redirectType}
                      productId={activePromo.productId}
                      categoryId={activePromo.categoryId}
                      linkUrl={activePromo.linkUrl}
                      products={products}
                      categories={categories}
                      showCustomLink
                      onChange={(next) =>
                        updatePromoItem({
                          redirectType: next.redirectType,
                          productId: next.productId,
                          categoryId: next.categoryId,
                          linkUrl: next.linkUrl,
                        })
                      }
                    />
                  </div>
                </div>

                {/* Colores de textos */}
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5 text-[#0EA5E9]" />
                      <span>Colores de textos del banner (con transparencia)</span>
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {activePromoBlock.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextTitleColor = sanitizeHexColor(activePromo.titleColor);
                            const nextSubtitleColor = sanitizeHexColor(activePromo.subtitleColor);
                            const nextBadgeColor = sanitizeHexColor(activePromo.badgeColor);
                            const nextExtraColor = sanitizeHexColor(activePromo.extraColor);
                            setPromoDraft((prev) => {
                              const blocks = resolvePromoGridBlocks(prev).map((b, bIdx) =>
                                bIdx === selectedBlockIdx
                                  ? {
                                      ...b,
                                      items: b.items.map((item) => ({
                                        ...item,
                                        titleColor: nextTitleColor,
                                        subtitleColor: nextSubtitleColor,
                                        badgeColor: nextBadgeColor,
                                        extraColor: nextExtraColor,
                                      })),
                                    }
                                  : b
                              );
                              return rebuildPromoConfig(blocks, prev);
                            });
                            showToast('Colores de textos aplicados a todo el bloque');
                          }}
                          className="text-[10px] font-bold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer"
                        >
                          Aplicar textos al bloque
                        </button>
                      )}
                      {(activePromo.titleColor ||
                        activePromo.subtitleColor ||
                        activePromo.badgeColor ||
                        activePromo.extraColor) && (
                        <button
                          type="button"
                          onClick={() =>
                            updatePromoItem({
                              titleColor: undefined,
                              subtitleColor: undefined,
                              badgeColor: undefined,
                              extraColor: undefined,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-600 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Limpiar textos</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    <ColorAlphaPicker
                      compact
                      label="Título principal"
                      value={activePromo.titleColor}
                      defaultHex="#0F172A"
                      onChange={(c) => updatePromoItem({ titleColor: c })}
                    />
                    <ColorAlphaPicker
                      compact
                      label="Subtítulo"
                      value={activePromo.subtitleColor}
                      defaultHex="#475569"
                      onChange={(c) => updatePromoItem({ subtitleColor: c })}
                    />
                    <ColorAlphaPicker
                      compact
                      label="Etiqueta superior"
                      value={activePromo.badgeColor}
                      defaultHex="#FFE600"
                      onChange={(c) => updatePromoItem({ badgeColor: c })}
                    />
                    <ColorAlphaPicker
                      compact
                      label="Texto de extra"
                      value={activePromo.extraColor}
                      defaultHex="#0284C7"
                      onChange={(c) => updatePromoItem({ extraColor: c })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <BadgeColorControl
                    label="Color de % OFF en este banner"
                    value={activePromo.offerBadgeColor}
                    presets={OFFER_BADGE_COLOR_PRESETS}
                    previewText={activePromo.badge || '30% OFF'}
                    previewMode="pill"
                    defaultHexHint="#16A34A"
                    onChange={(next) =>
                      updatePromoItem({ offerBadgeColor: next })
                    }
                    applyAllLabel="Aplicar al bloque"
                    onApplyAll={() => {
                      const targetColor = sanitizeHexColor(activePromo.offerBadgeColor);
                      setPromoDraft((prev) => {
                        const blocks = resolvePromoGridBlocks(prev).map((b, bIdx) =>
                          bIdx === selectedBlockIdx
                            ? {
                                ...b,
                                items: b.items.map((item) => ({
                                  ...item,
                                  offerBadgeColor: targetColor,
                                })),
                              }
                            : b
                        );
                        return rebuildPromoConfig(blocks, prev);
                      });
                      showToast('Color de % OFF aplicado a todo el bloque');
                    }}
                  />
                  <BadgeColorControl
                    label="Color de Envío gratis"
                    value={activePromo.freeShippingColor}
                    presets={FREE_SHIPPING_COLOR_PRESETS}
                    previewText={activePromo.subtitle || 'Envío gratis'}
                    previewMode="text"
                    defaultHexHint="#0284C7"
                    onChange={(next) =>
                      updatePromoItem({ freeShippingColor: next })
                    }
                    applyAllLabel="Aplicar al bloque"
                    onApplyAll={() => {
                      const targetColor = sanitizeHexColor(activePromo.freeShippingColor);
                      setPromoDraft((prev) => {
                        const blocks = resolvePromoGridBlocks(prev).map((b, bIdx) =>
                          bIdx === selectedBlockIdx
                            ? {
                                ...b,
                                items: b.items.map((item) => ({
                                  ...item,
                                  freeShippingColor: targetColor,
                                })),
                              }
                            : b
                        );
                        return rebuildPromoConfig(blocks, prev);
                      });
                      showToast('Color de envío aplicado a todo el bloque');
                    }}
                  />
                </div>

                {activePromo.variant === 'editorial-promo' &&
                  (activePromo.mediaMode || 'images') === 'images' &&
                  quickImagePool.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-slate-700 dark:text-slate-300">
                          Ranura {activeEditorialSlot + 1} de 4 (carrusel editorial):
                        </span>
                        <div className="flex flex-wrap items-center gap-1">
                          {[0, 1, 2, 3].map((slotIdx) => (
                            <button
                              key={slotIdx}
                              type="button"
                              onClick={() => setActiveEditorialSlot(slotIdx)}
                              className={`px-2 py-0.5 rounded-xs text-[10px] font-bold cursor-pointer ${
                                activeEditorialSlot === slotIdx
                                  ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              Foto {slotIdx + 1}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => onTriggerPromoSlotUpload(activeEditorialSlot)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs border border-slate-300 dark:border-slate-700 text-[10px] font-semibold cursor-pointer"
                          >
                            <Upload className="w-3 h-3" />
                            <span>Subir</span>
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                        {quickImagePool.map((img, i) => (
                          <button
                            key={`${img.label}-${i}`}
                            type="button"
                            onClick={() =>
                              updateEditorialSlot(activeEditorialSlot, img.src)
                            }
                            className="w-9 h-9 rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0 bg-white cursor-pointer hover:border-[#3E8DA0]"
                          >
                            <img
                              src={img.src}
                              alt={img.label}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                <BannerTransferControls
                  currentSectionKey={`promo-block:${activePromoBlock.id}`}
                  categories={categories}
                  promoBlocks={promoBlocks}
                  canMoveOut={activePromoItems.length > 0}
                  onTransfer={(dest, mode) =>
                    transferBannerToDestination(
                      fromPromoItem(activePromo),
                      dest,
                      mode,
                      () => handleDeletePromoCard(selectedPromoIdx)
                    )
                  }
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
