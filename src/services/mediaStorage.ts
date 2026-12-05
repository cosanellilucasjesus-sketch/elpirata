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

export type MediaUploadFolder =
  | 'products'
  | 'hero-banners'
  | 'promo-banners'
  | 'category-banners';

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

const STALL_TIMEOUT_MS = 14000;

function sanitizeFileSegment(name: string): string {
  const base = name
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return base || 'video';
}

function getFileExtension(file: File): string {
  const byName = file.name.match(/\.([a-z0-9]{2,5})$/i)?.[1]?.toLowerCase();
  if (byName) return byName;
  if (file.type === 'video/webm') return 'webm';
  if (file.type === 'video/quicktime') return 'mov';
  if (file.type === 'video/ogg') return 'ogv';
  return 'mp4';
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
