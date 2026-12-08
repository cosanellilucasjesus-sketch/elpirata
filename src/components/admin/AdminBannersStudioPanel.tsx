import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CalendarClock,
  Check,
  Clock,
  Copy,
  DollarSign,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  Flame,
  Image as ImageIcon,
  Images,
  Layers,
  LayoutGrid,
  Link2,
  Maximize2,
  Monitor,
  Palette,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Square,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import {
  DEFAULT_HERO_BANNER_SETTINGS,
  DEFAULT_HERO_COUNTDOWN,
  DEFAULT_HERO_STYLE_CONFIG,
  HERO_DESIGN_OPTIONS,
  HERO_MODERN_PRESETS,
  HERO_NO_BACKGROUND_VALUE,
  HERO_SHAPE_OPTIONS,
  HERO_SIZE_OPTIONS,
  HERO_WIDTH_OPTIONS,
  HeroBannerSettings,
  HeroBannerStyleConfig,
  HeroDesignStyle,
  HeroInactiveMode,
  HeroPromoCountdownConfig,
  HeroSlideConfig,
  getDefaultCountdownExpirationISO,
  normalizeHeroDesignStyle,
  normalizeHeroStyleConfig,
  saveHeroBannerSettings,
} from '../../config/heroBannerConfig';
import {
  DEFAULT_PROMO_BANNER_CONFIG,
  PromoBannerCard,
  PromoBannerGridConfig,
  PromoBannerItem,
  PromoBannerVariant,
  PromoGridBlock,
  PromoGridBlockSection,
  PromoGridBlockStyle,
  PromoGridColumns,
  VisualCategoriesSectionStyle,
  createPromoCardFromProduct,
  parseVideoSource,
  resolvePromoGridBlocks,
  sanitizePromoLinkUrl,
  sanitizeVisualCategoriesSectionStyle,
  savePromoBannerConfig,
  syncConfigWithBlocks,
} from '../PromoBannerGrid';
import { HeroBanner } from '../HeroBanner';
import { BannerStorefrontPreviewModal } from './BannerStorefrontPreviewModal';
import { CategoryItem, Product, UploadedImage } from '../../types';
import { compressCategoryImageFileDetailed } from '../../utils/categoryBannerImages';
import { compressImageToWebp, formatFileBytes } from '../../utils/imageValidation';
import { uploadVideoWithSmartFallback } from '../../services/mediaStorage';
import {
  FLASH_TIMER_COLOR_OPTIONS,
  FlashTimerColorId,
  normalizeFlashTimerColor,
  resolveFlashTimerTheme,
} from '../../utils/timerTheme';
import { BadgeColorControl } from './BadgeColorControl';
import { ColorAlphaPicker } from './ColorAlphaPicker';
import {
  FREE_SHIPPING_COLOR_PRESETS,
  OFFER_BADGE_COLOR_PRESETS,
  getShippingLabelStyle,
  getSolidBadgeStyle,
  sanitizeHexColor,
} from '../../utils/badgeColors';
import {
  buildProductDetailHref,
  extractProductIdFromLink,
} from '../../utils/bannerLinks';

interface AdminBannersStudioPanelProps {
  heroSettings: HeroBannerSettings;
  promoConfig: PromoBannerGridConfig;
  categories: CategoryItem[];
  products: Product[];
  uploadedImages: UploadedImage[];
  onSaveHeroSettings: (next: HeroBannerSettings) => void;
  onSavePromoConfig: (next: PromoBannerGridConfig) => void;
  showToast: (msg: string) => void;
  embedded?: boolean;
  externalTab?: StudioTab;
}

export type StudioTab = 'hero' | 'promo';

const HERO_GRADIENT_PRESETS = [
  {
    label: 'Azul Oceánico → Naranja',
    value: 'from-[#0369A1] via-[#0284C7] to-[#EA580C]',
  },
  {
    label: 'Azul Marino → Celeste',
    value: 'from-[#0C4A6E] via-[#0369A1] to-[#0EA5E9]',
  },
  {
    label: 'Naranja Intenso → Azul',
    value: 'from-[#C2410C] via-[#EA580C] to-[#0284C7]',
  },
  {
    label: 'Pizarra Oscuro → Celeste',
    value: 'from-[#0F172A] via-[#1E293B] to-[#0284C7]',
  },
];

const PROMO_VARIANT_OPTIONS: { id: PromoBannerVariant; label: string }[] = [
  { id: 'editorial-promo', label: 'Banner Editorial' },
  { id: 'video-promo', label: 'Banner con Video' },
  { id: 'flash-list', label: 'Ofertas Relámpago (x3)' },
  { id: 'product-spotlight', label: 'Producto Destacado' },
];

const PROMO_THEME_OPTIONS: {
  id: NonNullable<PromoBannerItem['themeStyle']>;
  label: string;
  swatchClass: string;
}[] = [
  {
    id: 'warm-cream',
    label: 'Crema Cálido',
    swatchClass: 'bg-[#EAE5DC] border-[#D9D1C3]',
  },
  {
    id: 'flash-yellow',
    label: 'Amarillo Oferta',
    swatchClass: 'bg-[#FFE600] border-amber-400',
  },
  {
    id: 'sky-light',
    label: 'Celeste Suave',
    swatchClass: 'bg-[#DCEEFF] border-sky-300',
  },
  {
    id: 'orange-light',
    label: 'Naranja Suave',
    swatchClass: 'bg-[#FDE8D7] border-orange-300',
  },
  {
    id: 'dark-slate',
    label: 'Oscuro',
    swatchClass: 'bg-slate-900 border-slate-700',
  },
];

const BLOCK_STYLE_OPTIONS: {
  id: PromoGridBlockStyle;
  label: string;
  badgeDefault: string;
}[] = [
  { id: 'flash-offers', label: 'Ofertas Relámpago', badgeDefault: 'FLASH' },
  { id: 'featured', label: 'Destacados', badgeDefault: 'DESTACADOS' },
  { id: 'curated', label: 'Colección Especial', badgeDefault: 'ESPECIAL' },
  { id: 'neutral', label: 'Limpio Neutro', badgeDefault: '' },
];

function toDateTimeLocalValue(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromDateTimeLocalValue(localStr: string): string {
  if (!localStr) return getDefaultCountdownExpirationISO(3);
  const parsed = new Date(localStr);
  if (Number.isNaN(parsed.getTime())) return getDefaultCountdownExpirationISO(3);
  return parsed.toISOString();
}

const SwitchToggle: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}> = ({ checked, onChange, label, description }) => (
  <div className="flex items-center justify-between gap-3">
    <div className="min-w-0">
      <span className="block text-xs font-bold text-slate-900 dark:text-slate-100">
        {label}
      </span>
      {description && (
        <span className="block text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
          {description}
        </span>
      )}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0EA5E9] ${
        checked ? 'bg-[#0EA5E9]' : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition duration-200 ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);

