import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  FolderOpen,
  Home,
  Layers,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  BenefitStripItem,
  DEFAULT_BENEFIT_STRIPS,
  DEFAULT_HOME_SECTIONS_ORDER,
  DEFAULT_PIRATA_PLUS_CONFIG,
  HomeBannerSectionId,
  MAX_BENEFIT_STRIPS,
  PirataPlusBannerConfig,
  clampBenefitStripCount,
} from '../../PromoBannerGrid';
import { PirataPlusBanner } from '../../PirataPlusBanner';
import { ColorAlphaPicker } from '../ColorAlphaPicker';
import { PromoDraftUpdater } from './BannerStudioShared';
import { BannerRedirectSelector } from './BannerRedirectSelector';
import { CategoryItem, Product } from '../../../types';

import type { BannerDeviceViewport } from '../../../config/responsiveBannerConfig';

interface PirataPlusSectionPanelProps {
  embedded: boolean;
  activeDevice?: BannerDeviceViewport;
  resolvedPirataPlus: PirataPlusBannerConfig;
  updatePirataPlus: (patch: Partial<PirataPlusBannerConfig>) => void;
  resolvedHomeSectionsOrder: HomeBannerSectionId[];
  handleMoveHomeSection: (index: number, targetIndex: number) => void;
  setPromoDraft: PromoDraftUpdater;
  categories?: CategoryItem[];
  products?: Product[];
  showToast: (msg: string) => void;
}

const STRIP_COLOR_PRESETS = [
  {
    label: 'Clásico',
    from: '#8B0D7A',
    mid: '#BF1178',
    to: '#E5006F',
    text: '#FFFFFF',
  },
  {
    label: 'Celeste',
    from: '#0369A1',
    mid: '#0284C7',
    to: '#0EA5E9',
    text: '#FFFFFF',
  },
  {
    label: 'Naranja',
    from: '#C2410C',
    mid: '#EA580C',
    to: '#F59E0B',
    text: '#FFFFFF',
  },
  {
    label: 'Verde',
    from: '#047857',
    mid: '#10B981',
    to: '#22C55E',
    text: '#FFFFFF',
  },
  {
    label: 'Negro',
    from: '#0F172A',
    mid: '#1E293B',
    to: '#334155',
    text: '#FFFFFF',
  },
];

const QUANTITY_OPTIONS = [0, 1, 2, 3, 4] as const;

