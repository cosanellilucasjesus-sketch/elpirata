import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  FolderTree,
  Link2,
  Package,
  Search,
  X,
} from 'lucide-react';
import { CategoryItem, Product } from '../../../types';
import {
  BannerRedirectType,
  buildCategoryHref,
  buildProductDetailHref,
  extractCategoryIdFromLink,
  extractProductIdFromLink,
  inferBannerRedirectType,
} from '../../../utils/bannerLinks';
import { formatARSSpaced } from '../../../utils/formatters';

export interface BannerRedirectChange {
  redirectType: BannerRedirectType;
  productId?: string;
  categoryId?: string;
  linkUrl?: string;
}

interface BannerRedirectSelectorProps {
  label?: string;
  redirectType?: BannerRedirectType;
  productId?: string;
  categoryId?: string;
  linkUrl?: string;
  products: Product[];
  categories: CategoryItem[];
  priorityProducts?: Product[];
  defaultCategoryId?: string;
  allowAllCategory?: boolean;
  showCustomLink?: boolean;
  compact?: boolean;
  onChange: (next: BannerRedirectChange) => void;
}

export const BannerRedirectSelector: React.FC<BannerRedirectSelectorProps> = ({
  label = 'Redirección al hacer clic',
  redirectType,
  productId,
  categoryId,
  linkUrl,
  products,
  categories,
  priorityProducts,
  defaultCategoryId,
  allowAllCategory = true,
  showCustomLink = false,
  compact = false,
  onChange,
}) => {
  const effectiveType = inferBannerRedirectType({
    redirectType,
    productId,
    categoryId,
    linkUrl,
  });

  const resolvedProductId =
    (productId || '').trim() || extractProductIdFromLink(linkUrl) || '';
  const selectedProduct = useMemo(
    () => products.find((p) => p.id === resolvedProductId),
    [products, resolvedProductId]
  );

  const selectableCategories = useMemo(
    () => categories.filter((c) => c.id !== 'all'),
    [categories]
  );

  const categoryOptions = useMemo(() => {
    const base = allowAllCategory
      ? [{ id: 'all', label: 'Toda la tienda / Catálogo' }, ...selectableCategories]
      : selectableCategories;
    return base;
  }, [allowAllCategory, selectableCategories]);

  const resolvedCategoryId = useMemo(() => {
    const direct = (categoryId || '').trim();
    if (direct && categoryOptions.some((c) => c.id === direct)) {
      return direct;
    }
    const fromLink = extractCategoryIdFromLink(linkUrl);
    if (fromLink && categoryOptions.some((c) => c.id === fromLink)) {
      return fromLink;
    }
    return categoryOptions[0]?.id || (allowAllCategory ? 'all' : '');
  }, [categoryId, linkUrl, categoryOptions, allowAllCategory]);

  const selectedCategoryObj = useMemo(
    () => categoryOptions.find((c) => c.id === resolvedCategoryId),
    [categoryOptions, resolvedCategoryId]
  );

  const [isPickingProduct, setIsPickingProduct] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showManualLink, setShowManualLink] = useState(false);

  const priorityIdSet = useMemo(
    () => new Set((priorityProducts || []).map((p) => p.id)),
    [priorityProducts]
  );

  const orderedProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? products.filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            p.id.toLowerCase().includes(q) ||
            (p.category || '').toLowerCase().includes(q)
        )
      : products;

    return [...filtered].sort((a, b) => {
      const aPri = priorityIdSet.has(a.id) ? 0 : 1;
      const bPri = priorityIdSet.has(b.id) ? 0 : 1;
      if (aPri !== bPri) return aPri - bPri;
      const aActive = a.isActive !== false ? 0 : 1;
      const bActive = b.isActive !== false ? 0 : 1;
      if (aActive !== bActive) return aActive - bActive;
      return a.title.localeCompare(b.title);
    });
  }, [products, priorityIdSet, searchQuery]);

  const handleSwitchType = (nextType: BannerRedirectType) => {
    if (nextType === effectiveType) return;
    if (nextType === 'product') {
      const nextProdId = resolvedProductId || undefined;
      setIsPickingProduct(!nextProdId);
      onChange({
        redirectType: 'product',
        productId: nextProdId,
        categoryId: defaultCategoryId,
        linkUrl: nextProdId ? buildProductDetailHref(nextProdId) : undefined,
      });
      return;
    }

    const nextCat =
      resolvedCategoryId ||
      selectableCategories[0]?.id ||
      (allowAllCategory ? 'all' : '');
    setIsPickingProduct(false);
    onChange({
      redirectType: 'category',
      productId: undefined,
      categoryId: nextCat || undefined,
      linkUrl: nextCat ? buildCategoryHref(nextCat) : '#catalogo',
    });
  };

  const handleSelectProduct = (prod: Product) => {
    setIsPickingProduct(false);
    setSearchQuery('');
    onChange({
      redirectType: 'product',
      productId: prod.id,
      categoryId: defaultCategoryId,
      linkUrl: buildProductDetailHref(prod.id),
    });
  };

  const handleClearProduct = () => {
    setIsPickingProduct(true);
    onChange({
      redirectType: 'product',
      productId: undefined,
      categoryId: defaultCategoryId,
      linkUrl: undefined,
    });
  };

  const handleSelectCategory = (nextCatId: string) => {
    onChange({
      redirectType: 'category',
      productId: undefined,
      categoryId: nextCatId || undefined,
      linkUrl: buildCategoryHref(nextCatId),
    });
  };

  const destinationSummary =
    effectiveType === 'product'
      ? selectedProduct
        ? `Destino: Producto · ${selectedProduct.title}`
        : 'Destino: Producto sin asignar'
      : selectedCategoryObj
        ? `Destino: Categoría · ${selectedCategoryObj.label}`
        : 'Destino: Categoría sin asignar';

  const showProductPicker =
    effectiveType === 'product' && (!selectedProduct || isPickingProduct);

  return (
    <div
      className={`rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/75 dark:bg-slate-800/35 ${
        compact ? 'p-2.5 space-y-2' : 'p-3 space-y-2.5'
      }`}
    >
      {/* Header + Active Destination Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-100">
          <Link2 className="w-3.5 h-3.5 text-[#0EA5E9] shrink-0" />
          <span>{label}</span>
        </span>
        <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 truncate max-w-full">
          {destinationSummary}
        </span>
      </div>

      {/* Mutually Exclusive 2-Option Segmented Toggle */}
      <div
        role="group"
        aria-label={label}
        className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-200/75 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
      >
        <button
          type="button"
          aria-pressed={effectiveType === 'product'}
          onClick={() => handleSwitchType('product')}
          className={`min-h-[36px] px-2.5 py-1.5 rounded-md text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#4BA2B6] ${
            effectiveType === 'product'
              ? 'bg-white dark:bg-slate-800 text-[#0284C7] dark:text-sky-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Package className="w-3.5 h-3.5 shrink-0" />
          <span>Producto específico</span>
        </button>

        <button
          type="button"
          aria-pressed={effectiveType === 'category'}
          onClick={() => handleSwitchType('category')}
          className={`min-h-[36px] px-2.5 py-1.5 rounded-md text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#4BA2B6] ${
            effectiveType === 'category'
              ? 'bg-white dark:bg-slate-800 text-[#EA580C] dark:text-orange-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <FolderTree className="w-3.5 h-3.5 shrink-0" />
          <span>Categoría</span>
        </button>
      </div>

      {/* Mode 1: Producto específico */}
      {effectiveType === 'product' && (
        <div className="space-y-2">
          {selectedProduct ? (
            <div className="flex items-center justify-between gap-2.5 p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={selectedProduct.image}
                  alt={selectedProduct.title}
                  className="w-10 h-10 rounded-md object-contain bg-white border border-slate-200 dark:border-slate-700 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {selectedProduct.title}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
                    ID: {selectedProduct.id} · {formatARSSpaced(selectedProduct.price)}
                    {selectedProduct.isActive === false
                      ? ' · Pausado en catálogo'
                      : ''}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsPickingProduct((prev) => !prev)}
                  className="min-h-[30px] px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-[#3E8DA0] text-[11px] font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#4BA2B6]"
                >
                  {isPickingProduct ? 'Cerrar lista' : 'Cambiar'}
                </button>
                <button
                  type="button"
                  onClick={handleClearProduct}
                  aria-label="Quitar producto vinculado"
                  className="min-h-[30px] px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-[11px] font-semibold text-amber-800 dark:text-amber-200">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>
                Seleccioná un producto del catálogo para que el clic abra su detalle.
              </span>
            </div>
          )}

          {showProductPicker && (
            <div className="space-y-1.5 p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por nombre, marca o SKU..."
                  className="w-full pl-8 pr-7 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#0EA5E9]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {orderedProducts.length === 0 ? (
                  <p className="py-3 text-center text-[11px] text-slate-500 dark:text-slate-400">
                    No encontramos productos con &quot;{searchQuery}&quot;.
                  </p>
                ) : (
                  orderedProducts.slice(0, 40).map((prod) => {
                    const isSelected = prod.id === resolvedProductId;
                    const isPriority = priorityIdSet.has(prod.id);
                    return (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => handleSelectProduct(prod)}
                        className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-sky-50 dark:bg-sky-950/50'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={prod.image}
                            alt=""
                            className="w-8 h-8 rounded object-contain bg-white border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                              {isPriority ? '★ ' : ''}
                              {prod.title}
                            </p>
                            <p className="text-[10.5px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
                              {prod.id} · {formatARSSpaced(prod.price)}
                              {prod.isActive === false ? ' · Pausado' : ''}
                            </p>
                          </div>
                        </div>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-[#0EA5E9] shrink-0" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Mode 2: Categoría */}
      {effectiveType === 'category' && (
        <div className="space-y-1.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
            <div>
              <label className="block text-[10.5px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                Categoría de destino
              </label>
              <select
                value={resolvedCategoryId}
                onChange={(e) => handleSelectCategory(e.target.value)}
                className="w-full min-h-[34px] px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-[#0EA5E9]"
              >
                {categoryOptions.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug pt-0 sm:pt-4">
              {selectedCategoryObj ? (
                <span>
                  Al hacer clic abrirá{' '}
                  <strong className="text-slate-900 dark:text-white">
                    {selectedCategoryObj.label}
                  </strong>{' '}
                  <span className="text-slate-400 dark:text-slate-500">
                    ({buildCategoryHref(selectedCategoryObj.id)})
                  </span>
                </span>
              ) : (
                <span className="text-amber-700 dark:text-amber-300">
                  Elegí una categoría destino.
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Optional advanced manual link toggle */}
      {showCustomLink && (
        <div className="pt-1 border-t border-slate-200/70 dark:border-slate-700/70">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowManualLink((prev) => !prev)}
              className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 hover:text-[#0284C7] dark:hover:text-sky-300 cursor-pointer"
            >
              {showManualLink
                ? 'Ocultar ruta manual'
                : '¿Usar enlace manual o sección especial (#ofertas, URL)?'}
            </button>
            {linkUrl && (
              <span className="text-[10px] text-slate-400 dark:text-slate-500 truncate max-w-[180px]">
                {linkUrl}
              </span>
            )}
          </div>
          {showManualLink && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <input
                type="text"
                value={linkUrl || ''}
                onChange={(e) =>
                  onChange({
                    redirectType: effectiveType,
                    productId: effectiveType === 'product' ? resolvedProductId || undefined : undefined,
                    categoryId: effectiveType === 'category' ? resolvedCategoryId || undefined : defaultCategoryId,
                    linkUrl: e.target.value,
                  })
                }
                placeholder="?productId=..., #ofertas, #catalogo o https://..."
                className="flex-1 min-w-[180px] px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
              />
              {['#ofertas', '#catalogo'].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() =>
                    onChange({
                      redirectType: 'category',
                      productId: undefined,
                      categoryId: 'all',
                      linkUrl: tag,
                    })
                  }
                  className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10.5px] font-semibold text-slate-600 dark:text-slate-300 hover:border-[#3E8DA0] cursor-pointer"
                >
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
