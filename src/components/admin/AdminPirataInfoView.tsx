import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  ExternalLink,
  Globe,
  Instagram,
  Link2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Share2,
  Store,
  Truck,
} from 'lucide-react';
import {
  DEFAULT_PIRATA_BUSINESS_INFO,
  PirataBusinessInfo,
  mergePirataBusinessInfo,
  sanitizeShareUrl,
} from '../../data/adminMockData';

interface AdminPirataInfoViewProps {
  businessInfo?: PirataBusinessInfo;
  onSaveBusinessInfo: (next: PirataBusinessInfo) => void;
  onOpenEmailTemplates?: () => void;
  showToast: (msg: string) => void;
}

function buildWhatsappHref(rawWhatsapp: string): string | null {
  const digits = String(rawWhatsapp || '').replace(/\D+/g, '');
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}`;
}

export const AdminPirataInfoView: React.FC<AdminPirataInfoViewProps> = ({
  businessInfo,
  onSaveBusinessInfo,
  onOpenEmailTemplates,
  showToast,
}) => {
  const initialMerged = useMemo(
    () => mergePirataBusinessInfo(businessInfo),
    [businessInfo]
  );

  const [form, setForm] = useState<PirataBusinessInfo>(initialMerged);

  useEffect(() => {
    setForm(mergePirataBusinessInfo(businessInfo));
  }, [businessInfo]);

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(initialMerged),
    [form, initialMerged]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rawShareUrl = (form.shareUrl || '').trim();
    if (rawShareUrl && !sanitizeShareUrl(rawShareUrl)) {
      showToast('Ingresá una URL válida que comience con https:// o http://');
      return;
    }
    const cleaned = mergePirataBusinessInfo(form);
    onSaveBusinessInfo(cleaned);
    showToast('Datos de El Pirata guardados y publicados en la tienda');
  };

  const handleLoadCurrentWebData = () => {
    if (typeof window === 'undefined') return;
    const currentUrl = window.location.origin;
    const currentTitle = (document.title || form.tradeName || 'El Pirata CBA').trim().slice(0, 120);
    const metaDescEl = document.querySelector('meta[name="description"]');
    const currentDesc = (
      metaDescEl?.getAttribute('content') ||
      'Mirá El Pirata CBA - Artículos Importados de China'
    )
      .trim()
      .slice(0, 260);
    setForm((prev) => ({
      ...prev,
      shareUrl: currentUrl,
      shareTitle: currentTitle,
      shareText: currentDesc,
    }));
    showToast('Datos de la página actual cargados. Guardá para aplicar.');
  };

  const handleReset = () => {
    setForm({ ...DEFAULT_PIRATA_BUSINESS_INFO });
    showToast('Valores predeterminados cargados. Guardá para aplicar.');
  };

  const whatsappPreviewHref = buildWhatsappHref(form.whatsapp);
  const safeSharePreviewUrl = sanitizeShareUrl(form.shareUrl);

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Datos del Pirata
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Subí y actualizá dirección, teléfono, WhatsApp, correo, horarios y punto de retiro visibles en la tienda y sincronizados en todos los correos enviados a clientes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          {hasUnsavedChanges && (
            <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 mr-1">
              Cambios sin guardar
            </span>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restaurar</span>
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Guardar datos del Pirata</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Form Fields */}
        <div className="xl:col-span-7 min-w-0 space-y-5 text-xs">
          {/* Commercial Identity */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <Store className="w-4 h-4 text-[#0EA5E9]" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Identidad Comercial
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="pirata-trade-name"
                  className="font-semibold text-slate-700 dark:text-slate-300 block"
                >
                  Nombre comercial / Razón social *
                </label>
                <input
                  id="pirata-trade-name"
                  type="text"
                  maxLength={160}
                  required
                  value={form.tradeName}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, tradeName: e.target.value }))
                  }
                  placeholder="Ej: El Pirata CBA · Importaciones & Marketplace"
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="pirata-cuit"
                  className="font-semibold text-slate-700 dark:text-slate-300 block"
                >
                  CUIT (opcional)
                </label>
                <input
                  id="pirata-cuit"
                  type="text"
                  maxLength={40}
                  value={form.cuit}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, cuit: e.target.value }))
                  }
                  placeholder="Ej: 30-71589421-9"
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 tabular-nums focus:outline-hidden focus:border-[#0EA5E9]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="pirata-instagram"
                  className="font-semibold text-slate-700 dark:text-slate-300 block"
                >
                  Instagram / Red principal
                </label>
                <input
                  id="pirata-instagram"
                  type="text"
                  maxLength={120}
                  value={form.instagram}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, instagram: e.target.value }))
                  }
                  placeholder="Ej: @elpiratacba"
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                />
              </div>
            </div>
          </section>

          {/* Address & Hours */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <MapPin className="w-4 h-4 text-[#EA580C]" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Dirección, Horarios y Retiro
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="pirata-address"
                  className="font-semibold text-slate-700 dark:text-slate-300 block"
                >
                  Dirección del local o depósito *
                </label>
                <input
                  id="pirata-address"
                  type="text"
                  maxLength={220}
                  required
                  value={form.address}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, address: e.target.value }))
                  }
                  placeholder="Ej: Av. Colón 1480, Barrio Alberdi"
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="pirata-city"
                  className="font-semibold text-slate-700 dark:text-slate-300 block"
                >
                  Ciudad, Provincia y CP *
                </label>
                <input
                  id="pirata-city"
                  type="text"
                  maxLength={140}
                  required
                  value={form.cityProvince}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, cityProvince: e.target.value }))
                  }
                  placeholder="Ej: Córdoba Capital, Córdoba (CP 5000)"
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="pirata-hours"
                  className="font-semibold text-slate-700 dark:text-slate-300 block"
                >
                  Horarios de atención
                </label>
                <input
                  id="pirata-hours"
                  type="text"
                  maxLength={180}
                  value={form.businessHours}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, businessHours: e.target.value }))
                  }
                  placeholder="Ej: Lun a Vie 9:00 a 18:30 · Sáb 9:30 a 13:30"
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="pirata-pickup-note"
                  className="font-semibold text-slate-700 dark:text-slate-300 block"
                >
                  Indicaciones de retiro en sucursal (visible en Checkout)
                </label>
                <input
                  id="pirata-pickup-note"
                  type="text"
                  maxLength={240}
                  value={form.pickupNote}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, pickupNote: e.target.value }))
                  }
                  placeholder="Ej: Retiro en el día presentando DNI o número de pedido."
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                />
              </div>
            </div>
          </section>

          {/* Direct Contact */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <Phone className="w-4 h-4 text-emerald-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Teléfonos y Contacto Directo
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="pirata-phone"
                  className="font-semibold text-slate-700 dark:text-slate-300 block"
                >
                  Teléfono fijo / comercial
                </label>
                <input
                  id="pirata-phone"
                  type="tel"
                  maxLength={60}
                  value={form.phone}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  placeholder="Ej: +54 351 422-1100"
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 tabular-nums focus:outline-hidden focus:border-[#0EA5E9]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="pirata-whatsapp"
                  className="font-semibold text-slate-700 dark:text-slate-300 block"
                >
                  WhatsApp (con código de país)
                </label>
                <input
                  id="pirata-whatsapp"
                  type="tel"
                  maxLength={60}
                  value={form.whatsapp}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, whatsapp: e.target.value }))
                  }
                  placeholder="Ej: +54 9 351 600-0000"
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 tabular-nums focus:outline-hidden focus:border-[#0EA5E9]"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="pirata-email"
                  className="font-semibold text-slate-700 dark:text-slate-300 block"
                >
                  Correo electrónico de atención al cliente
                </label>
                <input
                  id="pirata-email"
                  type="email"
                  maxLength={160}
                  value={form.email}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, email: e.target.value }))
                  }
                  placeholder="Ej: contacto@elpiratacba.com"
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                />
              </div>
            </div>
          </section>

          {/* Share URL & Web Data */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-[#0EA5E9]" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Página Web y URL para Compartir
                </h3>
              </div>
              <button
                type="button"
                onClick={handleLoadCurrentWebData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-[11px] font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Cargar datos de esta web</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="pirata-share-url"
                  className="font-semibold text-slate-700 dark:text-slate-300 block"
                >
                  URL para compartir (botón Compartir en móvil)
                </label>
                <input
                  id="pirata-share-url"
                  type="url"
                  maxLength={300}
                  value={form.shareUrl || ''}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, shareUrl: e.target.value }))
                  }
                  placeholder="Ej: https://elpiratacba.com"
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Si lo dejás vacío, el botón Compartir usará automáticamente la dirección actual del navegador.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="pirata-share-title"
                  className="font-semibold text-slate-700 dark:text-slate-300 block"
                >
                  Título al compartir (opcional)
                </label>
                <input
                  id="pirata-share-title"
                  type="text"
                  maxLength={120}
                  value={form.shareTitle || ''}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, shareTitle: e.target.value }))
                  }
                  placeholder="Ej: El Pirata CBA - Importaciones"
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="pirata-share-text"
                  className="font-semibold text-slate-700 dark:text-slate-300 block"
                >
                  Mensaje al compartir (opcional)
                </label>
                <input
                  id="pirata-share-text"
                  type="text"
                  maxLength={260}
                  value={form.shareText || ''}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, shareText: e.target.value }))
                  }
                  placeholder="Ej: Descubrí artículos importados con envío a todo el país"
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Live Storefront Preview */}
        <div className="xl:col-span-5 min-w-0 space-y-4 xl:sticky xl:top-20">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Vista previa en la tienda
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Así verán los clientes tus datos en el pie de página y al elegir retiro en sucursal.
              </p>
            </div>

            {/* Footer Card Preview */}
            <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg p-4 space-y-2.5 text-xs">
              <p className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                {form.tradeName || DEFAULT_PIRATA_BUSINESS_INFO.tradeName}
              </p>

              <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
                <p className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#0EA5E9] shrink-0 mt-0.5" />
                  <span>
                    {form.address || 'Sin dirección'}
                    {form.cityProvince ? ` · ${form.cityProvince}` : ''}
                  </span>
                </p>

                {form.phone && (
                  <p className="flex items-center gap-2 tabular-nums">
                    <Phone className="w-3.5 h-3.5 text-[#0EA5E9] shrink-0" />
                    <span>Tel: {form.phone}</span>
                  </p>
                )}

                {form.whatsapp && (
                  <p className="flex items-center gap-2 tabular-nums">
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>
                      WhatsApp: {form.whatsapp}
                      {whatsappPreviewHref ? ' (enlace directo activo)' : ''}
                    </span>
                  </p>
                )}

                {form.email && (
                  <p className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-[#0EA5E9] shrink-0" />
                    <span className="truncate">{form.email}</span>
                  </p>
                )}

                {form.businessHours && (
                  <p className="flex items-start gap-2">
                    <Clock className="w-3.5 h-3.5 text-[#EA580C] shrink-0 mt-0.5" />
                    <span>{form.businessHours}</span>
                  </p>
                )}

                {form.instagram && (
                  <p className="flex items-center gap-2">
                    <Instagram className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span>{form.instagram}</span>
                  </p>
                )}

                {form.cuit && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1 tabular-nums">
                    CUIT: {form.cuit}
                  </p>
                )}
              </div>
            </div>

            {/* Checkout Pickup Preview */}
            <div className="bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/60 rounded-lg p-4 space-y-1.5 text-xs">
              <div className="flex items-center gap-2 font-bold text-[#0284C7] dark:text-sky-300">
                <Truck className="w-4 h-4 shrink-0" />
                <span>Retiro en sucursal (Checkout)</span>
              </div>
              <p className="font-semibold text-slate-800 dark:text-slate-100">
                {form.address || 'Dirección no cargada'}
                {form.cityProvince ? ` — ${form.cityProvince}` : ''}
              </p>
              {form.businessHours && (
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Horario: {form.businessHours}
                </p>
              )}
              {form.pickupNote && (
                <p className="text-[11px] text-[#0284C7] dark:text-sky-400 font-medium">
                  {form.pickupNote}
                </p>
              )}
            </div>

            {/* Share Preview */}
            <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg p-4 space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-[#0284C7] dark:text-sky-300">
                  <Link2 className="w-4 h-4 shrink-0" />
                  <span>Enlace al compartir (barra móvil)</span>
                </div>
                {safeSharePreviewUrl && (
                  <a
                    href={safeSharePreviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0284C7] dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    <span>Abrir</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                {form.shareTitle || form.tradeName || DEFAULT_PIRATA_BUSINESS_INFO.tradeName}
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">
                {form.shareText || 'Mirá El Pirata CBA - Artículos Importados de China'}
              </p>
              <p className="text-[11px] text-[#0284C7] dark:text-sky-400 truncate">
                {safeSharePreviewUrl || 'Usará la URL actual del navegador'}
              </p>
            </div>

            {/* Email Sync Summary */}
            <div className="bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/60 rounded-lg p-4 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-300">
                  <Mail className="w-4 h-4 shrink-0" />
                  <span>Sincronización con correos a clientes</span>
                </div>
                {onOpenEmailTemplates && (
                  <button
                    type="button"
                    onClick={onOpenEmailTemplates}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0284C7] dark:text-sky-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Ver plantillas</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Al guardar, estos datos se incorporan automáticamente en los mails de confirmación y estado de pedido (encabezado, bloque de atención y retiro, WhatsApp directo, pie legal y correo{' '}
                <strong className="text-slate-800 dark:text-slate-100">
                  {form.email || 'de respuesta'}
                </strong>
                ).
              </p>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
};
