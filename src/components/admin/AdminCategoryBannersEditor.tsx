import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Eye,
  EyeOff,
  Film,
  FolderTree,
  Image as ImageIcon,
  Images,
  LayoutGrid,
  Link as LinkIcon,
  Monitor,
  Network,
  Palette,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { CategoryItem, FilterState, Product, UploadedImage } from '../../types';
import {
  CATEGORY_BANNER_RADII,
  CATEGORY_BORDER_STYLES,
  CATEGORY_FONT_FAMILIES,
  CATEGORY_HERO_DESIGN_STYLES,
  CATEGORY_STYLE_PRESETS,
  CATEGORY_SUB_SHAPES,
  CATEGORY_VISUAL_CARD_THEMES,
  CategoryBannerConfig,
  CategoryBannerStyleConfig,
  CategoryBannerTitleScale,
  CategoryBannersMap,
  CategoryCarouselBgDirection,
  CategoryCarouselBgMode,
  CategoryCarouselTexture,
  CategoryFloatingSlide,
  CategoryHeroSlide,
  CategoryVisualCardConfig,
  DEFAULT_CATEGORY_STYLE_CONFIG,
  DEFAULT_QUICK_FILTERS,
  PRECATEGORY_ROW_BG_PRESETS,
  getDefaultCategoryBannerConfig,
  getDefaultVisualCardConfig,
  normalizeCategoryCarouselTexture,
  resolveCategoryBannerConfig,
  resolveCategoryVisualCard,
  saveCategoryBannersMap,
} from '../../config/categoryBannerConfig';
import {
  PRECATEGORY_ALL_TEXTURES,
  PRECATEGORY_PIRATE_TEXTURES,
  PRECATEGORY_TEXTURE_GROUPS,
  PrecategoryTextureGroup,
  buildMarbleBevelOverlayStyle,
  buildPirateTextureStyle,
} from '../../utils/pirateTextures';
import {
  SUBCATEGORY_ICON_OPTIONS,
  SubcategoryIconKey,
  SubcategoryOption,
  getCategoryBrands,
  productMatchesSubcategory,
} from '../../utils/categoryCatalog';
import { compressCategoryImageFileDetailed } from '../../utils/categoryBannerImages';
import { formatFileBytes } from '../../utils/imageValidation';
import { isLikelyBannerVideoUrl, isSupportedVideoFile } from '../../utils/video';
import { uploadVideoWithSmartFallback } from '../../services/mediaStorage';
import {
  VisualCategoriesSectionStyle,
  extractYouTubeId,
  parseVideoSource,
  sanitizeVisualCategoriesSectionStyle,
} from '../PromoBannerGrid';
import { ResponsiveBannerVideo } from '../ResponsiveBannerVideo';
import {
  CategoryDetailHeader,
  renderSubcategoryIcon,
} from '../CategoryDetailHeader';
import {
  CategoryVisualBannerCard,
  CategoryVisualBannersView,
} from '../CategoryVisualBannersView';
import { BannerStorefrontPreviewModal } from './BannerStorefrontPreviewModal';
import { BadgeColorControl } from './BadgeColorControl';
import { ColorAlphaPicker } from './ColorAlphaPicker';
import {
  FREE_SHIPPING_COLOR_PRESETS,
  OFFER_BADGE_COLOR_PRESETS,
  sanitizeHexColor,
  toColorWithOpacity,
} from '../../utils/badgeColors';
import {
  buildProductDetailHref,
  extractProductIdFromLink,
} from '../../utils/bannerLinks';

interface AdminCategoryBannersEditorProps {
  bannersMap: CategoryBannersMap;
  categories: CategoryItem[];
  products: Product[];
  uploadedImages: UploadedImage[];
  initialCategoryId?: string | null;
  visualSectionStyle?: VisualCategoriesSectionStyle;
  onSaveVisualSectionStyle?: (next: VisualCategoriesSectionStyle) => void;
  onSaveMap: (next: CategoryBannersMap, silent?: boolean) => void;
  showToast: (msg: string) => void;
  embedded?: boolean;
}

type CategoryEditorTab = 'visual-grid' | 'carousels' | 'precategories' | 'design';

const SCALE_OPTIONS: Array<{ id: CategoryBannerTitleScale; label: string }> = [
  { id: 'compact', label: 'Compacto' },
  { id: 'standard', label: 'Estándar' },
  { id: 'large', label: 'Grande' },
];

const PREVIEW_INITIAL_FILTERS: FilterState = {
  category: 'all',
  searchQuery: '',
  onlyFull: false,
  onlyFreeShipping: false,
  onlyInstallmentsWithoutInterest: false,
  onlyOffers: false,
  minPrice: null,
  maxPrice: null,
  brand: null,
  subcategory: null,
  sortBy: 'relevance',
};

const isLikelyVideoUrl = (url: string): boolean => isLikelyBannerVideoUrl(url);

