import { CategoryItem, Product } from '../types';

export const BROWSING_HISTORY_STORAGE_KEY = 'pirata_browsing_history_v1';
export const BROWSING_HISTORY_EVENT = 'pirata:browsing-history-changed';

const MAX_VIEWED_PRODUCTS = 24;
const MAX_VIEWED_CATEGORIES = 12;

export interface ViewedProductEntry {
  productId: string;
  title: string;
  category: string;
  categoryLabel: string;
  price: number;
  viewedAt: number;
  viewCount: number;
}

export interface ViewedCategoryEntry {
  categoryId: string;
  label: string;
  visitedAt: number;
  visitCount: number;
}

export interface BrowsingHistoryState {
  viewedProducts: ViewedProductEntry[];
  viewedCategories: ViewedCategoryEntry[];
}

export type RecommendationSource =
  | 'product'
  | 'category'
  | 'search'
  | 'trending';

export interface SearchRecommendation {
  id: string;
  query: string;
  source: RecommendationSource;
  subtitle: string;
  categoryId?: string;
  matchCount: number;
  score: number;
}

export interface RecommendationEngineResult {
  recommendations: SearchRecommendation[];
  hasPersonalHistory: boolean;
  topCategoryLabel: string | null;
}

const EMPTY_HISTORY: BrowsingHistoryState = {
  viewedProducts: [],
  viewedCategories: [],
};

const STOP_WORDS = new Set([
  'de',
  'del',
  'la',
  'las',
  'el',
  'los',
  'un',
  'una',
  'unos',
  'unas',
  'y',
  'o',
  'en',
  'con',
  'sin',
  'por',
  'para',
  'al',
  'a',
  'e',
  'x',
  'mas',
  'alta',
  'alto',
  'calidad',
  'nuevo',
  'nueva',
  'importado',
  'directo',
  'set',
  'kit',
  'pack',
  'combo',
  'incluye',
  'dual',
  'ultra',
  'pro',
  'max',
  'mini',
  'plus',
  'super',
  'tipo',
  'uso',
  'ideal',
  'todos',
  'todo',
  'caba',
  'cba',
  'el pirata',
]);

export function normalizeSearchTerm(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function dispatchHistoryChanged(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(BROWSING_HISTORY_EVENT));
  } catch {
    // Ignore CustomEvent issues in restricted environments
  }
}

export function loadBrowsingHistory(): BrowsingHistoryState {
  if (typeof window === 'undefined') return EMPTY_HISTORY;
  try {
    const raw = localStorage.getItem(BROWSING_HISTORY_STORAGE_KEY);
    if (!raw) return EMPTY_HISTORY;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return EMPTY_HISTORY;

    const viewedProducts = Array.isArray(parsed.viewedProducts)
      ? parsed.viewedProducts.filter(
          (item: unknown): item is ViewedProductEntry =>
            Boolean(
              item &&
                typeof item === 'object' &&
                typeof (item as ViewedProductEntry).productId === 'string' &&
                typeof (item as ViewedProductEntry).title === 'string'
            )
        )
      : [];

    const viewedCategories = Array.isArray(parsed.viewedCategories)
      ? parsed.viewedCategories.filter(
          (item: unknown): item is ViewedCategoryEntry =>
            Boolean(
              item &&
                typeof item === 'object' &&
                typeof (item as ViewedCategoryEntry).categoryId === 'string' &&
                typeof (item as ViewedCategoryEntry).label === 'string'
            )
        )
      : [];

    return {
      viewedProducts: viewedProducts.slice(0, MAX_VIEWED_PRODUCTS),
      viewedCategories: viewedCategories.slice(0, MAX_VIEWED_CATEGORIES),
    };
  } catch {
    return EMPTY_HISTORY;
  }
}

