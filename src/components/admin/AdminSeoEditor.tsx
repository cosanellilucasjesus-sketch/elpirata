import React, { useState, useEffect, useMemo } from 'react';
import {
  Globe,
  Search,
  Share2,
  Check,
  RotateCcw,
  Copy,
  Code2,
  Sparkles,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Link2,
} from 'lucide-react';
import { DEFAULT_SEO_SETTINGS, SeoSettings } from '../../data/adminMockData';
import { UploadedImage } from '../../types';
import {
  buildStoreJsonLd,
  resolveAbsoluteAssetUrl,
  resolveCanonicalUrl,
} from '../../utils/seoManager';

interface AdminSeoEditorProps {
  seoSettings: SeoSettings;
  storeName: string;
  uploadedImages: UploadedImage[];
  onSaveSeo: (next: SeoSettings) => void;
  showToast: (msg: string) => void;
}

const PRESET_OG_IMAGES = [
  { label: 'Logo Oficial 512px', url: '/pwa-512x512.png' },
  { label: 'Banner / Portada Tienda', url: '/assets/aistudio/1794456050777_22d370c3.jpg' },
];

const SUGGESTED_KEYWORDS = [
  'importadora china',
  'mayorista córdoba',
  'electrónica importada',
  'herramientas inalámbricas',
  'iluminación led',
  'envíos a todo el país',
];

const getLengthStatus = (len: number, min: number, max: number) => {
  if (len === 0) {
    return {
      label: 'Vacío',
      tone: 'text-rose-500',
      bar: 'bg-rose-500',
      ok: false,
    };
  }
  if (len < min) {
    return {
      label: `Corto (recomendado ${min}–${max})`,
      tone: 'text-amber-500',
      bar: 'bg-amber-500',
      ok: false,
    };
  }
  if (len > max) {
    return {
      label: `Largo (puede truncarse > ${max})`,
      tone: 'text-amber-500',
      bar: 'bg-amber-500',
      ok: false,
    };
  }
  return {
    label: `Longitud óptima (${min}–${max})`,
    tone: 'text-emerald-600 dark:text-emerald-400',
    bar: 'bg-emerald-500',
    ok: true,
  };
};

