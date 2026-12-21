import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  X,
  Users,
  Check,
  Store,
  CreditCard,
  Truck,
  Landmark,
  KeyRound,
  MapPin,
  ShieldCheck,
  AlertCircle,
  Loader2,
  RotateCcw,
  Trash2,
  Mail,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Palette,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  AdminCustomer,
  StoreSettings,
  DEFAULT_SHIPPING_ZONES,
  ShippingZoneConfig,
} from '../../data/adminMockData';
import { Product, ProductCardBackgroundConfig, UploadedImage } from '../../types';
import { INITIAL_PRODUCTS } from '../../data/products';
import { ProductCardCustomizerEditor } from '../ProductCardCustomizerModal';
import { extractFlashBannerPalette } from '../../config/productCardCustomization';
import type { PromoBannerGridConfig } from '../PromoBannerGrid';
import type { HeroBannerSettings } from '../../config/heroBannerConfig';
import { mergeShippingZones } from '../../utils/shippingCalculator';
import { workerFetchJson } from '../../utils/backgroundWorker';
import { getFirebaseAuthHeaders } from '../../firebase';

interface AdminCustomersViewProps {
  customers: AdminCustomer[];
  currency: 'ARS' | 'USD';
}

const formatMoney = (amount: number, currency: 'ARS' | 'USD') => {
  const value = currency === 'USD' ? Math.round(amount / 1150) : amount;
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value);
};

