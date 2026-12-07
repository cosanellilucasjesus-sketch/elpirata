import {
  isBackgroundWorkerSupported,
  workerCompressImageBuffer,
} from '../utils/backgroundWorker';

export type ImageCompressionProfileId =
  | 'product'
  | 'gallery'
  | 'hero-desktop'
  | 'hero-mobile'
  | 'banner'
  | 'thumbnail'
  | 'card-bg-hd';

export interface ImageCompressionOptions {
  maxDimension?: number;
  initialQuality?: number;
  minQuality?: number;
  targetMaxBytes?: number;
  maxChars?: number;
  preserveSvg?: boolean;
}

export interface CompressedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  outputWidth: number;
  outputHeight: number;
  originalBytes: number;
  compressedBytes: number;
  savedBytes: number;
  savingsPct: number;
  format: 'webp' | 'jpeg' | 'svg';
  wasCompressed: boolean;
}

export interface DataUrlCompressionOptions {
  maxChars?: number;
  maxDimension?: number;
  initialQuality?: number;
  minQuality?: number;
  /** Re-encode non-WebP raster data URLs (PNG/JPEG/BMP) even if below maxChars */
  optimizeNonWebpAboveChars?: number;
}

export interface DataUrlCompressionResult {
  dataUrl: string;
  originalBytes: number;
  compressedBytes: number;
  savedBytes: number;
  savingsPct: number;
  outputWidth: number;
  outputHeight: number;
  format: 'webp' | 'jpeg' | 'svg' | 'raw';
  changed: boolean;
  exceedsMaxChars: boolean;
}

export interface CompressionSessionStats {
  processedCount: number;
  totalOriginalBytes: number;
  totalCompressedBytes: number;
  totalSavedBytes: number;
  averageSavingsPct: number;
}

export const IMAGE_COMPRESSION_PROFILES: Record<
  ImageCompressionProfileId,
  Required<Pick<ImageCompressionOptions, 'maxDimension' | 'targetMaxBytes' | 'initialQuality' | 'minQuality'>> & {
    label: string;
  }
> = {
  product: {
    label: 'Producto estándar (800 px · WebP máx. ~150 KB)',
    maxDimension: 800,
    targetMaxBytes: 150 * 1024,
    initialQuality: 0.82,
    minQuality: 0.56,
  },
  gallery: {
    label: 'Galería catálogo (1080 px · WebP máx. ~250 KB)',
    maxDimension: 1080,
    targetMaxBytes: 250 * 1024,
    initialQuality: 0.85,
    minQuality: 0.58,
  },
  'hero-desktop': {
    label: 'Hero Escritorio (1400 px · WebP máx. ~170 KB)',
    maxDimension: 1400,
    targetMaxBytes: 170 * 1024,
    initialQuality: 0.84,
    minQuality: 0.54,
  },
  'hero-mobile': {
    label: 'Hero Móvil (720 px · WebP máx. ~105 KB)',
    maxDimension: 720,
    targetMaxBytes: 105 * 1024,
    initialQuality: 0.82,
    minQuality: 0.52,
  },
  banner: {
    label: 'Banner categoría/promo (1200 px · WebP máx. ~190 KB)',
    maxDimension: 1200,
    targetMaxBytes: 190 * 1024,
    initialQuality: 0.84,
    minQuality: 0.55,
  },
  thumbnail: {
    label: 'Miniatura / precategoría (320 px · WebP máx. ~36 KB)',
    maxDimension: 320,
    targetMaxBytes: 36 * 1024,
    initialQuality: 0.78,
    minQuality: 0.52,
  },
  'card-bg-hd': {
    label: 'Fondo HD de tarjeta (1600 px · WebP alta definición)',
    maxDimension: 1600,
    targetMaxBytes: 205 * 1024,
    initialQuality: 0.9,
    minQuality: 0.64,
  },
};

let cachedWebpSupport: boolean | null = null;

function supportsCanvasWebp(): boolean {
  if (cachedWebpSupport !== null) return cachedWebpSupport;
  if (typeof document === 'undefined') return false;
  try {
    const probe = document.createElement('canvas');
    probe.width = 2;
    probe.height = 2;
    const out = probe.toDataURL('image/webp', 0.8);
    cachedWebpSupport = out.startsWith('data:image/webp');
  } catch {
    cachedWebpSupport = false;
  }
  return cachedWebpSupport;
}

