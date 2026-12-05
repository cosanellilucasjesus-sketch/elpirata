import React, { useState } from 'react';
import {
  Search,
  ArrowUpRight,
  Package,
  X,
  Clock,
  Trash2,
  FolderTree,
} from 'lucide-react';
import { CategoryItem, Product } from '../types';
import { OptimizedImage } from './OptimizedImage';
import { getSolidBadgeStyle } from '../utils/badgeColors';

export const RECENT_SEARCHES_STORAGE_KEY = 'pirata_recent_searches';
export const RECENT_SEARCHES_EVENT = 'pirata:recent-searches-changed';
export const MAX_RECENT_SEARCHES = 5;

export interface CategoryAutocompleteSuggestion {
  category: CategoryItem;
  productCount: number;
}

function dispatchRecentSearchesChanged(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(RECENT_SEARCHES_EVENT));
  } catch {
    // Ignore CustomEvent issues
  }
}

export function loadRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

export function persistRecentSearches(terms: string[]): void {
  try {
    localStorage.setItem(
      RECENT_SEARCHES_STORAGE_KEY,
      JSON.stringify(terms.slice(0, MAX_RECENT_SEARCHES))
    );
  } catch {
    // Ignore storage quota errors
  }
  dispatchRecentSearchesChanged();
}

export function addRecentSearch(existing: string[], rawQuery: string): string[] {
  const clean = rawQuery.trim();
  if (!clean) return existing;
  const lower = clean.toLowerCase();
  const next = [
    clean,
    ...existing.filter((item) => item.trim().toLowerCase() !== lower),
  ].slice(0, MAX_RECENT_SEARCHES);
  persistRecentSearches(next);
  return next;
}

export function removeRecentSearchItem(existing: string[], term: string): string[] {
  const lower = term.trim().toLowerCase();
  const next = existing.filter((item) => item.trim().toLowerCase() !== lower);
  persistRecentSearches(next);
  return next;
}

