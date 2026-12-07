import { app, auth } from '../firebase';
import {
  MAX_CLOUD_VIDEO_BYTES,
  VideoFileMetadata,
  VideoUploadStorageResult,
  formatVideoBytes,
  formatVideoDuration,
  inspectVideoFileMetadata,
  isSupportedVideoFile,
  readVideoFileForStorage,
} from '../utils/video';
import { compressImageFile } from './imageCompression';

export type MediaUploadFolder =
  | 'products'
  | 'hero-banners'
  | 'promo-banners'
  | 'category-banners'
  | 'card-backgrounds';

export type CloudVideoSourceKind =
  | 'firebase-storage'
  | 'local-dataurl'
  | 'session-blob'
  | 'error';

export interface CloudVideoUploadResult extends VideoUploadStorageResult {
  source: CloudVideoSourceKind;
  storagePath?: string;
  metadata?: VideoFileMetadata;
}

export interface UploadVideoOptions {
  folder: MediaUploadFolder;
  onProgress?: (percent: number) => void;
}

export interface CardDesignUploadResult {
  ok: boolean;
  url?: string;
  source: 'firebase-storage' | 'hd-webp' | 'error';
  width: number;
  height: number;
  resolutionLabel: string;
  detectedTone: 'light' | 'dark';
  designName: string;
  message: string;
}

const STALL_TIMEOUT_MS = 14000;
const MAX_HD_DESIGN_BYTES = 15 * 1024 * 1024;

function sanitizeFileSegment(name: string): string {
  const base = name
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return base || 'media';
}

function getFileExtension(file: File, fallback = 'mp4'): string {
  const byName = file.name.match(/\.([a-z0-9]{2,5})$/i)?.[1]?.toLowerCase();
  if (byName) return byName;
  if (file.type === 'video/webm') return 'webm';
  if (file.type === 'video/quicktime') return 'mov';
  if (file.type === 'video/ogg') return 'ogv';
  if (file.type === 'image/png') return 'png';
  if (file.type === 'image/webp') return 'webp';
  if (file.type === 'image/avif') return 'avif';
  if (file.type === 'image/jpeg' || file.type === 'image/jpg') return 'jpg';
  if (file.type === 'image/svg+xml') return 'svg';
  return fallback;
}

