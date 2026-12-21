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

export function isCloudinaryImageUrl(rawUrl?: string): boolean {
  const clean = (rawUrl || '').trim().toLowerCase();
  if (!clean) return false;
  return (
    clean.includes('res.cloudinary.com/') &&
    (clean.includes('/image/upload/') ||
      clean.includes('/image/fetch/') ||
      clean.includes('/image/authenticated/'))
  );
}

export function isCloudinaryUrl(rawUrl?: string): boolean {
  return isCloudinaryVideoUrl(rawUrl) || isCloudinaryImageUrl(rawUrl);
}

export type CloudinaryBannerCropMode =
  | 'fill'
  | 'lfill'
  | 'fit'
  | 'scale'
  | 'crop'
  | 'thumb';

export type CloudinaryBannerGravity =
  | 'auto'
  | 'center'
  | 'north'
  | 'south'
  | 'east'
  | 'west'
  | 'face';

export type CloudinaryBannerQuality =
  | 'auto'
  | 'auto:best'
  | 'auto:good'
  | 'auto:eco'
  | 'auto:low';

export type CloudinaryBannerFormat =
  | 'auto'
  | 'mp4'
  | 'webm'
  | 'webp'
  | 'avif'
  | 'jpg'
  | 'png';

export type CloudinaryManualDimensionsMode = 'auto' | 'adaptive' | 'fixed';

export interface BannerCloudinaryVideoConfig {
  /** Relación de aspecto escritorio/general para recorte Cloudinary (ej. "auto", "16/9", "21/9", "4/3", "1/1") */
  aspectRatio?: string;
  /** Relación de aspecto dedicada para móvil (< 640px) */
  mobileAspectRatio?: string;
  /** Modo de recorte Cloudinary (c_fill, c_lfill, c_fit, c_scale, c_crop, c_thumb) */
  crop?: CloudinaryBannerCropMode;
  /** Enfoque del recorte (g_auto, g_center, g_face, g_north, g_south, g_east, g_west) */
  gravity?: CloudinaryBannerGravity;
  /** Calidad automática o calibrada en Cloudinary */
  quality?: CloudinaryBannerQuality;
  /** Formato de entrega (f_auto, f_mp4, f_webm, f_webp, f_avif, f_jpg, f_png) */
  format?: CloudinaryBannerFormat;
  /** Modo de dimensiones manuales en píxeles (auto = estándar, adaptive = manual y adaptable, fixed = exacto en px) */
  manualDimensionsMode?: CloudinaryManualDimensionsMode;
  /** Ancho máximo o manual en escritorio (px) */
  desktopWidth?: number;
  /** Alto manual en escritorio (px) */
  desktopHeight?: number;
  /** Ancho máximo o manual en móvil (px) */
  mobileWidth?: number;
  /** Alto manual en móvil (px) */
  mobileHeight?: number;
  /** Tokens avanzados separados por coma (ej. "so_0,eo_10,e_sharpen:60") */
  customTransform?: string;
}

export const CLOUDINARY_CROP_OPTIONS: Array<{
  id: CloudinaryBannerCropMode;
  label: string;
  hint: string;
}> = [
  { id: 'fill', label: 'c_fill (Cubrir)', hint: 'Llena exacto recortando bordes' },
  { id: 'lfill', label: 'c_lfill (Sin ampliar)', hint: 'Llena sin escalar de más' },
  { id: 'fit', label: 'c_fit (Encajar)', hint: 'Muestra todo sin recortar' },
  { id: 'crop', label: 'c_crop (Recorte)', hint: 'Extrae la región indicada' },
  { id: 'thumb', label: 'c_thumb (Miniatura)', hint: 'Recorte centrado para tarjetas' },
  { id: 'scale', label: 'c_scale (Escalar)', hint: 'Ajusta tamaño exacto' },
];

