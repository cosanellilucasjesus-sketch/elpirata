import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  PackageCheck,
  XCircle,
  ExternalLink,
  RefreshCw,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from 'lucide-react';
import { Order, OrderPaymentStatus } from '../types';
import { workerFetchJson } from '../utils/backgroundWorker';

interface OrdersAndAlertsModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: Order[];
  highlightedOrderId?: string | null;
  hasMoreOrders?: boolean;
  isLoadingMoreOrders?: boolean;
  onLoadMoreOrders?: () => void;
  onCancelOrder?: (orderId: string) => Promise<void> | void;
  onRemoveOrder?: (orderId: string) => Promise<void> | void;
  onPaymentVerified?: (orderId: string, status: OrderPaymentStatus) => void;
}

const getStatusStepIndex = (status: Order['status']): number => {
  if (status === 'Pendiente') return 0;
  if (status === 'En preparación' || status === 'Preparando envío') return 1;
  if (status === 'Enviado' || status === 'En camino') return 2;
  if (status === 'Entregado') return 3;
  return -1;
};

const getStatusBadgeStyle = (status: Order['status']) => {
  switch (status) {
    case 'Pendiente':
      return 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900/60';
    case 'En preparación':
    case 'Preparando envío':
      return 'bg-sky-50 dark:bg-sky-950/50 text-[#0284C7] dark:text-sky-300 border-sky-200 dark:border-sky-900/60';
    case 'Enviado':
    case 'En camino':
      return 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-900/60';
    case 'Entregado':
      return 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/60';
    case 'Cancelado':
      return 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/60';
    default:
      return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';
  }
};

