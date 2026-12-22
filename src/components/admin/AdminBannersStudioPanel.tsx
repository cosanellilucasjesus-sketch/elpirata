import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Eye,
  Images,
  Layers,
  LayoutGrid,
  Monitor,
  Radio,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  DEFAULT_HERO_BANNER_SETTINGS,
  DEFAULT_HERO_COUNTDOWN,
  DEFAULT_HERO_SECONDARY_BANNERS,
  HERO_NO_BACKGROUND_VALUE,
  HeroBannerSettings,
  HeroBannerStyleConfig,
  HeroPromoCountdownConfig,
  HeroSecondaryBannerConfig,
  HeroSlideConfig,
  getDefaultCountdownExpirationISO,
  normalizeHeroDesignStyle,
  normalizeHeroStyleConfig,
  sanitizeHeroOverlayLayout,
  saveHeroBannerSettings,
} from '../../config/heroBannerConfig';
import {
  DEFAULT_HOME_SECTIONS_ORDER,
  DEFAULT_PIRATA_PLUS_CONFIG,
  DEFAULT_PROMO_BANNER_CONFIG,
  PirataPlusBannerConfig,
  PromoBannerGridConfig,
  PromoBannerItem,
  PromoGridBlock,
  PromoGridBlockSection,
  PromoGridBlockStyle,
  createPromoCardFromProduct,
  getPromoBlockWrapperClass,
  resolvePromoGridBlocks,
  sanitizeHomeSectionsOrder,
  sanitizePirataPlusConfig,
  savePromoBannerConfig,
  syncConfigWithBlocks,
} from '../PromoBannerGrid';
import {
  CategoryBannersMap,
  resolveCategoryBannerConfig,
} from '../../config/categoryBannerConfig';
import {
  TransferableBannerData,
  reorderArrayItem,
  toCategoryFloatingSlide,
  toCategoryHeroSlide,
  toCategorySecondary,
  toHeroSecondary,
  toHeroSlide,
  toPromoItem,
} from '../../utils/bannerTransfer';
import { BannerTransferDestination } from './BannerTransferControls';
import { HeroBanner } from '../HeroBanner';
import { BannerStorefrontPreviewModal } from './BannerStorefrontPreviewModal';
import { CategoryItem, Product, UploadedImage } from '../../types';
import { compressCategoryImageFileDetailed } from '../../utils/categoryBannerImages';
import { compressImageToWebp, formatFileBytes } from '../../utils/imageValidation';
import { uploadVideoWithSmartFallback } from '../../services/mediaStorage';
import { normalizeFlashTimerColor } from '../../utils/timerTheme';
import { sanitizeHexColor } from '../../utils/badgeColors';
import {
  BannerRedirectType,
  buildProductDetailHref,
} from '../../utils/bannerLinks';
import { sanitizeCloudinaryVideoConfig } from '../../utils/video';
import {
  BLOCK_STYLE_OPTIONS,
  BannerStudioSectionId,
  HERO_GRADIENT_PRESETS,
} from './banners/BannerStudioShared';
import { HeroMainSectionPanel } from './banners/HeroMainSectionPanel';
import { HeroGridAndSecondariesPanel } from './banners/HeroGridAndSecondariesPanel';
import { PirataPlusSectionPanel } from './banners/PirataPlusSectionPanel';
import {
  FreeCardDraftState,
  PromoBlocksSectionPanel,
} from './banners/PromoBlocksSectionPanel';
import { HomeCategoriesSectionPanel } from './banners/HomeCategoriesSectionPanel';
import type { HeroDraftUpdater, PromoDraftUpdater } from './banners/BannerStudioShared';
import {
  BannerDeviceViewport,
  BannerEditScope,
  applyHeroResolvedChange,
  applyPromoResolvedChange,
  commitHeroChangesBySaveScope,
  commitPromoChangesBySaveScope,
  copyHeroDeviceConfig,
  copyPromoDeviceConfig,
  hasHeroDeviceDifferences,
  hasHeroDevicePendingChanges,
  hasPromoDeviceDifferences,
  hasPromoDevicePendingChanges,
  resolveHeroSettingsForDevice,
  resolvePromoConfigForDevice,
  syncHeroDeviceBoth,
  syncPromoDeviceBoth,
  updateHeroSlideByScope,
} from '../../config/responsiveBannerConfig';
import { DeviceScopeSelector } from './banners/DeviceScopeSelector';
import { SaveScopeControls } from './banners/SaveScopeControls';

export type StudioTab = BannerStudioSectionId | 'hero' | 'promo';

interface AdminBannersStudioPanelProps {
  heroSettings: HeroBannerSettings;
  promoConfig: PromoBannerGridConfig;
  categoryBannersMap?: CategoryBannersMap;
  categories: CategoryItem[];
  products: Product[];
  uploadedImages: UploadedImage[];
  onSaveHeroSettings: (
    next: HeroBannerSettings,
    options?: { silent?: boolean; skipCloud?: boolean }
  ) => void;
  onSavePromoConfig: (
    next: PromoBannerGridConfig,
    options?: { silent?: boolean; skipCloud?: boolean }
  ) => void;
  onSaveCategoryBannersMap?: (
    next: CategoryBannersMap,
    silent?: boolean,
    skipCloud?: boolean
  ) => void;
  showToast: (msg: string) => void;
  embedded?: boolean;
  externalTab?: StudioTab;
  onSelectSectionTab?: (tab: BannerStudioSectionId) => void;
  onOpenCategoryBanners?: () => void;
}

const SECTION_META: Record<
  BannerStudioSectionId,
  { title: string; restoreLabel: string }
> = {
  'hero-main': {
    title: 'Banner Hero (Carrusel Principal)',
    restoreLabel: 'Restaurar Hero',
  },
  'hero-grid': {
    title: 'Cuadrícula PC 4 Bloques y Secundarios',
    restoreLabel: 'Restaurar cuadrícula',
  },
  'pirata-plus': {
    title: 'Franjas de Beneficios "pirata+" y Orden de Portada',
    restoreLabel: 'Restaurar franjas',
  },
  'promo-blocks': {
    title: 'Bloques Promocionales y Cuadrículas',
    restoreLabel: 'Restaurar bloques',
  },
  'home-categories': {
    title: 'Categorías en Portada',
    restoreLabel: 'Restaurar categorías',
  },
};

