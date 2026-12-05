import type { CategoryItem, Product } from '../types';
import type {
  BrowsingHistoryState,
  RecommendationEngineResult,
} from './searchRecommendations';

interface WorkerRpcResponse<T = unknown> {
  id: string;
  ok: boolean;
  aborted?: boolean;
  error?: string;
  result?: T;
}

interface PendingRpcCall {
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
  timeoutId: number;
  cleanupAbort?: () => void;
}

export interface WorkerFetchJsonResponse<T = unknown> {
  ok: boolean;
  status: number;
  statusText: string;
  data: T | null;
  rawText: string;
}

export interface WorkerCompressImageResult {
  dataUrl: string;
  width: number;
  height: number;
  outputWidth: number;
  outputHeight: number;
  compressedBytes: number;
  format: 'webp' | 'jpeg';
}

export interface WorkerThumbnailResult {
  skipped: boolean;
  buffer?: ArrayBuffer;
  mimeType?: string;
}

let workerInstance: Worker | null = null;
let workerFailedToInit = false;
let rpcCounter = 0;
const pendingCalls = new Map<string, PendingRpcCall>();

function rejectAllPending(reason: string): void {
  for (const [id, pending] of pendingCalls.entries()) {
    window.clearTimeout(pending.timeoutId);
    pending.cleanupAbort?.();
    pending.reject(new Error(reason));
    pendingCalls.delete(id);
  }
}

function getWorker(): Worker | null {
  if (typeof window === 'undefined' || typeof Worker === 'undefined' || workerFailedToInit) {
    return null;
  }
  if (workerInstance) return workerInstance;

  try {
    const instance = new Worker(
      new URL('../workers/appBackground.worker.ts', import.meta.url),
      { type: 'module' }
    );
    instance.onmessage = (event: MessageEvent<WorkerRpcResponse>) => {
      const payload = event.data;
      if (!payload || !payload.id) return;
      const pending = pendingCalls.get(payload.id);
      if (!pending) return;

      window.clearTimeout(pending.timeoutId);
      pending.cleanupAbort?.();
      pendingCalls.delete(payload.id);

      if (payload.ok) {
        pending.resolve(payload.result);
      } else if (payload.aborted) {
        pending.reject(new DOMException('Aborted', 'AbortError'));
      } else {
        pending.reject(new Error(payload.error || 'Worker task failed'));
      }
    };
    instance.onerror = () => {
      workerFailedToInit = true;
      if (workerInstance === instance) {
        workerInstance = null;
      }
      instance.terminate();
      rejectAllPending('WORKER_RUNTIME_ERROR');
    };
    workerInstance = instance;
    return workerInstance;
  } catch {
    workerFailedToInit = true;
    return null;
  }
}

function callWorker<T>(
  type: string,
  payload: unknown,
  options?: {
    transfer?: Transferable[];
    signal?: AbortSignal;
    timeoutMs?: number;
  }
): Promise<T> {
  const worker = getWorker();
  if (!worker) {
    return Promise.reject(new Error('WORKER_UNAVAILABLE'));
  }

  if (options?.signal?.aborted) {
    return Promise.reject(new DOMException('Aborted', 'AbortError'));
  }

  const id = `wrk-${++rpcCounter}`;
  const timeoutMs = options?.timeoutMs ?? 45_000;

  return new Promise<T>((resolve, reject) => {
    let settled = false;

    const cleanupAbort = () => {
      if (options?.signal) {
        options.signal.removeEventListener('abort', handleAbort);
      }
    };

    const handleAbort = () => {
      if (settled) return;
      settled = true;
      const pending = pendingCalls.get(id);
      if (pending) {
        window.clearTimeout(pending.timeoutId);
        pendingCalls.delete(id);
      }
      cleanupAbort();
      try {
        worker.postMessage({ id, type: 'ABORT_REQUEST' });
      } catch {
        // Ignore post errors if worker already terminated
      }
      reject(new DOMException('Aborted', 'AbortError'));
    };

    if (options?.signal) {
      options.signal.addEventListener('abort', handleAbort, { once: true });
    }

    const timeoutId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      pendingCalls.delete(id);
      cleanupAbort();
      reject(new Error(`WORKER_TIMEOUT:${type}`));
    }, timeoutMs);

    pendingCalls.set(id, {
      resolve: (val) => {
        if (settled) return;
        settled = true;
        resolve(val as T);
      },
      reject: (err) => {
        if (settled) return;
        settled = true;
        reject(err);
      },
      timeoutId,
      cleanupAbort,
    });

    try {
      worker.postMessage({ id, type, payload }, options?.transfer || []);
    } catch (err) {
      settled = true;
      window.clearTimeout(timeoutId);
      pendingCalls.delete(id);
      cleanupAbort();
      reject(err);
    }
  });
}