const CategorySlideVideoThumb: React.FC<{
  videoUrl?: string;
  posterUrl?: string;
  alt: string;
}> = ({ videoUrl, posterUrl, alt }) => {
  const thumbRef = useRef<HTMLVideoElement | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const parsed = useMemo(() => parseVideoSource(videoUrl), [videoUrl]);
  const ytId = useMemo(() => extractYouTubeId(videoUrl), [videoUrl]);

  const videoSrc = parsed?.type === 'video' ? parsed.src : '';
  const hasError = Boolean(videoSrc && failedSrc === videoSrc);

  if (parsed?.type === 'video' && !hasError) {
    return (
      <>
        <ResponsiveBannerVideo
          src={(videoUrl || '').trim() || videoSrc}
          poster={posterUrl || undefined}
          title={alt}
          aspectRatio="3/2"
          fillContainer
          cloudinaryWidths={{ mobile: 320, tablet: 320, desktop: 320 }}
          videoRef={thumbRef}
          autoPlay
          muted
          loop
          preload="auto"
          onCanPlay={() => {
            const el = thumbRef.current;
            if (!el) return;
            el.defaultMuted = true;
            el.muted = true;
            if (el.paused) {
              void el.play().catch(() => {});
            }
          }}
          onError={() => setFailedSrc(videoSrc)}
        />
        <span className="absolute bottom-1 right-1 inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-slate-950/80 text-sky-300 text-[9px] font-bold">
          <Play className="w-2.5 h-2.5 fill-current" />
          <span>VID</span>
        </span>
      </>
    );
  }

  if (parsed?.type === 'iframe' && ytId) {
    return (
      <>
        <img
          src={`https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`}
          alt={alt}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <span className="absolute inset-0 flex items-center justify-center bg-slate-950/30">
          <span className="w-6 h-6 rounded-full bg-slate-950/85 text-white flex items-center justify-center border border-white/25">
            <Play className="w-3 h-3 fill-current ml-0.5" />
          </span>
        </span>
      </>
    );
  }

  if (posterUrl) {
    return (
      <>
        <img
          src={posterUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-80"
        />
        <span className="absolute bottom-1 right-1 inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-slate-950/80 text-sky-300 text-[9px] font-bold">
          <Film className="w-2.5 h-2.5" />
          <span>VIDEO</span>
        </span>
      </>
    );
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-0.5 text-sky-400 bg-slate-950">
      <Film className="w-5 h-5" />
      <span className="text-[9px] font-bold">VIDEO</span>
    </div>
  );
};

export const AdminCategoryBannersEditor: React.FC<
  AdminCategoryBannersEditorProps
> = ({
  bannersMap,
  categories,
  products,
  uploadedImages,
  initialCategoryId,
  visualSectionStyle,
  onSaveVisualSectionStyle,
  onSaveMap,
  showToast,
  embedded = false,
}) => {
  const selectableCategories = useMemo(
    () => categories.filter((c) => c.id !== 'all'),
    [categories]
  );

  const [draftMap, setDraftMap] = useState<CategoryBannersMap>(bannersMap);
  const [visualSectionDraft, setVisualSectionDraft] =
    useState<VisualCategoriesSectionStyle>(() => visualSectionStyle || {});
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(() => {
    if (
      initialCategoryId &&
      selectableCategories.some((c) => c.id === initialCategoryId)
    ) {
      return initialCategoryId;
    }
    return selectableCategories[0]?.id || 'electronica';
  });

  const [activeTab, setActiveTab] = useState<CategoryEditorTab>('visual-grid');
  const [previewViewport, setPreviewViewport] = useState<'mobile' | 'desktop'>(
    'mobile'
  );
  const [previewFilters, setPreviewFilters] = useState<FilterState>(
    PREVIEW_INITIAL_FILTERS
  );
  const [previewHeroIdx, setPreviewHeroIdx] = useState(0);
  const [previewFloatingIdx, setPreviewFloatingIdx] = useState(0);
  const [expandedSubId, setExpandedSubId] = useState<string | null>(null);
  const [textureGroupFilter, setTextureGroupFilter] = useState<
    'all' | Exclude<PrecategoryTextureGroup, 'none'>
  >('all');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [storefrontModalScope, setStorefrontModalScope] = useState<
    'visual-home' | 'visual-full' | 'category-header' | null
  >(null);

  // Inputs para Tarjeta Visual de Categoría
  const [visualUrlInput, setVisualUrlInput] = useState('');
  const [isUploadingVisualImg, setIsUploadingVisualImg] = useState(false);

  // Inputs para agregar slides por URL en Carrusel 1
  const [heroUrlInput, setHeroUrlInput] = useState('');
  const [heroUrlTitle, setHeroUrlTitle] = useState('');
  const [heroUrlKicker, setHeroUrlKicker] = useState('');
  const [isUploadingHero, setIsUploadingHero] = useState(false);
  const [heroUploadProgress, setHeroUploadProgress] = useState<number | null>(null);

  // Inputs para agregar slides por URL en Carrusel 2
  const [floatingUrlInput, setFloatingUrlInput] = useState('');
  const [floatingUrlTitle, setFloatingUrlTitle] = useState('');
  const [floatingUrlCaption, setFloatingUrlCaption] = useState('');
  const [isUploadingFloating, setIsUploadingFloating] = useState(false);
  const [floatingUploadProgress, setFloatingUploadProgress] = useState<number | null>(null);

  useEffect(() => {
    if (!hasUnsavedChanges) {
      setDraftMap(bannersMap);
      setVisualSectionDraft(visualSectionStyle || {});
    }
  }, [bannersMap, visualSectionStyle, hasUnsavedChanges]);

  useEffect(() => {
    if (
      initialCategoryId &&
      selectableCategories.some((c) => c.id === initialCategoryId)
    ) {
      setSelectedCategoryId(initialCategoryId);
    }
  }, [initialCategoryId, selectableCategories]);

  useEffect(() => {
    if (
      selectableCategories.length > 0 &&
      !selectableCategories.some((c) => c.id === selectedCategoryId)
    ) {
      setSelectedCategoryId(selectableCategories[0].id);
    }
  }, [selectableCategories, selectedCategoryId]);

  useEffect(() => {
    setPreviewFilters({ ...PREVIEW_INITIAL_FILTERS, category: selectedCategoryId });
    setExpandedSubId(null);
    setPreviewHeroIdx(0);
    setPreviewFloatingIdx(0);
    setVisualUrlInput('');
  }, [selectedCategoryId]);

  const activeCategory = useMemo(
    () =>
      selectableCategories.find((c) => c.id === selectedCategoryId) ||
      selectableCategories[0],
    [selectableCategories, selectedCategoryId]
  );

  const categoryProducts = useMemo(() => {
    if (!activeCategory) return [];
    return products.filter(
      (p) => p.isActive !== false && p.category === activeCategory.id
    );
  }, [products, activeCategory]);

  const currentConfig: CategoryBannerConfig | null = useMemo(() => {
    if (!activeCategory) return null;
    return resolveCategoryBannerConfig(
      draftMap,
      activeCategory,
      categoryProducts
    );
  }, [draftMap, activeCategory, categoryProducts]);

  const previewBrands = useMemo(
    () => getCategoryBrands(categoryProducts),
    [categoryProducts]
  );

  const heroSlides: CategoryHeroSlide[] = useMemo(() => {
    if (!currentConfig) return [];
    if (currentConfig.heroSlides && currentConfig.heroSlides.length > 0) {
      return currentConfig.heroSlides;
    }
    return [
      {
        id: `${currentConfig.categoryId}-slide-1`,
        kicker: currentConfig.heroKicker,
        title: currentConfig.heroTitle,
        description: currentConfig.heroDescription,
        backgroundImage: currentConfig.heroBackgroundImage,
        isActive: true,
      },
    ];
  }, [currentConfig]);

  const floatingSlides: CategoryFloatingSlide[] = useMemo(
    () => currentConfig?.floatingSlides || [],
    [currentConfig]
  );

  const quickGalleryPool = useMemo(
    () =>
      [
        ...uploadedImages.map((img) => ({
          src: img.dataUrl,
          label: img.name,
          productId: undefined as string | undefined,
        })),
        ...categoryProducts
          .slice(0, 8)
          .map((p) => ({
            src: p.image,
            label: p.title,
            productId: p.id as string | undefined,
          })),
      ].slice(0, 10),
    [uploadedImages, categoryProducts]
  );

  const updateActiveConfig = (
    updater: (prev: CategoryBannerConfig) => CategoryBannerConfig
  ) => {
    if (!activeCategory) return;
    const base = resolveCategoryBannerConfig(
      draftMap,
      activeCategory,
      categoryProducts
    );
    if (!base) return;
    const next = updater(base);
    setDraftMap((prev) => ({
      ...prev,
      [activeCategory.id]: next,
    }));
    setHasUnsavedChanges(true);
  };

  const updateVisualSectionStyle = (
    patch: Partial<VisualCategoriesSectionStyle>
  ) => {
    setVisualSectionDraft((prev) => ({ ...prev, ...patch }));
    setHasUnsavedChanges(true);
  };

  const handleSaveAll = () => {
    const ok = saveCategoryBannersMap(draftMap);
    onSaveMap(draftMap, false);
    if (onSaveVisualSectionStyle) {
      onSaveVisualSectionStyle(
        sanitizeVisualCategoriesSectionStyle(visualSectionDraft) || {}
      );
    }
    setHasUnsavedChanges(false);
    if (!ok) {
      showToast(
        'Aplicado en esta sesión. Algún archivo supera el límite local del navegador.'
      );
    } else {
      showToast('Banners y precategorías guardados y publicados en la tienda');
    }
  };

  const handleResetCategory = () => {
    if (!activeCategory) return;
    const nextMap = { ...draftMap };
    delete nextMap[activeCategory.id];
    setDraftMap(nextMap);
    setPreviewHeroIdx(0);
    setPreviewFloatingIdx(0);
    setHasUnsavedChanges(true);
    showToast(
      `Configuración por defecto restaurada para ${activeCategory.label} (falta Guardar)`
    );
  };

  const handleApplyCarouselsToAll = () => {
    if (!currentConfig) return;
    const nextMap: CategoryBannersMap = { ...draftMap };
    for (const cat of selectableCategories) {
      const catProds = products.filter(
        (p) => p.isActive !== false && p.category === cat.id
      );
      const existing = resolveCategoryBannerConfig(nextMap, cat, catProds);
      if (!existing) continue;
      nextMap[cat.id] = {
        ...existing,
        showHeroBanner: currentConfig.showHeroBanner,
        heroSlides: heroSlides.map((s) => ({ ...s })),
        showFloatingCarousel: currentConfig.showFloatingCarousel,
        floatingSlides: floatingSlides.map((s) => ({ ...s })),
      };
    }
    setDraftMap(nextMap);
    setHasUnsavedChanges(true);
    showToast('Carruseles replicados en todas las categorías (falta Guardar)');
  };

  const handleApplyLayoutToAllCategories = () => {
    if (!currentConfig) return;
    const nextMap: CategoryBannersMap = { ...draftMap };

    for (const cat of selectableCategories) {
      const catProds = products.filter(
        (p) => p.isActive !== false && p.category === cat.id
      );
      const existing = resolveCategoryBannerConfig(nextMap, cat, catProds);
      if (!existing) continue;
      nextMap[cat.id] = {
        ...existing,
        enabled: currentConfig.enabled,
        showHeroBanner: currentConfig.showHeroBanner,
        showFloatingCarousel: currentConfig.showFloatingCarousel,
        styleConfig: { ...currentConfig.styleConfig },
        showBrandFilter: currentConfig.showBrandFilter,
        showFiltersButton: currentConfig.showFiltersButton,
        showQuickFilters: currentConfig.showQuickFilters,
        quickFilters: currentConfig.quickFilters.map((q) => ({ ...q })),
        showSubcategories: currentConfig.showSubcategories,
        subcategoriesTitle: currentConfig.subcategoriesTitle,
        subcategoriesSubtitle: `en ${cat.label}`,
        showCategorySubtitle: currentConfig.showCategorySubtitle,
        surfaceTheme: currentConfig.surfaceTheme,
      };
    }

    setDraftMap(nextMap);
    setHasUnsavedChanges(true);
    showToast(
      'Diseño, tipografía, bordes y filtros aplicados a todas las categorías (falta Guardar)'
    );
  };

  const updateStyleConfig = (patch: Partial<CategoryBannerStyleConfig>) => {
    updateActiveConfig((prev) => ({
      ...prev,
      styleConfig: {
        ...(prev.styleConfig || DEFAULT_CATEGORY_STYLE_CONFIG),
        ...patch,
      },
    }));
  };

  // ==================== TARJETAS VISUALES DE CATEGORÍA ====================
  const currentVisualCard = useMemo(() => {
    if (!activeCategory) return null;
    return resolveCategoryVisualCard(currentConfig, activeCategory, categoryProducts);
  }, [currentConfig, activeCategory, categoryProducts]);

  const allVisualCardsPreview = useMemo(
    () =>
      selectableCategories.map((cat) => {
        const catProds = products.filter(
          (p) => p.isActive !== false && p.category === cat.id
        );
        const resolvedCfg = resolveCategoryBannerConfig(draftMap, cat, catProds);
        return resolveCategoryVisualCard(resolvedCfg, cat, catProds);
      }),
    [selectableCategories, products, draftMap]
  );

  const updateVisualCard = (patch: Partial<CategoryVisualCardConfig>) => {
    if (!activeCategory) return;
    updateActiveConfig((prev) => {
      const resolved = resolveCategoryVisualCard(
        prev,
        activeCategory,
        categoryProducts
      );
      const baseCard: CategoryVisualCardConfig = {
        enabled: resolved.enabled,
        title: resolved.title,
        eyebrow: resolved.eyebrow,
        promoText: resolved.promoText,
        subtitle: resolved.subtitle,
        image: resolved.hasCustomImage
          ? prev.styleConfig?.visualCard?.image || resolved.image
          : prev.styleConfig?.visualCard?.image || '',
        imageCleared: Boolean(resolved.imageCleared),
        theme: resolved.theme,
        promoColor: resolved.promoColor,
        subtitleColor: resolved.subtitleColor,
        bgColor: resolved.bgColor,
        bgColorEnd: resolved.bgColorEnd,
        borderColor: resolved.borderColor,
        titleColor: resolved.titleColor,
        eyebrowColor: resolved.eyebrowColor,
        stripColor: resolved.stripColor,
        metaColor: resolved.metaColor,
      };
      return {
        ...prev,
        styleConfig: {
          ...(prev.styleConfig || DEFAULT_CATEGORY_STYLE_CONFIG),
          visualCard: {
            ...baseCard,
            ...patch,
          },
        },
      };
    });
  };

  const handleVisualCardImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploadingVisualImg(true);
    try {
      const res = await compressCategoryImageFileDetailed(file, 640);
      updateVisualCard({ image: res.dataUrl, imageCleared: false });
      showToast(
        res.format === 'svg'
          ? 'Imagen SVG cargada en la tarjeta de categoría'
          : `Imagen WebP cargada (${formatFileBytes(res.originalBytes)} → ${formatFileBytes(
              res.compressedBytes
            )}${res.savingsPct > 0 ? ` · -${res.savingsPct}%` : ''})`
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'No se pudo procesar la imagen'
      );
    } finally {
      setIsUploadingVisualImg(false);
    }
  };

  const handleApplyVisualUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const url = visualUrlInput.trim();
    if (!url) {
      showToast('Ingresá una URL de imagen válida');
      return;
    }
    updateVisualCard({ image: url, imageCleared: false });
    setVisualUrlInput('');
    showToast('Imagen de URL aplicada a la categoría');
  };

  const handleDeleteVisualCardImage = () => {
    updateVisualCard({ image: '', imageCleared: true });
    showToast('Imagen eliminada de la tarjeta visual (falta Guardar)');
  };

  const handleUseAutoProductImage = () => {
    updateVisualCard({ image: '', imageCleared: false });
    showToast('Imagen restaurada desde productos de la categoría');
  };

  const handleResetVisualCard = () => {
    if (!activeCategory) return;
    const def = getDefaultVisualCardConfig(
      activeCategory,
      categoryProducts[0]?.image || currentConfig?.heroBackgroundImage || ''
    );
    updateVisualCard({ ...def, image: '', imageCleared: false });
    showToast(`Tarjeta visual restaurada para ${activeCategory.label}`);
  };

  const handleApplyVisualThemeToAll = () => {
    if (!currentVisualCard) return;
    const nextMap: CategoryBannersMap = { ...draftMap };
    for (const cat of selectableCategories) {
      const catProds = products.filter(
        (p) => p.isActive !== false && p.category === cat.id
      );
      const existing = resolveCategoryBannerConfig(nextMap, cat, catProds);
      if (!existing) continue;
      const existingVisual = resolveCategoryVisualCard(existing, cat, catProds);
      nextMap[cat.id] = {
        ...existing,
        styleConfig: {
          ...existing.styleConfig,
          visualCard: {
            enabled: existingVisual.enabled,
            title: existingVisual.title,
            eyebrow: existingVisual.eyebrow,
            promoText: existingVisual.promoText,
            subtitle: existingVisual.subtitle,
            image: existing.styleConfig?.visualCard?.image || '',
            imageCleared: Boolean(existingVisual.imageCleared),
            theme: currentVisualCard.theme,
            promoColor: existingVisual.promoColor,
            subtitleColor: existingVisual.subtitleColor,
            bgColor: existingVisual.bgColor,
            bgColorEnd: existingVisual.bgColorEnd,
            borderColor: existingVisual.borderColor,
            titleColor: existingVisual.titleColor,
            eyebrowColor: existingVisual.eyebrowColor,
            stripColor: existingVisual.stripColor,
            metaColor: existingVisual.metaColor,
          },
        },
      };
    }
    setDraftMap(nextMap);
    setHasUnsavedChanges(true);
    showToast('Estilo de tarjeta visual aplicado a todas las categorías (falta Guardar)');
  };

  const handleApplyVisualColorsToAll = (
    field: 'promoColor' | 'subtitleColor',
    rawColor?: string
  ) => {
    const cleanColor = sanitizeHexColor(rawColor) || '';
    const nextMap: CategoryBannersMap = { ...draftMap };
    for (const cat of selectableCategories) {
      const catProds = products.filter(
        (p) => p.isActive !== false && p.category === cat.id
      );
      const existing = resolveCategoryBannerConfig(nextMap, cat, catProds);
      if (!existing) continue;
      const existingVisual = resolveCategoryVisualCard(existing, cat, catProds);
      nextMap[cat.id] = {
        ...existing,
        styleConfig: {
          ...existing.styleConfig,
          visualCard: {
            enabled: existingVisual.enabled,
            title: existingVisual.title,
            eyebrow: existingVisual.eyebrow,
            promoText: existingVisual.promoText,
            subtitle: existingVisual.subtitle,
            image: existing.styleConfig?.visualCard?.image || '',
            imageCleared: Boolean(existingVisual.imageCleared),
            theme: existingVisual.theme,
            promoColor:
              field === 'promoColor' ? cleanColor : existingVisual.promoColor,
            subtitleColor:
              field === 'subtitleColor' ? cleanColor : existingVisual.subtitleColor,
            bgColor: existingVisual.bgColor,
            bgColorEnd: existingVisual.bgColorEnd,
            borderColor: existingVisual.borderColor,
            titleColor: existingVisual.titleColor,
            eyebrowColor: existingVisual.eyebrowColor,
            stripColor: existingVisual.stripColor,
            metaColor: existingVisual.metaColor,
          },
        },
      };
    }
    setDraftMap(nextMap);
    setHasUnsavedChanges(true);
    showToast(
      field === 'promoColor'
        ? 'Color de % OFF aplicado a todas las categorías (falta Guardar)'
        : 'Color de bajada / envío aplicado a todas las categorías (falta Guardar)'
    );
  };

  const handleApplyVisualSurfaceToAll = () => {
    if (!currentVisualCard) return;
    const nextMap: CategoryBannersMap = { ...draftMap };
    const bgColor = sanitizeHexColor(currentVisualCard.bgColor);
    const bgColorEnd = sanitizeHexColor(currentVisualCard.bgColorEnd);
    const borderColor = sanitizeHexColor(currentVisualCard.borderColor);
    const titleColor = sanitizeHexColor(currentVisualCard.titleColor);
    const eyebrowColor = sanitizeHexColor(currentVisualCard.eyebrowColor);
    const stripColor = sanitizeHexColor(currentVisualCard.stripColor);
    const metaColor = sanitizeHexColor(currentVisualCard.metaColor);

    for (const cat of selectableCategories) {
      const catProds = products.filter(
        (p) => p.isActive !== false && p.category === cat.id
      );
      const existing = resolveCategoryBannerConfig(nextMap, cat, catProds);
      if (!existing) continue;
      const existingVisual = resolveCategoryVisualCard(existing, cat, catProds);
      nextMap[cat.id] = {
        ...existing,
        styleConfig: {
          ...existing.styleConfig,
          visualCard: {
            enabled: existingVisual.enabled,
            title: existingVisual.title,
            eyebrow: existingVisual.eyebrow,
            promoText: existingVisual.promoText,
            subtitle: existingVisual.subtitle,
            image: existing.styleConfig?.visualCard?.image || '',
            imageCleared: Boolean(existingVisual.imageCleared),
            theme: existingVisual.theme,
            promoColor: existingVisual.promoColor,
            subtitleColor: existingVisual.subtitleColor,
            bgColor,
            bgColorEnd,
            borderColor,
            titleColor,
            eyebrowColor,
            stripColor,
            metaColor,
          },
        },
      };
    }
    setDraftMap(nextMap);
    setHasUnsavedChanges(true);
    showToast(
      'Colores de fondo y borde aplicados a todas las tarjetas de categoría (falta Guardar)'
    );
  };

  // ==================== CARRUSEL 1 (SUPERIOR) ====================
  const syncHeroSlides = (
    nextSlides: CategoryHeroSlide[],
    toastMessage?: string
  ) => {
    const first = nextSlides[0];
    updateActiveConfig((prev) => ({
      ...prev,
      showHeroBanner: true,
      heroSlides: nextSlides,
      heroKicker: first ? first.kicker : prev.heroKicker,
      heroTitle: first ? first.title : prev.heroTitle,
      heroDescription: first ? first.description : prev.heroDescription,
      heroBackgroundImage: first
        ? first.backgroundImage
        : prev.heroBackgroundImage,
    }));
    if (toastMessage) showToast(toastMessage);
  };

  const handleHeroMultiUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length === 0) return;

    setIsUploadingHero(true);
    try {
      const created: CategoryHeroSlide[] = [];
      const now = Date.now();
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        const cleanName = file.name.replace(/\.[^.]+$/, '');
        if (isSupportedVideoFile(file)) {
          setHeroUploadProgress(1);
          const vidRes = await uploadVideoWithSmartFallback(file, {
            folder: 'category-banners',
            onProgress: (pct) => setHeroUploadProgress(pct),
          });
          setHeroUploadProgress(null);
          if (!vidRes.ok || !vidRes.url) {
            showToast(vidRes.message);
            continue;
          }
          created.push({
            id: `hero-video-${now}-${i}`,
            kicker: '',
            title: cleanName ? cleanName.toUpperCase() : '',
            description: '',
            backgroundImage: '',
            videoUrl: vidRes.url,
            mediaMode: 'video',
            isActive: true,
          });
          continue;
        }
        if (!file.type.startsWith('image/')) continue;
        const compressed = await compressCategoryImageFileDetailed(file, 1280);
        created.push({
          id: `hero-slide-${now}-${i}`,
          kicker: '',
          title: cleanName ? cleanName.toUpperCase() : '',
          description: '',
          backgroundImage: compressed.dataUrl,
          mediaMode: 'image',
          isActive: true,
        });
      }
      if (created.length === 0) {
        showToast('Seleccioná archivos de imagen o video válidos');
        return;
      }
      const next = [...heroSlides, ...created];
      syncHeroSlides(
        next,
        created.length === 1
          ? created[0].mediaMode === 'video'
            ? 'Video agregado al Carrusel Superior'
            : 'Foto WebP optimizada agregada al Carrusel Superior'
          : `${created.length} archivos optimizados agregados al Carrusel Superior`
      );
      setPreviewHeroIdx(Math.max(0, next.length - created.length));
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'No se pudieron procesar los archivos'
      );
    } finally {
      setIsUploadingHero(false);
      setHeroUploadProgress(null);
    }
  };

  const handleHeroVideoUpload = async (
    slideIdx: number | null,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploadingHero(true);
    setHeroUploadProgress(1);
    try {
      const res = await uploadVideoWithSmartFallback(file, {
        folder: 'category-banners',
        onProgress: (pct) => setHeroUploadProgress(pct),
      });
      if (!res.ok || !res.url) {
        showToast(res.message);
        return;
      }
      if (slideIdx === null) {
        const cleanName = file.name.replace(/\.[^.]+$/, '');
        const newSlide: CategoryHeroSlide = {
          id: `hero-video-${Date.now()}`,
          kicker: '',
          title: cleanName ? cleanName.toUpperCase() : '',
          description: '',
          backgroundImage: '',
          videoUrl: res.url,
          mediaMode: 'video',
          isActive: true,
        };
        const next = [...heroSlides, newSlide];
        syncHeroSlides(next, res.message);
        setPreviewHeroIdx(Math.max(0, next.length - 1));
      } else {
        const next = heroSlides.map((s, idx) =>
          idx === slideIdx
            ? { ...s, videoUrl: res.url, mediaMode: 'video' as const }
            : s
        );
        syncHeroSlides(next, res.message);
        setPreviewHeroIdx(slideIdx);
      }
    } finally {
      setIsUploadingHero(false);
      setHeroUploadProgress(null);
    }
  };

  const handleAddHeroByUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const url = heroUrlInput.trim();
    if (!url && !heroUrlTitle.trim()) {
      showToast('Ingresá una URL de imagen/video o un título para el slide');
      return;
    }
    const isVideoUrl = isLikelyVideoUrl(url);
    const newSlide: CategoryHeroSlide = {
      id: `hero-url-${Date.now()}`,
      kicker: heroUrlKicker.trim(),
      title: heroUrlTitle.trim(),
      description: '',
      backgroundImage: isVideoUrl ? '' : url,
      videoUrl: isVideoUrl ? url : '',
      mediaMode: isVideoUrl ? 'video' : 'image',
      isActive: true,
    };
    const next = [...heroSlides, newSlide];
    syncHeroSlides(
      next,
      isVideoUrl
        ? 'Video agregado al Carrusel Superior'
        : 'Slide agregado al Carrusel Superior'
    );
    setHeroUrlInput('');
    setHeroUrlTitle('');
    setHeroUrlKicker('');
    setPreviewHeroIdx(Math.max(0, next.length - 1));
  };

  const handleAddBlankHeroSlide = () => {
    const newSlide: CategoryHeroSlide = {
      id: `${activeCategory?.id || 'cat'}-slide-${Date.now()}`,
      kicker: 'NUEVO DESTACADO',
      title: activeCategory
        ? `MÁS EN ${activeCategory.label.toUpperCase()}`
        : 'NUEVO BANNER',
      description:
        'Aprovechá envíos rápidos desde Córdoba y cuotas sin interés en productos seleccionados.',
      backgroundImage: heroSlides[0]?.backgroundImage || '',
      isActive: true,
    };
    const next = [...heroSlides, newSlide];
    syncHeroSlides(next, 'Nuevo banner agregado al Carrusel Superior');
    setPreviewHeroIdx(next.length - 1);
  };

  const handleReplaceHeroSlideImage = async (
    slideIdx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const res = await compressCategoryImageFileDetailed(file, 1280);
      const next = heroSlides.map((s, idx) =>
        idx === slideIdx
          ? { ...s, backgroundImage: res.dataUrl, mediaMode: 'image' as const }
          : s
      );
      syncHeroSlides(
        next,
        res.format === 'svg'
          ? 'Imagen SVG del slide actualizada'
          : `Slide WebP (${formatFileBytes(res.originalBytes)} → ${formatFileBytes(res.compressedBytes)}${
              res.savingsPct > 0 ? ` · -${res.savingsPct}%` : ''
            })`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al subir imagen');
    }
  };

  const handleMoveHeroSlide = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= heroSlides.length) return;
    const next = [...heroSlides];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    syncHeroSlides(next, 'Orden del Carrusel Superior actualizado');
    setPreviewHeroIdx(target);
  };

  const handleRemoveHeroSlide = (index: number) => {
    if (heroSlides.length <= 1) return;
    const next = heroSlides.filter((_, idx) => idx !== index);
    syncHeroSlides(next, 'Slide eliminado del Carrusel Superior');
    setPreviewHeroIdx((curr) => Math.max(0, curr >= index ? curr - 1 : curr));
  };

  // ==================== CARRUSEL 2 (FLOTANTE INFERIOR) ====================
  const syncFloatingSlides = (
    nextSlides: CategoryFloatingSlide[],
    toastMessage?: string
  ) => {
    updateActiveConfig((prev) => ({
      ...prev,
      showFloatingCarousel: true,
      floatingSlides: nextSlides,
    }));
    if (toastMessage) showToast(toastMessage);
  };

  const handleFloatingMultiUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length === 0) return;

    setIsUploadingFloating(true);
    try {
      const created: CategoryFloatingSlide[] = [];
      const now = Date.now();
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        const cleanName = file.name.replace(/\.[^.]+$/, '');
        if (isSupportedVideoFile(file)) {
          setFloatingUploadProgress(1);
          const vidRes = await uploadVideoWithSmartFallback(file, {
            folder: 'category-banners',
            onProgress: (pct) => setFloatingUploadProgress(pct),
          });
          setFloatingUploadProgress(null);
          if (!vidRes.ok || !vidRes.url) {
            showToast(vidRes.message);
            continue;
          }
          created.push({
            id: `float-video-${now}-${i}`,
            image: '',
            videoUrl: vidRes.url,
            mediaMode: 'video',
            title: cleanName || '',
            caption: '',
            isCustomUpload: true,
            isActive: true,
          });
          continue;
        }
        if (!file.type.startsWith('image/')) continue;
        const compressed = await compressCategoryImageFileDetailed(file, 1080);
        created.push({
          id: `float-slide-${now}-${i}`,
          image: compressed.dataUrl,
          mediaMode: 'image',
          title: cleanName || '',
          caption: '',
          isCustomUpload: true,
          isActive: true,
        });
      }
      if (created.length === 0) {
        showToast('Seleccioná archivos de imagen o video válidos');
        return;
      }
      const next = [...floatingSlides, ...created];
      syncFloatingSlides(
        next,
        created.length === 1
          ? created[0].mediaMode === 'video'
            ? 'Video agregado al Carrusel Flotante'
            : 'Foto WebP optimizada agregada al Carrusel Flotante'
          : `${created.length} archivos optimizados agregados al Carrusel Flotante`
      );
      setPreviewFloatingIdx(Math.max(0, next.length - created.length));
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'No se pudieron procesar los archivos'
      );
    } finally {
      setIsUploadingFloating(false);
      setFloatingUploadProgress(null);
    }
  };

  const handleFloatingVideoUpload = async (
    slideIdx: number | null,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploadingFloating(true);
    setFloatingUploadProgress(1);
    try {
      const res = await uploadVideoWithSmartFallback(file, {
        folder: 'category-banners',
        onProgress: (pct) => setFloatingUploadProgress(pct),
      });
      if (!res.ok || !res.url) {
        showToast(res.message);
        return;
      }
      if (slideIdx === null) {
        const cleanName = file.name.replace(/\.[^.]+$/, '');
        const newSlide: CategoryFloatingSlide = {
          id: `float-video-${Date.now()}`,
          image: '',
          videoUrl: res.url,
          mediaMode: 'video',
          title: cleanName || '',
          caption: '',
          isCustomUpload: true,
          isActive: true,
        };
        const next = [...floatingSlides, newSlide];
        syncFloatingSlides(next, res.message);
        setPreviewFloatingIdx(Math.max(0, next.length - 1));
      } else {
        const next = floatingSlides.map((s, idx) =>
          idx === slideIdx
            ? {
                ...s,
                videoUrl: res.url,
                mediaMode: 'video' as const,
                isCustomUpload: true,
              }
            : s
        );
        syncFloatingSlides(next, res.message);
        setPreviewFloatingIdx(slideIdx);
      }
    } finally {
      setIsUploadingFloating(false);
      setFloatingUploadProgress(null);
    }
  };

  const handleAddFloatingByUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const url = floatingUrlInput.trim();
    if (!url) {
      showToast('Ingresá una URL de imagen o video para el banner flotante');
      return;
    }
    const isVideoUrl = isLikelyVideoUrl(url);
    const newSlide: CategoryFloatingSlide = {
      id: `float-url-${Date.now()}`,
      image: isVideoUrl ? '' : url,
      videoUrl: isVideoUrl ? url : '',
      mediaMode: isVideoUrl ? 'video' : 'image',
      title: floatingUrlTitle.trim(),
      caption: floatingUrlCaption.trim(),
      isCustomUpload: true,
      isActive: true,
    };
    const next = [...floatingSlides, newSlide];
    syncFloatingSlides(
      next,
      isVideoUrl
        ? 'Video agregado al Carrusel Flotante'
        : 'Imagen agregada al Carrusel Flotante'
    );
    setFloatingUrlInput('');
    setFloatingUrlTitle('');
    setFloatingUrlCaption('');
    setPreviewFloatingIdx(Math.max(0, next.length - 1));
  };

  const handleReplaceFloatingImage = async (
    slideIdx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const res = await compressCategoryImageFileDetailed(file, 1080);
      const next = floatingSlides.map((s, idx) =>
        idx === slideIdx
          ? {
              ...s,
              image: res.dataUrl,
              mediaMode: 'image' as const,
              isCustomUpload: true,
            }
          : s
      );
      syncFloatingSlides(
        next,
        res.format === 'svg'
          ? 'Imagen SVG del Carrusel Flotante actualizada'
          : `Flotante WebP (${formatFileBytes(res.originalBytes)} → ${formatFileBytes(res.compressedBytes)}${
              res.savingsPct > 0 ? ` · -${res.savingsPct}%` : ''
            })`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al subir imagen');
    }
  };

  const handleMoveFloatingSlide = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= floatingSlides.length) return;
    const next = [...floatingSlides];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    syncFloatingSlides(next, 'Orden del Carrusel Flotante actualizado');
    setPreviewFloatingIdx(target);
  };

  const handleRemoveFloatingSlide = (index: number) => {
    const next = floatingSlides.filter((_, idx) => idx !== index);
    syncFloatingSlides(next, 'Slide eliminado del Carrusel Flotante');
    setPreviewFloatingIdx((curr) =>
      Math.max(0, curr >= index ? curr - 1 : curr)
    );
  };

  // ==================== PRECATEGORÍAS (FILA CIRCULAR) ====================
  const handleAutoGenerateSubcategories = () => {
    if (!activeCategory) return;
    const freshDefaults = getDefaultCategoryBannerConfig(
      activeCategory,
      categoryProducts
    );
    updateActiveConfig((prev) => ({
      ...prev,
      subcategories: freshDefaults.subcategories,
    }));
    showToast(
      `Se regeneraron ${freshDefaults.subcategories.length} precategorías para ${activeCategory.label}`
    );
  };

  const handleAddSubcategory = () => {
    const newId = `precat-${Date.now()}`;
    const newSub: SubcategoryOption = {
      id: newId,
      label: 'Nueva precategoría',
      iconKey: 'tag',
      image: categoryProducts[0]?.image,
      keywords: [],
      filterMode: 'keywords',
      preferIcon: false,
      isActive: true,
    };
    updateActiveConfig((prev) => ({
      ...prev,
      showSubcategories: true,
      subcategories: [...prev.subcategories, newSub],
    }));
    setExpandedSubId(newId);
    showToast('Precategoría agregada a la fila');
  };

  const handleUpdateSubcategory = (
    subId: string,
    patch: Partial<SubcategoryOption>
  ) => {
    updateActiveConfig((prev) => ({
      ...prev,
      subcategories: prev.subcategories.map((sub) =>
        sub.id === subId ? { ...sub, ...patch } : sub
      ),
    }));
  };

  const handleMoveSubcategory = (index: number, direction: -1 | 1) => {
    updateActiveConfig((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.subcategories.length) return prev;
      const list = [...prev.subcategories];
      const [moved] = list.splice(index, 1);
      list.splice(target, 0, moved);
      return { ...prev, subcategories: list };
    });
  };

  const handleRemoveSubcategory = (subId: string) => {
    updateActiveConfig((prev) => ({
      ...prev,
      subcategories: prev.subcategories.filter((s) => s.id !== subId),
    }));
    if (expandedSubId === subId) setExpandedSubId(null);
    showToast('Precategoría eliminada de la fila');
  };

  const handleSubPhotoFile = async (subId: string, file: File) => {
    try {
      const res = await compressCategoryImageFileDetailed(file, 360);
      handleUpdateSubcategory(subId, { image: res.dataUrl, preferIcon: false });
      showToast(
        res.format === 'svg'
          ? 'Imagen circular SVG cargada'
          : `Miniatura WebP (${formatFileBytes(res.originalBytes)} → ${formatFileBytes(res.compressedBytes)}${
              res.savingsPct > 0 ? ` · -${res.savingsPct}%` : ''
            })`
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Error al procesar imagen'
      );
    }
  };

  const handleThumbUpload = async (
    subId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await handleSubPhotoFile(subId, file);
  };

  const handleMoveQuickFilter = (index: number, direction: -1 | 1) => {
    updateActiveConfig((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.quickFilters.length) return prev;
      const list = [...prev.quickFilters];
      const [moved] = list.splice(index, 1);
      list.splice(target, 0, moved);
      return { ...prev, quickFilters: list };
    });
  };

  const handleApplyPirateTextureToAll = () => {
    if (!currentConfig) return;
    const texture = normalizeCategoryCarouselTexture(
      currentConfig.styleConfig.carouselTexture
    );
    const textureColor = sanitizeHexColor(
      currentConfig.styleConfig.carouselTextureColor
    );
    const textureOpacity =
      typeof currentConfig.styleConfig.carouselTextureOpacity === 'number' &&
      Number.isFinite(currentConfig.styleConfig.carouselTextureOpacity)
        ? Math.max(
            0,
            Math.min(100, Math.round(currentConfig.styleConfig.carouselTextureOpacity))
          )
        : 26;

    const nextMap: CategoryBannersMap = { ...draftMap };
    for (const cat of selectableCategories) {
      const catProds = products.filter(
        (p) => p.isActive !== false && p.category === cat.id
      );
      const existing = resolveCategoryBannerConfig(nextMap, cat, catProds);
      if (!existing) continue;
      nextMap[cat.id] = {
        ...existing,
        styleConfig: {
          ...existing.styleConfig,
          carouselTexture: texture,
          carouselTextureColor: textureColor,
          carouselTextureOpacity: textureOpacity,
        },
      };
    }
    setDraftMap(nextMap);
    setHasUnsavedChanges(true);
    showToast(
      texture === 'none'
        ? 'Textura quitada de todas las categorías (falta Guardar)'
        : 'Textura pirata aplicada a todas las categorías (falta Guardar)'
    );
  };

  if (!activeCategory || !currentConfig) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
        No hay categorías creadas todavía. Creá una categoría desde Catálogo para configurar su apariencia.
      </div>
    );
  }

  const activeQuickCount = currentConfig.quickFilters.filter(
    (q) => q.enabled
  ).length;
  const activeSubCount = currentConfig.subcategories.filter(
    (s) => s.isActive !== false
  ).length;
  const activeVisualCardsCount = allVisualCardsPreview.filter(
    (c) => c.enabled
  ).length;
  const activeHeroCount = heroSlides.filter((s) => s.isActive !== false).length;
  const activeFloatingCount = floatingSlides.filter(
    (s) =>
      s.isActive !== false &&
      (Boolean(s.image?.trim()) || Boolean(s.videoUrl?.trim()))
  ).length;

  const safeHeroIdx =
    previewHeroIdx >= 0 && previewHeroIdx < heroSlides.length
      ? previewHeroIdx
      : 0;
  const safeFloatingIdx =
    previewFloatingIdx >= 0 && previewFloatingIdx < floatingSlides.length
      ? previewFloatingIdx
      : 0;

  const visibleHeroSlidesForPreview = useMemo(
    () => heroSlides.filter((s) => s.isActive !== false),
    [heroSlides]
  );
  const previewActiveHeroIdx = useMemo(() => {
    const selected = heroSlides[safeHeroIdx];
    if (!selected) return 0;
    const found = visibleHeroSlidesForPreview.findIndex((s) => s.id === selected.id);
    return found >= 0 ? found : 0;
  }, [heroSlides, safeHeroIdx, visibleHeroSlidesForPreview]);

  const visibleFloatingSlidesForPreview = useMemo(
    () =>
      floatingSlides.filter(
        (s) =>
          s.isActive !== false &&
          (Boolean(s.image?.trim()) || Boolean(s.videoUrl?.trim()))
      ),
    [floatingSlides]
  );
  const previewActiveFloatingIdx = useMemo(() => {
    const selected = floatingSlides[safeFloatingIdx];
    if (!selected) return 0;
    const found = visibleFloatingSlidesForPreview.findIndex(
      (s) => s.id === selected.id
    );
    return found >= 0 ? found : 0;
  }, [floatingSlides, safeFloatingIdx, visibleFloatingSlidesForPreview]);

  return (
    <div className={embedded ? 'space-y-3 min-w-0 max-w-full' : 'space-y-5 min-w-0 max-w-full'}>
      {embedded ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-2.5">
          {/* Compact Category Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
              <FolderTree className="w-3.5 h-3.5 text-[#0EA5E9] shrink-0" />
              <span className="font-bold text-slate-900 dark:text-white">
                {activeCategory.label}
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                ·
              </span>
              <span>
                {categoryProducts.length} prod. · {activeSubCount} precat.
              </span>
              {hasUnsavedChanges && (
                <>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                    ·
                  </span>
                  <span className="font-semibold text-amber-600 dark:text-amber-400">
                    Cambios sin guardar
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 max-w-full">
              <button
                type="button"
                onClick={() =>
                  setStorefrontModalScope(
                    activeTab === 'visual-grid' ? 'visual-home' : 'category-header'
                  )
                }
                className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/70 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Vista Previa</span>
              </button>

              <button
                type="button"
                onClick={handleApplyCarouselsToAll}
                className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Copiar ambos carruseles a todas las categorías"
              >
                <Copy className="w-3.5 h-3.5 text-[#0EA5E9]" />
                <span>Replicar carruseles</span>
              </button>

              <button
                type="button"
                onClick={handleApplyLayoutToAllCategories}
                className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Copiar estilos, tipografía, bordes y filtros a todas las categorías"
              >
                <Palette className="w-3.5 h-3.5 text-[#0EA5E9]" />
                <span>Aplicar diseño a todas</span>
              </button>

              <button
                type="button"
                onClick={handleResetCategory}
                className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restaurar</span>
              </button>

              <button
                type="button"
                onClick={handleSaveAll}
                className="min-h-[34px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[#EA580C] hover:bg-[#C2410C] text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Guardar y publicar</span>
              </button>
            </div>
          </div>

          {/* Horizontal Category Selector Strip */}
          <div
            role="tablist"
            aria-label="Seleccionar categoría a editar"
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
          >
            {selectableCategories.map((cat) => {
              const isSelected = cat.id === activeCategory.id;
              const catProds = products.filter(
                (p) => p.isActive !== false && p.category === cat.id
              );
              const resolved = resolveCategoryBannerConfig(
                draftMap,
                cat,
                catProds
              );
              const isCustomized = Boolean(draftMap[cat.id]);
              const isDisabled = resolved?.enabled === false;

              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`min-h-[34px] px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#0EA5E9] border-[#0EA5E9] text-white shadow-2xs'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-300 dark:hover:border-sky-600'
                  }`}
                >
                  <span>{cat.label}</span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      isSelected
                        ? 'text-white/85'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {catProds.length}
                  </span>
                  {(isDisabled || isCustomized) && (
                    <span
                      className={`text-[10px] font-bold ${
                        isSelected
                          ? 'text-white/95'
                          : isDisabled
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-[#0284C7] dark:text-sky-400'
                      }`}
                    >
                      · {isDisabled ? 'Oculto' : 'Editado'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          {/* Unified Header */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <SlidersHorizontal className="w-5 h-5 text-[#0EA5E9]" />
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                  Banners y Precategorías
                </h2>
                {hasUnsavedChanges && (
                  <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 whitespace-nowrap">
                    · Cambios sin guardar
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Editor único por categoría para administrar ambos carruseles (fotos y videos), la fila de precategorías y los estilos visuales sin controles duplicados.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <button
                type="button"
                onClick={() =>
                  setStorefrontModalScope(
                    activeTab === 'visual-grid' ? 'visual-home' : 'category-header'
                  )
                }
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/70 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Eye className="w-4 h-4" />
                <span>Vista Previa</span>
              </button>

              <button
                type="button"
                onClick={handleApplyCarouselsToAll}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Copiar ambos carruseles a todas las categorías"
              >
                <Copy className="w-3.5 h-3.5 text-[#0EA5E9]" />
                <span>Replicar carruseles</span>
              </button>

              <button
                type="button"
                onClick={handleApplyLayoutToAllCategories}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Copiar estilos, tipografía, bordes y filtros a todas las categorías"
              >
                <Palette className="w-3.5 h-3.5 text-[#0EA5E9]" />
                <span>Aplicar diseño a todas</span>
              </button>

              <button
                type="button"
                onClick={handleResetCategory}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restaurar categoría</span>
              </button>

              <button
                type="button"
                onClick={handleSaveAll}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-[#EA580C] hover:bg-[#C2410C] text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Check className="w-4 h-4" />
                <span>Guardar y publicar</span>
              </button>
            </div>
          </div>

          {/* Category Switcher Grid */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <FolderTree className="w-3.5 h-3.5 text-[#0EA5E9]" />
                <span className="tabular-nums">
                  Categoría seleccionada ({selectableCategories.length})
                </span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {selectableCategories.map((cat) => {
                const isSelected = cat.id === activeCategory.id;
                const catProds = products.filter(
                  (p) => p.isActive !== false && p.category === cat.id
                );
                const resolved = resolveCategoryBannerConfig(
                  draftMap,
                  cat,
                  catProds
                );
                const isCustomized = Boolean(draftMap[cat.id]);
                const isDisabled = resolved?.enabled === false;
                const subCount =
                  resolved?.subcategories.filter((s) => s.isActive !== false)
                    .length || 0;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`text-left p-3 rounded-lg border transition-all cursor-pointer flex items-start justify-between gap-2 ${
                      isSelected
                        ? 'bg-sky-50 dark:bg-sky-950/60 border-[#0EA5E9] ring-2 ring-[#0EA5E9]/20'
                        : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/80 hover:border-sky-300 dark:hover:border-sky-600'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p
                        className={`text-xs font-bold truncate ${
                          isSelected
                            ? 'text-[#0284C7] dark:text-sky-300'
                            : 'text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {cat.label}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {catProds.length} prod. · {subCount} precat.
                      </p>
                    </div>

                    <span
                      className={`shrink-0 text-[10px] font-bold ${
                        isDisabled
                          ? 'text-rose-600 dark:text-rose-400'
                          : isCustomized
                          ? 'text-[#0284C7] dark:text-sky-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {isDisabled
                        ? 'Oculto'
                        : isCustomized
                        ? 'Personalizado'
                        : 'Base'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Live Storefront Preview (Single Source of Truth) */}
      <div
        className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl ${
          embedded ? 'p-3.5 space-y-2.5' : 'p-4 sm:p-5 space-y-3'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-[#0EA5E9]" />
              <span>
                {activeTab === 'visual-grid'
                  ? 'Vista Previa · Grilla de Categorías Visuales'
                  : `Vista Previa en Vivo · ${activeCategory.label}`}
              </span>
            </span>
            {!embedded && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {activeTab === 'visual-grid'
                  ? 'Tocá cualquier tarjeta de categoría en la vista previa para cargar, editar o eliminar su imagen.'
                  : 'Refleja ambos carruseles, la fila de precategorías y los estilos aplicados igual que en la tienda real.'}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 max-w-full">
            <button
              type="button"
              onClick={() =>
                setStorefrontModalScope(
                  activeTab === 'visual-grid' ? 'visual-home' : 'category-header'
                )
              }
              className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 text-[#0284C7] dark:text-sky-300 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Abrir Vista Previa</span>
            </button>

            <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setPreviewViewport('mobile')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  previewViewport === 'mobile'
                    ? 'bg-white dark:bg-slate-700 text-[#0284C7] dark:text-sky-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Móvil</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewViewport('desktop')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  previewViewport === 'desktop'
                    ? 'bg-white dark:bg-slate-700 text-[#0284C7] dark:text-sky-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Escritorio</span>
              </button>
            </div>
          </div>
        </div>

        <div
          className={`rounded-xl bg-[#F4F8FB] dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-700 overflow-hidden ${
            embedded ? 'p-2.5 sm:p-3' : 'p-3 sm:p-4'
          }`}
        >
          {activeTab === 'visual-grid' ? (
            <div
              className={`mx-auto rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5 sm:p-3.5 shadow-2xs transition-all ${
                previewViewport === 'mobile' ? 'max-w-[390px]' : 'w-full'
              }`}
            >
              <div
                className={`grid gap-2 sm:gap-2.5 ${
                  previewViewport === 'mobile'
                    ? 'grid-cols-3'
                    : 'grid-cols-3 lg:grid-cols-6'
                }`}
              >
                {allVisualCardsPreview.map((vCard) => (
                  <div
                    key={vCard.categoryId}
                    className={vCard.enabled ? '' : 'opacity-45 grayscale'}
                  >
                    <CategoryVisualBannerCard
                      card={vCard}
                      size="compact"
                      isSelected={vCard.categoryId === activeCategory.id}
                      onSelect={(catId) => setSelectedCategoryId(catId)}
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : !currentConfig.enabled ? (
            <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              El encabezado visual está desactivado para{' '}
              <strong className="text-slate-700 dark:text-slate-200">
                {activeCategory.label}
              </strong>
              . Activalo desde la pestaña &ldquo;Diseño y Filtros&rdquo;.
            </div>
          ) : (
            <div
              className={`mx-auto rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm transition-all ${
                previewViewport === 'mobile' ? 'max-w-[390px]' : 'w-full'
              }`}
            >
              <CategoryDetailHeader
                category={activeCategory}
                brands={previewBrands}
                subcategories={currentConfig.subcategories}
                filters={previewFilters}
                activeFiltersCount={0}
                isFilterPanelOpen={false}
                bannerConfig={currentConfig}
                products={products}
                activeSlideIndex={previewActiveHeroIdx}
                activeFloatingSlideIndex={previewActiveFloatingIdx}
                previewViewport={previewViewport}
                onSelectBrand={(brand) =>
                  setPreviewFilters((f) => ({ ...f, brand }))
                }
                onSelectSubcategory={(subcategory) =>
                  setPreviewFilters((f) => ({ ...f, subcategory }))
                }
                onSubcategoryPhotoUpload={handleSubPhotoFile}
                onToggleFilterPanel={() =>
                  showToast('En la tienda abre el panel completo de filtros')
                }
                onUpdateFilters={setPreviewFilters}
              />
            </div>
          )}
        </div>
      </div>

      {/* 4 Internal Segmented Tabs */}
      <div
        role="tablist"
        aria-label="Secciones de configuración de categoría"
        className={`flex flex-wrap items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl ${
          embedded ? 'gap-1.5 p-1' : 'gap-2 p-1.5'
        }`}
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'visual-grid'}
          onClick={() => setActiveTab('visual-grid')}
          className={`flex-1 min-w-[130px] sm:min-w-[150px] ${
            embedded ? 'min-h-[36px] px-3 py-1.5' : 'min-h-[42px] px-4 py-2'
          } rounded-lg text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'visual-grid'
              ? 'bg-[#0EA5E9] text-white shadow-2xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <LayoutGrid className="w-4 h-4 shrink-0" />
          <span>Tarjetas Visuales</span>
          <span className="text-[11px] font-semibold opacity-80 tabular-nums">
            {activeVisualCardsCount}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'carousels'}
          onClick={() => setActiveTab('carousels')}
          className={`flex-1 min-w-[130px] sm:min-w-[150px] ${
            embedded ? 'min-h-[36px] px-3 py-1.5' : 'min-h-[42px] px-4 py-2'
          } rounded-lg text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'carousels'
              ? 'bg-[#0EA5E9] text-white shadow-2xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Images className="w-4 h-4 shrink-0" />
          <span>Carruseles (Sup. e Inf.)</span>
          <span className="text-[11px] font-semibold opacity-80 tabular-nums">
            {activeHeroCount}+{activeFloatingCount}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'precategories'}
          onClick={() => setActiveTab('precategories')}
          className={`flex-1 min-w-[130px] sm:min-w-[150px] ${
            embedded ? 'min-h-[36px] px-3 py-1.5' : 'min-h-[42px] px-4 py-2'
          } rounded-lg text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'precategories'
              ? 'bg-[#0EA5E9] text-white shadow-2xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Network className="w-4 h-4 shrink-0" />
          <span>Fila de Precategorías</span>
          <span className="text-[11px] font-semibold opacity-80 tabular-nums">
            {activeSubCount}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'design'}
          onClick={() => setActiveTab('design')}
          className={`flex-1 min-w-[130px] sm:min-w-[150px] ${
            embedded ? 'min-h-[36px] px-3 py-1.5' : 'min-h-[42px] px-4 py-2'
          } rounded-lg text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'design'
              ? 'bg-[#0EA5E9] text-white shadow-2xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Palette className="w-4 h-4 shrink-0" />
          <span>Diseño y Filtros</span>
          <span className="text-[11px] font-semibold opacity-80 tabular-nums">
            {activeQuickCount}
          </span>
        </button>
      </div>

      {/* ================================================================
          TAB 0: TARJETAS VISUALES DE CATEGORÍA (CARGA, EDICIÓN Y ELIMINACIÓN)
         ================================================================ */}
      {activeTab === 'visual-grid' && currentVisualCard && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Columna Izquierda: Gestión de Imagen (Carga, Galería, URL, Eliminación) */}
          <section className="xl:col-span-6 min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-[#0EA5E9] shrink-0" />
                  <span>Imagen del Banner · {activeCategory.label}</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Cargá una foto optimizada, elegí una de tus productos o eliminala para mostrar el ícono limpio.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 max-w-full">
                <button
                  type="button"
                  onClick={() => setStorefrontModalScope('visual-home')}
                  className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 text-[11px] font-bold text-[#0284C7] dark:text-sky-300 hover:bg-sky-100 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Vista Previa</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetVisualCard}
                  className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restaurar tarjeta</span>
                </button>
              </div>
            </div>

            {/* Vista actual + Acciones de Carga / Eliminación */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80">
              <div className="w-24 h-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shrink-0 flex items-center justify-center mx-auto sm:mx-0">
                {currentVisualCard.image ? (
                  <img
                    src={currentVisualCard.image}
                    alt={currentVisualCard.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center px-2 space-y-1">
                    <ImageIcon className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto" />
                    <span className="block text-[10px] font-semibold text-slate-400 dark:text-slate-500">
                      Sin imagen
                    </span>
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-2.5">
                <div className="text-xs space-y-0.5">
                  <span className="font-bold text-slate-800 dark:text-slate-100 block">
                    {currentVisualCard.imageCleared
                      ? 'Imagen eliminada manualmente'
                      : currentVisualCard.hasCustomImage
                      ? 'Imagen personalizada cargada'
                      : currentVisualCard.image
                      ? 'Imagen automática desde catálogo'
                      : 'Sin imagen asignada'}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                    Se optimiza automáticamente en WebP liviano para móvil y escritorio.
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0EA5E9] hover:bg-[#0284C7] text-white text-xs font-bold cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {isUploadingVisualImg
                        ? 'Comprimiendo...'
                        : currentVisualCard.image
                        ? 'Reemplazar imagen'
                        : 'Cargar imagen'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleVisualCardImageUpload}
                      className="hidden"
                    />
                  </label>

                  {currentVisualCard.image ? (
                    <button
                      type="button"
                      onClick={handleDeleteVisualCardImage}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/70 text-xs font-bold cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Eliminar imagen</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleUseAutoProductImage}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-[#0284C7] dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-950/70 text-xs font-bold cursor-pointer transition-colors"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Usar foto de producto</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Carga por URL */}
            <form onSubmit={handleApplyVisualUrl} className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                O pegar URL de imagen externa
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <LinkIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={visualUrlInput}
                    onChange={(e) => setVisualUrlInput(e.target.value)}
                    placeholder="https://... (JPG, PNG, WebP o SVG)"
                    className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Aplicar URL</span>
                </button>
              </div>
            </form>

            {/* Galería rápida de imágenes cargadas / productos */}
            {quickGalleryPool.length > 0 && (
              <div className="space-y-2 pt-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                  Elegir rápido desde galería o productos ({quickGalleryPool.length})
                </span>
                <div className="flex flex-wrap gap-2">
                  {quickGalleryPool.map((item, qIdx) => {
                    const isPicked = currentVisualCard.image === item.src;
                    return (
                      <button
                        key={`visual-pick-${item.label}-${qIdx}`}
                        type="button"
                        onClick={() => {
                          updateVisualCard({ image: item.src, imageCleared: false });
                          showToast(`Imagen "${item.label}" asignada a la categoría`);
                        }}
                        title={`Usar "${item.label}"`}
                        className={`w-12 h-12 rounded-lg border overflow-hidden bg-white dark:bg-slate-900 shrink-0 cursor-pointer transition-all ${
                          isPicked
                            ? 'border-[#0EA5E9] ring-2 ring-[#0EA5E9]/30'
                            : 'border-slate-200 dark:border-slate-700 hover:border-[#0EA5E9]'
                        }`}
                      >
                        <img
                          src={item.src}
                          alt={item.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Colores de fondo y borde del contenedor "Categorías del catálogo" en Inicio */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-[#0EA5E9]" />
                    <span>Fondo del bloque &ldquo;Categorías del catálogo&rdquo;</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Personalizá el fondo, degradado y transparencia de toda la caja de categorías en la página principal.
                  </p>
                </div>

                {(visualSectionDraft.bgColor ||
                  visualSectionDraft.bgColorEnd ||
                  visualSectionDraft.borderColor ||
                  visualSectionDraft.titleColor ||
                  visualSectionDraft.iconColor ||
                  visualSectionDraft.actionColor) && (
                  <button
                    type="button"
                    onClick={() => {
                      setVisualSectionDraft({});
                      setHasUnsavedChanges(true);
                      showToast('Colores del contenedor restaurados (falta Guardar)');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Restaurar bloque</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                <ColorAlphaPicker
                  compact
                  label="Fondo contenedor"
                  value={visualSectionDraft.bgColor}
                  defaultHex="#FFFFFF"
                  onChange={(c) => updateVisualSectionStyle({ bgColor: c })}
                />
                <div className="space-y-1">
                  <ColorAlphaPicker
                    compact
                    label="Fondo 2 (degradado)"
                    value={visualSectionDraft.bgColorEnd}
                    defaultHex="#F0F9FF"
                    onChange={(c) => updateVisualSectionStyle({ bgColorEnd: c })}
                  />
                  {visualSectionDraft.bgColorEnd && (
                    <button
                      type="button"
                      onClick={() =>
                        updateVisualSectionStyle({ bgColorEnd: undefined })
                      }
                      className="text-[10px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      Usar color sólido
                    </button>
                  )}
                </div>
                <ColorAlphaPicker
                  compact
                  label="Borde contenedor"
                  value={visualSectionDraft.borderColor}
                  defaultHex="#E0F2FE"
                  onChange={(c) => updateVisualSectionStyle({ borderColor: c })}
                />
                <ColorAlphaPicker
                  compact
                  label="Título de sección"
                  value={visualSectionDraft.titleColor}
                  defaultHex="#0F172A"
                  onChange={(c) => updateVisualSectionStyle({ titleColor: c })}
                />
                <ColorAlphaPicker
                  compact
                  label="Color del ícono"
                  value={visualSectionDraft.iconColor}
                  defaultHex="#0EA5E9"
                  onChange={(c) => updateVisualSectionStyle({ iconColor: c })}
                />
                <ColorAlphaPicker
                  compact
                  label='Enlace "Ver todas"'
                  value={visualSectionDraft.actionColor}
                  defaultHex="#0284C7"
                  onChange={(c) => updateVisualSectionStyle({ actionColor: c })}
                />
              </div>
            </div>
          </section>

          {/* Columna Derecha: Edición de Textos, Estilo El Pirata CBA y Previa Expandida */}
          <section className="xl:col-span-6 min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Palette className="w-4 h-4 text-[#EA580C]" />
                  <span>Textos y Estilo · Identidad El Pirata CBA</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Personalizá el título, destacado comercial y color de superficie.
                </p>
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold">
                <span className="text-slate-600 dark:text-slate-300">
                  {currentVisualCard.enabled ? 'Visible' : 'Oculta'}
                </span>
                <input
                  type="checkbox"
                  checked={currentVisualCard.enabled}
                  onChange={(e) =>
                    updateVisualCard({ enabled: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#0EA5E9]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                  Título de la categoría en el banner
                </span>
                <input
                  type="text"
                  value={currentVisualCard.title}
                  onChange={(e) => updateVisualCard({ title: e.target.value })}
                  placeholder={activeCategory.label}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                  Etiqueta superior (ej. HASTA)
                </span>
                <input
                  type="text"
                  value={currentVisualCard.eyebrow}
                  onChange={(e) => updateVisualCard({ eyebrow: e.target.value })}
                  placeholder="HASTA"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                  Destacado promo (ej. 40% OFF)
                </span>
                <input
                  type="text"
                  value={currentVisualCard.promoText}
                  onChange={(e) =>
                    updateVisualCard({ promoText: e.target.value })
                  }
                  placeholder="35% OFF"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                  Bajada / subtítulo (visible en vista expandida)
                </span>
                <input
                  type="text"
                  value={currentVisualCard.subtitle}
                  onChange={(e) =>
                    updateVisualCard({ subtitle: e.target.value })
                  }
                  placeholder="Stock directo Córdoba"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                />
              </label>

              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <BadgeColorControl
                  label="Color de % OFF / destacado promo"
                  value={currentVisualCard.promoColor}
                  presets={OFFER_BADGE_COLOR_PRESETS}
                  previewText={currentVisualCard.promoText || '35% OFF'}
                  previewMode="pill"
                  defaultHexHint="#16A34A"
                  onChange={(next) =>
                    updateVisualCard({ promoColor: sanitizeHexColor(next) || '' })
                  }
                  applyAllLabel="Aplicar a todas"
                  onApplyAll={() =>
                    handleApplyVisualColorsToAll(
                      'promoColor',
                      currentVisualCard.promoColor
                    )
                  }
                />
                <BadgeColorControl
                  label="Color de bajada / envío"
                  value={currentVisualCard.subtitleColor}
                  presets={FREE_SHIPPING_COLOR_PRESETS}
                  previewText={currentVisualCard.subtitle || 'Envío gratis'}
                  previewMode="text"
                  defaultHexHint="#0284C7"
                  onChange={(next) =>
                    updateVisualCard({
                      subtitleColor: sanitizeHexColor(next) || '',
                    })
                  }
                  applyAllLabel="Aplicar a todas"
                  onApplyAll={() =>
                    handleApplyVisualColorsToAll(
                      'subtitleColor',
                      currentVisualCard.subtitleColor
                    )
                  }
                />
              </div>
            </div>

            {/* Paleta visual de tarjetas */}
            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Tema de tarjeta El Pirata CBA
                </span>
                <button
                  type="button"
                  onClick={handleApplyVisualThemeToAll}
                  className="text-[11px] font-bold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer"
                >
                  Aplicar tema a todas
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CATEGORY_VISUAL_CARD_THEMES.map((themeOpt) => {
                  const isActive = currentVisualCard.theme === themeOpt.id;
                  return (
                    <button
                      key={themeOpt.id}
                      type="button"
                      onClick={() => updateVisualCard({ theme: themeOpt.id })}
                      className={`p-2 rounded-lg border text-left transition-all cursor-pointer flex items-center gap-2 ${
                        isActive
                          ? 'border-[#0EA5E9] bg-sky-50/70 dark:bg-sky-950/60 ring-1 ring-[#0EA5E9]'
                          : 'border-slate-200 dark:border-slate-700 hover:border-sky-300'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`w-5 h-5 rounded-md border shrink-0 ${themeOpt.swatchClass}`}
                      />
                      <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 truncate">
                        {themeOpt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Colores de fondo y borde personalizados de esta tarjeta de categoría */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Fondo y bordes de esta tarjeta (con transparencia)
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleApplyVisualSurfaceToAll}
                    className="text-[11px] font-bold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    Aplicar fondo a todas
                  </button>
                  {(currentVisualCard.bgColor ||
                    currentVisualCard.bgColorEnd ||
                    currentVisualCard.borderColor ||
                    currentVisualCard.titleColor ||
                    currentVisualCard.eyebrowColor ||
                    currentVisualCard.stripColor ||
                    currentVisualCard.metaColor) && (
                    <button
                      type="button"
                      onClick={() =>
                        updateVisualCard({
                          bgColor: undefined,
                          bgColorEnd: undefined,
                          borderColor: undefined,
                          titleColor: undefined,
                          eyebrowColor: undefined,
                          stripColor: undefined,
                          metaColor: undefined,
                        })
                      }
                      className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      Limpiar colores
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                <ColorAlphaPicker
                  compact
                  label="Fondo tarjeta"
                  value={currentVisualCard.bgColor}
                  defaultHex="#F0F9FF"
                  onChange={(c) => updateVisualCard({ bgColor: c })}
                />
                <div className="space-y-1">
                  <ColorAlphaPicker
                    compact
                    label="Fondo 2 (degradado)"
                    value={currentVisualCard.bgColorEnd}
                    defaultHex="#BAE6FD"
                    onChange={(c) => updateVisualCard({ bgColorEnd: c })}
                  />
                  {currentVisualCard.bgColorEnd && (
                    <button
                      type="button"
                      onClick={() => updateVisualCard({ bgColorEnd: undefined })}
                      className="text-[10px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      Quitar degradado
                    </button>
                  )}
                </div>
                <ColorAlphaPicker
                  compact
                  label="Borde tarjeta"
                  value={currentVisualCard.borderColor}
                  defaultHex="#BAE6FD"
                  onChange={(c) => updateVisualCard({ borderColor: c })}
                />
                <ColorAlphaPicker
                  compact
                  label="Franja inferior"
                  value={currentVisualCard.stripColor}
                  defaultHex="#0EA5E9"
                  onChange={(c) => updateVisualCard({ stripColor: c })}
                />
                <ColorAlphaPicker
                  compact
                  label="Título principal"
                  value={currentVisualCard.titleColor}
                  defaultHex="#0F172A"
                  onChange={(c) => updateVisualCard({ titleColor: c })}
                />
                <ColorAlphaPicker
                  compact
                  label="Etiqueta superior"
                  value={currentVisualCard.eyebrowColor}
                  defaultHex="#0284C7"
                  onChange={(c) => updateVisualCard({ eyebrowColor: c })}
                />
                <ColorAlphaPicker
                  compact
                  label="Texto extra (artículos / Ver)"
                  value={currentVisualCard.metaColor}
                  defaultHex="#0284C7"
                  onChange={(c) => updateVisualCard({ metaColor: c })}
                />
              </div>
            </div>

            {/* Vista Previa Expandida de la Tarjeta Individual */}
            <div className="pt-2 space-y-1.5 border-t border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                  Previa expandida (Vista completa de Categorías)
                </span>
                <button
                  type="button"
                  onClick={() => setStorefrontModalScope('visual-full')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300 text-[11px] font-bold hover:bg-sky-100 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Vista Previa en sitio</span>
                </button>
              </div>
              <CategoryVisualBannerCard
                card={currentVisualCard}
                size="expanded"
                onSelect={() => {}}
              />
            </div>
          </section>
        </div>
      )}

      {/* ================================================================
          TAB 1: CARRUSELES (SUPERIOR E INFERIOR)
         ================================================================ */}
      {activeTab === 'carousels' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
          {/* BLOQUE A: CARRUSEL 1 (SUPERIOR) */}
          <section className="min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  Carrusel Banner Superior (Carrusel 1)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {activeHeroCount}{' '}
                  {activeHeroCount === 1 ? 'slide activo' : 'slides activos'} ·{' '}
                  {heroSlides.length} en total · Auto 5s
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 max-w-full">
                <button
                  type="button"
                  onClick={() => setStorefrontModalScope('category-header')}
                  className="min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300 text-[11px] font-bold hover:bg-sky-100 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Vista Previa</span>
                </button>

                <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold">
                  <span className="text-slate-600 dark:text-slate-300">
                    {currentConfig.showHeroBanner ? 'Visible' : 'Oculto'}
                  </span>
                  <input
                    type="checkbox"
                    checked={currentConfig.showHeroBanner}
                    onChange={(e) =>
                      updateActiveConfig((prev) => ({
                        ...prev,
                        showHeroBanner: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#0EA5E9]"
                  />
                </label>
              </div>
            </div>

            {/* Carga múltiple + Video + URL */}
            <div className="space-y-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Agregar slides al Carrusel 1
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <label className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0EA5E9] hover:bg-[#0284C7] text-white text-xs font-bold cursor-pointer transition-colors whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {isUploadingHero ? 'Cargando...' : 'Subir fotos'}
                    </span>
                    <input
                      type="file"
                      accept="image/*,video/mp4,video/webm,video/quicktime,video/*"
                      multiple
                      onChange={handleHeroMultiUpload}
                      className="hidden"
                    />
                  </label>

                  <label className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 text-xs font-bold cursor-pointer transition-opacity whitespace-nowrap">
                    <Film className="w-3.5 h-3.5" />
                    <span>
                      {heroUploadProgress !== null
                        ? `Subiendo ${heroUploadProgress}%`
                        : 'Subir video'}
                    </span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime,video/*"
                      onChange={(e) => handleHeroVideoUpload(null, e)}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={handleAddBlankHeroSlide}
                    className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-white dark:bg-slate-900 text-[#0284C7] dark:text-sky-300 text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Slide texto</span>
                  </button>
                </div>
              </div>

              {heroUploadProgress !== null && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#0284C7] dark:text-sky-300">
                    <span>Subiendo video a Firebase Storage (máx. 50 MB)...</span>
                    <span className="tabular-nums">{heroUploadProgress}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full bg-[#0EA5E9] transition-all duration-200"
                      style={{ width: `${heroUploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <form onSubmit={handleAddHeroByUrl} className="space-y-2 pt-1">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <LinkIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={heroUrlInput}
                      onChange={(e) => setHeroUrlInput(e.target.value)}
                      placeholder="Pegar URL de imagen o video (Cloudinary, MP4, YouTube, Vimeo)..."
                      className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar URL</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={heroUrlKicker}
                    onChange={(e) => setHeroUrlKicker(e.target.value)}
                    placeholder="Antetítulo / Kicker opcional"
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                  />
                  <input
                    type="text"
                    value={heroUrlTitle}
                    onChange={(e) => setHeroUrlTitle(e.target.value)}
                    placeholder="Título superpuesto opcional"
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                  />
                </div>
              </form>

              {quickGalleryPool.length > 0 && (
                <div className="pt-1 space-y-1.5">
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block">
                    O agregá rápido desde tus productos/galería:
                  </span>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {quickGalleryPool.map((item, qIdx) => (
                      <button
                        key={`hero-pick-${item.label}-${qIdx}`}
                        type="button"
                        onClick={() => {
                          const newSlide: CategoryHeroSlide = {
                            id: `hero-pick-${Date.now()}-${qIdx}`,
                            kicker: '',
                            title: item.label.toUpperCase(),
                            description: '',
                            backgroundImage: item.src,
                            productId: item.productId,
                            linkUrl: item.productId
                              ? buildProductDetailHref(item.productId)
                              : undefined,
                            ctaText: item.productId ? 'Ver producto' : undefined,
                            isActive: true,
                          };
                          const next = [...heroSlides, newSlide];
                          syncHeroSlides(
                            next,
                            'Slide agregado al Carrusel Banner Superior'
                          );
                          setPreviewHeroIdx(next.length - 1);
                        }}
                        title={`Agregar "${item.label}" al Carrusel Superior`}
                        className="w-11 h-8 rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden bg-white shrink-0 hover:border-[#0EA5E9] cursor-pointer"
                      >
                        <img
                          src={item.src}
                          alt={item.label}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Lista de slides del Carrusel 1 */}
            <div className="space-y-3">
              {heroSlides.map((slide, idx) => {
                const isActive = slide.isActive !== false;
                const parsedThumbVideo = parseVideoSource(slide.videoUrl);
                const isVideoSlide =
                  Boolean(parsedThumbVideo) &&
                  (slide.mediaMode === 'video' ||
                    (slide.mediaMode !== 'image' &&
                      Boolean(slide.videoUrl?.trim())));

                return (
                  <div
                    key={slide.id || idx}
                    className={`rounded-xl border p-3 space-y-3 transition-colors ${
                      idx === safeHeroIdx
                        ? 'border-[#0EA5E9] bg-sky-50/30 dark:bg-sky-950/20'
                        : isActive
                        ? 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                        : 'border-slate-200/70 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 opacity-65'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => setPreviewHeroIdx(idx)}
                        title="Ver este slide en la vista previa"
                        className="relative w-24 h-16 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-900 shrink-0 cursor-pointer"
                      >
                        {isVideoSlide ? (
                          <CategorySlideVideoThumb
                            videoUrl={slide.videoUrl}
                            posterUrl={slide.backgroundImage}
                            alt={slide.title || `Slide ${idx + 1}`}
                          />
                        ) : slide.backgroundImage ? (
                          <img
                            src={slide.backgroundImage}
                            alt={slide.title || `Slide ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400">
                            <ImageIcon className="w-5 h-5" />
                          </div>
                        )}
                        <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] font-bold tabular-nums">
                          #{idx + 1}
                        </span>
                      </button>

                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewHeroIdx(idx)}
                            className="text-xs font-bold text-slate-900 dark:text-white truncate text-left cursor-pointer hover:text-[#0EA5E9]"
                          >
                            {slide.title?.trim() || `Slide sin título #${idx + 1}`}
                          </button>

                          <div className="flex flex-wrap items-center gap-1 max-w-full">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveHeroSlide(idx, -1)}
                              aria-label="Mover slide arriba"
                              title="Subir orden"
                              className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === heroSlides.length - 1}
                              onClick={() => handleMoveHeroSlide(idx, 1)}
                              aria-label="Mover slide abajo"
                              title="Bajar orden"
                              className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = heroSlides.map((s, i) =>
                                  i === idx ? { ...s, isActive: !isActive } : s
                                );
                                syncHeroSlides(
                                  next,
                                  !isActive
                                    ? 'Slide activado en Carrusel Superior'
                                    : 'Slide ocultado en Carrusel Superior'
                                );
                              }}
                              aria-label={
                                isActive ? 'Ocultar slide' : 'Activar slide'
                              }
                              title={isActive ? 'Ocultar slide' : 'Mostrar slide'}
                              className={`p-1.5 rounded-md border cursor-pointer ${
                                isActive
                                  ? 'border-sky-200 dark:border-sky-800 text-[#0284C7] dark:text-sky-400 bg-sky-50/70 dark:bg-sky-950/40'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-400'
                              }`}
                            >
                              {isActive ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5" />
                              )}
                            </button>
                            {heroSlides.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveHeroSlide(idx)}
                                aria-label="Eliminar slide"
                                title="Eliminar slide"
                                className="p-1.5 rounded-md border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Modo Imagen / Video */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px]">
                            <button
                              type="button"
                              onClick={() => {
                                const next = heroSlides.map((s, i) =>
                                  i === idx
                                    ? { ...s, mediaMode: 'image' as const }
                                    : s
                                );
                                syncHeroSlides(next);
                              }}
                              className={`px-2 py-1 rounded-md font-semibold inline-flex items-center gap-1 cursor-pointer ${
                                slide.mediaMode !== 'video'
                                  ? 'bg-white dark:bg-slate-700 text-[#0284C7] dark:text-sky-300 shadow-2xs'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              <ImageIcon className="w-3 h-3" />
                              <span>Imagen</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = heroSlides.map((s, i) =>
                                  i === idx
                                    ? { ...s, mediaMode: 'video' as const }
                                    : s
                                );
                                syncHeroSlides(next);
                              }}
                              className={`px-2 py-1 rounded-md font-semibold inline-flex items-center gap-1 cursor-pointer ${
                                slide.mediaMode === 'video'
                                  ? 'bg-white dark:bg-slate-700 text-[#0284C7] dark:text-sky-300 shadow-2xs'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              <Film className="w-3 h-3" />
                              <span>Video</span>
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={slide.backgroundImage}
                            onChange={(e) => {
                              const next = heroSlides.map((s, i) =>
                                i === idx
                                  ? { ...s, backgroundImage: e.target.value }
                                  : s
                              );
                              syncHeroSlides(next);
                            }}
                            placeholder="URL de imagen / portada..."
                            className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                          />
                          <label className="px-2.5 py-1.5 rounded-md border border-sky-200 dark:border-slate-700 bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300 text-[11px] font-semibold cursor-pointer hover:bg-sky-100 whitespace-nowrap">
                            Cambiar foto
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleReplaceHeroSlideImage(idx, e)}
                              className="hidden"
                            />
                          </label>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={
                              slide.videoUrl?.startsWith('data:video/') ||
                              slide.videoUrl?.startsWith('blob:')
                                ? ''
                                : slide.videoUrl || ''
                            }
                            onChange={(e) => {
                              const nextUrl = e.target.value;
                              const next = heroSlides.map((s, i) =>
                                i === idx
                                  ? {
                                      ...s,
                                      videoUrl: nextUrl,
                                      mediaMode: nextUrl.trim()
                                        ? ('video' as const)
                                        : ('image' as const),
                                    }
                                  : s
                              );
                              syncHeroSlides(next);
                              if (nextUrl.trim()) setPreviewHeroIdx(idx);
                            }}
                            placeholder={
                              slide.videoUrl?.startsWith('data:video/') ||
                              slide.videoUrl?.startsWith('blob:')
                                ? 'Video local listo (pegá otra URL para reemplazar)'
                                : 'URL de video (MP4, WebM, YouTube, Vimeo)...'
                            }
                            className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                          />
                          {(slide.videoUrl?.startsWith('data:video/') ||
                            slide.videoUrl?.startsWith('blob:')) && (
                            <span className="px-2 py-1 rounded bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-[10px] font-semibold text-[#0284C7] dark:text-sky-300 whitespace-nowrap">
                              Video local listo
                            </span>
                          )}
                          <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-semibold cursor-pointer hover:border-sky-300 whitespace-nowrap">
                            <Film className="w-3 h-3 text-[#0EA5E9]" />
                            <span>
                              {slide.videoUrl ? 'Cambiar video' : 'Subir video'}
                            </span>
                            <input
                              type="file"
                              accept="video/mp4,video/webm,video/quicktime,video/*"
                              onChange={(e) => handleHeroVideoUpload(idx, e)}
                              className="hidden"
                            />
                          </label>
                          {slide.videoUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = heroSlides.map((s, i) =>
                                  i === idx
                                    ? {
                                        ...s,
                                        videoUrl: '',
                                        mediaMode: 'image' as const,
                                      }
                                    : s
                                );
                                syncHeroSlides(next, 'Video quitado del slide');
                              }}
                              title="Quitar video y usar imagen"
                              className="p-1.5 rounded-md border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <input
                        type="text"
                        value={slide.kicker}
                        onChange={(e) => {
                          const next = heroSlides.map((s, i) =>
                            i === idx ? { ...s, kicker: e.target.value } : s
                          );
                          syncHeroSlides(next);
                        }}
                        placeholder="Etiqueta superior / Kicker (opcional)"
                        className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                      />
                      <input
                        type="text"
                        value={slide.title}
                        onChange={(e) => {
                          const next = heroSlides.map((s, i) =>
                            i === idx ? { ...s, title: e.target.value } : s
                          );
                          syncHeroSlides(next);
                        }}
                        placeholder="Título principal superpuesto (opcional)"
                        className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                      />
                      <input
                        type="text"
                        value={slide.description}
                        onChange={(e) => {
                          const next = heroSlides.map((s, i) =>
                            i === idx
                              ? { ...s, description: e.target.value }
                              : s
                          );
                          syncHeroSlides(next);
                        }}
                        placeholder="Subtítulo / Descripción superpuesta (opcional)"
                        className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                      />
                      <input
                        type="text"
                        value={slide.extra || ''}
                        onChange={(e) => {
                          const next = heroSlides.map((s, i) =>
                            i === idx ? { ...s, extra: e.target.value } : s
                          );
                          syncHeroSlides(next);
                        }}
                        placeholder="Texto extra / Envío gratis (opcional)"
                        className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                      />
                    </div>

                    {/* Destino al hacer clic en este slide del Carrusel 1 */}
                    <div className="p-2.5 rounded-lg border border-sky-200/80 dark:border-sky-900/50 bg-sky-50/45 dark:bg-sky-950/20 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                          Producto al hacer clic
                        </label>
                        <select
                          value={slide.productId || ''}
                          onChange={(e) => {
                            const nextProdId = e.target.value || undefined;
                            const isAutoOrEmpty =
                              !slide.linkUrl?.trim() ||
                              Boolean(extractProductIdFromLink(slide.linkUrl));
                            const next = heroSlides.map((s, i) =>
                              i === idx
                                ? {
                                    ...s,
                                    productId: nextProdId,
                                    linkUrl: isAutoOrEmpty
                                      ? nextProdId
                                        ? buildProductDetailHref(nextProdId)
                                        : undefined
                                      : s.linkUrl,
                                    ctaText:
                                      nextProdId && !s.ctaText?.trim()
                                        ? 'Ver producto'
                                        : s.ctaText,
                                  }
                                : s
                            );
                            syncHeroSlides(next);
                          }}
                          className="w-full px-2 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white cursor-pointer"
                        >
                          <option value="">Detectar por foto / Enlace manual</option>
                          {categoryProducts.map((p) => (
                            <option key={p.id} value={p.id}>
                              ★ {p.title.slice(0, 38)}
                            </option>
                          ))}
                          {products
                            .filter((p) => !categoryProducts.some((cp) => cp.id === p.id))
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.title.slice(0, 40)}
                              </option>
                            ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                          Enlace dinámico
                        </label>
                        <input
                          type="text"
                          value={slide.linkUrl || ''}
                          onChange={(e) => {
                            const next = heroSlides.map((s, i) =>
                              i === idx ? { ...s, linkUrl: e.target.value } : s
                            );
                            syncHeroSlides(next);
                          }}
                          placeholder={
                            slide.productId
                              ? buildProductDetailHref(slide.productId)
                              : '?productId=..., #ofertas o URL'
                          }
                          className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                          Texto botón CTA (opcional)
                        </label>
                        <input
                          type="text"
                          value={slide.ctaText || ''}
                          onChange={(e) => {
                            const next = heroSlides.map((s, i) =>
                              i === idx ? { ...s, ctaText: e.target.value } : s
                            );
                            syncHeroSlides(next);
                          }}
                          placeholder="Ver producto"
                          className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          <Palette className="w-3 h-3 text-[#0EA5E9]" />
                          <span>Colores de texto de este slide (con transparencia)</span>
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          {heroSlides.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = heroSlides.map((s) => ({
                                  ...s,
                                  titleColor: slide.titleColor,
                                  kickerColor: slide.kickerColor,
                                  descriptionColor: slide.descriptionColor,
                                  extraColor: slide.extraColor,
                                }));
                                syncHeroSlides(
                                  next,
                                  'Colores de texto aplicados a todo el Carrusel Superior'
                                );
                              }}
                              className="text-[10px] font-bold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer"
                            >
                              Aplicar al carrusel
                            </button>
                          )}
                          {(slide.titleColor ||
                            slide.kickerColor ||
                            slide.descriptionColor ||
                            slide.extraColor) && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = heroSlides.map((s, i) =>
                                  i === idx
                                    ? {
                                        ...s,
                                        titleColor: undefined,
                                        kickerColor: undefined,
                                        descriptionColor: undefined,
                                        extraColor: undefined,
                                      }
                                    : s
                                );
                                syncHeroSlides(next);
                              }}
                              className="text-[10px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                            >
                              Limpiar
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                        <ColorAlphaPicker
                          compact
                          label="Título principal"
                          value={slide.titleColor}
                          defaultHex="#FFFFFF"
                          onChange={(c) => {
                            const next = heroSlides.map((s, i) =>
                              i === idx ? { ...s, titleColor: c } : s
                            );
                            syncHeroSlides(next);
                          }}
                        />
                        <ColorAlphaPicker
                          compact
                          label="Etiqueta superior"
                          value={slide.kickerColor}
                          defaultHex="#38BDF8"
                          onChange={(c) => {
                            const next = heroSlides.map((s, i) =>
                              i === idx ? { ...s, kickerColor: c } : s
                            );
                            syncHeroSlides(next);
                          }}
                        />
                        <ColorAlphaPicker
                          compact
                          label="Subtítulo"
                          value={slide.descriptionColor}
                          defaultHex="#E2E8F0"
                          onChange={(c) => {
                            const next = heroSlides.map((s, i) =>
                              i === idx ? { ...s, descriptionColor: c } : s
                            );
                            syncHeroSlides(next);
                          }}
                        />
                        <ColorAlphaPicker
                          compact
                          label="Extra / Envío gratis"
                          value={slide.extraColor}
                          defaultHex="#38BDF8"
                          onChange={(c) => {
                            const next = heroSlides.map((s, i) =>
                              i === idx ? { ...s, extraColor: c } : s
                            );
                            syncHeroSlides(next);
                          }}
                        />
                      </div>

                      <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-slate-700 dark:text-slate-200 text-[11px]">
                            Color de fondo de este slide (con transparencia)
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            {heroSlides.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = heroSlides.map((s) => ({
                                    ...s,
                                    bgColor: slide.bgColor,
                                    bgColorEnd: slide.bgColorEnd,
                                  }));
                                  syncHeroSlides(
                                    next,
                                    'Fondo aplicado a todos los slides del Carrusel 1'
                                  );
                                }}
                                className="text-[10px] font-semibold text-[#0284C7] hover:underline cursor-pointer"
                              >
                                Aplicar al carrusel
                              </button>
                            )}
                            {(slide.bgColor || slide.bgColorEnd) && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = heroSlides.map((s, i) =>
                                    i === idx
                                      ? { ...s, bgColor: undefined, bgColorEnd: undefined }
                                      : s
                                  );
                                  syncHeroSlides(next);
                                }}
                                className="text-[10px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                              >
                                Limpiar fondo
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <ColorAlphaPicker
                            compact
                            label="Fondo principal"
                            value={slide.bgColor}
                            defaultHex="#0F172A"
                            onChange={(c) => {
                              const next = heroSlides.map((s, i) =>
                                i === idx ? { ...s, bgColor: c } : s
                              );
                              syncHeroSlides(next);
                            }}
                          />
                          <ColorAlphaPicker
                            compact
                            label="Fondo 2 (degradado)"
                            value={slide.bgColorEnd}
                            defaultHex="#1E293B"
                            onChange={(c) => {
                              const next = heroSlides.map((s, i) =>
                                i === idx ? { ...s, bgColorEnd: c } : s
                              );
                              syncHeroSlides(next);
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* BLOQUE B: CARRUSEL 2 (FLOTANTE INFERIOR) */}
          <section className="min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  Carrusel Banner Flotante (Carrusel 2)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {activeFloatingCount}{' '}
                  {activeFloatingCount === 1 ? 'slide activo' : 'slides activos'}{' '}
                  · {floatingSlides.length} en total · Auto 5s
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 max-w-full">
                <button
                  type="button"
                  onClick={() => setStorefrontModalScope('category-header')}
                  className="min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300 text-[11px] font-bold hover:bg-sky-100 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Vista Previa</span>
                </button>

                <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold">
                  <span className="text-slate-600 dark:text-slate-300">
                    {currentConfig.showFloatingCarousel !== false
                      ? 'Visible'
                      : 'Oculto'}
                  </span>
                  <input
                    type="checkbox"
                    checked={currentConfig.showFloatingCarousel !== false}
                    onChange={(e) =>
                      updateActiveConfig((prev) => ({
                        ...prev,
                        showFloatingCarousel: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#0EA5E9]"
                  />
                </label>
              </div>
            </div>

            <div className="space-y-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Agregar fotos o videos al Carrusel 2
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <label className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold cursor-pointer transition-colors whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {isUploadingFloating ? 'Cargando...' : 'Subir fotos'}
                    </span>
                    <input
                      type="file"
                      accept="image/*,video/mp4,video/webm,video/quicktime,video/*"
                      multiple
                      onChange={handleFloatingMultiUpload}
                      className="hidden"
                    />
                  </label>

                  <label className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 text-xs font-bold cursor-pointer transition-opacity whitespace-nowrap">
                    <Film className="w-3.5 h-3.5" />
                    <span>
                      {floatingUploadProgress !== null
                        ? `Subiendo ${floatingUploadProgress}%`
                        : 'Subir video'}
                    </span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime,video/*"
                      onChange={(e) => handleFloatingVideoUpload(null, e)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {floatingUploadProgress !== null && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#0284C7] dark:text-sky-300">
                    <span>Subiendo video a Firebase Storage (máx. 50 MB)...</span>
                    <span className="tabular-nums">{floatingUploadProgress}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full bg-[#0EA5E9] transition-all duration-200"
                      style={{ width: `${floatingUploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <form onSubmit={handleAddFloatingByUrl} className="space-y-2 pt-1">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <LinkIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={floatingUrlInput}
                      onChange={(e) => setFloatingUrlInput(e.target.value)}
                      placeholder="Pegar URL de imagen o video (Cloudinary, MP4, YouTube, Vimeo)..."
                      className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar URL</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={floatingUrlCaption}
                    onChange={(e) => setFloatingUrlCaption(e.target.value)}
                    placeholder="Subtítulo / Etiqueta opcional"
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                  />
                  <input
                    type="text"
                    value={floatingUrlTitle}
                    onChange={(e) => setFloatingUrlTitle(e.target.value)}
                    placeholder="Título superpuesto opcional"
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                  />
                </div>
              </form>

              {quickGalleryPool.length > 0 && (
                <div className="pt-1 space-y-1.5">
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block">
                    O agregá rápido desde tus productos/galería:
                  </span>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {quickGalleryPool.map((item, qIdx) => (
                      <button
                        key={`float-pick-${item.label}-${qIdx}`}
                        type="button"
                        onClick={() => {
                          const newSlide: CategoryFloatingSlide = {
                            id: `float-pick-${Date.now()}-${qIdx}`,
                            image: item.src,
                            title: item.label,
                            caption: 'Destacado',
                            productId: item.productId,
                            linkUrl: item.productId
                              ? buildProductDetailHref(item.productId)
                              : undefined,
                            isCustomUpload: false,
                            isActive: true,
                          };
                          const next = [...floatingSlides, newSlide];
                          syncFloatingSlides(
                            next,
                            'Imagen agregada al Carrusel Flotante'
                          );
                          setPreviewFloatingIdx(next.length - 1);
                        }}
                        title={`Agregar "${item.label}" al Carrusel Flotante`}
                        className="w-11 h-8 rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden bg-white shrink-0 hover:border-[#0EA5E9] cursor-pointer"
                      >
                        <img
                          src={item.src}
                          alt={item.label}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {floatingSlides.length === 0 ? (
              <div className="py-8 px-4 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
                No hay imágenes en el Carrusel Flotante. Subí fotos o agregá una URL arriba.
              </div>
            ) : (
              <div className="space-y-3">
                {floatingSlides.map((slide, idx) => {
                  const isActive = slide.isActive !== false;
                  const parsedThumbVideo = parseVideoSource(slide.videoUrl);
                  const isVideoSlide =
                    Boolean(parsedThumbVideo) &&
                    (slide.mediaMode === 'video' ||
                      (slide.mediaMode !== 'image' &&
                        Boolean(slide.videoUrl?.trim())));

                  return (
                    <div
                      key={slide.id || idx}
                      className={`rounded-xl border p-3 space-y-3 transition-colors ${
                        idx === safeFloatingIdx
                          ? 'border-[#0EA5E9] bg-sky-50/30 dark:bg-sky-950/20'
                          : isActive
                          ? 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                          : 'border-slate-200/70 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 opacity-65'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => setPreviewFloatingIdx(idx)}
                          title="Ver este slide en la vista previa"
                          className="relative w-24 h-16 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-900 shrink-0 cursor-pointer"
                        >
                          {isVideoSlide ? (
                            <CategorySlideVideoThumb
                              videoUrl={slide.videoUrl}
                              posterUrl={slide.image}
                              alt={slide.title || `Slide flotante ${idx + 1}`}
                            />
                          ) : slide.image ? (
                            <img
                              src={slide.image}
                              alt={slide.title || `Slide flotante ${idx + 1}`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                              <ImageIcon className="w-5 h-5" />
                            </div>
                          )}
                          <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] font-bold tabular-nums">
                            #{idx + 1}
                          </span>
                        </button>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setPreviewFloatingIdx(idx)}
                              className="text-xs font-bold text-slate-900 dark:text-white truncate text-left cursor-pointer hover:text-[#0EA5E9]"
                            >
                              {slide.title?.trim() ||
                                `Slide flotante #${idx + 1}`}
                            </button>

                            <div className="flex flex-wrap items-center gap-1 max-w-full">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveFloatingSlide(idx, -1)}
                                aria-label="Mover imagen arriba"
                                title="Subir orden"
                                className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === floatingSlides.length - 1}
                                onClick={() => handleMoveFloatingSlide(idx, 1)}
                                aria-label="Mover imagen abajo"
                                title="Bajar orden"
                                className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const next = floatingSlides.map((s, i) =>
                                    i === idx
                                      ? { ...s, isActive: !isActive }
                                      : s
                                  );
                                  syncFloatingSlides(
                                    next,
                                    !isActive
                                      ? 'Slide activado en Carrusel Flotante'
                                      : 'Slide ocultado en Carrusel Flotante'
                                  );
                                }}
                                aria-label={
                                  isActive ? 'Ocultar slide' : 'Activar slide'
                                }
                                title={
                                  isActive ? 'Ocultar slide' : 'Mostrar slide'
                                }
                                className={`p-1.5 rounded-md border cursor-pointer ${
                                  isActive
                                    ? 'border-sky-200 dark:border-sky-800 text-[#0284C7] dark:text-sky-400 bg-sky-50/70 dark:bg-sky-950/40'
                                    : 'border-slate-200 dark:border-slate-700 text-slate-400'
                                }`}
                              >
                                {isActive ? (
                                  <Eye className="w-3.5 h-3.5" />
                                ) : (
                                  <EyeOff className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveFloatingSlide(idx)}
                                aria-label="Eliminar slide"
                                title="Eliminar slide"
                                className="p-1.5 rounded-md border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Modo Imagen / Video */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px]">
                              <button
                                type="button"
                                onClick={() => {
                                  const next = floatingSlides.map((s, i) =>
                                    i === idx
                                      ? { ...s, mediaMode: 'image' as const }
                                      : s
                                  );
                                  syncFloatingSlides(next);
                                  setPreviewFloatingIdx(idx);
                                }}
                                className={`px-2 py-1 rounded-md font-semibold inline-flex items-center gap-1 cursor-pointer ${
                                  slide.mediaMode !== 'video'
                                    ? 'bg-white dark:bg-slate-700 text-[#0284C7] dark:text-sky-300 shadow-2xs'
                                    : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                <ImageIcon className="w-3 h-3" />
                                <span>Imagen</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const next = floatingSlides.map((s, i) =>
                                    i === idx
                                      ? { ...s, mediaMode: 'video' as const }
                                      : s
                                  );
                                  syncFloatingSlides(next);
                                  setPreviewFloatingIdx(idx);
                                }}
                                className={`px-2 py-1 rounded-md font-semibold inline-flex items-center gap-1 cursor-pointer ${
                                  slide.mediaMode === 'video'
                                    ? 'bg-white dark:bg-slate-700 text-[#0284C7] dark:text-sky-300 shadow-2xs'
                                    : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                <Film className="w-3 h-3" />
                                <span>Video</span>
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={slide.image}
                              onChange={(e) => {
                                const next = floatingSlides.map((s, i) =>
                                  i === idx
                                    ? { ...s, image: e.target.value }
                                    : s
                                );
                                syncFloatingSlides(next);
                              }}
                              placeholder="URL de imagen / portada..."
                              className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                            />
                            <label className="px-2.5 py-1.5 rounded-md border border-sky-200 dark:border-slate-700 bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300 text-[11px] font-semibold cursor-pointer hover:bg-sky-100 whitespace-nowrap">
                              Cambiar foto
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                  handleReplaceFloatingImage(idx, e)
                                }
                                className="hidden"
                              />
                            </label>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={
                                slide.videoUrl?.startsWith('data:video/') ||
                                slide.videoUrl?.startsWith('blob:')
                                  ? ''
                                  : slide.videoUrl || ''
                              }
                              onChange={(e) => {
                                const nextUrl = e.target.value;
                                const next = floatingSlides.map((s, i) =>
                                  i === idx
                                    ? {
                                        ...s,
                                        videoUrl: nextUrl,
                                        mediaMode: nextUrl.trim()
                                          ? ('video' as const)
                                          : ('image' as const),
                                      }
                                    : s
                                );
                                syncFloatingSlides(next);
                                if (nextUrl.trim()) setPreviewFloatingIdx(idx);
                              }}
                              placeholder={
                                slide.videoUrl?.startsWith('data:video/') ||
                                slide.videoUrl?.startsWith('blob:')
                                  ? 'Video local listo (pegá otra URL para reemplazar)'
                                  : 'URL de video (MP4, WebM, YouTube, Vimeo)...'
                              }
                              className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                            />
                            {(slide.videoUrl?.startsWith('data:video/') ||
                              slide.videoUrl?.startsWith('blob:')) && (
                              <span className="px-2 py-1 rounded bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-[10px] font-semibold text-[#0284C7] dark:text-sky-300 whitespace-nowrap">
                                Video local listo
                              </span>
                            )}
                            <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-semibold cursor-pointer hover:border-sky-300 whitespace-nowrap">
                              <Film className="w-3 h-3 text-[#0EA5E9]" />
                              <span>
                                {slide.videoUrl ? 'Cambiar video' : 'Subir video'}
                              </span>
                              <input
                                type="file"
                                accept="video/mp4,video/webm,video/quicktime,video/*"
                                onChange={(e) =>
                                  handleFloatingVideoUpload(idx, e)
                                }
                                className="hidden"
                              />
                            </label>
                            {slide.videoUrl && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = floatingSlides.map((s, i) =>
                                    i === idx
                                      ? {
                                          ...s,
                                          videoUrl: '',
                                          mediaMode: 'image' as const,
                                        }
                                      : s
                                  );
                                  syncFloatingSlides(
                                    next,
                                    'Video quitado del Carrusel Flotante'
                                  );
                                }}
                                title="Quitar video y volver a usar imagen"
                                className="p-1.5 rounded-md border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <input
                          type="text"
                          value={slide.title || ''}
                          onChange={(e) => {
                            const next = floatingSlides.map((s, i) =>
                              i === idx ? { ...s, title: e.target.value } : s
                            );
                            syncFloatingSlides(next);
                          }}
                          placeholder="Título principal (opcional)"
                          className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                        />
                        <input
                          type="text"
                          value={slide.caption || ''}
                          onChange={(e) => {
                            const next = floatingSlides.map((s, i) =>
                              i === idx ? { ...s, caption: e.target.value } : s
                            );
                            syncFloatingSlides(next);
                          }}
                          placeholder="Etiqueta / Subtítulo (opcional)"
                          className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                        />
                        <input
                          type="text"
                          value={slide.extra || ''}
                          onChange={(e) => {
                            const next = floatingSlides.map((s, i) =>
                              i === idx ? { ...s, extra: e.target.value } : s
                            );
                            syncFloatingSlides(next);
                          }}
                          placeholder="Texto extra / Envío gratis (opcional)"
                          className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                        />
                      </div>

                      {/* Destino al hacer clic en este slide del Carrusel Flotante */}
                      <div className="p-2.5 rounded-lg border border-sky-200/80 dark:border-sky-900/50 bg-sky-50/45 dark:bg-sky-950/20 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                            Producto al hacer clic
                          </label>
                          <select
                            value={slide.productId || ''}
                            onChange={(e) => {
                              const nextProdId = e.target.value || undefined;
                              const isAutoOrEmpty =
                                !slide.linkUrl?.trim() ||
                                Boolean(extractProductIdFromLink(slide.linkUrl));
                              const next = floatingSlides.map((s, i) =>
                                i === idx
                                  ? {
                                      ...s,
                                      productId: nextProdId,
                                      linkUrl: isAutoOrEmpty
                                        ? nextProdId
                                          ? buildProductDetailHref(nextProdId)
                                          : undefined
                                        : s.linkUrl,
                                    }
                                  : s
                              );
                              syncFloatingSlides(next);
                            }}
                            className="w-full px-2 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white cursor-pointer"
                          >
                            <option value="">Detectar por foto / Enlace manual</option>
                            {categoryProducts.map((p) => (
                              <option key={p.id} value={p.id}>
                                ★ {p.title.slice(0, 38)}
                              </option>
                            ))}
                            {products
                              .filter((p) => !categoryProducts.some((cp) => cp.id === p.id))
                              .map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.title.slice(0, 40)}
                                </option>
                              ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                            Enlace dinámico
                          </label>
                          <input
                            type="text"
                            value={slide.linkUrl || ''}
                            onChange={(e) => {
                              const next = floatingSlides.map((s, i) =>
                                i === idx ? { ...s, linkUrl: e.target.value } : s
                              );
                              syncFloatingSlides(next);
                            }}
                            placeholder={
                              slide.productId
                                ? buildProductDetailHref(slide.productId)
                                : '?productId=..., #ofertas o URL'
                            }
                            className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                          />
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <Palette className="w-3 h-3 text-[#0EA5E9]" />
                            <span>Colores de texto de este slide (con transparencia)</span>
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            {floatingSlides.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = floatingSlides.map((s) => ({
                                    ...s,
                                    titleColor: slide.titleColor,
                                    captionColor: slide.captionColor,
                                    extraColor: slide.extraColor,
                                  }));
                                  syncFloatingSlides(
                                    next,
                                    'Colores de texto aplicados a todo el Carrusel Flotante'
                                  );
                                }}
                                className="text-[10px] font-bold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer"
                              >
                                Aplicar al carrusel
                              </button>
                            )}
                            {(slide.titleColor ||
                              slide.captionColor ||
                              slide.extraColor) && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = floatingSlides.map((s, i) =>
                                    i === idx
                                      ? {
                                          ...s,
                                          titleColor: undefined,
                                          captionColor: undefined,
                                          extraColor: undefined,
                                        }
                                      : s
                                  );
                                  syncFloatingSlides(next);
                                }}
                                className="text-[10px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                              >
                                Limpiar
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <ColorAlphaPicker
                            compact
                            label="Título principal"
                            value={slide.titleColor}
                            defaultHex="#FFFFFF"
                            onChange={(c) => {
                              const next = floatingSlides.map((s, i) =>
                                i === idx ? { ...s, titleColor: c } : s
                              );
                              syncFloatingSlides(next);
                            }}
                          />
                          <ColorAlphaPicker
                            compact
                            label="Etiqueta / Subtítulo"
                            value={slide.captionColor}
                            defaultHex="#7DD3FC"
                            onChange={(c) => {
                              const next = floatingSlides.map((s, i) =>
                                i === idx ? { ...s, captionColor: c } : s
                              );
                              syncFloatingSlides(next);
                            }}
                          />
                          <ColorAlphaPicker
                            compact
                            label="Extra / Envío gratis"
                            value={slide.extraColor}
                            defaultHex="#38BDF8"
                            onChange={(c) => {
                              const next = floatingSlides.map((s, i) =>
                                i === idx ? { ...s, extraColor: c } : s
                              );
                              syncFloatingSlides(next);
                            }}
                          />
                        </div>

                        <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-slate-700 dark:text-slate-200 text-[11px]">
                              Color de fondo de este slide (con transparencia)
                            </span>
                            <div className="flex flex-wrap items-center gap-2">
                              {floatingSlides.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = floatingSlides.map((s) => ({
                                      ...s,
                                      bgColor: slide.bgColor,
                                      bgColorEnd: slide.bgColorEnd,
                                    }));
                                    syncFloatingSlides(
                                      next,
                                      'Fondo aplicado a todos los slides del Carrusel 2'
                                    );
                                  }}
                                  className="text-[10px] font-semibold text-[#0284C7] hover:underline cursor-pointer"
                                >
                                  Aplicar al carrusel
                                </button>
                              )}
                              {(slide.bgColor || slide.bgColorEnd) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = floatingSlides.map((s, i) =>
                                      i === idx
                                        ? {
                                            ...s,
                                            bgColor: undefined,
                                            bgColorEnd: undefined,
                                          }
                                        : s
                                    );
                                    syncFloatingSlides(next);
                                  }}
                                  className="text-[10px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                                >
                                  Limpiar fondo
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <ColorAlphaPicker
                              compact
                              label="Fondo principal"
                              value={slide.bgColor}
                              defaultHex="#0F172A"
                              onChange={(c) => {
                                const next = floatingSlides.map((s, i) =>
                                  i === idx ? { ...s, bgColor: c } : s
                                );
                                syncFloatingSlides(next);
                              }}
                            />
                            <ColorAlphaPicker
                              compact
                              label="Fondo 2 (degradado)"
                              value={slide.bgColorEnd}
                              defaultHex="#1E293B"
                              onChange={(c) => {
                                const next = floatingSlides.map((s, i) =>
                                  i === idx ? { ...s, bgColorEnd: c } : s
                                );
                                syncFloatingSlides(next);
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================================================================
          TAB 2: FILA DE PRECATEGORÍAS
         ================================================================ */}
      {activeTab === 'precategories' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Ajustes de la Fila */}
          <div className="xl:col-span-4 min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                <Network className="w-4 h-4 text-[#0EA5E9]" />
                <span>Ajustes de la fila</span>
              </span>
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                <span className="text-slate-500 dark:text-slate-400">
                  {currentConfig.showSubcategories ? 'Visible' : 'Oculta'}
                </span>
                <input
                  type="checkbox"
                  checked={currentConfig.showSubcategories}
                  onChange={(e) =>
                    updateActiveConfig((prev) => ({
                      ...prev,
                      showSubcategories: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-[#0EA5E9]"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Título superior de la fila
              </label>
              <input
                type="text"
                value={currentConfig.subcategoriesTitle}
                onChange={(e) =>
                  updateActiveConfig((prev) => ({
                    ...prev,
                    subcategoriesTitle: e.target.value,
                  }))
                }
                placeholder="Ej: ¿Qué categoría buscás?"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#0EA5E9]"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Subtítulo de contexto
                </label>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={currentConfig.showCategorySubtitle}
                    onChange={(e) =>
                      updateActiveConfig((prev) => ({
                        ...prev,
                        showCategorySubtitle: e.target.checked,
                      }))
                    }
                    className="w-3.5 h-3.5 accent-[#0EA5E9]"
                  />
                  <span>Mostrar</span>
                </label>
              </div>
              <input
                type="text"
                value={currentConfig.subcategoriesSubtitle}
                onChange={(e) =>
                  updateActiveConfig((prev) => ({
                    ...prev,
                    subcategoriesSubtitle: e.target.value,
                  }))
                }
                placeholder={`Ej: en ${activeCategory.label}`}
                disabled={!currentConfig.showCategorySubtitle}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white disabled:opacity-50 focus:outline-hidden focus:ring-2 focus:ring-[#0EA5E9]"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Forma de las miniaturas
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {CATEGORY_SUB_SHAPES.map((shape) => {
                  const active =
                    (currentConfig.styleConfig?.subItemShape ||
                      DEFAULT_CATEGORY_STYLE_CONFIG.subItemShape) === shape.id;
                  return (
                    <button
                      key={shape.id}
                      type="button"
                      onClick={() =>
                        updateStyleConfig({ subItemShape: shape.id })
                      }
                      className={`py-2 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors truncate ${
                        active
                          ? 'border-[#0EA5E9] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-sky-300'
                      }`}
                    >
                      {shape.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              <ColorAlphaPicker
                compact
                label="Fondo círculo"
                value={currentConfig.styleConfig.itemCircleBg}
                defaultHex="#F1F5F9"
                onChange={(next) => updateStyleConfig({ itemCircleBg: next })}
              />
              <ColorAlphaPicker
                compact
                label="Borde normal"
                value={currentConfig.styleConfig.itemBorderColor}
                defaultHex="#E2E8F0"
                onChange={(next) => updateStyleConfig({ itemBorderColor: next })}
              />
              <ColorAlphaPicker
                compact
                label="Borde activo"
                value={currentConfig.styleConfig.itemActiveBorderColor}
                defaultHex="#0EA5E9"
                onChange={(next) =>
                  updateStyleConfig({
                    itemActiveBorderColor: next,
                    itemHoverBorderColor: next,
                    itemActiveTitleColor: next,
                  })
                }
              />
            </div>

            {/* Colores y fondo de la fila de precategorías */}
            {(() => {
              const rowBgMode: CategoryCarouselBgMode =
                currentConfig.styleConfig.carouselTransparent ||
                currentConfig.styleConfig.carouselBgMode === 'transparent'
                  ? 'transparent'
                  : currentConfig.styleConfig.carouselBgMode || 'solid';
              const rowBgEnd =
                currentConfig.styleConfig.carouselBgColorEnd || '#E0F2FE';
              const rowBgDir: CategoryCarouselBgDirection =
                currentConfig.styleConfig.carouselBgDirection || 'to right';

              return (
                <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                    Fondo de la fila de precategorías
                  </span>

                  {/* Modo de fondo: Sólido / Degradado / Transparente */}
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'solid', label: 'Sólido' },
                        { id: 'gradient', label: 'Degradado' },
                        { id: 'transparent', label: 'Sin fondo' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          updateStyleConfig({
                            carouselBgMode: m.id,
                            carouselTransparent: m.id === 'transparent',
                          })
                        }
                        aria-pressed={rowBgMode === m.id}
                        className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                          rowBgMode === m.id
                            ? 'border-[#0EA5E9] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-sky-300'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {/* Paletas rápidas para el fondo de la fila */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 block">
                      Colores rápidos
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {PRECATEGORY_ROW_BG_PRESETS.map((preset) => {
                        const isSelectedPreset =
                          rowBgMode === preset.mode &&
                          currentConfig.styleConfig.carouselBgColor.toLowerCase() ===
                            preset.bgColor.toLowerCase() &&
                          (preset.mode !== 'gradient' ||
                            rowBgEnd.toLowerCase() ===
                              preset.bgColorEnd.toLowerCase());
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() =>
                              updateStyleConfig({
                                carouselBgMode: preset.mode,
                                carouselTransparent: false,
                                carouselBgColor: preset.bgColor,
                                carouselBgColorEnd: preset.bgColorEnd,
                                carouselBgDirection: preset.direction,
                                carouselBorderColor: preset.borderColor,
                                itemTitleColor: preset.itemTitleColor,
                                itemActiveTitleColor: preset.itemActiveTitleColor,
                                itemActiveBorderColor: preset.itemActiveBorderColor,
                                itemHoverBorderColor: preset.itemActiveBorderColor,
                              })
                            }
                            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-[10.5px] font-semibold cursor-pointer transition-all ${
                              isSelectedPreset
                                ? 'border-[#0EA5E9] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300 ring-1 ring-[#0EA5E9]'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-sky-300'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-slate-600 shrink-0"
                              style={{
                                background:
                                  preset.mode === 'gradient'
                                    ? `linear-gradient(${preset.direction}, ${preset.bgColor}, ${preset.bgColorEnd})`
                                    : preset.bgColor,
                              }}
                            />
                            <span>{preset.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Selectores de color personalizados */}
                  {rowBgMode !== 'transparent' && (
                    <div
                      className={`grid ${
                        rowBgMode === 'gradient'
                          ? 'grid-cols-1 sm:grid-cols-3'
                          : 'grid-cols-1 sm:grid-cols-2'
                      } gap-2`}
                    >
                      <ColorAlphaPicker
                        compact
                        label={rowBgMode === 'gradient' ? 'Color 1' : 'Color fondo'}
                        value={currentConfig.styleConfig.carouselBgColor}
                        defaultHex="#FFFFFF"
                        onChange={(next) =>
                          updateStyleConfig({
                            carouselBgColor: next,
                            carouselTransparent: false,
                          })
                        }
                      />

                      {rowBgMode === 'gradient' && (
                        <ColorAlphaPicker
                          compact
                          label="Color 2"
                          value={rowBgEnd}
                          defaultHex="#E0F2FE"
                          onChange={(next) =>
                            updateStyleConfig({
                              carouselBgColorEnd: next,
                              carouselBgMode: 'gradient',
                              carouselTransparent: false,
                            })
                          }
                        />
                      )}

                      <ColorAlphaPicker
                        compact
                        label="Borde fila"
                        value={currentConfig.styleConfig.carouselBorderColor}
                        defaultHex="#E2E8F0"
                        onChange={(next) =>
                          updateStyleConfig({
                            carouselBorderColor: next,
                          })
                        }
                      />
                    </div>
                  )}

                  {rowBgMode === 'gradient' && (
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'to right', label: 'Horizontal →' },
                          { id: 'to bottom', label: 'Vertical ↓' },
                          { id: '135deg', label: 'Diagonal ↘' },
                        ] as const
                      ).map((dirOpt) => (
                        <button
                          key={dirOpt.id}
                          type="button"
                          onClick={() =>
                            updateStyleConfig({
                              carouselBgDirection: dirOpt.id,
                            })
                          }
                          className={`py-1 px-2 rounded-md border text-[10px] font-semibold cursor-pointer transition-colors ${
                            rowBgDir === dirOpt.id
                              ? 'border-[#0EA5E9] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {dirOpt.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Colores de texto de la fila */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <ColorAlphaPicker
                      compact
                      label="Texto etiqueta"
                      value={currentConfig.styleConfig.itemTitleColor}
                      defaultHex="#1E293B"
                      onChange={(next) => updateStyleConfig({ itemTitleColor: next })}
                    />
                    <ColorAlphaPicker
                      compact
                      label="Texto activo"
                      value={currentConfig.styleConfig.itemActiveTitleColor}
                      defaultHex="#0284C7"
                      onChange={(next) =>
                        updateStyleConfig({ itemActiveTitleColor: next })
                      }
                    />
                  </div>

                  {/* Texturas piratas y modernas sobre la fila de precategorías */}
                  {(() => {
                    const activeTexture = normalizeCategoryCarouselTexture(
                      currentConfig.styleConfig.carouselTexture
                    );
                    const activeTextureMeta =
                      PRECATEGORY_ALL_TEXTURES.find(
                        (t) => t.id === activeTexture
                      ) || PRECATEGORY_ALL_TEXTURES[0];
                    const activeTextureOpacity =
                      typeof currentConfig.styleConfig.carouselTextureOpacity ===
                        'number' &&
                      Number.isFinite(
                        currentConfig.styleConfig.carouselTextureOpacity
                      )
                        ? Math.max(
                            0,
                            Math.min(
                              100,
                              Math.round(
                                currentConfig.styleConfig.carouselTextureOpacity
                              )
                            )
                          )
                        : activeTextureMeta.defaultOpacity;
                    const rowPreviewBg =
                      rowBgMode === 'transparent'
                        ? undefined
                        : rowBgMode === 'gradient'
                          ? `linear-gradient(${rowBgDir}, ${currentConfig.styleConfig.carouselBgColor}, ${rowBgEnd})`
                          : currentConfig.styleConfig.carouselBgColor;

                    const visibleTextures = PRECATEGORY_ALL_TEXTURES.filter(
                      (t) =>
                        textureGroupFilter === 'all'
                          ? true
                          : t.id === 'none' || t.group === textureGroupFilter
                    );

                    return (
                      <div className="space-y-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Texturas (20 Marmolado + 8 Piratas + 30 Modernas)
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={handleApplyPirateTextureToAll}
                              className="text-[10.5px] font-bold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer"
                            >
                              Aplicar a todas
                            </button>
                            {activeTexture !== 'none' && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateStyleConfig({
                                    carouselTexture: 'none',
                                    carouselTextureColor: undefined,
                                  })
                                }
                                className="text-[10.5px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                              >
                                Quitar
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1">
                          {PRECATEGORY_TEXTURE_GROUPS.map((grp) => {
                            const isGrpActive = textureGroupFilter === grp.id;
                            return (
                              <button
                                key={grp.id}
                                type="button"
                                onClick={() => setTextureGroupFilter(grp.id)}
                                className={`px-2 py-1 rounded-md border text-[10px] font-semibold cursor-pointer transition-colors ${
                                  isGrpActive
                                    ? 'border-[#0EA5E9] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-sky-300'
                                }`}
                              >
                                {grp.label}
                              </button>
                            );
                          })}
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 max-h-[268px] overflow-y-auto pr-0.5">
                          {visibleTextures.map((tex) => {
                            const isSelected = activeTexture === tex.id;
                            const swatchPattern =
                              tex.id === 'none'
                                ? undefined
                                : buildPirateTextureStyle({
                                    texture: tex.id,
                                    color:
                                      isSelected &&
                                      currentConfig.styleConfig
                                        .carouselTextureColor
                                        ? currentConfig.styleConfig
                                            .carouselTextureColor
                                        : undefined,
                                    opacityPct:
                                      tex.group === 'marmolado' ? 100 : 92,
                                    bgHex:
                                      currentConfig.styleConfig.carouselBgColor,
                                    isTransparentBg: rowBgMode === 'transparent',
                                  });
                            return (
                              <button
                                key={tex.id}
                                type="button"
                                title={tex.description}
                                aria-pressed={isSelected}
                                onClick={() => {
                                  const isSwitchingToMarble = tex.group === 'marmolado';
                                  const wasLowOpacity =
                                    typeof currentConfig.styleConfig
                                      .carouselTextureOpacity !== 'number' ||
                                    currentConfig.styleConfig
                                      .carouselTextureOpacity < 95;
                                  updateStyleConfig({
                                    carouselTexture: tex.id,
                                    carouselTextureColor: isSwitchingToMarble
                                      ? undefined
                                      : currentConfig.styleConfig
                                          .carouselTextureColor,
                                    carouselTextureOpacity:
                                      tex.id === 'none'
                                        ? currentConfig.styleConfig
                                            .carouselTextureOpacity
                                        : activeTexture === 'none' ||
                                            (isSwitchingToMarble &&
                                              (activeTextureMeta.group !==
                                                'marmolado' ||
                                                wasLowOpacity))
                                          ? tex.defaultOpacity
                                          : currentConfig.styleConfig
                                              .carouselTextureOpacity,
                                  });
                                }}
                                className={`group flex flex-col items-stretch rounded-lg border overflow-hidden text-left transition-all cursor-pointer ${
                                  isSelected
                                    ? 'border-[#0EA5E9] ring-1 ring-[#0EA5E9] bg-sky-50/70 dark:bg-sky-950/60'
                                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-sky-300'
                                }`}
                              >
                                <div
                                  className="relative h-10 w-full border-b border-slate-200/70 dark:border-slate-700/70 overflow-hidden bg-slate-50 dark:bg-slate-800"
                                  style={
                                    rowPreviewBg
                                      ? { background: rowPreviewBg }
                                      : undefined
                                  }
                                >
                                  {swatchPattern ? (
                                    <>
                                      <span
                                        aria-hidden="true"
                                        className="absolute inset-0 pointer-events-none"
                                        style={swatchPattern}
                                      />
                                      {tex.group === 'marmolado' && (
                                        <span
                                          aria-hidden="true"
                                          className="absolute inset-0 pointer-events-none"
                                          style={buildMarbleBevelOverlayStyle(
                                            tex.id,
                                            isSelected
                                              ? currentConfig.styleConfig
                                                  .carouselTextureColor
                                              : undefined
                                          )}
                                        />
                                      )}
                                    </>
                                  ) : (
                                    <span className="absolute inset-0 flex items-center justify-center text-[9px] font-semibold text-slate-400">
                                      Liso
                                    </span>
                                  )}
                                </div>
                                <span
                                  className={`px-1.5 py-1 text-[10px] font-semibold truncate ${
                                    isSelected
                                      ? 'text-[#0284C7] dark:text-sky-300'
                                      : 'text-slate-700 dark:text-slate-300'
                                  }`}
                                >
                                  {tex.label}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {activeTexture !== 'none' && (
                          <div className="space-y-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60">
                            <div className="space-y-1">
                              <ColorAlphaPicker
                                compact
                                label="Color de la textura"
                                value={
                                  currentConfig.styleConfig.carouselTextureColor
                                }
                                defaultHex={activeTextureMeta.defaultLightColor}
                                onChange={(next) =>
                                  updateStyleConfig({
                                    carouselTextureColor: next,
                                  })
                                }
                              />
                              {currentConfig.styleConfig.carouselTextureColor && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateStyleConfig({
                                      carouselTextureColor: undefined,
                                    })
                                  }
                                  className="text-[10px] font-semibold text-slate-500 hover:text-[#0284C7] cursor-pointer"
                                >
                                  Usar color automático según el fondo
                                </button>
                              )}
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <span className="text-[10.5px] font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                                Intensidad ({activeTextureOpacity}%)
                              </span>
                              <input
                                type="range"
                                min={5}
                                max={100}
                                step={5}
                                value={activeTextureOpacity}
                                aria-label="Intensidad de textura pirata"
                                onChange={(e) =>
                                  updateStyleConfig({
                                    carouselTextureOpacity: Number(
                                      e.target.value
                                    ),
                                  })
                                }
                                className="w-32 accent-[#0EA5E9] cursor-pointer"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              );
            })()}
          </div>

          {/* Lista CRUD de Precategorías */}
          <div className="xl:col-span-8 min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Elementos de la fila ({currentConfig.subcategories.length})
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Cada círculo puede mostrar una foto o un icono claro y filtrar productos por palabra clave o etiqueta.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStorefrontModalScope('category-header')}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300 hover:bg-sky-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Vista Previa</span>
                </button>

                <button
                  type="button"
                  onClick={handleAutoGenerateSubcategories}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-sky-200 dark:border-slate-700 bg-sky-50/70 dark:bg-slate-800 text-[#0284C7] dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Auto-generar</span>
                </button>

                <button
                  type="button"
                  onClick={handleAddSubcategory}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#EA580C] hover:bg-[#C2410C] text-white shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar precategoría</span>
                </button>
              </div>
            </div>

            {currentConfig.subcategories.length === 0 ? (
              <div className="py-10 text-center space-y-3 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Esta categoría no tiene precategorías circulares configuradas.
                </p>
                <button
                  type="button"
                  onClick={handleAddSubcategory}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-[#0EA5E9] text-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Crear la primera precategoría</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {currentConfig.subcategories.map((sub, idx) => {
                  const isExpanded = expandedSubId === sub.id;
                  const isVisible = sub.isActive !== false;
                  const matchedProductsCount = categoryProducts.filter((p) =>
                    productMatchesSubcategory(p, sub)
                  ).length;
                  const circleImage = sub.preferIcon ? undefined : sub.image;

                  return (
                    <div
                      key={sub.id}
                      className={`rounded-xl border transition-all ${
                        isVisible
                          ? 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50'
                          : 'border-slate-200/60 dark:border-slate-800 bg-slate-50/20 dark:bg-slate-900/40 opacity-70'
                      }`}
                    >
                      <div className="p-3 flex flex-wrap items-center justify-between gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSubId(isExpanded ? null : sub.id)
                          }
                          className="min-w-0 flex-1 flex items-center gap-3 text-left cursor-pointer"
                        >
                          <div className="w-12 h-12 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-hidden shrink-0">
                            {circleImage ? (
                              <img
                                src={circleImage}
                                alt={sub.label}
                                className="w-full h-full object-contain p-1.5 bg-white"
                              />
                            ) : (
                              renderSubcategoryIcon(
                                sub.iconKey,
                                false,
                                'w-5 h-5 text-slate-600 dark:text-slate-300'
                              )
                            )}
                          </div>

                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                                {sub.label || 'Sin nombre'}
                              </span>
                              {!isVisible && (
                                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                  · Oculta
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 flex-wrap text-[11px]">
                              <span
                                className={`font-semibold tabular-nums ${
                                  matchedProductsCount > 0
                                    ? 'text-[#0284C7] dark:text-sky-400'
                                    : 'text-amber-600 dark:text-amber-400'
                                }`}
                              >
                                Coinciden: {matchedProductsCount}{' '}
                                {matchedProductsCount === 1
                                  ? 'producto'
                                  : 'productos'}
                              </span>
                              <span className="text-slate-400">·</span>
                              <span className="text-slate-500 dark:text-slate-400">
                                {sub.preferIcon ? 'Modo icono' : 'Modo foto/auto'}
                              </span>
                            </div>
                          </div>
                        </button>

                        <div className="flex flex-wrap items-center gap-1 max-w-full">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveSubcategory(idx, -1)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                            title="Mover arriba"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={
                              idx === currentConfig.subcategories.length - 1
                            }
                            onClick={() => handleMoveSubcategory(idx, 1)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                            title="Mover abajo"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateSubcategory(sub.id, {
                                isActive: !isVisible,
                              })
                            }
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              isVisible
                                ? 'text-[#0284C7] dark:text-sky-400 hover:bg-sky-100 dark:hover:bg-sky-950/60'
                                : 'text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                            title={
                              isVisible ? 'Ocultar círculo' : 'Mostrar círculo'
                            }
                          >
                            {isVisible ? (
                              <Eye className="w-4 h-4" />
                            ) : (
                              <EyeOff className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveSubcategory(sub.id)}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                            title="Eliminar precategoría"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSubId(isExpanded ? null : sub.id)
                            }
                            className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-[#0EA5E9] cursor-pointer ml-1"
                          >
                            {isExpanded ? 'Cerrar' : 'Editar'}
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="px-3.5 pb-4 pt-3 border-t border-slate-200 dark:border-slate-700/80 space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                                Nombre visible
                              </label>
                              <input
                                type="text"
                                value={sub.label}
                                onChange={(e) =>
                                  handleUpdateSubcategory(sub.id, {
                                    label: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#0EA5E9]"
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                                Regla de filtrado
                              </label>
                              <select
                                value={sub.filterMode || 'keywords'}
                                onChange={(e) =>
                                  handleUpdateSubcategory(sub.id, {
                                    filterMode: e.target
                                      .value as SubcategoryOption['filterMode'],
                                  })
                                }
                                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#0EA5E9]"
                              >
                                <option value="keywords">
                                  Por palabras clave
                                </option>
                                <option value="offers">
                                  Solo con descuento (% OFF)
                                </option>
                                <option value="full">Solo Stock CBA hoy</option>
                                <option value="free-shipping">
                                  Solo envío gratis
                                </option>
                                <option value="best-seller">
                                  Solo más vendidos
                                </option>
                              </select>
                            </div>
                          </div>

                          {(sub.filterMode || 'keywords') === 'keywords' && (
                            <div className="space-y-1">
                              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                                Palabras clave (separadas por coma)
                              </label>
                              <input
                                type="text"
                                value={sub.keywords.join(', ')}
                                onChange={(e) =>
                                  handleUpdateSubcategory(sub.id, {
                                    keywords: e.target.value
                                      .split(',')
                                      .map((k) => k.trim())
                                      .filter(Boolean),
                                  })
                                }
                                placeholder="Ej: smartphone, celular, 5g, dual sim"
                                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#0EA5E9]"
                              />
                            </div>
                          )}

                          <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Aspecto del círculo
                              </span>
                              <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5 text-[11px] font-semibold">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateSubcategory(sub.id, {
                                      preferIcon: false,
                                    })
                                  }
                                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                                    !sub.preferIcon
                                      ? 'bg-[#0EA5E9] text-white'
                                      : 'text-slate-600 dark:text-slate-300'
                                  }`}
                                >
                                  Foto / Producto
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateSubcategory(sub.id, {
                                      preferIcon: true,
                                    })
                                  }
                                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                                    sub.preferIcon
                                      ? 'bg-[#0EA5E9] text-white'
                                      : 'text-slate-600 dark:text-slate-300'
                                  }`}
                                >
                                  Icono fondo gris
                                </button>
                              </div>
                            </div>

                            {!sub.preferIcon && (
                              <div className="space-y-2.5 p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                                <div className="flex flex-wrap items-center gap-2">
                                  <input
                                    type="text"
                                    value={sub.image || ''}
                                    onChange={(e) =>
                                      handleUpdateSubcategory(sub.id, {
                                        image: e.target.value,
                                      })
                                    }
                                    placeholder="URL de imagen personalizada (vacío = automática)"
                                    className="flex-1 min-w-[180px] px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                                  />

                                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-slate-700 text-[#0284C7] dark:text-sky-300 text-xs font-semibold cursor-pointer hover:bg-sky-100">
                                    <Upload className="w-3.5 h-3.5" />
                                    <span>Subir foto</span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) =>
                                        handleThumbUpload(sub.id, e)
                                      }
                                    />
                                  </label>

                                  {sub.image && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleUpdateSubcategory(sub.id, {
                                          image: undefined,
                                        })
                                      }
                                      className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 cursor-pointer"
                                    >
                                      Usar auto
                                    </button>
                                  )}
                                </div>

                                {(categoryProducts.length > 0 ||
                                  uploadedImages.length > 0) && (
                                  <div className="space-y-1.5">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                                      <ImageIcon className="w-3 h-3" />
                                      <span>
                                        Elegir foto de productos o galería
                                      </span>
                                    </span>
                                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                                      {categoryProducts.map((prod) => (
                                        <button
                                          key={prod.id}
                                          type="button"
                                          onClick={() =>
                                            handleUpdateSubcategory(sub.id, {
                                              image: prod.image,
                                              preferIcon: false,
                                            })
                                          }
                                          title={prod.title}
                                          className={`w-10 h-10 rounded-full border shrink-0 overflow-hidden bg-white p-1 cursor-pointer transition-all ${
                                            sub.image === prod.image
                                              ? 'border-[#0EA5E9] ring-2 ring-[#0EA5E9]/30'
                                              : 'border-slate-200 dark:border-slate-700 hover:border-[#0EA5E9]'
                                          }`}
                                        >
                                          <img
                                            src={prod.image}
                                            alt={prod.title}
                                            className="w-full h-full object-contain"
                                          />
                                        </button>
                                      ))}
                                      {uploadedImages.slice(0, 8).map((img) => (
                                        <button
                                          key={img.id}
                                          type="button"
                                          onClick={() =>
                                            handleUpdateSubcategory(sub.id, {
                                              image: img.dataUrl,
                                              preferIcon: false,
                                            })
                                          }
                                          title={img.name}
                                          className={`w-10 h-10 rounded-full border shrink-0 overflow-hidden bg-white p-1 cursor-pointer transition-all ${
                                            sub.image === img.dataUrl
                                              ? 'border-[#0EA5E9] ring-2 ring-[#0EA5E9]/30'
                                              : 'border-slate-200 dark:border-slate-700 hover:border-[#0EA5E9]'
                                          }`}
                                        >
                                          <img
                                            src={img.dataUrl}
                                            alt={img.name}
                                            className="w-full h-full object-contain"
                                          />
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}

                            <div className="space-y-1.5">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                                Icono de respaldo / modo icono
                              </span>
                              <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5">
                                {SUBCATEGORY_ICON_OPTIONS.map((iconOpt) => {
                                  const selected = sub.iconKey === iconOpt.key;
                                  return (
                                    <button
                                      key={iconOpt.key}
                                      type="button"
                                      onClick={() =>
                                        handleUpdateSubcategory(sub.id, {
                                          iconKey:
                                            iconOpt.key as SubcategoryIconKey,
                                        })
                                      }
                                      title={iconOpt.label}
                                      className={`p-2 rounded-lg border flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                                        selected
                                          ? 'border-[#0EA5E9] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-sky-300'
                                      }`}
                                    >
                                      {renderSubcategoryIcon(
                                        iconOpt.key,
                                        selected,
                                        'w-4 h-4'
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================
          TAB 3: DISEÑO Y FILTROS
         ================================================================ */}
      {activeTab === 'design' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Estilos: Fondos, Bordes y Tipografía */}
          <div className="xl:col-span-7 min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Palette className="w-4 h-4 text-[#0EA5E9] shrink-0" />
                <span>Estilos, Bordes y Tipografía</span>
              </h3>

              <div className="flex flex-wrap items-center gap-2.5 max-w-full">
                <button
                  type="button"
                  onClick={() => setStorefrontModalScope('category-header')}
                  className="min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300 text-[11px] font-bold hover:bg-sky-100 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Vista Previa</span>
                </button>

                <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold">
                  <span className="text-slate-600 dark:text-slate-300">
                    {currentConfig.enabled ? 'Encabezado activo' : 'Oculto'}
                  </span>
                  <input
                    type="checkbox"
                    checked={currentConfig.enabled}
                    onChange={(e) =>
                      updateActiveConfig((prev) => ({
                        ...prev,
                        enabled: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#0EA5E9] rounded-xs"
                  />
                </label>
              </div>
            </div>

            {/* Estilos de Diseño */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Estilos de Diseño (Capa Superior)
                </span>
                <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                  Estructura y degradado
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CATEGORY_HERO_DESIGN_STYLES.map((designOpt) => {
                  const isActiveDesign =
                    currentConfig.styleConfig.heroDesignStyle === designOpt.id;
                  const scrimHex = currentConfig.styleConfig.bannerScrimColor;
                  return (
                    <button
                      key={designOpt.id}
                      type="button"
                      onClick={() =>
                        updateStyleConfig({ heroDesignStyle: designOpt.id })
                      }
                      title={designOpt.description}
                      className={`p-2 rounded-lg border text-left space-y-1.5 transition-all cursor-pointer ${
                        isActiveDesign
                          ? 'border-[#0EA5E9] bg-sky-50/70 dark:bg-sky-950/50 text-[#0284C7] dark:text-sky-300 ring-1 ring-[#0EA5E9]'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-sky-300'
                      }`}
                    >
                      <div className="w-full h-5 rounded-xs overflow-hidden relative bg-slate-200 dark:bg-slate-700 border border-slate-300/60 dark:border-slate-600/60">
                        {designOpt.id === 'curved-split' && (
                          <div
                            className="absolute inset-0"
                            style={{
                              background: `radial-gradient(ellipse 68% 140% at 15% 50%, ${scrimHex} 68%, transparent 72%)`,
                            }}
                          />
                        )}
                        {designOpt.id === 'linear-fade' && (
                          <div
                            className="absolute inset-0"
                            style={{
                              background: `linear-gradient(90deg, ${scrimHex} 10%, transparent 92%)`,
                            }}
                          />
                        )}
                        {designOpt.id === 'angled-diagonal' && (
                          <div
                            className="absolute inset-0"
                            style={{
                              background: scrimHex,
                              clipPath:
                                'polygon(0 0, 62% 0, 44% 100%, 0 100%)',
                            }}
                          />
                        )}
                        {designOpt.id === 'bottom-vignette' && (
                          <div
                            className="absolute inset-0"
                            style={{
                              background: `linear-gradient(0deg, ${scrimHex} 10%, transparent 95%)`,
                            }}
                          />
                        )}
                        {designOpt.id === 'full-tint' && (
                          <div
                            className="absolute inset-0 opacity-75"
                            style={{ backgroundColor: scrimHex }}
                          />
                        )}
                      </div>
                      <span className="block text-[11px] font-semibold truncate">
                        {designOpt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Opacidad */}
            <div className="p-3 rounded-lg border border-sky-100 dark:border-slate-700 bg-sky-50/40 dark:bg-slate-800/70 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="hero-scrim-opacity-slider"
                  className="text-xs font-bold text-slate-800 dark:text-slate-100"
                >
                  Opacidad de la capa de color
                </label>
                <span className="text-[11px] font-bold tabular-nums text-[#0284C7] dark:text-sky-300">
                  {Math.round(
                    (currentConfig.styleConfig.bannerScrimOpacity ?? 0.94) * 100
                  )}
                  %
                </span>
              </div>

              <input
                id="hero-scrim-opacity-slider"
                type="range"
                min={0}
                max={100}
                step={1}
                value={Math.round(
                  (currentConfig.styleConfig.bannerScrimOpacity ?? 0.94) * 100
                )}
                onChange={(e) =>
                  updateStyleConfig({
                    bannerScrimOpacity: Number(e.target.value) / 100,
                  })
                }
                className="w-full accent-[#0EA5E9] cursor-pointer"
              />

              <div className="flex items-center justify-between text-[10px] font-medium text-slate-500 dark:text-slate-400">
                <span>0% Transparente (revela foto)</span>
                <span>50% Mixto</span>
                <span>100% Sólido</span>
              </div>
            </div>

            {/* Paletas predefinidas */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Paletas predefinidas
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CATEGORY_STYLE_PRESETS.map((preset) => {
                  const isCurrent =
                    !currentConfig.styleConfig.carouselTransparent &&
                    currentConfig.styleConfig.bannerScrimColor.toLowerCase() ===
                      preset.styleConfig.bannerScrimColor.toLowerCase() &&
                    currentConfig.styleConfig.carouselBgColor.toLowerCase() ===
                      preset.styleConfig.carouselBgColor.toLowerCase();
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        updateStyleConfig({
                          ...preset.styleConfig,
                          heroDesignStyle:
                            currentConfig.styleConfig.heroDesignStyle,
                          bannerScrimOpacity:
                            currentConfig.styleConfig.bannerScrimOpacity,
                          bannerBorderStyle:
                            currentConfig.styleConfig.bannerBorderStyle,
                          bannerRadius: currentConfig.styleConfig.bannerRadius,
                          subItemShape: currentConfig.styleConfig.subItemShape,
                          carouselTexture:
                            currentConfig.styleConfig.carouselTexture,
                          carouselTextureColor:
                            currentConfig.styleConfig.carouselTextureColor,
                          carouselTextureOpacity:
                            currentConfig.styleConfig.carouselTextureOpacity,
                        })
                      }
                      className={`p-2 rounded-lg border text-left flex items-center gap-2 text-[11px] transition-all cursor-pointer ${
                        isCurrent
                          ? 'border-[#0EA5E9] bg-sky-50/70 dark:bg-sky-950/50 font-bold text-[#0284C7] dark:text-sky-300 ring-1 ring-[#0EA5E9]'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-sky-300'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-slate-300 shrink-0"
                        style={{ backgroundColor: preset.swatchBg }}
                      />
                      <span className="truncate">{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Colores de Banner y Fondo de Subcategorías */}
            <div className="space-y-2.5 pt-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Fondo y Bordes del Banner
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                <ColorAlphaPicker
                  label="Fondo Banner"
                  value={currentConfig.styleConfig.bannerScrimColor}
                  defaultHex="#231915"
                  onChange={(next) =>
                    updateStyleConfig({
                      bannerScrimColor: next,
                      bannerBgColor: next,
                    })
                  }
                />

                <ColorAlphaPicker
                  label="Borde Banner"
                  value={currentConfig.styleConfig.bannerBorderColor}
                  defaultHex="#334155"
                  onChange={(next) =>
                    updateStyleConfig({ bannerBorderColor: next })
                  }
                />

                <div className="col-span-2 flex flex-col gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      Fondo de fila de precategorías
                    </span>

                    <div className="flex items-center gap-1">
                      {(
                        [
                          { id: 'solid', label: 'Sólido' },
                          { id: 'gradient', label: 'Degradado' },
                          { id: 'transparent', label: 'Transparente' },
                        ] as const
                      ).map((m) => {
                        const activeMode =
                          currentConfig.styleConfig.carouselTransparent ||
                          currentConfig.styleConfig.carouselBgMode === 'transparent'
                            ? 'transparent'
                            : currentConfig.styleConfig.carouselBgMode || 'solid';
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() =>
                              updateStyleConfig({
                                carouselBgMode: m.id,
                                carouselTransparent: m.id === 'transparent',
                              })
                            }
                            aria-pressed={activeMode === m.id}
                            className={`px-2 py-1 rounded-md border text-[10.5px] font-semibold transition-all cursor-pointer ${
                              activeMode === m.id
                                ? 'bg-sky-50 dark:bg-sky-950/70 border-[#0EA5E9] text-[#0284C7] dark:text-sky-300 shadow-2xs'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-300'
                            }`}
                          >
                            {m.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {!(
                    currentConfig.styleConfig.carouselTransparent ||
                    currentConfig.styleConfig.carouselBgMode === 'transparent'
                  ) && (
                    <div
                      className={`grid ${
                        currentConfig.styleConfig.carouselBgMode === 'gradient'
                          ? 'grid-cols-1 sm:grid-cols-3'
                          : 'grid-cols-1 sm:grid-cols-2'
                      } gap-2`}
                    >
                      <ColorAlphaPicker
                        compact
                        label={
                          currentConfig.styleConfig.carouselBgMode === 'gradient'
                            ? 'Color 1'
                            : 'Color'
                        }
                        value={currentConfig.styleConfig.carouselBgColor}
                        defaultHex="#FFFFFF"
                        onChange={(next) =>
                          updateStyleConfig({
                            carouselBgColor: next,
                            carouselTransparent: false,
                          })
                        }
                      />

                      {currentConfig.styleConfig.carouselBgMode === 'gradient' && (
                        <ColorAlphaPicker
                          compact
                          label="Color 2"
                          value={
                            currentConfig.styleConfig.carouselBgColorEnd ||
                            '#E0F2FE'
                          }
                          defaultHex="#E0F2FE"
                          onChange={(next) =>
                            updateStyleConfig({
                              carouselBgColorEnd: next,
                              carouselBgMode: 'gradient',
                              carouselTransparent: false,
                            })
                          }
                        />
                      )}

                      <ColorAlphaPicker
                        compact
                        label="Borde"
                        value={currentConfig.styleConfig.carouselBorderColor}
                        defaultHex="#E2E8F0"
                        onChange={(next) =>
                          updateStyleConfig({
                            carouselBorderColor: next,
                          })
                        }
                      />
                    </div>
                  )}

                  <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-700/70 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10.5px] font-semibold text-slate-600 dark:text-slate-300">
                        Textura de la fila (Marmolado, Piratas y Modernas)
                      </span>
                      <button
                        type="button"
                        onClick={handleApplyPirateTextureToAll}
                        className="text-[10px] font-bold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer"
                      >
                        Aplicar a todas
                      </button>
                    </div>
                    <select
                      value={normalizeCategoryCarouselTexture(
                        currentConfig.styleConfig.carouselTexture
                      )}
                      onChange={(e) => {
                        const nextId = normalizeCategoryCarouselTexture(
                          e.target.value
                        ) as CategoryCarouselTexture;
                        const meta = PRECATEGORY_ALL_TEXTURES.find(
                          (t) => t.id === nextId
                        );
                        const isSwitchingToMarble = meta?.group === 'marmolado';
                        const wasLowOpacity =
                          typeof currentConfig.styleConfig
                            .carouselTextureOpacity !== 'number' ||
                          currentConfig.styleConfig.carouselTextureOpacity < 95;
                        updateStyleConfig({
                          carouselTexture: nextId,
                          carouselTextureColor: isSwitchingToMarble
                            ? undefined
                            : currentConfig.styleConfig.carouselTextureColor,
                          carouselTextureOpacity:
                            nextId !== 'none' &&
                            meta &&
                            (currentConfig.styleConfig.carouselTexture === 'none' ||
                              typeof currentConfig.styleConfig
                                .carouselTextureOpacity !== 'number' ||
                              (isSwitchingToMarble && wasLowOpacity))
                              ? meta.defaultOpacity
                              : currentConfig.styleConfig
                                  .carouselTextureOpacity,
                        });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100 cursor-pointer"
                    >
                      <option value="none">Sin textura (fondo liso)</option>
                      {PRECATEGORY_TEXTURE_GROUPS.filter(
                        (g) => g.id !== 'all'
                      ).map((grp) => (
                        <optgroup key={grp.id} label={grp.label}>
                          {PRECATEGORY_PIRATE_TEXTURES.filter(
                            (t) => t.group === grp.id
                          ).map((tex) => (
                            <option key={`opt-${tex.id}`} value={tex.id}>
                              {tex.label} — {tex.description}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                  Grosor borde del banner (
                  {currentConfig.styleConfig.bannerBorderWidth}px)
                </span>
                <input
                  type="range"
                  min={0}
                  max={6}
                  step={1}
                  value={currentConfig.styleConfig.bannerBorderWidth}
                  onChange={(e) =>
                    updateStyleConfig({
                      bannerBorderWidth: Number(e.target.value),
                    })
                  }
                  className="w-36 accent-[#0EA5E9]"
                />
              </div>

              <div className="space-y-1.5 pt-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                  Estilo de borde del banner ({CATEGORY_BORDER_STYLES.length})
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {CATEGORY_BORDER_STYLES.map((bOpt) => {
                    const isActiveBorder =
                      currentConfig.styleConfig.bannerBorderStyle === bOpt.id;
                    return (
                      <button
                        key={bOpt.id}
                        type="button"
                        onClick={() =>
                          updateStyleConfig({
                            bannerBorderStyle: bOpt.id,
                            bannerBorderWidth:
                              currentConfig.styleConfig.bannerBorderWidth ===
                                0 && bOpt.id !== 'solid'
                                ? 2
                                : currentConfig.styleConfig.bannerBorderWidth,
                          })
                        }
                        title={bOpt.description}
                        className={`p-2 rounded-lg border text-left transition-all cursor-pointer flex items-center gap-2 ${
                          isActiveBorder
                            ? 'border-[#0EA5E9] bg-sky-50/80 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300 ring-1 ring-[#0EA5E9]'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-sky-300'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="w-5 h-4 rounded-xs shrink-0 bg-slate-100 dark:bg-slate-800"
                          style={{
                            borderColor:
                              currentConfig.styleConfig.bannerBorderColor,
                            borderStyle:
                              bOpt.id === 'dashed' || bOpt.id === 'offset-frame'
                                ? 'dashed'
                                : bOpt.id === 'dotted'
                                ? 'dotted'
                                : bOpt.id === 'double'
                                ? 'double'
                                : 'solid',
                            borderWidth:
                              bOpt.id === 'accent-left'
                                ? '1px 0 1px 4px'
                                : bOpt.id === 'double'
                                ? '3px'
                                : '2px',
                            boxShadow:
                              bOpt.id === 'glow-ring'
                                ? `0 0 0 2px ${toColorWithOpacity(currentConfig.styleConfig.bannerBorderColor, 0.33)}`
                                : undefined,
                          }}
                        />
                        <span className="text-[11px] font-semibold truncate">
                          {bOpt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                  Esquinas del banner
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {CATEGORY_BANNER_RADII.map((rOpt) => {
                    const activeRad =
                      currentConfig.styleConfig.bannerRadius === rOpt.id;
                    return (
                      <button
                        key={rOpt.id}
                        type="button"
                        onClick={() =>
                          updateStyleConfig({ bannerRadius: rOpt.id })
                        }
                        className={`px-2 py-1.5 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors ${
                          activeRad
                            ? 'border-[#0EA5E9] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-sky-300'
                        }`}
                      >
                        {rOpt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Tipografía */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Tipografía ({CATEGORY_FONT_FAMILIES.length} estilos)
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    Escala:
                  </span>
                  <select
                    value={currentConfig.styleConfig.titleScale}
                    onChange={(e) =>
                      updateStyleConfig({
                        titleScale: e.target.value as CategoryBannerTitleScale,
                      })
                    }
                    className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-semibold text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                  >
                    {SCALE_OPTIONS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {CATEGORY_FONT_FAMILIES.map((fOpt) => {
                  const isActiveFont =
                    currentConfig.styleConfig.fontFamily === fOpt.id;
                  return (
                    <button
                      key={fOpt.id}
                      type="button"
                      onClick={() =>
                        updateStyleConfig({ fontFamily: fOpt.id })
                      }
                      className={`p-2 rounded-lg border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                        isActiveFont
                          ? 'border-[#0EA5E9] bg-sky-50/80 dark:bg-sky-950/60 ring-1 ring-[#0EA5E9]'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-sky-300'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-md flex items-center justify-center text-sm font-bold shrink-0 ${
                          isActiveFont
                            ? 'bg-[#0EA5E9] text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                        }`}
                        style={{ fontFamily: fOpt.cssFontFamily }}
                      >
                        Aa
                      </span>
                      <div className="min-w-0">
                        <span
                          className={`block text-[11px] font-bold truncate ${
                            isActiveFont
                              ? 'text-[#0284C7] dark:text-sky-300'
                              : 'text-slate-800 dark:text-slate-100'
                          }`}
                          style={{ fontFamily: fOpt.cssFontFamily }}
                        >
                          {fOpt.label}
                        </span>
                        <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {fOpt.sampleStyle}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                <ColorAlphaPicker
                  compact
                  label="Título"
                  value={currentConfig.styleConfig.titleColor}
                  defaultHex="#FFFFFF"
                  onChange={(next) => updateStyleConfig({ titleColor: next })}
                />

                <ColorAlphaPicker
                  compact
                  label="Descrip."
                  value={currentConfig.styleConfig.descriptionColor}
                  defaultHex="#E2E8F0"
                  onChange={(next) =>
                    updateStyleConfig({ descriptionColor: next })
                  }
                />

                <ColorAlphaPicker
                  compact
                  label="Kicker"
                  value={currentConfig.styleConfig.kickerColor}
                  defaultHex="#38BDF8"
                  onChange={(next) => updateStyleConfig({ kickerColor: next })}
                />
              </div>
            </div>
          </div>

          {/* Filtros de Barra & Píldoras Rápidas */}
          <div className="xl:col-span-5 min-w-0 space-y-5">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3">
              <div className="pb-2.5 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#0EA5E9]" />
                  <span>Controles de Barra Superior</span>
                </h3>
              </div>

              <div className="space-y-2 text-xs">
                <label className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/60 cursor-pointer">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    Selector &ldquo;Marca&rdquo;
                  </span>
                  <input
                    type="checkbox"
                    checked={currentConfig.showBrandFilter}
                    onChange={(e) =>
                      updateActiveConfig((prev) => ({
                        ...prev,
                        showBrandFilter: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#0EA5E9]"
                  />
                </label>

                <label className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/60 cursor-pointer">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    Botón &ldquo;Filtros&rdquo;
                  </span>
                  <input
                    type="checkbox"
                    checked={currentConfig.showFiltersButton}
                    onChange={(e) =>
                      updateActiveConfig((prev) => ({
                        ...prev,
                        showFiltersButton: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#0EA5E9]"
                  />
                </label>

                <label className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/60 cursor-pointer">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    Tira de filtros rápidos ({activeQuickCount})
                  </span>
                  <input
                    type="checkbox"
                    checked={currentConfig.showQuickFilters}
                    onChange={(e) =>
                      updateActiveConfig((prev) => ({
                        ...prev,
                        showQuickFilters: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#0EA5E9]"
                  />
                </label>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#EA580C]" />
                  <span>Píldoras de Filtro Rápido</span>
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    updateActiveConfig((prev) => ({
                      ...prev,
                      quickFilters: DEFAULT_QUICK_FILTERS.map((q) => ({ ...q })),
                    }))
                  }
                  className="text-[11px] font-semibold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer"
                >
                  Restaurar orden
                </button>
              </div>

              <div className="space-y-2">
                {currentConfig.quickFilters.map((chip, idx) => (
                  <div
                    key={chip.id}
                    className={`flex items-center gap-2 p-2 rounded-lg border transition-colors ${
                      chip.enabled
                        ? 'bg-slate-50/80 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700'
                        : 'bg-slate-50/30 dark:bg-slate-900 border-slate-200/60 dark:border-slate-800 opacity-65'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={chip.enabled}
                      onChange={(e) =>
                        updateActiveConfig((prev) => ({
                          ...prev,
                          quickFilters: prev.quickFilters.map((q) =>
                            q.id === chip.id
                              ? { ...q, enabled: e.target.checked }
                              : q
                          ),
                        }))
                      }
                      className="w-4 h-4 accent-[#0EA5E9] shrink-0"
                      aria-label={`Activar filtro ${chip.label}`}
                    />

                    <input
                      type="text"
                      value={chip.label}
                      onChange={(e) =>
                        updateActiveConfig((prev) => ({
                          ...prev,
                          quickFilters: prev.quickFilters.map((q) =>
                            q.id === chip.id
                              ? { ...q, label: e.target.value }
                              : q
                          ),
                        }))
                      }
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-[#0EA5E9]"
                    />

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveQuickFilter(idx, -1)}
                        className="p-1.5 rounded-md text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                        aria-label="Subir filtro rápido"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === currentConfig.quickFilters.length - 1}
                        onClick={() => handleMoveQuickFilter(idx, 1)}
                        className="p-1.5 rounded-md text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                        aria-label="Bajar filtro rápido"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Exact Storefront Modal Preview for Category Banners */}
      <BannerStorefrontPreviewModal
        isOpen={storefrontModalScope !== null}
        onClose={() => setStorefrontModalScope(null)}
        initialViewport={previewViewport}
        hasUnsavedChanges={hasUnsavedChanges}
        onSaveAndPublish={handleSaveAll}
        title={
          storefrontModalScope === 'visual-home'
            ? 'Vista Previa · Tarjetas Visuales de Categoría (Portada)'
            : storefrontModalScope === 'visual-full'
              ? 'Vista Previa · Catálogo Completo de Categorías Visuales'
              : `Vista Previa · Banners de Categoría "${activeCategory.label}"`
        }
        subtitle={
          storefrontModalScope === 'category-header'
            ? 'Incluye precategorías circulares, carrusel superior, carrusel flotante inferior, bordes y filtros.'
            : 'Refleja las imágenes cargadas, textos y temas aplicados antes de guardar.'
        }
        extraToolbarContent={
          storefrontModalScope === 'visual-home' || storefrontModalScope === 'visual-full' ? (
            <div className="inline-flex flex-wrap items-center gap-1 max-w-full p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 border border-slate-300/70 dark:border-slate-700 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setStorefrontModalScope('visual-home')}
                className={`px-2 py-1 rounded-md cursor-pointer transition-colors ${
                  storefrontModalScope === 'visual-home'
                    ? 'bg-white dark:bg-slate-900 text-[#0284C7] dark:text-sky-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Grilla en Inicio
              </button>
              <button
                type="button"
                onClick={() => setStorefrontModalScope('visual-full')}
                className={`px-2 py-1 rounded-md cursor-pointer transition-colors ${
                  storefrontModalScope === 'visual-full'
                    ? 'bg-white dark:bg-slate-900 text-[#0284C7] dark:text-sky-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Vista completa Categorías
              </button>
            </div>
          ) : undefined
        }
      >
        {(viewport) => {
          if (
            storefrontModalScope === 'visual-home' ||
            storefrontModalScope === 'visual-full'
          ) {
            return (
              <div className="pb-4">
                <CategoryVisualBannersView
                  mode={
                    storefrontModalScope === 'visual-home'
                      ? 'home-grid'
                      : 'full-view'
                  }
                  categories={categories}
                  products={products}
                  categoryBannersMap={draftMap}
                  sectionStyle={visualSectionDraft}
                  previewViewport={viewport}
                  onSelectCategory={() => {}}
                  onOpenFullView={() => setStorefrontModalScope('visual-full')}
                  onReturnHome={() => setStorefrontModalScope('visual-home')}
                />
              </div>
            );
          }

          if (!currentConfig.enabled) {
            return (
              <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                El encabezado visual está desactivado para{' '}
                <strong className="text-slate-800 dark:text-slate-100">
                  {activeCategory.label}
                </strong>
                . Activalo desde la pestaña &ldquo;Diseño y Filtros&rdquo; para mostrarlo en el sitio.
              </div>
            );
          }

          return (
            <div className="pb-4">
              <CategoryDetailHeader
                category={activeCategory}
                brands={previewBrands}
                subcategories={currentConfig.subcategories}
                filters={previewFilters}
                activeFiltersCount={0}
                isFilterPanelOpen={false}
                bannerConfig={currentConfig}
                products={products}
                activeSlideIndex={previewActiveHeroIdx}
                activeFloatingSlideIndex={previewActiveFloatingIdx}
                previewViewport={viewport}
                onSelectBrand={(brand) =>
                  setPreviewFilters((f) => ({ ...f, brand }))
                }
                onSelectSubcategory={(subcategory) =>
                  setPreviewFilters((f) => ({ ...f, subcategory }))
                }
                onToggleFilterPanel={() => {}}
                onUpdateFilters={setPreviewFilters}
              />
            </div>
          );
        }}
      </BannerStorefrontPreviewModal>
    </div>
  );
};
