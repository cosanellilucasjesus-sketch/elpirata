import React from 'react';
import {
  BatteryCharging,
  Backpack,
  Briefcase,
  Coffee,
  Cpu,
  Gamepad2,
  Hammer,
  Headphones,
  Laptop,
  Lightbulb,
  Luggage,
  Monitor,
  Package,
  Smartphone,
  Sparkles,
  Sun,
  Tag,
  Trophy,
  UtensilsCrossed,
  Watch,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import { CategoryItem, FilterState, Product, ProductCardBackgroundConfig } from '../types';
import { FlashBannerResolvedPalette } from '../config/productCardCustomization';
import {
  CategoryBannerConfig,
  DEFAULT_CATEGORY_STYLE_CONFIG,
  resolveCategorySecondaryBanners,
} from '../config/categoryBannerConfig';
import { SubcategoryIconKey, SubcategoryOption } from '../utils/categoryCatalog';
import { CategoryHeroBanner } from './CategoryHeroBanner';
import {
  CategoryFloatingNavButtons,
  CategoryFloatingNavButtonsProps,
} from './CategoryFloatingNavButtons';
import { resolveCategoryBannerForDevice } from '../config/responsiveBannerConfig';
import { useStorefrontViewport } from '../utils/useStorefrontViewport';

export { CategoryFloatingNavButtons };
export type { CategoryFloatingNavButtonsProps };

interface BrandOption {
  brand: string;
  count: number;
}

interface CategoryDetailHeaderProps {
  category: CategoryItem;
  brands: BrandOption[];
  subcategories: SubcategoryOption[];
  filters: FilterState;
  activeFiltersCount: number;
  isFilterPanelOpen: boolean;
  bannerConfig?: CategoryBannerConfig | null;
  products?: Product[];
  activeSlideIndex?: number;
  activeFloatingSlideIndex?: number;
  previewViewport?: 'mobile' | 'desktop';
  onSelectBrand: (brand: string | null) => void;
  onSelectSubcategory: (subcategoryId: string | null) => void;
  onSubcategoryPhotoUpload?: (subcategoryId: string, file: File) => void;
  onToggleFilterPanel: () => void;
  onUpdateFilters: (updater: (prev: FilterState) => FilterState) => void;
  onSelectCategory?: (category: string) => void;
  onSelectProduct?: (product: Product) => void;
  onNavigateLink?: (href: string) => void;
  scrollToCatalog?: () => void;
  favoritesSet?: Set<string>;
  onToggleFavorite?: (product: Product) => void;
  onAddToCart?: (product: Product) => void;
  onBuyNow?: (product: Product) => void;
  storeCardBackground?: ProductCardBackgroundConfig;
  flashBannerPalette?: FlashBannerResolvedPalette;
  onReturnHome?: () => void;
  onReturnToAdmin?: () => void;
  subcategoriesPlacement?: 'top' | 'bottom' | 'hidden';
  betweenHeroAndSubcategoriesSlot?: React.ReactNode;
}



export function renderSubcategoryIcon(
  iconKey: SubcategoryIconKey,
  isSelected = false,
  classNameOverride?: string
) {
  const cls =
    classNameOverride ||
    `w-7 h-7 sm:w-8 sm:h-8 ${
      isSelected
        ? 'text-[#0284C7] dark:text-sky-400'
        : 'text-slate-600 dark:text-slate-300'
    }`;

  switch (iconKey) {
    case 'smartphone':
      return <Smartphone className={cls} strokeWidth={1.75} />;
    case 'headphones':
      return <Headphones className={cls} strokeWidth={1.75} />;
    case 'watch':
      return <Watch className={cls} strokeWidth={1.75} />;
    case 'battery':
      return <BatteryCharging className={cls} strokeWidth={1.75} />;
    case 'cpu':
      return <Cpu className={cls} strokeWidth={1.75} />;
    case 'coffee':
      return <Coffee className={cls} strokeWidth={1.75} />;
    case 'utensils':
      return <UtensilsCrossed className={cls} strokeWidth={1.75} />;
    case 'sparkles':
      return <Sparkles className={cls} strokeWidth={1.75} />;
    case 'wind':
      return <Wind className={cls} strokeWidth={1.75} />;
    case 'wrench':
      return <Wrench className={cls} strokeWidth={1.75} />;
    case 'hammer':
      return <Hammer className={cls} strokeWidth={1.75} />;
    case 'briefcase':
      return <Briefcase className={cls} strokeWidth={1.75} />;
    case 'sun':
      return <Sun className={cls} strokeWidth={1.75} />;
    case 'lightbulb':
      return <Lightbulb className={cls} strokeWidth={1.75} />;
    case 'zap':
      return <Zap className={cls} strokeWidth={1.75} />;
    case 'luggage':
      return <Luggage className={cls} strokeWidth={1.75} />;
    case 'backpack':
      return <Backpack className={cls} strokeWidth={1.75} />;
    case 'laptop':
      return <Laptop className={cls} strokeWidth={1.75} />;
    case 'gamepad':
      return <Gamepad2 className={cls} strokeWidth={1.75} />;
    case 'monitor':
      return <Monitor className={cls} strokeWidth={1.75} />;
    case 'trophy':
      return <Trophy className={cls} strokeWidth={1.75} />;
    case 'tag':
      return <Tag className={cls} strokeWidth={1.75} />;
    case 'package':
    default:
      return <Package className={cls} strokeWidth={1.75} />;
  }
}

let extraFontsLoaded = false;
function ensureSecondaryDisplayFonts(): void {
  if (extraFontsLoaded || typeof document === 'undefined') return;
  extraFontsLoaded = true;
  if (document.getElementById('pirata-extra-display-fonts')) return;
  const link = document.createElement('link');
  link.id = 'pirata-extra-display-fonts';
  link.rel = 'stylesheet';
  link.href =
    'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=JetBrains+Mono:wght@500;700&family=Playfair+Display:wght@700;800&family=Space+Grotesk:wght@600;700&family=Syne:wght@700;800&display=swap';
  document.head.appendChild(link);
}

export const CategoryDetailHeader: React.FC<CategoryDetailHeaderProps> = React.memo(({
  category,
  subcategories,
  filters,
  bannerConfig,
  products = [],
  activeSlideIndex,
  activeFloatingSlideIndex,
  previewViewport,
  onSelectSubcategory,
  onSubcategoryPhotoUpload,
  onSelectCategory,
  onSelectProduct,
  onNavigateLink,
  scrollToCatalog,
  favoritesSet,
  onToggleFavorite,
  onAddToCart,
  onBuyNow,
  storeCardBackground,
  flashBannerPalette,
  onReturnHome,
  subcategoriesPlacement = 'bottom',
  betweenHeroAndSubcategoriesSlot,
}) => {
  React.useEffect(() => {
    ensureSecondaryDisplayFonts();
  }, []);

  const activeViewport = useStorefrontViewport(previewViewport);
  const resolvedBannerConfig = React.useMemo(
    () =>
      bannerConfig
        ? resolveCategoryBannerForDevice(bannerConfig, activeViewport)
        : undefined,
    [bannerConfig, activeViewport]
  );

  const showHeroBanner = resolvedBannerConfig
    ? resolvedBannerConfig.showHeroBanner
    : true;
  const showSubcategories = resolvedBannerConfig
    ? resolvedBannerConfig.showSubcategories
    : true;
  const heroTitle =
    resolvedBannerConfig?.heroTitle?.trim() || category.label.toUpperCase();
  const heroKicker = resolvedBannerConfig?.heroKicker ?? '';
  const heroDescription = resolvedBannerConfig?.heroDescription ?? '';
  const heroBackgroundImage = resolvedBannerConfig?.heroBackgroundImage || '';
  const styleConfig =
    resolvedBannerConfig?.styleConfig || DEFAULT_CATEGORY_STYLE_CONFIG;
  const subcategoriesTitle =
    resolvedBannerConfig?.subcategoriesTitle?.trim() || '¿Qué categoría buscás?';
  const showCategorySubtitle = resolvedBannerConfig
    ? resolvedBannerConfig.showCategorySubtitle
    : true;
  const subcategoriesSubtitle =
    resolvedBannerConfig?.subcategoriesSubtitle !== undefined
      ? resolvedBannerConfig.subcategoriesSubtitle
      : `en ${category.label}`;

  const categoryProducts = React.useMemo(
    () => products.filter((p) => p.category === category.id),
    [products, category.id]
  );
  const categorySecondaryBanners = React.useMemo(
    () =>
      resolveCategorySecondaryBanners(
        resolvedBannerConfig,
        category,
        categoryProducts
      ),
    [resolvedBannerConfig, category, categoryProducts]
  );

  return (
    <section
      aria-label={`Exploración de categoría ${category.label}`}
      className="w-full"
    >
      {/* Botón flotante superior: Volver al inicio */}
      {onReturnHome && (
        <div className="sticky top-1.5 z-30">
          <CategoryFloatingNavButtons onReturnHome={onReturnHome} />
        </div>
      )}

      {/* Subcategorías arriba compactas + Banner 1 (carrusel superior) + Banner 2 (carrusel flotante inferior) */}
      <CategoryHeroBanner
        categoryId={category.id}
        title={heroTitle}
        kicker={heroKicker}
        description={heroDescription}
        backgroundImage={heroBackgroundImage}
        heroSlides={resolvedBannerConfig?.heroSlides}
        activeSlideIndex={activeSlideIndex}
        showHeroBanner={showHeroBanner}
        heroAutoplaySeconds={resolvedBannerConfig?.heroAutoplaySeconds}
        heroCountdown={resolvedBannerConfig?.heroCountdown}
        heroInactiveMode={resolvedBannerConfig?.heroInactiveMode}
        heroReplacementGridTitle={resolvedBannerConfig?.heroReplacementGridTitle}
        heroReplacementGridSubtitle={resolvedBannerConfig?.heroReplacementGridSubtitle}
        heroReplacementProductIds={resolvedBannerConfig?.heroReplacementProductIds}
        heroReplacementMaxItems={resolvedBannerConfig?.heroReplacementMaxItems}
        showFloatingCarousel={resolvedBannerConfig?.showFloatingCarousel ?? true}
        floatingSlides={resolvedBannerConfig?.floatingSlides}
        activeFloatingSlideIndex={activeFloatingSlideIndex}
        showSubcategories={showSubcategories}
        subcategoriesTitle={subcategoriesTitle}
        subcategoriesSubtitle={subcategoriesSubtitle}
        showCategorySubtitle={showCategorySubtitle}
        subcategories={subcategories}
        selectedSubcategoryId={filters.subcategory}
        onSelectSubcategory={onSelectSubcategory}
        onSubcategoryPhotoUpload={onSubcategoryPhotoUpload}
        styleConfig={styleConfig}
        showSecondaryBanners={styleConfig?.showSecondaryBanners !== false}
        secondaryBanners={categorySecondaryBanners}
        products={products}
        onSelectCategory={onSelectCategory}
        onSelectProduct={onSelectProduct}
        onNavigateLink={onNavigateLink}
        scrollToCatalog={scrollToCatalog}
        favoritesSet={favoritesSet}
        onToggleFavorite={onToggleFavorite}
        onAddToCart={onAddToCart}
        onBuyNow={onBuyNow}
        storeCardBackground={storeCardBackground}
        flashBannerPalette={flashBannerPalette}
        previewViewport={previewViewport}
        subcategoriesPlacement={subcategoriesPlacement}
        betweenHeroAndSubcategoriesSlot={betweenHeroAndSubcategoriesSlot}
      />
    </section>
  );
});
