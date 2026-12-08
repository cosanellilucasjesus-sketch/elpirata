import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  CheckCircle2,
  CreditCard,
  Truck,
  ArrowLeft,
  ArrowRight,
  Copy,
  Check,
  Mail,
  LogIn,
  Loader2,
  ExternalLink,
  RefreshCw,
  Landmark,
  ShieldCheck,
} from 'lucide-react';
import { CartItem, Order, OrderPaymentStatus } from '../types';
import { AuthUser } from './AuthModal';
import { useFirebase } from './FirebaseProvider';
import { formatGoogleAuthError } from '../firebase';
import {
  DEFAULT_STORE_SETTINGS,
  PirataBusinessInfo,
  StoreSettings,
  mergePirataBusinessInfo,
} from '../data/adminMockData';
import {
  ARGENTINA_PROVINCES,
  calculateShippingQuote,
  inferProvinceFromPostalCode,
} from '../utils/shippingCalculator';
import { workerFetchJson } from '../utils/backgroundWorker';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onOrderCompleted: (order: Order) => void;
  onPaymentVerified?: (orderId: string, status: OrderPaymentStatus) => void;
  postalCode: string;
  currentUser?: AuthUser | null;
  onOpenOrderTracker?: () => void;
  businessInfo?: PirataBusinessInfo;
  storeSettings?: StoreSettings;
}

type CheckoutPaymentChoice = 'mercadopago' | 'credito' | 'debito' | 'efectivo';