export const CLOUDINARY_GRAVITY_OPTIONS: Array<{
  id: CloudinaryBannerGravity;
  label: string;
}> = [
  { id: 'auto', label: 'g_auto (IA)' },
  { id: 'center', label: 'g_center' },
  { id: 'face', label: 'g_face' },
  { id: 'north', label: 'g_north' },
  { id: 'south', label: 'g_south' },
  { id: 'east', label: 'g_east' },
  { id: 'west', label: 'g_west' },
];

export const CLOUDINARY_QUALITY_OPTIONS: Array<{
  id: CloudinaryBannerQuality;
  label: string;
}> = [
  { id: 'auto', label: 'q_auto' },
  { id: 'auto:best', label: 'q_auto:best' },
  { id: 'auto:good', label: 'q_auto:good' },
  { id: 'auto:eco', label: 'q_auto:eco' },
  { id: 'auto:low', label: 'q_auto:low' },
];

export const CLOUDINARY_FORMAT_OPTIONS: Array<{
  id: CloudinaryBannerFormat;
  label: string;
}> = [
  { id: 'auto', label: 'f_auto' },
  { id: 'mp4', label: 'f_mp4' },
  { id: 'webm', label: 'f_webm' },
];

export const CLOUDINARY_IMAGE_FORMAT_OPTIONS: Array<{
  id: CloudinaryBannerFormat;
  label: string;
}> = [
  { id: 'auto', label: 'f_auto (WebP/AVIF)' },
  { id: 'webp', label: 'f_webp' },
  { id: 'avif', label: 'f_avif' },
  { id: 'jpg', label: 'f_jpg' },
  { id: 'png', label: 'f_png' },
];

export const CLOUDINARY_VIDEO_ASPECT_OPTIONS: Array<{
  id: string;
  label: string;
}> = [
  { id: 'auto', label: 'Auto del espacio' },
  { id: '32/9', label: '32:9 Ultra' },
  { id: '21/9', label: '21:9 Cine' },
  { id: '16/9', label: '16:9 Panorámico' },
  { id: '3/2', label: '3:2' },
  { id: '4/3', label: '4:3' },
  { id: '1/1', label: '1:1 Cuadrado' },
  { id: '4/5', label: '4:5 Vertical' },
  { id: '3/4', label: '3:4 Vertical' },
  { id: '9/16', label: '9:16 Reels/Story' },
];

const VALID_CL_CROPS: CloudinaryBannerCropMode[] = [
  'fill',
  'lfill',
  'fit',
  'scale',
  'crop',
  'thumb',
];
const VALID_CL_GRAVITIES: CloudinaryBannerGravity[] = [
  'auto',
  'center',
  'north',
  'south',
  'east',
  'west',
  'face',
];
const VALID_CL_QUALITIES: CloudinaryBannerQuality[] = [
  'auto',
  'auto:best',
  'auto:good',
  'auto:eco',
  'auto:low',
];
const VALID_CL_FORMATS: CloudinaryBannerFormat[] = [
  'auto',
  'mp4',
  'webm',
  'webp',
  'avif',
  'jpg',
  'png',
];

export function sanitizeCloudinaryTransformTokens(raw?: string): string[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  return raw
    .split(',')
    .map((token) => token.trim())
    .filter(
      (token) =>
        token.length >= 2 &&
        token.length <= 48 &&
        /^[a-zA-Z0-9_.:-]+$/.test(token) &&
        !token.includes('..')
    )
    .slice(0, 10);
}

