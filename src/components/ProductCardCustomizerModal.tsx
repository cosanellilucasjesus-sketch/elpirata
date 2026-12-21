import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ImagePlus,
  Layers,
  LayoutTemplate,
  Loader2,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import {
  Product,
  ProductCardBackgroundConfig,
  ProductCardBackgroundFit,
  ProductCardBackgroundTone,
  ProductCardImageSurface,
  UploadedImage,
} from '../types';
import {
  CARD_VISUAL_STYLES,
  DEFAULT_CARD_BACKGROUND_CONFIG,
  FLASH_OFFER_CARD_PALETTES,
  FlashBannerResolvedPalette,
  FlashOfferPalettePreset,
  PHOTOREALISTIC_CARD_TEXTURES,
  detectImageToneFromSrc,
  extractFlashBannerPalette,
  normalizeProductCardBackground,
  resolveCategoryStyleCandidates,
  resolveDynamicStyleDisplayName,
  resolveEffectiveCardBackground,
  resolveThematicCardBackgroundForProduct,
} from '../config/productCardCustomization';
import { uploadCardBackgroundDesign } from '../services/mediaStorage';
import { ProductCard } from './ProductCard';
import { ColorAlphaPicker } from './admin/ColorAlphaPicker';

interface ProductCardCustomizerEditorProps {
  value?: ProductCardBackgroundConfig;
  storeDefault?: ProductCardBackgroundConfig;
  allowInheritStore?: boolean;
  previewProduct: Product;
  uploadedImages?: UploadedImage[];
  flashBannerPalette?: FlashBannerResolvedPalette;
  onChange: (next: ProductCardBackgroundConfig | undefined) => void;
  compact?: boolean;
}

type EditorTab = 'glass' | 'clean' | 'texture' | 'custom' | 'default';
type TextureCategoryFilter = 'all' | 'Madera' | 'Energía' | 'Metal' | 'Digital' | 'Piedra' | 'Textil';

