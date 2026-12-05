import {
  compressImageToWebp,
  WebpCompressionResult,
} from './imageValidation';

export const compressCategoryImageFileDetailed = async (
  file: File,
  maxSize = 1080
): Promise<WebpCompressionResult> => {
  const targetMaxBytes =
    maxSize <= 480
      ? 90 * 1024
      : maxSize >= 1200
        ? 280 * 1024
        : 210 * 1024;

  return compressImageToWebp(file, {
    maxDimension: maxSize,
    initialQuality: maxSize >= 1200 ? 0.86 : 0.84,
    minQuality: 0.62,
    targetMaxBytes,
  });
};

export const compressCategoryImageFile = async (
  file: File,
  maxSize = 1080
): Promise<string> => {
  const result = await compressCategoryImageFileDetailed(file, maxSize);
  return result.dataUrl;
};
