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
import { CategoryItem, FilterState, Product } from '../types';
import {
  CategoryBannerConfig,
  DEFAULT_CATEGORY_STYLE_CONFIG,
} from '../config/categoryBannerConfig';
import { SubcategoryIconKey, SubcategoryOption } from '../utils/categoryCatalog';
import { CategoryHeroBanner } from './CategoryHeroBanner';
import {
  CategoryFloatingNavButtons,
  CategoryFloatingNavButtonsProps,
} from './CategoryFloatingNavButtons';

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
  onSelectProduct?: (product: Product) => void;
  onNavigateLink?: (href: string) => void;
  onReturnHome?: () => void;
  onReturnToAdmin?: () => void;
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
  onSelectProduct,
  onNavigateLink,
  onReturnHome,
}) => {
  React.useEffect(() => {
    ensureSecondaryDisplayFonts();
  }, []);

  const showHeroBanner = bannerConfig ? bannerConfig.showHeroBanner : true;
  const showSubcategories = bannerConfig ? bannerConfig.showSubcategories : true;
  const heroTitle =
    bannerConfig?.heroTitle?.trim() || category.label.toUpperCase();
  const heroKicker = bannerConfig?.heroKicker ?? '';
  const heroDescription = bannerConfig?.heroDescription ?? '';
  const heroBackgroundImage = bannerConfig?.heroBackgroundImage || '';
  const styleConfig =
    bannerConfig?.styleConfig || DEFAULT_CATEGORY_STYLE_CONFIG;
  const subcategoriesTitle =
    bannerConfig?.subcategoriesTitle?.trim() || '¿Qué categoría buscás?';
  const showCategorySubtitle = bannerConfig
    ? bannerConfig.showCategorySubtitle
    : true;
  const subcategoriesSubtitle =
    bannerConfig?.subcategoriesSubtitle !== undefined
      ? bannerConfig.subcategoriesSubtitle
      : `en ${category.label}`;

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
        title={heroTitle}
        kicker={heroKicker}
        description={heroDescription}
        backgroundImage={heroBackgroundImage}
        heroSlides={bannerConfig?.heroSlides}
        activeSlideIndex={activeSlideIndex}
        showHeroBanner={showHeroBanner}
        showFloatingCarousel={bannerConfig?.showFloatingCarousel ?? true}
        floatingSlides={bannerConfig?.floatingSlides}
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
        products={products}
        onSelectProduct={onSelectProduct}
        onNavigateLink={onNavigateLink}
        previewViewport={previewViewport}
      />
    </section>
  );
});