export const AdminSeoEditor: React.FC<AdminSeoEditorProps> = ({
  seoSettings,
  storeName,
  uploadedImages,
  onSaveSeo,
  showToast,
}) => {
  const [form, setForm] = useState<SeoSettings>(seoSettings);
  const [syncOgWithBase, setSyncOgWithBase] = useState<boolean>(
    () =>
      seoSettings.ogTitle === seoSettings.title &&
      seoSettings.ogDescription === seoSettings.description
  );
  const [showCodePreview, setShowCodePreview] = useState(false);

  useEffect(() => {
    setForm(seoSettings);
  }, [seoSettings]);

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(seoSettings),
    [form, seoSettings]
  );

  const resolvedCanonical = useMemo(
    () => resolveCanonicalUrl(form.canonicalUrl),
    [form.canonicalUrl]
  );

  const displayHost = useMemo(() => {
    try {
      const u = new URL(resolvedCanonical);
      return u.host;
    } catch {
      return 'elpiratacba.com.ar';
    }
  }, [resolvedCanonical]);

  const effectiveOgTitle = (syncOgWithBase ? form.title : form.ogTitle).trim() || form.title.trim();
  const effectiveOgDescription =
    (syncOgWithBase ? form.description : form.ogDescription).trim() || form.description.trim();
  const resolvedOgImage = useMemo(
    () => resolveAbsoluteAssetUrl(form.ogImage || '/pwa-512x512.png'),
    [form.ogImage]
  );

  const titleStatus = getLengthStatus(form.title.trim().length, 30, 60);
  const descStatus = getLengthStatus(form.description.trim().length, 120, 160);
  const ogTitleStatus = getLengthStatus(effectiveOgTitle.length, 30, 60);
  const ogDescStatus = getLengthStatus(effectiveOgDescription.length, 100, 160);

  const seoScore = useMemo(() => {
    let score = 0;
    if (titleStatus.ok) score += 25;
    else if (form.title.trim().length >= 15) score += 15;

    if (descStatus.ok) score += 25;
    else if (form.description.trim().length >= 60) score += 15;

    if (effectiveOgTitle.length >= 15 && effectiveOgDescription.length >= 40) score += 20;
    if (form.ogImage.trim().length > 0) score += 15;
    if (form.robots === 'index, follow' && form.enableJsonLd) score += 15;
    else if (form.robots === 'index, follow') score += 8;
    return Math.min(100, score);
  }, [
    titleStatus.ok,
    descStatus.ok,
    form.title,
    form.description,
    effectiveOgTitle,
    effectiveOgDescription,
    form.ogImage,
    form.robots,
    form.enableJsonLd,
  ]);

  const generatedMetaHtml = useMemo(() => {
    const safeTitle = form.title.trim() || DEFAULT_SEO_SETTINGS.title;
    const safeDesc = form.description.trim() || DEFAULT_SEO_SETTINGS.description;
    const safeOgTitle = effectiveOgTitle || safeTitle;
    const safeOgDesc = effectiveOgDescription || safeDesc;
    const safeSiteName = form.ogSiteName.trim() || storeName || DEFAULT_SEO_SETTINGS.ogSiteName;

    const lines = [
      `<title>${safeTitle}</title>`,
      `<meta name="description" content="${safeDesc}" />`,
      form.keywords.trim()
        ? `<meta name="keywords" content="${form.keywords.trim()}" />`
        : null,
      `<meta name="robots" content="${form.robots}" />`,
      resolvedCanonical ? `<link rel="canonical" href="${resolvedCanonical}" />` : null,
      `<meta property="og:type" content="website" />`,
      `<meta property="og:site_name" content="${safeSiteName}" />`,
      `<meta property="og:title" content="${safeOgTitle}" />`,
      `<meta property="og:description" content="${safeOgDesc}" />`,
      resolvedOgImage ? `<meta property="og:image" content="${resolvedOgImage}" />` : null,
      resolvedCanonical ? `<meta property="og:url" content="${resolvedCanonical}" />` : null,
      `<meta name="twitter:card" content="${form.twitterCard}" />`,
      `<meta name="twitter:title" content="${safeOgTitle}" />`,
      `<meta name="twitter:description" content="${safeOgDesc}" />`,
      resolvedOgImage ? `<meta name="twitter:image" content="${resolvedOgImage}" />` : null,
    ].filter(Boolean);

    if (form.enableJsonLd) {
      const jsonLd = JSON.stringify(
        buildStoreJsonLd({
          ...form,
          ogTitle: safeOgTitle,
          ogDescription: safeOgDesc,
          ogSiteName: safeSiteName,
        }),
        null,
        2
      );
      lines.push(`<script type="application/ld+json">\n${jsonLd}\n</script>`);
    }

    return lines.join('\n');
  }, [
    form,
    effectiveOgTitle,
    effectiveOgDescription,
    resolvedCanonical,
    resolvedOgImage,
    storeName,
  ]);

  const handleBaseTitleChange = (val: string) => {
    setForm((prev) => ({
      ...prev,
      title: val,
      ogTitle: syncOgWithBase ? val : prev.ogTitle,
    }));
  };

  const handleBaseDescChange = (val: string) => {
    setForm((prev) => ({
      ...prev,
      description: val,
      ogDescription: syncOgWithBase ? val : prev.ogDescription,
    }));
  };

  const handleToggleSync = (checked: boolean) => {
    setSyncOgWithBase(checked);
    if (checked) {
      setForm((prev) => ({
        ...prev,
        ogTitle: prev.title,
        ogDescription: prev.description,
      }));
    }
  };

  const handleAddKeyword = (kw: string) => {
    const existing = form.keywords
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);
    if (existing.some((k) => k.toLowerCase() === kw.toLowerCase())) return;
    setForm((prev) => ({
      ...prev,
      keywords: [...existing, kw].join(', '),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = form.title.trim() || DEFAULT_SEO_SETTINGS.title;
    const cleanDesc = form.description.trim() || DEFAULT_SEO_SETTINGS.description;
    const payload: SeoSettings = {
      ...form,
      title: cleanTitle,
      description: cleanDesc,
      ogTitle: syncOgWithBase ? cleanTitle : form.ogTitle.trim() || cleanTitle,
      ogDescription: syncOgWithBase ? cleanDesc : form.ogDescription.trim() || cleanDesc,
      ogSiteName: form.ogSiteName.trim() || storeName || DEFAULT_SEO_SETTINGS.ogSiteName,
      ogImage: form.ogImage.trim() || DEFAULT_SEO_SETTINGS.ogImage,
      keywords: form.keywords.trim(),
      canonicalUrl: form.canonicalUrl.trim(),
    };
    setForm(payload);
    onSaveSeo(payload);
  };

  const handleResetDefaults = () => {
    setSyncOgWithBase(false);
    setForm(DEFAULT_SEO_SETTINGS);
    onSaveSeo(DEFAULT_SEO_SETTINGS);
    showToast('Metaetiquetas SEO restauradas a los valores iniciales');
  };

  const handleCopyMetaHtml = async () => {
    try {
      await navigator.clipboard.writeText(generatedMetaHtml);
      showToast('Etiquetas HTML SEO copiadas al portapapeles');
    } catch {
      showToast('No se pudo copiar automáticamente');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            SEO y Metaetiquetas Dinámicas
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Editá <code className="font-mono text-[#0EA5E9]">title</code>,{' '}
            <code className="font-mono text-[#0EA5E9]">description</code>,{' '}
            <code className="font-mono text-[#0EA5E9]">og:title</code>,{' '}
            <code className="font-mono text-[#0EA5E9]">og:description</code> y Schema.org en tiempo real sobre el documento.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restaurar defecto</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Meta Tag Form Controls */}
        <div className="xl:col-span-7 min-w-0 space-y-5 text-xs">
          {/* 1. Primary Search Engine Tags */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Search className="w-4 h-4 text-[#0EA5E9]" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Buscadores (Google / Bing)
                </h3>
              </div>
              <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                Sincronizado con &lt;head&gt;
              </span>
            </div>

            {/* Page Title */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="seo-title-input"
                  className="font-semibold text-slate-700 dark:text-slate-200"
                >
                  Título de la página (&lt;title&gt;)
                </label>
                <span className={`text-[11px] font-semibold tabular-nums ${titleStatus.tone}`}>
                  {form.title.trim().length} car. · {titleStatus.label}
                </span>
              </div>
              <input
                id="seo-title-input"
                type="text"
                value={form.title}
                onChange={(e) => handleBaseTitleChange(e.target.value)}
                required
                placeholder="Ej: El Pirata CBA - Artículos Importados de China"
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
              />
              <div className="h-1 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${titleStatus.bar}`}
                  style={{ width: `${Math.min(100, (form.title.trim().length / 60) * 100)}%` }}
                />
              </div>
            </div>

            {/* Meta Description */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="seo-desc-input"
                  className="font-semibold text-slate-700 dark:text-slate-200"
                >
                  Descripción (&lt;meta name=&quot;description&quot;&gt;)
                </label>
                <span className={`text-[11px] font-semibold tabular-nums ${descStatus.tone}`}>
                  {form.description.trim().length} car. · {descStatus.label}
                </span>
              </div>
              <textarea
                id="seo-desc-input"
                rows={3}
                value={form.description}
                onChange={(e) => handleBaseDescChange(e.target.value)}
                required
                placeholder="Resumí el catálogo y propuesta de valor en 120–160 caracteres..."
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
              />
              <div className="h-1 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${descStatus.bar}`}
                  style={{
                    width: `${Math.min(100, (form.description.trim().length / 160) * 100)}%`,
                  }}
                />
              </div>
            </div>

            {/* Keywords */}
            <div className="space-y-2">
              <label
                htmlFor="seo-keywords-input"
                className="font-semibold text-slate-700 dark:text-slate-200 block"
              >
                Palabras clave (&lt;meta name=&quot;keywords&quot;&gt;)
              </label>
              <input
                id="seo-keywords-input"
                type="text"
                value={form.keywords}
                onChange={(e) => setForm((f) => ({ ...f, keywords: e.target.value }))}
                placeholder="importadora china, mayorista cordoba, electronica, herramientas..."
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
              />
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">Sugeridas:</span>
                {SUGGESTED_KEYWORDS.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => handleAddKeyword(kw)}
                    className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-[#3E8DA0] text-slate-600 dark:text-slate-300 text-[11px] transition-colors cursor-pointer"
                  >
                    + {kw}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 2. OpenGraph & Social Cards */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-[#EA580C]" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  OpenGraph y Tarjetas Sociales (WhatsApp, X, Facebook)
                </h3>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={syncOgWithBase}
                  onChange={(e) => handleToggleSync(e.target.checked)}
                  className="rounded border-slate-300 text-[#0EA5E9] focus:ring-[#0EA5E9]"
                />
                <span>Vincular con Título y Descripción</span>
              </label>
            </div>

            {/* og:title */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="seo-og-title"
                  className="font-semibold text-slate-700 dark:text-slate-200"
                >
                  Título OpenGraph (<code className="font-mono text-[#0EA5E9]">og:title</code>)
                </label>
                <span className={`text-[11px] font-semibold tabular-nums ${ogTitleStatus.tone}`}>
                  {effectiveOgTitle.length} car.
                </span>
              </div>
              <input
                id="seo-og-title"
                type="text"
                value={syncOgWithBase ? form.title : form.ogTitle}
                disabled={syncOgWithBase}
                onChange={(e) => setForm((f) => ({ ...f, ogTitle: e.target.value }))}
                placeholder="Título al compartir enlace en WhatsApp, Facebook o X..."
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 disabled:opacity-65 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
              />
            </div>

            {/* og:description */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="seo-og-desc"
                  className="font-semibold text-slate-700 dark:text-slate-200"
                >
                  Descripción OpenGraph (<code className="font-mono text-[#0EA5E9]">og:description</code>)
                </label>
                <span className={`text-[11px] font-semibold tabular-nums ${ogDescStatus.tone}`}>
                  {effectiveOgDescription.length} car.
                </span>
              </div>
              <textarea
                id="seo-og-desc"
                rows={2}
                value={syncOgWithBase ? form.description : form.ogDescription}
                disabled={syncOgWithBase}
                onChange={(e) => setForm((f) => ({ ...f, ogDescription: e.target.value }))}
                placeholder="Texto atractivo que acompaña la tarjeta al compartir la tienda..."
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 disabled:opacity-65 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="seo-og-sitename"
                  className="font-semibold text-slate-700 dark:text-slate-200 block"
                >
                  Nombre del sitio (<code className="font-mono text-[#0EA5E9]">og:site_name</code>)
                </label>
                <input
                  id="seo-og-sitename"
                  type="text"
                  value={form.ogSiteName}
                  onChange={(e) => setForm((f) => ({ ...f, ogSiteName: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="seo-twitter-card"
                  className="font-semibold text-slate-700 dark:text-slate-200 block"
                >
                  Formato X / Twitter (<code className="font-mono text-[#0EA5E9]">twitter:card</code>)
                </label>
                <select
                  id="seo-twitter-card"
                  value={form.twitterCard}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      twitterCard: e.target.value as 'summary_large_image' | 'summary',
                    }))
                  }
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9] cursor-pointer"
                >
                  <option value="summary_large_image">Imagen grande (summary_large_image)</option>
                  <option value="summary">Tarjeta compacta (summary)</option>
                </select>
              </div>
            </div>

            {/* og:image */}
            <div className="space-y-2 pt-1">
              <label
                htmlFor="seo-og-image"
                className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
              >
                <ImageIcon className="w-3.5 h-3.5 text-[#0EA5E9]" />
                <span>Imagen social (<code className="font-mono text-[#0EA5E9]">og:image</code>)</span>
              </label>
              <input
                id="seo-og-image"
                type="text"
                value={form.ogImage}
                onChange={(e) => setForm((f) => ({ ...f, ogImage: e.target.value }))}
                placeholder="/pwa-512x512.png o https://..."
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
              />

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {PRESET_OG_IMAGES.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, ogImage: preset.url }))}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                      form.ogImage === preset.url
                        ? 'border-[#4BA2B6] bg-[#4BA2B6]/10 text-[#0EA5E9]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#3E8DA0]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
                {uploadedImages.slice(0, 3).map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, ogImage: img.dataUrl }))}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors truncate max-w-[140px] cursor-pointer ${
                      form.ogImage === img.dataUrl
                        ? 'border-[#4BA2B6] bg-[#4BA2B6]/10 text-[#EA580C]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#3E8DA0]'
                    }`}
                  >
                    {img.name}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 3. Technical SEO & Schema.org */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <Globe className="w-4 h-4 text-emerald-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Indexación, URL Canónica y Datos Estructurados
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="seo-canonical"
                  className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1"
                >
                  <Link2 className="w-3.5 h-3.5 text-slate-400" />
                  <span>URL Canónica (opcional)</span>
                </label>
                <input
                  id="seo-canonical"
                  type="text"
                  value={form.canonicalUrl}
                  onChange={(e) => setForm((f) => ({ ...f, canonicalUrl: e.target.value }))}
                  placeholder={`Auto: ${resolvedCanonical || 'https://...'}`}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="seo-robots"
                  className="font-semibold text-slate-700 dark:text-slate-200 block"
                >
                  Directiva de rastreo (<code className="font-mono text-[#0EA5E9]">robots</code>)
                </label>
                <select
                  id="seo-robots"
                  value={form.robots}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      robots: e.target.value as 'index, follow' | 'noindex, nofollow',
                    }))
                  }
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9] cursor-pointer"
                >
                  <option value="index, follow">index, follow (Indexar tienda en Google)</option>
                  <option value="noindex, nofollow">noindex, nofollow (Ocultar temporalmente)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  Schema.org JSON-LD (Store)
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Inyecta datos estructurados de tienda comercial para fragmentos enriquecidos en Google.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={form.enableJsonLd}
                aria-label="Activar Schema.org JSON-LD"
                onClick={() => setForm((f) => ({ ...f, enableJsonLd: !f.enableJsonLd }))}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  form.enableJsonLd ? 'bg-[#4BA2B6]' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                    form.enableJsonLd ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* Save Button Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="text-xs">
              {hasUnsavedChanges ? (
                <span className="font-semibold text-amber-600 dark:text-amber-400">
                  Tenés cambios sin aplicar al documento
                </span>
              ) : (
                <span className="font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Metaetiquetas activas en el sitio</span>
                </span>
              )}
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-xs sm:text-sm font-bold rounded-lg transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Guardar y aplicar metaetiquetas</span>
            </button>
          </div>
        </div>

        {/* Right Column: Live Previews & SEO Audit */}
        <div className="xl:col-span-5 min-w-0 space-y-5 xl:sticky xl:top-20">
          {/* SEO Score Card */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#0EA5E9]" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Puntaje de Optimización SEO
                </h3>
              </div>
              <span
                className={`text-lg font-extrabold tabular-nums ${
                  seoScore >= 85
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : seoScore >= 60
                    ? 'text-amber-500'
                    : 'text-rose-500'
                }`}
              >
                {seoScore}/100
              </span>
            </div>

            <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  seoScore >= 85
                    ? 'bg-emerald-500'
                    : seoScore >= 60
                    ? 'bg-amber-500'
                    : 'bg-rose-500'
                }`}
                style={{ width: `${seoScore}%` }}
              />
            </div>

            <ul className="space-y-1.5 text-xs pt-1">
              <li className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                {titleStatus.ok ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                )}
                <span>Título entre 30 y 60 caracteres</span>
              </li>
              <li className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                {descStatus.ok ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                )}
                <span>Descripción entre 120 y 160 caracteres</span>
              </li>
              <li className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                {form.ogImage.trim() ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                )}
                <span>Imagen OpenGraph (<code className="font-mono">og:image</code>) configurada</span>
              </li>
              <li className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                {form.enableJsonLd && form.robots === 'index, follow' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                )}
                <span>Indexación pública y JSON-LD activos</span>
              </li>
            </ul>
          </section>

          {/* Google SERP Preview */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Vista previa en Google (SERP)
            </span>

            <div className="p-4 rounded-lg bg-white border border-slate-200 space-y-1">
              <div className="flex items-center gap-2 text-[11px] text-slate-600">
                <span className="w-5 h-5 rounded-full bg-sky-100 text-[#0284C7] font-bold flex items-center justify-center text-[10px]">
                  P
                </span>
                <div className="min-w-0">
                  <p className="font-medium text-slate-800 truncate">
                    {form.ogSiteName.trim() || storeName}
                  </p>
                  <p className="text-[10px] text-slate-500 truncate">{resolvedCanonical}</p>
                </div>
              </div>

              <h4 className="text-[#1a0dab] text-base font-medium leading-snug line-clamp-1 pt-0.5">
                {form.title.trim() || DEFAULT_SEO_SETTINGS.title}
              </h4>
              <p className="text-xs text-[#4d5156] leading-relaxed line-clamp-2">
                {form.description.trim() || DEFAULT_SEO_SETTINGS.description}
              </p>
            </div>
          </section>

          {/* OpenGraph Social Card Preview */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Vista previa OpenGraph (Redes / WhatsApp)
            </span>

            <div className="rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-800">
              {form.twitterCard === 'summary_large_image' ? (
                <>
                  <div className="aspect-1200/630 w-full bg-slate-200 dark:bg-slate-900 overflow-hidden flex items-center justify-center">
                    <img
                      src={resolvedOgImage || '/pwa-512x512.png'}
                      alt="Vista previa OpenGraph"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3 space-y-1 border-t border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold block truncate">
                      {displayHost} · {form.ogSiteName.trim() || storeName}
                    </span>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 line-clamp-1">
                      {effectiveOgTitle || DEFAULT_SEO_SETTINGS.ogTitle}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                      {effectiveOgDescription || DEFAULT_SEO_SETTINGS.ogDescription}
                    </p>
                  </div>
                </>
              ) : (
                <div className="flex items-stretch">
                  <div className="w-24 shrink-0 bg-slate-200 dark:bg-slate-900 flex items-center justify-center overflow-hidden">
                    <img
                      src={resolvedOgImage || '/pwa-512x512.png'}
                      alt="Vista previa OpenGraph"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3 space-y-1 min-w-0 flex-1">
                    <span className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold block truncate">
                      {displayHost}
                    </span>
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100 line-clamp-1">
                      {effectiveOgTitle || DEFAULT_SEO_SETTINGS.ogTitle}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">
                      {effectiveOgDescription || DEFAULT_SEO_SETTINGS.ogDescription}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Live Generated HTML Inspector */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowCodePreview((prev) => !prev)}
                className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-[#0EA5E9] cursor-pointer"
              >
                <Code2 className="w-4 h-4 text-[#0EA5E9]" />
                <span>{showCodePreview ? 'Ocultar código <head>' : 'Ver metaetiquetas HTML generadas'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyMetaHtml}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>Copiar</span>
              </button>
            </div>

            {showCodePreview && (
              <pre className="p-3 rounded-lg bg-slate-950 text-sky-300 font-mono text-[11px] leading-relaxed overflow-x-auto max-h-64">
                {generatedMetaHtml}
              </pre>
            )}
          </section>
        </div>
      </form>
    </div>
  );
};
