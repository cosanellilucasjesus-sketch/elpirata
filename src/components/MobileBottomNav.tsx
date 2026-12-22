import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronRight,
  Home,
  LayoutGrid,
  Package,
  Share2,
  ShoppingBag,
  ShoppingCart,
  X,
} from 'lucide-react';
import { CategoryItem, Product } from '../types';
import { sanitizeShareUrl } from '../data/adminMockData';

interface MobileBottomNavProps {
  categories: CategoryItem[];
  products: Product[];
  selectedCategory: string;
  showOnlyFavorites: boolean;
  isVisualCategoriesActive?: boolean;
  isCartOpen: boolean;
  isOrdersOpen: boolean;
  cartCount: number;
  ordersCount: number;
  unreadAlertsCount: number;
  shareUrl?: string;
  shareTitle?: string;
  shareText?: string;
  onGoHome: () => void;
  onOpenVisualCategories?: () => void;
  onSelectCategory: (categoryId: string) => void;
  onOpenOrders: () => void;
  onOpenCart: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = React.memo(({
  categories,
  products,
  selectedCategory,
  showOnlyFavorites,
  isVisualCategoriesActive = false,
  isCartOpen,
  isOrdersOpen,
  cartCount,
  ordersCount,
  unreadAlertsCount,
  shareUrl: configuredShareUrl,
  shareTitle: configuredShareTitle,
  shareText: configuredShareText,
  onGoHome,
  onOpenVisualCategories,
  onSelectCategory,
  onOpenOrders,
  onOpenCart,
}) => {
  const [isCategoriesSheetOpen, setIsCategoriesSheetOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const shareResetTimerRef = useRef<number | null>(null);
  const prevCartCountRef = useRef(cartCount);
  const [cartBumpKey, setCartBumpKey] = useState(0);

  useEffect(() => {
    return () => {
      if (shareResetTimerRef.current !== null) {
        window.clearTimeout(shareResetTimerRef.current);
      }
    };
  }, []);

  const showCopiedFeedback = useCallback(() => {
    setShareCopied(true);
    if (shareResetTimerRef.current !== null) {
      window.clearTimeout(shareResetTimerRef.current);
    }
    shareResetTimerRef.current = window.setTimeout(() => {
      shareResetTimerRef.current = null;
      setShareCopied(false);
    }, 2000);
  }, []);

  const handleShare = useCallback(async () => {
    setIsCategoriesSheetOpen(false);
    const safeConfiguredUrl = sanitizeShareUrl(configuredShareUrl);
    const shareUrl =
      safeConfiguredUrl || (typeof window !== 'undefined' ? window.location.href : '');
    const shareTitle =
      (configuredShareTitle && configuredShareTitle.trim()) ||
      (typeof document !== 'undefined' && document.title) ||
      'El Pirata CBA';
    const shareText =
      (configuredShareText && configuredShareText.trim()) ||
      'Mirá El Pirata CBA - Artículos Importados de China';
    const shareData: ShareData = {
      title: shareTitle,
      text: shareText,
      url: shareUrl,
    };

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if ((err as { name?: string } | null)?.name === 'AbortError') {
          return;
        }
      }
    }

    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function' &&
      shareUrl
    ) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        showCopiedFeedback();
      } catch {
        // Ignore clipboard errors in restricted contexts
      }
    }
  }, [configuredShareUrl, configuredShareTitle, configuredShareText, showCopiedFeedback]);

  useEffect(() => {
    const prev = prevCartCountRef.current;
    prevCartCountRef.current = cartCount;

    if (cartCount > prev) {
      setCartBumpKey((k) => k + 1);
    }
  }, [cartCount]);

  useEffect(() => {
    if (!isCategoriesSheetOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsCategoriesSheetOpen(false);
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isCategoriesSheetOpen]);

  // Close sheet automatically if user opens Cart or Orders
  useEffect(() => {
    if (isCartOpen || isOrdersOpen) {
      setIsCategoriesSheetOpen(false);
    }
  }, [isCartOpen, isOrdersOpen]);

  const isHomeActive =
    !isCategoriesSheetOpen &&
    !isVisualCategoriesActive &&
    !isOrdersOpen &&
    !isCartOpen &&
    !showOnlyFavorites &&
    selectedCategory === 'all';

  const isCategoriesActive =
    Boolean(isVisualCategoriesActive) ||
    isCategoriesSheetOpen ||
    (!isOrdersOpen && !isCartOpen && selectedCategory !== 'all');

  const isOrdersActive = isOrdersOpen;
  const isCartActive = isCartOpen;

  const ordersBadge = ordersCount;

  const { activeTotalCount, categoryCountsMap } = useMemo(() => {
    const counts = new Map<string, number>();
    let total = 0;
    for (const p of products) {
      if (p.isActive === false) continue;
      total += 1;
      counts.set(p.category, (counts.get(p.category) || 0) + 1);
    }
    return { activeTotalCount: total, categoryCountsMap: counts };
  }, [products]);

  return (
    <>
      {/* Ergonomic Categories Bottom Sheet (Mobile Only) */}
      {isCategoriesSheetOpen && (
        <div
          className="fixed inset-x-0 top-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-[45] md:hidden glass-modal-backdrop flex items-end animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
          aria-label="Seleccionar categoría"
          onClick={() => setIsCategoriesSheetOpen(false)}
        >
          <div
            className="w-full max-h-[75vh] glass-modal-shell rounded-t-3xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag handle + Header */}
            <div className="glass-modal-header pt-2 pb-3 px-4 flex flex-col gap-2">
              <div className="w-10 h-1 rounded-full bg-slate-400/50 dark:bg-white/25 mx-auto" />
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-sky-100/80 dark:bg-sky-900/55 border border-sky-200/80 dark:border-sky-400/25 flex items-center justify-center text-[#0284C7] dark:text-sky-300 shadow-2xs">
                    <LayoutGrid className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                      Categorías
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                      Tocá una categoría para explorar sus artículos
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsCategoriesSheetOpen(false)}
                  aria-label="Cerrar categorías"
                  className="min-w-[40px] min-h-[40px] rounded-full glass-btn-icon flex items-center justify-center text-slate-500 dark:text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Category Options List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {categories.map((cat) => {
                const isSelected = !showOnlyFavorites && selectedCategory === cat.id;
                const count =
                  cat.id === 'all'
                    ? activeTotalCount
                    : categoryCountsMap.get(cat.id) || 0;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setIsCategoriesSheetOpen(false);
                      onSelectCategory(cat.id);
                    }}
                    className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-3 text-left cursor-pointer ${
                      isSelected
                        ? 'glass-btn-subtle text-[#0284C7] dark:text-sky-300 font-bold'
                        : 'glass-btn-surface text-slate-800 dark:text-slate-100 font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Package
                        className={`w-4 h-4 shrink-0 ${
                          isSelected
                            ? 'text-[#0EA5E9]'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      />
                      <span className="text-xs sm:text-sm truncate">
                        {cat.id === 'all' ? 'Todo el catálogo' : cat.label}
                      </span>
                    </span>

                    <span className="flex items-center gap-1.5 shrink-0 text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      <span>{count}</span>
                      <ChevronRight
                        className={`w-4 h-4 ${
                          isSelected
                            ? 'text-[#0284C7] dark:text-sky-400'
                            : 'text-slate-400'
                        }`}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Fixed Ergonomic Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navegación principal móvil"
        className="fixed bottom-0 inset-x-0 z-40 md:hidden glass-bottom-nav pb-[env(safe-area-inset-bottom)] transition-colors"
      >
        <div className="grid grid-cols-5 h-16 max-w-lg mx-auto px-0.5">
          {/* 1. Inicio */}
          <button
            type="button"
            onClick={() => {
              setIsCategoriesSheetOpen(false);
              onGoHome();
            }}
            aria-current={isHomeActive ? 'page' : undefined}
            className={`relative flex flex-col items-center justify-center gap-1 min-h-[56px] px-0.5 my-1 rounded-2xl transition-all cursor-pointer ${
              isHomeActive
                ? 'text-[#0284C7] dark:text-sky-300 font-bold bg-[#4BA2B6]/12 dark:bg-sky-400/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-medium'
            }`}
          >
            {isHomeActive && (
              <span className="absolute top-0 w-8 h-0.5 rounded-full bg-[#0EA5E9] shadow-[0_0_8px_rgba(14,165,233,0.75)]" />
            )}
            <Home
              className={`w-5 h-5 ${
                isHomeActive ? 'stroke-[2.25]' : 'stroke-[1.75]'
              }`}
            />
            <span className="text-[10px] sm:text-[11px] leading-none whitespace-nowrap">
              Inicio
            </span>
          </button>

          {/* 2. Categorías */}
          <button
            type="button"
            onClick={() => {
              if (onOpenVisualCategories) {
                setIsCategoriesSheetOpen(false);
                onOpenVisualCategories();
                return;
              }
              setIsCategoriesSheetOpen((prev) => !prev);
            }}
            aria-expanded={onOpenVisualCategories ? undefined : isCategoriesSheetOpen}
            aria-current={isCategoriesActive ? 'page' : undefined}
            className={`glass-nav-tap relative flex flex-col items-center justify-center gap-1 min-h-[56px] px-0.5 my-1 rounded-2xl cursor-pointer ${
              isCategoriesActive
                ? 'text-[#0284C7] dark:text-sky-300 font-bold bg-[#4BA2B6]/12 dark:bg-sky-400/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-medium'
            }`}
          >
            {isCategoriesActive && (
              <span className="absolute top-0 w-8 h-0.5 rounded-full bg-[#0EA5E9] shadow-[0_0_8px_rgba(14,165,233,0.75)]" />
            )}
            <LayoutGrid
              className={`w-5 h-5 ${
                isCategoriesActive ? 'stroke-[2.25]' : 'stroke-[1.75]'
              }`}
            />
            <span className="text-[10px] sm:text-[11px] leading-none whitespace-nowrap">
              Categorías
            </span>
          </button>

          {/* 3. Compartir */}
          <button
            type="button"
            onClick={handleShare}
            aria-label={shareCopied ? 'Enlace copiado' : 'Compartir tienda'}
            className={`glass-nav-tap relative flex flex-col items-center justify-center gap-1 min-h-[56px] px-0.5 my-1 rounded-2xl cursor-pointer ${
              shareCopied
                ? 'text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-500/10'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-medium'
            }`}
          >
            {shareCopied ? (
              <Check className="w-5 h-5 stroke-[2.25]" />
            ) : (
              <Share2 className="w-5 h-5 stroke-[1.75]" />
            )}
            <span className="text-[10px] sm:text-[11px] leading-none whitespace-nowrap">
              {shareCopied ? 'Copiado' : 'Compartir'}
            </span>
          </button>

          {/* 4. Mis Compras */}
          <button
            type="button"
            onClick={() => {
              setIsCategoriesSheetOpen(false);
              onOpenOrders();
            }}
            aria-current={isOrdersActive ? 'page' : undefined}
            aria-label={`Mis Compras (${ordersBadge})`}
            className={`glass-nav-tap relative flex flex-col items-center justify-center gap-1 min-h-[56px] px-0.5 my-1 rounded-2xl cursor-pointer ${
              isOrdersActive
                ? 'text-[#0284C7] dark:text-sky-300 font-bold bg-[#4BA2B6]/12 dark:bg-sky-400/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-medium'
            }`}
          >
            {isOrdersActive && (
              <span className="absolute top-0 w-8 h-0.5 rounded-full bg-[#0EA5E9] shadow-[0_0_8px_rgba(14,165,233,0.75)]" />
            )}
            <div className="relative flex items-center justify-center">
              <ShoppingBag
                className={`w-5 h-5 ${
                  isOrdersActive ? 'stroke-[2.25]' : 'stroke-[1.75]'
                }`}
              />
              {ordersBadge > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold text-white bg-[#0284C7] flex items-center justify-center tabular-nums border border-white dark:border-slate-900">
                  {ordersBadge > 99 ? '99+' : ordersBadge}
                </span>
              )}
            </div>
            <span className="text-[10px] sm:text-[11px] leading-none whitespace-nowrap">
              Mis Compras
            </span>
          </button>

          {/* 5. Carrito */}
          <button
            type="button"
            onClick={() => {
              setIsCategoriesSheetOpen(false);
              onOpenCart();
            }}
            aria-current={isCartActive ? 'page' : undefined}
            aria-label={`Carrito (${cartCount})`}
            className={`glass-nav-tap relative flex flex-col items-center justify-center gap-1 min-h-[56px] px-0.5 my-1 rounded-2xl cursor-pointer ${
              isCartActive
                ? 'text-[#0284C7] dark:text-sky-300 font-bold bg-[#4BA2B6]/12 dark:bg-sky-400/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-medium'
            }`}
          >
            {isCartActive && (
              <span className="absolute top-0 w-8 h-0.5 rounded-full bg-[#0EA5E9] shadow-[0_0_8px_rgba(14,165,233,0.75)]" />
            )}
            <div className="relative flex items-center justify-center">
              <span
                key={`mob-icon-${cartBumpKey}`}
                className={`inline-flex items-center justify-center origin-center ${
                  cartBumpKey > 0 ? 'animate-cart-jiggle' : ''
                }`}
              >
                <ShoppingCart
                  className={`w-5 h-5 ${
                    isCartActive ? 'stroke-[2.25]' : 'stroke-[1.75]'
                  }`}
                />
              </span>
              {cartCount > 0 && (
                <span
                  key={`mob-badge-${cartBumpKey}`}
                  className={`absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 bg-[#EA580C] text-white text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums border border-white dark:border-slate-900 origin-center ${
                    cartBumpKey > 0 ? 'animate-cart-badge-pop' : ''
                  }`}
                >
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </div>
            <span className="text-[10px] sm:text-[11px] leading-none whitespace-nowrap">
              Carrito
            </span>
          </button>
        </div>
      </nav>
    </>
  );
});