export function isBackgroundWorkerSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof Worker !== 'undefined' &&
    !workerFailedToInit
  );
}

/**
 * Executes an HTTP request and parses its JSON body on the background Web Worker,
 * keeping network response deserialization off the UI main thread.
 * Falls back transparently to main-thread fetch if the worker is unavailable.
 */
export async function workerFetchJson<T = unknown>(
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    cache?: RequestCache;
    credentials?: RequestCredentials;
    signal?: AbortSignal;
    timeoutMs?: number;
  }
): Promise<WorkerFetchJsonResponse<T>> {
  const resolvedUrl =
    typeof window !== 'undefined' && url.startsWith('/')
      ? new URL(url, window.location.origin).toString()
      : url;

  try {
    return await callWorker<WorkerFetchJsonResponse<T>>(
      'FETCH_JSON',
      {
        url: resolvedUrl,
        method: init?.method,
        headers: init?.headers,
        body: init?.body,
        cache: init?.cache,
        credentials: init?.credentials,
      },
      { signal: init?.signal, timeoutMs: init?.timeoutMs ?? 30_000 }
    );
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    const res = await fetch(resolvedUrl, {
      method: init?.method,
      headers: init?.headers,
      body: init?.body,
      cache: init?.cache,
      credentials: init?.credentials,
      signal: init?.signal,
    });
    const rawText = await res.text();
    let data: T | null = null;
    if (rawText) {
      try {
        data = JSON.parse(rawText) as T;
      } catch {
        data = null;
      }
    }
    return {
      ok: res.ok,
      status: res.status,
      statusText: res.statusText,
      data,
      rawText,
    };
  }
}

export async function workerCompressImageBuffer(params: {
  buffer: ArrayBuffer;
  mimeType: string;
  maxDimension: number;
  initialQuality: number;
  minQuality: number;
  targetMaxBytes: number;
  maxChars?: number;
}): Promise<WorkerCompressImageResult> {
  return callWorker<WorkerCompressImageResult>('COMPRESS_IMAGE', params, {
    transfer: [params.buffer],
    timeoutMs: 30_000,
  });
}

export async function workerGenerateThumbnail(
  src: string,
  maxDimension: number
): Promise<WorkerThumbnailResult> {
  return callWorker<WorkerThumbnailResult>(
    'GENERATE_THUMBNAIL',
    { src, maxDimension },
    { timeoutMs: 20_000 }
  );
}

export async function workerBuildCsvBuffer(
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): Promise<ArrayBuffer> {
  const result = await callWorker<{ buffer: ArrayBuffer }>(
    'BUILD_CSV',
    { headers, rows },
    { timeoutMs: 25_000 }
  );
  return result.buffer;
}

export async function workerComputeSearchRecommendations(params: {
  products: Product[];
  categories: CategoryItem[];
  history: BrowsingHistoryState;
  recentSearches: string[];
  activeQuery?: string;
  limit?: number;
}): Promise<RecommendationEngineResult> {
  return callWorker<RecommendationEngineResult>(
    'COMPUTE_SEARCH_RECOMMENDATIONS',
    {
      products: params.products.map((p) => ({
        id: p.id,
        title: p.title,
        price: p.price,
        originalPrice: p.originalPrice,
        category: p.category,
        categoryLabel: p.categoryLabel,
        description: p.description,
        soldQuantity: p.soldQuantity,
        rating: p.rating,
        isBestSeller: p.isBestSeller,
        isActive: p.isActive,
        seoMetaDescription: p.seoMetaDescription,
        seoTags: p.seoTags,
      })),
      categories: params.categories,
      history: params.history,
      recentSearches: params.recentSearches,
      activeQuery: params.activeQuery,
      limit: params.limit,
    },
    { timeoutMs: 12_000 }
  );
}