export function sanitizeCloudinaryVideoConfig(
  raw: unknown
): BannerCloudinaryVideoConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Partial<BannerCloudinaryVideoConfig>;

  const rawAr =
    typeof obj.aspectRatio === 'string' ? obj.aspectRatio.trim() : '';
  const aspectRatio =
    rawAr && rawAr !== 'auto' && formatCloudinaryAspectRatio(rawAr)
      ? rawAr.replace(':', '/')
      : undefined;

  const rawMobAr =
    typeof obj.mobileAspectRatio === 'string'
      ? obj.mobileAspectRatio.trim()
      : '';
  const mobileAspectRatio =
    rawMobAr && rawMobAr !== 'auto' && formatCloudinaryAspectRatio(rawMobAr)
      ? rawMobAr.replace(':', '/')
      : undefined;

  const crop =
    typeof obj.crop === 'string' &&
    VALID_CL_CROPS.includes(obj.crop as CloudinaryBannerCropMode) &&
    obj.crop !== 'fill'
      ? (obj.crop as CloudinaryBannerCropMode)
      : undefined;

  const gravity =
    typeof obj.gravity === 'string' &&
    VALID_CL_GRAVITIES.includes(obj.gravity as CloudinaryBannerGravity) &&
    obj.gravity !== 'center'
      ? (obj.gravity as CloudinaryBannerGravity)
      : undefined;

  const quality =
    typeof obj.quality === 'string' &&
    VALID_CL_QUALITIES.includes(obj.quality as CloudinaryBannerQuality) &&
    obj.quality !== 'auto'
      ? (obj.quality as CloudinaryBannerQuality)
      : undefined;

  const format =
    typeof obj.format === 'string' &&
    VALID_CL_FORMATS.includes(obj.format as CloudinaryBannerFormat) &&
    obj.format !== 'mp4'
      ? (obj.format as CloudinaryBannerFormat)
      : undefined;

  const desktopWidth =
    typeof obj.desktopWidth === 'number' && Number.isFinite(obj.desktopWidth)
      ? Math.max(60, Math.min(3840, Math.round(obj.desktopWidth)))
      : undefined;

  const desktopHeight =
    typeof obj.desktopHeight === 'number' && Number.isFinite(obj.desktopHeight)
      ? Math.max(60, Math.min(2400, Math.round(obj.desktopHeight)))
      : undefined;

  const mobileWidth =
    typeof obj.mobileWidth === 'number' && Number.isFinite(obj.mobileWidth)
      ? Math.max(60, Math.min(1920, Math.round(obj.mobileWidth)))
      : undefined;

  const mobileHeight =
    typeof obj.mobileHeight === 'number' && Number.isFinite(obj.mobileHeight)
      ? Math.max(60, Math.min(1920, Math.round(obj.mobileHeight)))
      : undefined;

  const manualDimensionsMode: CloudinaryManualDimensionsMode | undefined =
    obj.manualDimensionsMode === 'adaptive' || obj.manualDimensionsMode === 'fixed'
      ? obj.manualDimensionsMode
      : desktopHeight !== undefined || mobileHeight !== undefined
        ? 'adaptive'
        : undefined;

  const customTokens = sanitizeCloudinaryTransformTokens(obj.customTransform);
  const customTransform =
    customTokens.length > 0 ? customTokens.join(',').slice(0, 180) : undefined;

  if (
    !aspectRatio &&
    !mobileAspectRatio &&
    !crop &&
    !gravity &&
    !quality &&
    !format &&
    !manualDimensionsMode &&
    desktopWidth === undefined &&
    desktopHeight === undefined &&
    mobileWidth === undefined &&
    mobileHeight === undefined &&
    !customTransform
  ) {
    return undefined;
  }

  return {
    ...(aspectRatio ? { aspectRatio } : {}),
    ...(mobileAspectRatio ? { mobileAspectRatio } : {}),
    ...(crop ? { crop } : {}),
    ...(gravity ? { gravity } : {}),
    ...(quality ? { quality } : {}),
    ...(format ? { format } : {}),
    ...(manualDimensionsMode ? { manualDimensionsMode } : {}),
    ...(desktopWidth !== undefined ? { desktopWidth } : {}),
    ...(desktopHeight !== undefined ? { desktopHeight } : {}),
    ...(mobileWidth !== undefined ? { mobileWidth } : {}),
    ...(mobileHeight !== undefined ? { mobileHeight } : {}),
    ...(customTransform ? { customTransform } : {}),
  };
}

