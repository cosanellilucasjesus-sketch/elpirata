import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Images,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { HeroSecondaryBannerConfig } from '../../../config/heroBannerConfig';
import { compressImageToWebp } from '../../../utils/imageValidation';
import { QuickImagePoolEntry, SwitchToggle } from './BannerStudioShared';

const MAX_CAROUSEL_IMAGES = 4;
const INTERVAL_OPTIONS = [2, 3, 3.5, 5, 7];

interface SecondaryCarouselControlsProps {
  banner: HeroSecondaryBannerConfig;
  onUpdate: (patch: Partial<HeroSecondaryBannerConfig>) => void;
  quickImagePool?: QuickImagePoolEntry[];
  compact?: boolean;
}

function getNormalizedImages(banner: HeroSecondaryBannerConfig): string[] {
  const fromList = Array.isArray(banner.images)
    ? banner.images
        .map((u) => (typeof u === 'string' ? u.trim() : ''))
        .filter(Boolean)
    : [];
  if (fromList.length > 0) return fromList.slice(0, MAX_CAROUSEL_IMAGES);
  const single = typeof banner.image === 'string' ? banner.image.trim() : '';
  return single ? [single] : [];
}

export const SecondaryCarouselControls: React.FC<SecondaryCarouselControlsProps> = ({
  banner,
  onUpdate,
  quickImagePool = [],
  compact = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [urlDraft, setUrlDraft] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (banner.mediaMode === 'video') return null;

  const isEnabled = banner.carouselEnabled === true;
  const images = getNormalizedImages(banner);
  const remainingSlots = Math.max(0, MAX_CAROUSEL_IMAGES - images.length);
  const intervalSec =
    typeof banner.carouselIntervalSeconds === 'number' &&
    Number.isFinite(banner.carouselIntervalSeconds)
      ? banner.carouselIntervalSeconds
      : 3.5;

  const commitImages = (nextRaw: string[]) => {
    const cleaned = Array.from(
      new Set(nextRaw.map((u) => u.trim()).filter(Boolean))
    ).slice(0, MAX_CAROUSEL_IMAGES);
    onUpdate({
      images: cleaned,
      image: cleaned[0] || '',
    });
  };

  const handleToggle = (next: boolean) => {
    setErrorMsg('');
    if (next) {
      const seeded = getNormalizedImages(banner);
      onUpdate({
        carouselEnabled: true,
        images: seeded,
        image: seeded[0] || banner.image || '',
        carouselIntervalSeconds: intervalSec,
      });
      return;
    }
    onUpdate({
      carouselEnabled: false,
    });
  };

  const handleAddUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) return;
    if (images.length >= MAX_CAROUSEL_IMAGES) {
      setErrorMsg(`Máximo ${MAX_CAROUSEL_IMAGES} imágenes por bloque.`);
      return;
    }
    setErrorMsg('');
    commitImages([...images, trimmed]);
    setUrlDraft('');
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const slotsLeft = MAX_CAROUSEL_IMAGES - images.length;
    if (slotsLeft <= 0) {
      setErrorMsg(`Máximo ${MAX_CAROUSEL_IMAGES} imágenes por bloque.`);
      return;
    }

    setIsUploading(true);
    setErrorMsg('');
    try {
      const nextUrls: string[] = [];
      for (const file of files.slice(0, slotsLeft)) {
        const res = await compressImageToWebp(file, {
          maxDimension: 720,
          initialQuality: 0.82,
          minQuality: 0.52,
          targetMaxBytes: 72 * 1024,
        });
        if (res.dataUrl) nextUrls.push(res.dataUrl);
      }
      if (nextUrls.length > 0) {
        commitImages([...images, ...nextUrls]);
      }
    } catch {
      setErrorMsg('No se pudo procesar alguna imagen.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleMove = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    commitImages(next);
  };

  const handleRemove = (index: number) => {
    const next = images.filter((_, idx) => idx !== index);
    commitImages(next);
  };

  const handleAddFromPool = (src: string) => {
    if (images.includes(src)) return;
    if (images.length >= MAX_CAROUSEL_IMAGES) {
      setErrorMsg(`Máximo ${MAX_CAROUSEL_IMAGES} imágenes por bloque.`);
      return;
    }
    setErrorMsg('');
    commitImages([...images, src]);
  };

  return (
    <div
      className={`rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-900/70 ${
        compact ? 'p-2.5 space-y-2' : 'p-3 space-y-2.5'
      }`}
    >
      <div className="flex items-start gap-2">
        <Images className="w-3.5 h-3.5 text-[#0EA5E9] mt-0.5 shrink-0" />
        <div className="flex-1 min-w-0">
          <SwitchToggle
            checked={isEnabled}
            onChange={handleToggle}
            label="Carrusel automático de imágenes"
            description="Rotación infinita solo con CSS, sin flechas ni indicadores (hasta 4 fotos)."
          />
        </div>
      </div>

      {isEnabled && (
        <div className="space-y-2 pt-2 border-t border-slate-200/80 dark:border-slate-700/80">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300">
              Velocidad de transición
            </span>
            <div className="inline-flex flex-wrap gap-1">
              {INTERVAL_OPTIONS.map((sec) => {
                const active = Math.abs(intervalSec - sec) < 0.05;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() =>
                      onUpdate({ carouselIntervalSeconds: sec })
                    }
                    className={`px-2 py-0.5 rounded text-[10.5px] font-bold tabular-nums transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0EA5E9] text-white'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-[#0EA5E9]'
                    }`}
                  >
                    {sec}s
                  </button>
                );
              })}
            </div>
          </div>

          {images.length > 0 ? (
            <div className="space-y-1.5">
              {images.map((src, idx) => (
                <div
                  key={`sec-car-img-${idx}-${src.slice(-16)}`}
                  className="flex items-center gap-2 p-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <div className="relative w-11 h-9 rounded overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 shrink-0">
                    <img
                      src={src}
                      alt={`Slide ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-0 left-0 px-1 bg-black/70 text-white text-[8px] font-bold">
                      {idx + 1}
                    </span>
                  </div>
                  <span className="flex-1 min-w-0 text-[10.5px] font-medium text-slate-600 dark:text-slate-300 truncate">
                    {idx === 0
                      ? 'Principal (visible primero)'
                      : `Imagen #${idx + 1}`}
                  </span>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleMove(idx, -1)}
                      disabled={idx === 0}
                      title="Subir orden"
                      className="p-1 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, 1)}
                      disabled={idx === images.length - 1}
                      title="Bajar orden"
                      className="p-1 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(idx)}
                      title="Quitar imagen"
                      className="p-1 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[10.5px] text-amber-600 dark:text-amber-400">
              Agrega al menos 2 imágenes para activar la rotación automática.
            </p>
          )}

          {images.length === 1 && (
            <p className="text-[10.5px] text-amber-600 dark:text-amber-400">
              Agrega otra imagen más para que el carrusel empiece a rotar.
            </p>
          )}

          {remainingSlots > 0 && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="text"
                  value={urlDraft}
                  onChange={(e) => setUrlDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddUrl();
                    }
                  }}
                  placeholder="Pegar URL de imagen adicional..."
                  className="flex-1 min-w-[140px] px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px] text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={handleAddUrl}
                  disabled={!urlDraft.trim()}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-[10.5px] font-bold whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="w-3 h-3" />
                  <span>Agregar</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0EA5E9] hover:bg-sky-600 disabled:opacity-50 text-white text-[10.5px] font-bold whitespace-nowrap cursor-pointer"
                >
                  <Upload className="w-3 h-3" />
                  <span>{isUploading ? 'Subiendo...' : 'Subir'}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleUploadFiles}
                  className="hidden"
                />
              </div>

              {quickImagePool.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  <span className="text-[9.5px] font-bold text-slate-500 dark:text-slate-400 shrink-0">
                    Rápido:
                  </span>
                  {quickImagePool.map((item, qIdx) => {
                    const alreadyAdded = images.includes(item.src);
                    return (
                      <button
                        key={`car-pool-${qIdx}`}
                        type="button"
                        disabled={alreadyAdded}
                        onClick={() => handleAddFromPool(item.src)}
                        title={
                          alreadyAdded
                            ? `"${item.label}" ya está en el carrusel`
                            : `Agregar "${item.label}"`
                        }
                        className={`w-9 h-7 rounded border overflow-hidden bg-white shrink-0 transition-opacity ${
                          alreadyAdded
                            ? 'opacity-35 border-slate-300 dark:border-slate-700 cursor-not-allowed'
                            : 'border-slate-300 dark:border-slate-700 hover:border-[#0EA5E9] cursor-pointer'
                        }`}
                      >
                        <img
                          src={item.src}
                          alt={item.label}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <p className="text-[10.5px] font-semibold text-rose-600 dark:text-rose-400">
              {errorMsg}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
