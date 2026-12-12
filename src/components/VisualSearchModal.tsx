import { Camera, ImagePlus, Loader2, Search, Sparkles, Upload, X, AlertCircle, ArrowRight, RotateCcw } from 'lucide-react';

import * as types from '../types';
import { OptimizedImage } from './OptimizedImage';
import { compressImageFile } from '../services/imageCompression';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

interface VisualSearchResult {
  detectedObject: string;
  searchQuery: string;
  suggestedCategory: string;
  matchedProductIds: string[];
  confidence: string;
}

interface VisualSearchModalProps {
  isOpen: boolean;
  products: types.Product[];
  onClose: () => void;
  onSelectProduct: (product: types.Product) => void;
  onApplySearch: (searchQuery: string, suggestedCategory?: string) => void;
}

async function compressImageForVisualSearch(
  file: File
): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  const compressed = await compressImageFile(file, {
    maxDimension: 800,
    initialQuality: 0.84,
    minQuality: 0.65,
    targetMaxBytes: 180 * 1024,
    preserveSvg: false,
  });

  if (compressed.dataUrl && compressed.dataUrl.includes(',')) {
    const base64 = compressed.dataUrl.split(',')[1] || '';
    const mimeType =
      compressed.format === 'webp' ? 'image/webp' : 'image/jpeg';
    return {
      base64,
      mimeType,
      previewUrl: compressed.dataUrl,
    };
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
      el.src = objectUrl;
    });

    const maxSide = 800;
    const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('No se pudo preparar la imagen para analizar.');
    }

    ctx.drawImage(img, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
    const base64 = dataUrl.split(',')[1] || '';

    return {
      base64,
      mimeType: 'image/jpeg',
      previewUrl: dataUrl,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export const VisualSearchModal: React.FC<VisualSearchModalProps> = ({
  isOpen,
  products,
  onClose,
  onSelectProduct,
  onApplySearch,
}) => {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const analyzeAbortRef = useRef<AbortController | null>(null);
  const analyzeRequestIdRef = useRef(0);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<VisualSearchResult | null>(null);

  const abortInFlightAnalysis = useCallback(() => {
    analyzeRequestIdRef.current += 1;
    if (analyzeAbortRef.current) {
      analyzeAbortRef.current.abort();
      analyzeAbortRef.current = null;
    }
  }, []);

  const resetState = useCallback(() => {
    abortInFlightAnalysis();
    setPreviewUrl(null);
    setIsAnalyzing(false);
    setIsDragOver(false);
    setErrorMessage(null);
    setResult(null);
  }, [abortInFlightAnalysis]);

  useEffect(() => {
    if (!isOpen) {
      abortInFlightAnalysis();
      setIsAnalyzing(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, abortInFlightAnalysis]);

  useEffect(() => {
    return () => {
      abortInFlightAnalysis();
    };
  }, [abortInFlightAnalysis]);

  const analyzeFile = useCallback(async (file: File) => {
    if (
      file.type &&
      !file.type.startsWith('image/') &&
      !/\.(jpe?g|png|webp|gif|heic|heif)$/i.test(file.name)
    ) {
      setErrorMessage(
        'Por favor seleccioná un archivo de imagen válido (JPG, PNG, WebP o GIF).'
      );
      return;
    }

    abortInFlightAnalysis();

    const requestId = ++analyzeRequestIdRef.current;
    const controller = new AbortController();
    analyzeAbortRef.current = controller;

    setIsAnalyzing(true);
    setErrorMessage(null);
    setResult(null);

    try {
      const compressed = await compressImageForVisualSearch(file);
      if (controller.signal.aborted || analyzeRequestIdRef.current !== requestId) return;

      if (!compressed.base64) {
        const msg = 'No se pudo codificar la imagen seleccionada en base64.';
        console.error('[VisualSearchModal] Compresión sin base64:', {
          fileName: file.name,
          fileType: file.type,
          fileSize: file.size,
        });
        throw new Error(msg);
      }

      setPreviewUrl(compressed.previewUrl);

      const activeCatalog = products
        .filter((p) => p.isActive !== false)
        .map((p) => ({
          id: p.id,
          title: p.title,
          category: p.category,
          categoryLabel: p.categoryLabel,
        }));

      const requestBody = JSON.stringify({
        imageBase64: compressed.base64,
        mimeType: compressed.mimeType,
        catalog: activeCatalog,
      });

      const sendVisualSearchPost = async (targetUrl: string): Promise<Response> => {
        const timeoutController = new AbortController();
        const timeoutId = window.setTimeout(() => {
          timeoutController.abort();
        }, 35_000);
        const onParentAbort = () => timeoutController.abort();
        controller.signal.addEventListener('abort', onParentAbort, { once: true });

        try {
          return await fetch(targetUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Requested-With': 'XMLHttpRequest',
            },
            body: requestBody,
            credentials: 'same-origin',
            cache: 'no-store',
            signal: timeoutController.signal,
          });
        } finally {
          window.clearTimeout(timeoutId);
          controller.signal.removeEventListener('abort', onParentAbort);
        }
      };

      let httpResponse = await sendVisualSearchPost('/api/visual-search');

      // Si un proxy o dominio (ej. www <-> raíz) hizo redirect 301/302 convirtiendo POST en GET (405),
      // reintentar el POST directamente sobre la URL final ya resuelta.
      if (
        httpResponse.status === 405 &&
        httpResponse.redirected &&
        httpResponse.url &&
        !controller.signal.aborted
      ) {
        httpResponse = await sendVisualSearchPost(httpResponse.url);
      }

      if (controller.signal.aborted || analyzeRequestIdRef.current !== requestId) return;

      const rawText = await httpResponse.text();
      let parsedData:
        | (Partial<VisualSearchResult> & {
            ok?: boolean;
            error?: string;
            code?: string;
            details?: string;
            suggestedCatalog?: Array<{ data?: string }>;
          })
        | null = null;
      if (rawText) {
        try {
          parsedData = JSON.parse(rawText);
        } catch {
          parsedData = null;
        }
      }

      const data = parsedData || {};
      if (!httpResponse.ok || data.ok === false) {
        const serverMessage =
          typeof data.error === 'string' && data.error.trim()
            ? data.error.trim()
            : '';
        const serverDetails =
          typeof data.details === 'string' && data.details.trim()
            ? data.details.trim()
            : '';

        console.error('[VisualSearchModal] Error en /api/visual-search:', {
          status: httpResponse.status,
          url: httpResponse.url,
          redirected: httpResponse.redirected,
          code: data.code,
          error: serverMessage || httpResponse.statusText,
          details: serverDetails || undefined,
          rawText: !parsedData ? rawText : undefined,
        });

        throw new Error(
          httpResponse.status === 413
            ? serverMessage ||
              'La imagen es demasiado grande. Probá con otra más liviana.'
            : serverMessage ||
              `Error del servidor (${httpResponse.status || 'desconocido'}) al analizar la imagen.`
        );
      }

      setResult({
        detectedObject: data.detectedObject || 'Artículo detectado',
        searchQuery: data.searchQuery || data.detectedObject || '',
        suggestedCategory:
          data.suggestedCategory || data.suggestedCatalog?.[0]?.data || 'all',
        matchedProductIds: Array.isArray(data.matchedProductIds)
          ? data.matchedProductIds
          : [],
        confidence: data.confidence || 'media',
      });
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof DOMException && err.name === 'AbortError')
      ) {
        return;
      }
      if (analyzeRequestIdRef.current === requestId) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Ocurrió un error al buscar por foto. Intentá nuevamente.'
        );
      }
    } finally {
      if (analyzeRequestIdRef.current === requestId) {
        setIsAnalyzing(false);
        if (analyzeAbortRef.current === controller) {
          analyzeAbortRef.current = null;
        }
      }
    }
  }, [products, abortInFlightAnalysis]);

  // Soporte de pegado rápido en escritorio (Ctrl+V / Cmd+V)
  useEffect(() => {
    if (!isOpen) return;
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const pastedFile = item.getAsFile();
          if (pastedFile) {
            e.preventDefault();
            void analyzeFile(pastedFile);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isOpen, analyzeFile]);

  const matchedProducts = useMemo(() => {
    if (!result) return [];
    const byId = new Map(products.map((p) => [p.id, p]));
    const ordered: types.Product[] = [];

    for (const id of result.matchedProductIds) {
      const match = byId.get(id);
      if (match && match.isActive !== false && !ordered.some((o) => o.id === match.id)) {
        ordered.push(match);
      }
    }

    if (ordered.length === 0 && result.searchQuery) {
      const q = result.searchQuery.toLowerCase();
      products
        .filter(
          (p) =>
            p.isActive !== false &&
            (p.title.toLowerCase().includes(q) ||
              p.categoryLabel.toLowerCase().includes(q) ||
              p.category === result.suggestedCategory)
        )
        .slice(0, 4)
        .forEach((p) => ordered.push(p));
    }

    return ordered.slice(0, 4);
  }, [result, products]);

  if (!isOpen) return null;

  const formatARS = (value: number) =>
    new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      maximumFractionDigits: 0,
    }).format(value);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center glass-modal-backdrop p-0 sm:p-4 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="visual-search-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg glass-modal-shell rounded-t-3xl sm:rounded-2xl overflow-hidden max-h-[92vh] flex flex-col animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 glass-modal-header flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-sky-500/15 border border-sky-400/25 text-[#0284C7] dark:text-sky-400 flex items-center justify-center shrink-0">
              <Camera className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2
                id="visual-search-title"
                className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate"
              >
                Buscador por foto
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Sacá una foto o subí una imagen para encontrar artículos similares
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar buscador por foto"
            className="glass-btn-icon w-9 h-9 rounded-full text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Inputs ocultos para Cámara nativa (iOS/Android) y Galería / PC */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void analyzeFile(file);
          }}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void analyzeFile(file);
          }}
        />

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          {/* Action Buttons (Cámara en iOS/Android + Subir archivo en PC/Galería) */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={() => cameraInputRef.current?.click()}
              className="glass-btn-primary min-h-[48px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl disabled:opacity-60 text-white text-xs sm:text-sm font-bold active:scale-[0.98] cursor-pointer"
            >
              <Camera className="w-4 h-4 shrink-0" />
              <span>Sacar foto</span>
            </button>

            <button
              type="button"
              disabled={isAnalyzing}
              onClick={() => galleryInputRef.current?.click()}
              className="glass-btn-surface min-h-[48px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl disabled:opacity-60 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-bold active:scale-[0.98] cursor-pointer"
            >
              <ImagePlus className="w-4 h-4 text-[#0284C7] dark:text-sky-400 shrink-0" />
              <span>Elegir imagen</span>
            </button>
          </div>

          {/* Dropzone / Preview */}
          {!previewUrl ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) void analyzeFile(dropped);
              }}
              onClick={() => galleryInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  galleryInputRef.current?.click();
                }
              }}
              className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer ${
                isDragOver
                  ? 'border-[#0EA5E9] bg-sky-50 dark:bg-sky-950/30'
                  : 'border-slate-200 dark:border-slate-700 hover:border-[#0EA5E9] bg-slate-50/70 dark:bg-slate-800/40'
              }`}
            >
              <Upload className="w-7 h-7 mx-auto text-[#0284C7] dark:text-sky-400 mb-2" />
              <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200">
                Arrastrá una foto aquí o pegala con Ctrl+V
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Compatible con cámara en iOS/Android y archivos JPG, PNG o WebP en PC
              </p>
            </div>
          ) : (
            <div className="relative rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3 flex items-center gap-3">
              <img
                src={previewUrl}
                alt="Vista previa para búsqueda visual"
                className="w-20 h-20 rounded-lg object-cover border border-slate-200 dark:border-slate-700 bg-white shrink-0"
              />
              <div className="min-w-0 flex-1 space-y-1">
                {isAnalyzing ? (
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0284C7] dark:text-sky-400">
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>Identificando producto en la imagen...</span>
                  </div>
                ) : result ? (
                  <>
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950 text-[#0284C7] dark:text-sky-300 text-[10px] font-bold">
                      <Sparkles className="w-3 h-3" />
                      <span>Detectado</span>
                    </div>
                    <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">
                      {result.detectedObject}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      Búsqueda sugerida: &ldquo;{result.searchQuery}&rdquo;
                    </p>
                  </>
                ) : (
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Imagen lista
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={resetState}
                title="Probar con otra foto"
                aria-label="Probar con otra foto"
                className="glass-btn-icon p-2 rounded-lg text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Error alert */}
          {errorMessage && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 text-xs flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Matched Products */}
          {result && !isAnalyzing && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {matchedProducts.length > 0
                    ? 'Coincidencias en el catálogo'
                    : 'Sin coincidencia directa en stock'}
                </h3>
                {result.searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      onApplySearch(
                        result.searchQuery,
                        result.suggestedCategory
                      );
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>Filtrar catálogo</span>
                  </button>
                )}
              </div>

              {matchedProducts.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {matchedProducts.map((prod) => (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => {
                        onSelectProduct(prod);
                        onClose();
                      }}
                      className="flex items-center gap-2.5 p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#0EA5E9] bg-white dark:bg-slate-800/70 text-left transition-colors cursor-pointer group"
                    >
                      <div className="w-12 h-12 rounded-md bg-white border border-slate-100 dark:border-slate-700 p-1 shrink-0 overflow-hidden">
                        <OptimizedImage
                          src={prod.image}
                          alt={prod.title}
                          imageVariant="thumb"
                          width={48}
                          height={48}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 leading-tight group-hover:text-[#0284C7] dark:group-hover:text-sky-400">
                          {prod.title}
                        </p>
                        <p className="text-xs font-bold text-[#EA580C] dark:text-orange-400 mt-0.5 tabular-nums">
                          {formatARS(prod.price)}
                        </p>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0284C7] shrink-0" />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Podés aplicar la búsqueda sugerida o explorar la categoría relacionada.
                </p>
              )}

              {result.searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    onApplySearch(
                      result.searchQuery,
                      result.suggestedCategory
                    );
                    onClose();
                  }}
                  className="glass-btn-accent w-full min-h-[42px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-white text-xs sm:text-sm font-bold cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  <span>Buscar &ldquo;{result.searchQuery}&rdquo; en la tienda</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
