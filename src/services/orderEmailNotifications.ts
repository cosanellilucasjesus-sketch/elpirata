import { EmailNotificationPreferences, Order } from '../types';
import { PirataBusinessInfo } from '../data/adminMockData';
import {
  OrderEmailTemplate,
  OrderEmailTemplatesMap,
  resolveOrderEmailTemplate,
} from '../utils/emailTemplates';
import { workerFetchJson } from '../utils/backgroundWorker';
import { auth, getFirebaseAuthHeaders } from '../firebase';

export type EmailProviderType = 'resend' | 'sendgrid' | 'preview';
export type EmailProviderPreference = 'auto' | 'resend' | 'sendgrid';

export interface EmailServiceStatus {
  configured: boolean;
  provider: EmailProviderType;
  providerPreference?: EmailProviderPreference;
  fromAddress: string;
  replyTo?: string;
  hasResendKey?: boolean;
  hasSendgridKey?: boolean;
  maskedResendKey?: string;
  maskedSendgridKey?: string;
  lastVerifiedAt?: string;
  lastVerifiedDetail?: string;
}

export interface EmailVerificationResult {
  ok: boolean;
  provider: 'resend' | 'sendgrid';
  detail?: string;
  domains?: string[];
  error?: string;
}

export interface EmailOrderItemPayload {
  product: {
    id: string;
    title: string;
    price: number;
  };
  quantity: number;
}

export interface EmailOrderPayload {
  id: string;
  items: EmailOrderItemPayload[];
  total: number;
  shippingAddress?: {
    fullName?: string;
    street?: string;
    city?: string;
    postalCode?: string;
    state?: string;
  };
  customerEmail?: string;
  customerPhone?: string;
  paymentMethod?: string;
  createdAt?: string;
  status: string;
  trackingNumber?: string;
}

export interface EmailCustomTemplatePayload {
  enabled?: boolean;
  subject?: string;
  headline?: string;
  body?: string;
  ctaLabel?: string;
  accentColor?: string;
}

export interface EmailBusinessInfoPayload {
  tradeName?: string;
  address?: string;
  cityProvince?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  businessHours?: string;
  pickupNote?: string;
  instagram?: string;
  cuit?: string;
}

export interface EmailProviderConfigPayload {
  providerPreference?: EmailProviderPreference;
  resendApiKey?: string;
  sendgridApiKey?: string;
  fromAddress?: string;
  replyTo?: string;
  verifyBeforeSave?: boolean;
  clearProvider?: 'resend' | 'sendgrid' | 'all';
}

export interface OrderEmailLogItem {
  id: string;
  orderId: string;
  to: string;
  status: Order['status'];
  previousStatus?: Order['status'];
  subject: string;
  provider: EmailProviderType | 'none';
  mode: 'live' | 'sandbox' | 'skipped' | 'error';
  messageId: string;
  sentAt: string;
  ok: boolean;
  skippedReason?: string;
  error?: string;
  htmlPreview?: string;
}

const EMAIL_LOGS_STORAGE_KEY = 'pirata_order_email_logs';
export const EMAIL_BROADCAST_CHANNEL = 'pirata_order_email_channel';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatEmailHttpError(
  status: number,
  serverError?: string,
  endpoint?: string
): string {
  if (status === 405) {
    return (
      serverError ||
      `Error HTTP 405 (Método no permitido) en ${endpoint || 'la API de email'}: el servidor rechazó la solicitud POST. Verificá que el backend Node/Express o las funciones /api/email/* estén activas.`
    );
  }
  return serverError || `Error HTTP ${status}`;
}

