import { compressImageFile } from '../services/imageCompression';

export const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB hard browser cap
export const WARN_IMAGE_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB auto-optimization notice
export const MIN_RECOMMENDED_RESOLUTION = 400; // px
export const OPTIMAL_RESOLUTION = 800; // px

export type ImageValidationSeverity = 'valid' | 'warning' | 'error';

export type WebpCompressionPresetId = 'compact' | 'standard' | 'hd';

export interface WebpCompressionPreset {
  id: WebpCompressionPresetId;
  label: string;
  maxDimension: number;
  targetMaxBytes: number;
  initialQuality: number;
}

export const WEBP_COMPRESSION_PRESETS: Record<
  WebpCompressionPresetId,
  WebpCompressionPreset
> = {
  compact: {
    id: 'compact',
    label: 'Ultra liviano (720 px · máx. ~140 KB)',
    maxDimension: 720,
    targetMaxBytes: 140 * 1024,
    initialQuality: 0.8,
  },
  standard: {
    id: 'standard',
    label: 'Estándar WebP (900 px · máx. ~210 KB)',
    maxDimension: 900,
    targetMaxBytes: 210 * 1024,
    initialQuality: 0.84,
  },
  hd: {
    id: 'hd',
    label: 'Alta nitidez (1280 px · máx. ~280 KB)',
    maxDimension: 1280,
    targetMaxBytes: 280 * 1024,
    initialQuality: 0.86,
  },
};

export interface WebpCompressionOptions {
  maxDimension?: number;
  initialQuality?: number;
  minQuality?: number;
  targetMaxBytes?: number;
}

export interface WebpCompressionResult {
  dataUrl: string;
  width: number;
  height: number;
  outputWidth: number;
  outputHeight: number;
  originalBytes: number;
  compressedBytes: number;
  format: 'webp' | 'jpeg' | 'svg';
  savingsPct: number;
}

export interface StagedImageValidation {
  id: string;
  name: string;
  previewUrl: string;
  compressedDataUrl?: string;
  originalBytes: number;
  compressedBytes?: number;
  width: number;
  height: number;
  outputWidth?: number;
  outputHeight?: number;
  mimeType: string;
  outputFormat?: 'webp' | 'jpeg' | 'svg';
  savingsPct?: number;
  severity: ImageValidationSeverity;
  messages: string[];
}

export function isSupportedImageFile(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  return /\.(jpe?g|png|webp|gif|bmp|avif|svg|heic|heif)$/i.test(file.name);
}

export function formatFileBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function estimateDataUrlBytes(src: string): number | null {
  if (!src || !src.startsWith('data:')) return null;
  const commaIdx = src.indexOf(',');
  if (commaIdx < 0) return null;
  const meta = src.slice(0, commaIdx);
  const data = src.slice(commaIdx + 1);
  if (meta.includes(';base64')) {
    const padding = data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0;
    return Math.max(0, Math.floor((data.length * 3) / 4) - padding);
  }
  return new Blob([decodeURIComponent(data)]).size;
}

/**
 * Compresor WebP adaptativo en cliente (delega al servicio Canvas imageCompression.ts):
 * - Redimensiona proporcionalmente sin agrandar imágenes pequeñas
 * - Codifica en formato image/webp con calidad adaptativa para no superar targetMaxBytes
 * - Preserva SVG intactos y hace fallback seguro a JPEG solo si el navegador no soporta WebP
 */
export async function compressImageToWebp(
  file: File,
  options?: WebpCompressionOptions
): Promise<WebpCompressionResult> {
  const result = await compressImageFile(file, {
    maxDimension: options?.maxDimension ?? 900,
    initialQuality: options?.initialQuality ?? 0.84,
    minQuality: options?.minQuality ?? 0.62,
    targetMaxBytes: options?.targetMaxBytes ?? 210 * 1024,
  });

  return {
    dataUrl: result.dataUrl,
    width: result.width,
    height: result.height,
    outputWidth: result.outputWidth,
    outputHeight: result.outputHeight,
    originalBytes: result.originalBytes,
    compressedBytes: result.compressedBytes,
    format: result.format,
    savingsPct: result.savingsPct,
  };
}