export function clearAllRecentSearches(): string[] {
  try {
    localStorage.removeItem(RECENT_SEARCHES_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  dispatchRecentSearchesChanged();
  return [];
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

interface ProductSearchFields {
  normTitle: string;
  normCategory: string;
  normTags: string;
  normVariants: string;
  normSpecs: string;
  normCategoryKeywords: string;
  combined: string;
}

const productSearchIndexCache = new WeakMap<Product, ProductSearchFields>();

function getProductSearchFields(product: Product): ProductSearchFields {
  const cached = productSearchIndexCache.get(product);
  if (cached) return cached;

  const normTitle = normalizeText(product.title);
  const normCategory = normalizeText(product.categoryLabel || '');
  const normTags = normalizeText((product.seoTags || []).join(' '));
  const normVariants = normalizeText((product.variants || []).join(' '));
  const normSpecs = normalizeText(
    (product.specs || []).map((s) => `${s.name} ${s.value}`).join(' ')
  );
  const normSeoMeta = normalizeText(product.seoMetaDescription || '');
  const normDesc = normalizeText(product.description || '');
  const normCategoryKeywords = `${normCategory} ${normTags}`.trim();
  const combined = [
    normTitle,
    normCategory,
    normTags,
    normVariants,
    normSpecs,
    normSeoMeta,
    normDesc,
  ]
    .filter(Boolean)
    .join(' ');

  const fields: ProductSearchFields = {
    normTitle,
    normCategory,
    normTags,
    normVariants,
    normSpecs,
    normCategoryKeywords,
    combined,
  };
  productSearchIndexCache.set(product, fields);
  return fields;
}

export function matchesProductSearchQuery(product: Product, query: string): boolean {
  const normQuery = normalizeText(query);
  if (!normQuery) return true;
  const tokens = normQuery.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;

  const { combined } = getProductSearchFields(product);
  return tokens.every((token) => combined.includes(token));
}

export function getCategoryAutocompleteSuggestions(
  categories: CategoryItem[],
  products: Product[],
  query: string,
  limit = 4
): CategoryAutocompleteSuggestion[] {
  const normQuery = normalizeText(query);
  if (!normQuery) return [];

  const tokens = normQuery.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  const countsByCategory = new Map<string, number>();
  const keywordsByCategory = new Map<string, string[]>();

  for (const product of products) {
    if (product.isActive === false) continue;
    countsByCategory.set(
      product.category,
      (countsByCategory.get(product.category) || 0) + 1
    );
    const { normCategoryKeywords } = getProductSearchFields(product);
    if (normCategoryKeywords) {
      const arr = keywordsByCategory.get(product.category);
      if (arr) {
        arr.push(normCategoryKeywords);
      } else {
        keywordsByCategory.set(product.category, [normCategoryKeywords]);
      }
    }
  }

  const scored: Array<CategoryAutocompleteSuggestion & { score: number }> = [];

  for (const category of categories) {
    if (category.id === 'all') continue;
    const normLabel = normalizeText(category.label);
    const normId = normalizeText(category.id.replace(/[-_]+/g, ' '));
    const normExtra = (keywordsByCategory.get(category.id) || []).join(' ');
    const combined = `${normLabel} ${normId} ${normExtra}`;

    const labelMatchesAll = tokens.every(
      (token) => normLabel.includes(token) || normId.includes(token)
    );
    const catalogMatchesAll =
      labelMatchesAll || tokens.every((token) => combined.includes(token));

    if (!catalogMatchesAll) continue;

    const words = normLabel.split(/\s+/);
    let score = 0;

    if (normLabel === normQuery) {
      score += 120;
    } else if (normLabel.startsWith(normQuery)) {
      score += 85;
    } else if (normLabel.includes(normQuery)) {
      score += 55;
    } else if (labelMatchesAll) {
      score += 35;
    } else {
      score += 12;
    }

    if (words.some((w) => w.startsWith(tokens[0]))) {
      score += 20;
    }

    const productCount = countsByCategory.get(category.id) || 0;
    if (productCount > 0) {
      score += Math.min(10, productCount);
    }

    scored.push({
      category,
      productCount,
      score,
    });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.productCount - a.productCount;
  });

  return scored.slice(0, limit).map(({ category, productCount }) => ({
    category,
    productCount,
  }));
}

export function getTitleAutocompleteSuggestions(
  products: Product[],
  query: string,
  limit = 6
): Product[] {
  const normQuery = normalizeText(query);
  if (!normQuery) return [];

  const tokens = normQuery.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  const scored: { product: Product; score: number; firstIndex: number }[] = [];

  for (const product of products) {
    if (product.isActive === false) continue;

    const fields = getProductSearchFields(product);
    const allTokensMatch = tokens.every((token) => fields.combined.includes(token));
    if (!allTokensMatch) continue;

    const firstTokenIndex = fields.normTitle.indexOf(tokens[0]);
    const titleWords = fields.normTitle.split(/\s+/);

    let score = 0;
    if (fields.normTitle === normQuery) {
      score += 120;
    } else if (fields.normTitle.startsWith(normQuery)) {
      score += 85;
    } else if (fields.normTitle.includes(normQuery)) {
      score += 55;
    } else if (tokens.every((t) => fields.normTitle.includes(t))) {
      score += 38;
    }

    if (titleWords.some((w) => w.startsWith(tokens[0]))) {
      score += 20;
    }

    if (tokens.every((t) => fields.normCategory.includes(t))) {
      score += 18;
    } else if (tokens.some((t) => fields.normCategory.includes(t))) {
      score += 8;
    }

    if (tokens.some((t) => fields.normTags.includes(t))) {
      score += 12;
    }

    if (
      tokens.some(
        (t) => fields.normVariants.includes(t) || fields.normSpecs.includes(t)
      )
    ) {
      score += 8;
    }

    if (product.stock > 0) {
      score += 6;
    }

    scored.push({
      product,
      score,
      firstIndex: firstTokenIndex === -1 ? 999 : firstTokenIndex,
    });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.firstIndex !== b.firstIndex) return a.firstIndex - b.firstIndex;
    return b.product.soldQuantity - a.product.soldQuantity;
  });

  return scored.slice(0, limit).map((item) => item.product);
}

function renderHighlightedText(text: string, query: string): React.ReactNode {
  const tokens = normalizeText(query)
    .split(/\s+/)
    .filter((t) => t.length > 0);

  if (tokens.length === 0) return text;

  const origChars = Array.from(text);
  let normalized = '';
  const normToOrigIndex: number[] = [];

  let origOffset = 0;
  for (const ch of origChars) {
    const stripped = ch
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    for (let i = 0; i < stripped.length; i++) {
      normalized += stripped[i];
      normToOrigIndex.push(origOffset);
    }
    origOffset += ch.length;
  }

  const highlightMask = new Array<boolean>(text.length).fill(false);

  for (const token of tokens) {
    let searchFrom = 0;
    while (searchFrom < normalized.length) {
      const matchIdx = normalized.indexOf(token, searchFrom);
      if (matchIdx === -1) break;
      for (let k = matchIdx; k < matchIdx + token.length; k++) {
        const origIdx = normToOrigIndex[k];
        if (origIdx !== undefined) {
          highlightMask[origIdx] = true;
        }
      }
      searchFrom = matchIdx + token.length;
    }
  }

  const parts: React.ReactNode[] = [];
  let i = 0;
  while (i < text.length) {
    const isMatch = highlightMask[i];
    let j = i + 1;
    while (j < text.length && highlightMask[j] === isMatch) {
      j++;
    }
    const slice = text.slice(i, j);
    if (isMatch) {
      parts.push(
        <mark
          key={`${i}-${j}`}
          className="bg-sky-400/20 dark:bg-sky-400/25 text-[#0369A1] dark:text-sky-200 font-bold rounded-xs px-0.5"
        >
          {slice}
        </mark>
      );
    } else {
      parts.push(<React.Fragment key={`${i}-${j}`}>{slice}</React.Fragment>);
    }
    i = j;
  }

  return parts;
}