function serializeOrderForEmail(order?: Order): EmailOrderPayload | undefined {
  if (!order || !order.id) return undefined;
  return {
    id: String(order.id),
    items: Array.isArray(order.items)
      ? order.items.map((entry) => ({
          product: {
            id: String(entry?.product?.id ?? ''),
            title: String(entry?.product?.title ?? 'Artículo'),
            price: Number.isFinite(Number(entry?.product?.price))
              ? Number(entry.product.price)
              : 0,
          },
          quantity: Math.max(1, Math.round(Number(entry?.quantity) || 1)),
        }))
      : [],
    total: Number.isFinite(Number(order.total)) ? Number(order.total) : 0,
    shippingAddress: order.shippingAddress
      ? {
          fullName: order.shippingAddress.fullName,
          street: order.shippingAddress.street,
          city: order.shippingAddress.city,
          postalCode: order.shippingAddress.postalCode,
          state: order.shippingAddress.state,
        }
      : undefined,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    paymentMethod: order.paymentMethod,
    createdAt: order.createdAt,
    status: String(order.status || 'Pendiente'),
    trackingNumber: order.trackingNumber,
  };
}

function serializeTemplateForEmail(
  template?: OrderEmailTemplate
): EmailCustomTemplatePayload | undefined {
  if (!template) return undefined;
  return {
    enabled: template.enabled,
    subject: template.subject,
    headline: template.headline,
    body: template.body,
    ctaLabel: template.ctaLabel,
    accentColor: template.accentColor,
  };
}

function serializeBusinessInfoForEmail(
  info?: PirataBusinessInfo
): EmailBusinessInfoPayload | undefined {
  if (!info) return undefined;
  return {
    tradeName: info.tradeName,
    address: info.address,
    cityProvince: info.cityProvince,
    phone: info.phone,
    whatsapp: info.whatsapp,
    email: info.email,
    businessHours: info.businessHours,
    pickupNote: info.pickupNote,
    instagram: info.instagram,
    cuit: info.cuit,
  };
}