const sessionStats: CompressionSessionStats = {
  processedCount: 0,
  totalOriginalBytes: 0,
  totalCompressedBytes: 0,
  totalSavedBytes: 0,
  averageSavingsPct: 0,
};

const sessionListeners = new Set<() => void>();

export function subscribeCompressionSessionStats(listener: () => void): () => void {
  sessionListeners.add(listener);
  return () => {
    sessionListeners.delete(listener);
  };
}

export function getCompressionSessionStats(): CompressionSessionStats {
  return { ...sessionStats };
}

export function resetCompressionSessionStats(): void {
  sessionStats.processedCount = 0;
  sessionStats.totalOriginalBytes = 0;
  sessionStats.totalCompressedBytes = 0;
  sessionStats.totalSavedBytes = 0;
  sessionStats.averageSavingsPct = 0;
  sessionListeners.forEach((fn) => fn());
}

export function recordCompressionTelemetry(
  originalBytes: number,
  compressedBytes: number
): void {
  if (!Number.isFinite(originalBytes) || originalBytes <= 0) return;
  if (!Number.isFinite(compressedBytes) || compressedBytes <= 0) return;
  sessionStats.processedCount += 1;
  sessionStats.totalOriginalBytes += originalBytes;
  sessionStats.totalCompressedBytes += compressedBytes;
  sessionStats.totalSavedBytes = Math.max(
    0,
    sessionStats.totalOriginalBytes - sessionStats.totalCompressedBytes
  );
  sessionStats.averageSavingsPct =
    sessionStats.totalOriginalBytes > 0
      ? Math.round(
          (sessionStats.totalSavedBytes / sessionStats.totalOriginalBytes) * 100
        )
      : 0;
  sessionListeners.forEach((fn) => fn());
}

export function estimateDataUrlPayloadBytes(src: string): number | null {
  if (!src || !src.startsWith('data:')) return null;
  const commaIdx = src.indexOf(',');
  if (commaIdx < 0) return null;
  const meta = src.slice(0, commaIdx);
  const data = src.slice(commaIdx + 1);
  if (meta.includes(';base64')) {
    const padding = data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0;
    return Math.max(0, Math.floor((data.length * 3) / 4) - padding);
  }
  try {
    return new Blob([decodeURIComponent(data)]).size;
  } catch {
    return data.length;
  }
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo de imagen.'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(blob);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('El archivo no es una imagen válida.'));
    img.onload = () => resolve(img);
    img.src = src;
  });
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

function encodeImageSourceWithCanvas(
  source: CanvasImageSource,
  naturalWidth: number,
  naturalHeight: number,
  originalBytes: number,
  options: {
    maxDimension: number;
    initialQuality: number;
    minQuality: number;
    targetMaxBytes: number;
    maxChars?: number;
  }
): {
  dataUrl: string;
  outputWidth: number;
  outputHeight: number;
  compressedBytes: number;
  format: 'webp' | 'jpeg';
} {
  const useWebp = supportsCanvasWebp();
  const mimeType = useWebp ? 'image/webp' : 'image/jpeg';
  const format: 'webp' | 'jpeg' = useWebp ? 'webp' : 'jpeg';

  const fitsConstraints = (dataUrl: string, bytes: number): boolean => {
    const underBytes = bytes <= options.targetMaxBytes;
    const underChars =
      typeof options.maxChars === 'number' ? dataUrl.length <= options.maxChars : true;
    return underBytes && underChars;
  };

  let currentMaxDim = Math.max(120, options.maxDimension);
  let bestResult: {
    dataUrl: string;
    outputWidth: number;
    outputHeight: number;
    compressedBytes: number;
    format: 'webp' | 'jpeg';
  } | null = null;

  // Hasta 4 pasadas reduciendo escala si la calidad mínima no alcanzó para cumplir el límite
  for (let pass = 0; pass < 4; pass++) {
    const { width, height } = fitDimensions(naturalWidth, naturalHeight, currentMaxDim);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D no disponible en este navegador.');
    }

    if (!useWebp) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, width, height);

    let quality = options.initialQuality;
    let dataUrl = canvas.toDataURL(mimeType, quality);
    let bytes = estimateDataUrlPayloadBytes(dataUrl) ?? originalBytes;

    while (!fitsConstraints(dataUrl, bytes) && quality > options.minQuality + 0.01) {
      quality = Math.max(options.minQuality, Number((quality - 0.07).toFixed(2)));
      dataUrl = canvas.toDataURL(mimeType, quality);
      bytes = estimateDataUrlPayloadBytes(dataUrl) ?? bytes;
    }

    bestResult = {
      dataUrl,
      outputWidth: width,
      outputHeight: height,
      compressedBytes: bytes,
      format,
    };

    if (fitsConstraints(dataUrl, bytes)) {
      return bestResult;
    }

    // Si todavía excede el límite (e.g. foto 4K con mucho detalle), bajar resolución proporcionalmente
    const nextDim = Math.max(240, Math.round(Math.min(width, height === width ? width : Math.max(width, height)) * 0.78));
    if (nextDim >= currentMaxDim) break;
    currentMaxDim = nextDim;
  }

  return bestResult!;
}