export const ProductCardCustomizerEditor: React.FC<ProductCardCustomizerEditorProps> = ({
  value,
  storeDefault,
  allowInheritStore = false,
  previewProduct,
  uploadedImages = [],
  flashBannerPalette,
  onChange,
  compact = false,
}) => {
  const resolvedFlashPalette = useMemo(
    () => flashBannerPalette || extractFlashBannerPalette(),
    [flashBannerPalette]
  );
  const isInheriting = allowInheritStore && !value;
  const recommendedStylePool = useMemo(
    () => resolveCategoryStyleCandidates(previewProduct),
    [previewProduct]
  );
  const autoStyleConfig = useMemo(
    () =>
      resolveThematicCardBackgroundForProduct({
        id: previewProduct.id,
        category: previewProduct.category,
        categoryLabel: previewProduct.categoryLabel,
        title: previewProduct.title,
      }),
    [previewProduct]
  );
  const autoStyleLabel = useMemo(
    () => resolveDynamicStyleDisplayName(autoStyleConfig),
    [autoStyleConfig]
  );

  const effectiveConfig = useMemo(
    () =>
      resolveEffectiveCardBackground(
        value,
        storeDefault,
        allowInheritStore ? previewProduct : undefined
      ),
    [value, storeDefault, allowInheritStore, previewProduct]
  );

  const [activeTab, setActiveTab] = useState<EditorTab>(() => {
    return effectiveConfig.mode === 'custom' ||
      effectiveConfig.mode === 'texture' ||
      effectiveConfig.mode === 'glass' ||
      effectiveConfig.mode === 'clean'
      ? effectiveConfig.mode
      : 'glass';
  });

  const [textureFilter, setTextureFilter] = useState<TextureCategoryFilter>('all');

  const [customUrlInput, setCustomUrlInput] = useState(
    effectiveConfig.mode === 'custom' &&
      effectiveConfig.customImageUrl &&
      !effectiveConfig.customImageUrl.startsWith('data:')
      ? effectiveConfig.customImageUrl
      : ''
  );
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadStatusMsg, setUploadStatusMsg] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [previewVariant, setPreviewVariant] = useState<'default' | 'category'>('default');
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (
      effectiveConfig.mode === 'custom' ||
      effectiveConfig.mode === 'texture' ||
      effectiveConfig.mode === 'glass' ||
      effectiveConfig.mode === 'clean'
    ) {
      setActiveTab(effectiveConfig.mode);
    }
  }, [effectiveConfig.mode]);

  const [paletteApplyTarget, setPaletteApplyTarget] = useState<'full' | 'border-only'>(() =>
    effectiveConfig.cardBorderColor && !effectiveConfig.cardBgColor ? 'border-only' : 'full'
  );

  const emitUpdated = (patch: Partial<ProductCardBackgroundConfig>) => {
    const base: ProductCardBackgroundConfig = {
      ...DEFAULT_CARD_BACKGROUND_CONFIG,
      ...effectiveConfig,
      ...patch,
    };
    const normalized = normalizeProductCardBackground(base) || { mode: 'default' };
    onChange(normalized);
  };

  const handleApplyPaletteColors = (
    colors: {
      presetId: string;
      bgColor: string;
      bgColorEnd?: string;
      borderColor: string;
      imageSurface?: ProductCardImageSurface;
    },
    targetOverride?: 'full' | 'border-only'
  ) => {
    const target = targetOverride || paletteApplyTarget;
    setUploadError(null);
    if (target === 'border-only') {
      emitUpdated({
        palettePresetId: colors.presetId,
        cardBgColor: undefined,
        cardBgColorEnd: undefined,
        cardBorderColor: colors.borderColor,
      });
      return;
    }

    const nextMode =
      effectiveConfig.mode === 'glass' || effectiveConfig.mode === 'clean'
        ? effectiveConfig.mode
        : 'clean';
    setActiveTab(nextMode);
    emitUpdated({
      mode: nextMode,
      visualStyleId:
        nextMode === 'glass'
          ? effectiveConfig.visualStyleId || 'crystal-amber'
          : effectiveConfig.visualStyleId || 'clean-minimal',
      palettePresetId: colors.presetId,
      cardBgColor: colors.bgColor,
      cardBgColorEnd: colors.bgColorEnd,
      cardBorderColor: colors.borderColor,
      imageSurface: colors.imageSurface || effectiveConfig.imageSurface || 'frosted',
      tone: 'auto',
    });
  };

  const handleSelectFlashPreset = (preset: FlashOfferPalettePreset) => {
    handleApplyPaletteColors({
      presetId: preset.id,
      bgColor: preset.cardBgColor,
      bgColorEnd: preset.cardBgColorEnd,
      borderColor: preset.cardBorderColor,
      imageSurface: preset.imageSurface,
    });
  };

  const handleSyncWithFlashBanner = () => {
    handleApplyPaletteColors({
      presetId: 'flash-banner-sync',
      bgColor: resolvedFlashPalette.bgColor,
      bgColorEnd: resolvedFlashPalette.bgColorEnd,
      borderColor: resolvedFlashPalette.borderColor,
      imageSurface: 'frosted',
    });
  };

  const handleClearPaletteColors = () => {
    emitUpdated({
      palettePresetId: undefined,
      cardBgColor: undefined,
      cardBgColorEnd: undefined,
      cardBorderColor: undefined,
    });
  };

  const handleSelectVisualStyle = (styleId: string, mode: 'glass' | 'clean') => {
    setActiveTab(mode);
    setUploadError(null);
    const chosen = CARD_VISUAL_STYLES.find((s) => s.id === styleId && s.mode === mode);
    emitUpdated({
      mode,
      visualStyleId: styleId,
      cardBgColor: undefined,
      cardBgColorEnd: undefined,
      imageSurface: chosen?.defaultImageSurface || 'frosted',
      tone: 'auto',
    });
  };

  const handleSelectTexture = (textureId: string) => {
    setActiveTab('texture');
    setUploadError(null);
    emitUpdated({
      mode: 'texture',
      textureId,
      cardBgColor: undefined,
      cardBgColorEnd: undefined,
      opacity: effectiveConfig.opacity ?? 94,
      scrimStrength: effectiveConfig.scrimStrength ?? 24,
      fit: effectiveConfig.fit ?? 'cover',
      imageSurface: effectiveConfig.imageSurface ?? 'frosted',
      tone: effectiveConfig.tone ?? 'auto',
    });
  };

  const handleFileUpload = async (files: FileList | File[] | null) => {
    const file = files?.[0];
    if (!file || isUploading) return;

    setIsUploading(true);
    setUploadProgress(5);
    setUploadError(null);
    setUploadStatusMsg(null);
    try {
      const res = await uploadCardBackgroundDesign(file, (pct) => {
        if (isMountedRef.current) {
          setUploadProgress(pct);
        }
      });
      if (!isMountedRef.current) return;
      if (!res.ok || !res.url) {
        setUploadError(res.message);
        return;
      }

      setActiveTab('custom');
      if (!res.url.startsWith('data:')) {
        setCustomUrlInput(res.url);
      } else {
        setCustomUrlInput('');
      }
      setUploadStatusMsg(res.message);
      emitUpdated({
        mode: 'custom',
        customImageUrl: res.url,
        customDesignName: res.designName,
        resolutionLabel: res.resolutionLabel,
        detectedTone: res.detectedTone,
        tone: 'auto',
        opacity: effectiveConfig.opacity ?? 94,
        scrimStrength: effectiveConfig.scrimStrength ?? 26,
        fit: effectiveConfig.fit ?? 'cover',
        imageSurface: effectiveConfig.imageSurface ?? 'frosted',
      });
    } finally {
      if (isMountedRef.current) {
        setIsUploading(false);
        setUploadProgress(null);
      }
    }
  };

  const handleApplyUrl = async () => {
    const clean = customUrlInput.trim();
    if (!clean) return;
    setUploadError(null);
    setUploadStatusMsg('Verificando contraste y alta definición...');
    const detectedTone = await detectImageToneFromSrc(clean);
    if (!isMountedRef.current) return;

    setActiveTab('custom');
    setUploadStatusMsg('Diseño externo aplicado en alta definición');
    emitUpdated({
      mode: 'custom',
      customImageUrl: clean,
      customDesignName: 'Diseño personalizado (URL)',
      resolutionLabel: 'HD Externo',
      detectedTone,
      tone: 'auto',
      opacity: effectiveConfig.opacity ?? 94,
      scrimStrength: effectiveConfig.scrimStrength ?? 26,
      fit: effectiveConfig.fit ?? 'cover',
      imageSurface: effectiveConfig.imageSurface ?? 'frosted',
    });
  };

  const handleSelectGalleryImage = async (img: UploadedImage) => {
    setUploadError(null);
    const detectedTone = await detectImageToneFromSrc(img.dataUrl);
    if (!isMountedRef.current) return;
    setActiveTab('custom');
    setUploadStatusMsg(`Diseño "${img.name}" aplicado desde galería`);
    emitUpdated({
      mode: 'custom',
      customImageUrl: img.dataUrl,
      customDesignName: img.name,
      resolutionLabel: 'Galería HD',
      detectedTone,
      tone: 'auto',
      opacity: effectiveConfig.opacity ?? 94,
      scrimStrength: effectiveConfig.scrimStrength ?? 26,
      fit: effectiveConfig.fit ?? 'cover',
      imageSurface: effectiveConfig.imageSurface ?? 'frosted',
    });
  };

  const glassPresets = useMemo(
    () => CARD_VISUAL_STYLES.filter((s) => s.mode === 'glass'),
    []
  );
  const cleanPresets = useMemo(
    () => CARD_VISUAL_STYLES.filter((s) => s.mode === 'clean'),
    []
  );
  const filteredTextures = useMemo(() => {
    if (textureFilter === 'all') return PHOTOREALISTIC_CARD_TEXTURES;
    return PHOTOREALISTIC_CARD_TEXTURES.filter((t) => t.materialCategory === textureFilter);
  }, [textureFilter]);

  const recommendedIdsSet = useMemo(
    () => new Set(recommendedStylePool.map((item) => `${item.kind}:${item.id}`)),
    [recommendedStylePool]
  );

  const isPhotoMode = effectiveConfig.mode === 'texture' || effectiveConfig.mode === 'custom';
  const hasCustomPaletteColors = Boolean(
    effectiveConfig.cardBgColor ||
      effectiveConfig.cardBgColorEnd ||
      effectiveConfig.cardBorderColor
  );
  const isCalibratable = effectiveConfig.mode !== 'default' || hasCustomPaletteColors;

  return (
    <div className={`grid grid-cols-1 ${compact ? 'lg:grid-cols-12 gap-4' : 'lg:grid-cols-12 gap-5'} items-start`}>
      {/* Left/Top: Style Modes, Photorealistic Textures, Crystallized Glass & Clean Designs */}
      <div className="lg:col-span-7 space-y-4 min-w-0">
        {/* Mode Selector Strip */}
        <div className="flex flex-wrap items-center gap-1.5 pb-2.5 border-b border-slate-200 dark:border-slate-700/80">
          {allowInheritStore && (
            <button
              type="button"
              onClick={() => {
                onChange(undefined);
                setUploadError(null);
                const fallbackMode = storeDefault?.mode || autoStyleConfig.mode;
                if (
                  fallbackMode === 'glass' ||
                  fallbackMode === 'clean' ||
                  fallbackMode === 'texture' ||
                  fallbackMode === 'custom'
                ) {
                  setActiveTab(fallbackMode);
                }
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isInheriting
                  ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6] shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {storeDefault ? 'Usar estilo global' : `Auto · ${autoStyleLabel}`}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setActiveTab('glass');
              if (effectiveConfig.mode !== 'glass') {
                handleSelectVisualStyle(glassPresets[0].id, 'glass');
              }
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'glass' && !isInheriting
                ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6] shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Vidrio cristalizado</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('clean');
              if (effectiveConfig.mode !== 'clean') {
                handleSelectVisualStyle(cleanPresets[0].id, 'clean');
              }
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'clean' && !isInheriting
                ? 'bg-slate-900 dark:bg-transparent border border-[#4BA2B6] text-[#4BA2B6] shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <LayoutTemplate className="w-3.5 h-3.5 shrink-0" />
            <span>Limpio y moderno</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('texture');
              if (effectiveConfig.mode !== 'texture') {
                handleSelectTexture(
                  effectiveConfig.textureId || PHOTOREALISTIC_CARD_TEXTURES[0].id
                );
              }
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'texture' && !isInheriting
                ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6] shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>Texturas HD</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('custom')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'custom' && !isInheriting
                ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6] shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <ImagePlus className="w-3.5 h-3.5 shrink-0" />
            <span>Subir diseño</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('default');
              setUploadError(null);
              onChange({ mode: 'default' });
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !isInheriting && effectiveConfig.mode === 'default'
                ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6] shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Cristal base
          </button>
        </div>

        {/* Galería de Efectos de Vidrio Cristalizado */}
        {activeTab === 'glass' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#0EA5E9]" />
                <span>Efectos de vidrio cristalizado y refracción</span>
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {glassPresets.length} acabados ópticos
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {glassPresets.map((style) => {
                const isSelected =
                  !isInheriting &&
                  effectiveConfig.mode === 'glass' &&
                  effectiveConfig.visualStyleId === style.id;
                const isRecommended = recommendedIdsSet.has(`glass:${style.id}`);
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => handleSelectVisualStyle(style.id, 'glass')}
                    aria-pressed={isSelected}
                    className={`group relative text-left rounded-xl p-2.5 border-2 transition-all cursor-pointer bg-white dark:bg-slate-900 flex items-center gap-3 ${
                      isSelected
                        ? 'border-[#4BA2B6] ring-2 ring-[#0EA5E9]/25 shadow-sm'
                        : isRecommended
                          ? 'border-amber-400/80 dark:border-amber-500/70 hover:border-[#3E8DA0]'
                          : 'border-slate-200 dark:border-slate-700 hover:border-[#3E8DA0]/70'
                    }`}
                  >
                    <div
                      className="w-12 h-12 rounded-lg shrink-0 border border-slate-200/80 dark:border-white/20 relative overflow-hidden"
                      style={{ background: style.previewSwatchCss }}
                    >
                      {style.glintOverlayCss && (
                        <div
                          className="absolute inset-0"
                          style={{ background: style.glintOverlayCss }}
                        />
                      )}
                      {isSelected && (
                        <span className="absolute inset-0 bg-[#0284C7]/20 flex items-center justify-center">
                          <Check className="w-4 h-4 text-[#0284C7] dark:text-white stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                          {style.name}
                        </span>
                        {isRecommended && (
                          <span className="text-[9.5px] font-bold text-amber-700 dark:text-amber-300 shrink-0">
                            Ideal categoría
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-snug">
                        {style.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Galería de Diseños Limpios y Modernos */}
        {activeTab === 'clean' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <LayoutTemplate className="w-3.5 h-3.5 text-[#0EA5E9]" />
                <span>Diseños limpios y modernos de estudio</span>
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {cleanPresets.length} superficies minimalistas
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {cleanPresets.map((style) => {
                const isSelected =
                  !isInheriting &&
                  effectiveConfig.mode === 'clean' &&
                  effectiveConfig.visualStyleId === style.id;
                const isRecommended = recommendedIdsSet.has(`clean:${style.id}`);
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => handleSelectVisualStyle(style.id, 'clean')}
                    aria-pressed={isSelected}
                    className={`group relative text-left rounded-xl p-2.5 border-2 transition-all cursor-pointer bg-white dark:bg-slate-900 flex items-center gap-3 ${
                      isSelected
                        ? 'border-[#4BA2B6] ring-2 ring-[#0EA5E9]/25 shadow-sm'
                        : isRecommended
                          ? 'border-amber-400/80 dark:border-amber-500/70 hover:border-[#3E8DA0]'
                          : 'border-slate-200 dark:border-slate-700 hover:border-[#3E8DA0]/70'
                    }`}
                  >
                    <div
                      className="w-12 h-12 rounded-lg shrink-0 border border-slate-300/80 dark:border-white/20 relative overflow-hidden"
                      style={{ background: style.previewSwatchCss }}
                    >
                      {isSelected && (
                        <span className="absolute inset-0 bg-[#0284C7]/20 flex items-center justify-center">
                          <Check className="w-4 h-4 text-[#0284C7] dark:text-white stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                          {style.name}
                        </span>
                        {isRecommended && (
                          <span className="text-[9.5px] font-bold text-amber-700 dark:text-amber-300 shrink-0">
                            Ideal categoría
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-snug">
                        {style.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Galería de Texturas Fotorrealistas Temáticas */}
        {activeTab === 'texture' && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#0EA5E9]" />
                <span>Texturas fotorrealistas temáticas HD</span>
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {filteredTextures.length} de {PHOTOREALISTIC_CARD_TEXTURES.length} texturas
              </span>
            </div>

            {/* Filtro rápido por material / rubro */}
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { id: 'all', label: 'Todas' },
                  { id: 'Madera', label: 'Carpintería' },
                  { id: 'Energía', label: 'Electricidad' },
                  { id: 'Metal', label: 'Electrónica' },
                  { id: 'Digital', label: 'Gaming' },
                  { id: 'Piedra', label: 'Hogar' },
                  { id: 'Textil', label: 'Moda' },
                ] as { id: TextureCategoryFilter; label: string }[]
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setTextureFilter(cat.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    textureFilter === cat.id
                      ? 'bg-slate-900 dark:bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[340px] overflow-y-auto pr-0.5">
              {filteredTextures.map((tex) => {
                const isSelected =
                  !isInheriting &&
                  effectiveConfig.mode === 'texture' &&
                  effectiveConfig.textureId === tex.id;
                const isRecommended = recommendedIdsSet.has(`texture:${tex.id}`);
                return (
                  <button
                    key={tex.id}
                    type="button"
                    onClick={() => handleSelectTexture(tex.id)}
                    aria-pressed={isSelected}
                    className={`group relative text-left rounded-xl overflow-hidden border-2 transition-all cursor-pointer bg-white dark:bg-slate-900 ${
                      isSelected
                        ? 'border-[#4BA2B6] ring-2 ring-[#0EA5E9]/30 shadow-md'
                        : isRecommended
                          ? 'border-amber-400/80 dark:border-amber-500/70 hover:border-[#3E8DA0]'
                          : 'border-slate-200 dark:border-slate-700 hover:border-[#3E8DA0]/70'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
                      <img
                        src={tex.src}
                        alt={tex.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-slate-950/75 backdrop-blur-xs text-[10px] font-bold text-white">
                        {tex.materialCategory}
                      </span>
                      {isRecommended && !isSelected && (
                        <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-amber-400/95 text-[9.5px] font-bold text-slate-950">
                          Ideal categoría
                        </span>
                      )}
                      {isSelected && (
                        <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#0EA5E9] text-white flex items-center justify-center shadow-sm">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <div className="p-2 space-y-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                          {tex.name}
                        </span>
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded-sm shrink-0 ${
                            tex.tone === 'dark'
                              ? 'bg-slate-800 text-slate-100'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {tex.tone === 'dark' ? 'Oscuro' : 'Claro'}
                        </span>
                      </div>
                      <p className="text-[10.5px] text-slate-500 dark:text-slate-400 line-clamp-1">
                        {tex.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Subir Diseño Personalizado HD */}
        {activeTab === 'custom' && (
          <div className="space-y-3">
            <label
              onDragEnter={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                e.dataTransfer.dropEffect = 'copy';
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(false);
                void handleFileUpload(e.dataTransfer.files);
              }}
              className={`relative flex flex-col items-center justify-center gap-2 p-5 rounded-xl border-2 border-dashed text-center cursor-pointer transition-all ${
                isDragging
                  ? 'border-[#EA580C] bg-orange-500/10 ring-2 ring-[#EA580C]/30'
                  : 'border-slate-300 dark:border-slate-600 bg-slate-50/70 dark:bg-slate-800/50 hover:border-[#0EA5E9]'
              }`}
            >
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/svg+xml,image/*"
                onChange={(e) => {
                  void handleFileUpload(e.target.files);
                  e.target.value = '';
                }}
                className="sr-only"
              />

              {isUploading ? (
                <>
                  <Loader2 className="w-7 h-7 text-[#0EA5E9] animate-spin" />
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Procesando diseño en alta definición...{' '}
                    {uploadProgress !== null ? `${uploadProgress}%` : ''}
                  </p>
                </>
              ) : (
                <>
                  <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-[#0284C7] dark:text-sky-400 flex items-center justify-center">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Tocá o arrastrá tu diseño personalizado aquí
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      PNG, JPG, WebP o AVIF de alta resolución (hasta 15 MB · hasta 1600 px+ HD)
                    </p>
                  </div>
                </>
              )}
            </label>

            {uploadError && (
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-lg px-3 py-2">
                {uploadError}
              </p>
            )}

            {uploadStatusMsg && !uploadError && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-3 py-2">
                <span>{uploadStatusMsg}</span>
                {effectiveConfig.resolutionLabel && (
                  <span className="px-2 py-0.5 rounded-md bg-white/80 dark:bg-slate-900/70 text-slate-800 dark:text-slate-100 tabular-nums">
                    {effectiveConfig.resolutionLabel}
                  </span>
                )}
              </div>
            )}

            <div className="flex flex-wrap sm:flex-nowrap gap-2">
              <input
                type="url"
                value={customUrlInput}
                onChange={(e) => setCustomUrlInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleApplyUrl();
                  }
                }}
                placeholder="O pegá la URL de un diseño en alta definición (https://...)"
                className="flex-1 min-w-0 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
              />
              <button
                type="button"
                onClick={() => void handleApplyUrl()}
                disabled={!customUrlInput.trim()}
                className="px-3.5 py-2 rounded-lg bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 disabled:opacity-50 text-[#4BA2B6] text-xs font-bold cursor-pointer shrink-0 transition-colors"
              >
                Aplicar URL
              </button>
            </div>

            {uploadedImages.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block">
                  O reutilizá un recurso de tu galería subida:
                </span>
                <div className="grid grid-cols-5 sm:grid-cols-6 gap-2 max-h-24 overflow-y-auto">
                  {uploadedImages.slice(0, 12).map((img) => {
                    const selected =
                      effectiveConfig.mode === 'custom' &&
                      effectiveConfig.customImageUrl === img.dataUrl;
                    return (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => void handleSelectGalleryImage(img)}
                        title={img.name}
                        className={`aspect-square rounded-lg border-2 overflow-hidden bg-slate-100 dark:bg-slate-800 cursor-pointer ${
                          selected
                            ? 'border-[#4BA2B6]'
                            : 'border-slate-200 dark:border-slate-700 hover:border-[#3E8DA0]'
                        }`}
                      >
                        <img
                          src={img.dataUrl}
                          alt={img.name}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Default mode explanation */}
        {activeTab === 'default' && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
            <p className="font-bold text-slate-900 dark:text-slate-100">
              {isInheriting
                ? storeDefault
                  ? 'Heredando el acabado visual configurado para toda la tienda'
                  : `Estilo dinámico asignado automáticamente (${autoStyleLabel})`
                : 'Estilo cristal clásico estándar'}
            </p>
            <p>
              Podés elegir efectos de vidrio cristalizado, diseños limpios y modernos, texturas fotorrealistas temáticas o subir un fondo propio en alta definición.
            </p>
          </div>
        )}

        {/* Paleta de Colores y Bordes (Sincronizada con Banner de Ofertas Relámpago) */}
        <div className="p-3.5 rounded-xl bg-amber-50/55 dark:bg-slate-800/70 border border-amber-200/80 dark:border-amber-500/25 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Zap className="w-3.5 h-3.5 text-[#EA580C] fill-[#FFE600] shrink-0" />
              <div className="min-w-0">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block truncate">
                  Paleta de Fondo y Bordes · Ofertas Relámpago
                </span>
                <span className="text-[10.5px] text-slate-500 dark:text-slate-400 block truncate">
                  {resolvedFlashPalette.sourceLabel}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleSyncWithFlashBanner}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#FFE600] hover:bg-amber-300 text-slate-950 border border-amber-400/80 text-[11px] font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-2xs"
              >
                <span
                  aria-hidden="true"
                  className="w-3 h-3 rounded-xs border border-slate-900/25 shrink-0"
                  style={{
                    background: resolvedFlashPalette.bgColorEnd
                      ? `linear-gradient(135deg, ${resolvedFlashPalette.bgColor}, ${resolvedFlashPalette.bgColorEnd})`
                      : resolvedFlashPalette.bgColor,
                    boxShadow: `inset 0 0 0 1.5px ${resolvedFlashPalette.borderColor}`,
                  }}
                />
                <span>Igualar al banner Relámpago</span>
              </button>

              {hasCustomPaletteColors && (
                <button
                  type="button"
                  onClick={handleClearPaletteColors}
                  title="Quitar colores y bordes personalizados"
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10.5px] font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-600 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Quitar</span>
                </button>
              )}
            </div>
          </div>

          {/* Modo de aplicación: Fondo + Borde vs Solo Borde */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Alcance de la paleta:
            </span>
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setPaletteApplyTarget('full')}
                className={`px-2.5 py-1 rounded-md font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  paletteApplyTarget === 'full'
                    ? 'bg-slate-900 dark:bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                Fondo + Borde
              </button>
              <button
                type="button"
                onClick={() => setPaletteApplyTarget('border-only')}
                className={`px-2.5 py-1 rounded-md font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  paletteApplyTarget === 'border-only'
                    ? 'bg-slate-900 dark:bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                Solo borde (conservar textura)
              </button>
            </div>
          </div>

          {/* Muestras predefinidas tono Ofertas Relámpago */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {FLASH_OFFER_CARD_PALETTES.map((preset) => {
              const isSelected =
                !isInheriting &&
                effectiveConfig.palettePresetId === preset.id &&
                effectiveConfig.cardBorderColor === preset.cardBorderColor;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectFlashPreset(preset)}
                  aria-pressed={isSelected}
                  className={`group text-left rounded-lg p-2 border transition-all cursor-pointer bg-white dark:bg-slate-900 flex items-center gap-2 ${
                    isSelected
                      ? 'border-[#4BA2B6] ring-2 ring-amber-400/35 shadow-xs'
                      : 'border-slate-200 dark:border-slate-700 hover:border-amber-400'
                  }`}
                >
                  <span
                    className="w-7 h-7 rounded-md shrink-0 relative flex items-center justify-center"
                    style={{
                      background: preset.cardBgColorEnd
                        ? `linear-gradient(155deg, ${preset.cardBgColor} 0%, ${preset.cardBgColorEnd} 100%)`
                        : preset.cardBgColor,
                      border: `2px solid ${preset.cardBorderColor}`,
                    }}
                  >
                    {isSelected && (
                      <Check
                        className={`w-3.5 h-3.5 stroke-[3] ${
                          preset.tone === 'dark' ? 'text-[#FFE600]' : 'text-[#EA580C]'
                        }`}
                      />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-bold text-slate-900 dark:text-slate-100 block truncate">
                      {preset.name}
                    </span>
                    <span className="text-[9.5px] text-slate-500 dark:text-slate-400 block truncate">
                      {preset.cardBorderColor}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selectores manuales finos de fondo, degradado y borde */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <ColorAlphaPicker
              compact
              label="Fondo principal"
              value={effectiveConfig.cardBgColor}
              defaultHex={resolvedFlashPalette.bgColor}
              onChange={(hex) => {
                const nextMode =
                  effectiveConfig.mode === 'texture' || effectiveConfig.mode === 'custom'
                    ? effectiveConfig.mode
                    : 'clean';
                emitUpdated({
                  mode: nextMode,
                  palettePresetId: 'custom-palette',
                  cardBgColor: hex,
                });
              }}
            />
            <ColorAlphaPicker
              compact
              label="Degradado inferior"
              value={effectiveConfig.cardBgColorEnd}
              defaultHex={resolvedFlashPalette.bgColorEnd || '#FFFFFF'}
              onChange={(hex) => {
                const nextMode =
                  effectiveConfig.mode === 'texture' || effectiveConfig.mode === 'custom'
                    ? effectiveConfig.mode
                    : 'clean';
                emitUpdated({
                  mode: nextMode,
                  palettePresetId: 'custom-palette',
                  cardBgColorEnd: hex,
                });
              }}
            />
            <ColorAlphaPicker
              compact
              label="Borde de tarjeta"
              value={effectiveConfig.cardBorderColor}
              defaultHex={resolvedFlashPalette.borderColor}
              onChange={(hex) =>
                emitUpdated({
                  palettePresetId: effectiveConfig.palettePresetId || 'custom-palette',
                  cardBorderColor: hex,
                })
              }
            />
          </div>
        </div>

        {/* Calibration Controls */}
        {isCalibratable && (
          <div className="p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/65 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#0EA5E9]" />
                <span>Calibración de superficie y legibilidad</span>
              </span>
              <button
                type="button"
                onClick={() =>
                  emitUpdated({
                    opacity: 94,
                    scrimStrength: 24,
                    fit: 'cover',
                    imageSurface: 'frosted',
                    tone: 'auto',
                  })
                }
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Restablecer ajustes</span>
              </button>
            </div>

            {isPhotoMode && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                    <span>Intensidad del fondo HD</span>
                    <span>{effectiveConfig.opacity ?? 94}%</span>
                  </div>
                  <input
                    type="range"
                    min={25}
                    max={100}
                    value={effectiveConfig.opacity ?? 94}
                    onChange={(e) => emitUpdated({ opacity: Number(e.target.value) })}
                    className="w-full accent-[#0284C7] cursor-pointer"
                  />
                </label>

                <label className="space-y-1 block">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                    <span>Velo de lectura</span>
                    <span>{effectiveConfig.scrimStrength ?? 24}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={80}
                    value={effectiveConfig.scrimStrength ?? 24}
                    onChange={(e) => emitUpdated({ scrimStrength: Number(e.target.value) })}
                    className="w-full accent-[#0284C7] cursor-pointer"
                  />
                </label>
              </div>
            )}

            <div className={`grid grid-cols-1 ${isPhotoMode ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-2.5 text-[11px]`}>
              {isPhotoMode && (
                <div className="space-y-1">
                  <span className="font-semibold text-slate-600 dark:text-slate-300 block">
                    Encuadre HD
                  </span>
                  <select
                    value={effectiveConfig.fit || 'cover'}
                    onChange={(e) =>
                      emitUpdated({ fit: e.target.value as ProductCardBackgroundFit })
                    }
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-semibold cursor-pointer"
                  >
                    <option value="cover">Cubrir completo (HD)</option>
                    <option value="contain">Ajustar diseño</option>
                    <option value="tile">Mosaico repetido</option>
                  </select>
                </div>
              )}

              <div className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300 block">
                  Zona de foto
                </span>
                <select
                  value={effectiveConfig.imageSurface || 'frosted'}
                  onChange={(e) =>
                    emitUpdated({
                      imageSurface: e.target.value as ProductCardImageSurface,
                    })
                  }
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-semibold cursor-pointer"
                >
                  <option value="frosted">Vitral traslúcido</option>
                  <option value="solid">Marco estudio sólido</option>
                  <option value="transparent">Superficie integrada</option>
                </select>
              </div>

              <div className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300 block">
                  Contraste de texto
                </span>
                <select
                  value={effectiveConfig.tone || 'auto'}
                  onChange={(e) =>
                    emitUpdated({ tone: e.target.value as ProductCardBackgroundTone })
                  }
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-semibold cursor-pointer"
                >
                  <option value="auto">Automático</option>
                  <option value="light">Texto oscuro</option>
                  <option value="dark">Texto blanco</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Right: Live High-Definition ProductCard Preview */}
      <div className="lg:col-span-5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-[#EA580C]" />
            <span>Vista previa en tiempo real</span>
          </span>
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-[10.5px] font-bold">
            <button
              type="button"
              onClick={() => setPreviewVariant('default')}
              className={`px-2 py-1 rounded-md cursor-pointer transition-colors ${
                previewVariant === 'default'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Catálogo
            </button>
            <button
              type="button"
              onClick={() => setPreviewVariant('category')}
              className={`px-2 py-1 rounded-md cursor-pointer transition-colors ${
                previewVariant === 'category'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Categoría
            </button>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-50/90 via-slate-100/80 to-indigo-50/70 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900 border border-slate-200 dark:border-slate-700/80 flex justify-center">
          <div className="w-full max-w-[270px]">
            <ProductCard
              product={previewProduct}
              isFavorite={false}
              onToggleFavorite={() => {}}
              onSelectProduct={() => {}}
              onAddToCart={() => {}}
              onBuyNow={() => {}}
              variant={previewVariant}
              overrideCardBackground={effectiveConfig}
              flashBannerPalette={resolvedFlashPalette}
              isPreviewMode
            />
          </div>
        </div>
      </div>
    </div>
  );
};

interface ProductCardCustomizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetProduct: Product | null;
  fallbackProduct: Product;
  storeCardBackground?: ProductCardBackgroundConfig;
  flashBannerPalette?: FlashBannerResolvedPalette;
  uploadedImages?: UploadedImage[];
  isCloudAdmin?: boolean;
  onApplyToProduct: (
    productId: string,
    config: ProductCardBackgroundConfig | undefined
  ) => void;
  onApplyToStore: (config: ProductCardBackgroundConfig | undefined) => void;
}

export const ProductCardCustomizerModal: React.FC<ProductCardCustomizerModalProps> = ({
  isOpen,
  onClose,
  targetProduct,
  fallbackProduct,
  storeCardBackground,
  flashBannerPalette,
  uploadedImages = [],
  isCloudAdmin = false,
  onApplyToProduct,
  onApplyToStore,
}) => {
  const previewProduct = targetProduct || fallbackProduct;
  const [draftConfig, setDraftConfig] = useState<ProductCardBackgroundConfig | undefined>(
    targetProduct ? targetProduct.cardBackground : storeCardBackground
  );

  useEffect(() => {
    if (!isOpen) return;
    setDraftConfig(targetProduct ? targetProduct.cardBackground : storeCardBackground);
  }, [isOpen, targetProduct, storeCardBackground]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !isCloudAdmin) return null;

  const effectiveForApply = resolveEffectiveCardBackground(
    draftConfig,
    storeCardBackground,
    previewProduct
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/65 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="card-customizer-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92dvh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-20 px-4 sm:px-6 py-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="card-customizer-modal-title"
              className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2 truncate"
            >
              <Palette className="w-5 h-5 text-[#0284C7] shrink-0" />
              <span className="truncate">
                {targetProduct
                  ? `Personalizar tarjeta: ${targetProduct.title}`
                  : 'Personalizar estilo visual de tarjetas del catálogo'}
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              Elegí entre efectos de vidrio cristalizado, diseños limpios modernos, texturas temáticas HD o tu propio fondo.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar personalizador visual"
            className="w-9 h-9 rounded-xl glass-btn-icon text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6">
          <ProductCardCustomizerEditor
            value={draftConfig}
            storeDefault={storeCardBackground}
            allowInheritStore={Boolean(targetProduct)}
            previewProduct={previewProduct}
            uploadedImages={uploadedImages}
            flashBannerPalette={flashBannerPalette}
            onChange={setDraftConfig}
          />
        </div>

        {/* Footer Actions */}
        <div className="sticky bottom-0 z-20 px-4 sm:px-6 py-3.5 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Modo Administrador: los cambios se guardarán en la nube para todos los clientes.
          </span>

          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancelar
            </button>

            {targetProduct ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onApplyToStore(effectiveForApply);
                    onClose();
                  }}
                  className="px-3.5 py-2 rounded-xl border border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-xs font-bold text-[#0284C7] dark:text-sky-300 cursor-pointer"
                >
                  Aplicar a todas las tarjetas
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onApplyToProduct(targetProduct.id, draftConfig);
                    onClose();
                  }}
                  className="px-4 py-2 rounded-xl glass-btn-primary text-xs font-bold cursor-pointer"
                >
                  Guardar en esta tarjeta
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onApplyToStore(draftConfig);
                  onClose();
                }}
                className="px-4 py-2 rounded-xl glass-btn-primary text-xs font-bold cursor-pointer"
              >
                Aplicar a todas las tarjetas
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