export function getStoredOrderEmailLogs(): OrderEmailLogItem[] {
  try {
    const raw = localStorage.getItem(EMAIL_LOGS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveOrderEmailLogs(logs: OrderEmailLogItem[]): void {
  try {
    localStorage.setItem(EMAIL_LOGS_STORAGE_KEY, JSON.stringify(logs.slice(0, 30)));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearOrderEmailLogs(): void {
  saveOrderEmailLogs([]);
  broadcastEmailEvent({ type: 'EMAIL_LOGS_SYNC' });
}

export function broadcastEmailEvent(payload: Record<string, unknown>): void {
  if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return;
  try {
    const channel = new BroadcastChannel(EMAIL_BROADCAST_CHANNEL);
    channel.postMessage(payload);
    channel.close();
  } catch {
    // Ignore BroadcastChannel errors
  }
}

function appendEmailLog(entry: OrderEmailLogItem): OrderEmailLogItem[] {
  const existing = getStoredOrderEmailLogs();
  const next = [entry, ...existing].slice(0, 30);
  saveOrderEmailLogs(next);
  broadcastEmailEvent({ type: 'EMAIL_LOGS_SYNC', entry });
  return next;
}

export function getEmailProviderLabel(provider: EmailProviderType | 'none'): string {
  switch (provider) {
    case 'resend':
      return 'Resend API (activo)';
    case 'sendgrid':
      return 'SendGrid API (activo)';
    case 'preview':
      return 'Vista previa (sin API Key)';
    default:
      return 'Sin enviar';
  }
}

function parseEmailServiceStatus(data: Partial<EmailServiceStatus>): EmailServiceStatus {
  return {
    configured: Boolean(data.configured),
    provider:
      data.provider === 'resend' || data.provider === 'sendgrid'
        ? data.provider
        : 'preview',
    providerPreference:
      data.providerPreference === 'resend' || data.providerPreference === 'sendgrid'
        ? data.providerPreference
        : 'auto',
    fromAddress: data.fromAddress || 'onboarding@resend.dev',
    replyTo: typeof data.replyTo === 'string' ? data.replyTo : '',
    hasResendKey: Boolean(data.hasResendKey),
    hasSendgridKey: Boolean(data.hasSendgridKey),
    maskedResendKey: typeof data.maskedResendKey === 'string' ? data.maskedResendKey : '',
    maskedSendgridKey:
      typeof data.maskedSendgridKey === 'string' ? data.maskedSendgridKey : '',
    lastVerifiedAt: typeof data.lastVerifiedAt === 'string' ? data.lastVerifiedAt : '',
    lastVerifiedDetail:
      typeof data.lastVerifiedDetail === 'string' ? data.lastVerifiedDetail : '',
  };
}

export async function fetchEmailServiceStatus(
  signal?: AbortSignal
): Promise<EmailServiceStatus> {
  try {
    const res = await workerFetchJson<Partial<EmailServiceStatus>>(
      '/api/email/status',
      { method: 'GET', cache: 'no-store', signal }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return parseEmailServiceStatus(res.data || {});
  } catch {
    return {
      configured: false,
      provider: 'preview',
      providerPreference: 'auto',
      fromAddress: 'onboarding@resend.dev',
    };
  }
}

export async function verifyEmailProviderApi(params: {
  provider: 'resend' | 'sendgrid';
  apiKey?: string;
}): Promise<EmailVerificationResult> {
  try {
    const headers = await getFirebaseAuthHeaders({
      'Content-Type': 'application/json',
    });
    const res = await workerFetchJson<Partial<EmailVerificationResult>>(
      '/api/email/verify',
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          provider: params.provider,
          apiKey: params.apiKey,
        }),
      }
    );
    const data = res.data || {};
    return {
      ok: Boolean(res.ok && data.ok),
      provider: params.provider,
      detail: data.detail,
      domains: Array.isArray(data.domains) ? data.domains : undefined,
      error: res.ok
        ? data.error
        : formatEmailHttpError(res.status, data.error, '/api/email/verify'),
    };
  } catch (err) {
    return {
      ok: false,
      provider: params.provider,
      error:
        err instanceof Error
          ? err.message
          : 'No se pudo conectar con el servidor de verificación.',
    };
  }
}

export async function saveEmailProviderConfigToServer(
  payload: EmailProviderConfigPayload
): Promise<{
  ok: boolean;
  status?: EmailServiceStatus;
  error?: string;
}> {
  try {
    const headers = await getFirebaseAuthHeaders({
      'Content-Type': 'application/json',
    });
    const res = await workerFetchJson<
      Partial<EmailServiceStatus> & {
        ok?: boolean;
        error?: string;
      }
    >('/api/email/config', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        providerPreference: payload.providerPreference,
        resendApiKey: payload.resendApiKey,
        sendgridApiKey: payload.sendgridApiKey,
        fromAddress: payload.fromAddress,
        replyTo: payload.replyTo,
        verifyBeforeSave: payload.verifyBeforeSave,
        clearProvider: payload.clearProvider,
      }),
    });
    const data = res.data || {};
    if (!res.ok || data.ok === false) {
      return {
        ok: false,
        error: formatEmailHttpError(res.status, data.error, '/api/email/config'),
      };
    }
    return {
      ok: true,
      status: parseEmailServiceStatus(data),
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Error de red al guardar la configuración de email.',
    };
  }
}

