import React, { useState, useMemo, useEffect, useRef } from 'react';
import { workerFetchJson } from '../../utils/backgroundWorker';
import {
  Search,
  X,
  Eye,
  MapPin,
  Phone,
  Mail,
  CreditCard,
  Truck,
  Package,
  BellRing,
  Bell,
  Download,
  User,
  Send,
  Copy,
  Check,
  Loader2,
  FileText,
  Sparkles,
  QrCode,
  Printer,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Trash2,
} from 'lucide-react';
import { Order, OrderPaymentStatus } from '../../types';
import { PirataBusinessInfo, mergePirataBusinessInfo } from '../../data/adminMockData';
import { PushPermissionState } from '../../services/pushNotifications';
import {
  EmailServiceStatus,
  OrderEmailLogItem,
  getEmailProviderLabel,
} from '../../services/orderEmailNotifications';
import {
  OrderEmailTemplatesMap,
  extractOrderPurchaseSummary,
  renderOrderEmailPreview,
  resolveOrderEmailTemplate,
} from '../../utils/emailTemplates';
import { getStatusBadgeClasses } from './AdminOverview';
import { exportOrdersHistoryToCsv } from '../../utils/csvExport';
import {
  buildOrderQrPayload,
  generateQrDataUrl,
  generateShippingLabelPdf,
  generatePackingSlipPdf,
} from '../../utils/shippingDocuments';

export const ADMIN_ORDER_STATUSES: Order['status'][] = [
  'Pendiente',
  'En preparación',
  'Enviado',
  'Entregado',
  'Cancelado',
];

export const ORDER_PAYMENT_STATUSES: OrderPaymentStatus[] = [
  'Pendiente',
  'En revisión',
  'Abonado',
  'Rechazado',
  'Reembolsado',
];

export const DEFAULT_CARRIERS: string[] = [
  'Andreani',
  'Correo Argentino',
  'OCA',
  'Moto Express CBA',
  'Via Cargo',
  'Retiro en Sucursal CBA',
];

export const getPaymentStatusBadgeClasses = (status?: OrderPaymentStatus) => {
  switch (status) {
    case 'Abonado':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
    case 'En revisión':
      return 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30';
    case 'Rechazado':
      return 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30';
    case 'Reembolsado':
      return 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30';
    default:
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
  }
};

export interface OrderLogisticsUpdates {
  status?: Order['status'];
  trackingNumber?: string;
  carrierName?: string;
  paymentStatus?: OrderPaymentStatus;
  paymentReference?: string;
  dispatchNotes?: string;
}

interface AdminOrdersViewProps {
  orders: Order[];
  currency: 'ARS' | 'USD';
  selectedOrder: Order | null;
  onSelectOrder: (order: Order | null) => void;
  onChangeOrderStatus: (orderId: string, status: Order['status']) => void;
  onUpdateOrderLogistics?: (
    orderId: string,
    updates: OrderLogisticsUpdates
  ) => Promise<void> | void;
  onDeleteOrder?: (orderId: string) => Promise<void> | void;
  onSendPushAlert?: (order: Order) => Promise<OrderEmailLogItem | void> | void;
  pushPermission?: PushPermissionState;
  onRequestPushPermission?: () => void;
  emailServiceStatus?: EmailServiceStatus;
  emailLogs?: OrderEmailLogItem[];
  storeName?: string;
  emailTemplates?: OrderEmailTemplatesMap;
  businessInfo?: PirataBusinessInfo;
  onNotify?: (msg: string) => void;
  hasMoreOrders?: boolean;
  isLoadingMoreOrders?: boolean;
  onLoadMoreOrders?: () => void;
}

const formatMoney = (amount: number, currency: 'ARS' | 'USD') => {
  const value = currency === 'USD' ? Math.round(amount / 1150) : amount;
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value);
};

