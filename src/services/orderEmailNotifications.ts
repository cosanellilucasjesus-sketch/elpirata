import { EmailNotificationPreferences, Order } from '../types';
import { PirataBusinessInfo } from '../data/adminMockData';
import {
  OrderEmailTemplate,
  OrderEmailTemplatesMap,
  resolveOrderEmailTemplate,
} from '../utils/emailTemplates';
import { workerFetchJson } from '../utils/backgroundWorker';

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
      { cache: 'no-store', signal }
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
    const res = await workerFetchJson<Partial<EmailVerificationResult>>(
      '/api/email/verify',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = res.data || {};
    return {
      ok: Boolean(res.ok && data.ok),
      provider: params.provider,
      detail: data.detail,
      domains: Array.isArray(data.domains) ? data.domains : undefined,
      error: data.error || (!res.ok ? `HTTP ${res.status}` : undefined),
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
    const res = await workerFetchJson<
      Partial<EmailServiceStatus> & {
        ok?: boolean;
        error?: string;
      }
    >('/api/email/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = res.data || {};
    if (!res.ok || data.ok === false) {
      return {
        ok: false,
        error: data.error || `Error HTTP ${res.status}`,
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

  try {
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
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to,
        order,
        newStatus,
        previousStatus,
        customTemplate: resolvedTemplate,
        storeName: effectiveStoreName,
        businessInfo: effectiveBusinessInfo,
      }),
    });

    const data = response.data || {};

    const entry: OrderEmailLogItem = {
      id: `email-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      orderId: order.id,
      to,
      status: newStatus,
      previousStatus,
      subject: data.subject || `Pedido #${order.id}: ${newStatus}`,
      provider: data.provider || 'preview',
      mode: response.ok && data.ok ? data.mode || 'sandbox' : 'error',
      messageId: data.messageId || '',
      sentAt: data.sentAt || nowIso,
      ok: Boolean(response.ok && data.ok),
      error: response.ok && data.ok ? undefined : data.error || `Error HTTP ${response.status}`,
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
  }
): Promise<OrderEmailLogItem> {
  const nowIso = new Date().toISOString();
  const storedSettings = readStoredEmailSettings();
  const effectiveStatus = options?.statusOverride || sampleOrder?.status || 'Enviado';
  const effectiveStoreName = options?.storeName || storedSettings.storeName;
  const effectiveBusinessInfo = options?.businessInfo || storedSettings.businessInfo;
  const resolvedTemplate =
    options?.customTemplate ||
    resolveOrderEmailTemplate(
      options?.emailTemplates || storedSettings.emailTemplates,
      effectiveStatus
    );

  try {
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
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to,
        order: sampleOrder,
        statusOverride: effectiveStatus,
        customTemplate: resolvedTemplate,
        storeName: effectiveStoreName,
        businessInfo: effectiveBusinessInfo,
      }),
    });

    const data = response.data || {};

    const entry: OrderEmailLogItem = {
      id: `email-test-${Date.now()}`,
      orderId: sampleOrder?.id || 'PIR-DEMO',
      to,
      status: sampleOrder?.status || 'Enviado',
      subject: data.subject || 'Prueba de notificación por email — El Pirata CBA',
      provider: data.provider || 'preview',
      mode: response.ok && data.ok ? data.mode || 'sandbox' : 'error',
      messageId: data.messageId || '',
      sentAt: data.sentAt || nowIso,
      ok: Boolean(response.ok && data.ok),
      error: response.ok && data.ok ? undefined : data.error || `Error HTTP ${response.status}`,
      htmlPreview: data.htmlPreview,
    };

    appendEmailLog(entry);
    return entry;
  } catch (err) {
    const failed: OrderEmailLogItem = {
      id: `email-test-${Date.now()}`,
      orderId: sampleOrder?.id || 'PIR-DEMO',
      to,
      status: sampleOrder?.status || 'Enviado',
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
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to,
        customerName: params.customerName,
        productId: params.productId,
        productTitle: params.productTitle,
        question: params.question,
        answer: params.answer,
        answeredByName: params.answeredByName,
        storeName: effectiveStoreName,
        businessInfo: effectiveBusinessInfo,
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
      error: ok ? undefined : data.error || `Error HTTP ${response.status}`,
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