function readStoredEmailSettings(): {
  storeName?: string;
  emailTemplates?: OrderEmailTemplatesMap;
  businessInfo?: PirataBusinessInfo;
} {
  try {
    const raw = localStorage.getItem('pirata_store_settings');
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === 'object') {
      return {
        storeName: typeof parsed.storeName === 'string' ? parsed.storeName : undefined,
        emailTemplates: parsed.emailTemplates,
        businessInfo:
          parsed.businessInfo && typeof parsed.businessInfo === 'object'
            ? (parsed.businessInfo as PirataBusinessInfo)
            : undefined,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return {};
}

export async function sendOrderStatusEmail(params: {
  order: Order;
  newStatus: Order['status'];
  previousStatus?: Order['status'];
  recipientEmail?: string;
  userEmailPreferences?: EmailNotificationPreferences;
  forceSend?: boolean;
  customTemplate?: OrderEmailTemplate;
  emailTemplates?: OrderEmailTemplatesMap;
  storeName?: string;
  businessInfo?: PirataBusinessInfo;
}): Promise<OrderEmailLogItem> {
  const {
    order,
    newStatus,
    previousStatus,
    recipientEmail,
    userEmailPreferences,
    forceSend = false,
    customTemplate,
    emailTemplates,
    storeName,
    businessInfo,
  } = params;

  const storedSettings = readStoredEmailSettings();
  const effectiveStoreName = storeName || storedSettings.storeName;
  const effectiveBusinessInfo = businessInfo || storedSettings.businessInfo;
  const resolvedTemplate =
    customTemplate ||
    resolveOrderEmailTemplate(
      emailTemplates || storedSettings.emailTemplates,
      newStatus
    );

  const to = String(recipientEmail || order.customerEmail || '').trim();
  const nowIso = new Date().toISOString();

  if (!to || !EMAIL_REGEX.test(to)) {
    const skipped: OrderEmailLogItem = {
      id: `email-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      orderId: order.id,
      to: to || 'Sin email registrado',
      status: newStatus,
      previousStatus,
      subject: `Pedido #${order.id}: ${newStatus}`,
      provider: 'none',
      mode: 'skipped',
      messageId: '',
      sentAt: nowIso,
      ok: false,
      skippedReason: 'El pedido no tiene un correo electrónico válido asignado.',
    };
    appendEmailLog(skipped);
    return skipped;
  }

  const isOrderConfirmation = !previousStatus && newStatus === 'Pendiente';
  const legacyOrderUpdatesEnabled = userEmailPreferences?.orderUpdates ?? true;
  const isConfirmationEnabled =
    userEmailPreferences?.orderConfirmation ?? legacyOrderUpdatesEnabled;
  const isShippingUpdateEnabled =
    userEmailPreferences?.shippingStatusUpdates ?? legacyOrderUpdatesEnabled;

  if (!forceSend && userEmailPreferences) {
    if (isOrderConfirmation && isConfirmationEnabled === false) {
      const skipped: OrderEmailLogItem = {
        id: `email-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        orderId: order.id,
        to,
        status: newStatus,
        previousStatus,
        subject: `Pedido #${order.id}: ${newStatus}`,
        provider: 'none',
        mode: 'skipped',
        messageId: '',
        sentAt: nowIso,
        ok: false,
        skippedReason:
          'El cliente desactivó la alerta de "Confirmación de pedido" en su perfil.',
      };
      appendEmailLog(skipped);
      return skipped;
    }

    if (!isOrderConfirmation && isShippingUpdateEnabled === false) {
      const skipped: OrderEmailLogItem = {
        id: `email-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        orderId: order.id,
        to,
        status: newStatus,
        previousStatus,
        subject: `Pedido #${order.id}: ${newStatus}`,
        provider: 'none',
        mode: 'skipped',
        messageId: '',
        sentAt: nowIso,
        ok: false,
        skippedReason:
          'El cliente desactivó la alerta de "Cambio de estado de envío" en su perfil.',
      };
      appendEmailLog(skipped);
      return skipped;
    }
  }

  if (!forceSend && resolvedTemplate.enabled === false) {
    const skipped: OrderEmailLogItem = {
      id: `email-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      orderId: order.id,
      to,
      status: newStatus,
      previousStatus,
      subject: `Pedido #${order.id}: ${newStatus}`,
      provider: 'none',
      mode: 'skipped',
      messageId: '',
      sentAt: nowIso,
      ok: false,
      skippedReason: `El envío automático para el estado "${newStatus}" está pausado en Plantillas de Email.`,
    };
    appendEmailLog(skipped);
    return skipped;
  }

  if (!auth.currentUser && !forceSend) {
    const skipped: OrderEmailLogItem = {
      id: `email-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      orderId: order.id,
      to,
      status: newStatus,
      previousStatus,
      subject: `Pedido #${order.id}: ${newStatus}`,
      provider: 'none',
      mode: 'skipped',
      messageId: '',
      sentAt: nowIso,
      ok: false,
      skippedReason:
        'Iniciá sesión en tu cuenta para enviar la confirmación por correo electrónico.',
    };
    appendEmailLog(skipped);
    return skipped;
  }

  try {
    const headers = await getFirebaseAuthHeaders({
      'Content-Type': 'application/json',
    });
    const response = await workerFetchJson<{
      ok?: boolean;
      provider?: EmailProviderType;
      mode?: 'live' | 'sandbox';
      messageId?: string;
      subject?: string;
      sentAt?: string;
      htmlPreview?: string;
      error?: string;
    }>('/api/email/order-status', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        to,
        order: serializeOrderForEmail(order),
        newStatus,
        previousStatus,
        customTemplate: serializeTemplateForEmail(resolvedTemplate),
        storeName: effectiveStoreName,
        businessInfo: serializeBusinessInfoForEmail(effectiveBusinessInfo),
      }),
    });

    const data = response.data || {};
    const ok = Boolean(response.ok && data.ok);

    const entry: OrderEmailLogItem = {
      id: `email-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      orderId: order.id,
      to,
      status: newStatus,
      previousStatus,
      subject: data.subject || `Pedido #${order.id}: ${newStatus}`,
      provider: data.provider || 'preview',
      mode: ok ? data.mode || 'sandbox' : 'error',
      messageId: data.messageId || '',
      sentAt: data.sentAt || nowIso,
      ok,
      error: ok
        ? undefined
        : formatEmailHttpError(response.status, data.error, '/api/email/order-status'),
      htmlPreview: data.htmlPreview,
    };

    appendEmailLog(entry);
    return entry;
  } catch (err) {
    const failed: OrderEmailLogItem = {
      id: `email-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      orderId: order.id,
      to,
      status: newStatus,
      previousStatus,
      subject: `Pedido #${order.id}: ${newStatus}`,
      provider: 'none',
      mode: 'error',
      messageId: '',
      sentAt: nowIso,
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'No se pudo conectar con la API de correo electrónico.',
    };
    appendEmailLog(failed);
    return failed;
  }
}