async function inspectImageDimensionsAndTone(file: File): Promise<{
  width: number;
  height: number;
  detectedTone: 'light' | 'dark';
}> {
  if (typeof document === 'undefined') {
    return { width: 0, height: 0, detectedTone: 'light' };
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    return await new Promise((resolve) => {
      const img = new Image();
      img.onerror = () => resolve({ width: 0, height: 0, detectedTone: 'light' });
      img.onload = () => {
        const width = img.naturalWidth || img.width || 0;
        const height = img.naturalHeight || img.height || 0;
        let detectedTone: 'light' | 'dark' = 'light';
        try {
          const canvas = document.createElement('canvas');
          const size = 24;
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(img, 0, 0, size, size);
            const { data } = ctx.getImageData(0, 0, size, size);
            let sum = 0;
            let count = 0;
            for (let i = 0; i < data.length; i += 4) {
              const alpha = data[i + 3] / 255;
              const r = data[i] * alpha + 255 * (1 - alpha);
              const g = data[i + 1] * alpha + 255 * (1 - alpha);
              const b = data[i + 2] * alpha + 255 * (1 - alpha);
              sum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
              count++;
            }
            const avg = count > 0 ? sum / count : 200;
            detectedTone = avg < 138 ? 'dark' : 'light';
          }
        } catch {
          detectedTone = 'light';
        }
        resolve({ width, height, detectedTone });
      };
      img.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadImageToFirebaseStorage(
  file: File,
  { folder, onProgress }: UploadVideoOptions
): Promise<{ url: string; storagePath: string }> {
  const { getStorage, getDownloadURL, ref, uploadBytesResumable } = await import(
    'firebase/storage'
  );
  const storage = getStorage(app);

  return new Promise((resolve, reject) => {
    const ext = getFileExtension(file, 'webp');
    const safeName = sanitizeFileSegment(file.name);
    const randomSuffix = Math.random().toString(36).slice(2, 7);
    const storagePath = `public-media/${folder}/${Date.now()}-${safeName}-${randomSuffix}.${ext}`;
    const storageRef = ref(storage, storagePath);

    onProgress?.(5);

    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type || 'image/webp',
      cacheControl: 'public, max-age=31536000',
    });

    let lastTransferred = -1;
    let settled = false;
    let stallTimer: number | null = null;

    const clearStallTimer = () => {
      if (stallTimer !== null) {
        window.clearTimeout(stallTimer);
        stallTimer = null;
      }
    };

    const resetStallTimer = () => {
      clearStallTimer();
      stallTimer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        try {
          task.cancel();
        } catch {}
        reject(new Error('storage/upload-stalled'));
      }, STALL_TIMEOUT_MS);
    };

    resetStallTimer();

    task.on(
      'state_changed',
      (snapshot) => {
        if (settled) return;
        if (snapshot.bytesTransferred > lastTransferred) {
          lastTransferred = snapshot.bytesTransferred;
          resetStallTimer();
        }
        const total = Math.max(1, snapshot.totalBytes || file.size || 1);
        const pct = Math.min(99, Math.max(5, Math.round((snapshot.bytesTransferred / total) * 100)));
        onProgress?.(pct);
      },
      (error) => {
        if (settled) return;
        settled = true;
        clearStallTimer();
        reject(error);
      },
      async () => {
        if (settled) return;
        settled = true;
        clearStallTimer();
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          onProgress?.(100);
          resolve({ url, storagePath });
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export async function uploadCardBackgroundDesign(
  file: File,
  onProgress?: (percent: number) => void
): Promise<CardDesignUploadResult> {
  const isImage =
    file.type.startsWith('image/') ||
    /\.(jpe?g|png|webp|avif|gif|svg)$/i.test(file.name);

  if (!isImage) {
    return {
      ok: false,
      source: 'error',
      width: 0,
      height: 0,
      resolutionLabel: '',
      detectedTone: 'light',
      designName: file.name,
      message: 'Formato no válido. Subí una imagen JPG, PNG, WebP o AVIF de alta resolución.',
    };
  }

  if (file.size > MAX_HD_DESIGN_BYTES) {
    return {
      ok: false,
      source: 'error',
      width: 0,
      height: 0,
      resolutionLabel: '',
      detectedTone: 'light',
      designName: file.name,
      message: 'El diseño supera el máximo de 15 MB por archivo.',
    };
  }

  const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 80) || 'Diseño personalizado';
  const meta = await inspectImageDimensionsAndTone(file);
  const resTag =
    meta.width > 0 && meta.height > 0 ? `${meta.width}×${meta.height} px · HD` : 'Alta definición';

  // Intentar subir el archivo original sin pérdida de resolución a Firebase Storage
  if (auth.currentUser) {
    try {
      const uploaded = await uploadImageToFirebaseStorage(file, {
        folder: 'card-backgrounds',
        onProgress,
      });
      return {
        ok: true,
        url: uploaded.url,
        source: 'firebase-storage',
        width: meta.width,
        height: meta.height,
        resolutionLabel: resTag,
        detectedTone: meta.detectedTone,
        designName: cleanName,
        message: `Diseño cargado en alta definición (${resTag})`,
      };
    } catch (err) {
      console.warn(
        '[mediaStorage] Fallback a WebP HD local por error al subir diseño a Storage:',
        err
      );
    }
  }

  onProgress?.(45);
  try {
    const compressed = await compressImageFile(file, 'card-bg-hd');
    onProgress?.(100);
    const outW = compressed.outputWidth || meta.width;
    const outH = compressed.outputHeight || meta.height;
    const label = outW > 0 && outH > 0 ? `${outW}×${outH} px · WebP HD` : 'WebP Alta Definición';
    return {
      ok: true,
      url: compressed.dataUrl,
      source: 'hd-webp',
      width: outW,
      height: outH,
      resolutionLabel: label,
      detectedTone: meta.detectedTone,
      designName: cleanName,
      message: `Diseño optimizado en WebP HD (${label})`,
    };
  } catch (err) {
    return {
      ok: false,
      source: 'error',
      width: meta.width,
      height: meta.height,
      resolutionLabel: resTag,
      detectedTone: meta.detectedTone,
      designName: cleanName,
      message:
        err instanceof Error
          ? err.message
          : 'No se pudo procesar la imagen del diseño personalizado.',
    };
  }
}

export async function uploadVideoToFirebaseStorage(
  file: File,
  { folder, onProgress }: UploadVideoOptions
): Promise<{ url: string; storagePath: string }> {
  const { getStorage, getDownloadURL, ref, uploadBytesResumable } = await import(
    'firebase/storage'
  );
  const storage = getStorage(app);

  return new Promise((resolve, reject) => {
    const ext = getFileExtension(file);
    const safeName = sanitizeFileSegment(file.name);
    const randomSuffix = Math.random().toString(36).slice(2, 7);
    const storagePath = `public-media/${folder}/${Date.now()}-${safeName}-${randomSuffix}.${ext}`;
    const storageRef = ref(storage, storagePath);

    onProgress?.(1);

    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type || 'video/mp4',
      cacheControl: 'public, max-age=31536000',
    });

    let lastTransferred = -1;
    let settled = false;
    let stallTimer: number | null = null;

    const clearStallTimer = () => {
      if (stallTimer !== null) {
        window.clearTimeout(stallTimer);
        stallTimer = null;
      }
    };

    const resetStallTimer = () => {
      clearStallTimer();
      stallTimer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        try {
          task.cancel();
        } catch {}
        reject(new Error('storage/upload-stalled'));
      }, STALL_TIMEOUT_MS);
    };

    resetStallTimer();

    task.on(
      'state_changed',
      (snapshot) => {
        if (settled) return;
        if (snapshot.bytesTransferred > lastTransferred) {
          lastTransferred = snapshot.bytesTransferred;
          resetStallTimer();
        }
        const total = Math.max(1, snapshot.totalBytes || file.size || 1);
        const pct = Math.min(99, Math.max(1, Math.round((snapshot.bytesTransferred / total) * 100)));
        onProgress?.(pct);
      },
      (error) => {
        if (settled) return;
        settled = true;
        clearStallTimer();
        reject(error);
      },
      async () => {
        if (settled) return;
        settled = true;
        clearStallTimer();
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          onProgress?.(100);
          resolve({ url, storagePath });
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

function buildMetadataSummary(meta?: VideoFileMetadata): string {
  if (!meta) return '';
  const parts: string[] = [];
  if (meta.width && meta.height) {
    parts.push(`${meta.width}×${meta.height} px`);
  }
  const dur = formatVideoDuration(meta.durationSeconds);
  if (dur) parts.push(dur);
  parts.push(formatVideoBytes(meta.sizeBytes));
  return parts.join(' · ');
}

export async function uploadVideoWithSmartFallback(
  file: File,
  { folder, onProgress }: UploadVideoOptions
): Promise<CloudVideoUploadResult> {
  if (!isSupportedVideoFile(file)) {
    return {
      ok: false,
      persisted: false,
      source: 'error',
      message: `Formato de video no compatible: "${file.name}". Usá MP4, WebM o MOV.`,
    };
  }

  if (file.size > MAX_CLOUD_VIDEO_BYTES) {
    return {
      ok: false,
      persisted: false,
      source: 'error',
      message: `El video pesa ${formatVideoBytes(file.size)} y supera el máximo permitido de 50 MB.`,
    };
  }

  const metadata = await inspectVideoFileMetadata(file).catch(() => ({
    sizeBytes: file.size,
  }));
  const metaSummary = buildMetadataSummary(metadata);

  if (auth.currentUser) {
    try {
      const uploaded = await uploadVideoToFirebaseStorage(file, {
        folder,
        onProgress,
      });
      return {
        ok: true,
        url: uploaded.url,
        persisted: true,
        source: 'firebase-storage',
        storagePath: uploaded.storagePath,
        metadata,
        message: `Video subido a la nube (${metaSummary})`,
      };
    } catch (err) {
      console.warn(
        '[mediaStorage] Fallback a almacenamiento local por error en Firebase Storage:',
        err
      );
      onProgress?.(100);
    }
  }

  const localRes = await readVideoFileForStorage(file);
  if (!localRes.ok || !localRes.url) {
    return {
      ...localRes,
      source: 'error',
      metadata,
    };
  }

  const isLocalDataUrl = localRes.url.startsWith('data:video/');
  return {
    ok: true,
    url: localRes.url,
    persisted: localRes.persisted,
    source: isLocalDataUrl ? 'local-dataurl' : 'session-blob',
    metadata,
    message: isLocalDataUrl
      ? `Video guardado localmente (${metaSummary}). Activá Firebase Storage para subir archivos de hasta 50 MB en la nube.`
      : localRes.message,
  };
}