function SuggestionThumbnail({ src, alt }: { src: string; alt: string }) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div className="w-11 h-11 rounded-xl bg-white/60 dark:bg-slate-800/70 border border-white/80 dark:border-white/15 flex items-center justify-center shrink-0 shadow-2xs">
        <Package className="w-5 h-5 text-slate-400" />
      </div>
    );
  }

  return (
    <div className="w-11 h-11 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-white/90 dark:border-white/15 p-0.5 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
      <OptimizedImage
        src={src}
        alt={alt}
        imageVariant="thumb"
        width={44}
        height={44}
        onError={() => setHasError(true)}
        className="w-full h-full object-contain"
      />
    </div>
  );
}

interface SearchAutocompleteProps {
  suggestions: Product[];
  categorySuggestions?: CategoryAutocompleteSuggestion[];
  recentSearches?: string[];
  query: string;
  isOpen: boolean;
  highlightedIndex: number;
  listboxId: string;
  onHighlightChange: (index: number) => void;
  onSelectProduct: (product: Product) => void;
  onSelectCategory?: (category: CategoryItem) => void;
  onSelectRecentSearch?: (term: string) => void;
  onRemoveRecentSearch?: (term: string) => void;
  onClearRecentSearches?: () => void;
  onSubmitSearch: () => void;
  onClearQuery: () => void;
}