export const AdminOrdersView: React.FC<AdminOrdersViewProps> = ({
  orders,
  currency,
  selectedOrder,
  onSelectOrder,
  onChangeOrderStatus,
  onUpdateOrderLogistics,
  onDeleteOrder,
  onSendPushAlert,
  pushPermission = 'default',
  onRequestPushPermission,
  emailServiceStatus,
  emailLogs = [],
  storeName = 'EL PIRATA CBA',
  emailTemplates,
  businessInfo,
  onNotify,
  hasMoreOrders = false,
  isLoadingMoreOrders = false,
  onLoadMoreOrders,
}) => {
  const [statusFilter, setStatusFilter] = useState<'Todos' | Order['status']>('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewEmailLogId, setPreviewEmailLogId] = useState<string | null>(null);
  const [generatedPreviewMode, setGeneratedPreviewMode] = useState<'html' | 'text'>('html');
  const [isSendingManualEmail, setIsSendingManualEmail] = useState(false);
  const [copiedGeneratedEmail, setCopiedGeneratedEmail] = useState(false);

  // Logistics, carrier & payment editor state for selectedOrder
  const [editCarrierName, setEditCarrierName] = useState('');
  const [editTrackingNumber, setEditTrackingNumber] = useState('');
  const [editPaymentStatus, setEditPaymentStatus] = useState<OrderPaymentStatus>('Pendiente');
  const [editPaymentReference, setEditPaymentReference] = useState('');
  const [editDispatchNotes, setEditDispatchNotes] = useState('');
  const [isSavingLogistics, setIsSavingLogistics] = useState(false);
  const [isCheckingMpPayment, setIsCheckingMpPayment] = useState(false);
  const [mpVerifyMessage, setMpVerifyMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [qrPreviewUrl, setQrPreviewUrl] = useState<string>('');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<'label' | 'remito' | null>(null);
  const [copiedField, setCopiedField] = useState<'phone' | 'shipping' | null>(null);
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(null);
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);
  const mpVerifyAbortRef = useRef<AbortController | null>(null);
  const copyEmailTimerRef = useRef<number | null>(null);
  const copyFieldTimerRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      mpVerifyAbortRef.current?.abort();
      if (copyEmailTimerRef.current !== null) {
        window.clearTimeout(copyEmailTimerRef.current);
      }
      if (copyFieldTimerRef.current !== null) {
        window.clearTimeout(copyFieldTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    mpVerifyAbortRef.current?.abort();
    mpVerifyAbortRef.current = null;
    if (!selectedOrder) {
      setQrPreviewUrl('');
      setMpVerifyMessage(null);
      return;
    }
    setEditCarrierName(selectedOrder.carrierName || '');
    setEditTrackingNumber(selectedOrder.trackingNumber || '');
    setEditPaymentStatus(selectedOrder.paymentStatus || 'Pendiente');
    setEditPaymentReference(selectedOrder.paymentReference || '');
    setEditDispatchNotes(selectedOrder.dispatchNotes || '');
    setMpVerifyMessage(null);
    setCopiedField(null);

    let cancelled = false;
    void generateQrDataUrl(buildOrderQrPayload(selectedOrder, storeName))
      .then((dataUrl) => {
        if (!cancelled) setQrPreviewUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setQrPreviewUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [selectedOrder, storeName]);

  const handleSaveLogistics = async () => {
    if (!selectedOrder || !onUpdateOrderLogistics) return;
    setIsSavingLogistics(true);
    try {
      await onUpdateOrderLogistics(selectedOrder.id, {
        carrierName: editCarrierName.trim(),
        trackingNumber: editTrackingNumber.trim() || selectedOrder.trackingNumber,
        paymentStatus: editPaymentStatus,
        paymentReference: editPaymentReference.trim(),
        dispatchNotes: editDispatchNotes.trim(),
      });
    } finally {
      if (isMountedRef.current) {
        setIsSavingLogistics(false);
      }
    }
  };

  const handleConfirmDeleteOrder = async (orderId: string) => {
    if (!onDeleteOrder || deletingOrderId) return;
    setDeletingOrderId(orderId);
    try {
      await onDeleteOrder(orderId);
      if (isMountedRef.current) {
        setConfirmDeleteOrderId((prev) => (prev === orderId ? null : prev));
        if (selectedOrder?.id === orderId) {
          onSelectOrder(null);
        }
      }
    } catch {
      // Error feedback is handled by the caller
    } finally {
      if (isMountedRef.current) {
        setDeletingOrderId((prev) => (prev === orderId ? null : prev));
      }
    }
  };

  const handleVerifyMpPayment = async () => {
    if (!selectedOrder) return;
    mpVerifyAbortRef.current?.abort();
    const controller = new AbortController();
    mpVerifyAbortRef.current = controller;
    setIsCheckingMpPayment(true);
    setMpVerifyMessage(null);
    try {
      const res = await workerFetchJson<{
        ok?: boolean;
        found?: boolean;
        mode?: string;
        mpPaymentId?: string;
        mpStatus?: string;
        paymentStatus?: OrderPaymentStatus;
        detail?: string;
        error?: string;
      }>(`/api/payments/order/${encodeURIComponent(selectedOrder.id)}`, {
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!isMountedRef.current || controller.signal.aborted) return;
      const data = res.data || {};

      if (!res.ok || !data.ok) {
        setMpVerifyMessage({
          ok: false,
          text: data.error || 'No se pudo consultar el estado en Mercado Pago.',
        });
        return;
      }

      if (!data.found) {
        setMpVerifyMessage({
          ok: false,
          text:
            data.mode === 'manual'
              ? 'Mercado Pago no tiene Access Token conectado en el servidor.'
              : 'Todavía no se registran pagos en Mercado Pago para este pedido.',
        });
        return;
      }

      const resolvedStatus: OrderPaymentStatus = data.paymentStatus || 'Pendiente';
      const refText = `MP #${data.mpPaymentId || ''} (${data.mpStatus || 'ok'}${
        data.detail ? ` · ${data.detail}` : ''
      })`.trim();
      setEditPaymentStatus(resolvedStatus);
      setEditPaymentReference(refText);

      if (onUpdateOrderLogistics) {
        await onUpdateOrderLogistics(selectedOrder.id, {
          paymentStatus: resolvedStatus,
          paymentReference: refText,
        });
      }

      if (!isMountedRef.current || controller.signal.aborted) return;
      setMpVerifyMessage({
        ok: true,
        text: `Pago verificado en Mercado Pago: ${resolvedStatus} (${refText}).`,
      });
    } catch (err) {
      if (
        (err instanceof DOMException && err.name === 'AbortError') ||
        !isMountedRef.current
      ) {
        return;
      }
      setMpVerifyMessage({
        ok: false,
        text:
          err instanceof Error
            ? err.message
            : 'Error consultando la API de Mercado Pago.',
      });
    } finally {
      if (isMountedRef.current && mpVerifyAbortRef.current === controller) {
        mpVerifyAbortRef.current = null;
        setIsCheckingMpPayment(false);
      }
    }
  };

  const handleDownloadLabelPdf = async () => {
    if (!selectedOrder) return;
    setIsGeneratingPdf('label');
    try {
      const mergedOrder: Order = {
        ...selectedOrder,
        carrierName: editCarrierName.trim() || selectedOrder.carrierName,
        trackingNumber: editTrackingNumber.trim() || selectedOrder.trackingNumber,
        dispatchNotes: editDispatchNotes.trim() || selectedOrder.dispatchNotes,
      };
      await generateShippingLabelPdf(mergedOrder, storeName, businessInfo);
      onNotify?.(`Etiqueta de despacho #${selectedOrder.id} descargada`);
    } finally {
      setIsGeneratingPdf(null);
    }
  };

  const handleDownloadRemitoPdf = async () => {
    if (!selectedOrder) return;
    setIsGeneratingPdf('remito');
    try {
      const mergedOrder: Order = {
        ...selectedOrder,
        carrierName: editCarrierName.trim() || selectedOrder.carrierName,
        trackingNumber: editTrackingNumber.trim() || selectedOrder.trackingNumber,
        paymentStatus: editPaymentStatus,
        dispatchNotes: editDispatchNotes.trim() || selectedOrder.dispatchNotes,
      };
      await generatePackingSlipPdf(mergedOrder, storeName, businessInfo, currency);
      onNotify?.(`Remito A4 #${selectedOrder.id} descargado`);
    } finally {
      setIsGeneratingPdf(null);
    }
  };

  const normalizeStatus = (status: Order['status']): Order['status'] => {
    if (status === 'Preparando envío') return 'En preparación';
    if (status === 'En camino') return 'Enviado';
    return status;
  };

  const [ordersPage, setOrdersPage] = useState(1);
  const ORDERS_PAGE_SIZE = 20;

  useEffect(() => {
    setOrdersPage(1);
  }, [statusFilter, searchQuery]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      const normalized = normalizeStatus(order.status);
      if (statusFilter !== 'Todos' && normalized !== statusFilter) return false;
      if (!q) return true;
      return (
        order.id.toLowerCase().includes(q) ||
        order.shippingAddress.fullName.toLowerCase().includes(q) ||
        order.shippingAddress.street.toLowerCase().includes(q) ||
        order.shippingAddress.city.toLowerCase().includes(q) ||
        order.shippingAddress.state.toLowerCase().includes(q) ||
        order.shippingAddress.postalCode.toLowerCase().includes(q) ||
        (order.customerPhone || '').toLowerCase().includes(q) ||
        (order.customerEmail || '').toLowerCase().includes(q) ||
        (order.shippingZone || '').toLowerCase().includes(q) ||
        order.trackingNumber.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, searchQuery]);

  const totalOrdersPages = Math.max(
    1,
    Math.ceil(filteredOrders.length / ORDERS_PAGE_SIZE)
  );
  const safeOrdersPage = Math.min(ordersPage, totalOrdersPages);
  const ordersStartIdx = (safeOrdersPage - 1) * ORDERS_PAGE_SIZE;
  const paginatedOrders = useMemo(
    () =>
      filteredOrders.slice(ordersStartIdx, ordersStartIdx + ORDERS_PAGE_SIZE),
    [filteredOrders, ordersStartIdx]
  );

  const countsByStatus = useMemo(() => {
    const counts: Record<string, number> = { Todos: orders.length };
    ADMIN_ORDER_STATUSES.forEach((st) => {
      counts[st] = orders.filter((o) => normalizeStatus(o.status) === st).length;
    });
    return counts;
  }, [orders]);

  const extractedOrderData = useMemo(() => {
    if (!selectedOrder) return null;
    return extractOrderPurchaseSummary(selectedOrder, normalizeStatus(selectedOrder.status));
  }, [selectedOrder]);

  const generatedOrderEmail = useMemo(() => {
    if (!selectedOrder || !extractedOrderData) return null;
    const resolvedTemplate = resolveOrderEmailTemplate(
      emailTemplates,
      extractedOrderData.normalizedStatus
    );
    const resolvedBusiness = mergePirataBusinessInfo(businessInfo);
    return {
      template: resolvedTemplate,
      preview: renderOrderEmailPreview({
        template: resolvedTemplate,
        order: selectedOrder,
        newStatus: extractedOrderData.normalizedStatus,
        storeName,
        businessInfo: resolvedBusiness,
        appBaseUrl: typeof window !== 'undefined' ? window.location.origin : '',
      }),
    };
  }, [selectedOrder, extractedOrderData, emailTemplates, businessInfo, storeName]);

  const handleDispatchSelectedOrderNotification = async () => {
    if (!selectedOrder || !onSendPushAlert || isSendingManualEmail) return;
    setIsSendingManualEmail(true);
    try {
      await onSendPushAlert(selectedOrder);
    } finally {
      setIsSendingManualEmail(false);
    }
  };

  const handleCopyGeneratedEmail = async () => {
    if (!generatedOrderEmail) return;
    const payload = `Asunto: ${generatedOrderEmail.preview.subject}\n\n${generatedOrderEmail.preview.text}`;
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedGeneratedEmail(true);
      onNotify?.('Correo generado copiado al portapapeles');
      if (copyEmailTimerRef.current !== null) {
        window.clearTimeout(copyEmailTimerRef.current);
      }
      copyEmailTimerRef.current = window.setTimeout(() => {
        copyEmailTimerRef.current = null;
        if (isMountedRef.current) setCopiedGeneratedEmail(false);
      }, 2000);
    } catch {
      onNotify?.('No se pudo copiar automáticamente al portapapeles');
    }
  };

  const handleCopyOrderField = async (
    text: string,
    field: 'phone' | 'shipping',
    toastMsg: string
  ) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      onNotify?.(toastMsg);
      if (copyFieldTimerRef.current !== null) {
        window.clearTimeout(copyFieldTimerRef.current);
      }
      copyFieldTimerRef.current = window.setTimeout(() => {
        copyFieldTimerRef.current = null;
        if (isMountedRef.current) setCopiedField(null);
      }, 2000);
    } catch {
      onNotify?.('No se pudo copiar automáticamente al portapapeles');
    }
  };

  const buildOrderShippingClipboardText = (order: Order) => {
    const lines = [
      `Pedido: #${order.id}`,
      `Destinatario: ${order.shippingAddress.fullName || 'Cliente'}`,
      `Teléfono: ${order.customerPhone?.trim() || 'No informado'}`,
      `Email: ${order.customerEmail?.trim() || 'No informado'}`,
      `Dirección de entrega: ${order.shippingAddress.street}`,
      `Localidad / Prov / CP: ${order.shippingAddress.city}, ${order.shippingAddress.state} (CP ${order.shippingAddress.postalCode})`,
    ];
    if (order.shippingZone) lines.push(`Zona de envío: ${order.shippingZone}`);
    if (order.carrierName) lines.push(`Transporte: ${order.carrierName}`);
    if (order.dispatchNotes) lines.push(`Notas: ${order.dispatchNotes}`);
    lines.push(`Tracking: ${order.trackingNumber}`);
    return lines.join('\n');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Ventas y Pedidos
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Controlá estados de preparación, despachos y dispará notificaciones push por Service Worker.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <button
            type="button"
            disabled={filteredOrders.length === 0}
            onClick={() => {
              const count = exportOrdersHistoryToCsv(
                filteredOrders,
                currency,
                statusFilter === 'Todos' ? 'historial' : statusFilter.toLowerCase().replace(/\s+/g, '_')
              );
              onNotify?.(`Historial exportado en CSV (${count} ${count === 1 ? 'pedido' : 'pedidos'})`);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-800 dark:text-slate-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5 text-[#0EA5E9]" />
            <span>Exportar CSV ({filteredOrders.length})</span>
          </button>

          {pushPermission === 'granted' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold whitespace-nowrap shrink-0">
              <BellRing className="w-3.5 h-3.5" />
              <span>Push SW activo</span>
            </span>
          ) : pushPermission !== 'unsupported' && onRequestPushPermission ? (
            <button
              type="button"
              onClick={onRequestPushPermission}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Activar permiso Push SW</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Filter Tabs + Search Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['Todos', ...ADMIN_ORDER_STATUSES] as const).map((tab) => {
            const isActive = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <span>{tab}</span>
                <span
                  className={`text-[11px] tabular-nums ${
                    isActive ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {countsByStatus[tab] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            inputMode="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por # pedido, cliente, dirección, teléfono o tracking..."
            className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:border-[#0EA5E9]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {filteredOrders.length === 0 ? (
          <div className="p-10 text-center space-y-2 text-xs text-slate-500 dark:text-slate-400">
            <Package className="w-8 h-8 mx-auto text-slate-400" />
            <p className="font-semibold text-slate-700 dark:text-slate-200">
              No hay pedidos que coincidan con el filtro seleccionado
            </p>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('Todos');
                setSearchQuery('');
              }}
              className="mt-1 px-4 py-2 bg-transparent border border-[#4BA2B6] text-[#4BA2B6] font-semibold rounded-lg cursor-pointer"
            >
              Ver todos los pedidos
            </button>
          </div>
        ) : (
          <>
            {/* Mobile Cards View (status + Ver Detalle always visible on-screen) */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedOrders.map((order) => {
                const totalUnits = order.items.reduce((s, it) => s + it.quantity, 0);
                const normalizedStatus = normalizeStatus(order.status);
                const payStatus = order.paymentStatus || 'Pendiente';
                return (
                  <div key={`mob-ord-${order.id}`} className="p-3.5 space-y-2.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                            #{order.id}
                          </span>
                          <span
                            className={`inline-block px-2 py-0.5 rounded-xs border text-[10px] font-bold ${getPaymentStatusBadgeClasses(
                              payStatus
                            )}`}
                          >
                            {payStatus}
                          </span>
                        </div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                          {order.shippingAddress.fullName}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {totalUnits} {totalUnits === 1 ? 'unidad' : 'unidades'}
                          {order.shippingZone ? ` · ${order.shippingZone}` : ''}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums block">
                          {formatMoney(order.total, currency)}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono block">
                          {order.createdAt}
                        </span>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 space-y-1 text-[11px]">
                      <div className="flex items-start gap-1.5 text-slate-700 dark:text-slate-200">
                        <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="font-semibold leading-snug break-words">
                            {order.shippingAddress.street}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400">
                            {order.shippingAddress.city}, {order.shippingAddress.state} (CP{' '}
                            {order.shippingAddress.postalCode})
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-slate-700 dark:text-slate-200">
                        <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
                          <Phone className="w-3 h-3 text-[#0EA5E9] shrink-0" />
                          <span>
                            {order.customerPhone?.trim() || 'Sin teléfono'}
                          </span>
                        </span>
                        {order.customerEmail && (
                          <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 truncate max-w-full">
                            <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{order.customerEmail}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <select
                        value={normalizedStatus}
                        aria-label={`Estado del pedido ${order.id}`}
                        onChange={(e) =>
                          onChangeOrderStatus(order.id, e.target.value as Order['status'])
                        }
                        className={`flex-1 min-w-[140px] min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-semibold bg-white dark:bg-slate-950 focus:outline-hidden focus:ring-2 focus:ring-[#0EA5E9] cursor-pointer ${getStatusBadgeClasses(
                          normalizedStatus
                        )}`}
                      >
                        {ADMIN_ORDER_STATUSES.map((st) => (
                          <option
                            key={st}
                            value={st}
                            className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                          >
                            {st}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => onSelectOrder(order)}
                        className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-[#3E8DA0] hover:text-white text-slate-800 dark:text-slate-200 font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Ver Detalle</span>
                      </button>

                      {onDeleteOrder &&
                        (confirmDeleteOrderId === order.id ? (
                          <div className="w-full flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60">
                            <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-200">
                              ¿Eliminar este pedido?
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={deletingOrderId === order.id}
                                onClick={() => setConfirmDeleteOrderId(null)}
                                className="min-h-[30px] px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                disabled={deletingOrderId === order.id}
                                onClick={() => void handleConfirmDeleteOrder(order.id)}
                                className="min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-[11px] font-bold cursor-pointer disabled:opacity-60"
                              >
                                {deletingOrderId === order.id && (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                )}
                                <span>Confirmar</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteOrderId(order.id)}
                            aria-label={`Eliminar pedido ${order.id}`}
                            className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-rose-50 dark:bg-rose-950/30 hover:bg-[#3E8DA0] hover:text-white text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60 font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Eliminar pedido</span>
                          </button>
                        ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-semibold">Pedido / Envío</th>
                  <th className="py-3 px-4 font-semibold">Cliente, entrega y teléfono</th>
                  <th className="py-3 px-4 font-semibold">Artículos</th>
                  <th className="py-3 px-4 font-semibold">Pago</th>
                  <th className="py-3 px-4 font-semibold text-right">Total</th>
                  <th className="py-3 px-4 font-semibold">Cambiar estado</th>
                  <th className="py-3 px-4 font-semibold text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {paginatedOrders.map((order) => {
                  const totalUnits = order.items.reduce((s, it) => s + it.quantity, 0);
                  const normalizedStatus = normalizeStatus(order.status);
                  const payStatus = order.paymentStatus || 'Pendiente';
                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors align-top"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-mono font-bold text-slate-900 dark:text-slate-100 block">
                          #{order.id}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400 block">
                          {order.trackingNumber}
                        </span>
                        {order.carrierName && (
                          <span className="text-[10px] text-[#0284C7] dark:text-sky-400 font-semibold block">
                            {order.carrierName}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 min-w-[230px] max-w-[300px]">
                        <p className="font-bold text-slate-900 dark:text-slate-100">
                          {order.shippingAddress.fullName}
                        </p>
                        <div className="flex items-start gap-1 text-[11px] text-slate-700 dark:text-slate-300 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <span className="font-medium block break-words">
                              {order.shippingAddress.street}
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 block">
                              {order.shippingAddress.city}, {order.shippingAddress.state} (CP{' '}
                              {order.shippingAddress.postalCode})
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1 text-[11px]">
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                            <Phone className="w-3 h-3 text-[#0EA5E9] shrink-0" />
                            <span>
                              {order.customerPhone?.trim() || 'Sin teléfono'}
                            </span>
                          </span>
                          {order.customerEmail && (
                            <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
                              <Mail className="w-3 h-3 shrink-0" />
                              <span className="truncate">{order.customerEmail}</span>
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        <span className="block">
                          {totalUnits} {totalUnits === 1 ? 'unidad' : 'unidades'}
                        </span>
                        <span className="text-[10px] text-slate-400">{order.createdAt}</span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-xs border text-[10px] font-bold ${getPaymentStatusBadgeClasses(
                            payStatus
                          )}`}
                        >
                          {payStatus}
                        </span>
                        <span className="block text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 max-w-[130px] truncate">
                          {order.paymentMethod}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                        <span className="block">{formatMoney(order.total, currency)}</span>
                        {typeof order.shippingCost === 'number' && order.shippingCost > 0 && (
                          <span className="text-[10px] font-normal text-slate-400">
                            inc. envío {formatMoney(order.shippingCost, currency)}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          value={normalizedStatus}
                          aria-label={`Estado del pedido ${order.id}`}
                          onChange={(e) =>
                            onChangeOrderStatus(order.id, e.target.value as Order['status'])
                          }
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold bg-white dark:bg-slate-950 focus:outline-hidden focus:ring-2 focus:ring-[#0EA5E9] cursor-pointer ${getStatusBadgeClasses(
                            normalizedStatus
                          )}`}
                        >
                          {ADMIN_ORDER_STATUSES.map((st) => (
                            <option
                              key={st}
                              value={st}
                              className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                            >
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectOrder(order)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-[#3E8DA0] hover:text-white text-slate-800 dark:text-slate-200 font-semibold rounded-lg transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Ver Detalle</span>
                          </button>

                          {onDeleteOrder &&
                            (confirmDeleteOrderId === order.id ? (
                              <div className="inline-flex items-center gap-1 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 px-2 py-1 rounded-lg">
                                <button
                                  type="button"
                                  disabled={deletingOrderId === order.id}
                                  onClick={() => setConfirmDeleteOrderId(null)}
                                  className="px-2 py-1 rounded-md bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-medium cursor-pointer disabled:opacity-50"
                                >
                                  Cancelar
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingOrderId === order.id}
                                  onClick={() => void handleConfirmDeleteOrder(order.id)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-[11px] font-bold cursor-pointer disabled:opacity-60"
                                >
                                  {deletingOrderId === order.id && (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  )}
                                  <span>Confirmar</span>
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteOrderId(order.id)}
                                title={`Eliminar pedido #${order.id}`}
                                aria-label={`Eliminar pedido #${order.id}`}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-rose-50 dark:bg-rose-950/30 hover:bg-[#3E8DA0] hover:text-white text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60 font-semibold rounded-lg transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Eliminar pedido</span>
                              </button>
                            ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {(totalOrdersPages > 1 || (hasMoreOrders && onLoadMoreOrders)) && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 text-xs">
              <span className="text-slate-600 dark:text-slate-300 tabular-nums">
                Mostrando{' '}
                <strong className="text-slate-900 dark:text-slate-100">
                  {ordersStartIdx + 1}–
                  {Math.min(ordersStartIdx + ORDERS_PAGE_SIZE, filteredOrders.length)}
                </strong>{' '}
                de{' '}
                <strong className="text-slate-900 dark:text-slate-100">
                  {filteredOrders.length}
                </strong>{' '}
                pedidos
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {totalOrdersPages > 1 && (
                  <>
                    <button
                      type="button"
                      disabled={safeOrdersPage <= 1}
                      onClick={() => setOrdersPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Anterior</span>
                    </button>
                    <span className="px-2.5 py-1 font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                      {safeOrdersPage} / {totalOrdersPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeOrdersPage >= totalOrdersPages}
                      onClick={() =>
                        setOrdersPage((p) => Math.min(totalOrdersPages, p + 1))
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <span>Siguiente</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                {hasMoreOrders && onLoadMoreOrders && (
                  <button
                    type="button"
                    disabled={isLoadingMoreOrders}
                    onClick={onLoadMoreOrders}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 disabled:opacity-60 text-[#4BA2B6] font-semibold cursor-pointer"
                  >
                    {isLoadingMoreOrders && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    )}
                    <span>Cargar más pedidos</span>
                  </button>
                )}
              </div>
            </div>
          )}
          </>
        )}
      </div>

      {/* Order Detail Slide-Over Panel */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[1px] animate-in fade-in"
          role="dialog"
          aria-modal="true"
          aria-label={`Detalle del pedido ${selectedOrder.id}`}
          onClick={() => onSelectOrder(null)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full shadow-2xl flex flex-col pt-[env(safe-area-inset-top)] animate-in slide-in-from-right duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Panel Header */}
            <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-xs font-mono text-[#0EA5E9] font-semibold">
                  Pedido #{selectedOrder.id}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                  {selectedOrder.shippingAddress.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onSelectOrder(null)}
                aria-label="Cerrar detalle"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Panel Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              {/* Status Selector */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                      Estado del pedido
                    </span>
                    <span className="text-xs text-slate-700 dark:text-slate-300">
                      Creado: {selectedOrder.createdAt}
                    </span>
                  </div>
                  <select
                    value={normalizeStatus(selectedOrder.status)}
                    onChange={(e) =>
                      onChangeOrderStatus(
                        selectedOrder.id,
                        e.target.value as Order['status']
                      )
                    }
                    className={`px-3 py-2 rounded-lg border text-xs font-bold bg-white dark:bg-slate-950 focus:outline-hidden focus:ring-2 focus:ring-[#0EA5E9] cursor-pointer ${getStatusBadgeClasses(
                      normalizeStatus(selectedOrder.status)
                    )}`}
                  >
                    {ADMIN_ORDER_STATUSES.map((st) => (
                      <option
                        key={st}
                        value={st}
                        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      >
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                {onSendPushAlert && (
                  <button
                    type="button"
                    disabled={isSendingManualEmail}
                    onClick={() => void handleDispatchSelectedOrderNotification()}
                    className="w-full min-h-[38px] inline-flex items-center justify-center gap-2 px-3 py-2 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 disabled:opacity-60 text-[#4BA2B6] font-bold rounded-lg transition-colors cursor-pointer disabled:cursor-wait"
                  >
                    {isSendingManualEmail ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <BellRing className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {isSendingManualEmail
                        ? 'Generando y enviando notificación...'
                        : 'Notificar cliente (Push + Email)'}
                    </span>
                  </button>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>
                      API Email:{' '}
                      <strong className="text-slate-900 dark:text-slate-100">
                        {getEmailProviderLabel(emailServiceStatus?.provider || 'preview')}
                      </strong>
                    </span>
                  </span>
                  <span className="truncate max-w-[170px] text-slate-500">
                    {selectedOrder.customerEmail || 'Sin email'}
                  </span>
                </div>

                {onDeleteOrder && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                    {confirmDeleteOrderId === selectedOrder.id ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60">
                        <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-200">
                          ¿Eliminar definitivamente este pedido?
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={deletingOrderId === selectedOrder.id}
                            onClick={() => setConfirmDeleteOrderId(null)}
                            className="min-h-[30px] px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            disabled={deletingOrderId === selectedOrder.id}
                            onClick={() =>
                              void handleConfirmDeleteOrder(selectedOrder.id)
                            }
                            className="min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-[11px] font-bold cursor-pointer disabled:opacity-60"
                          >
                            {deletingOrderId === selectedOrder.id && (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            )}
                            <span>Confirmar eliminación</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteOrderId(selectedOrder.id)}
                        className="w-full min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/25 hover:bg-[#3E8DA0] hover:text-white text-rose-600 dark:text-rose-400 font-semibold transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Eliminar pedido</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Customer Delivery & Contact Details (Top priority for dispatching) */}
              <div className="space-y-3 p-4 rounded-xl border border-orange-200 dark:border-orange-900/50 bg-orange-50/40 dark:bg-orange-950/15">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#EA580C] shrink-0" />
                    <span>Datos del cliente y destino de entrega</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyOrderField(
                        buildOrderShippingClipboardText(selectedOrder),
                        'shipping',
                        'Datos de envío copiados al portapapeles'
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    {copiedField === 'shipping' ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3 text-[#0EA5E9]" />
                    )}
                    <span>
                      {copiedField === 'shipping'
                        ? 'Datos copiados'
                        : 'Copiar datos de envío'}
                    </span>
                  </button>
                </div>

                <div className="space-y-2.5 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900/90 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-[#0EA5E9] shrink-0" />
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                        Destinatario
                      </span>
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {selectedOrder.shippingAddress.fullName || 'Cliente'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                    <MapPin className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                        Dónde se entrega
                      </span>
                      <p className="font-bold text-slate-900 dark:text-slate-100 break-words">
                        {selectedOrder.shippingAddress.street}
                      </p>
                      <p className="text-slate-600 dark:text-slate-300">
                        {selectedOrder.shippingAddress.city},{' '}
                        {selectedOrder.shippingAddress.state} (CP{' '}
                        {selectedOrder.shippingAddress.postalCode})
                      </p>
                      {selectedOrder.shippingZone && (
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-xs bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-[10px] font-semibold text-[#0284C7] dark:text-sky-300">
                          Zona: {selectedOrder.shippingZone}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-[#0EA5E9] shrink-0" />
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                          Teléfono / WhatsApp
                        </span>
                        {selectedOrder.customerPhone?.trim() ? (
                          <a
                            href={`tel:${selectedOrder.customerPhone.trim().replace(/\s+/g, '')}`}
                            className="font-bold text-[#0284C7] dark:text-sky-400 hover:underline tabular-nums"
                          >
                            {selectedOrder.customerPhone.trim()}
                          </a>
                        ) : (
                          <span className="text-slate-500 dark:text-slate-400">
                            Sin teléfono registrado
                          </span>
                        )}
                      </div>
                    </div>
                    {selectedOrder.customerPhone?.trim() && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyOrderField(
                            selectedOrder.customerPhone?.trim() || '',
                            'phone',
                            'Teléfono copiado al portapapeles'
                          )
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        {copiedField === 'phone' ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedField === 'phone' ? 'Copiado' : 'Copiar tel.'}</span>
                      </button>
                    )}
                  </div>

                  {selectedOrder.customerEmail && (
                    <div className="flex items-center gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                      <Mail className="w-4 h-4 text-[#0EA5E9] shrink-0" />
                      <span className="truncate">{selectedOrder.customerEmail}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>{selectedOrder.paymentMethod}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono">
                      <Truck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{selectedOrder.trackingNumber}</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Dispatch Label QR & PDF Remito */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-bold text-slate-900 dark:text-slate-100 text-xs flex items-center gap-1.5">
                    <QrCode className="w-4 h-4 text-[#EA580C] shrink-0" />
                    <span>Etiqueta de Despacho (QR) y Remito PDF</span>
                  </h4>
                  <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                    CP {selectedOrder.shippingAddress.postalCode}
                  </span>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
                  {qrPreviewUrl ? (
                    <img
                      src={qrPreviewUrl}
                      alt={`QR seguimiento ${selectedOrder.trackingNumber}`}
                      className="w-20 h-20 rounded-lg border border-slate-200 dark:border-slate-700 bg-white p-1 shrink-0"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-lg border border-slate-200 dark:border-slate-700 bg-white flex items-center justify-center shrink-0">
                      <QrCode className="w-7 h-7 text-slate-400" />
                    </div>
                  )}

                  <div className="flex-1 grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      disabled={isGeneratingPdf !== null}
                      onClick={() => void handleDownloadLabelPdf()}
                      className="w-full min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 disabled:opacity-60 text-[#4BA2B6] text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      {isGeneratingPdf === 'label' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Printer className="w-3.5 h-3.5" />
                      )}
                      <span>Descargar Etiqueta Térmica (100×150mm)</span>
                    </button>

                    <button
                      type="button"
                      disabled={isGeneratingPdf !== null}
                      onClick={() => void handleDownloadRemitoPdf()}
                      className="w-full min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 text-slate-800 dark:text-slate-100 text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      {isGeneratingPdf === 'remito' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <FileText className="w-3.5 h-3.5 text-[#0EA5E9]" />
                      )}
                      <span>Descargar Remito A4 PDF</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Logistics & Payment Reconciliation Editor */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-bold text-slate-900 dark:text-slate-100 text-xs flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-[#0EA5E9]" />
                    <span>Logística, Transporte y Conciliación de Pago</span>
                  </h4>
                  <span
                    className={`px-2 py-0.5 rounded-xs border text-[10px] font-bold ${getPaymentStatusBadgeClasses(
                      editPaymentStatus
                    )}`}
                  >
                    {editPaymentStatus}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                      Correo / Transporte asignado
                    </label>
                    <input
                      type="text"
                      list="pirata-carriers-list"
                      value={editCarrierName}
                      onChange={(e) => setEditCarrierName(e.target.value)}
                      placeholder="Ej: Andreani, Correo Argentino"
                      className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100"
                    />
                    <datalist id="pirata-carriers-list">
                      {DEFAULT_CARRIERS.map((carrier) => (
                        <option key={carrier} value={carrier} />
                      ))}
                    </datalist>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                      Código de seguimiento (Tracking)
                    </label>
                    <input
                      type="text"
                      value={editTrackingNumber}
                      onChange={(e) => setEditTrackingNumber(e.target.value)}
                      className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                      Estado del cobro
                    </label>
                    <select
                      value={editPaymentStatus}
                      onChange={(e) =>
                        setEditPaymentStatus(e.target.value as OrderPaymentStatus)
                      }
                      className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-900 dark:text-slate-100 cursor-pointer"
                    >
                      {ORDER_PAYMENT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                      Comprobante / ID Mercado Pago
                    </label>
                    <input
                      type="text"
                      value={editPaymentReference}
                      onChange={(e) => setEditPaymentReference(e.target.value)}
                      placeholder="Ej: MP #123456 o Nro op."
                      className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                    Notas internas de despacho (aparecen en etiqueta y remito)
                  </label>
                  <textarea
                    rows={2}
                    value={editDispatchNotes}
                    onChange={(e) => setEditDispatchNotes(e.target.value)}
                    placeholder="Ej: Entregar en portería de 9 a 17 hs · Bulto frágil"
                    className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 resize-none"
                  />
                </div>

                {selectedOrder.paymentUrl && (
                  <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/60 text-[11px]">
                    <span className="text-slate-700 dark:text-slate-300 font-medium truncate">
                      Link Checkout Pro generado
                    </span>
                    <a
                      href={selectedOrder.paymentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-[#0284C7] dark:text-sky-400 hover:underline shrink-0"
                    >
                      <span>Abrir link MP</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}

                {mpVerifyMessage && (
                  <div
                    role="status"
                    className={`p-2.5 rounded-lg border text-[11px] flex items-start gap-2 ${
                      mpVerifyMessage.ok
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                        : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                    }`}
                  >
                    {mpVerifyMessage.ok ? (
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    )}
                    <span className="font-semibold">{mpVerifyMessage.text}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {onUpdateOrderLogistics && (
                    <button
                      type="button"
                      disabled={isSavingLogistics}
                      onClick={() => void handleSaveLogistics()}
                      className="flex-1 min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 disabled:opacity-60 text-[#4BA2B6] text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      {isSavingLogistics ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      <span>Guardar logística y pago</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isCheckingMpPayment}
                    onClick={() => void handleVerifyMpPayment()}
                    className="min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 text-[#0EA5E9] ${
                        isCheckingMpPayment ? 'animate-spin' : ''
                      }`}
                    />
                    <span>Consultar Mercado Pago</span>
                  </button>
                </div>
              </div>

              {/* Extracted Customer Purchase Data + Automatic Confirmation Email Preview */}
              {extractedOrderData && generatedOrderEmail && (
                <div className="space-y-3 p-4 rounded-xl border border-sky-200 dark:border-sky-900/70 bg-sky-50/50 dark:bg-sky-950/25">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-bold text-slate-900 dark:text-slate-100 text-xs flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#0EA5E9]" />
                      <span>Extracción de datos y correo automático</span>
                    </h4>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-xs bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800 text-[#0284C7] dark:text-sky-300">
                      Plantilla: {extractedOrderData.normalizedStatus}
                    </span>
                  </div>

                  {/* Extracted Fields Grid */}
                  <div className="grid grid-cols-1 gap-1.5 p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px]">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400 shrink-0">Nombre:</span>
                      <span className="font-bold text-slate-900 dark:text-slate-100 text-right">
                        {extractedOrderData.customerName}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400 shrink-0">Dirección:</span>
                      <span className="font-medium text-slate-800 dark:text-slate-200 text-right">
                        {extractedOrderData.fullAddress}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400 shrink-0">Teléfono:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 text-right tabular-nums">
                        {extractedOrderData.customerPhone || 'No informado'}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400 shrink-0">Email destino:</span>
                      <span className="font-semibold text-[#0284C7] dark:text-sky-400 text-right truncate">
                        {extractedOrderData.customerEmail || 'Sin email registrado'}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                      <span className="text-slate-500 dark:text-slate-400 shrink-0">Productos:</span>
                      <span className="font-medium text-slate-800 dark:text-slate-200 text-right">
                        {extractedOrderData.itemsSummary}
                      </span>
                    </div>
                  </div>

                  {/* Generated Subject & Preview Mode Switch */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 min-w-0 truncate flex-1">
                        Asunto: <strong className="text-slate-900 dark:text-slate-100">{generatedOrderEmail.preview.subject}</strong>
                      </span>
                      <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-0.5 rounded-md shrink-0">
                        <button
                          type="button"
                          onClick={() => setGeneratedPreviewMode('html')}
                          className={`px-2 py-0.5 rounded-xs text-[10px] font-semibold cursor-pointer ${
                            generatedPreviewMode === 'html'
                              ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          HTML
                        </button>
                        <button
                          type="button"
                          onClick={() => setGeneratedPreviewMode('text')}
                          className={`px-2 py-0.5 rounded-xs text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                            generatedPreviewMode === 'text'
                              ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          <FileText className="w-2.5 h-2.5" />
                          <span>Texto</span>
                        </button>
                      </div>
                    </div>

                    {generatedPreviewMode === 'html' ? (
                      <iframe
                        title={`Correo generado para pedido ${selectedOrder.id}`}
                        srcDoc={generatedOrderEmail.preview.html}
                        sandbox=""
                        className="w-full h-64 rounded-lg border border-slate-200 dark:border-slate-700 bg-white"
                      />
                    ) : (
                      <pre className="w-full h-64 overflow-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-[11px] font-mono leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words">
                        {generatedOrderEmail.preview.text}
                      </pre>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleCopyGeneratedEmail()}
                        className="flex-1 min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-semibold cursor-pointer"
                      >
                        {copiedGeneratedEmail ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#0EA5E9]" />
                        )}
                        <span>{copiedGeneratedEmail ? 'Copiado' : 'Copiar correo'}</span>
                      </button>
                      {onSendPushAlert && (
                        <button
                          type="button"
                          disabled={isSendingManualEmail || !extractedOrderData.customerEmail}
                          onClick={() => void handleDispatchSelectedOrderNotification()}
                          className="flex-1 min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 disabled:opacity-50 text-[#4BA2B6] text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed"
                        >
                          {isSendingManualEmail ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Send className="w-3.5 h-3.5" />
                          )}
                          <span>Enviar confirmación ahora</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Order Email Notification Logs */}
              {(() => {
                const orderEmails = emailLogs.filter((l) => l.orderId === selectedOrder.id);
                if (orderEmails.length === 0) return null;
                return (
                  <div className="space-y-2 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                    <h4 className="font-bold text-slate-900 dark:text-slate-100 text-xs flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Correos enviados para este pedido ({orderEmails.length})</span>
                    </h4>
                    <div className="space-y-2">
                      {orderEmails.slice(0, 4).map((log) => {
                        const isOpen = previewEmailLogId === log.id;
                        return (
                          <div
                            key={log.id}
                            className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1.5 text-[11px]"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                                  {log.subject}
                                </p>
                                <p className="text-slate-500 dark:text-slate-400 truncate">
                                  {log.to} · {getEmailProviderLabel(log.provider)}
                                </p>
                                {log.error && (
                                  <p className="text-rose-600 dark:text-rose-400 font-medium">
                                    {log.error}
                                  </p>
                                )}
                                {log.skippedReason && (
                                  <p className="text-amber-600 dark:text-amber-400 font-medium">
                                    {log.skippedReason}
                                  </p>
                                )}
                              </div>
                              <div className="text-right shrink-0 space-y-1">
                                <span
                                  className={`inline-block px-1.5 py-0.5 rounded-xs text-[10px] font-bold ${
                                    log.ok
                                      ? log.mode === 'live'
                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                                        : 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300'
                                      : 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                                  }`}
                                >
                                  {log.ok
                                    ? log.mode === 'live'
                                      ? 'Enviado'
                                      : 'Vista previa'
                                    : log.mode === 'skipped'
                                      ? 'Omitido'
                                      : 'Error'}
                                </span>
                                {log.htmlPreview && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewEmailLogId(isOpen ? null : log.id)
                                    }
                                    className="block ml-auto text-[10px] font-semibold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer"
                                  >
                                    {isOpen ? 'Ocultar vista previa' : 'Ver correo'}
                                  </button>
                                )}
                              </div>
                            </div>
                            {isOpen && log.htmlPreview && (
                              <iframe
                                title={`Correo ${log.id}`}
                                srcDoc={log.htmlPreview}
                                sandbox=""
                                className="w-full h-56 rounded-xs border border-slate-200 dark:border-slate-700 bg-white"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Purchased Items */}
              <div className="space-y-3">
                <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                  Productos comprados ({selectedOrder.items.length})
                </h4>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {selectedOrder.items.map(({ product, quantity }) => (
                    <div
                      key={product.id}
                      className="p-3 flex items-center justify-between gap-3 bg-white dark:bg-slate-900"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={product.image}
                          alt={product.title}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-lg object-cover bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-slate-100 line-clamp-2">
                            {product.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                            {quantity} × {formatMoney(product.price, currency)}
                          </p>
                        </div>
                      </div>
                      <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                        {formatMoney(product.price * quantity, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Panel Footer */}
            <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-1.5">
              {typeof selectedOrder.subtotal === 'number' && (
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Subtotal productos</span>
                  <span className="tabular-nums">
                    {formatMoney(selectedOrder.subtotal, currency)}
                  </span>
                </div>
              )}
              {(selectedOrder.shippingZone || typeof selectedOrder.shippingCost === 'number') && (
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Envío ({selectedOrder.shippingZone || 'Estándar'})</span>
                  <span className="tabular-nums">
                    {selectedOrder.shippingCost && selectedOrder.shippingCost > 0
                      ? formatMoney(selectedOrder.shippingCost, currency)
                      : 'Gratis'}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Total del pedido
                </span>
                <span className="text-xl font-black text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatMoney(selectedOrder.total, currency)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