export interface CloudinaryVideoTransformOptions {
  /** Relación de aspecto objetivo (ej. "16:9", "16/9", "21:9", "3:4") */
  aspectRatio?: string;
  /** Modo de recorte de Cloudinary (por defecto 'fill' -> c_fill cuando hay aspectRatio) */
  crop?: CloudinaryBannerCropMode;
  /** Gravedad del recorte automático (por defecto 'center', soporta 'auto' -> g_auto) */
  gravity?: string;
  /** Ancho máximo u objetivo en píxeles (ej. 720 móvil, 1280 tablet, 1600 desktop) */
  width?: number;
  /** Alto objetivo opcional en píxeles (h_ px) */
  height?: number;
  /** Calidad Cloudinary (ej. 'auto', 'auto:good', 'auto:eco') */
  quality?: CloudinaryBannerQuality;
  /** Formato de entrega ('auto', 'mp4', 'webm', 'webp', 'avif', 'jpg', 'png') */
  format?: CloudinaryBannerFormat;
  /** Tokens personalizados separados por coma (ej. "so_0,eo_10") */
  customTransform?: string;
}

export function resolveManualMediaDimensionStyles(
  config: BannerCloudinaryVideoConfig | undefined,
  isMobile: boolean,
  options?: { fillContainer?: boolean }
): {
  width?: string;
  height?: string;
  maxWidth?: string;
  maxHeight?: string;
  aspectRatio?: string;
  marginLeft?: string;
  marginRight?: string;
} | undefined {
  if (!config?.manualDimensionsMode || config.manualDimensionsMode === 'auto') {
    return undefined;
  }

  const rawWidth = isMobile
    ? config.mobileWidth ?? config.desktopWidth
    : config.desktopWidth;
  const rawHeight = isMobile
    ? config.mobileHeight ?? config.desktopHeight
    : config.desktopHeight;

  const w =
    typeof rawWidth === 'number' && Number.isFinite(rawWidth) && rawWidth > 0
      ? Math.round(rawWidth)
      : undefined;
  const h =
    typeof rawHeight === 'number' && Number.isFinite(rawHeight) && rawHeight > 0
      ? Math.round(rawHeight)
      : undefined;

  if (!w && !h) return undefined;

  const fill = Boolean(options?.fillContainer);

  if (config.manualDimensionsMode === 'fixed') {
    return {
      ...(w ? { width: `${w}px`, maxWidth: '100%' } : { width: '100%' }),
      ...(h ? { height: `${h}px`, ...(fill ? { maxHeight: '100%' } : {}) } : {}),
      marginLeft: 'auto',
      marginRight: 'auto',
    };
  }

  // Modo 'adaptive': mantiene las medidas manuales en px y se adapta proporcionalmente en pantallas o contenedores más chicos
  if (w && h) {
    return {
      width: '100%',
      maxWidth: `${w}px`,
      height: 'auto',
      maxHeight: fill ? `min(100%, ${h}px)` : `${h}px`,
      aspectRatio: `${w} / ${h}`,
      marginLeft: 'auto',
      marginRight: 'auto',
    };
  }

  if (w) {
    return {
      width: '100%',
      maxWidth: `${w}px`,
      marginLeft: 'auto',
      marginRight: 'auto',
    };
  }

  return {
    width: '100%',
    height: fill ? '100%' : `${h}px`,
    maxHeight: fill ? `min(100%, ${h}px)` : `${h}px`,
  };
}

export function resolveMediaFrameStyles(
  config?: Pick<BannerCloudinaryVideoConfig, 'crop' | 'gravity'>,
  defaultFit: 'cover' | 'contain' = 'cover'
): {
  objectFit: 'cover' | 'contain';
  objectPosition: string;
} {
  const objectFit: 'cover' | 'contain' =
    config?.crop === 'fit' ? 'contain' : defaultFit;

  let objectPosition = '50% 50%';
  switch (config?.gravity) {
    case 'north':
      objectPosition = '50% 0%';
      break;
    case 'south':
      objectPosition = '50% 100%';
      break;
    case 'east':
      objectPosition = '100% 50%';
      break;
    case 'west':
      objectPosition = '0% 50%';
      break;
    case 'face':
      objectPosition = '50% 25%';
      break;
    default:
      objectPosition = '50% 50%';
      break;
  }

  return { objectFit, objectPosition };
}

