import {
  isBackgroundWorkerSupported,
  workerGenerateThumbnail,
} from './backgroundWorker';

const MAX_CACHE_ENTRIES = 120;
const MIN_DATA_URL_CHARS_FOR_THUMB = 48_000;
const MAX_CONCURRENT_RESIZES = 2;

const thumbCache = new Map<string, string>();
const inFlightRequests = new Map<string, Promise<string | null>>();

interface QueueTask {
  run: () => Promise<void>;
}

const pendingQueue: QueueTask[] = [];
let activeResizeCount = 0;
let cachedCanvasWebpSupport: boolean | null = null;

function supportsCanvasWebp(): boolean {
  if (cachedCanvasWebpSupport !== null) return cachedCanvasWebpSupport;
  if (typeof document === 'undefined') return false;
  try {
    const probe = document.createElement('canvas');
    probe.width = 2;
    probe.height = 2;
    cachedCanvasWebpSupport = probe
      .toDataURL('image/webp', 0.75)
      .startsWith('data:image/webp');
  } catch {
    cachedCanvasWebpSupport = false;
  }
  return cachedCanvasWebpSupport;
}

function buildThumbnailKey(src: string, maxDimension: number): string {
  const len = src.length;
  const head = src.slice(0, 48);
  const tail = len > 48 ? src.slice(-48) : '';
  return `${len}:${maxDimension}:${head}:${tail}`;
}

function setBoundedCacheEntry(key: string, blobUrl: string): void {
  if (thumbCache.has(key)) {
    const existing = thumbCache.get(key);
    thumbCache.delete(key);
    if (existing && existing !== blobUrl && existing.startsWith('blob:')) {
      URL.revokeObjectURL(existing);
    }
  }
  thumbCache.set(key, blobUrl);

  while (thumbCache.size > MAX_CACHE_ENTRIES) {
    const oldest = thumbCache.entries().next();
    if (oldest.done) break;
    const [oldestKey, oldestUrl] = oldest.value;
    thumbCache.delete(oldestKey);
    if (oldestUrl && oldestUrl.startsWith('blob:')) {
      URL.revokeObjectURL(oldestUrl);
    }
  }
}

function pumpResizeQueue(): void {
  while (activeResizeCount < MAX_CONCURRENT_RESIZES && pendingQueue.length > 0) {
    const task = pendingQueue.shift();
    if (!task) break;
    activeResizeCount++;
    void task.run().finally(() => {
      activeResizeCount = Math.max(0, activeResizeCount - 1);
      pumpResizeQueue();
    });
  }
}

function enqueueResize<T>(fn: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    pendingQueue.push({
      run: async () => {
        try {
          resolve(await fn());
        } catch (err) {
          reject(err);
        }
      },
    });
    pumpResizeQueue();
  });
}

function loadBitmapImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image decode failed'));
    img.src = src;
  });
}

async function generateWebpBlobUrl(
  src: string,
  maxDimension: number
): Promise<string | null> {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return null;
  }

  if (isBackgroundWorkerSupported()) {
    try {
      const workerResult = await workerGenerateThumbnail(src, maxDimension);
      if (workerResult.skipped) {
        return null;
      }
      if (workerResult.buffer) {
        const blob = new Blob([workerResult.buffer], {
          type: workerResult.mimeType || 'image/webp',
        });
        if (blob.size > 0) {
          return URL.createObjectURL(blob);
        }
      }
    } catch {
      // Fallback transparente al hilo principal
    }
  }

  const img = await loadBitmapImage(src);
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;
  if (!naturalW || !naturalH) return null;

  const largestSide = Math.max(naturalW, naturalH);
  const scale = largestSide > maxDimension ? maxDimension / largestSide : 1;
  const targetW = Math.max(1, Math.round(naturalW * scale));
  const targetH = Math.max(1, Math.round(naturalH * scale));

  // Si la imagen ya es pequeña y está en formato WebP, no re-codificar si ya ahorró poco
  if (scale === 1 && src.startsWith('data:image/webp') && src.length < 65_000) {
    return null;
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const mime = supportsCanvasWebp() ? 'image/webp' : 'image/jpeg';
  const quality = mime === 'image/webp' ? 0.74 : 0.78;

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((result) => resolve(result), mime, quality);
  });

  if (!blob || blob.size <= 0) return null;

  // Verificar que realmente redujo el peso frente al data URL original
  const approxOrigBytes = Math.round(src.length * 0.74);
  if (blob.size >= approxOrigBytes * 0.9) {
    return null;
  }

  return URL.createObjectURL(blob);
}

/**
 * Determina si una imagen embebida en base64 amerita generar una miniatura WebP liviana en caché.
 */
export function shouldDownscaleDataUrl(src?: string | null): boolean {
  if (!src) return false;
  const trimmed = src.trim();
  if (!trimmed.startsWith('data:image/')) return false;
  if (/^data:image\/svg\+xml/i.test(trimmed)) return false;
  return trimmed.length >= MIN_DATA_URL_CHARS_FOR_THUMB;
}

/**
 * Obtiene de forma síncrona una miniatura WebP ya generada en caché (LRU).
 */
export function getCachedDataUrlThumbnail(
  src: string,
  maxDimension: number
): string | null {
  if (!src || maxDimension <= 0) return null;
  const key = buildThumbnailKey(src, maxDimension);
  const existing = thumbCache.get(key);
  if (!existing) return null;
  // Refrescar orden LRU
  thumbCache.delete(key);
  thumbCache.set(key, existing);
  return existing;
}

/**
 * Genera y almacena en caché una miniatura WebP liviana (Blob URL) con cola acotada.
 */
export function requestDataUrlThumbnail(
  src: string,
  maxDimension: number
): Promise<string | null> {
  if (!shouldDownscaleDataUrl(src) || maxDimension <= 0) {
    return Promise.resolve(null);
  }

  const key = buildThumbnailKey(src, maxDimension);
  const cached = getCachedDataUrlThumbnail(src, maxDimension);
  if (cached) {
    return Promise.resolve(cached);
  }

  const pending = inFlightRequests.get(key);
  if (pending) {
    return pending;
  }

  const promise = enqueueResize(() => generateWebpBlobUrl(src, maxDimension))
    .then((blobUrl) => {
      if (blobUrl) {
        setBoundedCacheEntry(key, blobUrl);
      }
      return blobUrl;
    })
    .catch(() => null)
    .finally(() => {
      inFlightRequests.delete(key);
    });

  inFlightRequests.set(key, promise);
  return promise;
}

/**
 * Limpia todas las miniaturas Blob en memoria si se requiere liberar recursos.
 */
export function clearThumbnailCache(): void {
  for (const url of thumbCache.values()) {
    if (url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  }
  thumbCache.clear();
  inFlightRequests.clear();
}