export const PirataPlusSectionPanel: React.FC<PirataPlusSectionPanelProps> = ({
  embedded,
  activeDevice = 'desktop',
  resolvedPirataPlus,
  updatePirataPlus,
  resolvedHomeSectionsOrder,
  handleMoveHomeSection,
  setPromoDraft,
  categories = [],
  products = [],
  showToast,
}) => {
  const [selectedStripIdx, setSelectedStripIdx] = useState(0);
  const [previewScope, setPreviewScope] = useState<'home' | 'category'>('home');

  const homeCount = clampBenefitStripCount(
    resolvedPirataPlus.homeCount,
    resolvedPirataPlus.enabled === false ? 0 : 1
  );
  const categoryCount = clampBenefitStripCount(
    resolvedPirataPlus.categoryCount,
    resolvedPirataPlus.enabled === false ? 0 : 1
  );

  const strips: BenefitStripItem[] = DEFAULT_BENEFIT_STRIPS.map((def, idx) => {
    const existing = resolvedPirataPlus.strips?.[idx];
    if (idx === 0) {
      return {
        ...def,
        ...(existing || {}),
        brandText: resolvedPirataPlus.brandText || def.brandText,
        tagline: resolvedPirataPlus.tagline || def.tagline,
        bgColorFrom: resolvedPirataPlus.bgColorFrom || def.bgColorFrom,
        bgColorMid: resolvedPirataPlus.bgColorMid || def.bgColorMid,
        bgColorTo: resolvedPirataPlus.bgColorTo || def.bgColorTo,
        textColor: resolvedPirataPlus.textColor || def.textColor,
        actionMode: resolvedPirataPlus.actionMode || def.actionMode,
        redirectType: resolvedPirataPlus.redirectType ?? existing?.redirectType,
        productId: resolvedPirataPlus.productId ?? existing?.productId,
        categoryId: resolvedPirataPlus.categoryId ?? existing?.categoryId,
        linkUrl: resolvedPirataPlus.linkUrl ?? def.linkUrl,
      };
    }
    return existing ? { ...def, ...existing } : { ...def };
  });

  const activeStrip = strips[selectedStripIdx] || strips[0];
  const activeDef =
    DEFAULT_BENEFIT_STRIPS[selectedStripIdx] || DEFAULT_BENEFIT_STRIPS[0];

  const handleUpdateStrip = (
    idx: number,
    patch: Partial<BenefitStripItem>
  ) => {
    const nextStrips = strips.map((item, i) =>
      i === idx ? { ...item, ...patch } : item
    );
    if (idx === 0) {
      updatePirataPlus({
        ...patch,
        strips: nextStrips,
      });
    } else {
      updatePirataPlus({
        strips: nextStrips,
      });
    }
  };

  const handleCountChange = (
    target: 'home' | 'category',
    nextValue: number
  ) => {
    const clamped = clampBenefitStripCount(nextValue, 1);
    const nextHome = target === 'home' ? clamped : homeCount;
    const nextCategory = target === 'category' ? clamped : categoryCount;
    updatePirataPlus({
      homeCount: nextHome,
      categoryCount: nextCategory,
      enabled: nextHome > 0 || nextCategory > 0,
      strips,
    });
    setPreviewScope(target);
  };

  return (
    <div
      className={
        embedded
          ? 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-4 space-y-4 text-xs'
          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5 text-xs'
      }
    >
      {/* Franjas de Beneficios + Selectores de Cantidad */}
      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#0EA5E9]" />
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Franjas de Beneficios &quot;pirata+&quot;
              </h3>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Elegí cuántas franjas mostrar en la página principal y en la sección de categorías (de 0 a {MAX_BENEFIT_STRIPS}), y personalizá cada una.
            </p>
          </div>
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
            Portada: {homeCount} · Categorías: {categoryCount} · {activeDevice === 'mobile' ? 'Móvil' : 'Escritorio'}
          </span>
        </div>

        {/* Selectores independientes de cantidad (Portada vs Categorías) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="benefits-home-count-select"
                className="inline-flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100 text-xs"
              >
                <Home className="w-3.5 h-3.5 text-[#0EA5E9]" />
                <span>Cantidad en Página Principal</span>
              </label>
              <select
                id="benefits-home-count-select"
                value={homeCount}
                onChange={(e) =>
                  handleCountChange('home', Number(e.target.value))
                }
                className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white cursor-pointer"
              >
                {QUANTITY_OPTIONS.map((qty) => (
                  <option key={qty} value={qty}>
                    {qty === 0
                      ? '0 franjas (Oculta)'
                      : qty === 1
                        ? '1 franja'
                        : `${qty} franjas`}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              {QUANTITY_OPTIONS.map((qty) => {
                const active = homeCount === qty;
                return (
                  <button
                    key={qty}
                    type="button"
                    onClick={() => handleCountChange('home', qty)}
                    className={`flex-1 py-1.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer tabular-nums ${
                      active
                        ? 'border-[#4BA2B6] bg-transparent border border-[#4BA2B6] text-[#4BA2B6] shadow-2xs'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:border-[#3E8DA0]'
                    }`}
                  >
                    {qty}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="benefits-category-count-select"
                className="inline-flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100 text-xs"
              >
                <FolderOpen className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>Cantidad en Sección de Categorías</span>
              </label>
              <select
                id="benefits-category-count-select"
                value={categoryCount}
                onChange={(e) =>
                  handleCountChange('category', Number(e.target.value))
                }
                className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white cursor-pointer"
              >
                {QUANTITY_OPTIONS.map((qty) => (
                  <option key={qty} value={qty}>
                    {qty === 0
                      ? '0 franjas (Oculta)'
                      : qty === 1
                        ? '1 franja'
                        : `${qty} franjas`}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              {QUANTITY_OPTIONS.map((qty) => {
                const active = categoryCount === qty;
                return (
                  <button
                    key={qty}
                    type="button"
                    onClick={() => handleCountChange('category', qty)}
                    className={`flex-1 py-1.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer tabular-nums ${
                      active
                        ? 'border-[#4BA2B6] bg-transparent border border-[#4BA2B6] text-[#4BA2B6] shadow-2xs'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:border-[#3E8DA0]'
                    }`}
                  >
                    {qty}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Vista previa en vivo según ubicación */}
        <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#0EA5E9]" />
              <span>Vista previa de franjas visibles</span>
            </span>
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setPreviewScope('home')}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                  previewScope === 'home'
                    ? 'bg-white dark:bg-slate-800 text-[#0284C7] dark:text-sky-300 shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Página Principal ({homeCount})
              </button>
              <button
                type="button"
                onClick={() => setPreviewScope('category')}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                  previewScope === 'category'
                    ? 'bg-white dark:bg-slate-800 text-[#EA580C] dark:text-orange-300 shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Categorías ({categoryCount})
              </button>
            </div>
          </div>

          {(previewScope === 'home' ? homeCount : categoryCount) === 0 ? (
            <div className="py-4 px-3 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-center text-[11px] text-slate-500 dark:text-slate-400">
              No se mostrarán franjas de beneficios en{' '}
              <strong>
                {previewScope === 'home'
                  ? 'la Página Principal'
                  : 'la Sección de Categorías'}
              </strong>{' '}
              (cantidad configurada en 0).
            </div>
          ) : (
            <div
              className={
                activeDevice === 'mobile'
                  ? 'max-w-[390px] mx-auto transition-all'
                  : 'w-full transition-all'
              }
            >
              <PirataPlusBanner
                hasHeroAbove={false}
                placement={previewScope}
                config={resolvedPirataPlus}
                onFilterFreeShipping={() => {}}
                onFilterInstallments={() => {}}
                onFilterStockCba={() => {}}
                onShowAllOffers={() => {}}
                onOpenPriceAlerts={() => {}}
              />
            </div>
          )}
        </div>

        {/* Selector de franja individual (#1 a #4) para editar textos y colores */}
        <div className="space-y-3 pt-1 border-t border-slate-200/70 dark:border-slate-700/70">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
              Personalizar cada franja de beneficios:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {strips.map((strip, idx) => {
                const isSelected = selectedStripIdx === idx;
                const activeOnHome = idx < homeCount;
                const activeOnCat = idx < categoryCount;
                return (
                  <button
                    key={strip.id}
                    type="button"
                    onClick={() => setSelectedStripIdx(idx)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#4BA2B6] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300 ring-1 ring-[#0EA5E9]'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-sky-300'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{
                        backgroundImage: `linear-gradient(90deg, ${strip.bgColorFrom}, ${strip.bgColorTo})`,
                      }}
                    />
                    <span>
                      #{idx + 1} · {strip.brandText}
                    </span>
                    {(activeOnHome || activeOnCat) && (
                      <span className="text-[9px] px-1 py-0.2 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-extrabold">
                        {activeOnHome && activeOnCat
                          ? 'P+C'
                          : activeOnHome
                            ? 'P'
                            : 'C'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                Insignia / Marca (#{selectedStripIdx + 1})
              </label>
              <input
                type="text"
                value={activeStrip.brandText}
                onChange={(e) =>
                  handleUpdateStrip(selectedStripIdx, {
                    brandText: e.target.value,
                  })
                }
                placeholder={activeDef.brandText}
                className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                Mensaje principal de la franja #{selectedStripIdx + 1}
              </label>
              <input
                type="text"
                value={activeStrip.tagline}
                onChange={(e) =>
                  handleUpdateStrip(selectedStripIdx, {
                    tagline: e.target.value,
                  })
                }
                placeholder={activeDef.tagline}
                className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                Acción al hacer clic
              </label>
              <select
                value={activeStrip.actionMode || 'benefits-modal'}
                onChange={(e) =>
                  handleUpdateStrip(selectedStripIdx, {
                    actionMode:
                      e.target.value === 'link' ? 'link' : 'benefits-modal',
                  })
                }
                className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white cursor-pointer"
              >
                <option value="benefits-modal">Abrir modal de beneficios</option>
                <option value="link">Ir a enlace personalizado</option>
              </select>
            </div>
          </div>

          {activeStrip.actionMode === 'link' && (
            <BannerRedirectSelector
              compact
              label={`Redirección al hacer clic (Franja #${selectedStripIdx + 1})`}
              redirectType={activeStrip.redirectType}
              productId={activeStrip.productId}
              categoryId={activeStrip.categoryId}
              linkUrl={activeStrip.linkUrl}
              products={products}
              categories={categories}
              showCustomLink
              onChange={(next) =>
                handleUpdateStrip(selectedStripIdx, {
                  redirectType: next.redirectType,
                  productId: next.productId,
                  categoryId: next.categoryId,
                  linkUrl: next.linkUrl,
                })
              }
            />
          )}

          <div className="space-y-2.5 pt-1 border-t border-slate-200/70 dark:border-slate-700/70">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-pink-500" />
                <span>
                  Barra de colores y degradado (Franja #{selectedStripIdx + 1})
                </span>
              </span>
              <div className="flex flex-wrap items-center gap-1">
                {STRIP_COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      handleUpdateStrip(selectedStripIdx, {
                        bgColorFrom: preset.from,
                        bgColorMid: preset.mid,
                        bgColorTo: preset.to,
                        textColor: preset.text,
                      })
                    }
                    title={`Aplicar barra ${preset.label}`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-bold text-slate-700 dark:text-slate-200 hover:border-[#3E8DA0] cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className="w-3.5 h-3.5 rounded-full border border-black/15"
                      style={{
                        backgroundImage: `linear-gradient(90deg, ${preset.from}, ${preset.mid}, ${preset.to})`,
                      }}
                    />
                    <span>{preset.label}</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    handleUpdateStrip(selectedStripIdx, {
                      bgColorFrom: activeDef.bgColorFrom,
                      bgColorMid: activeDef.bgColorMid,
                      bgColorTo: activeDef.bgColorTo,
                      textColor: activeDef.textColor,
                    });
                    showToast(
                      `Colores de la franja #${selectedStripIdx + 1} restablecidos`
                    );
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-slate-300 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Restablecer</span>
                </button>
              </div>
            </div>

            <div
              aria-label={`Vista previa de la barra de colores franja #${selectedStripIdx + 1}`}
              className="h-3 w-full rounded-full border border-black/10 dark:border-white/15 shadow-inner"
              style={{
                backgroundImage: `linear-gradient(90deg, ${
                  activeStrip.bgColorFrom || '#8B0D7A'
                } 0%, ${activeStrip.bgColorMid || '#BF1178'} 52%, ${
                  activeStrip.bgColorTo || '#E5006F'
                } 100%)`,
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              <ColorAlphaPicker
                compact
                label="Degradado 1"
                value={activeStrip.bgColorFrom}
                defaultHex={activeDef.bgColorFrom || '#8B0D7A'}
                onChange={(c) =>
                  handleUpdateStrip(selectedStripIdx, { bgColorFrom: c })
                }
              />
              <ColorAlphaPicker
                compact
                label="Degradado centro"
                value={activeStrip.bgColorMid}
                defaultHex={activeDef.bgColorMid || '#BF1178'}
                onChange={(c) =>
                  handleUpdateStrip(selectedStripIdx, { bgColorMid: c })
                }
              />
              <ColorAlphaPicker
                compact
                label="Degradado 3"
                value={activeStrip.bgColorTo}
                defaultHex={activeDef.bgColorTo || '#E5006F'}
                onChange={(c) =>
                  handleUpdateStrip(selectedStripIdx, { bgColorTo: c })
                }
              />
              <ColorAlphaPicker
                compact
                label="Color texto"
                value={activeStrip.textColor}
                defaultHex={activeDef.textColor || '#FFFFFF'}
                onChange={(c) =>
                  handleUpdateStrip(selectedStripIdx, { textColor: c })
                }
              />
            </div>
          </div>
        </div>
      </div>

      {/* Orden Global de Secciones en Portada */}
      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#0EA5E9]" />
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Ubicación y Orden de Secciones en la Portada
              </h3>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Reordená en qué secuencia aparecen el Carrusel Hero, las Franjas de Beneficios y los Bloques Promo en la tienda pública.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setPromoDraft((prev) => ({
                ...prev,
                homeSectionsOrder: [...DEFAULT_HOME_SECTIONS_ORDER],
              }))
            }
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Orden clásico</span>
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {resolvedHomeSectionsOrder.map((secId: HomeBannerSectionId, idx: number) => {
            const label =
              secId === 'hero'
                ? 'Carrusel Hero + 3 Secundarios'
                : secId === 'pirata-plus'
                  ? 'Franjas de Beneficios'
                  : 'Bloques Cuadrícula Promo';
            return (
              <div
                key={secId}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <div className="min-w-0 flex items-center gap-2">
                  <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-[#0EA5E9] text-[10px] font-extrabold tabular-nums">
                    #{idx + 1}
                  </span>
                  <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
                    {label}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveHomeSection(idx, idx - 1)}
                    aria-label={`Subir ${label}`}
                    className="w-7 h-7 flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === resolvedHomeSectionsOrder.length - 1}
                    onClick={() => handleMoveHomeSection(idx, idx + 1)}
                    aria-label={`Bajar ${label}`}
                    className="w-7 h-7 flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
