/* eslint-disable no-restricted-globals */

interface WorkerPostTarget {
  onmessage: ((ev: MessageEvent<WorkerInboundMessage>) => void) | null;
  postMessage: (message: unknown, transfer?: Transferable[]) => void;
}

interface OffscreenCanvasRenderingContext2DLike {
  fillStyle: string;
  imageSmoothingEnabled: boolean;
  imageSmoothingQuality: ImageSmoothingQuality;
  fillRect: (x: number, y: number, w: number, h: number) => void;
  drawImage: (
    image: CanvasImageSource,
    dx: number,
    dy: number,
    dw: number,
    dh: number
  ) => void;
}

interface OffscreenCanvasInstance {
  width: number;
  height: number;
  getContext: (
    contextId: '2d'
  ) => OffscreenCanvasRenderingContext2DLike | null;
  convertToBlob: (options?: {
    type?: string;
    quality?: number;
  }) => Promise<Blob>;
}

type OffscreenCanvasConstructor = new (
  width: number,
  height: number
) => OffscreenCanvasInstance;

type WorkerInboundMessage =
  | {
      id: string;
      type: 'FETCH_JSON';
      payload: {
        url: string;
        method?: string;
        headers?: Record<string, string>;
        body?: string;
        cache?: RequestCache;
        credentials?: RequestCredentials;
      };
    }
  | {
      id: string;
      type: 'ABORT_REQUEST';
    }
  | {
      id: string;
      type: 'COMPRESS_IMAGE';
      payload: {
        buffer: ArrayBuffer;
        mimeType: string;
        maxDimension: number;
        initialQuality: number;
        minQuality: number;
        targetMaxBytes: number;
        maxChars?: number;
      };
    }
  | {
      id: string;
      type: 'GENERATE_THUMBNAIL';
      payload: {
        src: string;
        maxDimension: number;
      };
    }
  | {
      id: string;
      type: 'BUILD_CSV';
      payload: {
        headers: string[];
        rows: Array<Array<string | number | boolean | null | undefined>>;
      };
    }
  | {
      id: string;
      type: 'COMPUTE_SEARCH_RECOMMENDATIONS';
      payload: {
        products: Array<{
          id: string;
          title: string;
          price: number;
          originalPrice?: number;
          category: string;
          categoryLabel: string;
          description: string;
          soldQuantity: number;
          rating: number;
          isBestSeller?: boolean;
          isActive?: boolean;
          seoMetaDescription?: string;
          seoTags?: string[];
        }>;
        categories: Array<{ id: string; label: string }>;
        history: {
          viewedProducts: Array<{
            productId: string;
            title: string;
            category: string;
            categoryLabel: string;
            price: number;
            viewedAt: number;
            viewCount: number;
          }>;
          viewedCategories: Array<{
            categoryId: string;
            label: string;
            visitedAt: number;
            visitCount: number;
          }>;
        };
        recentSearches: string[];
        activeQuery?: string;
        limit?: number;
      };
    }
  | {
      id: string;
      type: 'JSON_SIGNATURE';
      payload: {
        value: unknown;
      };
    };

const workerSelf = globalThis as unknown as WorkerPostTarget;
const activeFetchControllers = new Map<string, AbortController>();
let cachedWorkerWebpSupport: boolean | null = null;

function getOffscreenCanvasCtor(): OffscreenCanvasConstructor | null {
  const ctor = (
    globalThis as unknown as { OffscreenCanvas?: OffscreenCanvasConstructor }
  ).OffscreenCanvas;
  return typeof ctor === 'function' ? ctor : null;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    parts.push(String.fromCharCode(...sub));
  }
  return btoa(parts.join(''));
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const base64 = arrayBufferToBase64(buffer);
  const mime = blob.type || 'application/octet-stream';
  return `data:${mime};base64,${base64}`;
}

async function supportsWorkerWebp(): Promise<boolean> {
  if (cachedWorkerWebpSupport !== null) return cachedWorkerWebpSupport;
  const OffscreenCtor = getOffscreenCanvasCtor();
  if (!OffscreenCtor) {
    cachedWorkerWebpSupport = false;
    return false;
  }
  try {
    const probe = new OffscreenCtor(2, 2);
    const ctx = probe.getContext('2d');
    if (!ctx) {
      cachedWorkerWebpSupport = false;
      return false;
    }
    const blob = await probe.convertToBlob({ type: 'image/webp', quality: 0.8 });
    cachedWorkerWebpSupport = blob.type === 'image/webp';
  } catch {
    cachedWorkerWebpSupport = false;
  }
  return cachedWorkerWebpSupport;
}

