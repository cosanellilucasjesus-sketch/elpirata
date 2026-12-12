import { Product } from '../types';
import { workerFetchJson } from '../utils/backgroundWorker';

export interface AiProductRecommendationItem {
  productId: string;
  relationType: 'complementario' | 'similar';
  reason: string;
}

export interface AiProductRecommendationResponse {
  ok: boolean;
  recommendations: AiProductRecommendationItem[];
  model?: string;
  error?: string;
}

const SESSION_CACHE_PREFIX = 'pirata_ai_rec_cache_v1:';
const memoryCache = new Map<string, AiProductRecommendationItem[]>();

export function buildRecommendationHistorySignature(
  viewedProductIds: string[],
  catalogCount: number
): string {
  return `${viewedProductIds.slice(0, 12).join(',')}::${catalogCount}`;
}

export function clearAiRecommendationsCache(): void {
  memoryCache.clear();
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith(SESSION_CACHE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => sessionStorage.removeItem(key));
  } catch {
    // Ignore storage errors
  }
}

const MAX_MEMORY_CACHE_ENTRIES = 30;

function setBoundedMemoryCache(
  signature: string,
  items: AiProductRecommendationItem[]
): void {
  if (memoryCache.has(signature)) {
    memoryCache.delete(signature);
  }
  memoryCache.set(signature, items);
  while (memoryCache.size > MAX_MEMORY_CACHE_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey === undefined) break;
    memoryCache.delete(oldestKey);
  }
}

function readCachedRecommendations(
  signature: string
): AiProductRecommendationItem[] | null {
  const inMemory = memoryCache.get(signature);
  if (inMemory) {
    memoryCache.delete(signature);
    memoryCache.set(signature, inMemory);
    return inMemory;
  }
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(`${SESSION_CACHE_PREFIX}${signature}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      setBoundedMemoryCache(signature, parsed);
      return parsed;
    }
  } catch {
    // Ignore storage parse errors
  }
  return null;
}

function writeCachedRecommendations(
  signature: string,
  items: AiProductRecommendationItem[]
): void {
  setBoundedMemoryCache(signature, items);
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(
      `${SESSION_CACHE_PREFIX}${signature}`,
      JSON.stringify(items)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchAiProductRecommendations({
  viewedProductIds,
  products,
  recentSearches = [],
  signal,
  forceRefresh = false,
}: {
  viewedProductIds: string[];
  products: Product[];
  recentSearches?: string[];
  signal?: AbortSignal;
  forceRefresh?: boolean;
}): Promise<AiProductRecommendationResponse> {
  const cleanIds = viewedProductIds.map((id) => id.trim()).filter(Boolean);
  if (cleanIds.length === 0) {
    return {
      ok: false,
      recommendations: [],
      error: 'Todavía no hay productos vistos en el historial.',
    };
  }

  const activeCatalog = products
    .filter((p) => p.isActive !== false)
    .slice(0, 80)
    .map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      categoryLabel: p.categoryLabel,
      price: p.price,
    }));

  if (activeCatalog.length === 0) {
    return {
      ok: false,
      recommendations: [],
      error: 'No hay productos activos en el catálogo.',
    };
  }

  const signature = buildRecommendationHistorySignature(
    cleanIds,
    activeCatalog.length
  );

  if (!forceRefresh) {
    const cached = readCachedRecommendations(signature);
    if (cached && cached.length > 0) {
      return {
        ok: true,
        recommendations: cached,
      };
    }
  }

  try {
console.log('payload', { viewedProductIds, recentSearches, catalog: activeCatalog });
    const response = await workerFetchJson<{
      ok?: boolean;
      recommendations?: AiProductRecommendationItem[];
      model?: string;
      error?: string;
    }>('/api/gemini/recommendations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      signal,
      body: JSON.stringify({
        viewedProductIds: cleanIds,
        recentSearches: recentSearches.slice(0, 6),
        catalog: activeCatalog,
      }),
    });

    const data = response.data || {};

    if (!response.ok || !data.ok || !Array.isArray(data.recommendations)) {
      return {
        ok: false,
        recommendations: [],
        error:
          data.error ||
          'No pudimos obtener las recomendaciones inteligentes en este momento.',
      };
    }

    const validIds = new Set(activeCatalog.map((item) => item.id));
    const filtered = data.recommendations
      .filter((rec) => rec && typeof rec.productId === 'string' && validIds.has(rec.productId))
      .slice(0, 3);

    if (filtered.length === 0) {
      return {
        ok: false,
        recommendations: [],
        error: 'No se encontraron productos coincidentes en el catálogo.',
      };
    }

    writeCachedRecommendations(signature, filtered);

    return {
      ok: true,
      recommendations: filtered,
      model: data.model,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return {
      ok: false,
      recommendations: [],
      error:
        err instanceof Error
          ? err.message
          : 'Error de conexión al consultar recomendaciones.',
    };
  }
}
