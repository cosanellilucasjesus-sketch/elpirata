import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  FileText,
  History,
  Loader2,
  Megaphone,
  Package,
  RotateCcw,
  Search,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { CategoryItem, Product } from '../../types';
import { workerFetchJson } from '../../utils/backgroundWorker';
import { getFirebaseAuthHeaders } from '../../firebase';

export interface OptimizedPromptOutput {
  seoTitle: string;
  metaDescription: string;
  seoKeywords: string[];
  optimizedDescription: string;
  bulletHighlights: string[];
  adHeadline: string;
  marketingHooks: string[];
  promptTemplateUsed: string;
}

interface SessionHistoryEntry {
  id: string;
  productTitle: string;
  createdAtLabel: string;
  tone: ToneOption;
  audience: AudienceOption;
  output: OptimizedPromptOutput;
}

type AudienceOption = 'consumidor-final' | 'mayorista' | 'ecommerce-ml';
type ToneOption = 'persuasivo' | 'profesional' | 'tecnico' | 'cercano-ar';

interface AdminPromptOptimizerProps {
  products: Product[];
  categories: CategoryItem[];
  storeName: string;
  onUpdateProduct: (product: Product) => void;
  onCreateProductWithCopy: (suggestedTitle: string, optimizedDescription: string) => void;
  showToast: (msg: string) => void;
}

const AUDIENCE_OPTIONS: Array<{ id: AudienceOption; label: string }> = [
  { id: 'consumidor-final', label: 'Consumidor final' },
  { id: 'mayorista', label: 'Mayorista' },
  { id: 'ecommerce-ml', label: 'Marketplace' },
];

const TONE_OPTIONS: Array<{ id: ToneOption; label: string }> = [
  { id: 'persuasivo', label: 'Persuasivo' },
  { id: 'profesional', label: 'Profesional' },
  { id: 'tecnico', label: 'Técnico' },
  { id: 'cercano-ar', label: 'Cercano AR' },
];

const EXAMPLE_DRAFT = {
  title: 'Auriculares Bluetooth TWS Pro con Cancelación de Ruido',
  category: 'Electrónica y Audio',
  description:
    'Auriculares inalámbricos bluetooth 5.3 con estuche de carga rápida USB-C, hasta 28 horas de batería total, resistencia al agua IPX5 para entrenar y micrófono dual para llamadas claras en la calle u oficina.',
  keywords: 'auriculares bluetooth tws, cancelación de ruido, carga rápida usb-c',
};

