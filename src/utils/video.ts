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

export function isCloudinaryVideoUrl(rawUrl?: string): boolean {
  const clean = (rawUrl || '').trim().toLowerCase();
  if (!clean) return false;
  return (
    clean.includes('res.cloudinary.com/') &&
    (clean.includes('/video/upload/') ||
      clean.includes('/video/fetch/') ||
      clean.includes('/video/authenticated/'))
  ) || (
    clean.includes('player.cloudinary.com/embed') &&
    clean.includes('cloud_name=') &&
    clean.includes('public_id=')
  );
}

export interface CloudinaryVideoTransformOptions {
  /** Relación de aspecto objetivo (ej. "16:9", "16/9", "21:9", "3:4") */
  aspectRatio?: string;
  /** Modo de recorte de Cloudinary (por defecto 'fill' -> c_fill cuando hay aspectRatio) */
  crop?: 'fill' | 'lfill' | 'fit' | 'scale';
  /** Gravedad del recorte automático (por defecto 'auto' -> g_auto) */
  gravity?: string;
  /** Ancho máximo opcional en píxeles (ej. 720 móvil, 1280 tablet, 1600 desktop) */
  width?: number;
}

export function formatCloudinaryAspectRatio(aspectRatio?: string): string | undefined {
  const clean = (aspectRatio || '').trim().replace(/\s+/g, '').replace('/', ':');
  if (!clean) return undefined;
  if (/^\d+(?:\.\d+)?:\d+(?:\.\d+)?$/.test(clean) || /^\d+(?:\.\d+)?$/.test(clean)) {
    return clean;
  }
  return undefined;
}

const CLOUDINARY_TRANSFORM_TOKEN_RE =
  /^(?:f_|vc_|q_|w_|h_|c_|ar_|g_|so_|eo_|du_|ac_|e_|l_|t_|dpr_|b_)/i;

function isCloudinaryTransformSegment(segment: string, totalSegments: number): boolean {
  if (!segment || /^v\d+$/i.test(segment)) return false;
  if (totalSegments <= 1) return false;
  if (segment.includes(',')) return true;
  return CLOUDINARY_TRANSFORM_TOKEN_RE.test(segment);
}

function mergeCloudinaryTokens(
  existingSegment: string | null,
  desiredTokens: string[],
  replacedPrefixes: RegExp
): string {
  const preserved = existingSegment
    ? existingSegment
        .split(',')
        .map((t) => t.trim())
        .filter((t) => Boolean(t) && !replacedPrefixes.test(t))
    : [];
  const merged = [...desiredTokens];
  for (const token of preserved) {
    if (!merged.includes(token)) {
      merged.push(token);
    }
  }
  return merged.join(',');
}