export async function sendTestOrderEmail(
  to: string,
  sampleOrder?: Order,
  options?: {
    customTemplate?: OrderEmailTemplate;
    emailTemplates?: OrderEmailTemplatesMap;
    statusOverride?: Order['status'];
    storeName?: string;
    businessInfo?: PirataBusinessInfo;
    signal?: AbortSignal;
  }
): Promise<OrderEmailLogItem> {
  const nowIso = new Date().toISOString();
  const cleanTo = String(to || '').trim();
  const storedSettings = readStoredEmailSettings();
  const effectiveStatus = (options?.statusOverride || sampleOrder?.status || 'Enviado') as Order['status'];
  const effectiveStoreName = options?.storeName || storedSettings.storeName;
  const effectiveBusinessInfo = options?.businessInfo || storedSettings.businessInfo;
  const resolvedTemplate =
    options?.customTemplate ||
    resolveOrderEmailTemplate(
      options?.emailTemplates || storedSettings.emailTemplates,
      effectiveStatus
    );

  try {
    const headers = await getFirebaseAuthHeaders({
      'Content-Type': 'application/json',
    });
    const response = await workerFetchJson<{
      ok?: boolean;
      provider?: EmailProviderType;
      mode?: 'live' | 'sandbox';
      messageId?: string;
      subject?: string;
      sentAt?: string;
      htmlPreview?: string;
      error?: string;
    }>('/api/email/test', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        to: cleanTo,
        order: serializeOrderForEmail(sampleOrder),
        statusOverride: effectiveStatus,
        customTemplate: serializeTemplateForEmail(resolvedTemplate),
        storeName: effectiveStoreName,
        businessInfo: serializeBusinessInfoForEmail(effectiveBusinessInfo),
      }),
      signal: options?.signal,
    });

    const data = response.data || {};
    const ok = Boolean(response.ok && data.ok);

    const entry: OrderEmailLogItem = {
      id: `email-test-${Date.now()}`,
      orderId: sampleOrder?.id || 'PIR-DEMO',
      to: cleanTo,
      status: effectiveStatus,
      subject: data.subject || 'Prueba de notificación por email — El Pirata CBA',
      provider: data.provider || 'preview',
      mode: ok ? data.mode || 'sandbox' : 'error',
      messageId: data.messageId || '',
      sentAt: data.sentAt || nowIso,
      ok,
      error: ok
        ? undefined
        : formatEmailHttpError(response.status, data.error, '/api/email/test'),
      htmlPreview: data.htmlPreview,
    };

    appendEmailLog(entry);
    return entry;
  } catch (err) {
    if (
      options?.signal?.aborted ||
      (err instanceof DOMException && err.name === 'AbortError')
    ) {
      throw err;
    }
    const failed: OrderEmailLogItem = {
      id: `email-test-${Date.now()}`,
      orderId: sampleOrder?.id || 'PIR-DEMO',
      to: cleanTo,
      status: effectiveStatus,
      subject: 'Prueba de notificación por email — El Pirata CBA',
      provider: 'none',
      mode: 'error',
      messageId: '',
      sentAt: nowIso,
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Error al enviar el correo de prueba.',
    };
    appendEmailLog(failed);
    return failed;
  }
}