export const AdminBannersStudioPanel: React.FC<AdminBannersStudioPanelProps> = ({
  heroSettings,
  promoConfig,
  categoryBannersMap = {},
  categories,
  products,
  uploadedImages,
  onSaveHeroSettings,
  onSavePromoConfig,
  onSaveCategoryBannersMap,
  showToast,
  embedded = false,
  externalTab,
  onSelectSectionTab,
  onOpenCategoryBanners,
}) => {
  const [internalTab, setInternalTab] =
    useState<BannerStudioSectionId>('hero-main');
  const rawTab: StudioTab = externalTab ?? internalTab;
  const activeTab: BannerStudioSectionId =
    rawTab === 'hero'
      ? 'hero-main'
      : rawTab === 'promo'
        ? 'promo-blocks'
        : rawTab;
  const selectTab = (next: BannerStudioSectionId) => {
    setInternalTab(next);
    onSelectSectionTab?.(next);
  };
  const [liveSyncEnabled, setLiveSyncEnabled] = useState(false);

  // Hero Draft State
  const [heroDraft, setHeroDraft] = useState<HeroBannerSettings>(heroSettings);
  const [selectedHeroIdx, setSelectedHeroIdx] = useState(0);
  const [heroManualHours, setHeroManualHours] = useState<string>('24');

  // Promo Draft State
  const [promoDraft, setPromoDraft] = useState<PromoBannerGridConfig>(() =>
    syncConfigWithBlocks(
      resolvePromoGridBlocks(promoConfig),
      promoConfig.visualCategoriesSectionStyle,
      {
        modularInitialized: promoConfig.modularInitialized ?? true,
        showVisualCategoriesOnHome: promoConfig.showVisualCategoriesOnHome,
        pirataPlusBanner: promoConfig.pirataPlusBanner,
        homeSectionsOrder: promoConfig.homeSectionsOrder,
        desktopOverride: promoConfig.desktopOverride,
        mobileOverride: promoConfig.mobileOverride,
      }
    )
  );
  const [selectedSecondaryIdx, setSelectedSecondaryIdx] = useState(0);
  const [selectedBlockIdx, setSelectedBlockIdx] = useState(0);
  const [selectedPromoIdx, setSelectedPromoIdx] = useState(0);
  const [promoManualHours, setPromoManualHours] = useState<string>('24');
  const [activeEditorialSlot, setActiveEditorialSlot] = useState<number>(0);
  const [quickAddProductId, setQuickAddProductId] = useState<string>(
    () => products[0]?.id || ''
  );
  const [heroVideoUploadProgress, setHeroVideoUploadProgress] = useState<
    number | null
  >(null);
  const [heroMobileVideoUploadProgress, setHeroMobileVideoUploadProgress] =
    useState<number | null>(null);
  const [
    heroSecondaryVideoUploadProgress,
    setHeroSecondaryVideoUploadProgress,
  ] = useState<number | null>(null);
  const [promoVideoUploadProgress, setPromoVideoUploadProgress] = useState<
    number | null
  >(null);
  const [isCreatingFreeCard, setIsCreatingFreeCard] = useState(false);
  const [freeCardUploadProgress, setFreeCardUploadProgress] = useState<
    number | null
  >(null);
  const [freeCardDraft, setFreeCardDraft] = useState<FreeCardDraftState>({
    variant: 'product-spotlight',
    title: '',
    subtitle: '',
    badge: 'DESTACADO',
    mediaMode: 'images',
    image: '',
    videoUrl: '',
    videoCloudinary: undefined,
    videoLayout: undefined,
    price: '',
    originalPrice: '',
    redirectType: 'category',
    productId: undefined,
    categoryId: 'all',
    linkUrl: '',
    ctaLabel: 'Ver más',
    showFlashTimer: false,
  });

  // Storefront Exact Preview Modal State
  const [previewModalScope, setPreviewModalScope] = useState<
    'hero' | 'promo-block' | 'promo-card' | null
  >(null);
  const [promoModalCardOnly, setPromoModalCardOnly] = useState(false);

  const [activeDevice, setActiveDevice] =
    useState<BannerDeviceViewport>('desktop');
  const [isSimultaneousEdit, setIsSimultaneousEdit] = useState(false);
  const editScope: BannerEditScope = isSimultaneousEdit ? 'both' : activeDevice;
  const [saveScope, setSaveScope] = useState<BannerEditScope>('desktop');
  const heroInlineViewport = activeDevice;
  const setHeroInlineViewport = (nextDevice: BannerDeviceViewport) => {
    setActiveDevice(nextDevice);
    if (!isSimultaneousEdit && saveScope !== 'both') {
      setSaveScope(nextDevice);
    }
  };
  const handleSelectEditScope = (nextScope: BannerEditScope) => {
    const simultaneous = nextScope === 'both';
    setIsSimultaneousEdit(simultaneous);
    setSaveScope(simultaneous ? 'both' : activeDevice);
  };
  const [inspectedPcSlot, setInspectedPcSlot] = useState<'hero' | number>(
    'hero'
  );

  // Persistent hidden file inputs so upload triggers always work across every section panel
  const heroVideoInputRef = useRef<HTMLInputElement>(null);
  const heroMobileVideoInputRef = useRef<HTMLInputElement>(null);
  const heroImageInputRef = useRef<HTMLInputElement>(null);
  const heroMobileImageInputRef = useRef<HTMLInputElement>(null);
  const heroSecondaryImageInputRef = useRef<HTMLInputElement>(null);
  const heroSecondaryVideoInputRef = useRef<HTMLInputElement>(null);
  const pendingSecondaryUploadIdxRef = useRef<number | null>(null);
  const pendingSecondaryVideoUploadIdxRef = useRef<number | null>(null);
  const promoVideoInputRef = useRef<HTMLInputElement>(null);
  const promoPosterInputRef = useRef<HTMLInputElement>(null);
  const promoSlotFileRef = useRef<HTMLInputElement>(null);
  const promoSlotTargetRef = useRef<number>(0);
  const freeCardImageInputRef = useRef<HTMLInputElement>(null);
  const freeCardVideoInputRef = useRef<HTMLInputElement>(null);
  const lastEmittedHeroJsonRef = useRef<string>('');
  const lastEmittedPromoJsonRef = useRef<string>('');
  const isFirstHeroSyncRef = useRef(true);
  const isFirstPromoSyncRef = useRef(true);

  useEffect(() => {
    try {
      if (JSON.stringify(heroSettings) === lastEmittedHeroJsonRef.current)
        return;
    } catch {}
    setHeroDraft(heroSettings);
    setSelectedHeroIdx((prev) =>
      heroSettings.slides.length > 0
        ? Math.min(prev, heroSettings.slides.length - 1)
        : 0
    );
  }, [heroSettings]);

  useEffect(() => {
    const resolvedBlocks = resolvePromoGridBlocks(promoConfig).map((b) => ({
      ...b,
      items: b.items.map((item) => ({ ...item })),
    }));
    const nextSynced = syncConfigWithBlocks(
      resolvedBlocks,
      promoConfig.visualCategoriesSectionStyle,
      {
        modularInitialized: promoConfig.modularInitialized ?? true,
        showVisualCategoriesOnHome: promoConfig.showVisualCategoriesOnHome,
        pirataPlusBanner: promoConfig.pirataPlusBanner,
        homeSectionsOrder: promoConfig.homeSectionsOrder,
        desktopOverride: promoConfig.desktopOverride,
        mobileOverride: promoConfig.mobileOverride,
      }
    );
    try {
      if (JSON.stringify(nextSynced) === lastEmittedPromoJsonRef.current)
        return;
    } catch {}
    setPromoDraft(nextSynced);
    setSelectedBlockIdx((prev) =>
      resolvedBlocks.length > 0 ? Math.min(prev, resolvedBlocks.length - 1) : 0
    );
  }, [promoConfig]);

  const resolvedHeroDraft = useMemo(
    () => resolveHeroSettingsForDevice(heroDraft, activeDevice),
    [heroDraft, activeDevice]
  );
  const resolvedPromoDraft = useMemo(
    () => resolvePromoConfigForDevice(promoDraft, activeDevice),
    [promoDraft, activeDevice]
  );

  const scopedSetHeroDraft: HeroDraftUpdater = (action) => {
    setHeroDraft((prev) => {
      const currentResolved = resolveHeroSettingsForDevice(prev, activeDevice);
      const nextResolved =
        typeof action === 'function' ? action(currentResolved) : action;
      return applyHeroResolvedChange(prev, activeDevice, editScope, nextResolved);
    });
  };

  const scopedSetPromoDraft: PromoDraftUpdater = (action) => {
    setPromoDraft((prev) => {
      const currentResolved = resolvePromoConfigForDevice(prev, activeDevice);
      const nextResolved =
        typeof action === 'function' ? action(currentResolved) : action;
      return applyPromoResolvedChange(
        prev,
        activeDevice,
        editScope,
        nextResolved
      );
    });
  };

  const rawPromoBlocks = resolvePromoGridBlocks(promoDraft);
  const rawActivePromoBlock =
    rawPromoBlocks[selectedBlockIdx] || rawPromoBlocks[0];
  const promoBlocks = resolvePromoGridBlocks(resolvedPromoDraft);
  const activePromoBlock = promoBlocks[selectedBlockIdx] || promoBlocks[0];
  const activePromoItems = activePromoBlock?.items || [];

  useEffect(() => {
    setSelectedPromoIdx((prev) =>
      activePromoItems.length > 0
        ? Math.min(prev, activePromoItems.length - 1)
        : 0
    );
  }, [selectedBlockIdx, activePromoItems.length]);

  const activeSlide =
    resolvedHeroDraft.slides[selectedHeroIdx] || resolvedHeroDraft.slides[0];
  const activePromo =
    activePromoItems[selectedPromoIdx] || activePromoItems[0];
  const currentCountdown: HeroPromoCountdownConfig =
    resolvedHeroDraft.countdown || DEFAULT_HERO_COUNTDOWN;
  const currentHeroStyle: HeroBannerStyleConfig = normalizeHeroStyleConfig(
    resolvedHeroDraft.style
  );

  const isHeroTab = activeTab === 'hero-main' || activeTab === 'hero-grid';
  const hasSectionDifferences = useMemo(
    () =>
      isHeroTab
        ? hasHeroDeviceDifferences(heroDraft)
        : hasPromoDeviceDifferences(promoDraft),
    [isHeroTab, heroDraft, promoDraft]
  );

  const hasPendingDesktop = useMemo(
    () =>
      hasHeroDevicePendingChanges(heroSettings, heroDraft, 'desktop') ||
      hasPromoDevicePendingChanges(promoConfig, promoDraft, 'desktop'),
    [heroSettings, heroDraft, promoConfig, promoDraft]
  );

  const hasPendingMobile = useMemo(
    () =>
      hasHeroDevicePendingChanges(heroSettings, heroDraft, 'mobile') ||
      hasPromoDevicePendingChanges(promoConfig, promoDraft, 'mobile'),
    [heroSettings, heroDraft, promoConfig, promoDraft]
  );

  const handleCopyDesktopToMobile = () => {
    if (isHeroTab) {
      setHeroDraft((prev) => copyHeroDeviceConfig(prev, 'desktop', 'mobile'));
      showToast('Configuración de Escritorio copiada a Móvil en Banner Hero');
    } else {
      setPromoDraft((prev) => copyPromoDeviceConfig(prev, 'desktop', 'mobile'));
      showToast('Configuración de Escritorio copiada a Móvil en esta sección');
    }
  };

  const handleCopyMobileToDesktop = () => {
    if (isHeroTab) {
      setHeroDraft((prev) => copyHeroDeviceConfig(prev, 'mobile', 'desktop'));
      showToast('Configuración de Móvil copiada a Escritorio en Banner Hero');
    } else {
      setPromoDraft((prev) => copyPromoDeviceConfig(prev, 'mobile', 'desktop'));
      showToast('Configuración de Móvil copiada a Escritorio en esta sección');
    }
  };

  const handleSyncActiveToBoth = () => {
    const label = activeDevice === 'desktop' ? 'Escritorio' : 'Móvil';
    if (isHeroTab) {
      setHeroDraft((prev) => syncHeroDeviceBoth(prev, activeDevice));
      showToast(`Banner Hero igualado en ambos formatos desde ${label}`);
    } else {
      setPromoDraft((prev) => syncPromoDeviceBoth(prev, activeDevice));
      showToast(`Sección igualada en ambos formatos desde ${label}`);
    }
  };

  useEffect(() => {
    if (activeSlide) {
      setHeroManualHours(String(activeSlide.timerHours || 24));
    }
  }, [activeSlide?.id, activeSlide?.timerHours]);

  useEffect(() => {
    if (activePromo) {
      setPromoManualHours(String(activePromo.timerHours || 24));
    }
  }, [activePromo?.id, activePromo?.timerHours]);

  const selectableCategories = categories.filter((c) => c.id !== 'all');

  // ---- Hero Helpers (separados por vista PC / Celular o ambos) ----
  const updateSlide = (index: number, patch: Partial<HeroSlideConfig>) => {
    if (
      'mobileIndependent' in patch ||
      'mobileImage' in patch ||
      'mobileVideoUrl' in patch
    ) {
      setHeroDraft((prev) => {
        const updateList = (list: HeroSlideConfig[]) =>
          list.map((s, idx) => {
            if (idx !== index) return s;
            const hasExplicitMobileMedia =
              Boolean(patch.mobileImage?.trim()) ||
              Boolean(patch.mobileVideoUrl?.trim());
            const isMobileIndependent =
              patch.mobileIndependent !== undefined
                ? patch.mobileIndependent
                : hasExplicitMobileMedia
                  ? true
                  : Boolean(s.mobileIndependent);
            if (!isMobileIndependent) {
              const cleanMobileOv = s.mobileOverride
                ? { ...s.mobileOverride }
                : undefined;
              if (cleanMobileOv) {
                delete cleanMobileOv.image;
                delete cleanMobileOv.videoUrl;
              }
              return {
                ...s,
                mobileIndependent: false,
                mobileImage: undefined,
                mobileVideoUrl: undefined,
                mobileOverride:
                  cleanMobileOv && Object.keys(cleanMobileOv).length > 0
                    ? cleanMobileOv
                    : undefined,
              };
            }
            return updateHeroSlideByScope(s, 'mobile', {
              ...(patch.mobileImage !== undefined
                ? { image: patch.mobileImage }
                : {}),
              ...(patch.mobileVideoUrl !== undefined
                ? { videoUrl: patch.mobileVideoUrl }
                : {}),
              mobileIndependent: true,
              mobileImage: patch.mobileImage ?? s.mobileImage,
              mobileVideoUrl: patch.mobileVideoUrl ?? s.mobileVideoUrl,
            });
          });
        return {
          ...prev,
          slides: updateList(prev.slides),
        };
      });
      return;
    }

    scopedSetHeroDraft((prev) => ({
      ...prev,
      slides: prev.slides.map((s, idx) =>
        idx === index ? { ...s, ...patch } : s
      ),
    }));
  };

  const updateHeroStyle = (patch: Partial<HeroBannerStyleConfig>) => {
    scopedSetHeroDraft((prev) => ({
      ...prev,
      style: {
        ...normalizeHeroStyleConfig(prev.style),
        ...patch,
      },
    }));
  };

  const updateCountdown = (patch: Partial<HeroPromoCountdownConfig>) => {
    scopedSetHeroDraft((prev) => ({
      ...prev,
      countdown: {
        ...(prev.countdown || DEFAULT_HERO_COUNTDOWN),
        ...patch,
      },
    }));
  };

  const applyHeroSlideTimerHours = (
    index: number,
    slide: HeroSlideConfig,
    hours: number
  ) => {
    const safeHours = Math.max(1, Math.min(999, Math.round(hours)));
    const expiresAt = new Date(Date.now() + safeHours * 3600_000).toISOString();
    setHeroManualHours(String(safeHours));
    updateSlide(index, {
      showTimer: true,
      timerHours: safeHours,
      timerExpiresAt: expiresAt,
      timerLabel: slide.timerLabel?.trim() || 'Termina en',
    });
  };

  const handleHeroVideoUpload = async (
    index: number,
    files: FileList | null
  ) => {
    const file = files?.[0];
    if (!file) return;
    setHeroVideoUploadProgress(1);
    try {
      const res = await uploadVideoWithSmartFallback(file, {
        folder: 'hero-banners',
        onProgress: (pct) => setHeroVideoUploadProgress(pct),
      });
      if (!res.ok || !res.url) {
        showToast(res.message);
        return;
      }
      updateSlide(index, {
        videoUrl: res.url,
        mediaMode: 'video',
      });
      showToast(res.message);
    } finally {
      setHeroVideoUploadProgress(null);
    }
  };

  const handleHeroMobileVideoUpload = async (
    index: number,
    files: FileList | null
  ) => {
    const file = files?.[0];
    if (!file) return;
    setHeroMobileVideoUploadProgress(1);
    try {
      const res = await uploadVideoWithSmartFallback(file, {
        folder: 'hero-banners',
        onProgress: (pct) => setHeroMobileVideoUploadProgress(pct),
      });
      if (!res.ok || !res.url) {
        showToast(res.message);
        return;
      }
      updateSlide(index, {
        mobileVideoUrl: res.url,
        mediaMode: 'video',
      });
      setHeroInlineViewport('mobile');
      showToast(res.message);
    } finally {
      setHeroMobileVideoUploadProgress(null);
    }
  };

  const handleHeroImageUpload = async (
    index: number,
    files: FileList | null
  ) => {
    const file = files?.[0];
    if (!file) return;
    try {
      const res = await compressCategoryImageFileDetailed(file, 1400);
      if (res.dataUrl) {
        updateSlide(index, { image: res.dataUrl });
        showToast(
          res.format === 'svg'
            ? 'SVG vectorial cargado para Escritorio'
            : `Escritorio WebP (${formatFileBytes(res.originalBytes)} → ${formatFileBytes(res.compressedBytes)}${
                res.savingsPct > 0 ? ` · -${res.savingsPct}%` : ''
              })`
        );
      }
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'No se pudo procesar la imagen de escritorio'
      );
    }
  };

  const handleHeroMobileImageUpload = async (
    index: number,
    files: FileList | null
  ) => {
    const file = files?.[0];
    if (!file) return;
    try {
      const res = await compressImageToWebp(file, {
        maxDimension: 720,
        initialQuality: 0.82,
        minQuality: 0.62,
        targetMaxBytes: 110 * 1024,
      });
      if (res.dataUrl) {
        updateSlide(index, { mobileImage: res.dataUrl });
        setHeroInlineViewport('mobile');
        showToast(
          res.format === 'svg'
            ? 'SVG móvil cargado en la diapositiva'
            : `Móvil WebP optimizado (${formatFileBytes(res.originalBytes)} → ${formatFileBytes(res.compressedBytes)}${
                res.savingsPct > 0 ? ` · -${res.savingsPct}%` : ''
              })`
        );
      }
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'No se pudo procesar la imagen móvil'
      );
    }
  };

  const handleAddHeroSlide = () => {
    const newSlide: HeroSlideConfig = {
      id: `slide-${Date.now()}`,
      badge: 'OFERTA DESTACADA',
      title: 'NUEVA PLACA DEL BANNER PRINCIPAL',
      subtitle:
        'Configurá título, video, temporizador o colores desde este panel.',
      extra: 'Envíos rápidos a todo el país',
      image:
        uploadedImages[0]?.dataUrl ||
        '/src/assets/images/smartphone_flagship_1794503214082.jpg',
      isBrandArt: false,
      ctaText: 'Ver Ofertas',
      targetCategory: 'all',
      secondaryCta: 'Ver Electrónica',
      secondaryCategory: 'electronica',
      bgGradient: HERO_GRADIENT_PRESETS[0].value,
      customColorsEnabled: true,
      showTimer: false,
      timerHours: 24,
    };
    scopedSetHeroDraft((prev) => {
      const nextSlides = [...prev.slides, newSlide];
      setSelectedHeroIdx(nextSlides.length - 1);
      return { ...prev, slides: nextSlides };
    });
  };

  const handleMoveHeroSlide = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= resolvedHeroDraft.slides.length) return;
    scopedSetHeroDraft((prev) => ({
      ...prev,
      slides: reorderArrayItem(prev.slides, index, target),
    }));
    setSelectedHeroIdx(target);
  };

  const handleJumpHeroSlide = (index: number, targetIndex: number) => {
    if (
      targetIndex < 0 ||
      targetIndex >= resolvedHeroDraft.slides.length ||
      index === targetIndex
    ) {
      return;
    }
    scopedSetHeroDraft((prev) => ({
      ...prev,
      slides: reorderArrayItem(prev.slides, index, targetIndex),
    }));
    setSelectedHeroIdx(targetIndex);
    showToast(`Placa movida a la posición #${targetIndex + 1}`);
  };

  const handleRemoveHeroSlide = (index: number) => {
    if (resolvedHeroDraft.slides.length <= 1) {
      showToast('El HeroBanner requiere al menos 1 diapositiva');
      return;
    }
    scopedSetHeroDraft((prev) => ({
      ...prev,
      slides: prev.slides.filter((_, idx) => idx !== index),
    }));
    setSelectedHeroIdx((prev) =>
      prev >= index ? Math.max(0, prev - 1) : prev
    );
  };

  // ---- Hero Secondary Banners (PC 4-Block Composition) Helpers ----
  const heroSecondaryList: HeroSecondaryBannerConfig[] = Array.isArray(
    resolvedHeroDraft.secondaryBanners
  )
    ? resolvedHeroDraft.secondaryBanners
    : DEFAULT_HERO_SECONDARY_BANNERS;

  const activeSecondaryBanner =
    heroSecondaryList[selectedSecondaryIdx] || heroSecondaryList[0];

  const updateHeroSecondary = (
    index: number,
    patch: Partial<HeroSecondaryBannerConfig>
  ) => {
    scopedSetHeroDraft((prev) => {
      const list = Array.isArray(prev.secondaryBanners)
        ? prev.secondaryBanners
        : DEFAULT_HERO_SECONDARY_BANNERS;
      return {
        ...prev,
        secondaryBanners: list.map((b, i) =>
          i === index ? { ...b, ...patch } : b
        ),
      };
    });
  };

  const handleAddHeroSecondary = () => {
    const fallbackProd = products.find((p) => p.isActive !== false);
    const nextItem: HeroSecondaryBannerConfig = {
      id: `hero-sec-${Date.now()}`,
      isActive: true,
      title: fallbackProd?.title?.slice(0, 26) || 'Nuevo Banner Secundario',
      eyebrow: 'HASTA',
      promoText: '40% OFF',
      subtitle: 'Cuotas sin interés y envío rápido',
      ctaText: 'Ver',
      image:
        uploadedImages[0]?.dataUrl ||
        fallbackProd?.image ||
        '/assets/aistudio/1794456050777_22d370c3.jpg',
      categoryId: fallbackProd?.category || 'all',
      productId: fallbackProd?.id,
      linkUrl: fallbackProd
        ? buildProductDetailHref(fallbackProd.id)
        : undefined,
      bgColor: '#FFF3A8',
      bgColorEnd: '#FFE047',
      titleColor: '#0F172A',
      accentColor: '#111827',
    };
    scopedSetHeroDraft((prev) => {
      const list = Array.isArray(prev.secondaryBanners)
        ? prev.secondaryBanners
        : DEFAULT_HERO_SECONDARY_BANNERS;
      const next = [...list, nextItem];
      setSelectedSecondaryIdx(next.length - 1);
      return {
        ...prev,
        showSecondaryBanners: true,
        secondaryBanners: next,
      };
    });
    showToast('Banner secundario agregado');
  };

  const handleMoveHeroSecondary = (index: number, dir: -1 | 1) => {
    const list = heroSecondaryList;
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    scopedSetHeroDraft((prev) => {
      const base = Array.isArray(prev.secondaryBanners)
        ? [...prev.secondaryBanners]
        : [...DEFAULT_HERO_SECONDARY_BANNERS];
      return {
        ...prev,
        secondaryBanners: reorderArrayItem(base, index, target),
      };
    });
    setSelectedSecondaryIdx(target);
  };

  const handleJumpHeroSecondary = (index: number, targetIndex: number) => {
    if (
      targetIndex < 0 ||
      targetIndex >= heroSecondaryList.length ||
      index === targetIndex
    ) {
      return;
    }
    scopedSetHeroDraft((prev) => {
      const base = Array.isArray(prev.secondaryBanners)
        ? [...prev.secondaryBanners]
        : [...DEFAULT_HERO_SECONDARY_BANNERS];
      return {
        ...prev,
        secondaryBanners: reorderArrayItem(base, index, targetIndex),
      };
    });
    setSelectedSecondaryIdx(targetIndex);
    showToast(`Secundario movido a posición #${targetIndex + 1}`);
  };

  const handleRemoveHeroSecondary = (index: number) => {
    scopedSetHeroDraft((prev) => {
      const base = Array.isArray(prev.secondaryBanners)
        ? prev.secondaryBanners
        : DEFAULT_HERO_SECONDARY_BANNERS;
      const next = base.filter((_, idx) => idx !== index);
      setSelectedSecondaryIdx((cur) =>
        next.length === 0 ? 0 : cur >= index ? Math.max(0, cur - 1) : cur
      );
      return { ...prev, secondaryBanners: next };
    });
    showToast('Banner secundario eliminado');
  };

  const handleHeroSecondaryImageUpload = async (
    index: number,
    files: FileList | null
  ) => {
    const file = files?.[0];
    if (!file) return;
    try {
      const res = await compressCategoryImageFileDetailed(file, 720);
      if (res.dataUrl) {
        const currentSec = heroSecondaryList[index];
        const nextImages =
          currentSec?.carouselEnabled && Array.isArray(currentSec.images)
            ? [res.dataUrl, ...currentSec.images.slice(1)]
            : undefined;
        updateHeroSecondary(index, {
          image: res.dataUrl,
          ...(nextImages ? { images: nextImages } : {}),
        });
        showToast(
          res.format === 'svg'
            ? 'SVG cargado en banner secundario'
            : `Imagen WebP cargada (${formatFileBytes(res.originalBytes)} → ${formatFileBytes(res.compressedBytes)})`
        );
      }
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'No se pudo procesar la imagen del banner secundario'
      );
    }
  };

  const handleHeroSecondaryVideoUpload = async (
    index: number,
    files: FileList | null
  ) => {
    const file = files?.[0];
    if (!file) return;
    setHeroSecondaryVideoUploadProgress(1);
    try {
      const res = await uploadVideoWithSmartFallback(file, {
        folder: 'hero-banners',
        onProgress: (pct) => setHeroSecondaryVideoUploadProgress(pct),
      });
      if (!res.ok || !res.url) {
        showToast(res.message);
        return;
      }
      updateHeroSecondary(index, {
        videoUrl: res.url,
        mediaMode: 'video',
      });
      showToast(res.message);
    } finally {
      setHeroSecondaryVideoUploadProgress(null);
    }
  };

  const handleSwapPrimaryAndSecondary = (secIdx: number) => {
    const sec = heroSecondaryList[secIdx];
    const pri = resolvedHeroDraft.slides[selectedHeroIdx];
    if (!sec || !pri) return;

    scopedSetHeroDraft((prev) => {
      const prevSecs = Array.isArray(prev.secondaryBanners)
        ? prev.secondaryBanners
        : DEFAULT_HERO_SECONDARY_BANNERS;
      const currentPri = prev.slides[selectedHeroIdx];
      const currentSec = prevSecs[secIdx];
      if (!currentPri || !currentSec) return prev;

      const secUsesVideo = Boolean(
        currentSec.mediaMode === 'video' && currentSec.videoUrl?.trim()
      );
      const priUsesVideo = Boolean(
        currentPri.mediaMode === 'video' && currentPri.videoUrl?.trim()
      );

      const updatedPri: HeroSlideConfig = {
        ...currentPri,
        title: currentSec.title ?? '',
        subtitle:
          currentSec.subtitle ||
          (currentSec.promoText
            ? `${currentSec.eyebrow ? `${currentSec.eyebrow} ` : ''}${currentSec.promoText}`
            : ''),
        badge: currentSec.promoText?.trim() || '',
        image: currentSec.image || '',
        mobileIndependent: false,
        mobileImage: undefined,
        mobileVideoUrl: undefined,
        ctaText: currentSec.ctaText || '',
        targetCategory: currentSec.categoryId || currentPri.targetCategory,
        productId: currentSec.productId,
        linkUrl: currentSec.linkUrl,
        mediaMode: secUsesVideo ? 'video' : 'image',
        videoUrl: currentSec.videoUrl,
        videoLayout:
          currentSec.videoLayout ?? (secUsesVideo ? 'background' : 'thumbnail'),
        videoCloudinary: currentSec.videoCloudinary,
      };

      const updatedSec: HeroSecondaryBannerConfig = {
        ...currentSec,
        title: currentPri.title ?? '',
        subtitle: currentPri.subtitle ?? '',
        promoText: currentPri.badge?.trim() || '',
        image: currentPri.image || '',
        ctaText: currentPri.ctaText ?? '',
        categoryId: currentPri.targetCategory || currentSec.categoryId,
        productId: currentPri.productId,
        linkUrl: currentPri.linkUrl,
        mediaMode: priUsesVideo ? 'video' : 'image',
        videoUrl: currentPri.videoUrl,
        videoLayout:
          currentPri.videoLayout ?? (priUsesVideo ? 'background' : 'thumbnail'),
        videoCloudinary: currentPri.videoCloudinary,
      };

      return {
        ...prev,
        slides: prev.slides.map((s, idx) =>
          idx === selectedHeroIdx ? updatedPri : s
        ),
        secondaryBanners: prevSecs.map((b, idx) =>
          idx === secIdx ? updatedSec : b
        ),
      };
    });
    showToast(
      `Intercambiado: Secundario #${secIdx + 1} pasó al Banner Grande #${selectedHeroIdx + 1}`
    );
  };

  // ---- Pirata+ Strip Helpers ----
  const resolvedPirataPlus: PirataPlusBannerConfig = sanitizePirataPlusConfig(
    resolvedPromoDraft.pirataPlusBanner
  );

  const updatePirataPlus = (patch: Partial<PirataPlusBannerConfig>) => {
    scopedSetPromoDraft((prev) => ({
      ...prev,
      pirataPlusBanner: sanitizePirataPlusConfig({
        ...sanitizePirataPlusConfig(prev.pirataPlusBanner),
        ...patch,
      }),
    }));
  };

  // ---- Home Sections Order Helpers ----
  const resolvedHomeSectionsOrder = sanitizeHomeSectionsOrder(
    resolvedPromoDraft.homeSectionsOrder
  );

  const handleMoveHomeSection = (index: number, targetIndex: number) => {
    if (
      targetIndex < 0 ||
      targetIndex >= resolvedHomeSectionsOrder.length ||
      index === targetIndex
    ) {
      return;
    }
    const nextOrder = reorderArrayItem(
      resolvedHomeSectionsOrder,
      index,
      targetIndex
    );
    scopedSetPromoDraft((prev) => ({
      ...prev,
      homeSectionsOrder: nextOrder,
    }));
    showToast('Orden de secciones de Portada actualizado');
  };

  // ---- Promo Helpers ----
  const rebuildPromoConfig = (
    blocks: PromoGridBlock[],
    base?: Partial<PromoBannerGridConfig> | null
  ): PromoBannerGridConfig =>
    syncConfigWithBlocks(blocks, base?.visualCategoriesSectionStyle, {
      modularInitialized: true,
      showVisualCategoriesOnHome: base?.showVisualCategoriesOnHome,
      pirataPlusBanner: base?.pirataPlusBanner,
      homeSectionsOrder: base?.homeSectionsOrder,
      desktopOverride: base?.desktopOverride,
      mobileOverride: base?.mobileOverride,
    });

  const updatePromoBlock = (patch: Partial<PromoGridBlock>) => {
    scopedSetPromoDraft((prev) => {
      const blocks = resolvePromoGridBlocks(prev).map((b, idx) =>
        idx === selectedBlockIdx ? { ...b, ...patch } : b
      );
      return rebuildPromoConfig(blocks, prev);
    });
  };

  const handleToggleBlockHidden = (idx: number) => {
    const currentBlocks = resolvePromoGridBlocks(resolvedPromoDraft);
    const target = currentBlocks[idx];
    if (!target) return;
    const nextHidden = !target.isHidden;
    const nextBlocks = currentBlocks.map((b, bIdx) =>
      bIdx === idx ? { ...b, isHidden: nextHidden } : b
    );
    scopedSetPromoDraft((prev) => rebuildPromoConfig(nextBlocks, prev));
    showToast(
      nextHidden
        ? `Bloque "${target.title}" ocultado temporalmente`
        : `Bloque "${target.title}" visible nuevamente en la portada`
    );
  };

  const handleAddPromoBlock = (presetStyle: PromoGridBlockStyle = 'featured') => {
    const styleInfo =
      BLOCK_STYLE_OPTIONS.find((s) => s.id === presetStyle) ||
      BLOCK_STYLE_OPTIONS[1];
    const seedCards = products.slice(0, 4).map((prod) =>
      createPromoCardFromProduct(prod, {
        variant: 'product-spotlight',
        showFlashTimer: presetStyle === 'flash-offers',
      })
    );
    const currentBlocks = resolvePromoGridBlocks(resolvedPromoDraft);
    const nextNumber = currentBlocks.length + 1;
    const defaultTitle =
      presetStyle === 'flash-offers'
        ? `Ofertas Relámpago #${nextNumber}`
        : presetStyle === 'curated'
          ? `Selección Especial #${nextNumber}`
          : `Productos Destacados #${nextNumber}`;
    const newBlock: PromoGridBlock = {
      id: `block-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: defaultTitle,
      subtitle:
        presetStyle === 'flash-offers'
          ? 'Descuentos por tiempo limitado'
          : 'Selección organizada en cuadrícula',
      badgeText: styleInfo.badgeDefault,
      blockStyle: presetStyle,
      desktopColumns: 4,
      mobileColumns: 2,
      showHeader: true,
      showBlockTimer: presetStyle === 'flash-offers',
      timerHours: 24,
      timerExpiresAt: new Date(Date.now() + 24 * 3600_000).toISOString(),
      showViewAllButton: true,
      viewAllFilterMode: presetStyle === 'flash-offers' ? 'offers' : 'all',
      viewAllCategoryId: selectableCategories[0]?.id,
      isHidden: false,
      items:
        seedCards.length > 0
          ? seedCards
          : (activePromoBlock?.items || []).slice(0, 2).map((i, idx) => ({
              ...i,
              id: `promo-${Date.now()}-${idx}`,
            })),
    };
    const nextBlocks = [...currentBlocks, newBlock];
    scopedSetPromoDraft((prev) => rebuildPromoConfig(nextBlocks, prev));
    setSelectedBlockIdx(nextBlocks.length - 1);
    setSelectedPromoIdx(0);
    showToast(`Bloque "${newBlock.title}" agregado`);
  };

  const handleMovePromoBlock = (index: number, dir: -1 | 1) => {
    const currentBlocks = resolvePromoGridBlocks(resolvedPromoDraft);
    const target = index + dir;
    if (target < 0 || target >= currentBlocks.length) return;
    const nextBlocks = reorderArrayItem(currentBlocks, index, target);
    scopedSetPromoDraft((prev) => rebuildPromoConfig(nextBlocks, prev));
    setSelectedBlockIdx(target);
  };

  const handleJumpPromoBlock = (index: number, targetIndex: number) => {
    const currentBlocks = resolvePromoGridBlocks(resolvedPromoDraft);
    if (
      targetIndex < 0 ||
      targetIndex >= currentBlocks.length ||
      index === targetIndex
    ) {
      return;
    }
    const nextBlocks = reorderArrayItem(currentBlocks, index, targetIndex);
    scopedSetPromoDraft((prev) => rebuildPromoConfig(nextBlocks, prev));
    setSelectedBlockIdx(targetIndex);
    showToast(`Bloque movido a la posición #${targetIndex + 1}`);
  };

  const handleDuplicatePromoBlock = (index: number) => {
    const currentBlocks = resolvePromoGridBlocks(resolvedPromoDraft);
    const source = currentBlocks[index];
    if (!source) return;
    const copy: PromoGridBlock = {
      ...source,
      id: `block-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: `${source.title} (copia)`,
      items: source.items.map((item, idx) => ({
        ...item,
        id: `promo-${Date.now()}-${idx}`,
      })),
    };
    const nextBlocks = [...currentBlocks];
    nextBlocks.splice(index + 1, 0, copy);
    scopedSetPromoDraft((prev) => rebuildPromoConfig(nextBlocks, prev));
    setSelectedBlockIdx(index + 1);
    setSelectedPromoIdx(0);
    showToast('Bloque duplicado');
  };

  const handleDeletePromoBlock = (idx: number) => {
    const currentBlocks = resolvePromoGridBlocks(resolvedPromoDraft);
    const nextBlocks = currentBlocks.filter((_, bIdx) => bIdx !== idx);
    scopedSetPromoDraft((prev) => rebuildPromoConfig(nextBlocks, prev));
    setSelectedBlockIdx((prev) => {
      if (nextBlocks.length === 0) return 0;
      if (prev >= idx) return Math.max(0, prev - 1);
      return Math.min(prev, nextBlocks.length - 1);
    });
    setSelectedPromoIdx(0);
    showToast('Bloque eliminado');
  };

  const handleQuickAddProductToBlock = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    if (!product || !activePromoBlock) return;
    const card = createPromoCardFromProduct(product, {
      variant: 'product-spotlight',
      showFlashTimer: activePromoBlock.blockStyle === 'flash-offers',
    });
    scopedSetPromoDraft((prev) => {
      const blocks = resolvePromoGridBlocks(prev).map((b, bIdx) => {
        if (bIdx !== selectedBlockIdx) return b;
        const nextItems = [...b.items, card];
        setSelectedPromoIdx(nextItems.length - 1);
        return { ...b, items: nextItems };
      });
      return rebuildPromoConfig(blocks, prev);
    });
    showToast(`"${product.title.slice(0, 26)}..." agregado al bloque`);
  };

  const updatePromoItem = (patch: Partial<PromoBannerItem>) => {
    scopedSetPromoDraft((prev) => {
      const blocks = resolvePromoGridBlocks(prev).map((b, bIdx) =>
        bIdx === selectedBlockIdx
          ? {
              ...b,
              items: b.items.map((item, idx) =>
                idx === selectedPromoIdx ? { ...item, ...patch } : item
              ),
            }
          : b
      );
      return rebuildPromoConfig(blocks, prev);
    });
  };

  const applyPromoTimerHours = (hours: number) => {
    const safeHours = Math.max(1, Math.min(999, Math.round(hours)));
    const expiresAt = new Date(Date.now() + safeHours * 3600_000).toISOString();
    setPromoManualHours(String(safeHours));
    updatePromoItem({
      showFlashTimer: true,
      timerHours: safeHours,
      timerExpiresAt: expiresAt,
    });
  };

  const handlePromoVideoUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setPromoVideoUploadProgress(1);
    try {
      const res = await uploadVideoWithSmartFallback(file, {
        folder: 'promo-banners',
        onProgress: (pct) => setPromoVideoUploadProgress(pct),
      });
      if (!res.ok || !res.url) {
        showToast(res.message);
        return;
      }
      updatePromoItem({
        videoUrl: res.url,
        mediaMode: 'video',
      });
      showToast(res.message);
    } finally {
      setPromoVideoUploadProgress(null);
    }
  };

  const handlePromoPosterUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    try {
      const res = await compressCategoryImageFileDetailed(file, 1280);
      if (res.dataUrl) {
        updatePromoItem({
          image: res.dataUrl,
          imageAlt: activePromo?.title || file.name,
        });
        showToast(
          res.format === 'svg'
            ? 'Portada SVG cargada'
            : `Portada WebP (${formatFileBytes(res.originalBytes)} → ${formatFileBytes(res.compressedBytes)}${
                res.savingsPct > 0 ? ` · -${res.savingsPct}%` : ''
              })`
        );
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'No se pudo procesar la portada'
      );
    }
  };

  const getEditorialSlots = (
    item: PromoBannerItem
  ): [string, string, string, string] => {
    const base =
      item.images && item.images.length > 0
        ? item.images
        : item.image
          ? [item.image]
          : [];
    return [base[0] || '', base[1] || '', base[2] || '', base[3] || ''];
  };

  const updateEditorialSlot = (slotIdx: number, nextSrc: string) => {
    if (!activePromo) return;
    const slots = getEditorialSlots(activePromo);
    slots[slotIdx] = nextSrc;
    const cleaned = slots.filter((s) => s.trim().length > 0);
    updatePromoItem({
      images: slots,
      image: slots[0] || cleaned[0] || '',
    });
  };

  const handlePromoSlotImageUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const targetSlot = promoSlotTargetRef.current;
    try {
      const res = await compressCategoryImageFileDetailed(file, 1080);
      if (res.dataUrl) {
        if (
          activePromo?.variant === 'editorial-promo' ||
          activePromo?.variant === 'product-spotlight'
        ) {
          updateEditorialSlot(targetSlot, res.dataUrl);
        } else {
          updatePromoItem({
            image: res.dataUrl,
            imageAlt: activePromo?.title || file.name,
          });
        }
        showToast(
          res.format === 'svg'
            ? 'Imagen SVG cargada'
            : `WebP automático (${formatFileBytes(res.originalBytes)} → ${formatFileBytes(res.compressedBytes)}${
                res.savingsPct > 0 ? ` · -${res.savingsPct}%` : ''
              })`
        );
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'No se pudo procesar la imagen'
      );
    }
  };

  const openFreeCardCreator = () => {
    setFreeCardDraft({
      variant: 'product-spotlight',
      title: '',
      subtitle: '',
      badge: 'DESTACADO',
      mediaMode: 'images',
      image: '',
      videoUrl: '',
      videoCloudinary: undefined,
      videoLayout: undefined,
      price: '',
      originalPrice: '',
      redirectType: 'category',
      productId: undefined,
      categoryId: 'all',
      linkUrl: '',
      ctaLabel: 'Ver más',
      showFlashTimer: false,
    });
    setFreeCardUploadProgress(null);
    setIsCreatingFreeCard(true);
  };

  const handleFreeCardImageUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    try {
      const res = await compressCategoryImageFileDetailed(file, 1280);
      if (res.dataUrl) {
        setFreeCardDraft((prev) => ({
          ...prev,
          image: res.dataUrl,
          mediaMode: prev.videoUrl.trim() ? prev.mediaMode : 'images',
        }));
        showToast(
          res.format === 'svg'
            ? 'Imagen SVG cargada para Tarjeta Libre'
            : `Imagen WebP lista (${formatFileBytes(res.compressedBytes)})`
        );
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'No se pudo procesar la imagen'
      );
    }
  };

  const handleFreeCardVideoUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setFreeCardUploadProgress(1);
    try {
      const res = await uploadVideoWithSmartFallback(file, {
        folder: 'promo-banners',
        onProgress: (pct) => setFreeCardUploadProgress(pct),
      });
      if (!res.ok || !res.url) {
        showToast(res.message);
        return;
      }
      setFreeCardDraft((prev) => ({
        ...prev,
        videoUrl: res.url || '',
        mediaMode: 'video',
        variant:
          prev.variant === 'editorial-promo'
            ? 'editorial-promo'
            : 'video-promo',
      }));
      showToast(res.message);
    } finally {
      setFreeCardUploadProgress(null);
    }
  };

  const buildFreeCardItemFromDraft = (): PromoBannerItem => {
    const parsedPrice = Number(freeCardDraft.price);
    const parsedOriginal = Number(freeCardDraft.originalPrice);
    const cleanImg = freeCardDraft.image.trim();
    const cleanVideo = freeCardDraft.videoUrl.trim();
    const cleanTitle = freeCardDraft.title.trim();
    const resolvedRedirectType: BannerRedirectType | undefined =
      freeCardDraft.redirectType === 'product' ||
      freeCardDraft.redirectType === 'category'
        ? freeCardDraft.redirectType
        : freeCardDraft.productId
          ? 'product'
          : 'category';
    return {
      id: `promo-free-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      variant: freeCardDraft.variant,
      isFreeCard: true,
      redirectType: resolvedRedirectType,
      productId:
        resolvedRedirectType === 'product'
          ? freeCardDraft.productId || undefined
          : undefined,
      categoryId:
        resolvedRedirectType === 'category'
          ? freeCardDraft.categoryId || 'all'
          : undefined,
      badge: freeCardDraft.badge.trim(),
      title: cleanTitle,
      subtitle: freeCardDraft.subtitle.trim(),
      installmentsText: '',
      ctaLabel: freeCardDraft.ctaLabel.trim(),
      image: cleanImg,
      images: cleanImg ? [cleanImg] : undefined,
      videoUrl: cleanVideo,
      mediaMode:
        cleanVideo && freeCardDraft.mediaMode === 'video' ? 'video' : 'images',
      videoLayout: freeCardDraft.videoLayout,
      videoCloudinary: sanitizeCloudinaryVideoConfig(
        freeCardDraft.videoCloudinary
      ),
      imageAlt: cleanTitle,
      customPrice:
        Number.isFinite(parsedPrice) && parsedPrice > 0
          ? Math.round(parsedPrice)
          : undefined,
      customOriginalPrice:
        Number.isFinite(parsedOriginal) && parsedOriginal > 0
          ? Math.round(parsedOriginal)
          : undefined,
      linkUrl: freeCardDraft.linkUrl.trim() || undefined,
      showFlashTimer: freeCardDraft.showFlashTimer,
      timerHours: 24,
      timerExpiresAt: new Date(Date.now() + 24 * 3600_000).toISOString(),
      colSpan: 1,
      themeStyle: 'warm-cream',
      customColorsEnabled: true,
    };
  };

  const handleConfirmCreateFreeCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !freeCardDraft.title.trim() &&
      !freeCardDraft.image.trim() &&
      !freeCardDraft.videoUrl.trim()
    ) {
      showToast('Ingresá un título o cargá una imagen/video para crear la Tarjeta Libre');
      return;
    }
    const newItem = buildFreeCardItemFromDraft();
    scopedSetPromoDraft((prev) => {
      const blocks = resolvePromoGridBlocks(prev).map((b, bIdx) => {
        if (bIdx !== selectedBlockIdx) return b;
        const nextItems = [...b.items, newItem];
        setSelectedPromoIdx(nextItems.length - 1);
        return { ...b, items: nextItems };
      });
      return rebuildPromoConfig(blocks, prev);
    });
    setIsCreatingFreeCard(false);
    showToast(`Tarjeta Libre "${newItem.title}" agregada al bloque`);
  };

  const handleMovePromoCard = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (
      !activePromoBlock ||
      target < 0 ||
      target >= activePromoBlock.items.length
    )
      return;
    scopedSetPromoDraft((prev) => {
      const blocks = resolvePromoGridBlocks(prev).map((b, bIdx) => {
        if (bIdx !== selectedBlockIdx) return b;
        const next = [...b.items];
        const [moved] = next.splice(index, 1);
        next.splice(target, 0, moved);
        return { ...b, items: next };
      });
      return rebuildPromoConfig(blocks, prev);
    });
    setSelectedPromoIdx(target);
  };

  const handleJumpPromoCard = (index: number, targetIndex: number) => {
    if (
      targetIndex < 0 ||
      targetIndex >= activePromoItems.length ||
      index === targetIndex
    ) {
      return;
    }
    const nextItems = reorderArrayItem(activePromoItems, index, targetIndex);
    updatePromoBlock({ items: nextItems });
    setSelectedPromoIdx(targetIndex);
    showToast(`Tarjeta movida a la posición #${targetIndex + 1}`);
  };

  const handleDuplicatePromoCard = (index: number) => {
    const source = activePromoBlock?.items[index];
    if (!source) return;
    const copy: PromoBannerItem = {
      ...source,
      id: `promo-${Date.now()}`,
      title: `${source.title} (copia)`,
    };
    scopedSetPromoDraft((prev) => {
      const blocks = resolvePromoGridBlocks(prev).map((b, bIdx) => {
        if (bIdx !== selectedBlockIdx) return b;
        const next = [...b.items];
        next.splice(index + 1, 0, copy);
        return { ...b, items: next };
      });
      return rebuildPromoConfig(blocks, prev);
    });
    setSelectedPromoIdx(index + 1);
  };

  const handleDeletePromoCard = (index: number) => {
    if (!activePromoBlock) return;
    scopedSetPromoDraft((prev) => {
      const blocks = resolvePromoGridBlocks(prev).map((b, bIdx) =>
        bIdx === selectedBlockIdx
          ? { ...b, items: b.items.filter((_, idx) => idx !== index) }
          : b
      );
      return rebuildPromoConfig(blocks, prev);
    });
    setSelectedPromoIdx((prev) =>
      prev >= index ? Math.max(0, prev - 1) : prev
    );
    showToast('Tarjeta eliminada del bloque');
  };

  // ---- Save & Restore All (con alcance Solo Escritorio / Solo Móvil / Ambos) ----
  const cleanResolvedHeroForSave = (
    draftInput: HeroBannerSettings
  ): HeroBannerSettings => {
    const cleanSeconds = Math.max(
      0,
      Math.min(60, Number(draftInput.autoplaySeconds) || 0)
    );
    const cleanedSlides: HeroSlideConfig[] = draftInput.slides.map((s, idx) => {
      const customOn =
        typeof s.customColorsEnabled === 'boolean'
          ? s.customColorsEnabled
          : s.bgGradient !== HERO_NO_BACKGROUND_VALUE;
      const cleanProdId = s.productId?.trim() || undefined;
      const cleanSecProdId = s.secondaryProductId?.trim() || undefined;
      const keepMobileIndependent = Boolean(s.mobileIndependent);
      const {
        desktopOverride: _sd,
        mobileOverride: _sm,
        ...cleanSlideBase
      } = s;
      return {
        ...cleanSlideBase,
        id: s.id || `slide-${idx + 1}`,
        isActive: s.isActive !== false,
        title: typeof s.title === 'string' ? s.title.trim() : '',
        image: typeof s.image === 'string' ? s.image.trim() : '',
        mobileIndependent: keepMobileIndependent ? true : undefined,
        mobileImage: keepMobileIndependent
          ? s.mobileImage?.trim() || undefined
          : undefined,
        mobileVideoUrl: keepMobileIndependent
          ? s.mobileVideoUrl?.trim() || undefined
          : undefined,
        videoUrl: s.videoUrl?.trim() || undefined,
        videoLayout: s.videoLayout,
        mediaMode:
          s.mediaMode === 'video' && s.videoUrl?.trim() ? 'video' : 'image',
        videoCloudinary: sanitizeCloudinaryVideoConfig(s.videoCloudinary),
        overlayLayout: sanitizeHeroOverlayLayout(s.overlayLayout),
        productId: cleanProdId,
        linkUrl:
          s.linkUrl?.trim() ||
          (cleanProdId ? buildProductDetailHref(cleanProdId) : undefined),
        secondaryProductId: cleanSecProdId,
        secondaryLinkUrl:
          s.secondaryLinkUrl?.trim() ||
          (cleanSecProdId
            ? buildProductDetailHref(cleanSecProdId)
            : undefined),
        showTimer: Boolean(s.showTimer),
        timerHours:
          typeof s.timerHours === 'number' && s.timerHours > 0
            ? s.timerHours
            : undefined,
        timerExpiresAt: s.timerExpiresAt?.trim() || undefined,
        timerLabel: s.timerLabel?.trim() || undefined,
        timerColor: normalizeFlashTimerColor(s.timerColor),
        timerOpacity:
          typeof s.timerOpacity === 'number' && Number.isFinite(s.timerOpacity)
            ? Math.max(0, Math.min(100, Math.round(s.timerOpacity)))
            : undefined,
        badgeColor: sanitizeHexColor(s.badgeColor),
        titleColor: sanitizeHexColor(s.titleColor),
        subtitleColor: sanitizeHexColor(s.subtitleColor),
        extraColor: sanitizeHexColor(s.extraColor),
        bgColor: sanitizeHexColor(s.bgColor),
        bgColorEnd: sanitizeHexColor(s.bgColorEnd),
        designStyle: normalizeHeroDesignStyle(s.designStyle),
        customColorsEnabled: customOn,
        bgGradient:
          s.bgGradient && s.bgGradient !== HERO_NO_BACKGROUND_VALUE
            ? s.bgGradient
            : HERO_GRADIENT_PRESETS[0].value,
        bgOpacity:
          typeof s.bgOpacity === 'number' && Number.isFinite(s.bgOpacity)
            ? Math.max(0, Math.min(1, Number(s.bgOpacity.toFixed(2))))
            : undefined,
      };
    });

    const rawSecondaryList: HeroSecondaryBannerConfig[] = Array.isArray(
      draftInput.secondaryBanners
    )
      ? draftInput.secondaryBanners
      : DEFAULT_HERO_SECONDARY_BANNERS;

    const cleanedSecondaryBanners: HeroSecondaryBannerConfig[] =
      rawSecondaryList.slice(0, 8).map((sec, idx) => {
        const cleanProdId = sec.productId?.trim() || undefined;
        return {
          ...sec,
          id: sec.id?.trim() || `hero-sec-${idx + 1}`,
          isActive: sec.isActive !== false,
          title: typeof sec.title === 'string' ? sec.title.trim() : '',
          eyebrow: typeof sec.eyebrow === 'string' ? sec.eyebrow.trim() : '',
          promoText: typeof sec.promoText === 'string' ? sec.promoText.trim() : '',
          subtitle: typeof sec.subtitle === 'string' ? sec.subtitle.trim() : '',
          ctaText: typeof sec.ctaText === 'string' ? sec.ctaText.trim() : '',
          image: typeof sec.image === 'string' ? sec.image.trim() : '',
          categoryId: sec.categoryId?.trim() || undefined,
          productId: cleanProdId,
          linkUrl:
            sec.linkUrl?.trim() ||
            (cleanProdId ? buildProductDetailHref(cleanProdId) : undefined),
          bgColor: sanitizeHexColor(sec.bgColor),
          bgColorEnd: sanitizeHexColor(sec.bgColorEnd),
          titleColor: sanitizeHexColor(sec.titleColor),
          accentColor: sanitizeHexColor(sec.accentColor),
          videoCloudinary: sanitizeCloudinaryVideoConfig(sec.videoCloudinary),
        };
      });

    const rawCountdown = draftInput.countdown || DEFAULT_HERO_COUNTDOWN;

    return {
      isActive: draftInput.isActive !== false,
      inactiveMode:
        draftInput.inactiveMode === 'hidden' ? 'hidden' : 'product-grid',
      replacementGridTitle:
        typeof draftInput.replacementGridTitle === 'string'
          ? draftInput.replacementGridTitle.trim()
          : undefined,
      replacementGridSubtitle:
        typeof draftInput.replacementGridSubtitle === 'string'
          ? draftInput.replacementGridSubtitle.trim()
          : undefined,
      replacementProductIds: Array.isArray(draftInput.replacementProductIds)
        ? draftInput.replacementProductIds.slice(0, 8)
        : undefined,
      replacementMaxItems:
        typeof draftInput.replacementMaxItems === 'number' &&
        Number.isFinite(draftInput.replacementMaxItems)
          ? Math.max(2, Math.min(8, Math.round(draftInput.replacementMaxItems)))
          : 4,
      autoplaySeconds: cleanSeconds,
      slides: cleanedSlides,
      showSecondaryBanners: draftInput.showSecondaryBanners !== false,
      secondaryBanners: cleanedSecondaryBanners,
      style: normalizeHeroStyleConfig(draftInput.style),
      countdown: {
        enabled: Boolean(rawCountdown.enabled),
        title:
          typeof rawCountdown.title === 'string'
            ? rawCountdown.title.trim()
            : DEFAULT_HERO_COUNTDOWN.title,
        expiresAt:
          rawCountdown.expiresAt || getDefaultCountdownExpirationISO(3),
        timerColor: normalizeFlashTimerColor(rawCountdown.timerColor),
        timerOpacity:
          typeof rawCountdown.timerOpacity === 'number' &&
          Number.isFinite(rawCountdown.timerOpacity)
            ? Math.max(0, Math.min(100, Math.round(rawCountdown.timerOpacity)))
            : undefined,
        bgColor: sanitizeHexColor(rawCountdown.bgColor),
        bgColorEnd: sanitizeHexColor(rawCountdown.bgColorEnd),
      },
    };
  };

  const cleanResolvedPromoForSave = (
    draftInput: PromoBannerGridConfig
  ): PromoBannerGridConfig => {
    const cleanedBlocks = resolvePromoGridBlocks(draftInput).map((b) => {
      const { desktopOverride: _bd, mobileOverride: _bm, ...cleanBlockBase } = b;
      return {
        ...cleanBlockBase,
        isHidden: Boolean(b.isHidden),
        timerColor: normalizeFlashTimerColor(b.timerColor),
        timerOpacity:
          typeof b.timerOpacity === 'number' && Number.isFinite(b.timerOpacity)
            ? Math.max(0, Math.min(100, Math.round(b.timerOpacity)))
            : undefined,
        bgColor: sanitizeHexColor(b.bgColor),
        bgColorEnd: sanitizeHexColor(b.bgColorEnd),
        borderColor: sanitizeHexColor(b.borderColor),
        titleColor: sanitizeHexColor(b.titleColor),
        subtitleColor: sanitizeHexColor(b.subtitleColor),
        badgeColor: sanitizeHexColor(b.badgeColor),
        items: b.items.map((item) => {
          const {
            desktopOverride: _id,
            mobileOverride: _im,
            ...cleanItemBase
          } = item;
          const isFree = Boolean(item.isFreeCard);
          const rType =
            item.redirectType === 'product' || item.redirectType === 'category'
              ? item.redirectType
              : undefined;
          return {
            ...cleanItemBase,
            isFreeCard: isFree || undefined,
            ...(rType ? { redirectType: rType } : {}),
            productId:
              rType === 'category' ? undefined : item.productId || undefined,
            videoCloudinary: sanitizeCloudinaryVideoConfig(item.videoCloudinary),
            customPrice:
              typeof item.customPrice === 'number' &&
              Number.isFinite(item.customPrice) &&
              item.customPrice > 0
                ? Math.round(item.customPrice)
                : undefined,
            customOriginalPrice:
              typeof item.customOriginalPrice === 'number' &&
              Number.isFinite(item.customOriginalPrice) &&
              item.customOriginalPrice > 0
                ? Math.round(item.customOriginalPrice)
                : undefined,
            linkUrl: item.linkUrl?.trim() || undefined,
            timerColor: normalizeFlashTimerColor(item.timerColor),
            timerOpacity:
              typeof item.timerOpacity === 'number' &&
              Number.isFinite(item.timerOpacity)
                ? Math.max(0, Math.min(100, Math.round(item.timerOpacity)))
                : undefined,
            titleColor: sanitizeHexColor(item.titleColor),
            badgeColor: sanitizeHexColor(item.badgeColor),
            subtitleColor: sanitizeHexColor(item.subtitleColor),
            extraColor: sanitizeHexColor(item.extraColor),
            offerBadgeColor: sanitizeHexColor(item.offerBadgeColor),
            freeShippingColor: sanitizeHexColor(item.freeShippingColor),
            cardBgColor: sanitizeHexColor(item.cardBgColor),
            cardBgColorEnd: sanitizeHexColor(item.cardBgColorEnd),
            cardBorderColor: sanitizeHexColor(item.cardBorderColor),
            customColorsEnabled: item.customColorsEnabled !== false,
          };
        }),
      };
    });
    return syncConfigWithBlocks(
      cleanedBlocks,
      draftInput.visualCategoriesSectionStyle,
      {
        modularInitialized: true,
        showVisualCategoriesOnHome: draftInput.showVisualCategoriesOnHome,
        pirataPlusBanner: sanitizePirataPlusConfig(draftInput.pirataPlusBanner),
        homeSectionsOrder: draftInput.homeSectionsOrder,
      }
    );
  };

  const buildScopedHeroPayload = (
    published: HeroBannerSettings,
    draft: HeroBannerSettings,
    targetScope: BannerEditScope
  ): HeroBannerSettings => {
    if (targetScope === 'both') {
      if (hasHeroDeviceDifferences(draft)) {
        const cleanDesktop = cleanResolvedHeroForSave(
          resolveHeroSettingsForDevice(draft, 'desktop')
        );
        const cleanMobile = cleanResolvedHeroForSave(
          resolveHeroSettingsForDevice(draft, 'mobile')
        );
        return applyHeroResolvedChange(
          cleanDesktop,
          'mobile',
          'mobile',
          cleanMobile
        );
      }
      return cleanResolvedHeroForSave(syncHeroDeviceBoth(draft, activeDevice));
    }
    const cleanTarget = cleanResolvedHeroForSave(
      resolveHeroSettingsForDevice(draft, targetScope)
    );
    return applyHeroResolvedChange(
      published,
      targetScope,
      targetScope,
      cleanTarget
    );
  };

  const buildScopedPromoPayload = (
    published: PromoBannerGridConfig,
    draft: PromoBannerGridConfig,
    targetScope: BannerEditScope
  ): PromoBannerGridConfig => {
    if (targetScope === 'both') {
      if (hasPromoDeviceDifferences(draft)) {
        const cleanDesktop = cleanResolvedPromoForSave(
          resolvePromoConfigForDevice(draft, 'desktop')
        );
        const cleanMobile = cleanResolvedPromoForSave(
          resolvePromoConfigForDevice(draft, 'mobile')
        );
        return applyPromoResolvedChange(
          cleanDesktop,
          'mobile',
          'mobile',
          cleanMobile
        );
      }
      return cleanResolvedPromoForSave(syncPromoDeviceBoth(draft, activeDevice));
    }
    const cleanTarget = cleanResolvedPromoForSave(
      resolvePromoConfigForDevice(draft, targetScope)
    );
    return applyPromoResolvedChange(
      published,
      targetScope,
      targetScope,
      cleanTarget
    );
  };

  const handleSaveByScope = (targetScope: BannerEditScope = saveScope) => {
    const heroPayload = buildScopedHeroPayload(
      heroSettings,
      heroDraft,
      targetScope
    );
    const promoPayload = buildScopedPromoPayload(
      promoConfig,
      promoDraft,
      targetScope
    );

    const heroOk = saveHeroBannerSettings(heroPayload);
    const promoOk = savePromoBannerConfig(promoPayload);
    try {
      lastEmittedHeroJsonRef.current = JSON.stringify(heroPayload);
      lastEmittedPromoJsonRef.current = JSON.stringify(promoPayload);
    } catch {}

    setHeroDraft((prev) =>
      targetScope === 'both'
        ? heroPayload
        : commitHeroChangesBySaveScope(prev, heroPayload, targetScope)
    );
    setPromoDraft((prev) =>
      targetScope === 'both'
        ? promoPayload
        : commitPromoChangesBySaveScope(prev, promoPayload, targetScope)
    );

    onSaveHeroSettings(heroPayload);
    onSavePromoConfig(promoPayload);

    if (!heroOk || !promoOk) {
      showToast(
        'Aplicado en esta sesión. Algún archivo supera el límite local del navegador.'
      );
    } else if (targetScope === 'desktop') {
      showToast('Cambios guardados y publicados solo en Escritorio');
    } else if (targetScope === 'mobile') {
      showToast('Cambios guardados y publicados solo en Móvil');
    } else {
      showToast(
        'Cambios guardados en Escritorio y Móvil en simultáneo'
      );
    }
  };

  const handleSaveAll = () => handleSaveByScope(saveScope);

  // Real-time live reflection to storefront + debounced cloud sync (respeta saveScope)
  useEffect(() => {
    if (isFirstHeroSyncRef.current) {
      isFirstHeroSyncRef.current = false;
      return;
    }
    if (!liveSyncEnabled) return;
    const scopedHero = commitHeroChangesBySaveScope(
      heroSettings,
      heroDraft,
      saveScope
    );
    let json = '';
    try {
      json = JSON.stringify(scopedHero);
    } catch {
      return;
    }
    if (json === lastEmittedHeroJsonRef.current) return;
    lastEmittedHeroJsonRef.current = json;
    saveHeroBannerSettings(scopedHero);
    onSaveHeroSettings(scopedHero, { silent: true, skipCloud: true });

    const timer = window.setTimeout(() => {
      onSaveHeroSettings(scopedHero, { silent: true, skipCloud: false });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [heroDraft, liveSyncEnabled, saveScope]);

  useEffect(() => {
    if (isFirstPromoSyncRef.current) {
      isFirstPromoSyncRef.current = false;
      return;
    }
    if (!liveSyncEnabled) return;
    const syncedDraft = rebuildPromoConfig(
      resolvePromoGridBlocks(promoDraft),
      promoDraft
    );
    const scopedPromo = commitPromoChangesBySaveScope(
      promoConfig,
      syncedDraft,
      saveScope
    );
    let json = '';
    try {
      json = JSON.stringify(scopedPromo);
    } catch {
      return;
    }
    if (json === lastEmittedPromoJsonRef.current) return;
    lastEmittedPromoJsonRef.current = json;
    savePromoBannerConfig(scopedPromo);
    onSavePromoConfig(scopedPromo, { silent: true, skipCloud: true });

    const timer = window.setTimeout(() => {
      onSavePromoConfig(scopedPromo, { silent: true, skipCloud: false });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [promoDraft, liveSyncEnabled, saveScope]);

  const transferBannerToDestination = (
    sourceData: TransferableBannerData,
    destination: BannerTransferDestination,
    mode: 'move' | 'copy',
    onRemoveSource?: () => void
  ) => {
    if (destination.kind === 'hero-main') {
      const nextSlide = toHeroSlide(sourceData);
      setHeroDraft((prev) => {
        const nextSlides = [...prev.slides, nextSlide];
        setSelectedHeroIdx(nextSlides.length - 1);
        return { ...prev, slides: nextSlides };
      });
    } else if (destination.kind === 'hero-secondary') {
      const nextSec = toHeroSecondary(sourceData);
      setHeroDraft((prev) => {
        const list = Array.isArray(prev.secondaryBanners)
          ? prev.secondaryBanners
          : DEFAULT_HERO_SECONDARY_BANNERS;
        const nextList = [...list, nextSec];
        setSelectedSecondaryIdx(nextList.length - 1);
        return {
          ...prev,
          showSecondaryBanners: true,
          secondaryBanners: nextList,
        };
      });
    } else if (destination.kind === 'promo-block') {
      const nextItem = toPromoItem(sourceData);
      setPromoDraft((prev) => {
        const blocks = resolvePromoGridBlocks(prev);
        const targetIdx = blocks.findIndex((b) => b.id === destination.blockId);
        if (targetIdx < 0) return prev;
        const nextBlocks = blocks.map((b, bIdx) =>
          bIdx === targetIdx ? { ...b, items: [...b.items, nextItem] } : b
        );
        return rebuildPromoConfig(nextBlocks, prev);
      });
    } else {
      const cat = categories.find((c) => c.id === destination.categoryId);
      if (!cat) return;
      const catProducts = products.filter((p) => p.category === cat.id);
      const resolvedCatConfig = resolveCategoryBannerConfig(
        categoryBannersMap,
        cat,
        catProducts
      );
      if (!resolvedCatConfig) return;
      let updatedCatConfig = resolvedCatConfig;
      if (destination.kind === 'category-hero') {
        const slide = toCategoryHeroSlide(sourceData);
        const existingSlides =
          resolvedCatConfig.heroSlides && resolvedCatConfig.heroSlides.length > 0
            ? resolvedCatConfig.heroSlides
            : [];
        updatedCatConfig = {
          ...resolvedCatConfig,
          showHeroBanner: true,
          heroSlides: [...existingSlides, slide],
        };
      } else if (destination.kind === 'category-secondary') {
        const sec = toCategorySecondary(sourceData);
        const existingSecs = resolvedCatConfig.styleConfig.secondaryBanners || [];
        updatedCatConfig = {
          ...resolvedCatConfig,
          styleConfig: {
            ...resolvedCatConfig.styleConfig,
            showSecondaryBanners: true,
            secondaryBanners: [...existingSecs, sec],
          },
        };
      } else {
        const flt = toCategoryFloatingSlide(sourceData);
        const existingFloats = resolvedCatConfig.floatingSlides || [];
        updatedCatConfig = {
          ...resolvedCatConfig,
          showFloatingCarousel: true,
          floatingSlides: [...existingFloats, flt],
        };
      }
      const nextMap: CategoryBannersMap = {
        ...categoryBannersMap,
        [cat.id]: updatedCatConfig,
      };
      onSaveCategoryBannersMap?.(nextMap, true, false);
    }

    if (mode === 'move') {
      onRemoveSource?.();
    }

    const destText =
      destination.kind === 'hero-main'
        ? 'Portada · Banner Principal'
        : destination.kind === 'hero-secondary'
          ? 'Portada · Secundarios PC'
          : destination.kind === 'promo-block'
            ? `Promo · "${promoBlocks.find((b) => b.id === destination.blockId)?.title || 'Bloque'}"`
            : `Categoría "${categories.find((c) => c.id === destination.categoryId)?.label || destination.categoryId}"`;

    showToast(
      mode === 'move'
        ? `Banner movido a ${destText}`
        : `Banner copiado a ${destText}`
    );
  };

  const handleRestoreTabDefaults = () => {
    if (activeTab === 'hero-main' || activeTab === 'hero-grid') {
      setHeroDraft(DEFAULT_HERO_BANNER_SETTINGS);
      setSelectedHeroIdx(0);
      setSelectedSecondaryIdx(0);
      saveHeroBannerSettings(DEFAULT_HERO_BANNER_SETTINGS);
      onSaveHeroSettings(DEFAULT_HERO_BANNER_SETTINGS);
      showToast(
        'Banner Hero y composición PC de 4 bloques restaurados a los valores originales'
      );
      return;
    }

    if (activeTab === 'pirata-plus') {
      const restored = syncConfigWithBlocks(
        promoBlocks,
        promoDraft.visualCategoriesSectionStyle,
        {
          modularInitialized: true,
          showVisualCategoriesOnHome: promoDraft.showVisualCategoriesOnHome,
          pirataPlusBanner: DEFAULT_PIRATA_PLUS_CONFIG,
          homeSectionsOrder: [...DEFAULT_HOME_SECTIONS_ORDER],
        }
      );
      setPromoDraft(restored);
      savePromoBannerConfig(restored);
      onSavePromoConfig(restored);
      showToast('Franja pirata+ y orden de secciones restaurados');
      return;
    }

    if (activeTab === 'home-categories') {
      const restored = syncConfigWithBlocks(promoBlocks, undefined, {
        modularInitialized: true,
        showVisualCategoriesOnHome: true,
        pirataPlusBanner: promoDraft.pirataPlusBanner,
        homeSectionsOrder: promoDraft.homeSectionsOrder,
      });
      setPromoDraft(restored);
      savePromoBannerConfig(restored);
      onSavePromoConfig(restored);
      showToast('Bloque de Categorías en Portada restaurado');
      return;
    }

    const restored = syncConfigWithBlocks(
      resolvePromoGridBlocks(DEFAULT_PROMO_BANNER_CONFIG),
      promoDraft.visualCategoriesSectionStyle,
      {
        modularInitialized: false,
        showVisualCategoriesOnHome: promoDraft.showVisualCategoriesOnHome,
        pirataPlusBanner: promoDraft.pirataPlusBanner,
        homeSectionsOrder: promoDraft.homeSectionsOrder,
      }
    );
    setPromoDraft(restored);
    setSelectedBlockIdx(0);
    setSelectedPromoIdx(0);
    savePromoBannerConfig(restored);
    onSavePromoConfig(restored);
    showToast('Bloques promocionales restaurados a los valores originales');
  };

  const quickImagePool = [
    ...uploadedImages.map((img) => ({ src: img.dataUrl, label: img.name })),
    ...products.slice(0, 8).map((p) => ({ src: p.image, label: p.title })),
  ].slice(0, 10);

  const openSectionPreviewModal = () => {
    if (activeTab === 'hero-main' || activeTab === 'hero-grid') {
      setPreviewModalScope('hero');
    } else {
      setPromoModalCardOnly(false);
      setPreviewModalScope('promo-block');
    }
  };

  const activeSectionMeta = SECTION_META[activeTab];
  const activeSectionSummary =
    activeTab === 'hero-main'
      ? `${heroDraft.slides.length} ${
          heroDraft.slides.length === 1 ? 'placa' : 'placas'
        } · Autoplay ${heroDraft.autoplaySeconds}s`
      : activeTab === 'hero-grid'
        ? `1 principal + ${heroSecondaryList.length} ${
            heroSecondaryList.length === 1 ? 'secundario' : 'secundarios'
          } · PC 4 bloques`
        : activeTab === 'pirata-plus'
          ? `${resolvedPirataPlus.enabled !== false ? 'Visible' : 'Oculta'} · ${
              resolvedHomeSectionsOrder.length
            } secciones ordenables`
          : activeTab === 'home-categories'
            ? `${
                promoDraft.showVisualCategoriesOnHome !== false
                  ? 'Visible en Inicio'
                  : 'Oculta en Inicio'
              } · ${selectableCategories.length} categorías`
            : `${promoBlocks.length} ${
                promoBlocks.length === 1 ? 'bloque' : 'bloques'
              } · ${activePromoItems.length} tarjetas en bloque activo`;

  return (
    <div
      className={
        embedded
          ? 'space-y-3 min-w-0 max-w-full'
          : 'space-y-5 min-w-0 max-w-full'
      }
    >
      {/* Hidden persistent media upload inputs shared across dedicated section panels */}
      <input
        ref={heroVideoInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,video/*"
        onChange={(e) => {
          void handleHeroVideoUpload(selectedHeroIdx, e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={heroImageInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          void handleHeroImageUpload(selectedHeroIdx, e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={heroMobileImageInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          void handleHeroMobileImageUpload(selectedHeroIdx, e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={heroMobileVideoInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,video/*"
        onChange={(e) => {
          void handleHeroMobileVideoUpload(selectedHeroIdx, e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={heroSecondaryImageInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          const targetIdx =
            pendingSecondaryUploadIdxRef.current ?? selectedSecondaryIdx;
          pendingSecondaryUploadIdxRef.current = null;
          void handleHeroSecondaryImageUpload(targetIdx, e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={heroSecondaryVideoInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,video/*"
        onChange={(e) => {
          const targetIdx =
            pendingSecondaryVideoUploadIdxRef.current ?? selectedSecondaryIdx;
          pendingSecondaryVideoUploadIdxRef.current = null;
          void handleHeroSecondaryVideoUpload(targetIdx, e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={promoVideoInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,video/*"
        onChange={(e) => {
          void handlePromoVideoUpload(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={promoPosterInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          void handlePromoPosterUpload(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={promoSlotFileRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          void handlePromoSlotImageUpload(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={freeCardImageInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          void handleFreeCardImageUpload(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={freeCardVideoInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,video/*"
        onChange={(e) => {
          void handleFreeCardVideoUpload(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />

      {embedded ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
            <span className="font-bold text-slate-900 dark:text-white">
              {activeSectionMeta.title}
            </span>
            <span
              aria-hidden="true"
              className="text-slate-300 dark:text-slate-600"
            >
              ·
            </span>
            <span>{activeSectionSummary}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 max-w-full">
            <button
              type="button"
              onClick={() => setLiveSyncEnabled((v) => !v)}
              title="Refleja los cambios al instante en la vista previa y en la tienda pública"
              className={`min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                liveSyncEnabled
                  ? 'border-emerald-300 dark:border-emerald-800/80 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
              }`}
            >
              <Radio
                className={`w-3.5 h-3.5 ${liveSyncEnabled ? 'animate-pulse' : ''}`}
              />
              <span>{liveSyncEnabled ? 'En vivo' : 'Manual'}</span>
            </button>

            <button
              type="button"
              onClick={openSectionPreviewModal}
              className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/70 text-[#0284C7] dark:text-sky-300 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Vista Previa</span>
            </button>

            <button
              type="button"
              onClick={handleRestoreTabDefaults}
              className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{activeSectionMeta.restoreLabel}</span>
            </button>

            <SaveScopeControls
              compact
              saveScope={saveScope}
              onSelectSaveScope={setSaveScope}
              onSave={handleSaveByScope}
              hasPendingDesktop={hasPendingDesktop}
              hasPendingMobile={hasPendingMobile}
            />
          </div>
        </div>
      ) : (
        <>
          {/* Standalone Header Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Images className="w-5 h-5 text-[#0EA5E9]" />
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                  Banners de Portada
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cada sección cuenta con su panel dedicado e independiente para configurar portada, cuadrícula PC, franja pirata+ y bloques promocionales.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <button
                type="button"
                onClick={openSectionPreviewModal}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/70 text-[#0284C7] dark:text-sky-300 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
              >
                <Eye className="w-4 h-4" />
                <span>Vista Previa</span>
              </button>

              <button
                type="button"
                onClick={handleRestoreTabDefaults}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{activeSectionMeta.restoreLabel}</span>
              </button>

              <SaveScopeControls
                saveScope={saveScope}
                onSelectSaveScope={setSaveScope}
                onSave={handleSaveByScope}
                hasPendingDesktop={hasPendingDesktop}
                hasPendingMobile={hasPendingMobile}
              />
            </div>
          </div>

          {/* Standalone Modular Section Buttons */}
          <div
            role="tablist"
            aria-label="Secciones independientes de banners de portada"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl"
          >
            {(
              [
                {
                  id: 'hero-main' as BannerStudioSectionId,
                  label: 'Banner Hero',
                  badge: `${heroDraft.slides.length}`,
                  Icon: Images,
                },
                {
                  id: 'hero-grid' as BannerStudioSectionId,
                  label: 'Cuadrícula 4 Bloques',
                  badge: `1+${heroSecondaryList.length}`,
                  Icon: Monitor,
                },
                {
                  id: 'pirata-plus' as BannerStudioSectionId,
                  label: 'Franja "pirata+"',
                  badge: resolvedPirataPlus.enabled !== false ? 'ON' : 'OFF',
                  Icon: Sparkles,
                },
                {
                  id: 'promo-blocks' as BannerStudioSectionId,
                  label: 'Bloques Promo',
                  badge: `${promoBlocks.length}`,
                  Icon: LayoutGrid,
                },
                {
                  id: 'home-categories' as BannerStudioSectionId,
                  label: 'Cat. en Portada',
                  badge: `${selectableCategories.length}`,
                  Icon: Layers,
                },
              ] as const
            ).map(({ id, label, badge, Icon }) => {
              const selected = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => selectTab(id)}
                  className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                    selected
                      ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6] shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{label}</span>
                  </span>
                  <span
                    className={`text-[11px] tabular-nums shrink-0 ${
                      selected
                        ? 'text-white/90'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {badge}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Separación clara entre vistas de Escritorio y Móvil */}
      <DeviceScopeSelector
        compact={embedded}
        activeDevice={activeDevice}
        onSelectDevice={setHeroInlineViewport}
        editScope={editScope}
        onSelectScope={handleSelectEditScope}
        hasDifferences={hasSectionDifferences}
        hasPendingDesktop={hasPendingDesktop}
        hasPendingMobile={hasPendingMobile}
        onCopyDesktopToMobile={handleCopyDesktopToMobile}
        onCopyMobileToDesktop={handleCopyMobileToDesktop}
        onSyncBoth={handleSyncActiveToBoth}
        contextLabel={activeSectionMeta.title}
      />

      {/* Paneles dedicados por sección */}

      {/* ====================================================================
          DEDICATED SECTION PANELS
         ==================================================================== */}
      {activeTab === 'hero-main' && (
        <HeroMainSectionPanel
          embedded={embedded}
          heroDraft={resolvedHeroDraft}
          setHeroDraft={scopedSetHeroDraft}
          selectedHeroIdx={selectedHeroIdx}
          setSelectedHeroIdx={setSelectedHeroIdx}
          activeSlide={activeSlide}
          currentCountdown={currentCountdown}
          currentHeroStyle={currentHeroStyle}
          heroSecondaryList={heroSecondaryList}
          heroManualHours={heroManualHours}
          setHeroManualHours={setHeroManualHours}
          heroInlineViewport={heroInlineViewport}
          setHeroInlineViewport={setHeroInlineViewport}
          heroVideoUploadProgress={heroVideoUploadProgress}
          heroMobileVideoUploadProgress={heroMobileVideoUploadProgress}
          categories={categories}
          products={products}
          promoBlocks={promoBlocks}
          updateSlide={updateSlide}
          updateHeroStyle={updateHeroStyle}
          updateCountdown={updateCountdown}
          applyHeroSlideTimerHours={applyHeroSlideTimerHours}
          handleAddHeroSlide={handleAddHeroSlide}
          handleMoveHeroSlide={handleMoveHeroSlide}
          handleJumpHeroSlide={handleJumpHeroSlide}
          handleRemoveHeroSlide={handleRemoveHeroSlide}
          onTriggerHeroVideoUpload={() => heroVideoInputRef.current?.click()}
          onTriggerHeroMobileVideoUpload={() =>
            heroMobileVideoInputRef.current?.click()
          }
          onTriggerHeroImageUpload={() => heroImageInputRef.current?.click()}
          onTriggerHeroMobileImageUpload={() =>
            heroMobileImageInputRef.current?.click()
          }
          onOpenHeroPreviewModal={() => setPreviewModalScope('hero')}
          onOpenHeroGridSection={() => selectTab('hero-grid')}
          transferBannerToDestination={transferBannerToDestination}
          showToast={showToast}
        />
      )}

      {activeTab === 'hero-grid' && (
        <HeroGridAndSecondariesPanel
          embedded={embedded}
          heroDraft={resolvedHeroDraft}
          setHeroDraft={scopedSetHeroDraft}
          selectedHeroIdx={selectedHeroIdx}
          activeSlide={activeSlide}
          currentHeroStyle={currentHeroStyle}
          heroSecondaryList={heroSecondaryList}
          selectedSecondaryIdx={selectedSecondaryIdx}
          setSelectedSecondaryIdx={setSelectedSecondaryIdx}
          activeSecondaryBanner={activeSecondaryBanner}
          inspectedPcSlot={inspectedPcSlot}
          setInspectedPcSlot={setInspectedPcSlot}
          heroVideoUploadProgress={heroVideoUploadProgress}
          heroMobileVideoUploadProgress={heroMobileVideoUploadProgress}
          heroSecondaryVideoUploadProgress={heroSecondaryVideoUploadProgress}
          quickImagePool={quickImagePool}
          categories={categories}
          selectableCategories={selectableCategories}
          products={products}
          promoBlocks={promoBlocks}
          updateHeroStyle={updateHeroStyle}
          updateSlide={updateSlide}
          updateHeroSecondary={updateHeroSecondary}
          handleAddHeroSlide={handleAddHeroSlide}
          handleAddHeroSecondary={handleAddHeroSecondary}
          handleMoveHeroSecondary={handleMoveHeroSecondary}
          handleJumpHeroSecondary={handleJumpHeroSecondary}
          handleRemoveHeroSecondary={handleRemoveHeroSecondary}
          handleSwapPrimaryAndSecondary={handleSwapPrimaryAndSecondary}
          onTriggerHeroVideoUpload={() => heroVideoInputRef.current?.click()}
          onTriggerHeroMobileVideoUpload={() =>
            heroMobileVideoInputRef.current?.click()
          }
          onTriggerHeroImageUpload={() => heroImageInputRef.current?.click()}
          onTriggerHeroMobileImageUpload={() =>
            heroMobileImageInputRef.current?.click()
          }
          onTriggerSecondaryImageUpload={(idx) => {
            pendingSecondaryUploadIdxRef.current = idx;
            heroSecondaryImageInputRef.current?.click();
          }}
          onTriggerSecondaryVideoUpload={(idx) => {
            pendingSecondaryVideoUploadIdxRef.current = idx;
            heroSecondaryVideoInputRef.current?.click();
          }}
          onOpenHeroPreviewModal={() => setPreviewModalScope('hero')}
          transferBannerToDestination={transferBannerToDestination}
          showToast={showToast}
        />
      )}

      {activeTab === 'pirata-plus' && (
        <PirataPlusSectionPanel
          embedded={embedded}
          activeDevice={activeDevice}
          resolvedPirataPlus={resolvedPirataPlus}
          updatePirataPlus={updatePirataPlus}
          resolvedHomeSectionsOrder={resolvedHomeSectionsOrder}
          handleMoveHomeSection={handleMoveHomeSection}
          setPromoDraft={scopedSetPromoDraft}
          categories={categories}
          products={products}
          showToast={showToast}
        />
      )}

      {activeTab === 'promo-blocks' && (
        <PromoBlocksSectionPanel
          embedded={embedded}
          activeDevice={activeDevice}
          promoBlocks={promoBlocks}
          activePromoBlock={activePromoBlock}
          activePromoItems={activePromoItems}
          activePromo={activePromo}
          selectedBlockIdx={selectedBlockIdx}
          setSelectedBlockIdx={setSelectedBlockIdx}
          selectedPromoIdx={selectedPromoIdx}
          setSelectedPromoIdx={setSelectedPromoIdx}
          promoManualHours={promoManualHours}
          setPromoManualHours={setPromoManualHours}
          activeEditorialSlot={activeEditorialSlot}
          setActiveEditorialSlot={setActiveEditorialSlot}
          quickAddProductId={quickAddProductId}
          setQuickAddProductId={setQuickAddProductId}
          promoVideoUploadProgress={promoVideoUploadProgress}
          isCreatingFreeCard={isCreatingFreeCard}
          setIsCreatingFreeCard={setIsCreatingFreeCard}
          freeCardUploadProgress={freeCardUploadProgress}
          freeCardDraft={freeCardDraft}
          setFreeCardDraft={setFreeCardDraft}
          quickImagePool={quickImagePool}
          categories={categories}
          selectableCategories={selectableCategories}
          products={products}
          setPromoDraft={scopedSetPromoDraft}
          rebuildPromoConfig={rebuildPromoConfig}
          updatePromoBlock={updatePromoBlock}
          updatePromoItem={updatePromoItem}
          handleToggleBlockHidden={handleToggleBlockHidden}
          handleAddPromoBlock={handleAddPromoBlock}
          handleMovePromoBlock={handleMovePromoBlock}
          handleJumpPromoBlock={handleJumpPromoBlock}
          handleDuplicatePromoBlock={handleDuplicatePromoBlock}
          handleDeletePromoBlock={handleDeletePromoBlock}
          handleQuickAddProductToBlock={handleQuickAddProductToBlock}
          applyPromoTimerHours={applyPromoTimerHours}
          updateEditorialSlot={updateEditorialSlot}
          openFreeCardCreator={openFreeCardCreator}
          buildFreeCardItemFromDraft={buildFreeCardItemFromDraft}
          handleConfirmCreateFreeCard={handleConfirmCreateFreeCard}
          handleMovePromoCard={handleMovePromoCard}
          handleJumpPromoCard={handleJumpPromoCard}
          handleDuplicatePromoCard={handleDuplicatePromoCard}
          handleDeletePromoCard={handleDeletePromoCard}
          onTriggerPromoVideoUpload={() => promoVideoInputRef.current?.click()}
          onTriggerPromoPosterUpload={() =>
            promoPosterInputRef.current?.click()
          }
          onTriggerPromoSlotUpload={(slotIdx) => {
            promoSlotTargetRef.current = slotIdx;
            promoSlotFileRef.current?.click();
          }}
          onTriggerFreeCardImageUpload={() =>
            freeCardImageInputRef.current?.click()
          }
          onTriggerFreeCardVideoUpload={() =>
            freeCardVideoInputRef.current?.click()
          }
          onOpenPromoPreviewModal={(cardOnly) => {
            setPromoModalCardOnly(cardOnly);
            setPreviewModalScope(cardOnly ? 'promo-card' : 'promo-block');
          }}
          transferBannerToDestination={transferBannerToDestination}
          showToast={showToast}
        />
      )}

      {activeTab === 'home-categories' && (
        <HomeCategoriesSectionPanel
          embedded={embedded}
          promoDraft={resolvedPromoDraft}
          setPromoDraft={scopedSetPromoDraft}
          categoriesCount={selectableCategories.length}
          onOpenCategoryBanners={onOpenCategoryBanners}
          showToast={showToast}
        />
      )}

      {/* Exact Storefront Modal Preview */}
      <BannerStorefrontPreviewModal
        isOpen={previewModalScope !== null}
        onClose={() => setPreviewModalScope(null)}
        initialViewport={activeDevice}
        title={
          previewModalScope === 'hero'
            ? `Vista Previa · Banner Principal (Placa #${selectedHeroIdx + 1})`
            : previewModalScope === 'promo-card' && promoModalCardOnly
              ? `Vista Previa · Tarjeta "${activePromo?.title || 'Promo'}"`
              : `Vista Previa · Bloque "${activePromoBlock?.title || 'Promocional'}"`
        }
        subtitle={
          previewModalScope === 'hero'
            ? 'Así se renderiza el carrusel principal completo sobre el sitio antes de guardar.'
            : activePromoBlock
              ? `Disposición real: ${activePromoBlock.desktopColumns || 6} columnas en escritorio · ${activePromoBlock.mobileColumns === 3 ? 3 : 2} columnas en móvil.`
              : undefined
        }
        onSaveAndPublish={handleSaveAll}
        saveScope={saveScope}
        onSelectSaveScope={setSaveScope}
        onSaveWithScope={handleSaveByScope}
        hasPendingDesktop={hasPendingDesktop}
        hasPendingMobile={hasPendingMobile}
        hasUnsavedChanges={hasPendingDesktop || hasPendingMobile}
        extraToolbarContent={
          previewModalScope === 'promo-block' ||
          previewModalScope === 'promo-card' ? (
            <div className="inline-flex flex-wrap items-center gap-1 max-w-full p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 border border-slate-300/70 dark:border-slate-700 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setPromoModalCardOnly(false)}
                className={`px-2 py-1 rounded-md cursor-pointer transition-colors ${
                  !promoModalCardOnly
                    ? 'bg-white dark:bg-slate-900 text-[#0284C7] dark:text-sky-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Bloque completo
              </button>
              {activePromo && (
                <button
                  type="button"
                  onClick={() => setPromoModalCardOnly(true)}
                  className={`px-2 py-1 rounded-md cursor-pointer transition-colors ${
                    promoModalCardOnly
                      ? 'bg-white dark:bg-slate-900 text-[#0284C7] dark:text-sky-300 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Solo tarjeta activa (#{selectedPromoIdx + 1})
                </button>
              )}
            </div>
          ) : undefined
        }
      >
        {(viewport) => {
          if (previewModalScope === 'hero') {
            const modalHero = resolveHeroSettingsForDevice(heroDraft, viewport);
            const modalCountdown = modalHero.countdown || DEFAULT_HERO_COUNTDOWN;
            const modalStyle = normalizeHeroStyleConfig(modalHero.style);
            const modalSecs = Array.isArray(modalHero.secondaryBanners)
              ? modalHero.secondaryBanners
              : DEFAULT_HERO_SECONDARY_BANNERS;
            return (
              <div className="pb-2">
                <HeroBanner
                  slides={modalHero.slides}
                  autoplaySeconds={0}
                  countdown={modalCountdown}
                  styleConfig={modalStyle}
                  isActive={modalHero.isActive !== false}
                  inactiveMode={modalHero.inactiveMode || 'product-grid'}
                  replacementGridTitle={modalHero.replacementGridTitle}
                  replacementGridSubtitle={modalHero.replacementGridSubtitle}
                  replacementProductIds={modalHero.replacementProductIds}
                  replacementMaxItems={modalHero.replacementMaxItems}
                  showSecondaryBanners={modalHero.showSecondaryBanners !== false}
                  secondaryBanners={modalSecs}
                  products={products}
                  initialSlideIndex={selectedHeroIdx}
                  previewViewport={viewport}
                  onSelectCategory={() => {}}
                  scrollToCatalog={() => {}}
                />
              </div>
            );
          }

          const modalPromoConfig = resolvePromoConfigForDevice(promoDraft, viewport);
          const modalPromoBlocks = resolvePromoGridBlocks(modalPromoConfig);
          const modalRawBlock =
            rawActivePromoBlock || modalPromoBlocks[selectedBlockIdx] || modalPromoBlocks[0];
          const modalResolvedBlock =
            modalPromoBlocks[selectedBlockIdx] || modalPromoBlocks[0] || modalRawBlock;
          if (!modalResolvedBlock) return null;

          const modalActiveItem =
            modalResolvedBlock.items[selectedPromoIdx] || modalResolvedBlock.items[0];
          const previewBlock: PromoGridBlock =
            promoModalCardOnly && modalActiveItem
              ? {
                  ...modalResolvedBlock,
                  items: [modalActiveItem],
                }
              : modalResolvedBlock;

          return (
            <div
              className={`${getPromoBlockWrapperClass(previewBlock.widthMode)} ${
                viewport === 'mobile' ? 'py-4' : 'py-6'
              }`}
            >
              <PromoGridBlockSection
                block={previewBlock}
                products={products}
                countdownEndTime={currentCountdown.expiresAt}
                previewViewport={viewport}
                onSelectBanner={() => {}}
              />
            </div>
          );
        }}
      </BannerStorefrontPreviewModal>
    </div>
  );
};
