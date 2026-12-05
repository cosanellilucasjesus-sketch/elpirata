export type ParsedProductVideoSource =
  | { type: 'iframe'; src: string }
  | { type: 'video'; src: string }
  | null;

export const MAX_PERSISTED_VIDEO_BYTES = 3.5 * 1024 * 1024;
export const MAX_CLOUD_VIDEO_BYTES = 50 * 1024 * 1024;

export interface VideoFileMetadata {
  sizeBytes: number;
  width?: number;
  height?: number;
  durationSeconds?: number;
}

export function formatVideoBytes(bytes?: number | null): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) {
    return '0 KB';
  }
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatVideoDuration(seconds?: number | null): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) {
    return '';
  }
  const rounded = Math.round(seconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function inspectVideoFileMetadata(file: File): Promise<VideoFileMetadata> {
  const base: VideoFileMetadata = { sizeBytes: file.size };
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return Promise.resolve(base);
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    let settled = false;
    const finish = (meta: VideoFileMetadata) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.onloadedmetadata = null;
      video.onerror = null;
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(objectUrl);
      resolve(meta);
    };

    const timer = window.setTimeout(() => finish(base), 3000);

    video.onloadedmetadata = () => {
      finish({
        sizeBytes: file.size,
        width: video.videoWidth || undefined,
        height: video.videoHeight || undefined,
        durationSeconds:
          Number.isFinite(video.duration) && video.duration > 0
            ? video.duration
            : undefined,
      });
    };

    video.onerror = () => finish(base);
    video.src = objectUrl;
  });
}

export function isSupportedVideoFile(file: File): boolean {
  if (file.type && file.type.startsWith('video/')) return true;
  return /\.(mp4|webm|ogg|mov|m4v)$/i.test(file.name);
}

export function isFirebaseStorageUrl(rawUrl?: string): boolean {
  const clean = (rawUrl || '').trim();
  return (
    clean.includes('firebasestorage.googleapis.com/') ||
    clean.includes('.firebasestorage.app/')
  );
}

export function parseProductVideoSource(rawUrl?: string): ParsedProductVideoSource {
  const url = (rawUrl || '').trim();
  if (!url) return null;

  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch?.[1]) {
    return {
      type: 'iframe',
      src: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0&modestbranding=1&playsinline=1`,
    };
  }

  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch?.[1]) {
    return {
      type: 'iframe',
      src: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
    };
  }

  return { type: 'video', src: url };
}

export interface VideoUploadStorageResult {
  ok: boolean;
  url?: string;
  persisted: boolean;
  message: string;
}

export function readVideoFileForStorage(
  file: File
): Promise<VideoUploadStorageResult> {
  if (!isSupportedVideoFile(file)) {
    return Promise.resolve({
      ok: false,
      persisted: false,
      message: `Formato de video no compatible: "${file.name}". Usá MP4, WebM o MOV.`,
    });
  }

  if (file.size > MAX_PERSISTED_VIDEO_BYTES) {
    const objectUrl = URL.createObjectURL(file);
    return Promise.resolve({
      ok: true,
      url: objectUrl,
      persisted: false,
      message:
        'Video cargado para esta sesión (archivos > 3.5 MB usan enlace temporal; habilitá Firebase Storage o usá una URL MP4/YouTube).',
    });
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => {
      resolve({
        ok: false,
        persisted: false,
        message: 'No se pudo leer el archivo de video.',
      });
    };
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (dataUrl) {
        resolve({
          ok: true,
          url: dataUrl,
          persisted: true,
          message: 'Video guardado correctamente en el almacenamiento local.',
        });
      } else {
        resolve({
          ok: false,
          persisted: false,
          message: 'El archivo de video está vacío.',
        });
      }
    };
    reader.readAsDataURL(file);
  });
}