export function formatCloudinaryAspectRatio(aspectRatio?: string): string | undefined {
  const clean = (aspectRatio || '').trim().replace(/\s+/g, '').replace('/', ':');
  if (!clean || clean === 'auto') return undefined;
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
 * c_fill, ar_<proporción>, g_<gravedad>, q_<calidad>, f_<formato> y w_<ancho>.
 */
export function normalizeCloudinaryVideoUrl(
  rawUrl?: string,
  options?: CloudinaryVideoTransformOptions
): string {
  const url = (rawUrl || '').trim();
  if (!url) return '';

  const clAspect = formatCloudinaryAspectRatio(options?.aspectRatio);
  const cropMode: CloudinaryBannerCropMode = options?.crop || 'fill';
  const gravity = (options?.gravity || 'center').trim();
  const quality: CloudinaryBannerQuality = options?.quality || 'auto';
  const format: CloudinaryBannerFormat = options?.format || 'mp4';
  const targetWidth =
    typeof options?.width === 'number' && Number.isFinite(options.width) && options.width > 0
      ? Math.round(options.width)
      : undefined;
  const targetHeight =
    typeof options?.height === 'number' && Number.isFinite(options.height) && options.height > 0
      ? Math.round(options.height)
      : undefined;
  const hasExplicitWxH = Boolean(targetWidth && targetHeight);
  const customTokens = sanitizeCloudinaryTransformTokens(options?.customTransform);
  const supportsGravity =
    cropMode === 'fill' ||
    cropMode === 'lfill' ||
    cropMode === 'crop' ||
    cropMode === 'thumb';

  const buildTransformSegments = (existingSegment: string | null): string => {
    const hasDimensionCrop = Boolean(clAspect || targetHeight);
    const useAutoGravity =
      hasDimensionCrop && supportsGravity && gravity === 'auto';

    const cropTokens: string[] = [];
    if (hasExplicitWxH) {
      cropTokens.push(`c_${cropMode}`);
      if (supportsGravity) {
        cropTokens.push(useAutoGravity ? 'g_auto' : `g_${gravity || 'center'}`);
      }
    } else if (clAspect) {
      cropTokens.push(`c_${cropMode}`, `ar_${clAspect}`);
      if (supportsGravity) {
        cropTokens.push(useAutoGravity ? 'g_auto' : `g_${gravity || 'center'}`);
      }
    } else if (targetHeight || cropMode !== 'fill') {
      cropTokens.push(`c_${cropMode}`);
      if (supportsGravity && (targetHeight || (gravity !== 'center' && gravity !== 'auto'))) {
        cropTokens.push(useAutoGravity ? 'g_auto' : `g_${gravity || 'center'}`);
      }
    }
    if (targetWidth) {
      cropTokens.push(`w_${targetWidth}`);
    }
    if (targetHeight) {
      cropTokens.push(`h_${targetHeight}`);
    }

    const formatToken =
      format === 'auto' ? 'f_auto' : format === 'webm' ? 'f_webm' : 'f_mp4';
    const deliveryTokens = [formatToken, `q_${quality}`, ...customTokens];
    const replacedPrefixes =
      clAspect || targetWidth || targetHeight || cropMode !== 'fill'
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
      const secondComponent = Array.from(
        new Set([...deliveryTokens, ...extraPreserved])
      ).join(',');
      return `${cropTokens.join(',')}/${secondComponent}`;
    }

    return mergeCloudinaryTokens(
      existingSegment,
      [...cropTokens, ...deliveryTokens],
      replacedPrefixes
    );
  };

  const targetExtension = format === 'webm' ? '.webm' : '.mp4';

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
        return `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/video/upload/${transformStr}/${cleanPublicId}${targetExtension}`;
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
      assetSegments[lastIdx] = `${lastSeg}${targetExtension}`;
    } else if (
      format === 'webm' ||
      /\.(mov|m4v|ogg)$/i.test(lastSeg)
    ) {
      assetSegments[lastIdx] = lastSeg.replace(
        /\.(mp4|webm|mov|m4v|ogg)$/i,
        targetExtension
      );
    }

    const querySuffix = queryPart ? `?${queryPart}` : '';
    const hashSuffix = hashPart ? `#${hashPart}` : '';
    return `${prefix}${transformSeg}/${assetSegments.join('/')}${querySuffix}${hashSuffix}`;
  }

  return url;
}