const formatARS = (amount: number) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(amount);

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  items,
  onOrderCompleted,
  onPaymentVerified,
  postalCode,
  currentUser,
  onOpenOrderTracker,
  businessInfo,
  storeSettings,
}) => {
  const effectiveSettings = storeSettings || DEFAULT_STORE_SETTINGS;
  const storeBusiness = mergePirataBusinessInfo(
    businessInfo || effectiveSettings.businessInfo
  );
  const { firebaseUser, isAuthActionPending, signInWithGoogle } = useFirebase();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [authBannerError, setAuthBannerError] = useState('');

  const initialCp = currentUser?.postalCode || postalCode || '5000';
  const [address, setAddress] = useState({
    fullName: currentUser?.name || '',
    email: currentUser?.email || '',
    phone: currentUser?.phone || '',
    street: currentUser?.address || '',
    reference: currentUser?.addressReference || '',
    city: currentUser?.city || 'Córdoba Capital',
    postalCode: initialCp,
    state: currentUser?.province || inferProvinceFromPostalCode(initialCp),
  });
  const [provinceManuallySelected, setProvinceManuallySelected] = useState(false);
  const [step1Error, setStep1Error] = useState('');
  const [deliveryType, setDeliveryType] = useState<'domicilio' | 'punto'>('domicilio');

  const enabledPaymentMethods = useMemo(() => {
    const pm = effectiveSettings.paymentMethods;
    const list: CheckoutPaymentChoice[] = [];
    if (pm.mercadopago !== false) list.push('mercadopago');
    if (pm.creditCard !== false) list.push('credito');
    if (pm.debitTransfer !== false) list.push('debito');
    if (pm.cashOnDelivery) list.push('efectivo');
    return list.length > 0 ? list : (['mercadopago', 'credito', 'debito'] as CheckoutPaymentChoice[]);
  }, [effectiveSettings.paymentMethods]);

  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentChoice>(
    enabledPaymentMethods[0] || 'mercadopago'
  );
  const [installments, setInstallments] = useState(6);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [copiedTracking, setCopiedTracking] = useState(false);
  const [copiedTransferField, setCopiedTransferField] = useState<'alias' | 'cbu' | null>(null);
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [mpPreferenceNote, setMpPreferenceNote] = useState<string | null>(null);
  const [isCheckingPayment, setIsCheckingPayment] = useState(false);
  const [verifiedMpPayment, setVerifiedMpPayment] = useState<{
    status: OrderPaymentStatus;
    detail?: string;
  } | null>(null);
  const copyTransferTimerRef = useRef<number | null>(null);
  const copyTrackingTimerRef = useRef<number | null>(null);
  const paymentAbortRef = useRef<AbortController | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (copyTransferTimerRef.current !== null) {
        window.clearTimeout(copyTransferTimerRef.current);
      }
      if (copyTrackingTimerRef.current !== null) {
        window.clearTimeout(copyTrackingTimerRef.current);
      }
      if (paymentAbortRef.current) {
        paymentAbortRef.current.abort();
        paymentAbortRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      const nextCp = currentUser?.postalCode || postalCode || '5000';
      setStep(1);
      setStep1Error('');
      setAuthBannerError('');
      setProvinceManuallySelected(Boolean(currentUser?.province));
      setMpPreferenceNote(null);
      setVerifiedMpPayment(null);
      setCompletedOrder(null);
      setAddress({
        fullName: currentUser?.name || firebaseUser?.displayName || '',
        email: currentUser?.email || firebaseUser?.email || '',
        phone: currentUser?.phone || '',
        street: currentUser?.address || '',
        reference: currentUser?.addressReference || '',
        city: currentUser?.city || 'Córdoba Capital',
        postalCode: nextCp,
        state: currentUser?.province || inferProvinceFromPostalCode(nextCp),
      });
      setPaymentMethod((prev) =>
        enabledPaymentMethods.includes(prev) ? prev : enabledPaymentMethods[0]
      );
    } else if (paymentAbortRef.current) {
      paymentAbortRef.current.abort();
      paymentAbortRef.current = null;
    }
  }, [isOpen, currentUser, firebaseUser, postalCode, enabledPaymentMethods]);

  const totalAmount = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const unavailableItems = useMemo(
    () =>
      items.filter(
        (it) =>
          it.product.isActive === false ||
          it.product.stock <= 0 ||
          it.quantity <= 0 ||
          it.quantity > it.product.stock
      ),
    [items]
  );
  const hasStockConflict = items.length === 0 || unavailableItems.length > 0;

  const shippingQuote = useMemo(
    () =>
      calculateShippingQuote({
        postalCode: address.postalCode,
        province: address.state,
        deliveryType,
        subtotal: totalAmount,
        items,
        storeSettings: effectiveSettings,
      }),
    [address.postalCode, address.state, deliveryType, totalAmount, items, effectiveSettings]
  );

  const domicilioPreviewQuote = useMemo(
    () =>
      calculateShippingQuote({
        postalCode: address.postalCode,
        province: address.state,
        deliveryType: 'domicilio',
        subtotal: totalAmount,
        items,
        storeSettings: effectiveSettings,
      }),
    [address.postalCode, address.state, totalAmount, items, effectiveSettings]
  );

  if (!isOpen) return null;

  const finalTotal = totalAmount + shippingQuote.cost;
  const formattedSubtotal = formatARS(totalAmount);
  const formattedTotal = formatARS(finalTotal);
  const installmentAmount = Math.round(finalTotal / installments);
  const formattedInstallment = formatARS(installmentAmount);

  const handleCheckoutGoogleSignIn = async () => {
    setAuthBannerError('');
    try {
      const result = await signInWithGoogle('customer');
      if (result.redirected || !result.user) {
        return;
      }
      const user = result.user;
      setAddress((prev) => ({
        ...prev,
        fullName: prev.fullName.trim() || user.displayName || '',
        email: prev.email.trim() || user.email || '',
      }));
    } catch (err) {
      setAuthBannerError(formatGoogleAuthError(err));
    }
  };

  const handleContinueToPayment = () => {
    if (!address.fullName.trim() || address.fullName.trim().length < 3) {
      setStep1Error('Ingresá el nombre y apellido de quien recibe.');
      return;
    }
    const cleanEmail = address.email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setStep1Error('Ingresá un correo electrónico válido para recibir el estado del pedido.');
      return;
    }
    const phoneDigits = address.phone.replace(/\D/g, '');
    if (phoneDigits.length < 6) {
      setStep1Error('Ingresá un teléfono o WhatsApp válido para coordinar el envío.');
      return;
    }
    if (deliveryType === 'domicilio' && (!address.street.trim() || address.street.trim().length < 4)) {
      setStep1Error('Ingresá calle y número para el envío a domicilio.');
      return;
    }
    if (!address.postalCode.trim()) {
      setStep1Error('Ingresá tu código postal.');
      return;
    }
    setStep1Error('');
    setStep(2);
  };

  const handleCopyText = (val: string, field: 'alias' | 'cbu') => {
    if (!val) return;
    void navigator.clipboard.writeText(val).catch(() => {});
    setCopiedTransferField(field);
    if (copyTransferTimerRef.current !== null) {
      window.clearTimeout(copyTransferTimerRef.current);
    }
    copyTransferTimerRef.current = window.setTimeout(() => {
      copyTransferTimerRef.current = null;
      if (isMountedRef.current) {
        setCopiedTransferField(null);
      }
    }, 2000);
  };

  const handleFinishPurchase = async () => {
    if (isCreatingOrder || hasStockConflict) {
      if (hasStockConflict) {
        setMpPreferenceNote(
          'Uno o más productos no tienen stock suficiente para completar este pedido.'
        );
      }
      return;
    }
    setIsCreatingOrder(true);
    setMpPreferenceNote(null);

    if (paymentAbortRef.current) {
      paymentAbortRef.current.abort();
    }
    const controller = new AbortController();
    paymentAbortRef.current = controller;

    const orderId = `PIR-${Math.floor(100000 + Math.random() * 900000)}`;
    const paymentLabel =
      paymentMethod === 'mercadopago'
        ? 'Mercado Pago (Checkout Pro / Dinero en cuenta)'
        : paymentMethod === 'debito'
        ? 'Tarjeta de débito / Transferencia bancaria'
        : paymentMethod === 'efectivo'
        ? 'Efectivo en sucursal / Contra entrega'
        : `Tarjeta de crédito en ${installments} cuotas`;

    let paymentReference: string | undefined;
    let paymentUrl: string | undefined;
    let mpNote: string | null = null;

    if (paymentMethod === 'mercadopago') {
      try {
        const res = await workerFetchJson<{
          ok?: boolean;
          mode?: 'live' | 'manual';
          preferenceId?: string | null;
          initPoint?: string | null;
          reason?: string;
          error?: string;
        }>('/api/payments/create-preference', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId,
            items: items.map((it) => ({
              title: it.product.title,
              quantity: it.quantity,
              unitPrice: it.product.price,
            })),
            shippingCost: shippingQuote.cost,
            payerName: address.fullName.trim(),
            payerEmail: address.email.trim(),
            backUrl: typeof window !== 'undefined' ? window.location.origin : '',
          }),
          signal: controller.signal,
        });
        if (controller.signal.aborted || !isMountedRef.current) return;
        const data = res.data || {};

        if (res.ok && data.ok && data.mode === 'live' && data.initPoint) {
          paymentReference = data.preferenceId || undefined;
          paymentUrl = data.initPoint;
        } else if (data.reason) {
          mpNote = data.reason;
        } else if (data.error) {
          mpNote = `Pedido registrado para cobro manual (${data.error}).`;
        }
      } catch (err) {
        if (
          controller.signal.aborted ||
          (err instanceof DOMException && err.name === 'AbortError')
        ) {
          if (isMountedRef.current) setIsCreatingOrder(false);
          return;
        }
        mpNote =
          'No pudimos conectar con Mercado Pago ahora; tu pedido quedó registrado con pago pendiente para confirmación manual.';
      }
    }

    const cleanReference = address.reference.trim();
    const formattedStreet =
      deliveryType === 'punto'
        ? `Retiro en Sucursal CBA (${storeBusiness.address}, CP ${address.postalCode})`
        : cleanReference
        ? `${address.street.trim()} (${cleanReference})`.slice(0, 250)
        : address.street.trim();

    const newOrder: Order = {
      id: orderId,
      items,
      subtotal: totalAmount,
      shippingCost: shippingQuote.cost,
      shippingZone: shippingQuote.zoneLabel,
      total: finalTotal,
      shippingAddress: {
        fullName: address.fullName.trim(),
        street: formattedStreet,
        city: address.city.trim() || 'Córdoba',
        postalCode: address.postalCode.trim(),
        state: address.state,
      },
      customerEmail: address.email.trim() || currentUser?.email,
      customerPhone: address.phone.trim() || currentUser?.phone,
      paymentMethod: paymentLabel,
      paymentStatus: 'Pendiente',
      paymentReference,
      paymentUrl,
      carrierName:
        deliveryType === 'punto'
          ? 'Retiro en Sucursal CBA'
          : 'Despacho estándar Córdoba',
      dispatchNotes: cleanReference ? `Ref. entrega: ${cleanReference}`.slice(0, 400) : undefined,
      createdAt: new Date().toLocaleDateString('es-AR'),
      status: 'Pendiente',
      trackingNumber: `CBA-${Math.floor(10000000 + Math.random() * 90000000)}`,
    };

    setMpPreferenceNote(mpNote);
    setCompletedOrder(newOrder);
    onOrderCompleted(newOrder);
    setIsCreatingOrder(false);
    setStep(4);
  };

  const handleCheckCompletedOrderPayment = async () => {
    if (!completedOrder) return;
    if (paymentAbortRef.current) {
      paymentAbortRef.current.abort();
    }
    const controller = new AbortController();
    paymentAbortRef.current = controller;
    setIsCheckingPayment(true);
    try {
      const res = await workerFetchJson<{
        found?: boolean;
        paymentStatus?: OrderPaymentStatus;
        detail?: string;
        mode?: string;
      }>(
        `/api/payments/order/${encodeURIComponent(completedOrder.id)}`,
        { cache: 'no-store', signal: controller.signal }
      );
      if (controller.signal.aborted || !isMountedRef.current) return;
      if (res.ok) {
        const data = res.data || {};
        const nextStatus: OrderPaymentStatus = data.paymentStatus || 'Pendiente';
        setVerifiedMpPayment({
          status: nextStatus,
          detail: data.found
            ? `Pago detectado en Mercado Pago (${data.detail || nextStatus})`
            : data.mode === 'manual'
            ? 'Modo manual activo: el comercio confirmará tu pago al verificar el comprobante.'
            : 'Todavía no recibimos la confirmación de pago desde Mercado Pago.',
        });
        if (data.found) {
          onPaymentVerified?.(completedOrder.id, nextStatus);
        }
      }
    } catch {
      // Ignore abort / transient error
    } finally {
      if (isMountedRef.current) {
        setIsCheckingPayment(false);
      }
    }
  };

  const copyTracking = () => {
    if (!completedOrder) return;
    void navigator.clipboard.writeText(completedOrder.trackingNumber).catch(() => {});
    setCopiedTracking(true);
    if (copyTrackingTimerRef.current !== null) {
      window.clearTimeout(copyTrackingTimerRef.current);
    }
    copyTrackingTimerRef.current = window.setTimeout(() => {
      copyTrackingTimerRef.current = null;
      if (isMountedRef.current) {
        setCopiedTracking(false);
      }
    }, 2000);
  };

  const renderPaymentLabelShort = () => {
    if (paymentMethod === 'mercadopago') return 'Mercado Pago (Checkout Pro)';
    if (paymentMethod === 'debito') return 'Débito o Transferencia bancaria';
    if (paymentMethod === 'efectivo') return 'Efectivo en sucursal / Contra entrega';
    return `Tarjeta de crédito en ${installments} cuotas`;
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto glass-modal-backdrop flex justify-center items-end sm:items-center p-0 sm:p-6 animate-in fade-in">
      <div className="relative glass-modal-shell w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl overflow-hidden my-0 sm:my-4 max-h-[92dvh] flex flex-col animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200">
        {/* Header */}
        <div className="glass-modal-header-brand px-5 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-base sm:text-lg font-black tracking-tight text-white uppercase">
              EL PIRATA <span className="text-orange-200">PAGOS</span>
            </span>
            <span className="text-xs text-sky-50 font-semibold border-l border-white/30 pl-3">
              Checkout Seguro
            </span>
          </div>

          {step < 4 && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="glass-btn-overlay min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Step indicator */}
        {step < 4 && (
          <div className="glass-modal-header px-4 sm:px-6 py-3 shrink-0">
            <div className="flex items-center justify-between max-w-md mx-auto text-xs gap-2">
              <span
                className={`px-2.5 py-1 rounded-full font-bold inline-flex items-center gap-1 transition-all ${
                  step > 1
                    ? 'glass-badge-emerald'
                    : step === 1
                    ? 'glass-badge-sky'
                    : 'glass-badge-neutral opacity-75'
                }`}
              >
                {step > 1 && <Check className="w-3 h-3" />}
                <span>1. Entrega</span>
              </span>
              <span className="h-px flex-1 bg-slate-300/70 dark:bg-white/15" />
              <span
                className={`px-2.5 py-1 rounded-full font-bold inline-flex items-center gap-1 transition-all ${
                  step > 2
                    ? 'glass-badge-emerald'
                    : step === 2
                    ? 'glass-badge-sky'
                    : 'glass-badge-neutral opacity-75'
                }`}
              >
                {step > 2 && <Check className="w-3 h-3" />}
                <span>2. Pago</span>
              </span>
              <span className="h-px flex-1 bg-slate-300/70 dark:bg-white/15" />
              <span
                className={`px-2.5 py-1 rounded-full font-bold inline-flex items-center gap-1 transition-all ${
                  step === 3 ? 'glass-badge-sky' : 'glass-badge-neutral opacity-75'
                }`}
              >
                <span>3. Confirmar</span>
              </span>
            </div>
          </div>
        )}

        {/* Step 1: Delivery */}
        {step === 1 && (
          <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                ¿Cómo querés recibir o retirar tu compra?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Cotizá tu envío por Código Postal y Provincia o elegí retiro gratis en Córdoba
              </p>
            </div>

            {!firebaseUser && (
              <div className="glass-card-frame p-3.5 bg-sky-50/75 dark:bg-sky-950/45 border border-sky-200/80 dark:border-sky-500/30 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                <div className="text-slate-700 dark:text-slate-200 leading-snug">
                  <span className="font-bold text-[#0284C7] dark:text-sky-300 block">
                    Guardá este pedido en tu cuenta
                  </span>
                  <span>
                    Conectate con Google en 1 clic para seguir tu compra desde cualquier dispositivo.
                  </span>
                  {authBannerError && (
                    <span className="block text-rose-600 dark:text-rose-400 mt-1 font-medium">
                      {authBannerError}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={isAuthActionPending}
                  onClick={handleCheckoutGoogleSignIn}
                  className="glass-btn-primary shrink-0 min-h-[38px] px-3.5 py-2 disabled:opacity-60 text-white font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isAuthActionPending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <LogIn className="w-3.5 h-3.5" />
                  )}
                  <span>Conectar con Google</span>
                </button>
              </div>
            )}

            <div className="space-y-3">
              <label
                onClick={() => setDeliveryType('domicilio')}
                className={`glass-card-frame flex items-start gap-3.5 p-4 border rounded-xl cursor-pointer transition-all ${
                  deliveryType === 'domicilio'
                    ? 'border-[#0EA5E9]/85 bg-sky-50/65 dark:bg-sky-950/50 ring-1 ring-[#0EA5E9]/65'
                    : 'border-slate-200/80 dark:border-white/12 bg-white/70 dark:bg-slate-800/45 hover:border-sky-300/70 dark:hover:border-sky-500/40'
                }`}
              >
                <input
                  type="radio"
                  name="delivery"
                  checked={deliveryType === 'domicilio'}
                  onChange={() => setDeliveryType('domicilio')}
                  className="mt-1 text-[#0EA5E9]"
                />
                <div className="flex-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                      Enviar a mi domicilio ({domicilioPreviewQuote.zoneLabel})
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold shrink-0 tabular-nums ${
                        domicilioPreviewQuote.isFreeShipping
                          ? 'glass-badge-emerald'
                          : 'glass-badge-orange'
                      }`}
                    >
                      {domicilioPreviewQuote.isFreeShipping
                        ? 'Gratis'
                        : formatARS(domicilioPreviewQuote.cost)}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 mt-1">
                    {address.street || 'Completá tu dirección abajo'}, {address.city}, {address.state} (CP {address.postalCode})
                  </p>
                  <p className="text-[#0284C7] dark:text-sky-400 font-medium mt-1">
                    Plazo estimado: {domicilioPreviewQuote.estimatedLabel}
                    {domicilioPreviewQuote.freeReason === 'threshold'
                      ? ' · Envío bonificado por superar el mínimo de compra'
                      : domicilioPreviewQuote.freeReason === 'product-free'
                      ? ' · Todos los productos tienen envío gratis'
                      : domicilioPreviewQuote.amountToFreeShipping > 0
                      ? ` · Te faltan ${formatARS(domicilioPreviewQuote.amountToFreeShipping)} para envío gratis`
                      : ''}
                  </p>
                </div>
              </label>

              <label
                onClick={() => setDeliveryType('punto')}
                className={`glass-card-frame flex items-start gap-3.5 p-4 border rounded-xl cursor-pointer transition-all ${
                  deliveryType === 'punto'
                    ? 'border-[#0EA5E9]/85 bg-sky-50/65 dark:bg-sky-950/50 ring-1 ring-[#0EA5E9]/65'
                    : 'border-slate-200/80 dark:border-white/12 bg-white/70 dark:bg-slate-800/45 hover:border-sky-300/70 dark:hover:border-sky-500/40'
                }`}
              >
                <input
                  type="radio"
                  name="delivery"
                  checked={deliveryType === 'punto'}
                  onChange={() => setDeliveryType('punto')}
                  className="mt-1 text-[#0EA5E9]"
                />
                <div className="flex-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                      Retirar en sucursal CBA o punto de retiro
                    </span>
                    <span className="glass-badge-emerald px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0">
                      Gratis
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 mt-1">
                    {storeBusiness.address} ({storeBusiness.cityProvince})
                  </p>
                  <p className="text-[#0284C7] dark:text-sky-400 font-medium mt-1">
                    {storeBusiness.pickupNote}
                    {storeBusiness.businessHours ? ` · ${storeBusiness.businessHours}` : ''}
                  </p>
                </div>
              </label>
            </div>

            {/* Recipient Form */}
            <div className="glass-card-frame p-4 bg-white/70 dark:bg-slate-800/55 rounded-xl border border-slate-200/80 dark:border-white/12 text-xs space-y-3">
              <span className="font-bold text-slate-800 dark:text-slate-100 block">Datos del destinatario:</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">Nombre y apellido *</label>
                  <input
                    type="text"
                    value={address.fullName}
                    onChange={(e) => {
                      setAddress({ ...address, fullName: e.target.value });
                      if (step1Error) setStep1Error('');
                    }}
                    placeholder="Ej: Lucas González"
                    className="w-full min-h-[42px] px-3 py-1.5 bg-white/85 dark:bg-slate-900/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300/80 dark:border-white/15 rounded-lg text-base sm:text-xs focus:outline-none focus:ring-2 focus:ring-[#0EA5E9]/40 focus:border-[#0EA5E9]"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">Email para avisos del pedido *</label>
                  <input
                    type="email"
                    value={address.email}
                    onChange={(e) => {
                      setAddress({ ...address, email: e.target.value });
                      if (step1Error) setStep1Error('');
                    }}
                    placeholder="Ej: tuemail@gmail.com"
                    className="w-full min-h-[42px] px-3 py-1.5 bg-white/85 dark:bg-slate-900/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300/80 dark:border-white/15 rounded-lg text-base sm:text-xs focus:outline-none focus:ring-2 focus:ring-[#0EA5E9]/40 focus:border-[#0EA5E9]"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">Teléfono / WhatsApp *</label>
                  <input
                    type="tel"
                    value={address.phone}
                    onChange={(e) => {
                      setAddress({ ...address, phone: e.target.value });
                      if (step1Error) setStep1Error('');
                    }}
                    placeholder="Ej: +54 9 351 555-1234"
                    className="w-full min-h-[42px] px-3 py-1.5 bg-white/85 dark:bg-slate-900/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300/80 dark:border-white/15 rounded-lg text-base sm:text-xs focus:outline-none focus:ring-2 focus:ring-[#0EA5E9]/40 focus:border-[#0EA5E9]"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">
                    Calle y número {deliveryType === 'domicilio' ? '*' : '(opcional para retiro)'}
                  </label>
                  <input
                    type="text"
                    value={address.street}
                    onChange={(e) => {
                      setAddress({ ...address, street: e.target.value });
                      if (step1Error) setStep1Error('');
                    }}
                    placeholder="Ej: Av. Colón 1450"
                    className="w-full min-h-[42px] px-3 py-1.5 bg-white/85 dark:bg-slate-900/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300/80 dark:border-white/15 rounded-lg text-base sm:text-xs focus:outline-none focus:ring-2 focus:ring-[#0EA5E9]/40 focus:border-[#0EA5E9]"
                  />
                </div>
                {deliveryType === 'domicilio' && (
                  <div className="sm:col-span-2">
                    <label className="block text-slate-500 dark:text-slate-400 mb-1">
                      Piso / Depto / Referencias para el envío (opcional)
                    </label>
                    <input
                      type="text"
                      value={address.reference}
                      onChange={(e) => setAddress({ ...address, reference: e.target.value })}
                      placeholder="Ej: Piso 3 Depto B · Portón negro / Entre calles"
                      className="w-full min-h-[42px] px-3 py-1.5 bg-white/85 dark:bg-slate-900/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300/80 dark:border-white/15 rounded-lg text-base sm:text-xs focus:outline-none focus:ring-2 focus:ring-[#0EA5E9]/40 focus:border-[#0EA5E9]"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">Provincia *</label>
                  <select
                    value={address.state}
                    onChange={(e) => {
                      setProvinceManuallySelected(true);
                      setAddress({ ...address, state: e.target.value });
                    }}
                    className="w-full min-h-[42px] px-2.5 py-1.5 bg-white/85 dark:bg-slate-900/80 text-slate-900 dark:text-slate-100 border border-slate-300/80 dark:border-white/15 rounded-lg text-base sm:text-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0EA5E9]/40 focus:border-[#0EA5E9]"
                  >
                    {ARGENTINA_PROVINCES.map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="block text-slate-500 dark:text-slate-400 mb-1">Localidad</label>
                    <input
                      type="text"
                      value={address.city}
                      onChange={(e) => setAddress({ ...address, city: e.target.value })}
                      className="w-full min-h-[42px] px-3 py-1.5 bg-white/85 dark:bg-slate-900/80 text-slate-900 dark:text-slate-100 border border-slate-300/80 dark:border-white/15 rounded-lg text-base sm:text-xs focus:outline-none focus:ring-2 focus:ring-[#0EA5E9]/40 focus:border-[#0EA5E9]"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 dark:text-slate-400 mb-1">CP *</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={address.postalCode}
                      onChange={(e) => {
                        const nextCp = e.target.value;
                        setAddress((prev) => ({
                          ...prev,
                          postalCode: nextCp,
                          state: provinceManuallySelected
                            ? prev.state
                            : inferProvinceFromPostalCode(nextCp),
                        }));
                        if (step1Error) setStep1Error('');
                      }}
                      className="w-full min-h-[42px] px-2.5 py-1.5 bg-white/85 dark:bg-slate-900/80 text-slate-900 dark:text-slate-100 border border-slate-300/80 dark:border-white/15 rounded-lg text-base sm:text-xs focus:outline-none focus:ring-2 focus:ring-[#0EA5E9]/40 focus:border-[#0EA5E9]"
                    />
                  </div>
                </div>
              </div>
              {step1Error && (
                <p className="text-red-600 dark:text-red-400 font-semibold">{step1Error}</p>
              )}
            </div>

            <div className="flex justify-end pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={handleContinueToPayment}
                className="glass-btn-primary w-full sm:w-auto min-h-[48px] px-6 py-2.5 text-white text-sm sm:text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Continuar a Pago</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Payment Method */}
        {step === 2 && (
          <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                ¿Cómo querés pagar?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Operación protegida · Total con envío: <strong className="text-slate-800 dark:text-slate-100">{formattedTotal}</strong>
              </p>
            </div>

            <div className="space-y-3 text-xs">
              {enabledPaymentMethods.includes('mercadopago') && (
                <label
                  onClick={() => setPaymentMethod('mercadopago')}
                  className={`glass-card-frame flex items-start gap-3.5 p-4 border rounded-xl cursor-pointer transition-all ${
                    paymentMethod === 'mercadopago'
                      ? 'border-[#0EA5E9]/85 bg-sky-50/65 dark:bg-sky-950/50 ring-1 ring-[#0EA5E9]/65'
                      : 'border-slate-200/80 dark:border-white/12 bg-white/70 dark:bg-slate-800/45 hover:border-sky-300/70 dark:hover:border-sky-500/40'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'mercadopago'}
                    onChange={() => setPaymentMethod('mercadopago')}
                    className="mt-1 text-[#0EA5E9]"
                  />
                  <div className="flex-1">
                    <span className="font-bold text-slate-900 dark:text-slate-100 text-sm block">
                      Mercado Pago (Checkout Pro, QR y Dinero en cuenta)
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 mt-0.5 block">
                      Al confirmar generamos tu link seguro de pago y acreditación verificada
                    </span>
                    <span className="glass-badge-emerald inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold mt-1.5">
                      ✓ Compra Protegida y acreditación instantánea
                    </span>
                  </div>
                </label>
              )}

              {enabledPaymentMethods.includes('credito') && (
                <label
                  onClick={() => setPaymentMethod('credito')}
                  className={`glass-card-frame flex items-start gap-3.5 p-4 border rounded-xl cursor-pointer transition-all ${
                    paymentMethod === 'credito'
                      ? 'border-[#0EA5E9]/85 bg-sky-50/65 dark:bg-sky-950/50 ring-1 ring-[#0EA5E9]/65'
                      : 'border-slate-200/80 dark:border-white/12 bg-white/70 dark:bg-slate-800/45 hover:border-sky-300/70 dark:hover:border-sky-500/40'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'credito'}
                    onChange={() => setPaymentMethod('credito')}
                    className="mt-1 text-[#0EA5E9]"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                        Tarjeta de crédito
                      </span>
                      <span className="glass-badge-orange px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0">
                        Hasta 12 cuotas
                      </span>
                    </div>
                    <span className="text-slate-500 dark:text-slate-400 mt-0.5 block">
                      Visa, Mastercard, American Express o Cabal
                    </span>

                    {paymentMethod === 'credito' && (
                      <div className="mt-3 pt-3 border-t border-slate-200/75 dark:border-white/10 space-y-2">
                        <label className="block text-slate-700 dark:text-slate-300 font-semibold">
                          Elegí la cantidad de cuotas:
                        </label>
                        <select
                          value={installments}
                          onChange={(e) => setInstallments(Number(e.target.value))}
                          className="w-full min-h-[42px] px-3 py-2 bg-white/85 dark:bg-slate-900/80 text-slate-900 dark:text-slate-100 border border-slate-300/80 dark:border-white/15 rounded-lg text-base sm:text-xs font-medium cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0EA5E9]/40 focus:border-[#0EA5E9]"
                        >
                          <option value={1}>1 pago de {formattedTotal} sin interés</option>
                          <option value={3}>
                            3 cuotas de {formatARS(Math.round(finalTotal / 3))} sin interés
                          </option>
                          <option value={6}>
                            6 cuotas de {formatARS(Math.round(finalTotal / 6))} sin interés (Recomendado)
                          </option>
                          <option value={12}>
                            12 cuotas de {formatARS(Math.round(finalTotal / 12))} fijas
                          </option>
                        </select>
                      </div>
                    )}
                  </div>
                </label>
              )}

              {enabledPaymentMethods.includes('debito') && (
                <label
                  onClick={() => setPaymentMethod('debito')}
                  className={`glass-card-frame flex items-start gap-3.5 p-4 border rounded-xl cursor-pointer transition-all ${
                    paymentMethod === 'debito'
                      ? 'border-[#0EA5E9]/85 bg-sky-50/65 dark:bg-sky-950/50 ring-1 ring-[#0EA5E9]/65'
                      : 'border-slate-200/80 dark:border-white/12 bg-white/70 dark:bg-slate-800/45 hover:border-sky-300/70 dark:hover:border-sky-500/40'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'debito'}
                    onChange={() => setPaymentMethod('debito')}
                    className="mt-1 text-[#0EA5E9]"
                  />
                  <div className="flex-1">
                    <span className="font-bold text-slate-900 dark:text-slate-100 text-sm block">
                      Tarjeta de débito o Transferencia bancaria (Alias / CBU)
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 mt-0.5 block">
                      Ideal para compras minoristas o mayoristas con Factura A / B
                    </span>

                    {paymentMethod === 'debito' &&
                      (effectiveSettings.paymentTransferAlias || effectiveSettings.paymentTransferCbu) && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="mt-3 p-3.5 rounded-xl bg-white/80 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-white/15 space-y-2 shadow-xs"
                        >
                          <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
                            <Landmark className="w-3.5 h-3.5 text-[#0EA5E9]" />
                            <span>
                              Datos para transferir ({effectiveSettings.paymentTransferHolder || effectiveSettings.storeName})
                            </span>
                          </div>
                          {effectiveSettings.paymentTransferAlias && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-slate-600 dark:text-slate-300">
                                Alias: <strong className="font-mono text-slate-900 dark:text-white">{effectiveSettings.paymentTransferAlias}</strong>
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyText(effectiveSettings.paymentTransferAlias || '', 'alias')
                                }
                                className="glass-btn-subtle inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[#0284C7] dark:text-sky-300 font-semibold cursor-pointer"
                              >
                                {copiedTransferField === 'alias' ? (
                                  <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                                <span>{copiedTransferField === 'alias' ? 'Copiado' : 'Copiar'}</span>
                              </button>
                            </div>
                          )}
                          {effectiveSettings.paymentTransferCbu && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-slate-600 dark:text-slate-300 truncate">
                                CBU/CVU: <strong className="font-mono text-slate-900 dark:text-white">{effectiveSettings.paymentTransferCbu}</strong>
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyText(effectiveSettings.paymentTransferCbu || '', 'cbu')
                                }
                                className="glass-btn-subtle inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[#0284C7] dark:text-sky-300 font-semibold shrink-0 cursor-pointer"
                              >
                                {copiedTransferField === 'cbu' ? (
                                  <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                                <span>{copiedTransferField === 'cbu' ? 'Copiado' : 'Copiar'}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                  </div>
                </label>
              )}

              {enabledPaymentMethods.includes('efectivo') && (
                <label
                  onClick={() => setPaymentMethod('efectivo')}
                  className={`glass-card-frame flex items-start gap-3.5 p-4 border rounded-xl cursor-pointer transition-all ${
                    paymentMethod === 'efectivo'
                      ? 'border-[#0EA5E9]/85 bg-sky-50/65 dark:bg-sky-950/50 ring-1 ring-[#0EA5E9]/65'
                      : 'border-slate-200/80 dark:border-white/12 bg-white/70 dark:bg-slate-800/45 hover:border-sky-300/70 dark:hover:border-sky-500/40'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'efectivo'}
                    onChange={() => setPaymentMethod('efectivo')}
                    className="mt-1 text-[#0EA5E9]"
                  />
                  <div className="flex-1">
                    <span className="font-bold text-slate-900 dark:text-slate-100 text-sm block">
                      Efectivo en sucursal / Contra entrega
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 mt-0.5 block">
                      Abonás al retirar en Córdoba Capital o al recibir tu envío local
                    </span>
                  </div>
                </label>
              )}
            </div>

            <div className="flex justify-between items-center pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="glass-btn-surface min-h-[42px] px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 flex items-center gap-1.5 font-semibold rounded-lg cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Volver</span>
              </button>

              <button
                type="button"
                onClick={() => setStep(3)}
                className="glass-btn-primary min-h-[48px] px-6 py-2.5 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <span>Revisar y Confirmar</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Confirmation Summary */}
        {step === 3 && (
          <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Revisá y confirmá tu compra
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Al confirmar, registraremos tu pedido con su número de seguimiento y gestión de pago
              </p>
            </div>

            <div className="space-y-4 text-xs">
              {/* Delivery Recap */}
              <div className="glass-card-frame p-4 bg-white/72 dark:bg-slate-800/55 rounded-xl border border-slate-200/80 dark:border-white/12 space-y-1.5">
                <div className="flex items-center justify-between gap-2 font-bold text-slate-800 dark:text-slate-100">
                  <span className="flex items-center gap-1.5 flex-wrap">
                    <Truck className="w-4 h-4 text-[#EA580C] dark:text-orange-400 shrink-0" />
                    <span>{shippingQuote.zoneLabel}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        shippingQuote.isFreeShipping ? 'glass-badge-emerald' : 'glass-badge-orange'
                      }`}
                    >
                      {shippingQuote.isFreeShipping ? 'Gratis' : formatARS(shippingQuote.cost)}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="glass-btn-subtle px-2.5 py-1 rounded-lg text-[11px] text-[#0284C7] dark:text-sky-300 font-semibold shrink-0 cursor-pointer"
                  >
                    Modificar
                  </button>
                </div>
                <p className="text-slate-600 dark:text-slate-300">
                  {address.fullName}
                  {address.phone.trim() ? ` · Tel: ${address.phone.trim()}` : ''} ·{' '}
                  {deliveryType === 'punto'
                    ? `Retiro en sucursal CBA (CP ${address.postalCode})`
                    : `${address.street}${address.reference.trim() ? ` (${address.reference.trim()})` : ''}, ${address.city}, ${address.state} (CP ${address.postalCode})`}
                </p>
                <p className="text-[11px] text-[#0284C7] dark:text-sky-400 font-medium">
                  Plazo estimado: {shippingQuote.estimatedLabel}
                </p>
              </div>

              {/* Payment Recap */}
              <div className="glass-card-frame p-4 bg-white/72 dark:bg-slate-800/55 rounded-xl border border-slate-200/80 dark:border-white/12 space-y-1.5">
                <div className="flex items-center justify-between gap-2 font-bold text-slate-800 dark:text-slate-100">
                  <span className="flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-[#0EA5E9] shrink-0" />
                    <span>{renderPaymentLabelShort()}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="glass-btn-subtle px-2.5 py-1 rounded-lg text-[11px] text-[#0284C7] dark:text-sky-300 font-semibold shrink-0 cursor-pointer"
                  >
                    Modificar
                  </button>
                </div>
                <p className="text-slate-600 dark:text-slate-300">
                  {paymentMethod === 'credito'
                    ? `${installments}x ${formattedInstallment}`
                    : paymentMethod === 'mercadopago'
                    ? 'Se generará link de pago seguro Checkout Pro al confirmar'
                    : paymentMethod === 'efectivo'
                    ? 'Pago contra entrega o en sucursal CBA'
                    : 'Transferencia a Alias / CBU con verificación inmediata'}
                </p>
              </div>

              {/* Items summary */}
              <div className="glass-card-frame bg-white/72 dark:bg-slate-800/55 border border-slate-200/80 dark:border-white/12 rounded-xl p-4 space-y-2">
                <span className="font-bold text-slate-800 dark:text-slate-100 block">Productos en tu pedido:</span>
                {items.map((it) => (
                  <div key={it.product.id} className="flex justify-between items-center gap-2 text-slate-700 dark:text-slate-300">
                    <span className="truncate">
                      {it.quantity}x {it.product.title}
                    </span>
                    <span className="font-bold tabular-nums shrink-0 text-slate-900 dark:text-slate-100">
                      {formatARS(it.product.price * it.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Cost Totals */}
              <div className="glass-card-frame p-4 bg-sky-50/75 dark:bg-sky-950/45 rounded-xl border border-sky-200/80 dark:border-sky-500/30 space-y-2">
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Subtotal productos</span>
                  <span className="tabular-nums font-semibold">{formattedSubtotal}</span>
                </div>
                <div className="flex justify-between items-center text-[#EA580C] dark:text-orange-400 font-semibold">
                  <span>Envío ({shippingQuote.zoneLabel})</span>
                  {shippingQuote.isFreeShipping ? (
                    <span className="glass-badge-emerald px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                      ¡Gratis!
                    </span>
                  ) : (
                    <span className="tabular-nums">{formatARS(shippingQuote.cost)}</span>
                  )}
                </div>
                <div className="flex justify-between text-base font-extrabold text-slate-900 dark:text-white pt-2 border-t border-sky-200/80 dark:border-sky-500/25">
                  <span>Total a pagar</span>
                  <span className="tabular-nums">{formattedTotal}</span>
                </div>
              </div>
            </div>

              {hasStockConflict && (
                <div className="p-3 rounded-xl bg-amber-50/85 dark:bg-amber-950/45 border border-amber-300/80 dark:border-amber-600/40 text-xs text-amber-800 dark:text-amber-200 font-semibold">
                  Uno o más productos ya no cuentan con stock disponible. Volvé al carrito para ajustar las cantidades.
                </div>
              )}

            <div className="flex justify-between items-center pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                disabled={isCreatingOrder}
                onClick={() => setStep(2)}
                className="glass-btn-surface min-h-[42px] px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 flex items-center gap-1.5 font-semibold rounded-lg cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Volver</span>
              </button>

              <button
                type="button"
                disabled={isCreatingOrder || hasStockConflict}
                onClick={() => void handleFinishPurchase()}
                className="glass-btn-accent min-h-[48px] px-7 sm:px-8 py-3 disabled:opacity-65 text-white text-sm font-bold rounded-xl active:scale-[0.98] inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed"
              >
                {isCreatingOrder && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {isCreatingOrder
                    ? 'Generando pedido...'
                    : paymentMethod === 'mercadopago'
                    ? 'Confirmar y generar pago'
                    : 'Confirmar compra'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Success confirmation screen */}
        {step === 4 && completedOrder && (
          <div className="p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-8 text-center space-y-5 overflow-y-auto">
            <div className="w-16 h-16 bg-sky-100/80 dark:bg-sky-950/60 border border-sky-200/80 dark:border-sky-500/35 backdrop-blur-md rounded-2xl flex items-center justify-center mx-auto text-[#0284C7] dark:text-sky-300 shadow-[0_10px_24px_-6px_rgba(2,132,199,0.28),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-2xl font-black text-slate-900 dark:text-slate-100">
                {completedOrder.paymentUrl ? '¡Pedido registrado! Completá el pago' : '¡Excelente compra!'}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Tu pedido{' '}
                <span className="glass-badge-neutral px-2.5 py-0.5 rounded-full font-extrabold text-slate-900 dark:text-white inline-block">
                  #{completedOrder.id}
                </span>{' '}
                fue creado con éxito.
              </p>
            </div>

            {/* Live Mercado Pago Checkout Link if active */}
            {completedOrder.paymentUrl && (
              <div className="glass-card-frame p-4 bg-sky-50/75 dark:bg-sky-950/45 border border-sky-300/75 dark:border-sky-500/35 rounded-xl text-xs text-left max-w-md mx-auto space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-slate-900 dark:text-white text-sm">
                    Checkout Pro Mercado Pago listo
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      (verifiedMpPayment?.status || completedOrder.paymentStatus) === 'Abonado'
                        ? 'glass-badge-emerald'
                        : 'glass-badge-sky'
                    }`}
                  >
                    {verifiedMpPayment?.status || completedOrder.paymentStatus || 'Pendiente'}
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-snug">
                  Abrí el enlace seguro de Mercado Pago para abonar con dinero en cuenta, débito o crédito en cuotas.
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <a
                    href={completedOrder.paymentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass-btn-primary flex-1 min-h-[42px] px-4 py-2 text-white font-bold rounded-xl inline-flex items-center justify-center gap-1.5"
                  >
                    <span>Pagar ahora en Mercado Pago</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    disabled={isCheckingPayment}
                    onClick={() => void handleCheckCompletedOrderPayment()}
                    className="glass-btn-surface min-h-[42px] px-3.5 py-2 text-slate-800 dark:text-slate-100 font-semibold rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 text-[#0284C7] ${
                        isCheckingPayment ? 'animate-spin' : ''
                      }`}
                    />
                    <span>Verificar pago</span>
                  </button>
                </div>
                {verifiedMpPayment && (
                  <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>{verifiedMpPayment.detail}</span>
                  </p>
                )}
              </div>
            )}

            {mpPreferenceNote && !completedOrder.paymentUrl && (
              <div className="glass-card-frame p-3.5 bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-700/40 rounded-xl text-xs text-amber-800 dark:text-amber-200 max-w-md mx-auto text-left">
                {mpPreferenceNote}
              </div>
            )}

            {paymentMethod === 'debito' &&
              (effectiveSettings.paymentTransferAlias || effectiveSettings.paymentTransferCbu) && (
                <div className="glass-card-frame p-4 bg-white/75 dark:bg-slate-800/55 border border-slate-200/80 dark:border-white/12 rounded-xl text-xs text-left max-w-md mx-auto space-y-1.5">
                  <span className="font-bold text-slate-900 dark:text-slate-100 block">
                    Recordatorio para transferencia bancaria:
                  </span>
                  {effectiveSettings.paymentTransferAlias && (
                    <p className="text-slate-600 dark:text-slate-300">
                      Alias: <strong className="font-mono text-slate-900 dark:text-white">{effectiveSettings.paymentTransferAlias}</strong>
                    </p>
                  )}
                  {effectiveSettings.paymentTransferCbu && (
                    <p className="text-slate-600 dark:text-slate-300">
                      CBU/CVU: <strong className="font-mono text-slate-900 dark:text-white">{effectiveSettings.paymentTransferCbu}</strong>
                    </p>
                  )}
                </div>
              )}

            <div className="glass-card-frame p-4 bg-white/75 dark:bg-slate-800/55 border border-slate-200/80 dark:border-white/12 rounded-xl text-xs text-left space-y-2.5 max-w-md mx-auto">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Número de seguimiento:</span>
                <button
                  type="button"
                  onClick={copyTracking}
                  className="glass-badge-sky min-h-[34px] px-2.5 py-1 rounded-lg flex items-center gap-1.5 font-bold cursor-pointer"
                >
                  <span>{completedOrder.trackingNumber}</span>
                  {copiedTracking ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Zona y plazo estimado:</span>
                <span className="font-bold text-[#EA580C] dark:text-orange-400 text-right">
                  {completedOrder.shippingZone || shippingQuote.zoneLabel} · {shippingQuote.estimatedLabel}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Destinatario:</span>
                <span className="text-slate-800 dark:text-slate-200 font-semibold text-right">
                  {completedOrder.shippingAddress.fullName}
                </span>
              </div>

              {completedOrder.customerPhone && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Teléfono de contacto:</span>
                  <span className="text-slate-800 dark:text-slate-200 font-medium text-right tabular-nums">
                    {completedOrder.customerPhone}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Entrega:</span>
                <span className="text-slate-800 dark:text-slate-200 font-medium text-right">
                  {completedOrder.shippingAddress.street}, {completedOrder.shippingAddress.city}, {completedOrder.shippingAddress.state} (CP {completedOrder.shippingAddress.postalCode})
                </span>
              </div>

              {completedOrder.customerEmail && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-[#0284C7]" />
                    <span>Confirmación automática:</span>
                  </span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold text-right truncate">
                    {completedOrder.customerEmail}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between pt-2.5 border-t border-slate-200/75 dark:border-white/10">
                <span className="text-slate-500 dark:text-slate-400">
                  Total ({completedOrder.shippingCost && completedOrder.shippingCost > 0 ? 'con envío' : 'envío gratis'}):
                </span>
                <span className="font-extrabold text-slate-900 dark:text-white text-sm tabular-nums">
                  {formatARS(completedOrder.total)}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
              {onOpenOrderTracker && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenOrderTracker();
                  }}
                  className="glass-btn-subtle w-full sm:w-auto min-h-[46px] px-5 py-2.5 text-[#0284C7] dark:text-sky-300 text-sm sm:text-xs font-bold rounded-xl cursor-pointer"
                >
                  Ver seguimiento
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="glass-btn-primary w-full sm:w-auto min-h-[46px] px-6 py-2.5 text-white text-sm sm:text-xs font-bold rounded-xl cursor-pointer"
              >
                Seguir comprando en El Pirata
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