function fitDimensions(
  naturalWidth: number,
  naturalHeight: number,
  maxDimension: number
): { width: number; height: number } {
  let width = Math.max(1, naturalWidth);
  let height = Math.max(1, naturalHeight);
  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.max(1, Math.round((height * maxDimension) / width));
      width = maxDimension;
    } else {
      width = Math.max(1, Math.round((width * maxDimension) / height));
      height = maxDimension;
    }
  }
  return { width, height };
}

async function handleCompressImage(
  payload: Extract<WorkerInboundMessage, { type: 'COMPRESS_IMAGE' }>['payload']
) {
  const OffscreenCtor = getOffscreenCanvasCtor();
  if (!OffscreenCtor || typeof createImageBitmap !== 'function') {
    throw new Error('OFFSCREEN_CANVAS_UNSUPPORTED');
  }

  const inputBlob = new Blob([payload.buffer], {
    type: payload.mimeType || 'image/jpeg',
  });
  const bitmap = await createImageBitmap(inputBlob);

  try {
    const naturalWidth = bitmap.width || 0;
    const naturalHeight = bitmap.height || 0;
    if (naturalWidth === 0 || naturalHeight === 0) {
      throw new Error('EMPTY_IMAGE_DIMENSIONS');
    }

    const useWebp = await supportsWorkerWebp();
    const mimeType = useWebp ? 'image/webp' : 'image/jpeg';
    const format: 'webp' | 'jpeg' = useWebp ? 'webp' : 'jpeg';

    const fitsConstraints = (dataUrlLength: number, bytes: number): boolean => {
      const underBytes = bytes <= payload.targetMaxBytes;
      const underChars =
        typeof payload.maxChars === 'number'
          ? dataUrlLength <= payload.maxChars
          : true;
      return underBytes && underChars;
    };

    let currentMaxDim = Math.max(120, payload.maxDimension);
    let bestResult: {
      dataUrl: string;
      width: number;
      height: number;
      outputWidth: number;
      outputHeight: number;
      compressedBytes: number;
      format: 'webp' | 'jpeg';
    } | null = null;

    for (let pass = 0; pass < 4; pass++) {
      const { width, height } = fitDimensions(
        naturalWidth,
        naturalHeight,
        currentMaxDim
      );
      const canvas = new OffscreenCtor(width, height);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('OFFSCREEN_2D_UNSUPPORTED');
      }

      if (!useWebp) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bitmap as unknown as CanvasImageSource, 0, 0, width, height);

      let quality = payload.initialQuality;
      let outBlob = await canvas.convertToBlob({ type: mimeType, quality });
      let dataUrl = await blobToDataUrl(outBlob);
      let bytes = outBlob.size;

      while (
        !fitsConstraints(dataUrl.length, bytes) &&
        quality > payload.minQuality + 0.01
      ) {
        quality = Math.max(payload.minQuality, Number((quality - 0.07).toFixed(2)));
        outBlob = await canvas.convertToBlob({ type: mimeType, quality });
        dataUrl = await blobToDataUrl(outBlob);
        bytes = outBlob.size;
      }

      bestResult = {
        dataUrl,
        width: naturalWidth,
        height: naturalHeight,
        outputWidth: width,
        outputHeight: height,
        compressedBytes: bytes,
        format,
      };

      if (fitsConstraints(dataUrl.length, bytes)) {
        return bestResult;
      }

      const nextDim = Math.max(
        240,
        Math.round(
          Math.min(width, height === width ? width : Math.max(width, height)) *
            0.78
        )
      );
      if (nextDim >= currentMaxDim) break;
      currentMaxDim = nextDim;
    }

    if (!bestResult) {
      throw new Error('IMAGE_ENCODE_FAILED');
    }
    return bestResult;
  } finally {
    bitmap.close();
  }
}

