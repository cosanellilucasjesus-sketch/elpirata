import React from 'react';
import {
  EyeOff,
  LayoutGrid,
  Palette,
  RotateCcw,
} from 'lucide-react';
import {
  PromoBannerGridConfig,
  VisualCategoriesSectionStyle,
  sanitizeVisualCategoriesSectionStyle,
} from '../../PromoBannerGrid';
import { ColorAlphaPicker } from '../ColorAlphaPicker';
import {
  PromoDraftUpdater,
  SwitchToggle,
} from './BannerStudioShared';

interface HomeCategoriesSectionPanelProps {
  embedded: boolean;
  promoDraft: PromoBannerGridConfig;
  setPromoDraft: PromoDraftUpdater;
  categoriesCount: number;
  onOpenCategoryBanners?: () => void;
  showToast: (msg: string) => void;
}

export const HomeCategoriesSectionPanel: React.FC<HomeCategoriesSectionPanelProps> = ({
  embedded,
  promoDraft,
  setPromoDraft,
  categoriesCount,
  onOpenCategoryBanners,
  showToast,
}) => {
  const catSec = promoDraft.visualCategoriesSectionStyle || {};

  const updateCatSec = (patch: Partial<VisualCategoriesSectionStyle>) => {
    setPromoDraft((prev) => ({
      ...prev,
      visualCategoriesSectionStyle: sanitizeVisualCategoriesSectionStyle({
        ...(prev.visualCategoriesSectionStyle || {}),
        ...patch,
      }),
    }));
  };

  const hasCatSecColors = Boolean(
    typeof catSec.bgOpacity === 'number' ||
      catSec.bgNoShadow ||
      catSec.bgColor ||
      catSec.bgColorEnd ||
      catSec.borderColor ||
      catSec.titleColor ||
      catSec.iconColor ||
      catSec.actionColor
  );

  const catGridOpacityPct =
    typeof catSec.bgOpacity === 'number'
      ? Math.round(catSec.bgOpacity * 100)
      : catSec.bgColor || catSec.bgColorEnd
        ? 100
        : 80;

  const isCatTransparentNoShadowActive =
    catGridOpacityPct === 0 &&
    Boolean(catSec.bgNoShadow) &&
    !catSec.bgColor &&
    !catSec.bgColorEnd &&
    !catSec.borderColor;

  return (
    <div
      className={
        embedded
          ? 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-4 space-y-4 text-xs'
          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5 text-xs'
      }
    >
      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 text-sm">
              <LayoutGrid className="w-4 h-4 text-[#0EA5E9]" />
              <span>
                Categorías del catálogo — Visibilidad y estilo en Inicio
              </span>
            </span>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Mostrá u ocultá el bloque visual de categorías en la portada y personalizá sus colores y degradados.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {onOpenCategoryBanners && (
              <button
                type="button"
                onClick={onOpenCategoryBanners}
                className="min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 text-[#0284C7] dark:text-sky-300 text-[11px] font-bold whitespace-nowrap cursor-pointer"
              >
                <span>Banners por Categoría ({categoriesCount})</span>
              </button>
            )}
            {hasCatSecColors && (
              <button
                type="button"
                onClick={() => {
                  setPromoDraft((prev) => ({
                    ...prev,
                    visualCategoriesSectionStyle: undefined,
                  }));
                  showToast('Fondo del bloque de Categorías del catálogo restaurado');
                }}
                className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Restaurar colores</span>
              </button>
            )}
          </div>
        </div>

        <div className="p-3 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700">
          <SwitchToggle
            checked={promoDraft.showVisualCategoriesOnHome !== false}
            onChange={(show) =>
              setPromoDraft((prev) => ({
                ...prev,
                showVisualCategoriesOnHome: show,
              }))
            }
            label="Mostrar sección 'Categorías del catálogo' en la página de inicio"
            description="Ocultala temporalmente si querés dejar solo tus bloques modulares personalizados."
          />
        </div>

        <div className="space-y-2.5 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
              <Palette className="w-3.5 h-3.5 text-[#0EA5E9]" />
              <span>Paleta y transparencia de la cuadrícula en Portada</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  updateCatSec({
                    bgOpacity: 0,
                    bgColor: undefined,
                    bgColorEnd: undefined,
                    borderColor: undefined,
                    bgNoShadow: true,
                  });
                  showToast('Fondo transparente y sombras de categorías quitadas');
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[10px] font-bold cursor-pointer transition-colors ${
                  isCatTransparentNoShadowActive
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
                  const nextNoShadow = !catSec.bgNoShadow;
                  updateCatSec({ bgNoShadow: nextNoShadow ? true : undefined });
                  showToast(
                    nextNoShadow
                      ? 'Sombras de cuadrícula quitadas'
                      : 'Sombras de cuadrícula restauradas'
                  );
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[10px] font-bold cursor-pointer transition-colors ${
                  catSec.bgNoShadow
                    ? 'border-[#4BA2B6] bg-orange-50 dark:bg-orange-950/50 text-[#C2410C] dark:text-orange-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                <span>{catSec.bgNoShadow ? 'Sin sombras ✓' : 'Quitar sombras'}</span>
              </button>
            </div>
          </div>

          <div className="p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 space-y-2">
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
                  const active = catGridOpacityPct === preset.pct;
                  return (
                    <button
                      key={preset.pct}
                      type="button"
                      onClick={() =>
                        updateCatSec({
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
                value={catGridOpacityPct}
                onChange={(e) =>
                  updateCatSec({ bgOpacity: Number(e.target.value) / 100 })
                }
                aria-label="Transparencia del fondo de cuadrícula de categorías"
                className="flex-1 h-1.5 accent-[#0EA5E9] cursor-pointer"
              />
              <span className="text-[11px] font-extrabold text-[#0EA5E9] tabular-nums w-10 text-right">
                {catGridOpacityPct}%
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            <ColorAlphaPicker
              compact
              label="Fondo principal"
              value={catSec.bgColor}
              defaultHex="#FFFFFF"
              onChange={(c) => updateCatSec({ bgColor: c })}
            />
            <div className="space-y-1">
              <ColorAlphaPicker
                compact
                label="Fondo 2 (degradado)"
                value={catSec.bgColorEnd}
                defaultHex="#F0F9FF"
                onChange={(c) => updateCatSec({ bgColorEnd: c })}
              />
              {catSec.bgColorEnd && (
                <button
                  type="button"
                  onClick={() => updateCatSec({ bgColorEnd: undefined })}
                  className="text-[10px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                >
                  Usar color sólido (sin degradado)
                </button>
              )}
            </div>
            <ColorAlphaPicker
              compact
              label="Borde del bloque"
              value={catSec.borderColor}
              defaultHex="#E2E8F0"
              onChange={(c) => updateCatSec({ borderColor: c })}
            />
            <ColorAlphaPicker
              compact
              label="Título de sección"
              value={catSec.titleColor}
              defaultHex="#0F172A"
              onChange={(c) => updateCatSec({ titleColor: c })}
            />
            <ColorAlphaPicker
              compact
              label="Ícono de sección"
              value={catSec.iconColor}
              defaultHex="#0EA5E9"
              onChange={(c) => updateCatSec({ iconColor: c })}
            />
            <ColorAlphaPicker
              compact
              label="Botón Ver categorías"
              value={catSec.actionColor}
              defaultHex="#0284C7"
              onChange={(c) => updateCatSec({ actionColor: c })}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