export const AdminPromptOptimizer: React.FC<AdminPromptOptimizerProps> = ({
  products,
  categories,
  storeName,
  onUpdateProduct,
  onCreateProductWithCopy,
  showToast,
}) => {
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [productTitle, setProductTitle] = useState<string>('');
  const [categoryLabel, setCategoryLabel] = useState<string>('');
  const [rawDescription, setRawDescription] = useState<string>('');
  const [focusKeywords, setFocusKeywords] = useState<string>('');
  const [targetAudience, setTargetAudience] = useState<AudienceOption>('consumidor-final');
  const [tone, setTone] = useState<ToneOption>('persuasivo');

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<OptimizedPromptOutput | null>(null);
  const [editableDescription, setEditableDescription] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [history, setHistory] = useState<SessionHistoryEntry[]>([]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || null,
    [products, selectedProductId]
  );

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => {
      if (c.id !== 'all') map.set(c.id, c.label);
    });
    return map;
  }, [categories]);

  const handleSelectCatalogProduct = (id: string) => {
    setSelectedProductId(id);
    setErrorMessage(null);
    if (!id) return;
    const found = products.find((p) => p.id === id);
    if (!found) return;
    setProductTitle(found.title);
    setCategoryLabel(found.categoryLabel || categoryMap.get(found.category) || found.category);
    setRawDescription(found.description || found.title);
    if (found.specs?.length) {
      setFocusKeywords(
        found.specs
          .slice(0, 4)
          .map((s) => `${s.name} ${s.value}`.trim())
          .join(', ')
      );
    } else {
      setFocusKeywords('');
    }
  };

  const handleLoadExample = () => {
    setSelectedProductId('');
    setProductTitle(EXAMPLE_DRAFT.title);
    setCategoryLabel(EXAMPLE_DRAFT.category);
    setRawDescription(EXAMPLE_DRAFT.description);
    setFocusKeywords(EXAMPLE_DRAFT.keywords);
    setErrorMessage(null);
  };

  const handleClear = () => {
    setSelectedProductId('');
    setProductTitle('');
    setCategoryLabel('');
    setRawDescription('');
    setFocusKeywords('');
    setErrorMessage(null);
    setResult(null);
    setEditableDescription('');
  };

  const optimizeAbortRef = useRef<AbortController | null>(null);
  const copyResetTimerRef = useRef<number | null>(null);
  const isOptimizerMountedRef = useRef(true);

  useEffect(() => {
    isOptimizerMountedRef.current = true;
    return () => {
      isOptimizerMountedRef.current = false;
      if (copyResetTimerRef.current !== null) {
        window.clearTimeout(copyResetTimerRef.current);
      }
      if (optimizeAbortRef.current) {
        optimizeAbortRef.current.abort();
        optimizeAbortRef.current = null;
      }
    };
  }, []);

  const handleCopy = async (key: string, text: string, label: string) => {
    const clean = text.trim();
    if (!clean) return;
    try {
      await navigator.clipboard.writeText(clean);
      setCopiedKey(key);
      showToast(`${label} copiado al portapapeles`);
      if (copyResetTimerRef.current !== null) {
        window.clearTimeout(copyResetTimerRef.current);
      }
      copyResetTimerRef.current = window.setTimeout(() => {
        copyResetTimerRef.current = null;
        if (isOptimizerMountedRef.current) {
          setCopiedKey((curr) => (curr === key ? null : curr));
        }
      }, 1800);
    } catch {
      showToast('No se pudo copiar automáticamente al portapapeles');
    }
  };

  const handleOptimizeSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanedDraft = rawDescription.trim();
    if (cleanedDraft.length < 8) {
      setErrorMessage(
        'Escribí al menos una frase descriptiva del producto (mínimo 8 caracteres) para que Gemini pueda optimizarla.'
      );
      return;
    }

    if (optimizeAbortRef.current) {
      optimizeAbortRef.current.abort();
    }
    const controller = new AbortController();
    optimizeAbortRef.current = controller;

    setIsGenerating(true);
    setErrorMessage(null);

    try {
      const headers = await getFirebaseAuthHeaders({
        'Content-Type': 'application/json',
      });
      const response = await workerFetchJson<{
        ok?: boolean;
        error?: string;
        result?: OptimizedPromptOutput;
      }>('/api/gemini/optimize-prompt', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          productTitle: productTitle.trim(),
          categoryLabel: categoryLabel.trim(),
          rawDescription: cleanedDraft,
          targetAudience,
          tone,
          focusKeywords: focusKeywords.trim(),
          brandContext: storeName || 'El Pirata CBA',
        }),
        signal: controller.signal,
        timeoutMs: 35_000,
      });

      if (controller.signal.aborted || !isOptimizerMountedRef.current) return;
      const payload = response.data || {};

      if (!response.ok || !payload.ok || !payload.result) {
        throw new Error(
          payload.error || 'No se pudo generar la optimización con Gemini.'
        );
      }

      setResult(payload.result);
      setEditableDescription(payload.result.optimizedDescription);
      setHistory((prev) => [
        {
          id: `opt-${Date.now()}`,
          productTitle:
            payload.result?.seoTitle || productTitle.trim() || 'Descripción optimizada',
          createdAtLabel: new Date().toLocaleTimeString('es-AR', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          tone,
          audience: targetAudience,
          output: payload.result!,
        },
        ...prev.slice(0, 5),
      ]);
      showToast('Versión optimizada para SEO y marketing generada con Gemini');
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al consultar la API de Gemini.';
      setErrorMessage(message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApplyToSelectedProduct = (applyTitleToo = false) => {
    if (!selectedProduct || !result) return;
    const nextDescription = editableDescription.trim() || result.optimizedDescription;
    if (!nextDescription) return;

    const updated: Product = {
      ...selectedProduct,
      title: applyTitleToo && result.seoTitle ? result.seoTitle : selectedProduct.title,
      description: nextDescription,
    };
    onUpdateProduct(updated);
    showToast(
      applyTitleToo
        ? `Título SEO y descripción aplicados a "${updated.title.slice(0, 32)}"`
        : `Descripción optimizada aplicada a "${updated.title.slice(0, 32)}"`
    );
  };

  const seoTitleLen = result?.seoTitle.length ?? 0;
  const metaDescLen = result?.metaDescription.length ?? 0;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-[#0EA5E9] shrink-0" />
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight text-balance">
              Optimizador de Prompts
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Redactá o seleccioná un producto del catálogo y generá automáticamente textos listos para posicionamiento SEO y campañas de marketing con Gemini.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleLoadExample}
            className="min-h-[38px] px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Cargar ejemplo
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Limpiar</span>
          </button>
        </div>
      </div>

      {/* Main Two-Column Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Composer & Prompt Inputs */}
        <form
          onSubmit={handleOptimizeSubmit}
          className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="prompt-optimizer-product-select"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Cargar producto existente (opcional)
            </label>
            <select
              id="prompt-optimizer-product-select"
              value={selectedProductId}
              onChange={(e) => handleSelectCatalogProduct(e.target.value)}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-[#0EA5E9]"
            >
              <option value="">Escribir descripción nueva desde cero...</option>
              {products.map((prod) => (
                <option key={prod.id} value={prod.id}>
                  {prod.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="prompt-optimizer-title"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Nombre del producto
              </label>
              <input
                id="prompt-optimizer-title"
                type="text"
                value={productTitle}
                onChange={(e) => setProductTitle(e.target.value)}
                placeholder="Ej: Taladro Percutor 800W..."
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-[#0EA5E9]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="prompt-optimizer-category"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Categoría
              </label>
              <input
                id="prompt-optimizer-category"
                type="text"
                value={categoryLabel}
                onChange={(e) => setCategoryLabel(e.target.value)}
                placeholder="Ej: Herramientas, Electrónica..."
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-[#0EA5E9]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="prompt-optimizer-draft"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Descripción base o características clave
              </label>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {rawDescription.length} caracteres
              </span>
            </div>
            <textarea
              id="prompt-optimizer-draft"
              rows={5}
              value={rawDescription}
              onChange={(e) => setRawDescription(e.target.value)}
              placeholder="Describí qué es el producto, sus materiales, medidas, potencia, usos principales y qué problema resuelve..."
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs leading-relaxed text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-[#0EA5E9] resize-y"
            />
          </div>

          {/* Target Audience Segmented Control */}
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Enfoque de audiencia
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              {AUDIENCE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTargetAudience(opt.id)}
                  className={`min-h-[34px] px-2 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                    targetAudience === opt.id
                      ? 'bg-white dark:bg-slate-700 text-[#0284C7] dark:text-sky-300 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tone Segmented Control */}
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Tono de redacción
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              {TONE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTone(opt.id)}
                  className={`min-h-[34px] px-2 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                    tone === opt.id
                      ? 'bg-white dark:bg-slate-700 text-[#0284C7] dark:text-sky-300 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="prompt-optimizer-keywords"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Palabras clave foco (opcional)
            </label>
            <input
              id="prompt-optimizer-keywords"
              type="text"
              value={focusKeywords}
              onChange={(e) => setFocusKeywords(e.target.value)}
              placeholder="Ej: envío gratis, garantía oficial, uso profesional..."
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-[#0EA5E9]"
            />
          </div>

          <button
            type="submit"
            disabled={isGenerating}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 disabled:opacity-60 text-[#4BA2B6] text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Optimizando con Gemini...</span>
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4" />
                <span>Optimizar para SEO y Marketing</span>
              </>
            )}
          </button>

          {history.length > 0 && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <History className="w-3.5 h-3.5 text-[#0EA5E9]" />
                <span>Optimizaciones recientes en esta sesión</span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {history.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      setResult(entry.output);
                      setEditableDescription(entry.output.optimizedDescription);
                    }}
                    className="w-full py-2 text-left flex items-center justify-between gap-2 hover:text-[#0EA5E9] transition-colors cursor-pointer"
                  >
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                      {entry.productTitle}
                    </span>
                    <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                      {entry.createdAtLabel}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>

        {/* Right Column: Generated SEO & Marketing Output */}
        <div className="xl:col-span-7 space-y-5">
          {errorMessage && (
            <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl p-4 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-rose-800 dark:text-rose-200">
                    No se pudo completar la optimización
                  </p>
                  <p className="text-xs text-rose-700 dark:text-rose-300">
                    {errorMessage}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleOptimizeSubmit()}
                className="px-3 py-1.5 rounded-lg bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Reintentar
              </button>
            </div>
          )}

          {isGenerating && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 animate-pulse">
              <div className="space-y-2">
                <div className="h-4 w-44 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-10 w-full rounded-lg bg-slate-100 dark:bg-slate-800/70" />
              </div>
              <div className="space-y-2">
                <div className="h-4 w-56 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-28 w-full rounded-lg bg-slate-100 dark:bg-slate-800/70" />
              </div>
              <div className="space-y-2">
                <div className="h-4 w-48 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-16 w-full rounded-lg bg-slate-100 dark:bg-slate-800/70" />
              </div>
            </div>
          )}

          {!isGenerating && !result && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-[#0EA5E9] flex items-center justify-center mx-auto">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Listo para optimizar tus fichas y campañas
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Cargá un producto existente o escribí un borrador a la izquierda. Gemini generará título SEO, meta descripción, palabras clave, descripción orientada a ventas y ganchos para redes y WhatsApp.
                </p>
              </div>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleLoadExample}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Probar con un borrador de ejemplo</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {!isGenerating && result && (
            <div className="space-y-5">
              {/* SEO Output Section */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Search className="w-4 h-4 text-[#0EA5E9]" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Optimización SEO para Buscadores
                    </h3>
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    Título {seoTitleLen}/68 · Meta {metaDescLen}/158
                  </span>
                </div>

                {/* SEO Title */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Título SEO sugerido
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy('seoTitle', result.seoTitle, 'Título SEO')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer whitespace-nowrap"
                    >
                      {copiedKey === 'seoTitle' ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedKey === 'seoTitle' ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>
                  <p className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 text-sm font-bold text-slate-900 dark:text-white">
                    {result.seoTitle}
                  </p>
                </div>

                {/* Meta Description */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Meta descripción
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy('metaDescription', result.metaDescription, 'Meta descripción')
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer whitespace-nowrap"
                    >
                      {copiedKey === 'metaDescription' ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedKey === 'metaDescription' ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>
                  <p className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                    {result.metaDescription}
                  </p>
                </div>

                {/* Keywords (Clean Unboxed Typographic Metadata) */}
                {result.seoKeywords.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Palabras clave sugeridas
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            'keywords',
                            result.seoKeywords.join(', '),
                            'Listado de palabras clave'
                          )
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer whitespace-nowrap"
                      >
                        {copiedKey === 'keywords' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedKey === 'keywords' ? 'Copiado' : 'Copiar todas'}</span>
                      </button>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-mono">
                      {result.seoKeywords.join(' · ')}
                    </p>
                  </div>
                )}
              </div>

              {/* Marketing & Catalog Description Section */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-[#EA580C]" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Descripción E-Commerce y Marketing
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          'optimizedDescription',
                          editableDescription,
                          'Descripción optimizada'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
                    >
                      {copiedKey === 'optimizedDescription' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>Copiar descripción</span>
                    </button>

                    {selectedProduct ? (
                      <button
                        type="button"
                        onClick={() => handleApplyToSelectedProduct(false)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        <Package className="w-3.5 h-3.5" />
                        <span>Aplicar al producto</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onCreateProductWithCopy(
                            result.seoTitle || productTitle,
                            editableDescription
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        <Package className="w-3.5 h-3.5" />
                        <span>Crear producto con este texto</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Editable Optimized Description */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="prompt-optimizer-output-desc"
                      className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Descripción lista para publicar (editable)
                    </label>
                    {selectedProduct && (
                      <button
                        type="button"
                        onClick={() => handleApplyToSelectedProduct(true)}
                        className="text-[11px] font-semibold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer"
                      >
                        Aplicar también título SEO al producto
                      </button>
                    )}
                  </div>
                  <textarea
                    id="prompt-optimizer-output-desc"
                    rows={6}
                    value={editableDescription}
                    onChange={(e) => setEditableDescription(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs leading-relaxed text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-[#0EA5E9] resize-y"
                  />
                </div>

                {/* Key Selling Points */}
                {result.bulletHighlights.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Puntos clave de conversión
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            'bullets',
                            result.bulletHighlights.map((b) => `- ${b}`).join('\n'),
                            'Puntos clave'
                          )
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer whitespace-nowrap"
                      >
                        {copiedKey === 'bullets' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>Copiar lista</span>
                      </button>
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                      {result.bulletHighlights.map((bullet, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Ad Headline & Marketing Hooks */}
                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Titular sugerido para banner o anuncio
                    </span>
                    <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80">
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {result.adHeadline}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy('adHeadline', result.adHeadline, 'Titular de anuncio')
                        }
                        className="text-xs font-semibold text-[#0284C7] dark:text-sky-400 hover:underline shrink-0 cursor-pointer"
                      >
                        {copiedKey === 'adHeadline' ? 'Copiado' : 'Copiar'}
                      </button>
                    </div>
                  </div>

                  {result.marketingHooks.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Variantes cortas para WhatsApp, Instagram y anuncios
                      </span>
                      <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                        {result.marketingHooks.map((hook, idx) => (
                          <div
                            key={idx}
                            className="p-3 flex items-start justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/40"
                          >
                            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                              {hook}
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(`hook-${idx}`, hook, `Copy #${idx + 1}`)
                              }
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] dark:text-sky-400 hover:underline shrink-0 cursor-pointer"
                            >
                              {copiedKey === `hook-${idx}` ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>Copiar</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Reusable Prompt Formula */}
                {result.promptTemplateUsed && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                        <FileText className="w-3.5 h-3.5 text-[#0EA5E9]" />
                        <span>Prompt optimizado reutilizable</span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            'promptTemplate',
                            result.promptTemplateUsed,
                            'Prompt maestro'
                          )
                        }
                        className="text-xs font-semibold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer"
                      >
                        {copiedKey === 'promptTemplate' ? 'Copiado' : 'Copiar prompt'}
                      </button>
                    </div>
                    <p className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-[11px] font-mono leading-relaxed text-slate-600 dark:text-slate-300">
                      {result.promptTemplateUsed}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