function isSignedOrStreamingCloudinaryUrl(url: string): boolean {
  if (/\/s--[^/]+--\//i.test(url)) return true;
  if (/\.m3u8(?:\?|#|$)/i.test(url)) return true;
  return false;
}

/**
 * Normaliza enlaces de video de Cloudinary (incluso links compartidos sin extensión .mp4
 * o enlaces del reproductor embed de Cloudinary) y aplica parámetros dinámicos como
 * c_fill y ar_<proporción> para entregar el video recortado a medida sin deformaciones.
 */
export function normalizeCloudinaryVideoUrl(
  rawUrl?: string,
  options?: CloudinaryVideoTransformOptions
): string {
  const url = (rawUrl || '').trim();
  if (!url) return '';

  const clAspect = formatCloudinaryAspectRatio(options?.aspectRatio);
  const cropMode = options?.crop || 'fill';
  const gravity = (options?.gravity || 'center').trim();
  const targetWidth =
    typeof options?.width === 'number' && Number.isFinite(options.width) && options.width > 0
      ? Math.round(options.width)
      : undefined;

  const buildTransformSegments = (existingSegment: string | null): string => {
    const useAutoGravity =
      Boolean(clAspect) &&
      (cropMode === 'fill' || cropMode === 'lfill') &&
      gravity === 'auto';

    const cropTokens: string[] = [];
    if (clAspect) {
      cropTokens.push(`c_${cropMode}`, `ar_${clAspect}`);
      if (cropMode === 'fill' || cropMode === 'lfill') {
        cropTokens.push(useAutoGravity ? 'g_auto' : `g_${gravity || 'center'}`);
      }
    }
    if (targetWidth) {
      cropTokens.push(`w_${targetWidth}`);
    }

    const deliveryTokens = ['f_mp4', 'q_auto'];
    const replacedPrefixes =
      clAspect || targetWidth
        ? /^(?:c_|ar_|g_|w_|h_|f_|vc_|q_)/i
        : /^(?:f_|vc_|q_)/i;

    if (useAutoGravity) {
      // Cloudinary exige que g_auto en video esté en su propio componente separado por "/"
      const extraPreserved = existingSegment
        ? existingSegment
            .split(',')
            .map((t) => t.trim())
            .filter((t) => Boolean(t) && !replacedPrefixes.test(t))
        : [];
      const secondComponent = [...deliveryTokens, ...extraPreserved].join(',');
      return `${cropTokens.join(',')}/${secondComponent}`;
    }

    return mergeCloudinaryTokens(
      existingSegment,
      [...cropTokens, ...deliveryTokens],
      replacedPrefixes
    );
  };

  // Handle player.cloudinary.com/embed/?cloud_name=...&public_id=...
  if (/player\.cloudinary\.com\/embed/i.test(url)) {
    try {
      const parsed = new URL(url);
      const cloudName = parsed.searchParams.get('cloud_name')?.trim();
      const publicId = parsed.searchParams.get('public_id')?.trim();
      if (cloudName && publicId) {
        const cleanPublicId = publicId
          .replace(/^\/+/, '')
          .replace(/\.(mp4|webm|mov|m4v|ogg)$/i, '');
        const transformStr = buildTransformSegments(null);
        return `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/video/upload/${transformStr}/${cleanPublicId}.mp4`;
      }
    } catch {
      return url;
    }
  }

  // Handle res.cloudinary.com/<cloud>/video/(upload|fetch|authenticated)/...
  if (/res\.cloudinary\.com\/[^/]+\/video\/(?:upload|fetch|authenticated)\//i.test(url)) {
    const httpsUrl = url.replace(/^http:\/\//i, 'https://');
    if (isSignedOrStreamingCloudinaryUrl(httpsUrl)) {
      return httpsUrl;
    }

    const [withoutHash, hashPart] = httpsUrl.split('#');
    const [pathOnly, queryPart] = withoutHash.split('?');

    const uploadMatch = pathOnly.match(
      /^(https:\/\/res\.cloudinary\.com\/[^/]+\/video\/(?:upload|fetch|authenticated)\/)(.+)$/i
    );
    if (!uploadMatch) return httpsUrl;

    const prefix = uploadMatch[1];
    const rest = uploadMatch[2];
    const segments = rest.split('/').filter(Boolean);
    if (segments.length === 0) return httpsUrl;

    let firstAssetIdx = 0;
    const collectedTransformTokens: string[] = [];
    while (
      firstAssetIdx < segments.length - 1 &&
      isCloudinaryTransformSegment(segments[firstAssetIdx], segments.length - firstAssetIdx)
    ) {
      collectedTransformTokens.push(segments[firstAssetIdx]);
      firstAssetIdx += 1;
    }

    const existingTransformSeg =
      collectedTransformTokens.length > 0 ? collectedTransformTokens.join(',') : null;
    const assetSegments = segments.slice(firstAssetIdx);
    if (assetSegments.length === 0) return httpsUrl;

    const transformSeg = buildTransformSegments(existingTransformSeg);

    const lastIdx = assetSegments.length - 1;
    const lastSeg = assetSegments[lastIdx];
    if (!/\.(mp4|webm|mov|m4v|ogg)$/i.test(lastSeg)) {
      assetSegments[lastIdx] = `${lastSeg}.mp4`;
    } else if (/\.(mov|m4v|ogg)$/i.test(lastSeg)) {
      assetSegments[lastIdx] = lastSeg.replace(/\.(mov|m4v|ogg)$/i, '.mp4');
    }

    const querySuffix = queryPart ? `?${queryPart}` : '';
    const hashSuffix = hashPart ? `#${hashPart}` : '';
    return `${prefix}${transformSeg}/${assetSegments.join('/')}${querySuffix}${hashSuffix}`;
  }

  return url;
}

/**
 * Genera automáticamente un fotograma póster (.jpg) para videos alojados en Cloudinary
 * respetando la misma relación de aspecto y recorte c_fill configurado para el banner.
 */
export function buildCloudinaryPosterUrl(
  rawUrl?: string,
  options?: CloudinaryVideoTransformOptions
): string | undefined {
  const cleanRaw = (rawUrl || '').trim();
  if (!cleanRaw || isSignedOrStreamingCloudinaryUrl(cleanRaw)) return undefined;

  const normalized = normalizeCloudinaryVideoUrl(cleanRaw, options);
  if (!normalized || !isCloudinaryVideoUrl(normalized)) return undefined;
  const match = normalized.match(
    /^(https:\/\/res\.cloudinary\.com\/[^/]+\/video\/(?:upload|fetch|authenticated)\/)(.+)$/i
  );
  if (!match) return undefined;
  const prefix = match[1];
  const rest = match[2].split('?')[0].split('#')[0];
  const parts = rest.split('/').filter(Boolean);
  if (parts.length === 0) return undefined;

  let firstAssetIdx = 0;
  const collectedTransforms: string[] = [];
  while (
    firstAssetIdx < parts.length - 1 &&
    isCloudinaryTransformSegment(parts[firstAssetIdx], parts.length - firstAssetIdx)
  ) {
    collectedTransforms.push(parts[firstAssetIdx]);
    firstAssetIdx += 1;
  }

  const existingTransform =
    collectedTransforms.length > 0 ? collectedTransforms.join(',') : null;
  const assetParts = parts.slice(firstAssetIdx);
  const baseAsset = assetParts.join('/').replace(/\.(mp4|webm|mov|m4v|ogg)$/i, '');
  if (!baseAsset) return undefined;

  const clAspect = formatCloudinaryAspectRatio(options?.aspectRatio);
  const cropMode = options?.crop || 'fill';
  const gravity =
    options?.gravity && options.gravity.trim() !== 'auto'
      ? options.gravity.trim()
      : 'center';
  const targetWidth =
    typeof options?.width === 'number' && Number.isFinite(options.width) && options.width > 0
      ? Math.round(options.width)
      : undefined;

  const posterTokens: string[] = ['so_0'];
  if (clAspect) {
    posterTokens.push(`c_${cropMode}`, `ar_${clAspect}`);
    if (cropMode === 'fill' || cropMode === 'lfill') {
      posterTokens.push(`g_${gravity}`);
    }
  }
  if (targetWidth) {
    posterTokens.push(`w_${targetWidth}`);
  }
  posterTokens.push('f_jpg', 'q_auto');

  const finalTransform = mergeCloudinaryTokens(
    existingTransform,
    posterTokens,
    /^(?:so_|c_|ar_|g_|w_|h_|f_|vc_|q_)/i
  );

  return `${prefix}${finalTransform}/${baseAsset}.jpg`;
}

export function isLikelyBannerVideoUrl(rawUrl?: string): boolean {
  const clean = (rawUrl || '').trim().toLowerCase();
  if (!clean) return false;
  if (clean.startsWith('data:video/') || clean.startsWith('blob:')) return true;
  if (isCloudinaryVideoUrl(clean)) return true;
  if (/\.(mp4|webm|ogg|mov|m4v)(\?|#|$)/i.test(clean)) return true;
  if (isFirebaseStorageUrl(clean) && (clean.includes('video') || clean.includes('.mp4') || clean.includes('.webm'))) {
    return true;
  }
  if (
    clean.includes('youtube.com/watch') ||
    clean.includes('youtube.com/shorts') ||
    clean.includes('youtube.com/embed') ||
    clean.includes('youtube.com/live') ||
    clean.includes('youtu.be/') ||
    clean.includes('vimeo.com/')
  ) {
    return true;
  }
  return false;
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

  return { type: 'video', src: normalizeCloudinaryVideoUrl(url) };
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
        'Video cargado para esta sesión (archivos > 3.5 MB usan enlace temporal; habilitá Firebase Storage o usá una URL MP4/Cloudinary/YouTube).',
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