/**
 * Normaliza enlaces de imagen de Cloudinary (/image/upload|fetch|authenticated/)
 * y aplica c_<crop>, ar_<aspectRatio>, g_<gravity>, w_<width>, f_<format>, q_<quality>
 * más tokens personalizados.
 */
export function normalizeCloudinaryImageUrl(
  rawUrl?: string,
  options?: CloudinaryVideoTransformOptions
): string {
  const url = (rawUrl || '').trim();
  if (!url) return '';
  if (!isCloudinaryImageUrl(url)) return url;

  const httpsUrl = url.replace(/^http:\/\//i, 'https://');
  if (isSignedOrStreamingCloudinaryUrl(httpsUrl)) {
    return httpsUrl;
  }

  const clAspect = formatCloudinaryAspectRatio(options?.aspectRatio);
  const cropMode: CloudinaryBannerCropMode = options?.crop || 'fill';
  const gravity = (options?.gravity || 'center').trim();
  const quality: CloudinaryBannerQuality = options?.quality || 'auto';
  const rawFormat = options?.format;
  const imageFormat =
    rawFormat && rawFormat !== 'mp4' && rawFormat !== 'webm'
      ? rawFormat
      : 'auto';
  const targetWidth =
    typeof options?.width === 'number' &&
    Number.isFinite(options.width) &&
    options.width > 0
      ? Math.round(options.width)
      : undefined;
  const targetHeight =
    typeof options?.height === 'number' &&
    Number.isFinite(options.height) &&
    options.height > 0
      ? Math.round(options.height)
      : undefined;
  const hasExplicitWxH = Boolean(targetWidth && targetHeight);
  const customTokens = sanitizeCloudinaryTransformTokens(
    options?.customTransform
  );
  const supportsGravity =
    cropMode === 'fill' ||
    cropMode === 'lfill' ||
    cropMode === 'crop' ||
    cropMode === 'thumb';

  const [withoutHash, hashPart] = httpsUrl.split('#');
  const [pathOnly, queryPart] = withoutHash.split('?');

  const uploadMatch = pathOnly.match(
    /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/(?:upload|fetch|authenticated)\/)(.+)$/i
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
    isCloudinaryTransformSegment(
      segments[firstAssetIdx],
      segments.length - firstAssetIdx
    )
  ) {
    collectedTransformTokens.push(segments[firstAssetIdx]);
    firstAssetIdx += 1;
  }

  const existingTransformSeg =
    collectedTransformTokens.length > 0
      ? collectedTransformTokens.join(',')
      : null;
  const assetSegments = segments.slice(firstAssetIdx);
  if (assetSegments.length === 0) return httpsUrl;

  const cropTokens: string[] = [];
  if (hasExplicitWxH) {
    cropTokens.push(`c_${cropMode}`);
    if (supportsGravity) {
      cropTokens.push(gravity === 'auto' ? 'g_auto' : `g_${gravity}`);
    }
  } else if (clAspect) {
    cropTokens.push(`c_${cropMode}`, `ar_${clAspect}`);
    if (supportsGravity) {
      cropTokens.push(gravity === 'auto' ? 'g_auto' : `g_${gravity}`);
    }
  } else if (targetHeight || cropMode !== 'fill') {
    cropTokens.push(`c_${cropMode}`);
    if (supportsGravity && (targetHeight || gravity !== 'center')) {
      cropTokens.push(gravity === 'auto' ? 'g_auto' : `g_${gravity}`);
    }
  }
  if (targetWidth) {
    cropTokens.push(`w_${targetWidth}`);
  }
  if (targetHeight) {
    cropTokens.push(`h_${targetHeight}`);
  }

  const formatToken = `f_${imageFormat}`;
  const deliveryTokens = [formatToken, `q_${quality}`, ...customTokens];
  const replacedPrefixes =
    clAspect || targetWidth || targetHeight || cropMode !== 'fill'
      ? /^(?:c_|ar_|g_|w_|h_|f_|q_)/i
      : /^(?:f_|q_)/i;

  const transformSeg = mergeCloudinaryTokens(
    existingTransformSeg,
    [...cropTokens, ...deliveryTokens],
    replacedPrefixes
  );

  const querySuffix = queryPart ? `?${queryPart}` : '';
  const hashSuffix = hashPart ? `#${hashPart}` : '';
  return `${prefix}${transformSeg}/${assetSegments.join('/')}${querySuffix}${hashSuffix}`;
}