function saveBrowsingHistory(state: BrowsingHistoryState): BrowsingHistoryState {
  const sanitized: BrowsingHistoryState = {
    viewedProducts: state.viewedProducts.slice(0, MAX_VIEWED_PRODUCTS),
    viewedCategories: state.viewedCategories.slice(0, MAX_VIEWED_CATEGORIES),
  };
  try {
    localStorage.setItem(BROWSING_HISTORY_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota errors
  }
  dispatchHistoryChanged();
  return sanitized;
}

export function recordProductView(product: Product): BrowsingHistoryState {
  const current = loadBrowsingHistory();
  const now = Date.now();
  const existing = current.viewedProducts.find(
    (entry) => entry.productId === product.id
  );

  const nextEntry: ViewedProductEntry = {
    productId: product.id,
    title: product.title,
    category: product.category,
    categoryLabel: product.categoryLabel,
    price: product.price,
    viewedAt: now,
    viewCount: existing ? existing.viewCount + 1 : 1,
  };

  const nextProducts = [
    nextEntry,
    ...current.viewedProducts.filter((entry) => entry.productId !== product.id),
  ].slice(0, MAX_VIEWED_PRODUCTS);

  return saveBrowsingHistory({
    ...current,
    viewedProducts: nextProducts,
  });
}

export function recordCategoryVisit(
  categoryId: string,
  label: string
): BrowsingHistoryState {
  if (!categoryId || categoryId === 'all' || !label.trim()) {
    return loadBrowsingHistory();
  }
  const current = loadBrowsingHistory();
  const now = Date.now();
  const existing = current.viewedCategories.find(
    (entry) => entry.categoryId === categoryId
  );

  const nextEntry: ViewedCategoryEntry = {
    categoryId,
    label: label.trim(),
    visitedAt: now,
    visitCount: existing ? existing.visitCount + 1 : 1,
  };

  const nextCategories = [
    nextEntry,
    ...current.viewedCategories.filter(
      (entry) => entry.categoryId !== categoryId
    ),
  ].slice(0, MAX_VIEWED_CATEGORIES);

  return saveBrowsingHistory({
    ...current,
    viewedCategories: nextCategories,
  });
}

export function clearBrowsingHistory(): BrowsingHistoryState {
  try {
    localStorage.removeItem(BROWSING_HISTORY_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  dispatchHistoryChanged();
  return EMPTY_HISTORY;
}

function recencyDecay(timestampMs: number, nowMs: number, halfLifeHours = 48): number {
  const ageHours = Math.max(0, (nowMs - timestampMs) / (1000 * 60 * 60));
  return Math.exp(-ageHours / halfLifeHours);
}

function isStopOrNumericToken(word: string): boolean {
  const norm = normalizeSearchTerm(word);
  if (norm.length < 3) return true;
  if (/^\d+$/.test(norm)) return true;
  return STOP_WORDS.has(norm);
}

function extractCandidateTermsFromTitle(title: string): string[] {
  const rawWords = title
    .replace(/[+/|()[\],.:;!?¡¿"]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean);

  const candidates: string[] = [];

  // Contiguous 2-word phrases where both words are meaningful (guarantees exact storefront match)
  for (let i = 0; i < rawWords.length - 1; i += 1) {
    if (!isStopOrNumericToken(rawWords[i]) && !isStopOrNumericToken(rawWords[i + 1])) {
      candidates.push(`${rawWords[i]} ${rawWords[i + 1]}`);
    }
  }

  // Meaningful single words from title
  for (const word of rawWords) {
    if (!isStopOrNumericToken(word)) {
      candidates.push(word);
    }
  }

  return candidates;
}

function extractCandidateTermsFromProduct(product: Product): string[] {
  const candidates = extractCandidateTermsFromTitle(product.title);

  if (Array.isArray(product.seoTags)) {
    for (const tag of product.seoTags) {
      const cleanTag = tag.trim();
      if (cleanTag && !isStopOrNumericToken(cleanTag)) {
        candidates.push(cleanTag);
      }
    }
  }

  return candidates;
}

function countCatalogMatches(products: Product[], rawQuery: string): number {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return 0;

  let matches = 0;
  for (const product of products) {
    if (product.isActive === false) continue;
    const matchTitle = product.title.toLowerCase().includes(query);
    const matchCategory = product.categoryLabel.toLowerCase().includes(query);
    const matchDesc = product.description.toLowerCase().includes(query);
    const matchSeoMeta = (product.seoMetaDescription || '')
      .toLowerCase()
      .includes(query);
    const matchSeoTags = (product.seoTags || []).some((t) =>
      t.toLowerCase().includes(query)
    );
    if (matchTitle || matchCategory || matchDesc || matchSeoMeta || matchSeoTags) {
      matches += 1;
    }
  }
  return matches;
}

function formatSuggestionLabel(raw: string): string {
  const clean = raw.trim().replace(/\s+/g, ' ');
  if (!clean) return '';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

export function computeSearchRecommendations({
  products,
  categories,
  history,
  recentSearches,
  activeQuery = '',
  limit = 6,
}: {
  products: Product[];
  categories: CategoryItem[];
  history: BrowsingHistoryState;
  recentSearches: string[];
  activeQuery?: string;
  limit?: number;
}): RecommendationEngineResult {
  const activeProducts = products.filter((p) => p.isActive !== false);
  if (activeProducts.length === 0) {
    return {
      recommendations: [],
      hasPersonalHistory: false,
      topCategoryLabel: null,
    };
  }

  const now = Date.now();
  const normActiveQuery = normalizeSearchTerm(activeQuery);
  const categoryScores = new Map<string, number>();

  // 1. Score category affinity from visited categories (recency + frequency)
  for (const catEntry of history.viewedCategories) {
    if (!catEntry.categoryId || catEntry.categoryId === 'all') continue;
    const weight =
      2.4 *
      recencyDecay(catEntry.visitedAt, now) *
      (1 + Math.log1p(catEntry.visitCount));
    categoryScores.set(
      catEntry.categoryId,
      (categoryScores.get(catEntry.categoryId) || 0) + weight
    );
  }

  // 2. Score category affinity and reference price from viewed products
  let priceWeightedSum = 0;
  let priceWeightTotal = 0;
  const viewedProductIds = new Set<string>();

  for (const prodEntry of history.viewedProducts) {
    viewedProductIds.add(prodEntry.productId);
    const weight =
      1.8 *
      recencyDecay(prodEntry.viewedAt, now) *
      (1 + Math.log1p(prodEntry.viewCount));
    if (prodEntry.category && prodEntry.category !== 'all') {
      categoryScores.set(
        prodEntry.category,
        (categoryScores.get(prodEntry.category) || 0) + weight
      );
    }
    if (Number.isFinite(prodEntry.price) && prodEntry.price > 0) {
      priceWeightedSum += prodEntry.price * weight;
      priceWeightTotal += weight;
    }
  }

  // 3. Score category affinity from recent search queries
  recentSearches.forEach((term, idx) => {
    const normTerm = normalizeSearchTerm(term);
    if (!normTerm) return;
    const positionWeight = 1.3 * Math.pow(0.8, idx);
    for (const product of activeProducts) {
      const normTitle = normalizeSearchTerm(
        `${product.title} ${product.categoryLabel}`
      );
      if (normTitle.includes(normTerm)) {
        categoryScores.set(
          product.category,
          (categoryScores.get(product.category) || 0) + positionWeight * 0.45
        );
      }
    }
  });

  const avgReferencePrice =
    priceWeightTotal > 0 ? priceWeightedSum / priceWeightTotal : null;

  const hasPersonalHistory =
    history.viewedProducts.length > 0 ||
    history.viewedCategories.length > 0 ||
    recentSearches.length > 0;

  const rankedCategories = Array.from(categoryScores.entries()).sort(
    (a, b) => b[1] - a[1]
  );

  const topCategoryId = rankedCategories[0]?.[0] || null;
  const topCategoryLabel =
    categories.find((c) => c.id === topCategoryId)?.label ||
    history.viewedCategories.find((c) => c.categoryId === topCategoryId)?.label ||
    history.viewedProducts.find((p) => p.category === topCategoryId)
      ?.categoryLabel ||
    null;

  interface CandidateBucket {
    query: string;
    norm: string;
    score: number;
    source: RecommendationSource;
    subtitle: string;
    categoryId?: string;
    matchCount: number;
  }

  const candidateMap = new Map<string, CandidateBucket>();

  const registerCandidate = (
    rawQuery: string,
    score: number,
    source: RecommendationSource,
    subtitle: string,
    categoryId?: string
  ) => {
    const formatted = formatSuggestionLabel(rawQuery);
    const norm = normalizeSearchTerm(formatted);
    if (!norm || norm.length < 3) return;
    if (STOP_WORDS.has(norm)) return;
    if (normActiveQuery && norm === normActiveQuery) return;

    const matchCount = countCatalogMatches(activeProducts, formatted);
    if (matchCount === 0) return;

    const existing = candidateMap.get(norm);
    if (existing) {
      existing.score += score * 0.45;
      if (score > existing.score * 0.6) {
        existing.subtitle = subtitle;
        existing.source = source;
        if (categoryId) existing.categoryId = categoryId;
      }
      return;
    }

    candidateMap.set(norm, {
      query: formatted,
      norm,
      score,
      source,
      subtitle,
      categoryId,
      matchCount,
    });
  };

  // A. Viewed products -> extract core keywords & complementary specs
  for (const prodEntry of history.viewedProducts) {
    const product =
      activeProducts.find((p) => p.id === prodEntry.productId) || null;
    const baseWeight =
      3.4 *
      recencyDecay(prodEntry.viewedAt, now) *
      (1 + Math.log1p(prodEntry.viewCount));

    const terms = product
      ? extractCandidateTermsFromProduct(product)
      : extractCandidateTermsFromTitle(prodEntry.title).slice(0, 3);

    terms.forEach((term, idx) => {
      const positionFactor = idx === 0 ? 1 : idx === 1 ? 0.78 : 0.6;
      registerCandidate(
        term,
        baseWeight * positionFactor,
        'product',
        'Viste artículos similares',
        prodEntry.category
      );
    });
  }

  // B. Category affinity -> recommend popular/unviewed queries inside top categories
  for (const [catId, catScore] of rankedCategories.slice(0, 3)) {
    const catProducts = activeProducts
      .filter((p) => p.category === catId)
      .sort((a, b) => {
        const aUnviewed = viewedProductIds.has(a.id) ? 0.75 : 1.15;
        const bUnviewed = viewedProductIds.has(b.id) ? 0.75 : 1.15;
        const aPriceFit =
          avgReferencePrice && avgReferencePrice > 0
            ? 1 - Math.min(0.4, Math.abs(a.price - avgReferencePrice) / (avgReferencePrice * 2))
            : 1;
        const bPriceFit =
          avgReferencePrice && avgReferencePrice > 0
            ? 1 - Math.min(0.4, Math.abs(b.price - avgReferencePrice) / (avgReferencePrice * 2))
            : 1;
        const aPop = (a.soldQuantity + a.rating * 30) * aUnviewed * aPriceFit;
        const bPop = (b.soldQuantity + b.rating * 30) * bUnviewed * bPriceFit;
        return bPop - aPop;
      });

    const catLabel =
      categories.find((c) => c.id === catId)?.label ||
      catProducts[0]?.categoryLabel ||
      'Categoría';

    catProducts.slice(0, 4).forEach((prod, idx) => {
      const terms = extractCandidateTermsFromProduct(prod);
      const primaryTerm = terms[0];
      if (!primaryTerm) return;
      const discountBoost =
        prod.originalPrice && prod.originalPrice > prod.price ? 1.18 : 1;
      registerCandidate(
        primaryTerm,
        catScore * 1.15 * Math.pow(0.82, idx) * discountBoost,
        'category',
        `Popular en ${catLabel}`,
        catId
      );
    });
  }

  // C. Recent searches -> reinforce & suggest sibling catalog terms
  recentSearches.forEach((term, idx) => {
    const clean = term.trim();
    if (!clean) return;
    const weight = 2.6 * Math.pow(0.84, idx);
    registerCandidate(clean, weight, 'search', 'Tu búsqueda reciente');

    const normTerm = normalizeSearchTerm(clean);
    const matchingProd = activeProducts.find((p) =>
      normalizeSearchTerm(`${p.title} ${p.categoryLabel}`).includes(normTerm)
    );
    if (matchingProd) {
      const sibling = extractCandidateTermsFromProduct(matchingProd)[0];
      if (sibling && normalizeSearchTerm(sibling) !== normTerm) {
        registerCandidate(
          sibling,
          weight * 0.8,
          'search',
          `Relacionado con "${clean}"`,
          matchingProd.category
        );
      }
    }
  });

  // D. Cold-start / fill remaining slots from catalog best sellers across categories
  const rankedPopular = [...activeProducts].sort((a, b) => {
    const scoreA =
      a.soldQuantity +
      a.rating * 45 +
      (a.isBestSeller ? 180 : 0) +
      (a.originalPrice && a.originalPrice > a.price ? 90 : 0);
    const scoreB =
      b.soldQuantity +
      b.rating * 45 +
      (b.isBestSeller ? 180 : 0) +
      (b.originalPrice && b.originalPrice > b.price ? 90 : 0);
    return scoreB - scoreA;
  });

  const seenFallbackCats = new Set<string>();
  for (const prod of rankedPopular) {
    if (candidateMap.size >= limit * 2 && seenFallbackCats.size >= 4) break;
    const catPenalty = seenFallbackCats.has(prod.category) ? 0.65 : 1;
    seenFallbackCats.add(prod.category);

    const primaryTerm = extractCandidateTermsFromProduct(prod)[0];
    if (!primaryTerm) continue;

    registerCandidate(
      primaryTerm,
      1.1 * catPenalty,
      'trending',
      prod.originalPrice && prod.originalPrice > prod.price
        ? 'Tendencia en oferta'
        : 'Más buscado en tienda',
      prod.category
    );
  }

  // Select top diverse candidates (avoid wrapping exact duplicate single/two-word variants)
  const sorted = Array.from(candidateMap.values()).sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.matchCount - a.matchCount;
  });

  const selected: SearchRecommendation[] = [];
  for (const item of sorted) {
    if (selected.length >= limit) break;
    const overlapsExisting = selected.some((picked) => {
      const pickedNorm = normalizeSearchTerm(picked.query);
      return (
        pickedNorm === item.norm ||
        (pickedNorm.includes(item.norm) && picked.categoryId === item.categoryId) ||
        (item.norm.includes(pickedNorm) && picked.categoryId === item.categoryId)
      );
    });
    if (overlapsExisting) continue;

    selected.push({
      id: `rec-${item.norm.replace(/\s+/g, '-')}`,
      query: item.query,
      source: item.source,
      subtitle: item.subtitle,
      categoryId: item.categoryId,
      matchCount: item.matchCount,
      score: Number(item.score.toFixed(2)),
    });
  }

  return {
    recommendations: selected,
    hasPersonalHistory,
    topCategoryLabel,
  };
}

export async function computeSearchRecommendationsAsync(params: {
  products: Product[];
  categories: CategoryItem[];
  history: BrowsingHistoryState;
  recentSearches: string[];
  activeQuery?: string;
  limit?: number;
}): Promise<RecommendationEngineResult> {
  try {
    const { workerComputeSearchRecommendations, isBackgroundWorkerSupported } =
      await import('./backgroundWorker');
    if (isBackgroundWorkerSupported()) {
      return await workerComputeSearchRecommendations(params);
    }
  } catch {
    // Fallback al cálculo local si el Worker falla
  }
  return computeSearchRecommendations(params);
}