function resolveCompressionOptions(
  optionsOrProfile?: ImageCompressionProfileId | ImageCompressionOptions
): Required<Pick<ImageCompressionOptions, 'maxDimension' | 'initialQuality' | 'minQuality' | 'targetMaxBytes' | 'preserveSvg'>> & {
  maxChars?: number;
} {
  if (typeof optionsOrProfile === 'string') {
    const profile =
      IMAGE_COMPRESSION_PROFILES[optionsOrProfile] || IMAGE_COMPRESSION_PROFILES.product;
    return {
      maxDimension: profile.maxDimension,
      initialQuality: profile.initialQuality,
      minQuality: profile.minQuality,
      targetMaxBytes: profile.targetMaxBytes,
      preserveSvg: true,
    };
  }
  return {
    maxDimension: optionsOrProfile?.maxDimension ?? 900,
    initialQuality: optionsOrProfile?.initialQuality ?? 0.84,
    minQuality: optionsOrProfile?.minQuality ?? 0.58,
    targetMaxBytes: optionsOrProfile?.targetMaxBytes ?? 210 * 1024,
    maxChars: optionsOrProfile?.maxChars,
    preserveSvg: optionsOrProfile?.preserveSvg !== false,
  };
}

/**
 * Comprime una imagen (File o Blob) mediante HTML5 Canvas en el cliente antes de
 * almacenarla en el estado de AdminDashboard o enviarla a Firestore.
 */