export interface QuestionAnsweredEmailResult {
  ok: boolean;
  to: string;
  subject: string;
  provider: EmailProviderType | 'none';
  mode: 'live' | 'sandbox' | 'skipped' | 'error';
  messageId: string;
  sentAt: string;
  skippedReason?: string;
  error?: string;
}

export async function sendQuestionAnsweredEmail(params: {
  to: string;
  customerName?: string;
  productId: string;
  productTitle: string;
  question: string;
  answer: string;
  answeredByName?: string;
  storeName?: string;
  businessInfo?: PirataBusinessInfo;
}): Promise<QuestionAnsweredEmailResult> {
  const nowIso = new Date().toISOString();
  const to = String(params.to || '').trim();
  const storedSettings = readStoredEmailSettings();
  const effectiveStoreName = params.storeName || storedSettings.storeName;
  const effectiveBusinessInfo = params.businessInfo || storedSettings.businessInfo;
  const fallbackSubject = `Respondieron tu consulta sobre ${params.productTitle || 'tu producto'}`;

  if (!to || !EMAIL_REGEX.test(to)) {
    return {
      ok: false,
      to: to || 'Sin email registrado',
      subject: fallbackSubject,
      provider: 'none',
      mode: 'skipped',
      messageId: '',
      sentAt: nowIso,
      skippedReason: 'El comprador no tiene un correo electrónico válido registrado.',
    };
  }

  try {
    const headers = await getFirebaseAuthHeaders({
      'Content-Type': 'application/json',
    });
    const response = await workerFetchJson<{
      ok?: boolean;
      provider?: EmailProviderType;
      mode?: 'live' | 'sandbox';
      messageId?: string;
      subject?: string;
      sentAt?: string;
      error?: string;
    }>('/api/email/question-answered', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        to,
        customerName: params.customerName,
        productId: String(params.productId || ''),
        productTitle: String(params.productTitle || ''),
        question: String(params.question || ''),
        answer: String(params.answer || ''),
        answeredByName: params.answeredByName,
        storeName: effectiveStoreName,
        businessInfo: serializeBusinessInfoForEmail(effectiveBusinessInfo),
      }),
    });

    const data = response.data || {};
    const ok = Boolean(response.ok && data.ok);

    return {
      ok,
      to,
      subject: data.subject || fallbackSubject,
      provider: data.provider || 'preview',
      mode: ok ? data.mode || 'sandbox' : 'error',
      messageId: data.messageId || '',
      sentAt: data.sentAt || nowIso,
      error: ok
        ? undefined
        : formatEmailHttpError(
            response.status,
            data.error,
            '/api/email/question-answered'
          ),
    };
  } catch (err) {
    return {
      ok: false,
      to,
      subject: fallbackSubject,
      provider: 'none',
      mode: 'error',
      messageId: '',
      sentAt: nowIso,
      error:
        err instanceof Error
          ? err.message
          : 'No se pudo conectar con la API de correo electrónico.',
    };
  }
}