export const AdminCustomersView: React.FC<AdminCustomersViewProps> = ({
  customers,
  currency,
}) => {
  const [query, setQuery] = useState('');
  const [customersPage, setCustomersPage] = useState(1);
  const CUSTOMERS_PAGE_SIZE = 20;

  useEffect(() => {
    setCustomersPage(1);
  }, [query]);

  const filteredCustomers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
    );
  }, [customers, query]);

  const totalCustomersPages = Math.max(
    1,
    Math.ceil(filteredCustomers.length / CUSTOMERS_PAGE_SIZE)
  );
  const safeCustomersPage = Math.min(customersPage, totalCustomersPages);
  const customersStartIdx = (safeCustomersPage - 1) * CUSTOMERS_PAGE_SIZE;
  const paginatedCustomers = useMemo(
    () =>
      filteredCustomers.slice(
        customersStartIdx,
        customersStartIdx + CUSTOMERS_PAGE_SIZE
      ),
    [filteredCustomers, customersStartIdx]
  );

  const totalSpentAll = customers.reduce((s, c) => s + c.totalSpent, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Directorio de Clientes
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Compradores minoristas y mayoristas registrados con historial de facturación.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 max-w-full">
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Total clientes</span>
            <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {customers.length}
            </span>
          </div>
          <div className="h-6 w-px bg-slate-200 dark:bg-slate-800" />
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Volumen acumulado</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {formatMoney(totalSpentAll, currency)}
            </span>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            inputMode="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar cliente por nombre, correo, teléfono o ciudad..."
            className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:border-[#0EA5E9]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {filteredCustomers.length === 0 ? (
          <div className="p-10 text-center space-y-2 text-xs text-slate-500 dark:text-slate-400">
            <Users className="w-8 h-8 mx-auto text-slate-400" />
            <p className="font-semibold text-slate-700 dark:text-slate-200">
              No se encontraron clientes con ese criterio
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-semibold">Cliente</th>
                  <th className="py-3 px-4 font-semibold">Correo y teléfono</th>
                  <th className="py-3 px-4 font-semibold">Ciudad</th>
                  <th className="py-3 px-4 font-semibold text-right">Compras</th>
                  <th className="py-3 px-4 font-semibold">Último pedido</th>
                  <th className="py-3 px-4 font-semibold text-right">Total gastado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {paginatedCustomers.map((c) => (
                  <tr
                    key={c.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900 dark:text-slate-100">
                        {c.name}
                      </p>
                      <span className="font-mono text-[11px] text-slate-400">
                        {c.id}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      <p>{c.email}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {c.phone}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {c.city}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {c.ordersCount}
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                      {c.lastOrderDate}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                      {formatMoney(c.totalSpent, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {totalCustomersPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 text-xs">
                <span className="text-slate-600 dark:text-slate-300 tabular-nums">
                  Mostrando{' '}
                  <strong className="text-slate-900 dark:text-slate-100">
                    {customersStartIdx + 1}–
                    {Math.min(
                      customersStartIdx + CUSTOMERS_PAGE_SIZE,
                      filteredCustomers.length
                    )}
                  </strong>{' '}
                  de{' '}
                  <strong className="text-slate-900 dark:text-slate-100">
                    {filteredCustomers.length}
                  </strong>{' '}
                  clientes
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safeCustomersPage <= 1}
                    onClick={() => setCustomersPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Anterior</span>
                  </button>
                  <span className="px-2.5 py-1 font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                    {safeCustomersPage} / {totalCustomersPages}
                  </span>
                  <button
                    type="button"
                    disabled={safeCustomersPage >= totalCustomersPages}
                    onClick={() =>
                      setCustomersPage((p) => Math.min(totalCustomersPages, p + 1))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span>Siguiente</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface MercadoPagoStatusResponse {
  configured: boolean;
  provider: 'mercadopago' | 'manual';
  account?: {
    nickname?: string;
    email?: string;
    siteId?: string;
  } | null;
}

interface AdminSettingsViewProps {
  settings: StoreSettings;
  onSaveSettings: (next: StoreSettings) => void;
  onOpenEmailCredentials?: () => void;
  previewProduct?: Product;
  uploadedImages?: UploadedImage[];
  promoBannerConfig?: PromoBannerGridConfig;
  heroBannerSettings?: HeroBannerSettings;
  catalogCount?: number;
  onApplyCardPaletteRetroactively?: (
    config: ProductCardBackgroundConfig | undefined,
    options: { scope: 'full' | 'border-only' }
  ) => Promise<{ updatedCount: number; totalScanned: number }>;
  isCloudAdmin?: boolean;
  showToast?: (msg: string) => void;
}

export const AdminSettingsView: React.FC<AdminSettingsViewProps> = ({
  settings,
  onSaveSettings,
  onOpenEmailCredentials,
  previewProduct,
  uploadedImages = [],
  promoBannerConfig,
  heroBannerSettings,
  catalogCount,
  onApplyCardPaletteRetroactively,
  isCloudAdmin = false,
  showToast,
}) => {
  const [form, setForm] = useState<StoreSettings>(() => ({
    ...settings,
    shippingZones: mergeShippingZones(settings.shippingZones),
    freeShippingForMarkedProducts: settings.freeShippingForMarkedProducts !== false,
    paymentTransferAlias: settings.paymentTransferAlias || 'ELPIRATA.CBA.MP',
    paymentTransferCbu: settings.paymentTransferCbu || '',
    paymentTransferHolder: settings.paymentTransferHolder || 'El Pirata CBA Importaciones',
  }));

  const [mpStatus, setMpStatus] = useState<MercadoPagoStatusResponse | null>(null);
  const [mpTokenInput, setMpTokenInput] = useState('');
  const [isLoadingMpStatus, setIsLoadingMpStatus] = useState(false);
  const [isSavingMp, setIsSavingMp] = useState(false);
  const [mpFeedback, setMpFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [retroScope, setRetroScope] = useState<'full' | 'border-only'>(() =>
    settings.productCardBackground?.cardBorderColor &&
    !settings.productCardBackground?.cardBgColor
      ? 'border-only'
      : 'full'
  );
  const [isApplyingRetroactive, setIsApplyingRetroactive] = useState(false);
  const [retroFeedback, setRetroFeedback] = useState<string | null>(null);

  const flashBannerPalette = useMemo(
    () => extractFlashBannerPalette(promoBannerConfig, heroBannerSettings),
    [promoBannerConfig, heroBannerSettings]
  );

  useEffect(() => {
    setForm({
      ...settings,
      shippingZones: mergeShippingZones(settings.shippingZones),
      freeShippingForMarkedProducts: settings.freeShippingForMarkedProducts !== false,
      paymentTransferAlias: settings.paymentTransferAlias || 'ELPIRATA.CBA.MP',
      paymentTransferCbu: settings.paymentTransferCbu || '',
      paymentTransferHolder: settings.paymentTransferHolder || 'El Pirata CBA Importaciones',
    });
  }, [settings]);

  const isSettingsMountedRef = useRef(true);
  const mpRequestAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    isSettingsMountedRef.current = true;
    const controller = new AbortController();
    mpRequestAbortRef.current = controller;
    setIsLoadingMpStatus(true);
    void workerFetchJson<MercadoPagoStatusResponse>('/api/payments/status', {
      cache: 'no-store',
      signal: controller.signal,
    })
      .then((res) => {
        if (!isSettingsMountedRef.current || controller.signal.aborted) return;
        if (res.ok && res.data) {
          setMpStatus(res.data);
        }
      })
      .catch(() => {
        // Ignore network hiccup when previewing offline
      })
      .finally(() => {
        if (isSettingsMountedRef.current) {
          setIsLoadingMpStatus(false);
        }
      });

    return () => {
      isSettingsMountedRef.current = false;
      controller.abort();
      mpRequestAbortRef.current?.abort();
    };
  }, []);

  const handleTogglePayment = (key: keyof StoreSettings['paymentMethods']) => {
    setForm((prev) => ({
      ...prev,
      paymentMethods: {
        ...prev.paymentMethods,
        [key]: !prev.paymentMethods[key],
      },
    }));
  };

  const handleUpdateShippingZone = (
    zoneId: string,
    patch: Partial<ShippingZoneConfig>
  ) => {
    setForm((prev) => ({
      ...prev,
      shippingZones: mergeShippingZones(prev.shippingZones).map((z) =>
        z.id === zoneId ? { ...z, ...patch } : z
      ),
    }));
  };

  const handleResetDefaultZones = () => {
    setForm((prev) => ({
      ...prev,
      shippingZones: DEFAULT_SHIPPING_ZONES.map((z) => ({
        ...z,
        provinces: [...z.provinces],
      })),
    }));
  };

  const handleSaveMercadoPagoToken = async () => {
    const cleanToken = mpTokenInput.trim();
    if (!cleanToken || cleanToken.length < 15) {
      setMpFeedback({
        ok: false,
        message: 'Ingresá un Access Token válido de Mercado Pago (TEST-... o APP_USR-...).',
      });
      return;
    }

    mpRequestAbortRef.current?.abort();
    const controller = new AbortController();
    mpRequestAbortRef.current = controller;
    setIsSavingMp(true);
    setMpFeedback(null);
    try {
      const headers = await getFirebaseAuthHeaders({
        'Content-Type': 'application/json',
      });
      const res = await workerFetchJson<{
        ok?: boolean;
        configured?: boolean;
        provider?: 'mercadopago' | 'manual';
        account?: MercadoPagoStatusResponse['account'];
        error?: string;
      }>('/api/payments/config', {
        method: 'POST',
        headers,
        body: JSON.stringify({ accessToken: cleanToken }),
        signal: controller.signal,
      });
      if (!isSettingsMountedRef.current || controller.signal.aborted) return;
      const data = res.data || {};
      if (!res.ok || !data.ok) {
        setMpFeedback({
          ok: false,
          message:
            data.error || 'Mercado Pago rechazó el Access Token ingresado.',
        });
        return;
      }

      setMpStatus({
        configured: Boolean(data.configured),
        provider: data.provider || 'mercadopago',
        account: data.account || null,
      });
      setMpTokenInput('');
      setMpFeedback({
        ok: true,
        message: data.account?.nickname
          ? `Credenciales verificadas correctamente para @${data.account.nickname}${
              data.account.siteId ? ` (${data.account.siteId})` : ''
            }.`
          : 'Mercado Pago Checkout Pro conectado y verificado.',
      });
    } catch (err) {
      if (
        (err instanceof DOMException && err.name === 'AbortError') ||
        !isSettingsMountedRef.current
      ) {
        return;
      }
      setMpFeedback({
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo validar el Access Token contra Mercado Pago.',
      });
    } finally {
      if (isSettingsMountedRef.current) {
        setIsSavingMp(false);
      }
    }
  };

  const handleClearMercadoPagoToken = async () => {
    mpRequestAbortRef.current?.abort();
    const controller = new AbortController();
    mpRequestAbortRef.current = controller;
    setIsSavingMp(true);
    setMpFeedback(null);
    try {
      const headers = await getFirebaseAuthHeaders({
        'Content-Type': 'application/json',
      });
      const res = await workerFetchJson<MercadoPagoStatusResponse>(
        '/api/payments/config',
        {
          method: 'POST',
          headers,
          body: JSON.stringify({ clear: true }),
          signal: controller.signal,
        }
      );
      if (!isSettingsMountedRef.current || controller.signal.aborted) return;
      if (res.ok && res.data) {
        const data = res.data;
        setMpStatus({
          configured: Boolean(data.configured),
          provider: data.provider || 'manual',
          account: data.account || null,
        });
        setMpFeedback({
          ok: true,
          message: data.configured
            ? 'Se desconectó el token de sesión (sigue activo el configurado por entorno).'
            : 'Mercado Pago desconectado. El checkout operará en modo manual.',
        });
      }
    } catch {
      // Ignore abort / network error
    } finally {
      if (isSettingsMountedRef.current) {
        setIsSavingMp(false);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedZones = mergeShippingZones(form.shippingZones).map((z) => ({
      ...z,
      cost: Math.max(0, Number(z.cost) || 0),
      name: z.name.trim() || 'Zona de envío',
      estimatedDays: z.estimatedDays.trim() || '24 a 72 hs hábiles',
    }));

    onSaveSettings({
      ...form,
      storeName: form.storeName.trim() || 'EL PIRATA CBA',
      standardShippingCost: Math.max(0, Number(form.standardShippingCost) || 0),
      freeShippingThreshold: Math.max(0, Number(form.freeShippingThreshold) || 0),
      freeShippingForMarkedProducts: form.freeShippingForMarkedProducts !== false,
      shippingZones: cleanedZones,
      paymentTransferAlias: form.paymentTransferAlias?.trim() || '',
      paymentTransferCbu: form.paymentTransferCbu?.trim() || '',
      paymentTransferHolder: form.paymentTransferHolder?.trim() || '',
    });
  };

  const paymentOptions: {
    key: keyof StoreSettings['paymentMethods'];
    label: string;
    description: string;
  }[] = [
    {
      key: 'mercadopago',
      label: 'Mercado Pago (Checkout Pro, QR y Dinero en cuenta)',
      description: 'Genera link real de pago al finalizar la compra si hay Access Token conectado.',
    },
    {
      key: 'creditCard',
      label: 'Tarjeta de Crédito en cuotas',
      description: 'Visa, Mastercard y Amex hasta 12 cuotas.',
    },
    {
      key: 'debitTransfer',
      label: 'Tarjeta de Débito / Transferencia Bancaria',
      description: 'Muestra el Alias y CBU configurados abajo para pago directo.',
    },
    {
      key: 'cashOnDelivery',
      label: 'Efectivo en sucursal / Contra entrega',
      description: 'Habilitado para retiros y envíos locales.',
    },
  ];

  const activeZones = mergeShippingZones(form.shippingZones);

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
          Configuración de Tienda, Logística y Pagos
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Ajustá identidad comercial, zonas dinámicas de envío por Código Postal, alias bancario y credenciales de Mercado Pago.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 text-xs">
        {/* Store Identity & Currency */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <Store className="w-4 h-4 text-[#0EA5E9]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Identidad y Moneda
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300 block">
                Nombre comercial de la tienda
              </label>
              <input
                type="text"
                value={form.storeName}
                onChange={(e) => setForm((f) => ({ ...f, storeName: e.target.value }))}
                required
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300 block">
                Moneda principal del panel
              </label>
              <select
                value={form.currency}
                onChange={(e) =>
                  setForm((f) => ({ ...f, currency: e.target.value as 'ARS' | 'USD' }))
                }
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9] cursor-pointer"
              >
                <option value="ARS">Peso Argentino (ARS $)</option>
                <option value="USD">Dólar Estadounidense (USD US$)</option>
              </select>
            </div>
          </div>
        </section>

        {/* Shipping & Zones */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#EA580C]" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Logística y Zonas de Envío por Código Postal / Provincia
              </h3>
            </div>
            <button
              type="button"
              onClick={handleResetDefaultZones}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#0EA5E9]" />
              <span>Restaurar zonas AR</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300 block">
                Costo de envío estándar fallback ($)
              </label>
              <input
                type="number"
                min={0}
                value={form.standardShippingCost}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    standardShippingCost: Number(e.target.value),
                  }))
                }
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 tabular-nums focus:outline-hidden focus:border-[#0EA5E9]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300 block">
                Envío gratis automático desde ($)
              </label>
              <input
                type="number"
                min={0}
                value={form.freeShippingThreshold}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    freeShippingThreshold: Number(e.target.value),
                  }))
                }
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 tabular-nums focus:outline-hidden focus:border-[#0EA5E9]"
              />
            </div>
          </div>

          <label className="flex items-center justify-between gap-4 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
            <div>
              <span className="font-semibold text-slate-900 dark:text-slate-100 block">
                Bonificar envío si todos los artículos tienen &quot;Envío gratis&quot;
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Si está activo y todo el carrito tiene envío bonificado, el cotizador cobra $0.
              </span>
            </div>
            <input
              type="checkbox"
              checked={form.freeShippingForMarkedProducts !== false}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  freeShippingForMarkedProducts: e.target.checked,
                }))
              }
              className="w-4 h-4 accent-[#0EA5E9]"
            />
          </label>

          {/* Dynamic Shipping Zones List */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-semibold">
              <MapPin className="w-3.5 h-3.5 text-[#0EA5E9]" />
              <span>Tarifario por zona geográfica ({activeZones.length} zonas)</span>
            </div>

            <div className="space-y-2.5">
              {activeZones.map((zone) => (
                <div
                  key={zone.id}
                  className={`p-3.5 rounded-xl border transition-colors space-y-3 ${
                    zone.enabled
                      ? 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                      : 'bg-slate-100/50 dark:bg-slate-900 border-slate-200/70 dark:border-slate-800 opacity-70'
                  }`}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-4 space-y-1">
                      <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                        Nombre de la zona
                      </label>
                      <input
                        type="text"
                        value={zone.name}
                        onChange={(e) =>
                          handleUpdateShippingZone(zone.id, { name: e.target.value })
                        }
                        className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-900 dark:text-slate-100"
                      />
                    </div>

                    <div className="sm:col-span-3 space-y-1">
                      <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                        Tarifa ($)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={zone.cost}
                        onChange={(e) =>
                          handleUpdateShippingZone(zone.id, {
                            cost: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold tabular-nums text-slate-900 dark:text-slate-100"
                      />
                    </div>

                    <div className="sm:col-span-3 space-y-1">
                      <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                        Plazo estimado
                      </label>
                      <input
                        type="text"
                        value={zone.estimatedDays}
                        onChange={(e) =>
                          handleUpdateShippingZone(zone.id, {
                            estimatedDays: e.target.value,
                          })
                        }
                        className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100"
                      />
                    </div>

                    <div className="sm:col-span-2 flex items-center justify-end pb-1">
                      <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={zone.enabled}
                          onChange={(e) =>
                            handleUpdateShippingZone(zone.id, {
                              enabled: e.target.checked,
                            })
                          }
                          className="w-4 h-4 accent-[#0EA5E9]"
                        />
                        <span>Activa</span>
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-[11px]">
                    <div className="sm:col-span-8 space-y-1">
                      <label className="text-slate-500 dark:text-slate-400 block">
                        Provincias cubiertas (separadas por coma; vacío = Resto del país)
                      </label>
                      <input
                        type="text"
                        value={zone.provinces.join(', ')}
                        onChange={(e) =>
                          handleUpdateShippingZone(zone.id, {
                            provinces: e.target.value
                              .split(',')
                              .map((p) => p.trim())
                              .filter(Boolean),
                          })
                        }
                        placeholder="Todas las provincias restantes"
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-slate-500 dark:text-slate-400 block">
                        CP desde
                      </label>
                      <input
                        type="number"
                        value={zone.postalCodeFrom ?? ''}
                        placeholder="Opcional"
                        onChange={(e) =>
                          handleUpdateShippingZone(zone.id, {
                            postalCodeFrom: e.target.value
                              ? Number(e.target.value)
                              : undefined,
                          })
                        }
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 tabular-nums"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-slate-500 dark:text-slate-400 block">
                        CP hasta
                      </label>
                      <input
                        type="number"
                        value={zone.postalCodeTo ?? ''}
                        placeholder="Opcional"
                        onChange={(e) =>
                          handleUpdateShippingZone(zone.id, {
                            postalCodeTo: e.target.value
                              ? Number(e.target.value)
                              : undefined,
                          })
                        }
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 tabular-nums"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Active Payment Methods (ON/OFF Switches) */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <CreditCard className="w-4 h-4 text-emerald-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Métodos de Pago Activos en Checkout
            </h3>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {paymentOptions.map((opt) => {
              const enabled = form.paymentMethods[opt.key];
              return (
                <div
                  key={opt.key}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1 basis-[220px]">
                    <p className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                      {opt.label}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {opt.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={opt.label}
                    onClick={() => handleTogglePayment(opt.key)}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      enabled
                        ? 'bg-[#4BA2B6]'
                        : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                        enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bank Transfer Alias & CBU */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <Landmark className="w-4 h-4 text-[#0EA5E9]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Datos para Transferencia Bancaria (Alias / CBU)
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300 block">
                Alias bancario / CVU
              </label>
              <input
                type="text"
                value={form.paymentTransferAlias || ''}
                onChange={(e) =>
                  setForm((f) => ({ ...f, paymentTransferAlias: e.target.value }))
                }
                placeholder="ELPIRATA.CBA.MP"
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300 block">
                CBU / CVU (22 dígitos)
              </label>
              <input
                type="text"
                value={form.paymentTransferCbu || ''}
                onChange={(e) =>
                  setForm((f) => ({ ...f, paymentTransferCbu: e.target.value }))
                }
                placeholder="00000031000..."
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300 block">
                Titular / Razón social
              </label>
              <input
                type="text"
                value={form.paymentTransferHolder || ''}
                onChange={(e) =>
                  setForm((f) => ({ ...f, paymentTransferHolder: e.target.value }))
                }
                placeholder="El Pirata CBA Importaciones"
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
              />
            </div>
          </div>
        </section>

        {/* Global HD Product Card Background & Flash Palette Appearance */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#0EA5E9]" />
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Estilo Visual y Paleta de Tarjetas (Predeterminado y Retroactivo)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Elegí la paleta de color/bordes sincronizada con el banner Ofertas Relámpago, texturas temáticas, vidrio cristalizado o arte personalizado.
                </p>
              </div>
            </div>
          </div>

          {isCloudAdmin ? (
            <>
              <ProductCardCustomizerEditor
                value={form.productCardBackground}
                previewProduct={previewProduct || INITIAL_PRODUCTS[0]}
                uploadedImages={uploadedImages}
                flashBannerPalette={flashBannerPalette}
                onChange={(next: ProductCardBackgroundConfig | undefined) => {
                  setRetroFeedback(null);
                  setForm((f) => ({ ...f, productCardBackground: next }));
                  if (next?.cardBorderColor && !next?.cardBgColor) {
                    setRetroScope('border-only');
                  } else if (next?.cardBgColor) {
                    setRetroScope('full');
                  }
                }}
              />

              {onApplyCardPaletteRetroactively && (
            <div className="p-4 rounded-xl bg-gradient-to-r from-amber-50/90 via-white to-sky-50/70 dark:from-slate-800/80 dark:via-slate-900 dark:to-slate-800/70 border border-amber-300/70 dark:border-amber-500/30 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-[#EA580C] fill-[#FFE600] shrink-0" />
                    <span>Actualización retroactiva del catálogo completo</span>
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Aplicá esta paleta de colores/bordes a todos los productos ya publicados{typeof catalogCount === 'number' ? ` (${catalogCount} artículos)` : ''} y guardala como predeterminada para los nuevos.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    aria-label="Modo de actualización retroactiva"
                    value={retroScope}
                    onChange={(e) =>
                      setRetroScope(e.target.value as 'full' | 'border-only')
                    }
                    className="px-2.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-[11px] font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
                  >
                    <option value="full">Aplicar estilo, fondo y borde</option>
                    <option value="border-only">Solo unificar borde (conservar texturas)</option>
                  </select>

                  <button
                    type="button"
                    disabled={isApplyingRetroactive}
                    onClick={async () => {
                      if (isApplyingRetroactive) return;
                      setIsApplyingRetroactive(true);
                      setRetroFeedback(null);
                      try {
                        const targetConfig: ProductCardBackgroundConfig =
                          form.productCardBackground || {
                            mode: retroScope === 'full' ? 'clean' : 'default',
                            palettePresetId: 'flash-banner-sync',
                            ...(retroScope === 'full'
                              ? {
                                  cardBgColor: flashBannerPalette.bgColor,
                                  cardBgColorEnd: flashBannerPalette.bgColorEnd,
                                }
                              : {}),
                            cardBorderColor: flashBannerPalette.borderColor,
                          };
                        if (!form.productCardBackground) {
                          setForm((f) => ({
                            ...f,
                            productCardBackground: targetConfig,
                          }));
                        }
                        const res = await onApplyCardPaletteRetroactively(
                          targetConfig,
                          { scope: retroScope }
                        );
                        if (!isSettingsMountedRef.current) return;
                        const msg =
                          res.updatedCount > 0
                            ? `Paleta aplicada retroactivamente en ${res.updatedCount} de ${res.totalScanned} productos`
                            : `Los ${res.totalScanned} productos del catálogo ya tienen este diseño aplicado`;
                        setRetroFeedback(msg);
                        showToast?.(msg);
                      } catch {
                        if (isSettingsMountedRef.current) {
                          setRetroFeedback(
                            'No se pudo completar la actualización retroactiva. Revisá tu conexión e intentá nuevamente.'
                          );
                        }
                      } finally {
                        if (isSettingsMountedRef.current) {
                          setIsApplyingRetroactive(false);
                        }
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-950 hover:bg-slate-800 dark:bg-[#FFE600] dark:hover:bg-amber-300 text-white dark:text-slate-950 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 shadow-xs"
                  >
                    {isApplyingRetroactive ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-[#FFE600] dark:text-[#EA580C]" />
                    )}
                    <span>
                      {isApplyingRetroactive
                        ? 'Actualizando catálogo...'
                        : 'Aplicar a todo el catálogo'}
                    </span>
                  </button>
                </div>
              </div>

              {retroFeedback && (
                <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>{retroFeedback}</span>
                </p>
              )}
            </div>
          )}
            </>
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0" />
              <span>
                Configuración de estilos bloqueada: solo administradores verificados pueden modificar el diseño visual predeterminado de las tarjetas del catálogo.
              </span>
            </div>
          )}
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-sm font-bold rounded-lg transition-colors cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Guardar configuración</span>
          </button>
        </div>
      </form>

      {/* Mercado Pago Checkout Pro Server Credentials */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#0EA5E9]" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Credenciales Mercado Pago (Checkout Pro)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Validación directa contra api.mercadopago.com en el servidor (nunca se guarda en el navegador).
              </p>
            </div>
          </div>

          {isLoadingMpStatus ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Verificando...</span>
            </span>
          ) : mpStatus?.configured ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                Conectado
                {mpStatus.account?.nickname ? ` · @${mpStatus.account.nickname}` : ''}
                {mpStatus.account?.siteId ? ` (${mpStatus.account.siteId})` : ''}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-300 font-bold">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Modo manual (sin Access Token)</span>
            </span>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="password"
              value={mpTokenInput}
              onChange={(e) => setMpTokenInput(e.target.value)}
              placeholder="Pegá tu Access Token de Mercado Pago (APP_USR-... o TEST-...)"
              className="flex-1 px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus:outline-hidden focus:border-[#0EA5E9]"
            />
            <button
              type="button"
              disabled={isSavingMp || !mpTokenInput.trim()}
              onClick={() => void handleSaveMercadoPagoToken()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 disabled:opacity-50 text-[#4BA2B6] font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              {isSavingMp ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              <span>Validar y conectar</span>
            </button>
            {mpStatus?.configured && (
              <button
                type="button"
                disabled={isSavingMp}
                onClick={() => void handleClearMercadoPagoToken()}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4" />
                <span>Desconectar</span>
              </button>
            )}
          </div>

          {mpFeedback && (
            <div
              role={mpFeedback.ok ? 'status' : 'alert'}
              className={`p-3 rounded-lg border flex items-start gap-2 ${
                mpFeedback.ok
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              }`}
            >
              {mpFeedback.ok ? (
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span className="font-semibold">{mpFeedback.message}</span>
            </div>
          )}
        </div>
      </section>

      {onOpenEmailCredentials && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#0EA5E9]/10 text-[#0EA5E9] flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Proveedores de Email Transaccional (Resend / SendGrid)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Configurá las API Keys, verificá la conectividad en vivo y guardá las credenciales en la base de datos.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenEmailCredentials}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <KeyRound className="w-4 h-4" />
            <span>Configurar Email API</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </section>
      )}
    </div>
  );
};