export async function compressImageFile(
  file: File,
  optionsOrProfile?: ImageCompressionProfileId | ImageCompressionOptions
): Promise<CompressedImageResult> {
  const opts = resolveCompressionOptions(optionsOrProfile);

  // Preservar SVG vectoriales salvo que explícitamente se desactive
  if (
    opts.preserveSvg &&
    (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name))
  ) {
    const svgDataUrl = await readBlobAsDataUrl(file);
    let naturalW = 0;
    let naturalH = 0;
    try {
      const img = await loadHtmlImage(svgDataUrl);
      naturalW = img.naturalWidth || img.width || 0;
      naturalH = img.naturalHeight || img.height || 0;
    } catch {
      // SVG sin dimensiones intrínsecas
    }
    const bytes = estimateDataUrlPayloadBytes(svgDataUrl) ?? file.size;
    return {
      dataUrl: svgDataUrl,
      width: naturalW,
      height: naturalH,
      outputWidth: naturalW,
      outputHeight: naturalH,
      originalBytes: file.size,
      compressedBytes: bytes,
      savedBytes: 0,
      savingsPct: 0,
      format: 'svg',
      wasCompressed: false,
    };
  }

  // Intentar comprimir primero en el hilo secundario (Web Worker + OffscreenCanvas)
  if (isBackgroundWorkerSupported()) {
    try {
      const buffer = await file.arrayBuffer();
      const workerEncoded = await workerCompressImageBuffer({
        buffer,
        mimeType: file.type || 'image/jpeg',
        maxDimension: opts.maxDimension,
        initialQuality: opts.initialQuality,
        minQuality: opts.minQuality,
        targetMaxBytes: opts.targetMaxBytes,
        maxChars: opts.maxChars,
      });

      const wasAlreadyWebp = file.type === 'image/webp' || /\.webp$/i.test(file.name);
      if (
        wasAlreadyWebp &&
        workerEncoded.outputWidth === workerEncoded.width &&
        workerEncoded.outputHeight === workerEncoded.height &&
        file.size > 0 &&
        file.size < workerEncoded.compressedBytes &&
        file.size <= opts.targetMaxBytes
      ) {
        const rawUrl = await readBlobAsDataUrl(file);
        const rawBytes = estimateDataUrlPayloadBytes(rawUrl) ?? file.size;
        return {
          dataUrl: rawUrl,
          width: workerEncoded.width,
          height: workerEncoded.height,
          outputWidth: workerEncoded.width,
          outputHeight: workerEncoded.height,
          originalBytes: file.size,
          compressedBytes: rawBytes,
          savedBytes: 0,
          savingsPct: 0,
          format: 'webp',
          wasCompressed: false,
        };
      }

      const savedBytes = Math.max(0, file.size - workerEncoded.compressedBytes);
      const savingsPct =
        file.size > 0 && workerEncoded.compressedBytes < file.size
          ? Math.round((savedBytes / file.size) * 100)
          : 0;
      recordCompressionTelemetry(file.size, workerEncoded.compressedBytes);
      return {
        dataUrl: workerEncoded.dataUrl,
        width: workerEncoded.width,
        height: workerEncoded.height,
        outputWidth: workerEncoded.outputWidth,
        outputHeight: workerEncoded.outputHeight,
        originalBytes: file.size,
        compressedBytes: workerEncoded.compressedBytes,
        savedBytes,
        savingsPct,
        format: workerEncoded.format,
        wasCompressed: true,
      };
    } catch {
      // Fallback transparente al hilo principal si OffscreenCanvas/createImageBitmap no están disponibles
    }
  }

  let objectUrl = '';
  let sourceDataUrl: string | null = null;
  let img: HTMLImageElement;

  try {
    objectUrl = URL.createObjectURL(file);
    img = await loadHtmlImage(objectUrl);
  } catch {
    sourceDataUrl = await readBlobAsDataUrl(file);
    img = await loadHtmlImage(sourceDataUrl);
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }

  const naturalWidth = img.naturalWidth || img.width || 0;
  const naturalHeight = img.naturalHeight || img.height || 0;

  if (typeof document === 'undefined' || naturalWidth === 0 || naturalHeight === 0) {
    const rawUrl = sourceDataUrl ?? (await readBlobAsDataUrl(file));
    const rawBytes = estimateDataUrlPayloadBytes(rawUrl) ?? file.size;
    return {
      dataUrl: rawUrl,
      width: naturalWidth,
      height: naturalHeight,
      outputWidth: naturalWidth,
      outputHeight: naturalHeight,
      originalBytes: file.size,
      compressedBytes: rawBytes,
      savedBytes: 0,
      savingsPct: 0,
      format: 'jpeg',
      wasCompressed: false,
    };
  }

  let encoded;
  try {
    encoded = encodeImageSourceWithCanvas(img, naturalWidth, naturalHeight, file.size, opts);
  } catch {
    const rawUrl = sourceDataUrl ?? (await readBlobAsDataUrl(file));
    const rawBytes = estimateDataUrlPayloadBytes(rawUrl) ?? file.size;
    return {
      dataUrl: rawUrl,
      width: naturalWidth,
      height: naturalHeight,
      outputWidth: naturalWidth,
      outputHeight: naturalHeight,
      originalBytes: file.size,
      compressedBytes: rawBytes,
      savedBytes: 0,
      savingsPct: 0,
      format: 'jpeg',
      wasCompressed: false,
    };
  }

  // Si ya era WebP más liviana y no necesitó reducir resolución ni superar límite, mantener original
  const wasAlreadyWebp = file.type === 'image/webp' || /\.webp$/i.test(file.name);
  if (
    wasAlreadyWebp &&
    encoded.outputWidth === naturalWidth &&
    encoded.outputHeight === naturalHeight &&
    file.size > 0 &&
    file.size < encoded.compressedBytes &&
    file.size <= opts.targetMaxBytes
  ) {
    const rawUrl = sourceDataUrl ?? (await readBlobAsDataUrl(file));
    const rawBytes = estimateDataUrlPayloadBytes(rawUrl) ?? file.size;
    return {
      dataUrl: rawUrl,
      width: naturalWidth,
      height: naturalHeight,
      outputWidth: naturalWidth,
      outputHeight: naturalHeight,
      originalBytes: file.size,
      compressedBytes: rawBytes,
      savedBytes: 0,
      savingsPct: 0,
      format: 'webp',
      wasCompressed: false,
    };
  }

  const savedBytes = Math.max(0, file.size - encoded.compressedBytes);
  const savingsPct =
    file.size > 0 && encoded.compressedBytes < file.size
      ? Math.round((savedBytes / file.size) * 100)
      : 0;

  recordCompressionTelemetry(file.size, encoded.compressedBytes);

  return {
    dataUrl: encoded.dataUrl,
    width: naturalWidth,
    height: naturalHeight,
    outputWidth: encoded.outputWidth,
    outputHeight: encoded.outputHeight,
    originalBytes: file.size,
    compressedBytes: encoded.compressedBytes,
    savedBytes,
    savingsPct,
    format: encoded.format,
    wasCompressed: true,
  };
}