const FlashTimerColorSelector: React.FC<{
  label?: string;
  value?: FlashTimerColorId;
  defaultColor?: FlashTimerColorId;
  onChange: (color: FlashTimerColorId) => void;
  opacity?: number;
  onOpacityChange?: (opacity: number) => void;
  onApplyAll?: () => void;
  applyAllLabel?: string;
}> = ({
  label = 'Color del temporizador',
  value,
  defaultColor = 'amber',
  onChange,
  opacity,
  onOpacityChange,
  onApplyAll,
  applyAllLabel = 'Aplicar a todos',
}) => {
  const effectiveValue = normalizeFlashTimerColor(value) || defaultColor;
  const effectiveOpacity =
    typeof opacity === 'number' && Number.isFinite(opacity)
      ? Math.max(0, Math.min(100, Math.round(opacity)))
      : 100;
  return (
    <div className="space-y-1.5 pt-2 border-t border-amber-200/60 dark:border-amber-900/40">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
          <Palette className="w-3.5 h-3.5 text-[#EA580C]" />
          <span>{label}</span>
        </span>
        {onApplyAll && (
          <button
            type="button"
            onClick={onApplyAll}
            className="px-2 py-0.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {applyAllLabel}
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {FLASH_TIMER_COLOR_OPTIONS.map((opt) => {
          const isSelected = effectiveValue === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              aria-pressed={isSelected}
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                isSelected
                  ? 'border-[#0EA5E9] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <span className={`w-3 h-3 rounded-full border shrink-0 ${opt.swatchClass}`} />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
      {onOpacityChange && (
        <div className="flex items-center gap-2 pt-1">
          <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300 shrink-0">
            Transparencia:
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={effectiveOpacity}
            aria-label={`Transparencia de ${label}`}
            onChange={(e) => onOpacityChange(Number(e.target.value))}
            className="flex-1 h-1.5 accent-[#EA580C] cursor-pointer"
          />
          <span className="text-[10px] font-bold tabular-nums text-slate-700 dark:text-slate-200 w-8 text-right">
            {effectiveOpacity}%
          </span>
        </div>
      )}
    </div>
  );
};

export const AdminBannersStudioPanel: React.FC<AdminBannersStudioPanelProps> = ({
  heroSettings,
  promoConfig,
  categories,
  products,
  uploadedImages,
  onSaveHeroSettings,
  onSavePromoConfig,
  showToast,
  embedded = false,
  externalTab,
}) => {
  const [internalTab, setInternalTab] = useState<StudioTab>('hero');
  const activeTab: StudioTab = externalTab ?? internalTab;
  const setActiveTab = setInternalTab;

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
      }
    )
  );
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
  const [promoVideoUploadProgress, setPromoVideoUploadProgress] = useState<
    number | null
  >(null);
  const [isCreatingFreeCard, setIsCreatingFreeCard] = useState(false);
  const [freeCardUploadProgress, setFreeCardUploadProgress] = useState<number | null>(null);
  const [freeCardDraft, setFreeCardDraft] = useState<{
    variant: 'product-spotlight' | 'video-promo' | 'editorial-promo';
    title: string;
    subtitle: string;
    badge: string;
    mediaMode: 'images' | 'video';
    image: string;
    videoUrl: string;
    price: string;
    originalPrice: string;
    linkUrl: string;
    ctaLabel: string;
    showFlashTimer: boolean;
  }>({
    variant: 'product-spotlight',
    title: '',
    subtitle: '',
    badge: 'DESTACADO',
    mediaMode: 'images',
    image: '',
    videoUrl: '',
    price: '',
    originalPrice: '',
    linkUrl: '',
    ctaLabel: 'Ver más',
    showFlashTimer: false,
  });

  // Storefront Exact Preview Modal State
  const [previewModalScope, setPreviewModalScope] = useState<
    'hero' | 'promo-block' | 'promo-card' | null
  >(null);
  const [promoModalCardOnly, setPromoModalCardOnly] = useState(false);

  const [heroInlineViewport, setHeroInlineViewport] = useState<'desktop' | 'mobile'>('mobile');

  const heroVideoInputRef = useRef<HTMLInputElement>(null);
  const heroImageInputRef = useRef<HTMLInputElement>(null);
  const heroMobileImageInputRef = useRef<HTMLInputElement>(null);
  const promoVideoInputRef = useRef<HTMLInputElement>(null);
  const promoPosterInputRef = useRef<HTMLInputElement>(null);
  const promoSlotFileRef = useRef<HTMLInputElement>(null);
  const promoSlotTargetRef = useRef<number>(0);
  const freeCardImageInputRef = useRef<HTMLInputElement>(null);
  const freeCardVideoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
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
    setPromoDraft(
      syncConfigWithBlocks(resolvedBlocks, promoConfig.visualCategoriesSectionStyle, {
        modularInitialized: promoConfig.modularInitialized ?? true,
        showVisualCategoriesOnHome: promoConfig.showVisualCategoriesOnHome,
      })
    );
    setSelectedBlockIdx((prev) =>
      resolvedBlocks.length > 0 ? Math.min(prev, resolvedBlocks.length - 1) : 0
    );
  }, [promoConfig]);

  const promoBlocks = resolvePromoGridBlocks(promoDraft);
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
    heroDraft.slides[selectedHeroIdx] || heroDraft.slides[0];
  const activePromo =
    activePromoItems[selectedPromoIdx] || activePromoItems[0];
  const currentCountdown: HeroPromoCountdownConfig =
    heroDraft.countdown || DEFAULT_HERO_COUNTDOWN;
  const currentHeroStyle: HeroBannerStyleConfig = normalizeHeroStyleConfig(
    heroDraft.style
  );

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

  // ---- Hero Helpers ----
  const updateSlide = (index: number, patch: Partial<HeroSlideConfig>) => {
    setHeroDraft((prev) => ({
      ...prev,
      slides: prev.slides.map((s, idx) => (idx === index ? { ...s, ...patch } : s)),
    }));
  };

  const updateHeroStyle = (patch: Partial<HeroBannerStyleConfig>) => {
    setHeroDraft((prev) => ({
      ...prev,
      style: {
        ...normalizeHeroStyleConfig(prev.style),
        ...patch,
      },
    }));
  };

  const updateCountdown = (patch: Partial<HeroPromoCountdownConfig>) => {
    setHeroDraft((prev) => ({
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
        err instanceof Error ? err.message : 'No se pudo procesar la imagen de escritorio'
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
        err instanceof Error ? err.message : 'No se pudo procesar la imagen móvil'
      );
    }
  };

  const handleAddHeroSlide = () => {
    const newSlide: HeroSlideConfig = {
      id: `slide-${Date.now()}`,
      badge: 'OFERTA DESTACADA',
      title: 'NUEVA PLACA DEL BANNER PRINCIPAL',
      subtitle: 'Configurá título, video, temporizador o colores desde este panel.',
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
    setHeroDraft((prev) => {
      const nextSlides = [...prev.slides, newSlide];
      setSelectedHeroIdx(nextSlides.length - 1);
      return { ...prev, slides: nextSlides };
    });
  };

  const handleMoveHeroSlide = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= heroDraft.slides.length) return;
    setHeroDraft((prev) => {
      const next = [...prev.slides];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, slides: next };
    });
    setSelectedHeroIdx(target);
  };

  const handleRemoveHeroSlide = (index: number) => {
    if (heroDraft.slides.length <= 1) {
      showToast('El HeroBanner requiere al menos 1 diapositiva');
      return;
    }
    setHeroDraft((prev) => ({
      ...prev,
      slides: prev.slides.filter((_, idx) => idx !== index),
    }));
    setSelectedHeroIdx((prev) => (prev >= index ? Math.max(0, prev - 1) : prev));
  };

  // ---- Promo Helpers ----
  const rebuildPromoConfig = (
    blocks: PromoGridBlock[],
    base?: Partial<PromoBannerGridConfig> | null
  ): PromoBannerGridConfig =>
    syncConfigWithBlocks(blocks, base?.visualCategoriesSectionStyle, {
      modularInitialized: true,
      showVisualCategoriesOnHome: base?.showVisualCategoriesOnHome,
    });

  const updatePromoBlock = (patch: Partial<PromoGridBlock>) => {
    setPromoDraft((prev) => {
      const blocks = resolvePromoGridBlocks(prev).map((b, idx) =>
        idx === selectedBlockIdx ? { ...b, ...patch } : b
      );
      return rebuildPromoConfig(blocks, prev);
    });
  };

  const handleToggleBlockHidden = (idx: number) => {
    const currentBlocks = resolvePromoGridBlocks(promoDraft);
    const target = currentBlocks[idx];
    if (!target) return;
    const nextHidden = !target.isHidden;
    const nextBlocks = currentBlocks.map((b, bIdx) =>
      bIdx === idx ? { ...b, isHidden: nextHidden } : b
    );
    setPromoDraft((prev) => rebuildPromoConfig(nextBlocks, prev));
    showToast(
      nextHidden
        ? `Bloque "${target.title}" ocultado temporalmente`
        : `Bloque "${target.title}" visible nuevamente en la portada`
    );
  };

  const handleAddPromoBlock = (presetStyle: PromoGridBlockStyle = 'featured') => {
    const styleInfo =
      BLOCK_STYLE_OPTIONS.find((s) => s.id === presetStyle) || BLOCK_STYLE_OPTIONS[1];
    const seedCards = products.slice(0, 4).map((prod) =>
      createPromoCardFromProduct(prod, {
        variant: 'product-spotlight',
        showFlashTimer: presetStyle === 'flash-offers',
      })
    );
    const currentBlocks = resolvePromoGridBlocks(promoDraft);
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
    setPromoDraft((prev) => rebuildPromoConfig(nextBlocks, prev));
    setSelectedBlockIdx(nextBlocks.length - 1);
    setSelectedPromoIdx(0);
    showToast(`Bloque "${newBlock.title}" agregado`);
  };

  const handleMovePromoBlock = (index: number, dir: -1 | 1) => {
    const currentBlocks = resolvePromoGridBlocks(promoDraft);
    const target = index + dir;
    if (target < 0 || target >= currentBlocks.length) return;
    const nextBlocks = [...currentBlocks];
    const [moved] = nextBlocks.splice(index, 1);
    nextBlocks.splice(target, 0, moved);
    setPromoDraft((prev) => rebuildPromoConfig(nextBlocks, prev));
    setSelectedBlockIdx(target);
  };

  const handleDuplicatePromoBlock = (index: number) => {
    const currentBlocks = resolvePromoGridBlocks(promoDraft);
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
    setPromoDraft((prev) => rebuildPromoConfig(nextBlocks, prev));
    setSelectedBlockIdx(index + 1);
    setSelectedPromoIdx(0);
    showToast('Bloque duplicado');
  };

  const handleDeletePromoBlock = (idx: number) => {
    const currentBlocks = resolvePromoGridBlocks(promoDraft);
    const nextBlocks = currentBlocks.filter((_, bIdx) => bIdx !== idx);
    setPromoDraft((prev) => rebuildPromoConfig(nextBlocks, prev));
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
    setPromoDraft((prev) => {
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
    setPromoDraft((prev) => {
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
      image: slots[0] || cleaned[0] || activePromo.image,
    });
  };

  const handlePromoSlotImageUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const targetSlot = promoSlotTargetRef.current;
    try {
      const res = await compressCategoryImageFileDetailed(file, 1080);
      if (res.dataUrl) {
        if (activePromo?.variant === 'editorial-promo') {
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
      price: '',
      originalPrice: '',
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
        variant: prev.variant === 'editorial-promo' ? 'editorial-promo' : 'video-promo',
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
    const cleanTitle = freeCardDraft.title.trim() || 'Nueva Tarjeta Libre';
    return {
      id: `promo-free-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      variant: freeCardDraft.variant,
      isFreeCard: true,
      productId: undefined,
      badge: freeCardDraft.badge.trim(),
      title: cleanTitle,
      subtitle: freeCardDraft.subtitle.trim(),
      installmentsText: '',
      ctaLabel: freeCardDraft.ctaLabel.trim() || 'Ver más',
      image: cleanImg,
      images: cleanImg ? [cleanImg] : undefined,
      videoUrl: cleanVideo,
      mediaMode: cleanVideo && freeCardDraft.mediaMode === 'video' ? 'video' : 'images',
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
    if (!freeCardDraft.title.trim()) {
      showToast('Ingresá un título para crear la Tarjeta Libre');
      return;
    }
    const newItem = buildFreeCardItemFromDraft();
    setPromoDraft((prev) => {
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
    if (!activePromoBlock || target < 0 || target >= activePromoBlock.items.length) return;
    setPromoDraft((prev) => {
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

  const handleDuplicatePromoCard = (index: number) => {
    const source = activePromoBlock?.items[index];
    if (!source) return;
    const copy: PromoBannerItem = {
      ...source,
      id: `promo-${Date.now()}`,
      title: `${source.title} (copia)`,
    };
    setPromoDraft((prev) => {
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
    setPromoDraft((prev) => {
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

  // ---- Save & Restore All ----
  const handleSaveAll = () => {
    const cleanSeconds = Math.max(
      0,
      Math.min(60, Number(heroDraft.autoplaySeconds) || 0)
    );
    const cleanedSlides: HeroSlideConfig[] = heroDraft.slides.map((s, idx) => {
      const customOn =
        typeof s.customColorsEnabled === 'boolean'
          ? s.customColorsEnabled
          : s.bgGradient !== HERO_NO_BACKGROUND_VALUE;
      const cleanProdId = s.productId?.trim() || undefined;
      const cleanSecProdId = s.secondaryProductId?.trim() || undefined;
      return {
        ...s,
        id: s.id || `slide-${idx + 1}`,
        title: s.title.trim() || `Placa ${idx + 1}`,
        image: s.image.trim() || '/assets/aistudio/1794456050777_22d370c3.jpg',
        mobileImage: s.mobileImage?.trim() || undefined,
        videoUrl: s.videoUrl?.trim() || undefined,
        mediaMode:
          s.mediaMode === 'video' && s.videoUrl?.trim() ? 'video' : 'image',
        productId: cleanProdId,
        linkUrl: s.linkUrl?.trim() || (cleanProdId ? buildProductDetailHref(cleanProdId) : undefined),
        secondaryProductId: cleanSecProdId,
        secondaryLinkUrl:
          s.secondaryLinkUrl?.trim() ||
          (cleanSecProdId ? buildProductDetailHref(cleanSecProdId) : undefined),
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

    const heroPayload: HeroBannerSettings = {
      isActive: heroDraft.isActive !== false,
      inactiveMode:
        heroDraft.inactiveMode === 'hidden' ? 'hidden' : 'product-grid',
      replacementGridTitle:
        heroDraft.replacementGridTitle?.trim() || undefined,
      replacementGridSubtitle:
        heroDraft.replacementGridSubtitle?.trim() || undefined,
      replacementProductIds: Array.isArray(heroDraft.replacementProductIds)
        ? heroDraft.replacementProductIds.slice(0, 8)
        : undefined,
      replacementMaxItems:
        typeof heroDraft.replacementMaxItems === 'number' &&
        Number.isFinite(heroDraft.replacementMaxItems)
          ? Math.max(2, Math.min(8, Math.round(heroDraft.replacementMaxItems)))
          : 4,
      autoplaySeconds: cleanSeconds,
      slides: cleanedSlides,
      style: normalizeHeroStyleConfig(heroDraft.style),
      countdown: {
        enabled: Boolean(currentCountdown.enabled),
        title: currentCountdown.title.trim() || DEFAULT_HERO_COUNTDOWN.title,
        expiresAt:
          currentCountdown.expiresAt || getDefaultCountdownExpirationISO(3),
        timerColor: normalizeFlashTimerColor(currentCountdown.timerColor),
        timerOpacity:
          typeof currentCountdown.timerOpacity === 'number' &&
          Number.isFinite(currentCountdown.timerOpacity)
            ? Math.max(0, Math.min(100, Math.round(currentCountdown.timerOpacity)))
            : undefined,
        bgColor: sanitizeHexColor(currentCountdown.bgColor),
        bgColorEnd: sanitizeHexColor(currentCountdown.bgColorEnd),
      },
    };

    const cleanedBlocks = resolvePromoGridBlocks(promoDraft).map((b) => ({
      ...b,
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
        const isFree = Boolean(item.isFreeCard);
        return {
          ...item,
          isFreeCard: isFree || undefined,
          productId: isFree ? undefined : item.productId,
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
            typeof item.timerOpacity === 'number' && Number.isFinite(item.timerOpacity)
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
    }));
    const promoPayload: PromoBannerGridConfig = syncConfigWithBlocks(
      cleanedBlocks,
      promoDraft.visualCategoriesSectionStyle,
      {
        modularInitialized: true,
        showVisualCategoriesOnHome: promoDraft.showVisualCategoriesOnHome,
      }
    );

    const heroOk = saveHeroBannerSettings(heroPayload);
    const promoOk = savePromoBannerConfig(promoPayload);
    setHeroDraft(heroPayload);
    setPromoDraft(promoPayload);
    onSaveHeroSettings(heroPayload);
    onSavePromoConfig(promoPayload);

    if (!heroOk || !promoOk) {
      showToast(
        'Aplicado en esta sesión. Algún archivo supera el límite local del navegador.'
      );
    } else {
      showToast('Configuración de HeroBanner y PromoBannerGrid guardada');
    }
  };

  const handleRestoreTabDefaults = () => {
    if (activeTab === 'hero') {
      setHeroDraft(DEFAULT_HERO_BANNER_SETTINGS);
      setSelectedHeroIdx(0);
      saveHeroBannerSettings(DEFAULT_HERO_BANNER_SETTINGS);
      onSaveHeroSettings(DEFAULT_HERO_BANNER_SETTINGS);
      showToast('HeroBanner restaurado a los valores originales');
    } else {
      const restored = syncConfigWithBlocks(
        resolvePromoGridBlocks(DEFAULT_PROMO_BANNER_CONFIG),
        promoDraft.visualCategoriesSectionStyle,
        {
          modularInitialized: false,
          showVisualCategoriesOnHome: true,
        }
      );
      setPromoDraft(restored);
      setSelectedBlockIdx(0);
      setSelectedPromoIdx(0);
      savePromoBannerConfig(restored);
      onSavePromoConfig(restored);
      showToast('Bloques de cuadrícula restaurados a los valores originales');
    }
  };

  const quickImagePool = [
    ...uploadedImages.map((img) => ({ src: img.dataUrl, label: img.name })),
    ...products.slice(0, 8).map((p) => ({ src: p.image, label: p.title })),
  ].slice(0, 10);

  return (
    <div className={embedded ? 'space-y-3 min-w-0 max-w-full' : 'space-y-5 min-w-0 max-w-full'}>
      {embedded ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
            <span className="font-bold text-slate-900 dark:text-white">
              {activeTab === 'hero'
                ? 'Carrusel Principal (Hero)'
                : 'Cuadrículas Promocionales'}
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
              ·
            </span>
            <span>
              {activeTab === 'hero'
                ? `${heroDraft.slides.length} ${
                    heroDraft.slides.length === 1 ? 'placa' : 'placas'
                  } · Autoplay ${heroDraft.autoplaySeconds}s`
                : `${promoBlocks.length} ${
                    promoBlocks.length === 1 ? 'bloque' : 'bloques'
                  } · ${activePromoItems.length} tarjetas en bloque activo`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 max-w-full">
            <button
              type="button"
              onClick={() => {
                if (activeTab === 'hero') {
                  setPreviewModalScope('hero');
                } else {
                  setPromoModalCardOnly(false);
                  setPreviewModalScope('promo-block');
                }
              }}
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
              <span>
                {activeTab === 'hero' ? 'Restaurar portada' : 'Restaurar bloques'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleSaveAll}
              className="min-h-[34px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Guardar y publicar</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Header Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Images className="w-5 h-5 text-[#0EA5E9]" />
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                  Banners de Portada
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Administrá desde un único lugar el carrusel principal de inicio y todos los bloques dinámicos de cuadrícula promocional.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <button
                type="button"
                onClick={() => {
                  if (activeTab === 'hero') {
                    setPreviewModalScope('hero');
                  } else {
                    setPromoModalCardOnly(false);
                    setPreviewModalScope('promo-block');
                  }
                }}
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
                <span>
                  {activeTab === 'hero' ? 'Restaurar portada' : 'Restaurar bloques'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleSaveAll}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold shadow-xs transition-colors whitespace-nowrap cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Guardar y publicar</span>
              </button>
            </div>
          </div>

          {/* Studio Tabs */}
          <div
            role="tablist"
            aria-label="Sección de banners de portada a configurar"
            className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'hero'}
              onClick={() => setActiveTab('hero')}
              className={`min-h-[44px] px-4 py-2.5 rounded-lg text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                activeTab === 'hero'
                  ? 'bg-[#0EA5E9] text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Images className="w-4 h-4" />
                <span>Banner Principal</span>
              </span>
              <span
                className={`text-[11px] tabular-nums ${
                  activeTab === 'hero'
                    ? 'text-white/90'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {heroDraft.slides.length}{' '}
                {heroDraft.slides.length === 1 ? 'placa' : 'placas'}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'promo'}
              onClick={() => setActiveTab('promo')}
              className={`min-h-[44px] px-4 py-2.5 rounded-lg text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                activeTab === 'promo'
                  ? 'bg-[#0EA5E9] text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <LayoutGrid className="w-4 h-4" />
                <span>Bloques Promocionales y Cuadrículas</span>
              </span>
              <span
                className={`text-[11px] tabular-nums ${
                  activeTab === 'promo'
                    ? 'text-white/90'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {promoBlocks.length} {promoBlocks.length === 1 ? 'bloque' : 'bloques'}
              </span>
            </button>
          </div>
        </>
      )}

      {/* ====================================================================
          TAB 1: HEROBANNER CONFIGURATION
         ==================================================================== */}
      {activeTab === 'hero' && (
        <div className={embedded ? 'space-y-3 text-xs' : 'space-y-5 text-xs'}>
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

          {/* Adaptable Hero Switch + Inactive Behavior (Hide or Product Grid) */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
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
              description="En escritorio reduce su altura al 50% con video centrado. Desactivalo para ocultarlo o mostrar una cuadrícula de productos en su lugar."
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
                            ? 'border-[#0EA5E9] bg-sky-50 dark:bg-sky-950/50 text-[#0284C7] dark:text-sky-300'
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
                                    ? 'bg-[#0284C7] text-white'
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
                                      ? 'border-[#0EA5E9] bg-sky-100 dark:bg-sky-950 text-[#0284C7] dark:text-sky-300'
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

          {/* Global Hero Bar: Autoplay + Global Countdown Switch */}
          <div className={embedded ? 'grid grid-cols-1 lg:grid-cols-2 gap-3' : 'grid grid-cols-1 lg:grid-cols-2 gap-4'}>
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
          </div>

          {/* Modern Hero Designs, Sizes & Shapes Selector */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
            {(() => {
              const isCleanDesign = currentHeroStyle.designStyle === 'clean-image';
              const isNoShape = currentHeroStyle.shapePreset === 'none';
              return (
                <>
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
                            ? 'border-[#0EA5E9] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-[#0EA5E9] hover:text-[#0284C7]'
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
                                ? 'border-[#0EA5E9] bg-sky-50/90 dark:bg-sky-950/50 ring-1 ring-[#0EA5E9]/40'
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
                              ? 'border-[#0EA5E9] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-[#0EA5E9]'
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
                            ? 'border-[#0EA5E9] bg-sky-50 dark:bg-sky-950/50 text-[#0284C7] dark:text-sky-300'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                        }`}
                      >
                        {/* Mini layout schematic */}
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
                                ? 'border-[#0EA5E9] bg-sky-50 dark:bg-sky-950/50 text-[#0284C7] dark:text-sky-300'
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
                            onClick={() => updateHeroStyle({ widthMode: w.id })}
                            className={`px-2.5 py-1 rounded-lg border flex items-center justify-between transition-colors cursor-pointer ${
                              selected
                                ? 'border-[#0EA5E9] bg-sky-50 dark:bg-sky-950/50 text-[#0284C7] dark:text-sky-300'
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
                          ? 'border-[#0EA5E9] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-[#0EA5E9]'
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
                              ? 'border-[#0EA5E9] bg-sky-50 dark:bg-sky-950/50 text-[#0284C7] dark:text-sky-300'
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
                </>
              );
            })()}
          </section>

          {/* Hero Slides Selector Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {heroDraft.slides.map((s, idx) => {
                  const selected = idx === selectedHeroIdx;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedHeroIdx(idx)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-left transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                        selected
                          ? 'border-[#0EA5E9] bg-sky-50 dark:bg-sky-950/50 text-[#0284C7] dark:text-sky-300 font-bold'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium'
                      }`}
                    >
                      <span className="text-[10px] opacity-75">#{idx + 1}</span>
                      <span className="max-w-[140px] truncate">
                        {s.title || `Diapositiva ${idx + 1}`}
                      </span>
                      {s.showTimer && (
                        <Clock className="w-3 h-3 text-[#EA580C]" />
                      )}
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
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      Vista previa en vivo (Placa #{selectedHeroIdx + 1})
                    </span>
                    <div className="flex flex-wrap items-center gap-1 max-w-full">
                      <div
                        role="group"
                        aria-label="Cambiar vista previa entre escritorio y móvil"
                        className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 mr-1"
                      >
                        <button
                          type="button"
                          onClick={() => setHeroInlineViewport('desktop')}
                          aria-pressed={heroInlineViewport === 'desktop'}
                          className={`min-h-[28px] inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold cursor-pointer transition-colors ${
                            heroInlineViewport === 'desktop'
                              ? 'bg-white dark:bg-slate-900 text-[#0284C7] dark:text-sky-300 shadow-2xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                          }`}
                        >
                          <Monitor className="w-3 h-3" />
                          <span>PC</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setHeroInlineViewport('mobile')}
                          aria-pressed={heroInlineViewport === 'mobile'}
                          className={`min-h-[28px] inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold cursor-pointer transition-colors ${
                            heroInlineViewport === 'mobile'
                              ? 'bg-white dark:bg-slate-900 text-[#0284C7] dark:text-sky-300 shadow-2xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                          }`}
                        >
                          <Smartphone className="w-3 h-3" />
                          <span>Móvil</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreviewModalScope('hero')}
                        className="min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 text-[#0284C7] dark:text-sky-300 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 mr-1"
                        title="Abrir vista previa exacta con dimensiones del sitio"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Vista Previa</span>
                      </button>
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

                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-950/60 overflow-hidden pb-1">
                    <HeroBanner
                      slides={[activeSlide]}
                      autoplaySeconds={0}
                      countdown={{ enabled: false, title: '', expiresAt: '' }}
                      styleConfig={currentHeroStyle}
                      isActive={heroDraft.isActive !== false}
                      inactiveMode={heroDraft.inactiveMode || 'product-grid'}
                      replacementGridTitle={heroDraft.replacementGridTitle}
                      replacementGridSubtitle={heroDraft.replacementGridSubtitle}
                      replacementProductIds={heroDraft.replacementProductIds}
                      replacementMaxItems={heroDraft.replacementMaxItems}
                      products={products}
                      previewViewport={heroInlineViewport}
                      onSelectCategory={() => {}}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10.5px] text-slate-500 dark:text-slate-400 px-0.5">
                    <span className="inline-flex items-center gap-1">
                      {heroInlineViewport === 'mobile' ? (
                        <>
                          <Smartphone className="w-3 h-3 text-[#0EA5E9]" />
                          <span>
                            {activeSlide.mobileImage?.trim()
                              ? 'Mostrando imagen optimizada para móvil'
                              : 'Sin imagen móvil: heredando imagen de escritorio'}
                          </span>
                        </>
                      ) : (
                        <>
                          <Monitor className="w-3 h-3 text-[#0EA5E9]" />
                          <span>Mostrando imagen de escritorio (≥ 640px)</span>
                        </>
                      )}
                    </span>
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
                              activeSlide.bgGradient ===
                                HERO_NO_BACKGROUND_VALUE)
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
                                  ? 'bg-[#0284C7] border-[#0284C7] text-white'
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
                              className="px-2.5 py-1 rounded-md bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold text-[11px] cursor-pointer"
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
                                Math.round(
                                  (parsed.getTime() - Date.now()) / 3600_000
                                )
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

                  {/* 3. Video Upload (Existing Storage) & Image */}
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
                        <Film className="w-4 h-4 text-[#0EA5E9]" />
                        <span>Archivo de video e imagen</span>
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={heroVideoUploadProgress !== null}
                          onClick={() => heroVideoInputRef.current?.click()}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0EA5E9] hover:bg-[#0284C7] disabled:opacity-60 text-white text-[11px] font-bold cursor-pointer"
                        >
                          <Upload className="w-3 h-3" />
                          <span>
                            {heroVideoUploadProgress !== null
                              ? `Subiendo ${heroVideoUploadProgress}%`
                              : 'Subir video'}
                          </span>
                        </button>
                        {activeSlide.videoUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              updateSlide(selectedHeroIdx, {
                                videoUrl: '',
                                mediaMode: 'image',
                              });
                              showToast('Video quitado');
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 text-[11px] font-bold cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                            <span>Quitar video</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {heroVideoUploadProgress !== null && (
                      <div className="space-y-1">
                        <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className="h-full bg-[#0EA5E9] transition-all duration-200"
                            style={{ width: `${heroVideoUploadProgress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                      <button
                        type="button"
                        onClick={() =>
                          updateSlide(selectedHeroIdx, { mediaMode: 'image' })
                        }
                        className={`py-1.5 rounded-md font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                          activeSlide.mediaMode !== 'video'
                            ? 'bg-white dark:bg-slate-900 text-[#0284C7] shadow-2xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>Mostrar imagen</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateSlide(selectedHeroIdx, { mediaMode: 'video' })
                        }
                        className={`py-1.5 rounded-md font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                          activeSlide.mediaMode === 'video'
                            ? 'bg-white dark:bg-slate-900 text-[#0284C7] shadow-2xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <Film className="w-3.5 h-3.5" />
                        <span>Mostrar video</span>
                      </button>
                    </div>

                    <input
                      type="text"
                      value={
                        activeSlide.videoUrl?.startsWith('data:video/')
                          ? '[Archivo de video guardado en almacenamiento local]'
                          : activeSlide.videoUrl?.startsWith('blob:')
                            ? '[Video temporal de esta sesión]'
                            : activeSlide.videoUrl || ''
                      }
                      onChange={(e) => {
                        const val = e.target.value;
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
                      placeholder="URL Cloudinary / MP4 / YouTube / Vimeo o usá Subir video..."
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-[11px] text-slate-900 dark:text-white"
                    />
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      Compatible con videos de Cloudinary (<code className="font-mono">res.cloudinary.com/.../video/upload/...</code>), reproducción automática y ajuste 100% cover sin deformación.
                    </p>

                    {/* Imagen para Escritorio (PC / Tablet) */}
                    <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-100">
                          <Monitor className="w-3.5 h-3.5 text-[#0EA5E9]" />
                          <span>Imagen para Escritorio (PC / Tablet ≥ 640px)</span>
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                          Panorámica recomendada · WebP automático
                        </span>
                      </div>
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                        <div className="w-14 h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
                          {activeSlide.image ? (
                            <img
                              src={activeSlide.image}
                              alt="Vista escritorio"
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
                            setHeroInlineViewport('desktop');
                          }}
                          placeholder="URL o ruta de imagen para escritorio / póster..."
                          className="flex-1 min-w-0 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-[11px] text-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => heroImageInputRef.current?.click()}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-[11px] cursor-pointer whitespace-nowrap"
                        >
                          <Upload className="w-3 h-3" />
                          <span>Subir foto PC</span>
                        </button>
                      </div>
                    </div>

                    {/* Imagen dedicada para Móvil (< 640px) */}
                    <div className="p-2.5 rounded-lg border border-sky-200/80 dark:border-sky-900/50 bg-sky-50/45 dark:bg-sky-950/20 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-100">
                          <Smartphone className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400" />
                          <span>Imagen para Móvil (&lt; 640px · Opcional)</span>
                        </span>
                        <span className="text-[10px] font-medium text-[#0284C7] dark:text-sky-300">
                          {activeSlide.mobileImage?.trim()
                            ? 'Activa · Optimiza velocidad móvil'
                            : 'Si está vacío usa la de escritorio'}
                        </span>
                      </div>
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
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
                              mobileImage: e.target.value,
                            });
                            if (e.target.value.trim()) {
                              setHeroInlineViewport('mobile');
                            }
                          }}
                          placeholder="URL o subí imagen compacta solo para teléfonos (máx. 720px WebP)..."
                          className="flex-1 min-w-0 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-[11px] text-slate-900 dark:text-white"
                        />
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => heroMobileImageInputRef.current?.click()}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#0EA5E9] hover:bg-[#0284C7] text-white font-semibold text-[11px] cursor-pointer whitespace-nowrap"
                          >
                            <Upload className="w-3 h-3" />
                            <span>Subir foto Móvil</span>
                          </button>
                          {activeSlide.mobileImage?.trim() && (
                            <button
                              type="button"
                              onClick={() => {
                                updateSlide(selectedHeroIdx, {
                                  mobileImage: undefined,
                                });
                                showToast(
                                  'Imagen móvil quitada (usará la de escritorio)'
                                );
                              }}
                              title="Quitar imagen móvil"
                              aria-label="Quitar imagen móvil"
                              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 font-semibold text-[11px] cursor-pointer whitespace-nowrap"
                            >
                              <X className="w-3 h-3" />
                              <span>Quitar</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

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
                        Botón Principal
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={activeSlide.ctaText}
                          onChange={(e) =>
                            updateSlide(selectedHeroIdx, {
                              ctaText: e.target.value,
                            })
                          }
                          className="w-1/2 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                        />
                        <select
                          value={activeSlide.targetCategory}
                          onChange={(e) =>
                            updateSlide(selectedHeroIdx, {
                              targetCategory: e.target.value,
                            })
                          }
                          className="w-1/2 px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white cursor-pointer"
                        >
                          {categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Botón Secundario
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={activeSlide.secondaryCta}
                          onChange={(e) =>
                            updateSlide(selectedHeroIdx, {
                              secondaryCta: e.target.value,
                            })
                          }
                          placeholder="Vacío = ocultar"
                          className="w-1/2 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                        />
                        <select
                          value={activeSlide.secondaryCategory}
                          onChange={(e) =>
                            updateSlide(selectedHeroIdx, {
                              secondaryCategory: e.target.value,
                            })
                          }
                          className="w-1/2 px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white cursor-pointer"
                        >
                          {categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Destino dinámico al producto al hacer clic en banner o CTA */}
                    <div className="sm:col-span-2 p-2.5 rounded-lg border border-sky-200/80 dark:border-sky-900/50 bg-sky-50/45 dark:bg-sky-950/20 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-100">
                          <Link2 className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400" />
                          <span>Enlace dinámico al producto (clic en banner o botón)</span>
                        </span>
                        {activeSlide.productId && (
                          <span className="text-[10px] font-semibold text-[#0284C7] dark:text-sky-300">
                            Abre producto directo: {activeSlide.productId}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                            Producto principal al hacer clic
                          </label>
                          <select
                            value={activeSlide.productId || ''}
                            onChange={(e) => {
                              const nextProdId = e.target.value || undefined;
                              const isAutoOrEmpty =
                                !activeSlide.linkUrl?.trim() ||
                                Boolean(extractProductIdFromLink(activeSlide.linkUrl));
                              updateSlide(selectedHeroIdx, {
                                productId: nextProdId,
                                linkUrl: isAutoOrEmpty
                                  ? nextProdId
                                    ? buildProductDetailHref(nextProdId)
                                    : undefined
                                  : activeSlide.linkUrl,
                              });
                            }}
                            className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white cursor-pointer"
                          >
                            <option value="">Usar categoría destino / enlace manual</option>
                            {products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.title.slice(0, 44)}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                            Enlace dinámico personalizado (opcional)
                          </label>
                          <input
                            type="text"
                            value={activeSlide.linkUrl || ''}
                            onChange={(e) =>
                              updateSlide(selectedHeroIdx, {
                                linkUrl: e.target.value,
                              })
                            }
                            placeholder={
                              activeSlide.productId
                                ? buildProductDetailHref(activeSlide.productId)
                                : '?productId=PIR-1001, #ofertas o https://...'
                            }
                            className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white"
                          />
                        </div>
                        {activeSlide.secondaryCta && (
                          <div className="sm:col-span-2">
                            <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                              Producto opcional para el Botón Secundario
                            </label>
                            <select
                              value={activeSlide.secondaryProductId || ''}
                              onChange={(e) => {
                                const nextSecId = e.target.value || undefined;
                                updateSlide(selectedHeroIdx, {
                                  secondaryProductId: nextSecId,
                                  secondaryLinkUrl: nextSecId
                                    ? buildProductDetailHref(nextSecId)
                                    : undefined,
                                });
                              }}
                              className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white cursor-pointer"
                            >
                              <option value="">Usar categoría secundaria ({activeSlide.secondaryCategory || 'all'})</option>
                              {products.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.title.slice(0, 44)}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 2: PROMOBANNERGRID CONFIGURATION
         ==================================================================== */}
      {activeTab === 'promo' && (
        <div
          className={
            embedded
              ? 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-4 space-y-3.5 text-xs'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5 text-xs'
          }
        >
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
              handlePromoPosterUpload(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
          <input
            ref={promoSlotFileRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              handlePromoSlotImageUpload(e.target.files);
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

          {/* Modular Home Blocks Manager */}
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-bold text-slate-800 dark:text-slate-100">
                  Gestor de Bloques Modulares ({promoBlocks.length} bloques · orden en Inicio):
                </span>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Añadí, ocultá temporalmente, reordená o eliminá bloques promocionales de la página principal.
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
                  className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0EA5E9] hover:bg-[#0284C7] text-white font-bold cursor-pointer whitespace-nowrap"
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
                          ? 'border-[#0EA5E9] bg-sky-50/90 dark:bg-sky-950/45'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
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
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-extrabold text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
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

            {activePromoBlock && (
              <div className="space-y-3 pt-2 border-t border-slate-200/80 dark:border-slate-700">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-800 dark:text-slate-100">
                    Editando Bloque #{selectedBlockIdx + 1}: {activePromoBlock.title}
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
                      onClick={() => {
                        setPromoModalCardOnly(false);
                        setPreviewModalScope('promo-block');
                      }}
                      className="min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 text-[#0284C7] dark:text-sky-300 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 mr-1"
                      title="Ver cómo se verá este bloque promocional en la tienda"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Vista Previa</span>
                    </button>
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
                  <div className="lg:col-span-5">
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

                {/* Color de fondo, borde y texto del bloque (Ofertas Relámpago / Productos Destacados) */}
                <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/70 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5 text-[#0EA5E9]" />
                      <span>Color de fondo del bloque (con transparencia)</span>
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {promoBlocks.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextBg1 = sanitizeHexColor(activePromoBlock.bgColor);
                            const nextBg2 = sanitizeHexColor(activePromoBlock.bgColorEnd);
                            const nextBorder = sanitizeHexColor(activePromoBlock.borderColor);
                            setPromoDraft((prev) => {
                              const nextBlocks = resolvePromoGridBlocks(prev).map((b) => ({
                                ...b,
                                bgColor: nextBg1,
                                bgColorEnd: nextBg2,
                                borderColor: nextBorder,
                              }));
                              return syncConfigWithBlocks(
                                nextBlocks,
                                prev.visualCategoriesSectionStyle
                              );
                            });
                            showToast(
                              'Fondo y borde aplicados a todos los bloques (Ofertas Relámpago, Destacados y Colecciones)'
                            );
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <span>Aplicar fondo a todos los bloques</span>
                        </button>
                      )}
                      {(activePromoBlock.bgColor ||
                        activePromoBlock.bgColorEnd ||
                        activePromoBlock.borderColor ||
                        activePromoBlock.titleColor ||
                        activePromoBlock.subtitleColor ||
                        activePromoBlock.badgeColor) && (
                        <button
                          type="button"
                          onClick={() =>
                            updatePromoBlock({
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
                                ? 'bg-[#0284C7] border-[#0284C7] text-white'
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
                        onChange={(color) =>
                          updatePromoBlock({ timerColor: color })
                        }
                        opacity={activePromoBlock.timerOpacity ?? 100}
                        onOpacityChange={(val) =>
                          updatePromoBlock({ timerOpacity: val })
                        }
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
            )}
          </div>

          {/* Categorías del catálogo (bloque en Inicio y vista Categorías) */}
          {(() => {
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
              catSec.bgColor ||
                catSec.bgColorEnd ||
                catSec.borderColor ||
                catSec.titleColor ||
                catSec.iconColor ||
                catSec.actionColor
            );
            return (
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
                      <LayoutGrid className="w-3.5 h-3.5 text-[#0EA5E9]" />
                      <span>
                        Categorías del catálogo — Visibilidad y estilo en Inicio
                      </span>
                    </span>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Podés mostrar u ocultar la sección de categorías en la portada y personalizar sus colores.
                    </p>
                  </div>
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
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Restaurar bloque</span>
                    </button>
                  )}
                </div>

                <div className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700">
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
            );
          })()}

          {/* Columns & Quick Add Product */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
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
                    ? 'bg-[#0284C7] border-[#0284C7] text-white'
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
                  {/* Style selector */}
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
                              ? 'bg-[#0284C7] text-white shadow-2xs'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Title, Subtitle, Badge */}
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

                  {/* Price & Destination Link */}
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
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Enlace de destino (URL o sección)
                      </label>
                      <input
                        type="text"
                        value={freeCardDraft.linkUrl}
                        onChange={(e) =>
                          setFreeCardDraft((prev) => ({
                            ...prev,
                            linkUrl: e.target.value,
                          }))
                        }
                        placeholder="https://..., #ofertas, #catalogo o #categoria:hogar"
                        className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                      />
                      <div className="flex flex-wrap items-center gap-1 mt-1">
                        {[
                          { label: '#ofertas', value: '#ofertas' },
                          { label: '#catalogo', value: '#catalogo' },
                          ...(selectableCategories[0]
                            ? [
                                {
                                  label: `#${selectableCategories[0].label}`,
                                  value: `#categoria:${selectableCategories[0].id}`,
                                },
                              ]
                            : []),
                        ].map((chip) => (
                          <button
                            key={chip.value}
                            type="button"
                            onClick={() =>
                              setFreeCardDraft((prev) => ({
                                ...prev,
                                linkUrl: chip.value,
                              }))
                            }
                            className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:border-[#0EA5E9] cursor-pointer"
                          >
                            {chip.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Image or Video */}
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/85 dark:bg-slate-900/80 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-800 dark:text-slate-100">
                        Imagen o Video
                      </span>
                      <div className="inline-flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md">
                        <button
                          type="button"
                          onClick={() =>
                            setFreeCardDraft((prev) => ({ ...prev, mediaMode: 'images' }))
                          }
                          className={`px-2.5 py-1 rounded text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                            freeCardDraft.mediaMode !== 'video'
                              ? 'bg-white dark:bg-slate-900 text-[#0284C7] shadow-2xs'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <ImageIcon className="w-3 h-3" />
                          <span>Imagen</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFreeCardDraft((prev) => ({
                              ...prev,
                              mediaMode: 'video',
                              variant:
                                prev.variant === 'product-spotlight'
                                  ? 'video-promo'
                                  : prev.variant,
                            }))
                          }
                          className={`px-2.5 py-1 rounded text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                            freeCardDraft.mediaMode === 'video'
                              ? 'bg-white dark:bg-slate-900 text-[#0284C7] shadow-2xs'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <Film className="w-3 h-3" />
                          <span>Video</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                      <input
                        type="text"
                        value={freeCardDraft.image}
                        onChange={(e) =>
                          setFreeCardDraft((prev) => ({ ...prev, image: e.target.value }))
                        }
                        placeholder="URL de imagen o portada (opcional si usás video)..."
                        className="flex-1 min-w-0 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md text-[11px] text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => freeCardImageInputRef.current?.click()}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-[11px] cursor-pointer whitespace-nowrap"
                      >
                        <Upload className="w-3 h-3" />
                        <span>Subir imagen</span>
                      </button>
                    </div>

                    {freeCardDraft.mediaMode === 'video' && (
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                          <input
                            type="text"
                            value={freeCardDraft.videoUrl}
                            onChange={(e) =>
                              setFreeCardDraft((prev) => ({
                                ...prev,
                                videoUrl: e.target.value,
                                mediaMode: e.target.value.trim() ? 'video' : prev.mediaMode,
                              }))
                            }
                            placeholder="URL Cloudinary / MP4 / YouTube / Vimeo..."
                            className="flex-1 min-w-0 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md text-[11px] text-slate-900 dark:text-white"
                          />
                          <button
                            type="button"
                            disabled={freeCardUploadProgress !== null}
                            onClick={() => freeCardVideoInputRef.current?.click()}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#0EA5E9] hover:bg-[#0284C7] disabled:opacity-60 text-white font-bold text-[11px] cursor-pointer whitespace-nowrap"
                          >
                            <Upload className="w-3 h-3" />
                            <span>
                              {freeCardUploadProgress !== null
                                ? `Subiendo ${freeCardUploadProgress}%`
                                : 'Subir video'}
                            </span>
                          </button>
                        </div>
                        {freeCardUploadProgress !== null && (
                          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                            <div
                              className="h-full bg-[#0EA5E9] transition-all duration-200"
                              style={{ width: `${freeCardUploadProgress}%` }}
                            />
                          </div>
                        )}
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
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer shadow-xs"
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
                      ? 'border-[#0EA5E9] bg-sky-50 dark:bg-sky-950/50 text-[#0284C7] dark:text-sky-300 font-bold'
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
                      onClick={() => {
                        setPromoModalCardOnly(true);
                        setPreviewModalScope('promo-card');
                      }}
                      className="min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 text-[#0284C7] dark:text-sky-300 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 mr-1"
                      title="Abrir modal de vista previa con dimensiones reales de esta tarjeta"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Vista Previa</span>
                    </button>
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

                <div className="max-w-[240px] mx-auto">
                  <PromoBannerCard
                    item={activePromo}
                    products={products}
                    compactDensity={(activePromoBlock?.desktopColumns || 6) >= 5}
                    previewOnly
                  />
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
                                  ? 'border-[#0EA5E9] bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300'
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
                                ? 'bg-[#0284C7] border-[#0284C7] text-white'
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
                            className="px-2.5 py-1 rounded-md bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold text-[11px] cursor-pointer"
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

                {/* 3. Video Upload (Existing Storage) & Media */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
                      <Film className="w-4 h-4 text-[#0EA5E9]" />
                      <span>Archivo de video de este banner</span>
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={promoVideoUploadProgress !== null}
                        onClick={() => promoVideoInputRef.current?.click()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0EA5E9] hover:bg-[#0284C7] disabled:opacity-60 text-white text-[11px] font-bold cursor-pointer"
                      >
                        <Upload className="w-3 h-3" />
                        <span>
                          {promoVideoUploadProgress !== null
                            ? `Subiendo ${promoVideoUploadProgress}%`
                            : 'Subir video'}
                        </span>
                      </button>
                      {(activePromo.videoUrl || activePromo.mediaMode === 'video') && (
                        <button
                          type="button"
                          onClick={() => {
                            updatePromoItem({
                              videoUrl: '',
                              mediaMode: 'images',
                            });
                            showToast('Video quitado de la tarjeta');
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 text-[11px] font-bold cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                          <span>Quitar</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {promoVideoUploadProgress !== null && (
                    <div className="space-y-1">
                      <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className="h-full bg-[#0EA5E9] transition-all duration-200"
                          style={{ width: `${promoVideoUploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                    <button
                      type="button"
                      onClick={() => updatePromoItem({ mediaMode: 'images' })}
                      className={`py-1.5 rounded-md font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        activePromo.mediaMode !== 'video'
                          ? 'bg-white dark:bg-slate-900 text-[#0284C7] shadow-2xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Mostrar imagen</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updatePromoItem({ mediaMode: 'video' })}
                      className={`py-1.5 rounded-md font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        activePromo.mediaMode === 'video'
                          ? 'bg-white dark:bg-slate-900 text-[#0284C7] shadow-2xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>Mostrar video</span>
                    </button>
                  </div>

                  <input
                    type="text"
                    value={
                      activePromo.videoUrl?.startsWith('data:video/')
                        ? '[Archivo de video guardado en almacenamiento local]'
                        : activePromo.videoUrl?.startsWith('blob:')
                          ? '[Video temporal de esta sesión]'
                          : activePromo.videoUrl || ''
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (
                        val === '[Archivo de video guardado en almacenamiento local]' ||
                        val === '[Video temporal de esta sesión]'
                      ) {
                        return;
                      }
                      updatePromoItem({
                        videoUrl: val,
                        mediaMode: val.trim() ? 'video' : 'images',
                      });
                    }}
                    placeholder="Pegá URL Cloudinary / .mp4 / YouTube / Vimeo o subí archivo..."
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-[11px] text-slate-900 dark:text-white"
                  />
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Acepta enlaces de Cloudinary (<code className="font-mono">res.cloudinary.com</code>) con ajuste 100% cover responsive y reproducción automática continua.
                  </p>

                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                    <input
                      type="text"
                      value={activePromo.image || ''}
                      onChange={(e) => updatePromoItem({ image: e.target.value })}
                      placeholder="URL de imagen / portada..."
                      className="flex-1 min-w-0 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-[11px] text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => promoPosterInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-[11px] cursor-pointer whitespace-nowrap"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Subir imagen</span>
                    </button>
                  </div>
                </div>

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
                      className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-[#0EA5E9] cursor-pointer"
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
                  <div className={activePromo.isFreeCard ? 'sm:col-span-2' : ''}>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      <span className="inline-flex items-center gap-1">
                        <Link2 className="w-3 h-3 text-[#0EA5E9]" />
                        <span>Ruta de navegación directa (URL, #ofertas, #catalogo o categoría)</span>
                      </span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={activePromo.linkUrl || ''}
                        onChange={(e) =>
                          updatePromoItem({
                            linkUrl: e.target.value,
                          })
                        }
                        placeholder={
                          !activePromo.isFreeCard && activePromo.productId
                            ? buildProductDetailHref(activePromo.productId)
                            : 'https://..., #ofertas, #catalogo o #categoria:hogar'
                        }
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                      />
                      {sanitizePromoLinkUrl(activePromo.linkUrl)?.kind === 'external' && (
                        <ExternalLink className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1 mt-1">
                      {[
                        { label: '#ofertas', value: '#ofertas' },
                        { label: '#catalogo', value: '#catalogo' },
                        ...selectableCategories.slice(0, 3).map((cat) => ({
                          label: `#${cat.label}`,
                          value: `#categoria:${cat.id}`,
                        })),
                      ].map((chip) => (
                        <button
                          key={chip.value}
                          type="button"
                          onClick={() =>
                            updatePromoItem({ linkUrl: chip.value })
                          }
                          className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:border-[#0EA5E9] cursor-pointer"
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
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
                  {!activePromo.isFreeCard && (
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Producto vinculado (respaldo si no hay texto/precio manual)
                      </label>
                      <select
                        value={activePromo.productId || ''}
                        onChange={(e) => {
                          const nextProdId = e.target.value || undefined;
                          const isAutoOrEmpty =
                            !activePromo.linkUrl?.trim() ||
                            Boolean(extractProductIdFromLink(activePromo.linkUrl));
                          updatePromoItem({
                            productId: nextProdId,
                            linkUrl: isAutoOrEmpty
                              ? nextProdId
                                ? buildProductDetailHref(nextProdId)
                                : undefined
                              : activePromo.linkUrl,
                          });
                        }}
                        className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white cursor-pointer"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title.slice(0, 42)}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Colores de textos de esta tarjeta (con transparencia) */}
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
                              return syncConfigWithBlocks(
                                blocks,
                                prev.visualCategoriesSectionStyle
                              );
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
                        return syncConfigWithBlocks(
                          blocks,
                          prev.visualCategoriesSectionStyle
                        );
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
                        return syncConfigWithBlocks(
                          blocks,
                          prev.visualCategoriesSectionStyle
                        );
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
                                  ? 'bg-[#0EA5E9] text-white'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              Foto {slotIdx + 1}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => {
                              promoSlotTargetRef.current = activeEditorialSlot;
                              promoSlotFileRef.current?.click();
                            }}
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
                            className="w-9 h-9 rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0 bg-white cursor-pointer hover:border-[#0EA5E9]"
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
              </div>
            </div>
          )}
        </div>
      )}

      {/* Exact Storefront Modal Preview */}
      <BannerStorefrontPreviewModal
        isOpen={previewModalScope !== null}
        onClose={() => setPreviewModalScope(null)}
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
        extraToolbarContent={
          previewModalScope === 'promo-block' || previewModalScope === 'promo-card' ? (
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
            return (
              <div className="pb-2">
                <HeroBanner
                  slides={heroDraft.slides}
                  autoplaySeconds={0}
                  countdown={currentCountdown}
                  styleConfig={currentHeroStyle}
                  isActive={heroDraft.isActive !== false}
                  inactiveMode={heroDraft.inactiveMode || 'product-grid'}
                  replacementGridTitle={heroDraft.replacementGridTitle}
                  replacementGridSubtitle={heroDraft.replacementGridSubtitle}
                  replacementProductIds={heroDraft.replacementProductIds}
                  replacementMaxItems={heroDraft.replacementMaxItems}
                  products={products}
                  initialSlideIndex={selectedHeroIdx}
                  previewViewport={viewport}
                  onSelectCategory={() => {}}
                  scrollToCatalog={() => {}}
                />
              </div>
            );
          }

          if (!activePromoBlock) return null;

          const previewBlock: PromoGridBlock =
            promoModalCardOnly && activePromo
              ? {
                  ...activePromoBlock,
                  items: [activePromo],
                }
              : activePromoBlock;

          return (
            <div
              className={
                viewport === 'mobile'
                  ? 'max-w-7xl mx-auto px-3 py-4'
                  : 'max-w-7xl mx-auto px-8 py-6'
              }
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
