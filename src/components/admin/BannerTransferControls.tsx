import React, { useMemo, useState } from 'react';
import { ArrowRightLeft, Copy, Send } from 'lucide-react';
import { CategoryItem } from '../../types';
import { PromoGridBlock } from '../PromoBannerGrid';

export type BannerTransferDestination =
  | { kind: 'hero-main' }
  | { kind: 'hero-secondary' }
  | { kind: 'category-hero'; categoryId: string }
  | { kind: 'category-secondary'; categoryId: string }
  | { kind: 'category-floating'; categoryId: string }
  | { kind: 'promo-block'; blockId: string };

interface BannerTransferControlsProps {
  currentSectionKey: string;
  categories: CategoryItem[];
  promoBlocks?: PromoGridBlock[];
  allowHeroMain?: boolean;
  allowHeroSecondary?: boolean;
  allowCategories?: boolean;
  allowPromoBlocks?: boolean;
  canMoveOut?: boolean;
  moveDisabledReason?: string;
  onTransfer: (
    destination: BannerTransferDestination,
    mode: 'move' | 'copy'
  ) => void;
}

function encodeDestination(dest: BannerTransferDestination): string {
  switch (dest.kind) {
    case 'hero-main':
      return 'hero-main';
    case 'hero-secondary':
      return 'hero-secondary';
    case 'category-hero':
      return `category-hero:${dest.categoryId}`;
    case 'category-secondary':
      return `category-secondary:${dest.categoryId}`;
    case 'category-floating':
      return `category-floating:${dest.categoryId}`;
    case 'promo-block':
      return `promo-block:${dest.blockId}`;
  }
}

function decodeDestination(raw: string): BannerTransferDestination | null {
  if (raw === 'hero-main') return { kind: 'hero-main' };
  if (raw === 'hero-secondary') return { kind: 'hero-secondary' };
  if (raw.startsWith('category-hero:')) {
    return { kind: 'category-hero', categoryId: raw.slice('category-hero:'.length) };
  }
  if (raw.startsWith('category-secondary:')) {
    return {
      kind: 'category-secondary',
      categoryId: raw.slice('category-secondary:'.length),
    };
  }
  if (raw.startsWith('category-floating:')) {
    return {
      kind: 'category-floating',
      categoryId: raw.slice('category-floating:'.length),
    };
  }
  if (raw.startsWith('promo-block:')) {
    return { kind: 'promo-block', blockId: raw.slice('promo-block:'.length) };
  }
  return null;
}

export const BannerTransferControls: React.FC<BannerTransferControlsProps> = ({
  currentSectionKey,
  categories,
  promoBlocks = [],
  allowHeroMain = true,
  allowHeroSecondary = true,
  allowCategories = true,
  allowPromoBlocks = true,
  canMoveOut = true,
  moveDisabledReason,
  onTransfer,
}) => {
  const selectableCategories = useMemo(
    () => categories.filter((c) => c.id !== 'all'),
    [categories]
  );

  const options = useMemo(() => {
    const list: Array<{ value: string; label: string; group: string }> = [];
    if (allowHeroMain && currentSectionKey !== 'hero-main') {
      list.push({
        value: 'hero-main',
        label: 'Portada · Banner Principal (Hero)',
        group: 'Portada',
      });
    }
    if (allowHeroSecondary && currentSectionKey !== 'hero-secondary') {
      list.push({
        value: 'hero-secondary',
        label: 'Portada · Banner Secundario PC',
        group: 'Portada',
      });
    }
    if (allowPromoBlocks) {
      promoBlocks.forEach((blk, idx) => {
        const key = `promo-block:${blk.id}`;
        if (key !== currentSectionKey) {
          list.push({
            value: key,
            label: `Promo · Bloque #${idx + 1}: ${blk.title || 'Sin título'}`,
            group: 'Bloques Promo',
          });
        }
      });
    }
    if (allowCategories) {
      selectableCategories.forEach((cat) => {
        const heroKey = `category-hero:${cat.id}`;
        const secKey = `category-secondary:${cat.id}`;
        const floatKey = `category-floating:${cat.id}`;
        if (heroKey !== currentSectionKey) {
          list.push({
            value: heroKey,
            label: `Categoría ${cat.label} · Banner Superior`,
            group: 'Categorías',
          });
        }
        if (secKey !== currentSectionKey) {
          list.push({
            value: secKey,
            label: `Categoría ${cat.label} · Secundario PC`,
            group: 'Categorías',
          });
        }
        if (floatKey !== currentSectionKey) {
          list.push({
            value: floatKey,
            label: `Categoría ${cat.label} · Carrusel Flotante`,
            group: 'Categorías',
          });
        }
      });
    }
    return list;
  }, [
    allowHeroMain,
    allowHeroSecondary,
    allowPromoBlocks,
    allowCategories,
    currentSectionKey,
    promoBlocks,
    selectableCategories,
  ]);

  const [selectedValue, setSelectedValue] = useState<string>('');
  const effectiveValue =
    options.some((o) => o.value === selectedValue)
      ? selectedValue
      : options[0]?.value || '';

  if (options.length === 0) return null;

  const grouped = options.reduce<Record<string, typeof options>>((acc, opt) => {
    if (!acc[opt.group]) acc[opt.group] = [];
    acc[opt.group].push(opt);
    return acc;
  }, {});

  const handleAction = (mode: 'move' | 'copy') => {
    const dest = decodeDestination(effectiveValue);
    if (!dest) return;
    onTransfer(dest, mode);
  };

  return (
    <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50/80 dark:bg-slate-950/60 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
          <ArrowRightLeft className="w-3.5 h-3.5 text-[#0EA5E9]" />
          <span>Ubicación · Mover o copiar a otra sección</span>
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={effectiveValue}
          onChange={(e) => setSelectedValue(e.target.value)}
          aria-label="Seleccionar sección de destino"
          className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 cursor-pointer"
        >
          {Object.entries(grouped).map(([groupLabel, items]) => (
            <optgroup key={groupLabel} label={groupLabel}>
              {items.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={!canMoveOut}
            title={
              !canMoveOut
                ? moveDisabledReason || 'No se puede vaciar la sección actual'
                : 'Quitar de esta sección y mover al destino seleccionado'
            }
            onClick={() => handleAction('move')}
            className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 disabled:opacity-40 text-[#4BA2B6] text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap"
          >
            <Send className="w-3 h-3" />
            <span>Mover</span>
          </button>
          <button
            type="button"
            title="Copiar manteniendo también este banner aquí"
            onClick={() => handleAction('copy')}
            className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap"
          >
            <Copy className="w-3 h-3" />
            <span>Copiar</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export { encodeDestination };