export const SearchAutocomplete: React.FC<SearchAutocompleteProps> = ({
  suggestions,
  categorySuggestions = [],
  recentSearches = [],
  query,
  isOpen,
  highlightedIndex,
  listboxId,
  onHighlightChange,
  onSelectProduct,
  onSelectCategory,
  onSelectRecentSearch,
  onRemoveRecentSearch,
  onClearRecentSearches,
  onSubmitSearch,
  onClearQuery,
}) => {
  const trimmed = query.trim();
  const showRecentMode = trimmed.length === 0;

  if (!isOpen) {
    return null;
  }

  const formatPrice = (price: number) =>
    `$${price.toLocaleString('es-AR')}`;

  if (showRecentMode) {
    return (
      <div
        id={listboxId}
        role="listbox"
        aria-label="Búsquedas Recientes"
        className="absolute top-full left-0 right-0 mt-2 z-50 glass-autocomplete-panel rounded-2xl overflow-hidden max-h-[65vh] overflow-y-auto"
      >
        <div className="sticky top-0 z-10 px-3.5 py-2 glass-autocomplete-header flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          <span className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400" />
            <span>Búsquedas Recientes</span>
            {recentSearches.length > 0 && (
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                ({recentSearches.length}/{MAX_RECENT_SEARCHES})
              </span>
            )}
          </span>
          {onClearRecentSearches && recentSearches.length > 0 && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={onClearRecentSearches}
              className="min-h-[28px] inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50/70 dark:hover:bg-rose-950/40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3 h-3" />
              <span>Borrar historial</span>
            </button>
          )}
        </div>

        {recentSearches.length > 0 ? (
          <ul className="p-1.5 space-y-0.5">
            {recentSearches.map((term, index) => {
              const isHighlighted = index === highlightedIndex;
              return (
                <li
                  key={`${term}-${index}`}
                  id={`${listboxId}-option-${index}`}
                  role="option"
                  aria-selected={isHighlighted}
                  onMouseEnter={() => onHighlightChange(index)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onSelectRecentSearch?.(term)}
                  className="glass-autocomplete-item flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="w-7 h-7 rounded-lg bg-white/75 dark:bg-slate-800/75 border border-white/80 dark:border-white/10 flex items-center justify-center shrink-0 text-slate-400 dark:text-slate-400">
                      <Clock className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                      {term}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {onRemoveRecentSearch && (
                      <button
                        type="button"
                        aria-label={`Quitar "${term}" del historial`}
                        title="Quitar del historial"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveRecentSearch(term);
                        }}
                        className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-white/70 dark:hover:bg-slate-700/70 transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 hidden sm:block" />
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="px-3.5 py-3.5 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400 shrink-0" />
            <span>
              Escribí un producto o categoría del catálogo para ver sugerencias al instante.
            </span>
          </div>
        )}
      </div>
    );
  }

  const totalMatches = categorySuggestions.length + suggestions.length;

  return (
    <div
      id={listboxId}
      role="listbox"
      aria-label="Sugerencias del catálogo"
      className="absolute top-full left-0 right-0 mt-2 z-50 glass-autocomplete-panel rounded-2xl overflow-hidden max-h-[65vh] overflow-y-auto"
    >
      {totalMatches > 0 ? (
        <>
          {categorySuggestions.length > 0 && (
            <div>
              <div className="sticky top-0 z-10 px-3.5 py-1.5 glass-autocomplete-header flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <span className="flex items-center gap-1.5">
                  <FolderTree className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400" />
                  <span>Categorías sugeridas</span>
                </span>
                <span className="tabular-nums text-slate-500 dark:text-slate-400">
                  {categorySuggestions.length}{' '}
                  {categorySuggestions.length === 1 ? 'categoría' : 'categorías'}
                </span>
              </div>

              <ul className="p-1.5 space-y-0.5">
                {categorySuggestions.map((item, index) => {
                  const isHighlighted = index === highlightedIndex;
                  return (
                    <li
                      key={item.category.id}
                      id={`${listboxId}-option-${index}`}
                      role="option"
                      aria-selected={isHighlighted}
                      onMouseEnter={() => onHighlightChange(index)}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => onSelectCategory?.(item.category)}
                      className="glass-autocomplete-item flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span className="w-8 h-8 rounded-xl bg-sky-100/75 dark:bg-sky-900/50 border border-sky-200/80 dark:border-sky-400/25 flex items-center justify-center shrink-0 text-[#0284C7] dark:text-sky-300 shadow-2xs">
                          <FolderTree className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {renderHighlightedText(item.category.label, query)}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            Categoría · {item.productCount}{' '}
                            {item.productCount === 1 ? 'producto' : 'productos'}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0284C7] dark:text-sky-300 shrink-0">
                        <span className="hidden sm:inline">Ver categoría</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {suggestions.length > 0 && (
            <div>
              <div
                className={`sticky top-0 z-10 px-3.5 py-1.5 glass-autocomplete-header flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300 ${
                  categorySuggestions.length > 0
                    ? 'border-t border-sky-200/50 dark:border-white/10'
                    : ''
                }`}
              >
                <span>Productos en el catálogo</span>
                <span className="tabular-nums text-slate-500 dark:text-slate-400">
                  {suggestions.length}{' '}
                  {suggestions.length === 1 ? 'coincidencia' : 'coincidencias'}
                </span>
              </div>

              <ul className="p-1.5 space-y-0.5">
                {suggestions.map((product, index) => {
                  const optionIndex = categorySuggestions.length + index;
                  const isHighlighted = optionIndex === highlightedIndex;
                  const discountPct =
                    product.originalPrice && product.originalPrice > product.price
                      ? Math.round(
                          ((product.originalPrice - product.price) /
                            product.originalPrice) *
                            100
                        )
                      : 0;
                  const customOfferStyle =
                    discountPct > 0
                      ? getSolidBadgeStyle(product.offerBadgeColor)
                      : undefined;

                  return (
                    <li
                      key={product.id}
                      id={`${listboxId}-option-${optionIndex}`}
                      role="option"
                      aria-selected={isHighlighted}
                      onMouseEnter={() => onHighlightChange(optionIndex)}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => onSelectProduct(product)}
                      className="glass-autocomplete-item flex items-center gap-3 px-2.5 py-2 rounded-xl cursor-pointer"
                    >
                      <SuggestionThumbnail src={product.image} alt={product.title} />

                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 truncate leading-snug">
                          {renderHighlightedText(product.title, query)}
                        </p>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                          <span className="truncate">{product.categoryLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              product.stock > 0
                                ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                : 'text-rose-600 dark:text-rose-400 font-medium'
                            }
                          >
                            {product.stock > 0 ? 'En stock' : 'Sin stock'}
                          </span>
                          {discountPct > 0 && (
                            <span
                              style={customOfferStyle}
                              className={`ml-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold leading-none tabular-nums border ${
                                customOfferStyle
                                  ? ''
                                  : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                              }`}
                            >
                              {discountPct}% OFF
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 pl-1">
                        <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                          {formatPrice(product.price)}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 hidden sm:block" />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onSubmitSearch}
            className="w-full px-3.5 py-2.5 glass-autocomplete-footer flex items-center justify-between text-xs font-bold text-[#0284C7] dark:text-sky-300 cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                Ver todos los resultados para &ldquo;{trimmed}&rdquo;
              </span>
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </>
      ) : (
        <div className="p-4 flex items-center justify-between gap-3 text-xs">
          <div className="min-w-0">
            <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">
              Sin coincidencias en el catálogo para &ldquo;{trimmed}&rdquo;
            </p>
            <p className="text-slate-500 dark:text-slate-400 mt-0.5">
              Probá buscar otro nombre de producto o categoría.
            </p>
          </div>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onClearQuery}
            className="glass-btn-surface shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Limpiar</span>
          </button>
        </div>
      )}
    </div>
  );
};