async function handleGenerateThumbnail(
  payload: Extract<WorkerInboundMessage, { type: 'GENERATE_THUMBNAIL' }>['payload']
) {
  const OffscreenCtor = getOffscreenCanvasCtor();
  if (!OffscreenCtor || typeof createImageBitmap !== 'function') {
    throw new Error('OFFSCREEN_CANVAS_UNSUPPORTED');
  }

  const response = await fetch(payload.src);
  const srcBlob = await response.blob();
  const bitmap = await createImageBitmap(srcBlob);

  try {
    const naturalW = bitmap.width || 0;
    const naturalH = bitmap.height || 0;
    if (!naturalW || !naturalH) {
      return { skipped: true as const };
    }

    const largestSide = Math.max(naturalW, naturalH);
    const scale =
      largestSide > payload.maxDimension ? payload.maxDimension / largestSide : 1;
    const targetW = Math.max(1, Math.round(naturalW * scale));
    const targetH = Math.max(1, Math.round(naturalH * scale));

    if (
      scale === 1 &&
      payload.src.startsWith('data:image/webp') &&
      payload.src.length < 65_000
    ) {
      return { skipped: true as const };
    }

    const canvas = new OffscreenCtor(targetW, targetH);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('OFFSCREEN_2D_UNSUPPORTED');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap as unknown as CanvasImageSource, 0, 0, targetW, targetH);

    const useWebp = await supportsWorkerWebp();
    const mimeType = useWebp ? 'image/webp' : 'image/jpeg';
    const quality = useWebp ? 0.74 : 0.78;
    const blob = await canvas.convertToBlob({ type: mimeType, quality });
    if (!blob || blob.size <= 0) {
      return { skipped: true as const };
    }

    const approxOrigBytes = Math.round(payload.src.length * 0.74);
    if (blob.size >= approxOrigBytes * 0.9) {
      return { skipped: true as const };
    }

    const buffer = await blob.arrayBuffer();
    return {
      skipped: false as const,
      buffer,
      mimeType,
    };
  } finally {
    bitmap.close();
  }
}

