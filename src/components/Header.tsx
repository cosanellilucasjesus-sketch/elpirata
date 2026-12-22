import React, { useState, useRef, useEffect, useMemo, useDeferredValue } from 'react';
import {
  Search,
  ShoppingCart,
  Heart,
  MapPin,
  Menu,
  X,
  ChevronDown,
  LogIn,
  UserPlus,
  User as UserIcon,
  Zap,
  Truck,
  CreditCard,
  ChevronRight,
  Bell,
  BellRing,
  Sun,
  Moon,
  Mic,
  MicOff,
  Camera,
  LayoutGrid,
  ShieldCheck,
  ArrowLeft,
  Home,
} from 'lucide-react';
import { useVoiceSearch } from '../hooks/useVoiceSearch';
import { CategoryItem, Product } from '../types';
import { AuthUser } from './AuthModal';
import { UserRole } from './FirebaseProvider';
import { PWAInstallButton } from './PWAInstallButton';
import { OptimizedImage } from './OptimizedImage';
import {
  SearchAutocomplete,
  RECENT_SEARCHES_STORAGE_KEY,
  getCategoryAutocompleteSuggestions,
  getTitleAutocompleteSuggestions,
  loadRecentSearches,
  addRecentSearch,
  removeRecentSearchItem,
  clearAllRecentSearches,
} from './SearchAutocomplete';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onSearchSubmit: (overrideQuery?: string) => void;
  onEmptySearchClick?: () => void;
  cartCount: number;
  favoritesCount: number;
  onOpenCart: () => void;
  onOpenFavorites: () => void;
  categories: CategoryItem[];
  selectedCategory: string;
  onSelectCategory: (cat: string, shouldScroll?: boolean) => void;
  postalCode: string;
  onOpenPostalCodeModal: () => void;
  currentUser: AuthUser | null;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onFilterStockCba: () => void;
  onFilterFreeShipping: () => void;
  onFilterInstallments: () => void;
  onOpenAdmin: () => void;
  isAdmin?: boolean;
  userRole?: UserRole;
  ordersCount?: number;
  unreadAlertsCount?: number;
  onOpenOrders?: () => void;
  onOpenPriceAlerts?: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  products?: Product[];
  onSelectProduct?: (product: Product) => void;
  onNotify?: (message: string) => void;
  onOpenVisualSearch?: () => void;
  onOpenVisualCategories?: () => void;
  isVisualCategoriesActive?: boolean;
  showReturnHome?: boolean;
  onReturnHome?: () => void;
}

