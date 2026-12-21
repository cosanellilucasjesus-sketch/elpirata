import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Crop,
  Film,
  Image as ImageIcon,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BannerCloudinaryVideoConfig,
  CLOUDINARY_CROP_OPTIONS,
  CLOUDINARY_FORMAT_OPTIONS,
  CLOUDINARY_GRAVITY_OPTIONS,
  CLOUDINARY_IMAGE_FORMAT_OPTIONS,
  CLOUDINARY_QUALITY_OPTIONS,
  CLOUDINARY_VIDEO_ASPECT_OPTIONS,
  CloudinaryBannerCropMode,
  CloudinaryBannerFormat,
  CloudinaryBannerGravity,
  CloudinaryBannerQuality,
  CloudinaryManualDimensionsMode,
  isCloudinaryImageUrl,
  isCloudinaryVideoUrl,
  normalizeCloudinaryImageUrl,
  normalizeCloudinaryVideoUrl,
  sanitizeCloudinaryVideoConfig,
} from '../../utils/video';

export interface CloudinaryVideoControlsProps {
  mediaMode: 'image' | 'video';
  onChangeMediaMode: (mode: 'image' | 'video') => void;
  videoUrl: string;
  onChangeVideoUrl: (url: string) => void;
  mobileVideoUrl?: string;
  onChangeMobileVideoUrl?: (url: string) => void;
  allowMobileVideo?: boolean;
  imageUrl?: string;
  mobileImageUrl?: string;
  videoLayout?: 'background' | 'thumbnail';
  onChangeVideoLayout?: (layout: 'background' | 'thumbnail') => void;
  allowVideoLayout?: boolean;
  cloudinaryConfig?: BannerCloudinaryVideoConfig;
  onChangeCloudinaryConfig: (next: BannerCloudinaryVideoConfig | undefined) => void;
  onRequestUploadVideo?: () => void;
  onRequestUploadMobileVideo?: () => void;
  uploadProgress?: number | null;
  mobileUploadProgress?: number | null;
  defaultDesktopAspect?: string;
  defaultMobileAspect?: string;
  label?: string;
  compact?: boolean;
  imageSlot?: React.ReactNode;
}