/**
 * Comprime una cadena data:image/* existente con Canvas a WebP compacto antes de enviarla a Firestore.
 * Útil cuando el admin pega o carga una imagen base64 sin comprimir o que excede el umbral del documento.
 */
export async function compressDataUrlForFirestore(
  rawDataUrl: string,
  options?: DataUrlCompressionOptions
): Promise<DataUrlCompressionResult> {
  const url = (rawDataUrl || '').trim();
  const maxChars = options?.maxChars ?? 280_000;
  const maxDimension = options?.maxDimension ?? 960;
  const initialQuality = options?.initialQuality ?? 0.82;
  const minQuality = options?.minQuality ?? 0.44;
  const optimizeNonWebpAboveChars = options?.optimizeNonWebpAboveChars ?? 48_000;

  const originalBytes = estimateDataUrlPayloadBytes(url) ?? url.length;

  if (!url.startsWith('data:image/')) {
    return {
      dataUrl: url,
      originalBytes,
      compressedBytes: originalBytes,
      savedBytes: 0,
      savingsPct: 0,
      outputWidth: 0,
      outputHeight: 0,
      format: 'raw',
      changed: false,
      exceedsMaxChars: url.length > maxChars,
    };
  }

  if (url.startsWith('data:image/svg+xml')) {
    return {
      dataUrl: url,
      originalBytes,
      compressedBytes: originalBytes,
      savedBytes: 0,
      savingsPct: 0,
      outputWidth: 0,
      outputHeight: 0,
      format: 'svg',
      changed: false,
      exceedsMaxChars: url.length > maxChars,
    };
  }

  const isAlreadyWebp = url.startsWith('data:image/webp');
  const needsOptimization =
    url.length > maxChars || (!isAlreadyWebp && url.length > optimizeNonWebpAboveChars);

  if (!needsOptimization || typeof document === 'undefined') {
    return {
      dataUrl: url,
      originalBytes,
      compressedBytes: originalBytes,
      savedBytes: 0,
      savingsPct: 0,
      outputWidth: 0,
      outputHeight: 0,
      format: isAlreadyWebp ? 'webp' : 'raw',
      changed: false,
      exceedsMaxChars: url.length > maxChars,
    };
  }

  // Target byte budget aligned with base64 (~33% overhead over binary bytes)
  const targetMaxBytes = Math.max(40_000, Math.floor(maxChars * 0.72));

  if (isBackgroundWorkerSupported()) {
    try {
      const srcBlob = await (await fetch(url)).blob();
      const buffer = await srcBlob.arrayBuffer();
      const workerEncoded = await workerCompressImageBuffer({
        buffer,
        mimeType: srcBlob.type || 'image/jpeg',
        maxDimension,
        initialQuality,
        minQuality,
        targetMaxBytes,
        maxChars,
      });

      if (url.length <= maxChars && workerEncoded.dataUrl.length >= url.length) {
        return {
          dataUrl: url,
          originalBytes,
          compressedBytes: originalBytes,
          savedBytes: 0,
          savingsPct: 0,
          outputWidth: workerEncoded.width,
          outputHeight: workerEncoded.height,
          format: isAlreadyWebp ? 'webp' : 'raw',
          changed: false,
          exceedsMaxChars: false,
        };
      }

      const savedBytes = Math.max(0, originalBytes - workerEncoded.compressedBytes);
      const savingsPct =
        originalBytes > 0 && workerEncoded.compressedBytes < originalBytes
          ? Math.round((savedBytes / originalBytes) * 100)
          : 0;
      if (savedBytes > 0) {
        recordCompressionTelemetry(originalBytes, workerEncoded.compressedBytes);
      }
      return {
        dataUrl: workerEncoded.dataUrl,
        originalBytes,
        compressedBytes: workerEncoded.compressedBytes,
        savedBytes,
        savingsPct,
        outputWidth: workerEncoded.outputWidth,
        outputHeight: workerEncoded.outputHeight,
        format: workerEncoded.format,
        changed: workerEncoded.dataUrl !== url,
        exceedsMaxChars: workerEncoded.dataUrl.length > maxChars,
      };
    } catch {
      // Fallback transparente al hilo principal
    }
  }

  const img = await loadHtmlImage(url);
  const naturalWidth = img.naturalWidth || img.width || 0;
  const naturalHeight = img.naturalHeight || img.height || 0;
  if (naturalWidth === 0 || naturalHeight === 0) {
    return {
      dataUrl: url,
      originalBytes,
      compressedBytes: originalBytes,
      savedBytes: 0,
      savingsPct: 0,
      outputWidth: 0,
      outputHeight: 0,
      format: 'raw',
      changed: false,
      exceedsMaxChars: url.length > maxChars,
    };
  }

  const encoded = encodeImageSourceWithCanvas(img, naturalWidth, naturalHeight, originalBytes, {
    maxDimension,
    initialQuality,
    minQuality,
    targetMaxBytes,
    maxChars,
  });

  // Si el original ya entraba en maxChars y el re-codificado no redujo nada, mantener original
  if (url.length <= maxChars && encoded.dataUrl.length >= url.length) {
    return {
      dataUrl: url,
      originalBytes,
      compressedBytes: originalBytes,
      savedBytes: 0,
      savingsPct: 0,
      outputWidth: naturalWidth,
      outputHeight: naturalHeight,
      format: isAlreadyWebp ? 'webp' : 'raw',
      changed: false,
      exceedsMaxChars: false,
    };
  }

  const savedBytes = Math.max(0, originalBytes - encoded.compressedBytes);
  const savingsPct =
    originalBytes > 0 && encoded.compressedBytes < originalBytes
      ? Math.round((savedBytes / originalBytes) * 100)
      : 0;

  if (savedBytes > 0) {
    recordCompressionTelemetry(originalBytes, encoded.compressedBytes);
  }

  return {
    dataUrl: encoded.dataUrl,
    originalBytes,
    compressedBytes: encoded.compressedBytes,
    savedBytes,
    savingsPct,
    outputWidth: encoded.outputWidth,
    outputHeight: encoded.outputHeight,
    format: encoded.format,
    changed: encoded.dataUrl !== url,
    exceedsMaxChars: encoded.dataUrl.length > maxChars,
  };
}

export async function compressUploadedImagesBatch(
  files: File[],
  optionsOrProfile?: ImageCompressionProfileId | ImageCompressionOptions
): Promise<{
  results: CompressedImageResult[];
  totalOriginalBytes: number;
  totalCompressedBytes: number;
  totalSavedBytes: number;
  savingsPct: number;
}> {
  const results: CompressedImageResult[] = [];
  const concurrency = 3;

  for (let i = 0; i < files.length; i += concurrency) {
    const chunk = files.slice(i, i + concurrency);
    const chunkResults = await Promise.all(
      chunk.map((file) => compressImageFile(file, optionsOrProfile))
    );
    results.push(...chunkResults);
  }

  const totalOriginalBytes = results.reduce((acc, r) => acc + r.originalBytes, 0);
  const totalCompressedBytes = results.reduce((acc, r) => acc + r.compressedBytes, 0);
  const totalSavedBytes = Math.max(0, totalOriginalBytes - totalCompressedBytes);
  const savingsPct =
    totalOriginalBytes > 0
      ? Math.round((totalSavedBytes / totalOriginalBytes) * 100)
      : 0;

  return {
    results,
    totalOriginalBytes,
    totalCompressedBytes,
    totalSavedBytes,
    savingsPct,
  };
}