function escapeCsvCell(raw: string | number | boolean | null | undefined): string {
  if (raw === null || raw === undefined) return '';
  const str = String(raw).replace(/\r?\n|\r/g, ' ');
  if (/[;"\n\r,]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function handleBuildCsv(
  payload: Extract<WorkerInboundMessage, { type: 'BUILD_CSV' }>['payload']
): ArrayBuffer {
  const delimiter = ';';
  const headerLine = payload.headers.map((h) => escapeCsvCell(h)).join(delimiter);
  const bodyLines = payload.rows.map((row) =>
    row.map((cell) => escapeCsvCell(cell)).join(delimiter)
  );
  const csv = '\uFEFF' + [headerLine, ...bodyLines].join('\r\n');
  const encoder = new TextEncoder();
  return encoder.encode(csv).buffer;
}

const STOP_WORDS = new Set([
  'a', 'al', 'algo', 'con', 'como', 'cual', 'cuando', 'de', 'del', 'desde',
  'donde', 'el', 'ella', 'ellas', 'ellos', 'en', 'entre', 'era', 'es', 'esa',
  'ese', 'eso', 'esta', 'este', 'esto', 'fue', 'ha', 'han', 'hasta', 'hay',
  'la', 'las', 'le', 'les', 'lo', 'los', 'mas', 'me', 'mi', 'mis', 'muy',
  'ni', 'no', 'nos', 'o', 'otra', 'otro', 'otros', 'para', 'pero', 'por',
  'porque', 'que', 'quien', 'se', 'sea', 'ser', 'si', 'sin', 'sobre', 'son',
  'su', 'sus', 'te', 'tiene', 'todo', 'todos', 'tu', 'tus', 'un', 'una',
  'unas', 'uno', 'unos', 'y', 'ya', 'pack', 'kit', 'set', 'unidad', 'unidades',
  'importado', 'importada', 'importados', 'importadas', 'directo', 'original',
  'nuevo', 'nueva', 'pro', 'plus', 'max', 'mini', 'ultra', 'edition', 'premium',
  'color', 'colores', 'modelo', 'modelos', 'marca', 'calidad', 'oferta', 'promo',
]);

function normalizeSearchTerm(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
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
  for (let i = 0; i < rawWords.length - 1; i += 1) {
    if (!isStopOrNumericToken(rawWords[i]) && !isStopOrNumericToken(rawWords[i + 1])) {
      candidates.push(`${rawWords[i]} ${rawWords[i + 1]}`);
    }
  }
  for (const word of rawWords) {
    if (!isStopOrNumericToken(word)) {
      candidates.push(word);
    }
  }
  return candidates;
}

function handleComputeSearchRecommendations(
  payload: Extract<
    WorkerInboundMessage,
    { type: 'COMPUTE_SEARCH_RECOMMENDATIONS' }
  >['payload']
) {
  const limit = payload.limit ?? 6;
  const activeProducts = payload.products.filter((p) => p.isActive !== false);
  if (activeProducts.length === 0) {
    return {
      recommendations: [],
      hasPersonalHistory: false,
      topCategoryLabel: null,
    };
  }

  const now = Date.now();
  const normActiveQuery = normalizeSearchTerm(payload.activeQuery || '');
  const categoryScores = new Map<string, number>();

  for (const catEntry of payload.history.viewedCategories) {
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

  let priceWeightedSum = 0;
  let priceWeightTotal = 0;
  const viewedProductIds = new Set<string>();

  for (const prodEntry of payload.history.viewedProducts) {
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

  payload.recentSearches.forEach((term, idx) => {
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
    payload.history.viewedProducts.length > 0 ||
    payload.history.viewedCategories.length > 0 ||
    payload.recentSearches.length > 0;

  const rankedCategories = Array.from(categoryScores.entries()).sort(
    (a, b) => b[1] - a[1]
  );
  const topCategoryId = rankedCategories[0]?.[0] || null;
  const topCategoryLabel =
    payload.categories.find((c) => c.id === topCategoryId)?.label ||
    payload.history.viewedCategories.find((c) => c.categoryId === topCategoryId)
      ?.label ||
    payload.history.viewedProducts.find((p) => p.category === topCategoryId)
      ?.categoryLabel ||
    null;

  const candidateMap = new Map<
    string,
    {
      query: string;
      norm: string;
      score: number;
      source: 'product' | 'category' | 'search' | 'trending';
      subtitle: string;
      categoryId?: string;
      matchCount: number;
    }
  >();

  const countMatches = (rawQuery: string): number => {
    const q = rawQuery.trim().toLowerCase();
    if (!q) return 0;
    let matches = 0;
    for (const p of activeProducts) {
      if (
        p.title.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.seoMetaDescription || '').toLowerCase().includes(q) ||
        (p.seoTags || []).some((t) => t.toLowerCase().includes(q))
      ) {
        matches += 1;
      }
    }
    return matches;
  };

  const registerCandidate = (
    rawQuery: string,
    score: number,
    source: 'product' | 'category' | 'search' | 'trending',
    subtitle: string,
    categoryId?: string
  ) => {
    const clean = rawQuery.trim().replace(/\s+/g, ' ');
    const formatted = clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : '';
    const norm = normalizeSearchTerm(formatted);
    if (!norm || norm.length < 3 || STOP_WORDS.has(norm)) return;
    if (normActiveQuery && norm === normActiveQuery) return;
    const matchCount = countMatches(formatted);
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

  const extractProdTerms = (
    p: (typeof activeProducts)[number]
  ): string[] => {
    const candidates = extractCandidateTermsFromTitle(p.title);
    if (Array.isArray(p.seoTags)) {
      for (const tag of p.seoTags) {
        const cleanTag = tag.trim();
        if (cleanTag && !isStopOrNumericToken(cleanTag)) {
          candidates.push(cleanTag);
        }
      }
    }
    return candidates;
  };

  for (const prodEntry of payload.history.viewedProducts) {
    const product =
      activeProducts.find((p) => p.id === prodEntry.productId) || null;
    const baseWeight =
      3.4 *
      recencyDecay(prodEntry.viewedAt, now) *
      (1 + Math.log1p(prodEntry.viewCount));
    const terms = product
      ? extractProdTerms(product)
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

  for (const [catId, catScore] of rankedCategories.slice(0, 3)) {
    const catProducts = activeProducts
      .filter((p) => p.category === catId)
      .sort((a, b) => {
        const aUnviewed = viewedProductIds.has(a.id) ? 0.75 : 1.15;
        const bUnviewed = viewedProductIds.has(b.id) ? 0.75 : 1.15;
        const aPriceFit =
          avgReferencePrice && avgReferencePrice > 0
            ? 1 -
              Math.min(
                0.4,
                Math.abs(a.price - avgReferencePrice) / (avgReferencePrice * 2)
              )
            : 1;
        const bPriceFit =
          avgReferencePrice && avgReferencePrice > 0
            ? 1 -
              Math.min(
                0.4,
                Math.abs(b.price - avgReferencePrice) / (avgReferencePrice * 2)
              )
            : 1;
        return (
          (b.soldQuantity + b.rating * 30) * bUnviewed * bPriceFit -
          (a.soldQuantity + a.rating * 30) * aUnviewed * aPriceFit
        );
      });

    const catLabel =
      payload.categories.find((c) => c.id === catId)?.label ||
      catProducts[0]?.categoryLabel ||
      'Categoría';

    catProducts.slice(0, 4).forEach((prod, idx) => {
      const primaryTerm = extractProdTerms(prod)[0];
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

  payload.recentSearches.forEach((term, idx) => {
    const clean = term.trim();
    if (!clean) return;
    const weight = 2.6 * Math.pow(0.84, idx);
    registerCandidate(clean, weight, 'search', 'Tu búsqueda reciente');
    const normTerm = normalizeSearchTerm(clean);
    const matchingProd = activeProducts.find((p) =>
      normalizeSearchTerm(`${p.title} ${p.categoryLabel}`).includes(normTerm)
    );
    if (matchingProd) {
      const sibling = extractProdTerms(matchingProd)[0];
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
    const primaryTerm = extractProdTerms(prod)[0];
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

  const sorted = Array.from(candidateMap.values()).sort((a, b) =>
    b.score !== a.score ? b.score - a.score : b.matchCount - a.matchCount
  );

  const selected: Array<{
    id: string;
    query: string;
    source: 'product' | 'category' | 'search' | 'trending';
    subtitle: string;
    categoryId?: string;
    matchCount: number;
    score: number;
  }> = [];

  for (const item of sorted) {
    if (selected.length >= limit) break;
    const overlaps = selected.some((picked) => {
      const pickedNorm = normalizeSearchTerm(picked.query);
      return (
        pickedNorm === item.norm ||
        (pickedNorm.includes(item.norm) && picked.categoryId === item.categoryId) ||
        (item.norm.includes(pickedNorm) && picked.categoryId === item.categoryId)
      );
    });
    if (overlaps) continue;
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

function fnv1aDualSignature(str: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i += 1) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + ((i & 0xff) << 8);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${str.length}:${(h1 >>> 0).toString(36)}:${(h2 >>> 0).toString(36)}`;
}

workerSelf.onmessage = async (event: MessageEvent<WorkerInboundMessage>) => {
  const msg = event.data;
  if (!msg || !msg.id) return;

  if (msg.type === 'ABORT_REQUEST') {
    const ctrl = activeFetchControllers.get(msg.id);
    if (ctrl) {
      ctrl.abort();
      activeFetchControllers.delete(msg.id);
    }
    return;
  }

  try {
    if (msg.type === 'FETCH_JSON') {
      const controller = new AbortController();
      activeFetchControllers.set(msg.id, controller);
      try {
        const res = await fetch(msg.payload.url, {
          method: msg.payload.method || 'GET',
          headers: msg.payload.headers,
          body: msg.payload.body,
          cache: msg.payload.cache,
          credentials: msg.payload.credentials,
          signal: controller.signal,
        });
        const text = await res.text();
        let data: unknown = null;
        if (text) {
          try {
            data = JSON.parse(text);
          } catch {
            data = null;
          }
        }
        workerSelf.postMessage({
          id: msg.id,
          ok: true,
          result: {
            ok: res.ok,
            status: res.status,
            statusText: res.statusText,
            data,
            rawText: text,
          },
        });
      } finally {
        activeFetchControllers.delete(msg.id);
      }
      return;
    }

    if (msg.type === 'COMPRESS_IMAGE') {
      const result = await handleCompressImage(msg.payload);
      workerSelf.postMessage({ id: msg.id, ok: true, result });
      return;
    }

    if (msg.type === 'GENERATE_THUMBNAIL') {
      const result = await handleGenerateThumbnail(msg.payload);
      if (!result.skipped && result.buffer) {
        workerSelf.postMessage({ id: msg.id, ok: true, result }, [result.buffer]);
      } else {
        workerSelf.postMessage({ id: msg.id, ok: true, result });
      }
      return;
    }

    if (msg.type === 'BUILD_CSV') {
      const buffer = handleBuildCsv(msg.payload);
      workerSelf.postMessage({ id: msg.id, ok: true, result: { buffer } }, [
        buffer,
      ]);
      return;
    }

    if (msg.type === 'COMPUTE_SEARCH_RECOMMENDATIONS') {
      const result = handleComputeSearchRecommendations(msg.payload);
      workerSelf.postMessage({ id: msg.id, ok: true, result });
      return;
    }

    if (msg.type === 'JSON_SIGNATURE') {
      const serialized = JSON.stringify(msg.payload.value);
      workerSelf.postMessage({
        id: msg.id,
        ok: true,
        result: fnv1aDualSignature(serialized),
      });
    }
  } catch (err) {
    const isAbort =
      (err instanceof DOMException && err.name === 'AbortError') ||
      (err instanceof Error && err.name === 'AbortError');
    workerSelf.postMessage({
      id: msg.id,
      ok: false,
      aborted: isAbort,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