export const OrdersAndAlertsModal: React.FC<OrdersAndAlertsModalProps> = ({
  isOpen,
  onClose,
  orders,
  highlightedOrderId,
  hasMoreOrders = false,
  isLoadingMoreOrders = false,
  onLoadMoreOrders,
  onCancelOrder,
  onRemoveOrder,
  onPaymentVerified,
}) => {
  const getPaymentBadgeStyle = (paymentStatus?: OrderPaymentStatus) => {
    switch (paymentStatus) {
      case 'Abonado':
        return 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/60';
      case 'En revisión':
        return 'bg-sky-50 dark:bg-sky-950/50 text-[#0284C7] dark:text-sky-300 border-sky-200 dark:border-sky-900/60';
      case 'Rechazado':
        return 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/60';
      case 'Reembolsado':
        return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700';
      default:
        return 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900/60';
    }
  };

  const [verifyingOrderId, setVerifyingOrderId] = useState<string | null>(null);
  const [verifiedPaymentMap, setVerifiedPaymentMap] = useState<
    Record<string, { status: OrderPaymentStatus; detail?: string }>
  >({});
  const [confirmCancelOrderId, setConfirmCancelOrderId] = useState<string | null>(null);
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);
  const [removingOrderId, setRemovingOrderId] = useState<string | null>(null);
  const [ordersPage, setOrdersPage] = useState(1);
  const ORDERS_PAGE_SIZE = 8;
  const verifyAbortRef = useRef<AbortController | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      verifyAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      verifyAbortRef.current?.abort();
      setVerifyingOrderId(null);
      setConfirmCancelOrderId(null);
      setRemovingOrderId(null);
      return;
    }
    if (highlightedOrderId) {
      const idx = orders.findIndex((o) => o.id === highlightedOrderId);
      setOrdersPage(idx >= 0 ? Math.floor(idx / ORDERS_PAGE_SIZE) + 1 : 1);
    } else {
      setOrdersPage(1);
    }
  }, [isOpen, highlightedOrderId]);

  const totalOrdersPages = Math.max(1, Math.ceil(orders.length / ORDERS_PAGE_SIZE));

  useEffect(() => {
    setOrdersPage((prev) => (prev > totalOrdersPages ? totalOrdersPages : prev));
  }, [totalOrdersPages]);

  const safeOrdersPage = Math.min(ordersPage, totalOrdersPages);
  const ordersStartIdx = (safeOrdersPage - 1) * ORDERS_PAGE_SIZE;
  const paginatedOrders = useMemo(
    () => orders.slice(ordersStartIdx, ordersStartIdx + ORDERS_PAGE_SIZE),
    [orders, ordersStartIdx]
  );

  const handleRemoveOrderCard = async (orderId: string) => {
    if (!onRemoveOrder || removingOrderId === orderId) return;
    setRemovingOrderId(orderId);
    try {
      await onRemoveOrder(orderId);
      if (isMountedRef.current) {
        setConfirmCancelOrderId((prev) => (prev === orderId ? null : prev));
        setVerifyingOrderId((prev) => (prev === orderId ? null : prev));
        setVerifiedPaymentMap((prev) => {
          if (!(orderId in prev)) return prev;
          const next = { ...prev };
          delete next[orderId];
          return next;
        });
      }
    } finally {
      if (isMountedRef.current) {
        setRemovingOrderId((prev) => (prev === orderId ? null : prev));
      }
    }
  };

  const handleCheckOrderPayment = async (orderId: string) => {
    verifyAbortRef.current?.abort();
    const controller = new AbortController();
    verifyAbortRef.current = controller;
    setVerifyingOrderId(orderId);
    try {
      const res = await workerFetchJson<{
        found?: boolean;
        paymentStatus?: OrderPaymentStatus;
        detail?: string;
        mode?: string;
      }>(`/api/payments/order/${encodeURIComponent(orderId)}`, {
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!isMountedRef.current || controller.signal.aborted) return;
      if (res.ok && res.data) {
        const data = res.data;
        const nextStatus: OrderPaymentStatus = data.paymentStatus || 'Pendiente';
        setVerifiedPaymentMap((prev) => ({
          ...prev,
          [orderId]: {
            status: nextStatus,
            detail: data.found
              ? `Confirmado por Mercado Pago${data.detail ? ` (${data.detail})` : ''}`
              : data.mode === 'manual'
              ? 'Pago registrado en modo manual / pendiente de verificación'
              : 'Todavía no figura acreditado en Mercado Pago',
          },
        }));
        if (data.found) {
          onPaymentVerified?.(orderId, nextStatus);
        }
      }
    } catch {
      // Ignore abort / offline error
    } finally {
      if (isMountedRef.current && verifyAbortRef.current === controller) {
        verifyAbortRef.current = null;
        setVerifyingOrderId(null);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto glass-modal-backdrop flex justify-center items-end sm:items-center p-0 sm:p-4 animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Mis pedidos"
      onClick={onClose}
    >
      <div
        className="relative glass-modal-shell w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl overflow-hidden max-h-[92dvh] flex flex-col animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="glass-modal-header-brand px-5 py-3.5 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-2 font-bold text-sm">
            <PackageCheck className="w-4 h-4 text-white" />
            <span>Mis Pedidos</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="glass-btn-overlay min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4 overflow-y-auto flex-1 text-xs">
          {/* Customer Orders Tracking List */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 text-xs uppercase tracking-wider">
                <PackageCheck className="w-4 h-4 text-[#0284C7] dark:text-sky-400" />
                <span>Tus pedidos realizados ({orders.length})</span>
              </span>
            </div>

            {orders.length === 0 ? (
              <div className="p-6 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xs text-center text-slate-500 dark:text-slate-400 space-y-1">
                <p className="font-semibold text-slate-700 dark:text-slate-200">
                  Todavía no realizaste pedidos
                </p>
                <p>Cuando confirmes una compra vas a poder seguir su estado desde aquí.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {paginatedOrders.map((order) => {
                  const stepIdx = getStatusStepIndex(order.status);
                  const isHighlighted = highlightedOrderId === order.id;
                  const steps = ['Pendiente', 'En preparación', 'Enviado', 'Entregado'];
                  const livePayment = verifiedPaymentMap[order.id];
                  const effectivePaymentStatus =
                    livePayment?.status || order.paymentStatus || 'Pendiente';

                  return (
                    <div
                      key={order.id}
                      className={`p-3.5 rounded-xs border space-y-2.5 transition-colors ${
                        isHighlighted
                          ? 'bg-sky-50/70 dark:bg-sky-950/40 border-[#0EA5E9] ring-1 ring-[#0EA5E9]'
                          : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-extrabold text-slate-900 dark:text-slate-100">
                              Pedido #{order.id}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-xs border text-[11px] font-bold ${getStatusBadgeStyle(
                                order.status
                              )}`}
                            >
                              {order.status}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-xs border text-[10px] font-bold ${getPaymentBadgeStyle(
                                effectivePaymentStatus
                              )}`}
                            >
                              <CreditCard className="w-2.5 h-2.5" />
                              <span>Pago: {effectivePaymentStatus}</span>
                            </span>
                          </div>
                          <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                            Seguimiento: <span className="font-mono">{order.trackingNumber}</span>
                            {order.carrierName ? ` · ${order.carrierName}` : ''} · {order.createdAt}
                          </p>
                          {(order.shippingZone || typeof order.shippingCost === 'number') && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              Envío: {order.shippingZone || 'Estándar'} (
                              {order.shippingCost && order.shippingCost > 0
                                ? `$${new Intl.NumberFormat('es-AR').format(order.shippingCost)}`
                                : 'Gratis'}
                              )
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-extrabold text-[#0284C7] dark:text-sky-400 tabular-nums text-sm">
                            ${new Intl.NumberFormat('es-AR').format(order.total)}
                          </span>
                          {onRemoveOrder && (
                            <button
                              type="button"
                              disabled={removingOrderId === order.id}
                              onClick={() => void handleRemoveOrderCard(order.id)}
                              aria-label={`Ocultar pedido #${order.id} de mi vista`}
                              title="Ocultar de Mis Compras"
                              className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-transparent hover:border-rose-200 dark:hover:border-rose-900/60 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {removingOrderId === order.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <X className="w-4 h-4" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      {livePayment?.detail && (
                        <p className="text-[11px] text-[#0284C7] dark:text-sky-300 font-medium">
                          {livePayment.detail}
                        </p>
                      )}

                      {order.paymentUrl && effectivePaymentStatus !== 'Abonado' && (
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <a
                            href={order.paymentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="glass-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-white text-[11px] font-bold rounded-lg"
                          >
                            <span>Completar pago en Mercado Pago</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                          <button
                            type="button"
                            disabled={verifyingOrderId === order.id}
                            onClick={() => void handleCheckOrderPayment(order.id)}
                            className="glass-btn-surface inline-flex items-center gap-1 px-2.5 py-1.5 text-slate-700 dark:text-slate-200 text-[11px] font-semibold rounded-lg cursor-pointer"
                          >
                            <RefreshCw
                              className={`w-3 h-3 ${
                                verifyingOrderId === order.id ? 'animate-spin' : ''
                              }`}
                            />
                            <span>Verificar pago</span>
                          </button>
                        </div>
                      )}

                      {order.status === 'Cancelado' ? (
                        <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-semibold text-[11px] pt-1">
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Pedido cancelado</span>
                        </div>
                      ) : (
                        <div className="space-y-2 pt-1">
                          <div className="grid grid-cols-4 gap-1">
                            {steps.map((label, idx) => {
                              const reached = stepIdx >= idx;
                              return (
                                <div key={label} className="space-y-1">
                                  <div
                                    className={`h-1.5 rounded-full ${
                                      reached ? 'bg-[#0EA5E9]' : 'bg-slate-200 dark:bg-slate-700'
                                    }`}
                                  />
                                  <span
                                    className={`block text-[10px] truncate ${
                                      reached
                                        ? 'font-bold text-[#0284C7] dark:text-sky-400'
                                        : 'text-slate-400 dark:text-slate-500'
                                    }`}
                                  >
                                    {label}
                                  </span>
                                </div>
                              );
                            })}
                          </div>

                          {onCancelOrder &&
                            (order.status === 'Pendiente' ||
                              order.status === 'En preparación' ||
                              order.status === 'Preparando envío') && (
                              <div className="flex justify-end pt-1 border-t border-slate-100 dark:border-slate-700/60">
                                {confirmCancelOrderId === order.id ? (
                                  <div className="flex items-center gap-2">
                                    <span className="text-[11px] text-slate-600 dark:text-slate-300">
                                      ¿Cancelar este pedido?
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmCancelOrderId(null)}
                                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                                    >
                                      No
                                    </button>
                                    <button
                                      type="button"
                                      disabled={cancellingOrderId === order.id}
                                      onClick={async () => {
                                        setCancellingOrderId(order.id);
                                        try {
                                          await onCancelOrder(order.id);
                                        } finally {
                                          if (isMountedRef.current) {
                                            setCancellingOrderId(null);
                                            setConfirmCancelOrderId(null);
                                          }
                                        }
                                      }}
                                      className="px-2.5 py-1 rounded bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                                    >
                                      {cancellingOrderId === order.id && (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      )}
                                      <span>Confirmar</span>
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmCancelOrderId(order.id)}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                    <span>Cancelar pedido</span>
                                  </button>
                                )}
                              </div>
                            )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {(totalOrdersPages > 1 || (hasMoreOrders && onLoadMoreOrders)) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px]">
                    <span className="text-slate-600 dark:text-slate-300 tabular-nums">
                      Mostrando{' '}
                      <strong className="text-slate-900 dark:text-slate-100">
                        {ordersStartIdx + 1}–
                        {Math.min(ordersStartIdx + ORDERS_PAGE_SIZE, orders.length)}
                      </strong>{' '}
                      de{' '}
                      <strong className="text-slate-900 dark:text-slate-100">
                        {orders.length}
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
                            className="glass-btn-surface inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                            <span>Anterior</span>
                          </button>
                          <span className="px-2 font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                            {safeOrdersPage} / {totalOrdersPages}
                          </span>
                          <button
                            type="button"
                            disabled={safeOrdersPage >= totalOrdersPages}
                            onClick={() =>
                              setOrdersPage((p) => Math.min(totalOrdersPages, p + 1))
                            }
                            className="glass-btn-surface inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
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
                          className="glass-btn-primary inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-white font-semibold disabled:opacity-60 cursor-pointer"
                        >
                          {isLoadingMoreOrders && (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          )}
                          <span>Cargar pedidos anteriores</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