/**
 * Genera automáticamente un fotograma póster (.jpg) para videos alojados en Cloudinary
 * respetando la misma relación de aspecto y recorte configurado para el banner.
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
  const cropMode: CloudinaryBannerCropMode = options?.crop || 'fill';
  const supportsGravity =
    cropMode === 'fill' ||
    cropMode === 'lfill' ||
    cropMode === 'crop' ||
    cropMode === 'thumb';
  const gravity =
    options?.gravity && options.gravity.trim() !== 'auto'
      ? options.gravity.trim()
      : 'center';
  const targetWidth =
    typeof options?.width === 'number' && Number.isFinite(options.width) && options.width > 0
      ? Math.round(options.width)
      : undefined;
  const targetHeight =
    typeof options?.height === 'number' && Number.isFinite(options.height) && options.height > 0
      ? Math.round(options.height)
      : undefined;
  const hasExplicitWxH = Boolean(targetWidth && targetHeight);

  const posterTokens: string[] = ['so_0'];
  if (hasExplicitWxH) {
    posterTokens.push(`c_${cropMode}`);
    if (supportsGravity) {
      posterTokens.push(`g_${gravity}`);
    }
  } else if (clAspect) {
    posterTokens.push(`c_${cropMode}`, `ar_${clAspect}`);
    if (supportsGravity) {
      posterTokens.push(`g_${gravity}`);
    }
  } else if (targetHeight) {
    posterTokens.push(`c_${cropMode}`);
    if (supportsGravity) {
      posterTokens.push(`g_${gravity}`);
    }
  }
  if (targetWidth) {
    posterTokens.push(`w_${targetWidth}`);
  }
  if (targetHeight) {
    posterTokens.push(`h_${targetHeight}`);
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

export function parseBannerVideoSource(
  rawUrl?: string,
  options?: CloudinaryVideoTransformOptions
): ParsedProductVideoSource {
  const url = (rawUrl || '').trim();
  if (!url) return null;

  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch?.[1]) {
    const ytId = ytMatch[1];
    return {
      type: 'iframe',
      src: `https://www.youtube.com/embed/${ytId}?autoplay=1&mute=1&playsinline=1&loop=1&playlist=${ytId}&controls=0&modestbranding=1&rel=0`,
    };
  }

  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch?.[1]) {
    return {
      type: 'iframe',
      src: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1&muted=1&loop=1&background=1`,
    };
  }

  return { type: 'video', src: normalizeCloudinaryVideoUrl(url, options) };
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