export const Header: React.FC<HeaderProps> = React.memo(({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onEmptySearchClick,
  cartCount,
  favoritesCount,
  onOpenCart,
  onOpenFavorites,
  categories,
  selectedCategory,
  onSelectCategory,
  postalCode,
  onOpenPostalCodeModal,
  currentUser,
  onOpenLogin,
  onOpenRegister,
  onFilterStockCba,
  onFilterFreeShipping,
  onFilterInstallments,
  onOpenAdmin,
  isAdmin = false,
  userRole,
  ordersCount = 0,
  unreadAlertsCount = 0,
  onOpenOrders,
  onOpenPriceAlerts,
  theme,
  onToggleTheme,
  products = [],
  onSelectProduct,
  onNotify,
  onOpenVisualSearch,
  onOpenVisualCategories,
  isVisualCategoriesActive = false,
  showReturnHome = false,
  onReturnHome,
}) => {
  const resolvedRole: UserRole = userRole ?? (isAdmin ? 'admin' : 'cliente');
  const canAccessAdmin = Boolean(isAdmin && resolvedRole === 'admin');
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isAutocompleteOpen, setIsAutocompleteOpen] = useState(false);
  const [highlightedSuggestionIndex, setHighlightedSuggestionIndex] = useState(-1);
  const [recentSearches, setRecentSearches] = useState<string[]>(() =>
    loadRecentSearches()
  );
  const adminTapCountRef = useRef(0);
  const adminTapTimerRef = useRef<number | null>(null);
  const headerSearchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const desktopSearchContainerRef = useRef<HTMLDivElement>(null);
  const mobileSearchContainerRef = useRef<HTMLDivElement>(null);
  const categoryDropdownRef = useRef<HTMLDivElement>(null);
  const prevCartCountRef = useRef(cartCount);
  const [cartBumpKey, setCartBumpKey] = useState(0);

  useEffect(() => {
    const prev = prevCartCountRef.current;
    prevCartCountRef.current = cartCount;

    if (cartCount > prev) {
      setCartBumpKey((k) => k + 1);
    }
  }, [cartCount]);

  const deferredSearchQuery = useDeferredValue(searchQuery);
  const shouldComputeSuggestions =
    isAutocompleteOpen || deferredSearchQuery.trim().length > 0;

  const categorySuggestions = useMemo(
    () =>
      shouldComputeSuggestions
        ? getCategoryAutocompleteSuggestions(
            categories,
            products,
            deferredSearchQuery,
            4
          )
        : [],
    [shouldComputeSuggestions, categories, products, deferredSearchQuery]
  );

  const autocompleteSuggestions = useMemo(
    () =>
      shouldComputeSuggestions
        ? getTitleAutocompleteSuggestions(products, deferredSearchQuery, 6)
        : [],
    [shouldComputeSuggestions, products, deferredSearchQuery]
  );

  const { isSupported: isVoiceSupported, isListening, toggleListening } =
    useVoiceSearch({
      lang: 'es-AR',
      onInterimResult: (transcript) => {
        onSearchChange(transcript);
        setHighlightedSuggestionIndex(-1);
        setIsAutocompleteOpen(true);
      },
      onFinalResult: (transcript) => {
        const clean = transcript.trim();
        if (!clean) return;
        onSearchChange(clean);
        setRecentSearches((prev) => addRecentSearch(prev, clean));
        setIsAutocompleteOpen(false);
        setHighlightedSuggestionIndex(-1);
        getActiveSearchInput()?.blur();
        onSearchSubmit(clean);
      },
      onError: (msg) => {
        onNotify?.(msg);
      },
    });

  const getActiveSearchInput = () => {
    if (typeof window !== 'undefined' && window.innerWidth >= 768) {
      return headerSearchInputRef.current;
    }
    return mobileSearchInputRef.current;
  };

  // Close menus & autocomplete on Escape and click-outside
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsDrawerOpen(false);
        setIsCategoryMenuOpen(false);
        setIsAutocompleteOpen(false);
        setHighlightedSuggestionIndex(-1);
      }
    };

    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        categoryDropdownRef.current &&
        !categoryDropdownRef.current.contains(target)
      ) {
        setIsCategoryMenuOpen(false);
      }

      const insideDesktopSearch =
        desktopSearchContainerRef.current?.contains(target) ?? false;
      const insideMobileSearch =
        mobileSearchContainerRef.current?.contains(target) ?? false;

      if (!insideDesktopSearch && !insideMobileSearch) {
        setIsAutocompleteOpen(false);
        setHighlightedSuggestionIndex(-1);
      }
    };

    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === RECENT_SEARCHES_STORAGE_KEY || e.key === null) {
        setRecentSearches(loadRecentSearches());
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('storage', handleStorageSync);
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside, { passive: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('storage', handleStorageSync);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      if (adminTapTimerRef.current !== null) {
        window.clearTimeout(adminTapTimerRef.current);
        adminTapTimerRef.current = null;
      }
    };
  }, []);

  // Lock background scroll cleanly when the slide-over menu drawer is open
  useEffect(() => {
    if (!isDrawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isDrawerOpen]);

  const handleLeftSecretTap = (resetCategory: boolean) => {
    if (resetCategory) {
      onSelectCategory('all', false);
    }

    if (currentUser && !canAccessAdmin) {
      adminTapCountRef.current = 0;
      return;
    }

    adminTapCountRef.current += 1;
    if (adminTapTimerRef.current) {
      window.clearTimeout(adminTapTimerRef.current);
    }

    if (adminTapCountRef.current >= 3) {
      adminTapCountRef.current = 0;
      onOpenAdmin();
      return;
    }

    adminTapTimerRef.current = window.setTimeout(() => {
      adminTapCountRef.current = 0;
    }, 2000);
  };

  const recordSearchTerm = (rawTerm: string) => {
    const clean = rawTerm.trim();
    if (!clean) return;
    setRecentSearches((prev) => addRecentSearch(prev, clean));
  };

  const handleSearchInputChange = (value: string) => {
    onSearchChange(value);
    setHighlightedSuggestionIndex(-1);
    setIsAutocompleteOpen(true);
  };

  const handleSearchInputFocus = () => {
    setRecentSearches(loadRecentSearches());
    setIsAutocompleteOpen(true);
  };

  const handleSelectAutocompleteProduct = (product: Product) => {
    recordSearchTerm(searchQuery.trim() || product.title);
    setIsAutocompleteOpen(false);
    setHighlightedSuggestionIndex(-1);
    getActiveSearchInput()?.blur();
    if (onSelectProduct) {
      onSelectProduct(product);
    } else {
      onSearchChange(product.title);
      onSearchSubmit(product.title);
    }
  };

  const handleSelectAutocompleteCategory = (category: CategoryItem) => {
    recordSearchTerm(category.label);
    setIsAutocompleteOpen(false);
    setHighlightedSuggestionIndex(-1);
    onSearchChange('');
    getActiveSearchInput()?.blur();
    onSelectCategory(category.id, true);
  };

  const handleSelectRecentSearch = (term: string) => {
    recordSearchTerm(term);
    setIsAutocompleteOpen(false);
    setHighlightedSuggestionIndex(-1);
    onSearchChange(term);
    getActiveSearchInput()?.blur();
    onSearchSubmit(term);
  };

  const handleRemoveRecentSearch = (term: string) => {
    setRecentSearches((prev) => removeRecentSearchItem(prev, term));
  };

  const handleClearRecentSearches = () => {
    setRecentSearches(clearAllRecentSearches());
    setHighlightedSuggestionIndex(-1);
  };

  const handleSearchInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const isShowingRecent = !searchQuery.trim() && recentSearches.length > 0;
    const totalMatches = categorySuggestions.length + autocompleteSuggestions.length;
    const itemCount = isShowingRecent ? recentSearches.length : totalMatches;

    if (e.key === 'ArrowDown') {
      if (itemCount === 0) return;
      e.preventDefault();
      setIsAutocompleteOpen(true);
      setHighlightedSuggestionIndex((prev) =>
        prev < itemCount - 1 ? prev + 1 : 0
      );
    } else if (e.key === 'ArrowUp') {
      if (!isAutocompleteOpen || itemCount === 0) return;
      e.preventDefault();
      setHighlightedSuggestionIndex((prev) =>
        prev > 0 ? prev - 1 : itemCount - 1
      );
    } else if (
      e.key === 'Enter' &&
      isAutocompleteOpen &&
      highlightedSuggestionIndex >= 0
    ) {
      if (isShowingRecent && recentSearches[highlightedSuggestionIndex]) {
        e.preventDefault();
        handleSelectRecentSearch(recentSearches[highlightedSuggestionIndex]);
      } else if (!isShowingRecent) {
        if (highlightedSuggestionIndex < categorySuggestions.length) {
          const matchedCat = categorySuggestions[highlightedSuggestionIndex];
          if (matchedCat) {
            e.preventDefault();
            handleSelectAutocompleteCategory(matchedCat.category);
          }
        } else {
          const prodIdx = highlightedSuggestionIndex - categorySuggestions.length;
          const matchedProd = autocompleteSuggestions[prodIdx];
          if (matchedProd) {
            e.preventDefault();
            handleSelectAutocompleteProduct(matchedProd);
          }
        }
      }
    } else if (e.key === 'Escape' && isAutocompleteOpen) {
      e.preventDefault();
      setIsAutocompleteOpen(false);
      setHighlightedSuggestionIndex(-1);
    }
  };

  const handleSearchFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setHighlightedSuggestionIndex(-1);
    const activeInput = getActiveSearchInput();
    if (!searchQuery.trim()) {
      setRecentSearches(loadRecentSearches());
      setIsAutocompleteOpen(true);
      activeInput?.focus();
      onEmptySearchClick?.();
      return;
    }
    setIsAutocompleteOpen(false);
    recordSearchTerm(searchQuery);
    activeInput?.blur();
    onSearchSubmit(searchQuery);
  };

  const handleClearSearch = () => {
    onSearchChange('');
    setHighlightedSuggestionIndex(-1);
    setIsAutocompleteOpen(true);
    getActiveSearchInput()?.focus();
  };

  const dynamicNavCategories = categories
    .filter((c) => c.id !== 'all')
    .slice(0, 6);

  return (
    <>
      <header className="contents md:block md:sticky md:top-0 md:z-40 bg-white dark:bg-slate-900 md:shadow-xs transition-colors">
        {/* Row 1: Torn-paper brand header with integrated Search Bar */}
        <div className="relative z-40 md:z-50 bg-white dark:bg-slate-900">
          <div className="relative w-full h-24 md:h-28 lg:h-32 border-b border-orange-500/40 pt-[env(safe-area-inset-top)]">
            <div
              className="absolute inset-0 overflow-hidden pointer-events-none"
              style={{
                background:
                  'linear-gradient(to bottom, #E78826 0%, #E78826 21%, #EAEBEC 25%, #EAEBEC 75%, #DE7919 79%, #DE7919 100%)',
              }}
            >
              {/* Full-Width Subtle Torn-Paper Orange Top & Bottom Extensions */}
              <svg
                viewBox="0 0 1440 40"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="absolute top-0 inset-x-0 w-full h-6 sm:h-8 pointer-events-none"
              >
                <path
                  d="M0,0 L1440,0 L1440,26 Q1350,34 1260,24 T1080,28 T900,22 T720,27 T540,23 T360,29 T180,24 T0,28 Z"
                  fill="#E78826"
                />
              </svg>

              <svg
                viewBox="0 0 1440 40"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="absolute bottom-0 inset-x-0 w-full h-6 sm:h-8 pointer-events-none"
              >
                <path
                  d="M0,40 L1440,40 L1440,14 Q1350,6 1260,16 T1080,12 T900,18 T720,13 T540,17 T360,11 T180,16 T0,12 Z"
                  fill="#DE7919"
                />
              </svg>
            </div>

            {/* Left Artwork + Center Search Bar + Right Action Controls */}
            <div className="relative z-10 w-full max-w-[1920px] mx-auto h-full pl-0 pr-2 sm:pr-4 md:px-6 lg:px-8 flex items-center justify-between md:justify-center gap-2 md:gap-5 lg:gap-8 xl:gap-10">
              {/* Logo EL PIRATA CBA */}
              <div className="h-full flex-1 md:flex-none min-w-0 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => handleLeftSecretTap(true)}
                  title="El Pirata CBA"
                  className="h-full flex items-center justify-center focus:outline-hidden cursor-pointer group shrink-0"
                >
                  <OptimizedImage
                    src="/assets/aistudio/1794456050777_22d370c3.jpg"
                    alt="El Pirata CBA"
                    imageVariant="card"
                    priority
                    width={222}
                    height={104}
                    className="h-full md:h-[86px] lg:h-[98px] xl:h-[104px] w-[120px] min-[375px]:w-[136px] sm:w-[210px] md:w-[178px] lg:w-[205px] xl:w-[222px] object-cover object-center select-none [mask-image:linear-gradient(to_right,transparent,black_8%,black_88%,transparent)] md:[mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent),linear-gradient(to_bottom,transparent,black_12%,black_88%,transparent)] md:[-webkit-mask-composite:source-in] md:[mask-composite:intersect] group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </button>
              </div>

              {/* Center Search Bar inside Main Header (Tablet & Desktop >= md) */}
              <div className="header-search-container hidden md:flex flex-col justify-center gap-1.5 flex-1 min-w-0 md:max-w-[290px] lg:max-w-[340px] xl:max-w-[395px]">
                <div ref={desktopSearchContainerRef} className="relative">
                  <form
                    onSubmit={handleSearchFormSubmit}
                    role="search"
                    className={`relative flex items-center gap-0.5 h-10 pl-3.5 pr-1 rounded-xl glass-search-bar ${
                      isListening ? 'glass-search-bar-listening' : ''
                    }`}
                  >
                    <input
                      ref={headerSearchInputRef}
                      type="text"
                      inputMode="search"
                      enterKeyHint="search"
                      autoComplete="off"
                      role="combobox"
                      aria-autocomplete="list"
                      aria-expanded={isAutocompleteOpen}
                      aria-controls="desktop-search-autocomplete"
                      aria-activedescendant={
                        highlightedSuggestionIndex >= 0
                          ? `desktop-search-autocomplete-option-${highlightedSuggestionIndex}`
                          : undefined
                      }
                      placeholder={
                        isListening
                          ? 'Escuchando... hablá ahora'
                          : 'Buscar artículos importados...'
                      }
                      aria-label="Buscar artículos importados"
                      value={searchQuery}
                      onChange={(e) => handleSearchInputChange(e.target.value)}
                      onFocus={handleSearchInputFocus}
                      onKeyDown={handleSearchInputKeyDown}
                      className="flex-1 min-w-0 h-full bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-500/85 dark:placeholder:text-slate-400 text-sm focus:outline-hidden"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={handleClearSearch}
                        aria-label="Limpiar búsqueda"
                        title="Limpiar búsqueda"
                        className="w-7 h-7 flex items-center justify-center rounded-lg glass-search-action-btn text-slate-500 dark:text-slate-300 hover:text-slate-800 dark:hover:text-white shrink-0 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={toggleListening}
                      aria-pressed={isListening}
                      aria-label={
                        isListening
                          ? 'Detener búsqueda por voz'
                          : 'Buscar por voz con micrófono'
                      }
                      title={
                        !isVoiceSupported
                          ? 'Búsqueda por voz no disponible en este navegador'
                          : isListening
                          ? 'Escuchando... Tocá para detener'
                          : 'Buscar por voz'
                      }
                      className={`w-8 h-8 flex items-center justify-center rounded-lg shrink-0 cursor-pointer ${
                        isListening
                          ? 'glass-btn-accent animate-pulse'
                          : 'glass-search-action-btn text-[#0284C7] dark:text-sky-400'
                      }`}
                    >
                      {isListening ? (
                        <MicOff className="w-4 h-4" />
                      ) : (
                        <Mic className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenVisualSearch?.()}
                      aria-label="Buscar por foto"
                      title="Buscar por foto"
                      className="w-8 h-8 flex items-center justify-center rounded-lg glass-search-action-btn text-[#0284C7] dark:text-sky-400 shrink-0 cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                    </button>
                    <button
                      type="submit"
                      className="h-8 px-3 lg:px-3.5 flex items-center justify-center gap-1.5 glass-btn-primary text-xs font-bold rounded-lg shrink-0 cursor-pointer"
                      title="Buscar artículos"
                      aria-label="Buscar artículos"
                    >
                      <Search className="w-3.5 h-3.5 shrink-0" />
                      <span className="hidden lg:inline">Buscar</span>
                    </button>
                  </form>

                  {isListening && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="mt-1.5 px-3 py-1.5 rounded-xl bg-orange-50/85 dark:bg-orange-950/65 backdrop-blur-md border border-orange-300/60 dark:border-orange-500/35 shadow-sm text-[11px] font-semibold text-[#C2410C] dark:text-orange-300 flex items-center justify-between gap-2"
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <span className="w-2 h-2 rounded-full bg-[#EA580C] animate-ping shrink-0" />
                        <span>Escuchando tu voz... Hablá para buscar productos</span>
                      </span>
                      <button
                        type="button"
                        onClick={toggleListening}
                        className="font-bold underline shrink-0 cursor-pointer"
                      >
                        Detener
                      </button>
                    </div>
                  )}

                  <SearchAutocomplete
                    suggestions={autocompleteSuggestions}
                    categorySuggestions={categorySuggestions}
                    recentSearches={recentSearches}
                    query={searchQuery}
                    isOpen={isAutocompleteOpen}
                    highlightedIndex={highlightedSuggestionIndex}
                    listboxId="desktop-search-autocomplete"
                    onHighlightChange={setHighlightedSuggestionIndex}
                    onSelectProduct={handleSelectAutocompleteProduct}
                    onSelectCategory={handleSelectAutocompleteCategory}
                    onSelectRecentSearch={handleSelectRecentSearch}
                    onRemoveRecentSearch={handleRemoveRecentSearch}
                    onClearRecentSearches={handleClearRecentSearches}
                    onSubmitSearch={() => {
                      recordSearchTerm(searchQuery);
                      setIsAutocompleteOpen(false);
                      setHighlightedSuggestionIndex(-1);
                      headerSearchInputRef.current?.blur();
                      onSearchSubmit(searchQuery);
                    }}
                    onClearQuery={handleClearSearch}
                  />
                </div>

                {/* Compact Commercial Quick Filters under Search Bar */}
                <div className="hidden xl:flex items-center gap-1.5 text-[10px] font-semibold text-slate-700 whitespace-nowrap px-0.5">
                  <span className="font-extrabold text-[#0284C7]">Importadora Directa</span>
                  <span className="text-slate-300" aria-hidden="true">|</span>
                  <button
                    type="button"
                    onClick={onFilterStockCba}
                    className="flex items-center gap-1 hover:text-[#EA580C] transition-colors cursor-pointer"
                  >
                    <Zap className="w-3 h-3 text-[#EA580C] fill-[#EA580C]" />
                    <span>Stock hoy en CBA</span>
                  </button>
                  <span className="text-slate-300" aria-hidden="true">|</span>
                  <button
                    type="button"
                    onClick={onFilterFreeShipping}
                    className="flex items-center gap-1 hover:text-[#0284C7] transition-colors cursor-pointer"
                  >
                    <Truck className="w-3 h-3 text-[#0284C7]" />
                    <span>Envío gratis</span>
                  </button>
                  <span className="text-slate-300" aria-hidden="true">|</span>
                  <button
                    type="button"
                    onClick={onFilterInstallments}
                    className="flex items-center gap-1 hover:text-[#0284C7] transition-colors cursor-pointer"
                  >
                    <CreditCard className="w-3 h-3 text-[#0284C7]" />
                    <span>Cuotas sin interés</span>
                  </button>
                </div>
              </div>

              {/* Right Controls Stack */}
              <div className="flex flex-col items-end justify-center gap-1.5 shrink-0">
                <div className="hidden lg:flex items-center gap-2 text-[11px] font-medium text-slate-600 whitespace-nowrap">
                  <span>Envíos desde Córdoba a todo el país</span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={onOpenPostalCodeModal}
                    className="inline-flex items-center gap-1 font-bold text-[#0284C7] hover:text-[#EA580C] transition-colors cursor-pointer"
                  >
                    <MapPin className="w-3 h-3 text-[#EA580C]" />
                    <span>CP {postalCode}</span>
                  </button>
                </div>

                <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                  <div className="hidden xl:block">
                    <PWAInstallButton compact />
                  </div>

                  {currentUser ? (
                    <button
                      type="button"
                      onClick={onOpenLogin}
                      className="min-w-[38px] min-h-[40px] sm:min-w-[40px] sm:min-h-0 flex items-center justify-center gap-1.5 px-2 sm:px-3 py-2 glass-btn-surface text-[#0284C7] dark:text-sky-400 text-xs font-bold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                      title="Ver mis datos de cuenta"
                      aria-label={`Mi cuenta (${currentUser.name})`}
                    >
                      <UserIcon className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#0284C7] dark:text-sky-400" />
                      <span className="hidden sm:inline max-w-[110px] truncate">{currentUser.name}</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={onOpenLogin}
                        className="min-w-[38px] min-h-[40px] sm:min-w-[40px] sm:min-h-0 flex items-center justify-center gap-1 sm:gap-1.5 px-2 md:px-2.5 lg:px-3 py-2 glass-btn-surface text-[#0284C7] dark:text-sky-400 text-[11px] sm:text-xs font-bold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                        title="Iniciar sesión"
                        aria-label="Iniciar sesión"
                      >
                        <LogIn className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400 shrink-0" />
                        <span className="sm:hidden">Ingresar</span>
                        <span className="hidden sm:inline">Iniciar sesión</span>
                      </button>

                      <button
                        type="button"
                        onClick={onOpenRegister}
                        className="min-w-[38px] min-h-[40px] sm:min-w-[40px] sm:min-h-0 flex items-center justify-center gap-1.5 px-2 lg:px-3 py-2 glass-btn-accent text-xs font-bold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                        title="Crear cuenta nueva"
                        aria-label="Crear cuenta nueva"
                      >
                        <UserPlus className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-white" />
                        <span className="hidden sm:inline">Crear cuenta</span>
                      </button>
                    </>
                  )}

                  {canAccessAdmin ? (
                    <button
                      type="button"
                      onClick={onOpenAdmin}
                      className="min-w-[38px] min-h-[40px] sm:min-w-[40px] sm:min-h-0 flex items-center justify-center gap-1.5 px-2 md:px-2.5 lg:px-3 py-2 glass-btn-dark text-xs font-bold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                      title="Abrir Panel de Administrador"
                      aria-label="Abrir Panel de Administrador"
                    >
                      <ShieldCheck className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-orange-300 shrink-0" />
                      <span className="hidden lg:inline">Admin</span>
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={onOpenFavorites}
                    className="min-w-[38px] min-h-[40px] sm:min-w-[40px] sm:min-h-0 flex items-center justify-center gap-1.5 px-2 sm:px-2.5 py-2 glass-btn-surface text-slate-800 dark:text-slate-100 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer relative"
                    title="Ver favoritos"
                    aria-label={`Favoritos (${favoritesCount})`}
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        favoritesCount > 0 ? 'text-[#EA580C] fill-[#EA580C]' : 'text-[#0284C7] dark:text-sky-400'
                      }`}
                    />
                    <span className="hidden 2xl:inline">Favoritos</span>
                    {favoritesCount > 0 && (
                      <span className="px-1.5 py-0.5 bg-[#EA580C] text-white text-[10px] font-bold rounded-full leading-none tabular-nums">
                        {favoritesCount}
                      </span>
                    )}
                  </button>

                  {onOpenPriceAlerts && (
                    <button
                      type="button"
                      onClick={onOpenPriceAlerts}
                      className="min-w-[38px] min-h-[40px] sm:min-w-[40px] sm:min-h-0 flex items-center justify-center gap-1.5 px-2 sm:px-2.5 py-2 glass-btn-surface text-slate-800 dark:text-slate-100 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer relative"
                      title="Notificaciones"
                      aria-label={
                        unreadAlertsCount > 0
                          ? `Notificaciones (${unreadAlertsCount} sin leer)`
                          : 'Notificaciones'
                      }
                    >
                      {unreadAlertsCount > 0 ? (
                        <BellRing className="w-4 h-4 text-[#EA580C]" />
                      ) : (
                        <Bell className="w-4 h-4 text-[#0284C7] dark:text-sky-400" />
                      )}
                      <span className="hidden 2xl:inline">Notificaciones</span>
                      {unreadAlertsCount > 0 && (
                        <span className="px-1.5 py-0.5 bg-[#EA580C] text-white text-[10px] font-bold rounded-full leading-none tabular-nums">
                          {unreadAlertsCount}
                        </span>
                      )}
                    </button>
                  )}

                  {/* Cart button in Row 1 only on Tablet/Desktop (md+); on mobile it lives cleanly in the sticky Row 2 bar */}
                  <button
                    type="button"
                    onClick={onOpenCart}
                    className="hidden md:flex items-center justify-center gap-1.5 px-2.5 lg:px-3.5 py-2 glass-btn-primary text-xs font-bold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    title="Ver carrito de compras"
                    aria-label={`Carrito (${cartCount})`}
                  >
                    <div className="relative flex items-center justify-center">
                      <span
                        key={`hdr-icon-${cartBumpKey}`}
                        className={`inline-flex items-center justify-center origin-center ${
                          cartBumpKey > 0 ? 'animate-cart-jiggle' : ''
                        }`}
                      >
                        <ShoppingCart className="w-4 h-4 text-white" />
                      </span>
                      {cartCount > 0 && (
                        <span
                          key={`hdr-badge-${cartBumpKey}`}
                          className={`absolute -top-2 -right-2 bg-[#EA580C] text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center tabular-nums border border-white origin-center ${
                            cartBumpKey > 0 ? 'animate-cart-badge-pop' : ''
                          }`}
                        >
                          {cartCount}
                        </span>
                      )}
                    </div>
                    <span className="hidden lg:inline">Carrito</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Mobile Sticky Search Bar (< md) + Category Navigation Bar (md+) */}
        <div className="sticky top-0 md:static z-40 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-t-2 border-[#0EA5E9] border-b border-sky-100/90 dark:border-slate-800/90 shadow-xs transition-colors">
          <div className="max-w-7xl mx-auto px-2.5 sm:px-4 lg:px-8 py-2">
            <div className="flex items-center justify-between gap-2 lg:gap-4">
              {/* Mobile Sticky Search Bar (< md only, since md+ displays it directly inside the main header above) */}
              <div ref={mobileSearchContainerRef} className="relative flex-1 min-w-0 md:hidden">
                <form
                  onSubmit={handleSearchFormSubmit}
                  role="search"
                  className={`relative flex items-center gap-0.5 h-11 pl-3.5 pr-1 rounded-xl glass-search-bar ${
                    isListening ? 'glass-search-bar-listening' : ''
                  }`}
                >
                  <input
                    ref={mobileSearchInputRef}
                    type="text"
                    inputMode="search"
                    enterKeyHint="search"
                    autoComplete="off"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={isAutocompleteOpen}
                    aria-controls="mobile-search-autocomplete"
                    aria-activedescendant={
                      highlightedSuggestionIndex >= 0
                        ? `mobile-search-autocomplete-option-${highlightedSuggestionIndex}`
                        : undefined
                    }
                    placeholder={
                      isListening
                        ? 'Escuchando... hablá ahora'
                        : 'Buscar artículos importados...'
                    }
                    aria-label="Buscar artículos importados"
                    value={searchQuery}
                    onChange={(e) => handleSearchInputChange(e.target.value)}
                    onFocus={handleSearchInputFocus}
                    onKeyDown={handleSearchInputKeyDown}
                    className="flex-1 min-w-0 h-full bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-500/85 dark:placeholder:text-slate-400 text-base focus:outline-hidden"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={handleClearSearch}
                      aria-label="Limpiar búsqueda"
                      title="Limpiar búsqueda"
                      className="min-w-[32px] min-h-[36px] flex items-center justify-center rounded-lg glass-search-action-btn text-slate-500 dark:text-slate-300 hover:text-slate-800 dark:hover:text-white shrink-0 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={toggleListening}
                    aria-pressed={isListening}
                    aria-label={
                      isListening
                        ? 'Detener búsqueda por voz'
                        : 'Buscar por voz con micrófono'
                    }
                    title={
                      !isVoiceSupported
                        ? 'Búsqueda por voz no disponible en este navegador'
                        : isListening
                        ? 'Escuchando... Tocá para detener'
                        : 'Buscar por voz'
                    }
                    className={`min-w-[36px] min-h-[38px] flex items-center justify-center rounded-lg shrink-0 cursor-pointer ${
                      isListening
                        ? 'glass-btn-accent animate-pulse'
                        : 'glass-search-action-btn text-[#0284C7] dark:text-sky-400'
                    }`}
                  >
                    {isListening ? (
                      <MicOff className="w-4 h-4" />
                    ) : (
                      <Mic className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenVisualSearch?.()}
                    aria-label="Buscar por foto"
                    title="Buscar por foto"
                    className="min-w-[36px] min-h-[38px] flex items-center justify-center rounded-lg glass-search-action-btn text-[#0284C7] dark:text-sky-400 shrink-0 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                  <button
                    type="submit"
                    className="h-9 w-9 flex items-center justify-center glass-btn-primary rounded-lg shrink-0 cursor-pointer"
                    title="Buscar artículos"
                    aria-label="Buscar artículos"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                </form>

                {isListening && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="mt-1.5 px-3 py-1.5 rounded-xl bg-orange-50/85 dark:bg-orange-950/65 backdrop-blur-md border border-orange-300/60 dark:border-orange-500/35 shadow-sm text-[11px] font-semibold text-[#C2410C] dark:text-orange-300 flex items-center justify-between gap-2"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <span className="w-2 h-2 rounded-full bg-[#EA580C] animate-ping shrink-0" />
                      <span>Escuchando tu voz...</span>
                    </span>
                    <button
                      type="button"
                      onClick={toggleListening}
                      className="font-bold underline shrink-0 cursor-pointer"
                    >
                      Detener
                    </button>
                  </div>
                )}

                <SearchAutocomplete
                  suggestions={autocompleteSuggestions}
                  categorySuggestions={categorySuggestions}
                  recentSearches={recentSearches}
                  query={searchQuery}
                  isOpen={isAutocompleteOpen}
                  highlightedIndex={highlightedSuggestionIndex}
                  listboxId="mobile-search-autocomplete"
                  onHighlightChange={setHighlightedSuggestionIndex}
                  onSelectProduct={handleSelectAutocompleteProduct}
                  onSelectCategory={handleSelectAutocompleteCategory}
                  onSelectRecentSearch={handleSelectRecentSearch}
                  onRemoveRecentSearch={handleRemoveRecentSearch}
                  onClearRecentSearches={handleClearRecentSearches}
                  onSubmitSearch={() => {
                    recordSearchTerm(searchQuery);
                    setIsAutocompleteOpen(false);
                    setHighlightedSuggestionIndex(-1);
                    mobileSearchInputRef.current?.blur();
                    onSearchSubmit(searchQuery);
                  }}
                  onClearQuery={handleClearSearch}
                />
              </div>

              {/* Compact Mobile Menu Trigger (< md); primary Inicio/Categorías/Mis Compras/Carrito live in MobileBottomNav */}
              <div className="flex md:hidden items-center gap-1.5 shrink-0">
                {showReturnHome && onReturnHome && (
                  <button
                    type="button"
                    onClick={onReturnHome}
                    aria-label="Volver al inicio"
                    title="Volver al inicio"
                    className="min-h-[44px] inline-flex items-center justify-center gap-1 px-2.5 py-2 bg-[#4BA2B6] hover:bg-[#3E8DA0] border border-[#4BA2B6] text-white rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4 shrink-0 text-white" />
                    <Home className="w-3.5 h-3.5 shrink-0 text-white" />
                    <span className="hidden sm:inline">Inicio</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(true)}
                  aria-label="Abrir menú"
                  aria-expanded={isDrawerOpen}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center glass-btn-surface text-slate-700 dark:text-slate-200 rounded-lg cursor-pointer relative"
                >
                  <Menu className="w-5 h-5" />
                  {unreadAlertsCount > 0 && (
                    <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-[#EA580C] border border-white dark:border-slate-900" />
                  )}
                </button>
              </div>

              {/* Tablet/Desktop Category & Menu Strip (md+) */}
              <div className="hidden md:flex items-center justify-between gap-4 w-full">
                <div className="flex items-center gap-2.5 shrink-0">
                  {showReturnHome && onReturnHome && (
                    <button
                      type="button"
                      onClick={onReturnHome}
                      aria-label="Volver a la página principal"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#4BA2B6] hover:bg-[#3E8DA0] border border-[#4BA2B6] text-white rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 shrink-0 text-white" />
                      <Home className="w-3.5 h-3.5 shrink-0 text-white" />
                      <span>Volver al inicio</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsDrawerOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 glass-btn-subtle text-[#0284C7] dark:text-sky-400 rounded-lg text-xs font-bold cursor-pointer"
                    title="Abrir menú completo"
                    aria-label="Abrir menú completo"
                    aria-expanded={isDrawerOpen}
                  >
                    <Menu className="w-4 h-4" />
                    <span>Menú</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenPostalCodeModal}
                    className="flex lg:hidden items-center gap-1.5 px-2.5 py-1 glass-btn-surface rounded-lg text-left cursor-pointer"
                    title="Cambiar código postal de entrega"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#EA580C] dark:text-orange-400 shrink-0" />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      Envíos CP {postalCode}
                    </span>
                  </button>
                </div>

                <nav className="flex items-center gap-3 lg:gap-4 text-xs font-medium text-slate-700 dark:text-slate-300 min-w-0">
                  <div className="relative shrink-0" ref={categoryDropdownRef}>
                    <button
                      type="button"
                      onClick={() => setIsCategoryMenuOpen((prev) => !prev)}
                      aria-expanded={isCategoryMenuOpen}
                      className={`flex items-center gap-1 font-semibold py-1.5 px-2.5 rounded-xl border transition-all whitespace-nowrap cursor-pointer ${
                        isCategoryMenuOpen
                          ? 'bg-sky-100/80 dark:bg-sky-950/60 border-sky-300/70 dark:border-sky-500/40 text-[#0284C7] dark:text-sky-300 shadow-xs'
                          : 'border-transparent hover:text-[#0284C7] dark:hover:text-sky-400 hover:bg-sky-50/75 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <span>Categorías</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-[#EA580C] dark:text-orange-400 transition-transform duration-200 ${
                          isCategoryMenuOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isCategoryMenuOpen && (
                      <div className="fixed sm:absolute left-4 sm:left-0 mt-2 w-68 glass-dropdown-panel rounded-2xl p-1.5 z-50 max-h-[72vh] overflow-y-auto animate-in fade-in slide-in-from-top-1">
                        {onOpenVisualCategories && (
                          <div className="pb-1.5 mb-1.5 border-b border-sky-200/50 dark:border-white/10">
                            <button
                              type="button"
                              onClick={() => {
                                onOpenVisualCategories();
                                setIsCategoryMenuOpen(false);
                              }}
                              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer ${
                                isVisualCategoriesActive
                                  ? 'glass-btn-primary'
                                  : 'glass-btn-subtle text-[#0284C7] dark:text-sky-300'
                              }`}
                            >
                              <span className="flex items-center gap-2">
                                <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                                <span>Vista visual de categorías</span>
                              </span>
                              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                            </button>
                          </div>
                        )}
                        <div className="space-y-0.5">
                          {categories.map((cat) => {
                            const isActive = selectedCategory === cat.id;
                            return (
                              <button
                                key={cat.id}
                                type="button"
                                data-active={isActive}
                                onClick={() => {
                                  onSelectCategory(cat.id);
                                  setIsCategoryMenuOpen(false);
                                }}
                                className={`group glass-dropdown-item w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 cursor-pointer ${
                                  isActive
                                    ? 'font-bold text-[#0284C7] dark:text-sky-300'
                                    : 'text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white'
                                }`}
                              >
                                <span className="truncate">{cat.label}</span>
                                <ChevronRight
                                  className={`w-3.5 h-3.5 shrink-0 transition-opacity ${
                                    isActive
                                      ? 'text-[#EA580C] dark:text-orange-400 opacity-100'
                                      : 'text-slate-400 opacity-0 group-hover:opacity-100'
                                  }`}
                                />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3 lg:gap-4 overflow-x-auto touch-scroll-x min-w-0">
                    {dynamicNavCategories.map((cat) => {
                      const shortLabel = cat.label.split(',')[0].split(' y ')[0];
                      const isActive = selectedCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => onSelectCategory(cat.id)}
                          className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isActive
                              ? 'text-[#0284C7] dark:text-sky-400 font-bold underline underline-offset-4'
                              : 'hover:text-[#0284C7] dark:hover:text-sky-400'
                          }`}
                        >
                          {shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </nav>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Full Slide-Over Hamburger Menu Drawer (works cleanly on mobile, tablet & desktop) */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end glass-drawer-backdrop animate-in fade-in"
          role="dialog"
          aria-modal="true"
          aria-label="Menú principal"
          onClick={() => setIsDrawerOpen(false)}
        >
          <div
            className="w-full max-w-sm glass-drawer-shell h-full sm:rounded-l-2xl overflow-hidden flex flex-col pt-[env(safe-area-inset-top)] animate-in slide-in-from-right duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="px-4 py-3.5 glass-drawer-header text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shadow-xs">
                  <Menu className="w-5 h-5 text-orange-200" />
                </span>
                <div>
                  <span className="font-black text-sm tracking-tight block leading-tight">
                    EL PIRATA CBA
                  </span>
                  <span className="text-[11px] text-sky-100/95 block leading-tight">
                    Menú y Categorías
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                aria-label="Cerrar menú"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full glass-btn-overlay cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Scroll Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {/* Quick Postal Code (mobile only; md+ shows it directly in the header) */}
              <div className="flex md:hidden items-center justify-between gap-2 pb-3 border-b border-sky-200/45 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    onOpenPostalCodeModal();
                    setIsDrawerOpen(false);
                  }}
                  className="min-h-[44px] flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100 px-3.5 py-2 glass-btn-subtle rounded-xl flex-1 cursor-pointer"
                >
                  <MapPin className="w-4 h-4 text-[#EA580C] dark:text-orange-400 shrink-0" />
                  <span>Envíos a CP ({postalCode})</span>
                </button>
              </div>

              {/* Theme Selector (Light / Dark) inside Menu */}
              <div className="space-y-2 pb-3 border-b border-sky-200/45 dark:border-white/10">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Apariencia
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {theme === 'dark' ? 'Lectura nocturna' : 'Modo diurno'}
                  </span>
                </div>
                <div
                  role="group"
                  aria-label="Selector de tema"
                  className="grid grid-cols-2 gap-1.5 p-1 glass-drawer-segment rounded-2xl"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (theme !== 'light') onToggleTheme();
                    }}
                    aria-pressed={theme === 'light'}
                    className={`min-h-[40px] flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      theme === 'light'
                        ? 'glass-btn-surface text-[#0284C7]'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Sun
                      className={`w-4 h-4 shrink-0 ${
                        theme === 'light' ? 'text-amber-500' : 'text-slate-400'
                      }`}
                    />
                    <span>Claro</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (theme !== 'dark') onToggleTheme();
                    }}
                    aria-pressed={theme === 'dark'}
                    className={`min-h-[40px] flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      theme === 'dark'
                        ? 'glass-btn-surface text-amber-300'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Moon
                      className={`w-4 h-4 shrink-0 ${
                        theme === 'dark' ? 'text-amber-300' : 'text-[#0284C7]'
                      }`}
                    />
                    <span>Oscuro</span>
                  </button>
                </div>
              </div>

              {/* Commercial Quick Filters */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block">
                  Accesos Rápidos
                </span>
                <div className="grid grid-cols-1 gap-1.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      onFilterStockCba();
                      setIsDrawerOpen(false);
                    }}
                    className="min-h-[44px] flex items-center justify-between px-3.5 py-2 glass-btn-subtle-orange text-slate-800 dark:text-slate-100 rounded-xl cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-[#EA580C] dark:text-orange-400 fill-[#EA580C] dark:fill-orange-400" />
                      <span>Stock hoy en Córdoba</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#EA580C] dark:text-orange-400" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onFilterFreeShipping();
                      setIsDrawerOpen(false);
                    }}
                    className="min-h-[44px] flex items-center justify-between px-3.5 py-2 glass-btn-subtle text-slate-800 dark:text-slate-100 rounded-xl cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Truck className="w-4 h-4 text-[#0284C7] dark:text-sky-400" />
                      <span>Artículos con envío gratis</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#0284C7] dark:text-sky-400" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onFilterInstallments();
                      setIsDrawerOpen(false);
                    }}
                    className="min-h-[44px] flex items-center justify-between px-3.5 py-2 glass-btn-subtle text-slate-800 dark:text-slate-100 rounded-xl cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-[#0284C7] dark:text-sky-400" />
                      <span>Cuotas sin interés</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#0284C7] dark:text-sky-400" />
                  </button>
                </div>
              </div>

              {/* All Categories */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block">
                    Categorías del Catálogo
                  </span>
                  {onOpenVisualCategories && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenVisualCategories();
                        setIsDrawerOpen(false);
                      }}
                      className="text-[11px] font-bold text-[#0284C7] dark:text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <LayoutGrid className="w-3 h-3" />
                      <span>Ver banners</span>
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-1.5 text-xs font-medium">
                  {categories.map((cat) => {
                    const isActive = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          onSelectCategory(cat.id);
                          setIsDrawerOpen(false);
                        }}
                        className={`min-h-[44px] flex items-center justify-between text-left px-3.5 py-2.5 rounded-xl cursor-pointer ${
                          isActive
                            ? 'glass-btn-primary font-bold'
                            : 'glass-btn-surface text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <span>{cat.label}</span>
                        <ChevronRight
                          className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Notifications & My Orders */}
              {(onOpenOrders || onOpenPriceAlerts) && (
                <div className="space-y-2 pt-2 border-t border-sky-200/45 dark:border-white/10">
                  {onOpenPriceAlerts && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenPriceAlerts();
                        setIsDrawerOpen(false);
                      }}
                      className="w-full min-h-[44px] flex items-center justify-between gap-2 px-3.5 py-2.5 glass-btn-subtle-orange text-[#C2410C] dark:text-orange-300 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        {unreadAlertsCount > 0 ? (
                          <BellRing className="w-4 h-4 text-[#EA580C] dark:text-orange-400" />
                        ) : (
                          <Bell className="w-4 h-4 text-[#EA580C] dark:text-orange-400" />
                        )}
                        <span>Notificaciones</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        {unreadAlertsCount > 0 && (
                          <span className="px-1.5 py-0.5 bg-[#EA580C] text-white text-[10px] font-bold rounded-full tabular-nums">
                            {unreadAlertsCount}
                          </span>
                        )}
                        <ChevronRight className="w-4 h-4" />
                      </span>
                    </button>
                  )}

                  {onOpenOrders && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenOrders();
                        setIsDrawerOpen(false);
                      }}
                      className="w-full min-h-[44px] flex items-center justify-between gap-2 px-3.5 py-2.5 glass-btn-subtle text-[#0284C7] dark:text-sky-400 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Truck className="w-4 h-4 text-[#0284C7] dark:text-sky-400" />
                        <span>Mis Pedidos</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        {ordersCount > 0 && (
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold tabular-nums">
                            ({ordersCount})
                          </span>
                        )}
                        <ChevronRight className="w-4 h-4" />
                      </span>
                    </button>
                  )}
                </div>
              )}

              {/* Account Actions */}
              <div className="space-y-2 pt-2 border-t border-sky-200/45 dark:border-white/10">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block">
                  Mi Cuenta
                </span>
                {currentUser ? (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenLogin();
                      setIsDrawerOpen(false);
                    }}
                    className="w-full min-h-[44px] flex items-center justify-center gap-2 text-xs font-bold glass-btn-subtle text-[#0284C7] dark:text-sky-400 px-3 py-2.5 rounded-xl cursor-pointer"
                  >
                    <UserIcon className="w-4 h-4" />
                    <span className="truncate">{currentUser.name}</span>
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        onOpenRegister();
                        setIsDrawerOpen(false);
                      }}
                      className="min-h-[44px] flex items-center justify-center gap-1.5 font-bold glass-btn-accent px-3 py-2 rounded-xl cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Crear cuenta</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenLogin();
                        setIsDrawerOpen(false);
                      }}
                      className="min-h-[44px] flex items-center justify-center gap-1.5 font-bold glass-btn-subtle text-[#0284C7] dark:text-sky-400 px-3 py-2 rounded-xl cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>Iniciar sesión</span>
                    </button>
                  </div>
                )}

                {canAccessAdmin ? (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenAdmin();
                      setIsDrawerOpen(false);
                    }}
                    className="w-full min-h-[44px] flex items-center justify-center gap-2 text-xs font-bold glass-btn-dark px-3 py-2.5 rounded-xl cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-orange-300 shrink-0" />
                    <span>Panel de Administrador</span>
                  </button>
                ) : null}
              </div>

              <PWAInstallButton fullWidth onAction={() => setIsDrawerOpen(false)} />
            </div>
          </div>
        </div>
      )}
    </>
  );
});