export async function compressImageFileWithMeta(
  file: File,
  options?: WebpCompressionOptions
): Promise<{
  dataUrl: string;
  width: number;
  height: number;
  outputWidth: number;
  outputHeight: number;
  compressedBytes: number;
  format: 'webp' | 'jpeg' | 'svg';
  savingsPct: number;
}> {
  const res = await compressImageToWebp(file, options);
  return {
    dataUrl: res.dataUrl,
    width: res.width,
    height: res.height,
    outputWidth: res.outputWidth,
    outputHeight: res.outputHeight,
    compressedBytes: res.compressedBytes,
    format: res.format,
    savingsPct: res.savingsPct,
  };
}

export async function inspectAndStageImageFile(
  file: File,
  index = 0,
  presetId: WebpCompressionPresetId = 'standard'
): Promise<StagedImageValidation> {
  const id = `staged-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`;
  const baseName = file.name.replace(/\.[^.]+$/, '') || `Imagen ${index + 1}`;
  const messages: string[] = [];
  const preset = WEBP_COMPRESSION_PRESETS[presetId] || WEBP_COMPRESSION_PRESETS.standard;

  if (!isSupportedImageFile(file)) {
    return {
      id,
      name: baseName,
      previewUrl: '',
      originalBytes: file.size,
      width: 0,
      height: 0,
      mimeType: file.type || 'desconocido',
      severity: 'error',
      messages: ['Formato no compatible. Usá JPG, PNG, WebP o SVG.'],
    };
  }

  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return {
      id,
      name: baseName,
      previewUrl: '',
      originalBytes: file.size,
      width: 0,
      height: 0,
      mimeType: file.type || 'image',
      severity: 'error',
      messages: [
        `Supera el límite máximo de 10 MB (${formatFileBytes(file.size)}). Comprimí el archivo antes de subirlo.`,
      ],
    };
  }

  const previewUrl = URL.createObjectURL(file);

  try {
    const meta = await compressImageFileWithMeta(file, {
      maxDimension: preset.maxDimension,
      targetMaxBytes: preset.targetMaxBytes,
      initialQuality: preset.initialQuality,
    });
    let severity: ImageValidationSeverity = 'valid';

    if (file.size > WARN_IMAGE_UPLOAD_BYTES) {
      severity = 'warning';
      messages.push(
        `Archivo pesado (${formatFileBytes(file.size)}): convertido a ${meta.format.toUpperCase()} (${formatFileBytes(meta.compressedBytes)}${
          meta.savingsPct > 0 ? ` · -${meta.savingsPct}%` : ''
        }).`
      );
    }

    if (
      meta.width > 0 &&
      meta.height > 0 &&
      (meta.width < MIN_RECOMMENDED_RESOLUTION || meta.height < MIN_RECOMMENDED_RESOLUTION)
    ) {
      severity = 'warning';
      messages.push(
        `Resolución baja (${meta.width}×${meta.height} px). Se recomienda al menos ${MIN_RECOMMENDED_RESOLUTION}×${MIN_RECOMMENDED_RESOLUTION} px para evitar pixelado.`
      );
    }

    if (messages.length === 0) {
      const formatTag =
        meta.format === 'svg'
          ? 'SVG vectorial'
          : meta.savingsPct > 0
            ? `${meta.format.toUpperCase()} automático (-${meta.savingsPct}% de peso)`
            : `${meta.format.toUpperCase()} listo`;
      const qualityNote =
        meta.width >= OPTIMAL_RESOLUTION && meta.height >= OPTIMAL_RESOLUTION
          ? `${formatTag} · Alta resolución (${meta.outputWidth}×${meta.outputHeight} px)`
          : `${formatTag} · Apta para tienda y nube`;
      messages.push(qualityNote);
    }

    return {
      id,
      name: baseName,
      previewUrl,
      compressedDataUrl: meta.dataUrl,
      originalBytes: file.size,
      compressedBytes: meta.compressedBytes,
      width: meta.width,
      height: meta.height,
      outputWidth: meta.outputWidth,
      outputHeight: meta.outputHeight,
      mimeType: file.type || 'image/*',
      outputFormat: meta.format,
      savingsPct: meta.savingsPct,
      severity,
      messages,
    };
  } catch {
    URL.revokeObjectURL(previewUrl);
    return {
      id,
      name: baseName,
      previewUrl: '',
      originalBytes: file.size,
      width: 0,
      height: 0,
      mimeType: file.type || 'image',
      severity: 'error',
      messages: ['No se pudo decodificar la imagen. Probá con JPG, PNG o WebP.'],
    };
  }
}