export const CloudinaryVideoControls: React.FC<CloudinaryVideoControlsProps> = ({
  mediaMode,
  onChangeMediaMode,
  videoUrl,
  onChangeVideoUrl,
  mobileVideoUrl,
  onChangeMobileVideoUrl,
  allowMobileVideo = false,
  imageUrl = '',
  mobileImageUrl = '',
  videoLayout = 'background',
  onChangeVideoLayout,
  allowVideoLayout = false,
  cloudinaryConfig,
  onChangeCloudinaryConfig,
  onRequestUploadVideo,
  onRequestUploadMobileVideo,
  uploadProgress = null,
  mobileUploadProgress = null,
  defaultDesktopAspect = '16/9',
  defaultMobileAspect = '16/9',
  label = 'Multimedia del Banner',
  compact = false,
  imageSlot,
}) => {
  const hasAnyCloudinaryOverride = Boolean(
    cloudinaryConfig &&
      (cloudinaryConfig.aspectRatio ||
        cloudinaryConfig.mobileAspectRatio ||
        cloudinaryConfig.crop ||
        cloudinaryConfig.gravity ||
        cloudinaryConfig.quality ||
        cloudinaryConfig.format ||
        cloudinaryConfig.manualDimensionsMode ||
        cloudinaryConfig.desktopWidth ||
        cloudinaryConfig.desktopHeight ||
        cloudinaryConfig.mobileWidth ||
        cloudinaryConfig.mobileHeight ||
        cloudinaryConfig.customTransform)
  );
  const isImageMode = mediaMode === 'image';
  const isCloudinaryDesktop = isImageMode
    ? isCloudinaryImageUrl(imageUrl)
    : isCloudinaryVideoUrl(videoUrl);
  const isCloudinaryMobile = isImageMode
    ? isCloudinaryImageUrl(mobileImageUrl || imageUrl)
    : isCloudinaryVideoUrl(mobileVideoUrl || videoUrl);

  const [cloudinaryExpanded, setCloudinaryExpanded] = useState<boolean>(
    () => isCloudinaryDesktop || hasAnyCloudinaryOverride
  );

  const updateCloudinaryFields = (
    patch: Partial<BannerCloudinaryVideoConfig>
  ) => {
    const merged: BannerCloudinaryVideoConfig = {
      ...(cloudinaryConfig || {}),
      ...patch,
    };
    onChangeCloudinaryConfig(sanitizeCloudinaryVideoConfig(merged));
  };

  const updateCloudinaryField = <K extends keyof BannerCloudinaryVideoConfig>(
    key: K,
    value: BannerCloudinaryVideoConfig[K]
  ) => {
    updateCloudinaryFields({ [key]: value });
  };

  const applyPreset = (
    preset:
      | 'smart-auto'
      | 'hero-21-9'
      | 'wide-16-9'
      | 'card-4-3'
      | 'square-1-1'
      | 'reset'
  ) => {
    if (preset === 'reset') {
      onChangeCloudinaryConfig(undefined);
      return;
    }
    if (preset === 'smart-auto') {
      onChangeCloudinaryConfig(
        sanitizeCloudinaryVideoConfig({
          crop: 'fill',
          gravity: 'auto',
          quality: 'auto',
          format: 'auto',
        })
      );
      return;
    }
    if (preset === 'hero-21-9') {
      onChangeCloudinaryConfig(
        sanitizeCloudinaryVideoConfig({
          aspectRatio: '21/9',
          mobileAspectRatio: '16/9',
          crop: 'fill',
          gravity: 'auto',
          quality: 'auto:good',
          format: 'auto',
          desktopWidth: 1600,
          mobileWidth: 720,
        })
      );
      return;
    }
    if (preset === 'wide-16-9') {
      onChangeCloudinaryConfig(
        sanitizeCloudinaryVideoConfig({
          aspectRatio: '16/9',
          mobileAspectRatio: '16/9',
          crop: 'fill',
          gravity: 'auto',
          quality: 'auto',
          format: 'auto',
          desktopWidth: 1280,
          mobileWidth: 720,
        })
      );
      return;
    }
    if (preset === 'card-4-3') {
      onChangeCloudinaryConfig(
        sanitizeCloudinaryVideoConfig({
          aspectRatio: '4/3',
          mobileAspectRatio: '16/9',
          crop: 'fill',
          gravity: 'auto',
          quality: 'auto:good',
          format: 'auto',
          desktopWidth: 960,
          mobileWidth: 640,
        })
      );
      return;
    }
    onChangeCloudinaryConfig(
      sanitizeCloudinaryVideoConfig({
        aspectRatio: '1/1',
        mobileAspectRatio: '1/1',
        crop: 'thumb',
        gravity: 'auto',
        quality: 'auto:good',
        format: 'auto',
        desktopWidth: 720,
        mobileWidth: 540,
      })
    );
  };

  const previewDesktopUrl = useMemo(() => {
    if (!isCloudinaryDesktop) return '';
    const w = cloudinaryConfig?.desktopWidth || 1280;
    const h = cloudinaryConfig?.desktopHeight;
    const explicitAr =
      cloudinaryConfig?.aspectRatio && cloudinaryConfig.aspectRatio !== 'auto'
        ? cloudinaryConfig.aspectRatio
        : undefined;
    const ar = w && h && !explicitAr ? undefined : explicitAr || defaultDesktopAspect;
    if (isImageMode) {
      return normalizeCloudinaryImageUrl(imageUrl, {
        aspectRatio: ar,
        crop: cloudinaryConfig?.crop || 'fill',
        gravity: cloudinaryConfig?.gravity || 'center',
        quality: cloudinaryConfig?.quality || 'auto',
        format: cloudinaryConfig?.format || 'auto',
        width: w,
        height: h,
        customTransform: cloudinaryConfig?.customTransform,
      });
    }
    return normalizeCloudinaryVideoUrl(videoUrl, {
      aspectRatio: ar,
      crop: cloudinaryConfig?.crop || 'fill',
      gravity: cloudinaryConfig?.gravity || 'center',
      quality: cloudinaryConfig?.quality || 'auto',
      format: cloudinaryConfig?.format || 'mp4',
      width: w,
      height: h,
      customTransform: cloudinaryConfig?.customTransform,
    });
  }, [
    isCloudinaryDesktop,
    isImageMode,
    imageUrl,
    videoUrl,
    cloudinaryConfig,
    defaultDesktopAspect,
  ]);

  const previewMobileUrl = useMemo(() => {
    const isManual = Boolean(
      cloudinaryConfig?.manualDimensionsMode &&
        cloudinaryConfig.manualDimensionsMode !== 'auto'
    );
    const w =
      cloudinaryConfig?.mobileWidth ??
      (isManual ? cloudinaryConfig?.desktopWidth : undefined) ??
      720;
    const h = cloudinaryConfig?.mobileHeight ?? cloudinaryConfig?.desktopHeight;
    const explicitAr =
      (cloudinaryConfig?.mobileAspectRatio &&
      cloudinaryConfig.mobileAspectRatio !== 'auto'
        ? cloudinaryConfig.mobileAspectRatio
        : undefined) ||
      (cloudinaryConfig?.aspectRatio && cloudinaryConfig.aspectRatio !== 'auto'
        ? cloudinaryConfig.aspectRatio
        : undefined);
    const ar = w && h && !explicitAr ? undefined : explicitAr || defaultMobileAspect;
    if (isImageMode) {
      const mobileSrc = (mobileImageUrl || '').trim() || imageUrl;
      if (!isCloudinaryImageUrl(mobileSrc)) return '';
      return normalizeCloudinaryImageUrl(mobileSrc, {
        aspectRatio: ar,
        crop: cloudinaryConfig?.crop || 'fill',
        gravity: cloudinaryConfig?.gravity || 'center',
        quality: cloudinaryConfig?.quality || 'auto',
        format: cloudinaryConfig?.format || 'auto',
        width: w,
        height: h,
        customTransform: cloudinaryConfig?.customTransform,
      });
    }
    const mobileSrc = (mobileVideoUrl || '').trim() || videoUrl;
    if (!isCloudinaryVideoUrl(mobileSrc)) return '';
    return normalizeCloudinaryVideoUrl(mobileSrc, {
      aspectRatio: ar,
      crop: cloudinaryConfig?.crop || 'fill',
      gravity: cloudinaryConfig?.gravity || 'center',
      quality: cloudinaryConfig?.quality || 'auto',
      format: cloudinaryConfig?.format || 'mp4',
      width: w,
      height: h,
      customTransform: cloudinaryConfig?.customTransform,
    });
  }, [
    isImageMode,
    mobileImageUrl,
    imageUrl,
    mobileVideoUrl,
    videoUrl,
    cloudinaryConfig,
    defaultMobileAspect,
  ]);

  const activeFormatOptions = isImageMode
    ? CLOUDINARY_IMAGE_FORMAT_OPTIONS
    : CLOUDINARY_FORMAT_OPTIONS;
  const activeFormatValue: CloudinaryBannerFormat = isImageMode
    ? cloudinaryConfig?.format &&
      cloudinaryConfig.format !== 'mp4' &&
      cloudinaryConfig.format !== 'webm'
      ? cloudinaryConfig.format
      : 'auto'
    : cloudinaryConfig?.format === 'auto' || cloudinaryConfig?.format === 'webm'
      ? cloudinaryConfig.format
      : 'mp4';

  return (
    <div
      className={`rounded-xl border border-slate-700/80 bg-slate-900/65 ${
        compact ? 'p-2.5 space-y-2.5' : 'p-3.5 space-y-3'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-200 whitespace-nowrap shrink-0">
            {label}
          </span>
          {isCloudinaryDesktop && (
            <span className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-[9.5px] font-bold text-sky-200 whitespace-nowrap shrink-0">
              Cloudinary activo
            </span>
          )}
        </div>

        <div className="inline-flex rounded-lg bg-slate-950/90 p-0.5 border border-slate-700 shrink-0">
          <button
            type="button"
            onClick={() => onChangeMediaMode('image')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
              mediaMode === 'image'
                ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6] shadow-xs'
                : 'text-slate-300 hover:text-[#4BA2B6]'
            }`}
          >
            <ImageIcon className="w-3 h-3 shrink-0" />
            <span>Imagen</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeMediaMode('video')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
              mediaMode === 'video'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Film className="w-3 h-3 shrink-0" />
            <span>Video</span>
          </button>
        </div>
      </div>

      {mediaMode === 'image' ? (
        imageSlot ? (
          <div>{imageSlot}</div>
        ) : null
      ) : (
        <div className="space-y-2.5">
          {/* Video principal (PC / General) */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <label className="text-[11px] font-semibold text-slate-300">
                Video principal (Cloudinary, MP4, WebM, YouTube o Vimeo)
              </label>
              <div className="flex items-center gap-1.5">
                {onRequestUploadVideo && (
                  <button
                    type="button"
                    onClick={onRequestUploadVideo}
                    disabled={uploadProgress !== null}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Upload className="w-3 h-3 shrink-0" />
                    <span>
                      {uploadProgress !== null
                        ? `Subiendo ${Math.round(uploadProgress)}%`
                        : 'Subir video'}
                    </span>
                  </button>
                )}
                {videoUrl && (
                  <button
                    type="button"
                    onClick={() => onChangeVideoUrl('')}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 border border-rose-700/60 text-rose-200 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                    title="Quitar video"
                  >
                    <Trash2 className="w-3 h-3 shrink-0" />
                    <span>Quitar</span>
                  </button>
                )}
              </div>
            </div>

            {uploadProgress !== null && (
              <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-violet-500 transition-all duration-200"
                  style={{ width: `${Math.max(6, Math.min(100, uploadProgress))}%` }}
                />
              </div>
            )}

            <input
              type="text"
              value={videoUrl}
              onChange={(e) => onChangeVideoUrl(e.target.value)}
              placeholder="https://res.cloudinary.com/tu-cloud/video/upload/... o MP4/YouTube"
              className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:border-violet-400 outline-none"
            />
          </div>

          {/* Video opcional exclusivo para móvil */}
          {allowMobileVideo && onChangeMobileVideoUrl && (
            <div className="rounded-lg border border-slate-700/70 bg-slate-950/60 p-2.5 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-sky-300">
                  <Smartphone className="w-3 h-3 shrink-0" />
                  <span>Video opcional dedicado para Móvil (&lt; 640px)</span>
                </span>
                <div className="flex items-center gap-1.5">
                  {onRequestUploadMobileVideo && (
                    <button
                      type="button"
                      onClick={onRequestUploadMobileVideo}
                      disabled={mobileUploadProgress !== null}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10.5px] font-bold text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Upload className="w-2.5 h-2.5 shrink-0" />
                      <span>
                        {mobileUploadProgress !== null
                          ? `${Math.round(mobileUploadProgress)}%`
                          : 'Subir móvil'}
                      </span>
                    </button>
                  )}
                  {mobileVideoUrl && (
                    <button
                      type="button"
                      onClick={() => onChangeMobileVideoUrl('')}
                      className="px-2 py-0.5 rounded-md bg-rose-950/60 hover:bg-rose-900/70 border border-rose-700/50 text-[10.5px] font-bold text-rose-200 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Limpiar
                    </button>
                  )}
                </div>
              </div>
              <input
                type="text"
                value={mobileVideoUrl || ''}
                onChange={(e) => onChangeMobileVideoUrl(e.target.value)}
                placeholder="Vacío = adapta el video principal con recorte móvil"
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-100 placeholder:text-slate-500 focus:border-sky-400 outline-none"
              />
            </div>
          )}
        </div>
      )}

      {/* Disposición visual compartida: Fondo completo vs En miniatura (Imagen y Video) */}
      {allowVideoLayout && onChangeVideoLayout && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-700/70 bg-slate-950/60 px-2.5 py-2">
          <span className="text-[11px] font-semibold text-slate-300">
            {isImageMode
              ? 'Visualización de la imagen en la tarjeta'
              : 'Visualización del video en la tarjeta'}
          </span>
          <div className="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-700">
            <button
              type="button"
              onClick={() => onChangeVideoLayout('background')}
              className={`px-2.5 py-1 rounded-md text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${
                videoLayout !== 'thumbnail'
                  ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                  : 'text-slate-300 hover:text-[#4BA2B6]'
              }`}
            >
              Fondo completo
            </button>
            <button
              type="button"
              onClick={() => onChangeVideoLayout('thumbnail')}
              className={`px-2.5 py-1 rounded-md text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${
                videoLayout === 'thumbnail'
                  ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                  : 'text-slate-300 hover:text-[#4BA2B6]'
              }`}
            >
              En miniatura
            </button>
          </div>
        </div>
      )}

      {/* Parámetros compartidos de encuadre, recorte y optimización Cloudinary (Imagen y Video) */}
      <div className="rounded-lg border border-slate-700/80 bg-slate-950/75 overflow-hidden">
        <button
          type="button"
          onClick={() => setCloudinaryExpanded((prev) => !prev)}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-slate-800/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Crop className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="text-[11px] font-bold text-slate-100 truncate">
              Encuadre, recorte y optimización (PC y Móvil)
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {hasAnyCloudinaryOverride && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/35 text-[9.5px] font-bold text-emerald-200 whitespace-nowrap">
                Personalizado
              </span>
            )}
            {cloudinaryExpanded ? (
              <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            )}
          </div>
        </button>

        {cloudinaryExpanded && (
          <div className="px-3 pb-3 pt-1 space-y-2.5 border-t border-slate-800">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                <Sparkles className="w-3 h-3 text-sky-400" />
                Presets:
              </span>
              <button
                type="button"
                onClick={() => applyPreset('smart-auto')}
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-bold text-slate-100 whitespace-nowrap cursor-pointer"
              >
                IA Auto
              </button>
              <button
                type="button"
                onClick={() => applyPreset('hero-21-9')}
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-bold text-slate-100 whitespace-nowrap cursor-pointer"
              >
                Hero 21:9
              </button>
              <button
                type="button"
                onClick={() => applyPreset('wide-16-9')}
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-bold text-slate-100 whitespace-nowrap cursor-pointer"
              >
                16:9 Clásico
              </button>
              <button
                type="button"
                onClick={() => applyPreset('card-4-3')}
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-bold text-slate-100 whitespace-nowrap cursor-pointer"
              >
                Tarjeta 4:3
              </button>
              <button
                type="button"
                onClick={() => applyPreset('square-1-1')}
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-bold text-slate-100 whitespace-nowrap cursor-pointer"
              >
                1:1 Miniatura
              </button>
              {hasAnyCloudinaryOverride && (
                <button
                  type="button"
                  onClick={() => applyPreset('reset')}
                  className="px-2 py-0.5 rounded bg-rose-950/60 hover:bg-rose-900/70 border border-rose-700/50 text-[10px] font-bold text-rose-200 whitespace-nowrap cursor-pointer"
                >
                  Restablecer
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
                  Proporción PC
                </label>
                <select
                  value={cloudinaryConfig?.aspectRatio || 'auto'}
                  onChange={(e) =>
                    updateCloudinaryField(
                      'aspectRatio',
                      e.target.value === 'auto' ? undefined : e.target.value
                    )
                  }
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-100"
                >
                  {CLOUDINARY_VIDEO_ASPECT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
                  Proporción Móvil
                </label>
                <select
                  value={cloudinaryConfig?.mobileAspectRatio || 'auto'}
                  onChange={(e) =>
                    updateCloudinaryField(
                      'mobileAspectRatio',
                      e.target.value === 'auto' ? undefined : e.target.value
                    )
                  }
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-100"
                >
                  {CLOUDINARY_VIDEO_ASPECT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
                  Modo Recorte (c_)
                </label>
                <select
                  value={cloudinaryConfig?.crop || 'fill'}
                  onChange={(e) =>
                    updateCloudinaryField(
                      'crop',
                      e.target.value as CloudinaryBannerCropMode
                    )
                  }
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-100"
                >
                  {CLOUDINARY_CROP_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
                  Enfoque (g_)
                </label>
                <select
                  value={cloudinaryConfig?.gravity || 'center'}
                  onChange={(e) =>
                    updateCloudinaryField(
                      'gravity',
                      e.target.value as CloudinaryBannerGravity
                    )
                  }
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-100"
                >
                  {CLOUDINARY_GRAVITY_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
                  Calidad (q_)
                </label>
                <select
                  value={cloudinaryConfig?.quality || 'auto'}
                  onChange={(e) =>
                    updateCloudinaryField(
                      'quality',
                      e.target.value as CloudinaryBannerQuality
                    )
                  }
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-100"
                >
                  {CLOUDINARY_QUALITY_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
                  Formato (f_)
                </label>
                <select
                  value={activeFormatValue}
                  onChange={(e) =>
                    updateCloudinaryField(
                      'format',
                      e.target.value as CloudinaryBannerFormat
                    )
                  }
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-100"
                >
                  {activeFormatOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Dimensiones en píxeles (manual y adaptable para PC y Móvil) */}
            {(() => {
              const dimMode: CloudinaryManualDimensionsMode =
                cloudinaryConfig?.manualDimensionsMode || 'auto';
              const isManualDim = dimMode === 'adaptive' || dimMode === 'fixed';
              const parsePxInput = (raw: string): number | undefined => {
                if (!raw.trim()) return undefined;
                const num = Number(raw);
                if (!Number.isFinite(num) || num <= 0) return undefined;
                return Math.round(num);
              };

              return (
                <div className="rounded-lg border border-slate-700/75 bg-slate-900/75 p-2.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10.5px] font-bold text-slate-200">
                      Ancho y alto en píxeles (PC y Móvil)
                    </span>
                    <div
                      className="inline-flex rounded-md bg-slate-950 p-0.5 border border-slate-700"
                      role="group"
                      aria-label="Modo de dimensiones en píxeles"
                    >
                      {(
                        [
                          { id: 'auto', label: 'Automático' },
                          { id: 'adaptive', label: 'Manual adaptable' },
                          { id: 'fixed', label: 'Manual fijo' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            if (opt.id === 'auto') {
                              updateCloudinaryFields({
                                manualDimensionsMode: undefined,
                                desktopHeight: undefined,
                                mobileHeight: undefined,
                              });
                            } else {
                              updateCloudinaryFields({
                                manualDimensionsMode: opt.id,
                              });
                            }
                          }}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                            dimMode === opt.id
                              ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                              : 'text-slate-300 hover:text-[#4BA2B6]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {!isManualDim ? (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
                          Ancho entrega PC (w_ px)
                        </label>
                        <select
                          value={cloudinaryConfig?.desktopWidth ?? ''}
                          onChange={(e) =>
                            updateCloudinaryField(
                              'desktopWidth',
                              e.target.value ? Number(e.target.value) : undefined
                            )
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-slate-100"
                        >
                          <option value="">Auto (1280px)</option>
                          <option value="960">960 px</option>
                          <option value="1280">1280 px</option>
                          <option value="1600">1600 px</option>
                          <option value="1920">1920 px</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
                          Ancho entrega Móvil (w_ px)
                        </label>
                        <select
                          value={cloudinaryConfig?.mobileWidth ?? ''}
                          onChange={(e) =>
                            updateCloudinaryField(
                              'mobileWidth',
                              e.target.value ? Number(e.target.value) : undefined
                            )
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-slate-100"
                        >
                          <option value="">Auto (720px)</option>
                          <option value="480">480 px</option>
                          <option value="640">640 px</option>
                          <option value="720">720 px</option>
                          <option value="960">960 px</option>
                        </select>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
                            Ancho PC (px)
                          </label>
                          <input
                            type="number"
                            min={60}
                            max={3840}
                            step={10}
                            value={cloudinaryConfig?.desktopWidth ?? ''}
                            onChange={(e) =>
                              updateCloudinaryFields({
                                manualDimensionsMode: dimMode,
                                desktopWidth: parsePxInput(e.target.value),
                              })
                            }
                            placeholder="Ej: 1280"
                            className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-slate-100 placeholder:text-slate-500 outline-none focus:border-sky-400 tabular-nums"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
                            Alto PC (px)
                          </label>
                          <input
                            type="number"
                            min={60}
                            max={2400}
                            step={10}
                            value={cloudinaryConfig?.desktopHeight ?? ''}
                            onChange={(e) =>
                              updateCloudinaryFields({
                                manualDimensionsMode: dimMode,
                                desktopHeight: parsePxInput(e.target.value),
                              })
                            }
                            placeholder="Ej: 450"
                            className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-slate-100 placeholder:text-slate-500 outline-none focus:border-sky-400 tabular-nums"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
                            Ancho Móvil (px)
                          </label>
                          <input
                            type="number"
                            min={60}
                            max={1920}
                            step={10}
                            value={cloudinaryConfig?.mobileWidth ?? ''}
                            onChange={(e) =>
                              updateCloudinaryFields({
                                manualDimensionsMode: dimMode,
                                mobileWidth: parsePxInput(e.target.value),
                              })
                            }
                            placeholder="Auto PC"
                            className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-slate-100 placeholder:text-slate-500 outline-none focus:border-sky-400 tabular-nums"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
                            Alto Móvil (px)
                          </label>
                          <input
                            type="number"
                            min={60}
                            max={1920}
                            step={10}
                            value={cloudinaryConfig?.mobileHeight ?? ''}
                            onChange={(e) =>
                              updateCloudinaryFields({
                                manualDimensionsMode: dimMode,
                                mobileHeight: parsePxInput(e.target.value),
                              })
                            }
                            placeholder="Auto adaptable"
                            className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-slate-100 placeholder:text-slate-500 outline-none focus:border-sky-400 tabular-nums"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="text-[9.5px] font-semibold text-slate-400 mr-0.5">
                            Rápidos:
                          </span>
                          {(
                            [
                              { label: '1280×420', dw: 1280, dh: 420, mw: 720, mh: 360 },
                              { label: '1600×500', dw: 1600, dh: 500, mw: 720, mh: 400 },
                              { label: '800×450', dw: 800, dh: 450, mw: 640, mh: 360 },
                              { label: '600×600', dw: 600, dh: 600, mw: 480, mh: 480 },
                            ] as const
                          ).map((sz) => (
                            <button
                              key={sz.label}
                              type="button"
                              onClick={() =>
                                updateCloudinaryFields({
                                  manualDimensionsMode: dimMode,
                                  desktopWidth: sz.dw,
                                  desktopHeight: sz.dh,
                                  mobileWidth: sz.mw,
                                  mobileHeight: sz.mh,
                                })
                              }
                              className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[9.5px] font-bold text-slate-200 tabular-nums cursor-pointer"
                            >
                              {sz.label}
                            </button>
                          ))}
                        </div>

                        {(cloudinaryConfig?.desktopWidth ||
                          cloudinaryConfig?.desktopHeight ||
                          cloudinaryConfig?.mobileWidth ||
                          cloudinaryConfig?.mobileHeight) && (
                          <button
                            type="button"
                            onClick={() =>
                              updateCloudinaryFields({
                                desktopWidth: undefined,
                                desktopHeight: undefined,
                                mobileWidth: undefined,
                                mobileHeight: undefined,
                              })
                            }
                            className="px-2 py-0.5 rounded bg-rose-950/60 hover:bg-rose-900/70 border border-rose-700/50 text-[9.5px] font-bold text-rose-200 cursor-pointer"
                          >
                            Limpiar px
                          </button>
                        )}
                      </div>

                      <p className="text-[10px] text-slate-400 leading-snug">
                        {dimMode === 'adaptive'
                          ? 'En modo adaptable, el ancho y alto en píxeles mantienen su proporción exacta y se reducen automáticamente en pantallas o contenedores más chicos sin deformarse.'
                          : 'En modo fijo, se respetan los píxeles exactos indicados (limitados al 100% del ancho de pantalla para evitar desbordes).'}
                      </p>
                    </div>
                  )}
                </div>
              );
            })()}

            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
                Parámetros Cloudinary extra (opcional, separados por coma)
              </label>
              <input
                type="text"
                value={cloudinaryConfig?.customTransform || ''}
                onChange={(e) =>
                  updateCloudinaryField(
                    'customTransform',
                    e.target.value || undefined
                  )
                }
                placeholder={
                  isImageMode
                    ? 'Ej: e_sharpen:50,e_improve'
                    : 'Ej: so_0,eo_12,e_sharpen:50'
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-mono text-slate-100 placeholder:text-slate-500 outline-none focus:border-sky-400"
              />
            </div>

            {isCloudinaryDesktop || isCloudinaryMobile ? (
              <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-2 space-y-1 text-[10px] font-mono text-slate-300">
                {previewDesktopUrl && (
                  <div className="truncate" title={previewDesktopUrl}>
                    <span className="text-sky-400 font-bold">PC: </span>
                    <span>{previewDesktopUrl}</span>
                  </div>
                )}
                {previewMobileUrl && (
                  <div className="truncate" title={previewMobileUrl}>
                    <span className="text-emerald-400 font-bold">Móvil: </span>
                    <span>{previewMobileUrl}</span>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-[10.5px] text-slate-400 leading-snug">
                El modo de recorte (<code className="text-sky-300">c_fill</code> / <code className="text-sky-300">c_fit</code>), punto de enfoque (<code className="text-sky-300">g_</code>) y proporción se aplican en tiempo real en PC y Móvil. Con enlaces de Cloudinary (<code className="text-sky-300">res.cloudinary.com/...</code>), los parámetros se inyectan además en la URL.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
