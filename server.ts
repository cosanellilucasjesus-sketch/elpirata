import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type EmailProvider = 'resend' | 'sendgrid' | 'preview';

interface OrderItemPayload {
  product: {
    id: string;
    title: string;
    price: number;
  };
  quantity: number;
}

interface OrderPayload {
  id: string;
  items?: OrderItemPayload[];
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

interface CustomEmailTemplatePayload {
  enabled?: boolean;
  subject?: string;
  headline?: string;
  body?: string;
  ctaLabel?: string;
  accentColor?: string;
}

interface BusinessInfoPayload {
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

const DEFAULT_EMAIL_BUSINESS_INFO: Required<BusinessInfoPayload> = {
  tradeName: 'El Pirata CBA · Importaciones & Marketplace',
  address: 'Córdoba Capital, Argentina',
  cityProvince: 'Córdoba Capital, Córdoba (CP 5000)',
  phone: '+54 9 351 600-0000',
  whatsapp: '+54 9 351 600-0000',
  email: 'contacto@elpiratacba.com',
  businessHours: 'Lun a Vie 9:00 a 18:30 · Sáb 9:30 a 13:30',
  pickupNote: 'Retiro sin cargo en sucursal / depósito central Córdoba.',
  instagram: '@elpiratacba',
  cuit: '',
};

function normalizeBusinessInfoPayload(
  raw?: BusinessInfoPayload | null
): Required<BusinessInfoPayload> {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_EMAIL_BUSINESS_INFO };
  }
  return {
    tradeName:
      typeof raw.tradeName === 'string' && raw.tradeName.trim()
        ? raw.tradeName.trim()
        : DEFAULT_EMAIL_BUSINESS_INFO.tradeName,
    address:
      typeof raw.address === 'string' && raw.address.trim()
        ? raw.address.trim()
        : DEFAULT_EMAIL_BUSINESS_INFO.address,
    cityProvince:
      typeof raw.cityProvince === 'string' && raw.cityProvince.trim()
        ? raw.cityProvince.trim()
        : DEFAULT_EMAIL_BUSINESS_INFO.cityProvince,
    phone:
      typeof raw.phone === 'string' ? raw.phone.trim() : DEFAULT_EMAIL_BUSINESS_INFO.phone,
    whatsapp:
      typeof raw.whatsapp === 'string'
        ? raw.whatsapp.trim()
        : DEFAULT_EMAIL_BUSINESS_INFO.whatsapp,
    email:
      typeof raw.email === 'string' ? raw.email.trim() : DEFAULT_EMAIL_BUSINESS_INFO.email,
    businessHours:
      typeof raw.businessHours === 'string' && raw.businessHours.trim()
        ? raw.businessHours.trim()
        : DEFAULT_EMAIL_BUSINESS_INFO.businessHours,
    pickupNote:
      typeof raw.pickupNote === 'string' && raw.pickupNote.trim()
        ? raw.pickupNote.trim()
        : DEFAULT_EMAIL_BUSINESS_INFO.pickupNote,
    instagram:
      typeof raw.instagram === 'string'
        ? raw.instagram.trim()
        : DEFAULT_EMAIL_BUSINESS_INFO.instagram,
    cuit:
      typeof raw.cuit === 'string' ? raw.cuit.trim() : DEFAULT_EMAIL_BUSINESS_INFO.cuit,
  };
}

function buildWhatsappHref(rawWhatsapp: string): string | null {
  const digits = String(rawWhatsapp || '').replace(/\D+/g, '');
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}`;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function escapeHtml(input: unknown): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatARS(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `$ ${new Intl.NumberFormat('es-AR', {
    maximumFractionDigits: 0,
  }).format(safe)}`;
}

type EmailProviderPreference = 'auto' | 'resend' | 'sendgrid';

const runtimeEmailConfig: {
  providerPreference: EmailProviderPreference;
  resendApiKey: string;
  sendgridApiKey: string;
  fromAddress: string;
  replyTo: string;
  lastVerifiedAt: string;
  lastVerifiedDetail: string;
} = {
  providerPreference: (() => {
    const raw = (process.env.EMAIL_PROVIDER || 'auto').trim().toLowerCase();
    return raw === 'resend' || raw === 'sendgrid' ? raw : 'auto';
  })(),
  resendApiKey: (process.env.RESEND_API_KEY || '').trim(),
  sendgridApiKey: (process.env.SENDGRID_API_KEY || '').trim(),
  fromAddress: (process.env.EMAIL_FROM || '').trim(),
  replyTo: (process.env.EMAIL_REPLY_TO || '').trim(),
  lastVerifiedAt: '',
  lastVerifiedDetail: '',
};

function maskApiKeyHint(secret: string): string {
  const clean = secret.trim();
  if (!clean) return '';
  if (clean.length <= 8) return '••••••••';
  return `${clean.slice(0, 4)}••••${clean.slice(-4)}`;
}

function resolveEmailProvider(): {
  provider: EmailProvider;
  fromAddress: string;
  replyTo: string;
  resendKey: string;
  sendgridKey: string;
} {
  const requested = runtimeEmailConfig.providerPreference;
  const resendKey = runtimeEmailConfig.resendApiKey.trim();
  const sendgridKey = runtimeEmailConfig.sendgridApiKey.trim();

  let provider: EmailProvider = 'preview';
  if (requested === 'resend' && resendKey) {
    provider = 'resend';
  } else if (requested === 'sendgrid' && sendgridKey) {
    provider = 'sendgrid';
  } else if (requested === 'auto') {
    if (resendKey) provider = 'resend';
    else if (sendgridKey) provider = 'sendgrid';
  }

  const rawFrom = runtimeEmailConfig.fromAddress.trim();
  const isUnverifiedResendPlaceholder =
    !rawFrom ||
    rawFrom.includes('<anything>') ||
    /\.resend\.app>?$/i.test(rawFrom) ||
    rawFrom.toLowerCase().includes('onboarding@resend.dev');

  const fromAddress =
    provider === 'resend'
      ? isUnverifiedResendPlaceholder
        ? 'onboarding@resend.dev'
        : rawFrom
      : rawFrom || 'notificaciones@elpiratacba.com';

  return {
    provider,
    fromAddress,
    replyTo: runtimeEmailConfig.replyTo.trim(),
    resendKey,
    sendgridKey,
  };
}

function getEmailServiceStatusPayload() {
  const { provider, fromAddress, replyTo, resendKey, sendgridKey } =
    resolveEmailProvider();
  return {
    configured: provider !== 'preview',
    provider,
    providerPreference: runtimeEmailConfig.providerPreference,
    fromAddress,
    replyTo,
    hasResendKey: Boolean(resendKey),
    hasSendgridKey: Boolean(sendgridKey),
    maskedResendKey: maskApiKeyHint(resendKey),
    maskedSendgridKey: maskApiKeyHint(sendgridKey),
    lastVerifiedAt: runtimeEmailConfig.lastVerifiedAt,
    lastVerifiedDetail: runtimeEmailConfig.lastVerifiedDetail,
    supportedProviders: ['resend', 'sendgrid'],
  };
}

const EXTERNAL_API_TIMEOUT_MS = 12000;
const PAYMENT_VERIFIED_TTL_MS = 5 * 60 * 1000;

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = EXTERNAL_API_TIMEOUT_MS
): Promise<Response> {
  if (init.signal || typeof AbortSignal === 'undefined' || !('timeout' in AbortSignal)) {
    return fetch(url, init);
  }
  return fetch(url, {
    ...init,
    signal: AbortSignal.timeout(timeoutMs),
  });
}

async function verifyEmailProviderConnection(params: {
  provider: 'resend' | 'sendgrid';
  apiKey: string;
}): Promise<{
  ok: boolean;
  provider: 'resend' | 'sendgrid';
  detail?: string;
  domains?: string[];
  error?: string;
}> {
  const apiKey = params.apiKey.trim();
  if (!apiKey) {
    return {
      ok: false,
      provider: params.provider,
      error: `Ingresá la API Key de ${params.provider === 'resend' ? 'Resend' : 'SendGrid'} para verificar la conexión.`,
    };
  }

  if (params.provider === 'resend') {
    try {
      const response = await fetchWithTimeout('https://api.resend.com/domains', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      });
      const rawText = await response.text().catch(() => '');
      let parsed: {
        message?: string;
        name?: string;
        data?: Array<{ name?: string; status?: string }>;
      } = {};
      if (rawText) {
        try {
          parsed = JSON.parse(rawText);
        } catch {
          parsed = { message: rawText };
        }
      }

      if (response.status === 401) {
        return {
          ok: false,
          provider: 'resend',
          error:
            'Resend rechazó la API Key (401 Unauthorized). Verificá que sea válida y no esté revocada.',
        };
      }

      if (response.status === 403) {
        const msg = String(parsed.message || rawText || '').toLowerCase();
        if (msg.includes('restricted') || msg.includes('only send emails')) {
          return {
            ok: true,
            provider: 'resend',
            detail:
              'Conectado a Resend (API Key válida con permiso de solo envío de correos).',
          };
        }
        return {
          ok: false,
          provider: 'resend',
          error: parsed.message || 'Resend denegó el acceso (403 Forbidden).',
        };
      }

      if (!response.ok) {
        return {
          ok: false,
          provider: 'resend',
          error: parsed.message || `Error al conectar con Resend (${response.status}).`,
        };
      }

      const domains = Array.isArray(parsed.data)
        ? parsed.data
            .map((d) =>
              d?.name
                ? `${d.name}${d.status ? ` (${d.status})` : ''}`
                : ''
            )
            .filter(Boolean)
        : [];
      const verified = Array.isArray(parsed.data)
        ? parsed.data
            .filter((d) => d?.status === 'verified' && d?.name)
            .map((d) => String(d.name))
        : [];

      return {
        ok: true,
        provider: 'resend',
        domains,
        detail:
          verified.length > 0
            ? `Conectado a Resend · Dominios verificados: ${verified.join(', ')}`
            : 'Conectado a Resend · Sin dominio propio verificado (podés probar con onboarding@resend.dev).',
      };
    } catch (err) {
      return {
        ok: false,
        provider: 'resend',
        error:
          err instanceof Error
            ? `No se pudo contactar api.resend.com: ${err.message}`
            : 'Error de red verificando Resend.',
      };
    }
  }

  // SendGrid API v3 verification
  try {
    const response = await fetchWithTimeout('https://api.sendgrid.com/v3/scopes', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    });
    const rawText = await response.text().catch(() => '');
    let parsed: { scopes?: string[]; errors?: Array<{ message?: string }> } = {};
    if (rawText) {
      try {
        parsed = JSON.parse(rawText);
      } catch {}
    }

    if (response.status === 401 || response.status === 403) {
      return {
        ok: false,
        provider: 'sendgrid',
        error:
          'SendGrid rechazó la API Key. Verificá que la clave comience con "SG." y esté activa.',
      };
    }

    if (!response.ok) {
      const apiErr = parsed?.errors?.[0]?.message;
      return {
        ok: false,
        provider: 'sendgrid',
        error: apiErr || `SendGrid devolvió HTTP ${response.status}.`,
      };
    }

    const scopes = Array.isArray(parsed.scopes) ? parsed.scopes : [];
    if (scopes.length > 0 && !scopes.includes('mail.send')) {
      return {
        ok: false,
        provider: 'sendgrid',
        error:
          'La API Key de SendGrid respondió pero no tiene habilitado el permiso "mail.send".',
      };
    }

    return {
      ok: true,
      provider: 'sendgrid',
      detail: `Conectado a SendGrid API v3 (${scopes.length} permisos activos, mail.send verificado).`,
    };
  } catch (err) {
    return {
      ok: false,
      provider: 'sendgrid',
      error:
        err instanceof Error
          ? `No se pudo contactar api.sendgrid.com: ${err.message}`
          : 'Error de red verificando SendGrid.',
    };
  }
}

function getEmailCopyForStatus(
  orderId: string,
  status: string,
  trackingNumber: string
): { subject: string; headline: string; description: string; accentColor: string } {
  const trackLabel = trackingNumber ? ` (${trackingNumber})` : '';

  switch (status) {
    case 'Pendiente':
      return {
        subject: `Pedido #${orderId} confirmado — El Pirata CBA`,
        headline: '¡Recibimos tu compra!',
        description: `Confirmamos tu pedido #${orderId}${trackLabel}. En breve comenzaremos a prepararlo.`,
        accentColor: '#D97706',
      };
    case 'En preparación':
    case 'Preparando envío':
      return {
        subject: `Estamos preparando tu pedido #${orderId} — El Pirata CBA`,
        headline: 'Tu pedido está en preparación',
        description: `Nuestro depósito en Córdoba está embalando y verificando los productos de tu pedido #${orderId}${trackLabel}.`,
        accentColor: '#0284C7',
      };
    case 'Enviado':
    case 'En camino':
      return {
        subject: `¡Tu pedido #${orderId} ya está en camino! — El Pirata CBA`,
        headline: '¡Despachamos tu compra!',
        description: `Tu pedido #${orderId} salió desde Córdoba con seguimiento ${trackingNumber || 'activo'}.`,
        accentColor: '#4F46E5',
      };
    case 'Entregado':
      return {
        subject: `Pedido #${orderId} entregado — El Pirata CBA`,
        headline: '¡Tu compra fue entregada!',
        description: `Registramos la entrega del pedido #${orderId}. Gracias por elegir El Pirata CBA.`,
        accentColor: '#059669',
      };
    case 'Cancelado':
      return {
        subject: `Actualización sobre tu pedido #${orderId} — El Pirata CBA`,
        headline: 'Pedido cancelado',
        description: `Tu pedido #${orderId} cambió a estado Cancelado. Si tenés consultas, respondé este correo.`,
        accentColor: '#E11D48',
      };
    default:
      return {
        subject: `Estado actualizado: Pedido #${orderId} (${status})`,
        headline: `Estado actualizado a ${status}`,
        description: `Tu pedido #${orderId}${trackLabel} pasó al estado "${status}".`,
        accentColor: '#0284C7',
      };
  }
}

function interpolateTemplateVariables(
  templateText: string,
  variables: Record<string, string>
): string {
  return String(templateText || '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (match, rawKey) => {
    const key = String(rawKey || '').toLowerCase();
    return Object.prototype.hasOwnProperty.call(variables, key) ? variables[key] : match;
  });
}

function buildOrderStatusEmail(params: {
  order: OrderPayload;
  newStatus: string;
  previousStatus?: string;
  appBaseUrl: string;
  customTemplate?: CustomEmailTemplatePayload;
  storeName?: string;
  businessInfo?: BusinessInfoPayload;
}): { subject: string; html: string; text: string; replyTo?: string; senderName: string } {
  const {
    order,
    newStatus,
    previousStatus,
    appBaseUrl,
    customTemplate,
    storeName,
    businessInfo,
  } = params;
  const biz = normalizeBusinessInfoPayload(businessInfo);
  const fullBizAddress = [biz.address, biz.cityProvince].filter(Boolean).join(' · ') || 'Córdoba, Argentina';
  const whatsappUrl = buildWhatsappHref(biz.whatsapp);

  const orderId = String(order.id || '');
  const tracking = String(order.trackingNumber || '');
  const customerName = order.shippingAddress?.fullName?.trim() || 'Cliente';
  const customerPhone = String(order.customerPhone || '').trim();
  const customerEmail = String(order.customerEmail || '').trim();
  const defaultCopy = getEmailCopyForStatus(orderId, newStatus, tracking);
  const trackingUrl = `${appBaseUrl.replace(/\/$/, '')}/?view=orders&orderId=${encodeURIComponent(orderId)}`;

  const items = Array.isArray(order.items) ? order.items : [];
  const itemsRowsHtml = items
    .map((entry) => {
      const title = escapeHtml(entry?.product?.title || 'Artículo');
      const qty = Number(entry?.quantity) || 1;
      const subtotal = (Number(entry?.product?.price) || 0) * qty;
      return `
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;">
            ${qty}× ${title}
          </td>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:700;color:#0f172a;text-align:right;white-space:nowrap;">
            ${escapeHtml(formatARS(subtotal))}
          </td>
        </tr>
      `;
    })
    .join('');

  const addressLine = [
    order.shippingAddress?.street,
    order.shippingAddress?.city,
    order.shippingAddress?.state,
    order.shippingAddress?.postalCode ? `CP ${order.shippingAddress.postalCode}` : '',
  ]
    .filter(Boolean)
    .join(', ');

  const itemsSummary = items
    .map((entry) => `${Number(entry?.quantity) || 1}× ${entry?.product?.title || 'Artículo'}`)
    .join(', ');

  const effectiveStoreName = String(storeName || biz.tradeName || 'EL PIRATA CBA').trim() || 'EL PIRATA CBA';

  const templateVariables: Record<string, string> = {
    cliente_nombre: customerName,
    cliente_telefono: customerPhone || 'No informado',
    cliente_email: customerEmail || 'No informado',
    numero_pedido: orderId,
    estado_pedido: newStatus,
    estado_anterior: previousStatus || 'Pendiente',
    codigo_seguimiento: tracking || 'Pendiente de asignación',
    total_pedido: formatARS(order.total),
    direccion_entrega: addressLine || 'Córdoba, Argentina',
    metodo_pago: String(order.paymentMethod || 'Mercado Pago'),
    fecha_pedido: String(order.createdAt || 'Hoy'),
    lista_productos: itemsSummary || 'Artículos del pedido',
    tienda_nombre: effectiveStoreName,
    tienda_razon_social: biz.tradeName,
    tienda_direccion: fullBizAddress,
    tienda_telefono: biz.phone || biz.whatsapp,
    tienda_whatsapp: biz.whatsapp || biz.phone,
    tienda_email: biz.email,
    tienda_horarios: biz.businessHours,
    tienda_retiro: biz.pickupNote,
    tienda_instagram: biz.instagram,
  };

  const hasCustomSubject =
    typeof customTemplate?.subject === 'string' && customTemplate.subject.trim().length > 0;
  const hasCustomHeadline =
    typeof customTemplate?.headline === 'string' && customTemplate.headline.trim().length > 0;
  const hasCustomBody =
    typeof customTemplate?.body === 'string' && customTemplate.body.trim().length > 0;
  const hasCustomCta =
    typeof customTemplate?.ctaLabel === 'string' && customTemplate.ctaLabel.trim().length > 0;

  const subject = hasCustomSubject
    ? interpolateTemplateVariables(customTemplate.subject!, templateVariables)
    : defaultCopy.subject;
  const headline = hasCustomHeadline
    ? interpolateTemplateVariables(customTemplate.headline!, templateVariables)
    : defaultCopy.headline;
  const rawBodyText = hasCustomBody
    ? interpolateTemplateVariables(customTemplate.body!, templateVariables)
    : `Hola ${customerName}, ${defaultCopy.description}`;
  const ctaLabel = hasCustomCta
    ? interpolateTemplateVariables(customTemplate.ctaLabel!, templateVariables)
    : 'Ver seguimiento del pedido';
  const accentColor =
    typeof customTemplate?.accentColor === 'string' &&
    /^#[0-9a-fA-F]{3,8}$/.test(customTemplate.accentColor.trim())
      ? customTemplate.accentColor.trim()
      : defaultCopy.accentColor;

  const bodyHtml = escapeHtml(rawBodyText).replace(/\r?\n/g, '<br />');
  const safeStoreHeader = escapeHtml((biz.tradeName || effectiveStoreName).toUpperCase());

  const contactRowsHtml = [
    fullBizAddress
      ? `<tr><td style="padding:3px 0;font-size:12px;color:#64748b;width:110px;vertical-align:top;">Local / Retiro:</td><td style="padding:3px 0;font-size:12px;font-weight:600;color:#0f172a;">${escapeHtml(fullBizAddress)}</td></tr>`
      : '',
    biz.businessHours
      ? `<tr><td style="padding:3px 0;font-size:12px;color:#64748b;vertical-align:top;">Horarios:</td><td style="padding:3px 0;font-size:12px;color:#334155;">${escapeHtml(biz.businessHours)}</td></tr>`
      : '',
    biz.pickupNote
      ? `<tr><td style="padding:3px 0;font-size:12px;color:#64748b;vertical-align:top;">Retiro:</td><td style="padding:3px 0;font-size:12px;color:#0284C7;font-weight:600;">${escapeHtml(biz.pickupNote)}</td></tr>`
      : '',
    biz.phone
      ? `<tr><td style="padding:3px 0;font-size:12px;color:#64748b;vertical-align:top;">Teléfono:</td><td style="padding:3px 0;font-size:12px;color:#0f172a;font-weight:600;">${escapeHtml(biz.phone)}</td></tr>`
      : '',
    biz.whatsapp
      ? `<tr><td style="padding:3px 0;font-size:12px;color:#64748b;vertical-align:top;">WhatsApp:</td><td style="padding:3px 0;font-size:12px;font-weight:600;">${
          whatsappUrl
            ? `<a href="${escapeHtml(whatsappUrl)}" style="color:#059669;text-decoration:none;">${escapeHtml(biz.whatsapp)}</a>`
            : `<span style="color:#0f172a;">${escapeHtml(biz.whatsapp)}</span>`
        }</td></tr>`
      : '',
    biz.email
      ? `<tr><td style="padding:3px 0;font-size:12px;color:#64748b;vertical-align:top;">Email:</td><td style="padding:3px 0;font-size:12px;font-weight:600;"><a href="mailto:${escapeHtml(biz.email)}" style="color:#0284C7;text-decoration:none;">${escapeHtml(biz.email)}</a></td></tr>`
      : '',
    biz.instagram
      ? `<tr><td style="padding:3px 0;font-size:12px;color:#64748b;vertical-align:top;">Instagram:</td><td style="padding:3px 0;font-size:12px;color:#334155;">${escapeHtml(biz.instagram)}</td></tr>`
      : '',
  ]
    .filter(Boolean)
    .join('');

  const footerMetaParts = [
    biz.tradeName,
    fullBizAddress,
    biz.cuit ? `CUIT ${biz.cuit}` : '',
  ].filter(Boolean);

  const validReplyTo = biz.email && EMAIL_REGEX.test(biz.email) ? biz.email : undefined;

  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;background-color:#f1f5f9;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
          <tr>
            <td style="background:linear-gradient(90deg,#0284C7,#0EA5E9,#EA580C);padding:20px 24px;color:#ffffff;">
              <div style="font-size:18px;font-weight:800;letter-spacing:-0.02em;">${safeStoreHeader}</div>
              <div style="font-size:12px;opacity:0.92;margin-top:4px;">${escapeHtml(biz.cityProvince || 'Córdoba, Argentina')} · Notificación de pedido</div>
            </td>
          </tr>
          <tr>
            <td style="padding:24px;">
              <div style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:${accentColor};color:#ffffff;font-size:12px;font-weight:700;margin-bottom:14px;">
                ${escapeHtml(newStatus)}
              </div>
              <h1 style="margin:0 0 8px 0;font-size:21px;line-height:1.25;color:#0f172a;">
                ${escapeHtml(headline)}
              </h1>
              <p style="margin:0 0 18px 0;font-size:14px;line-height:1.6;color:#334155;">
                ${bodyHtml}
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px;margin-bottom:18px;">
                <tr>
                  <td style="padding:4px 0;font-size:13px;color:#64748b;">Número de pedido:</td>
                  <td style="padding:4px 0;font-size:13px;font-weight:700;color:#0f172a;text-align:right;">#${escapeHtml(orderId)}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;font-size:13px;color:#64748b;">Cliente / Destinatario:</td>
                  <td style="padding:4px 0;font-size:13px;font-weight:600;color:#0f172a;text-align:right;">${escapeHtml(customerName)}</td>
                </tr>
                ${
                  customerPhone
                    ? `<tr>
                        <td style="padding:4px 0;font-size:13px;color:#64748b;">Teléfono:</td>
                        <td style="padding:4px 0;font-size:13px;font-weight:600;color:#0f172a;text-align:right;">${escapeHtml(customerPhone)}</td>
                      </tr>`
                    : ''
                }
                ${
                  tracking
                    ? `<tr>
                        <td style="padding:4px 0;font-size:13px;color:#64748b;">Seguimiento:</td>
                        <td style="padding:4px 0;font-size:13px;font-weight:700;font-family:monospace;color:#0284C7;text-align:right;">${escapeHtml(tracking)}</td>
                      </tr>`
                    : ''
                }
                ${
                  previousStatus && previousStatus !== newStatus
                    ? `<tr>
                        <td style="padding:4px 0;font-size:13px;color:#64748b;">Estado anterior:</td>
                        <td style="padding:4px 0;font-size:13px;color:#475569;text-align:right;">${escapeHtml(previousStatus)}</td>
                      </tr>`
                    : ''
                }
                ${
                  addressLine
                    ? `<tr>
                        <td style="padding:4px 0;font-size:13px;color:#64748b;">Entrega:</td>
                        <td style="padding:4px 0;font-size:13px;color:#0f172a;text-align:right;">${escapeHtml(addressLine)}</td>
                      </tr>`
                    : ''
                }
              </table>

              ${
                itemsRowsHtml
                  ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:8px;border-collapse:collapse;margin-bottom:18px;">
                      <thead>
                        <tr style="background-color:#f8fafc;">
                          <th align="left" style="padding:8px 12px;font-size:11px;text-transform:uppercase;color:#64748b;border-bottom:1px solid #e2e8f0;">Producto</th>
                          <th align="right" style="padding:8px 12px;font-size:11px;text-transform:uppercase;color:#64748b;border-bottom:1px solid #e2e8f0;">Importe</th>
                        </tr>
                      </thead>
                      <tbody>${itemsRowsHtml}</tbody>
                      <tfoot>
                        <tr>
                          <td style="padding:10px 12px;font-size:14px;font-weight:800;color:#0f172a;">Total abonado</td>
                          <td style="padding:10px 12px;font-size:15px;font-weight:800;color:#0284C7;text-align:right;">${escapeHtml(formatARS(order.total))}</td>
                        </tr>
                      </tfoot>
                    </table>`
                  : ''
              }

              <div style="text-align:center;margin:22px 0 18px 0;">
                <a href="${escapeHtml(trackingUrl)}" style="display:inline-block;background-color:#0284C7;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;padding:12px 24px;border-radius:6px;">
                  ${escapeHtml(ctaLabel)}
                </a>
              </div>

              ${
                contactRowsHtml
                  ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f0f9ff;border:1px solid #bae6fd;border-radius:8px;padding:12px 14px;">
                      <tr>
                        <td colspan="2" style="padding:0 0 6px 0;font-size:12px;font-weight:800;color:#0c4a6e;text-transform:uppercase;letter-spacing:0.03em;">
                          Atención al cliente y retiro — ${escapeHtml(biz.tradeName)}
                        </td>
                      </tr>
                      ${contactRowsHtml}
                    </table>`
                  : ''
              }
            </td>
          </tr>
          <tr>
            <td style="padding:14px 24px;background-color:#f8fafc;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;text-align:center;line-height:1.5;">
              ${escapeHtml(footerMetaParts.join(' · '))}<br />
              Podés gestionar tus alertas por email desde Mi cuenta.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const textLines = [
    `${(biz.tradeName || effectiveStoreName).toUpperCase()} - ${headline}`,
    '',
    rawBodyText,
    '',
    `Pedido: #${orderId}`,
    `Cliente: ${customerName}`,
    customerPhone ? `Teléfono: ${customerPhone}` : '',
    `Estado actual: ${newStatus}`,
    tracking ? `Seguimiento: ${tracking}` : '',
    addressLine ? `Entrega: ${addressLine}` : '',
    `Productos: ${itemsSummary || 'Artículos del pedido'}`,
    `Total: ${formatARS(order.total)}`,
    `${ctaLabel}: ${trackingUrl}`,
    '',
    `--- Datos del comercio: ${biz.tradeName} ---`,
    fullBizAddress ? `Dirección: ${fullBizAddress}` : '',
    biz.businessHours ? `Horarios: ${biz.businessHours}` : '',
    biz.pickupNote ? `Retiro: ${biz.pickupNote}` : '',
    biz.phone ? `Teléfono: ${biz.phone}` : '',
    biz.whatsapp ? `WhatsApp: ${biz.whatsapp}` : '',
    biz.email ? `Email de atención: ${biz.email}` : '',
    biz.instagram ? `Instagram: ${biz.instagram}` : '',
    biz.cuit ? `CUIT: ${biz.cuit}` : '',
  ].filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''));

  return {
    subject,
    html,
    text: textLines.join('\n'),
    replyTo: validReplyTo,
    senderName: biz.tradeName || effectiveStoreName,
  };
}

function buildQuestionAnsweredEmail(params: {
  customerName?: string;
  productId: string;
  productTitle: string;
  question: string;
  answer: string;
  answeredByName?: string;
  appBaseUrl: string;
  storeName?: string;
  businessInfo?: BusinessInfoPayload;
}): { subject: string; html: string; text: string; replyTo?: string; senderName: string } {
  const biz = normalizeBusinessInfoPayload(params.businessInfo);
  const effectiveStoreName =
    String(params.storeName || biz.tradeName || 'EL PIRATA CBA').trim() ||
    'EL PIRATA CBA';
  const fullBizAddress =
    [biz.address, biz.cityProvince].filter(Boolean).join(' · ') || 'Córdoba, Argentina';
  const whatsappUrl = buildWhatsappHref(biz.whatsapp);

  const safeCustomerName = String(params.customerName || '').trim() || 'Cliente';
  const safeProductTitle = String(params.productTitle || '').trim() || 'Producto';
  const safeQuestion = String(params.question || '').trim();
  const safeAnswer = String(params.answer || '').trim();
  const safeAnsweredBy =
    String(params.answeredByName || '').trim() || `${effectiveStoreName} · Vendedor`;

  const productUrl = `${params.appBaseUrl.replace(/\/$/, '')}/?productId=${encodeURIComponent(
    params.productId
  )}`;

  const subject = `Respondieron tu consulta sobre ${safeProductTitle} — ${effectiveStoreName}`;
  const validReplyTo = biz.email && EMAIL_REGEX.test(biz.email) ? biz.email : undefined;

  const contactRowsHtml = [
    fullBizAddress
      ? `<tr><td style="padding:3px 0;font-size:12px;color:#64748b;width:110px;vertical-align:top;">Local / Retiro:</td><td style="padding:3px 0;font-size:12px;font-weight:600;color:#0f172a;">${escapeHtml(fullBizAddress)}</td></tr>`
      : '',
    biz.businessHours
      ? `<tr><td style="padding:3px 0;font-size:12px;color:#64748b;vertical-align:top;">Horarios:</td><td style="padding:3px 0;font-size:12px;color:#334155;">${escapeHtml(biz.businessHours)}</td></tr>`
      : '',
    biz.whatsapp
      ? `<tr><td style="padding:3px 0;font-size:12px;color:#64748b;vertical-align:top;">WhatsApp:</td><td style="padding:3px 0;font-size:12px;font-weight:600;">${
          whatsappUrl
            ? `<a href="${escapeHtml(whatsappUrl)}" style="color:#059669;text-decoration:none;">${escapeHtml(biz.whatsapp)}</a>`
            : `<span style="color:#0f172a;">${escapeHtml(biz.whatsapp)}</span>`
        }</td></tr>`
      : '',
    biz.email
      ? `<tr><td style="padding:3px 0;font-size:12px;color:#64748b;vertical-align:top;">Email:</td><td style="padding:3px 0;font-size:12px;font-weight:600;"><a href="mailto:${escapeHtml(biz.email)}" style="color:#0284C7;text-decoration:none;">${escapeHtml(biz.email)}</a></td></tr>`
      : '',
  ]
    .filter(Boolean)
    .join('');

  const footerMetaParts = [
    biz.tradeName,
    fullBizAddress,
    biz.cuit ? `CUIT ${biz.cuit}` : '',
  ].filter(Boolean);

  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;background-color:#f1f5f9;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
          <tr>
            <td style="background:linear-gradient(90deg,#0284C7,#0EA5E9,#EA580C);padding:20px 24px;color:#ffffff;">
              <div style="font-size:18px;font-weight:800;letter-spacing:-0.02em;">${escapeHtml(
                (biz.tradeName || effectiveStoreName).toUpperCase()
              )}</div>
              <div style="font-size:12px;opacity:0.92;margin-top:4px;">${escapeHtml(
                biz.cityProvince || 'Córdoba, Argentina'
              )} · Respuesta a tu pregunta</div>
            </td>
          </tr>
          <tr>
            <td style="padding:24px;">
              <h1 style="margin:0 0 8px 0;font-size:20px;line-height:1.3;color:#0f172a;">
                ¡Hola ${escapeHtml(safeCustomerName)}, respondieron tu consulta!
              </h1>
              <p style="margin:0 0 18px 0;font-size:14px;line-height:1.55;color:#334155;">
                Dejaste una pregunta en <strong>${escapeHtml(safeProductTitle)}</strong> y ya tenés la respuesta del vendedor.
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px;margin-bottom:14px;">
                <tr>
                  <td style="font-size:11px;font-weight:700;text-transform:uppercase;color:#64748b;padding-bottom:6px;">
                    Tu pregunta
                  </td>
                </tr>
                <tr>
                  <td style="font-size:14px;line-height:1.5;color:#0f172a;">
                    ${escapeHtml(safeQuestion).replace(/\r?\n/g, '<br />')}
                  </td>
                </tr>
              </table>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f0f9ff;border:1px solid #bae6fd;border-radius:8px;padding:14px;margin-bottom:20px;">
                <tr>
                  <td style="font-size:11px;font-weight:700;text-transform:uppercase;color:#0369a1;padding-bottom:6px;">
                    Respuesta de ${escapeHtml(safeAnsweredBy)}
                  </td>
                </tr>
                <tr>
                  <td style="font-size:14px;line-height:1.55;color:#0f172a;">
                    ${escapeHtml(safeAnswer).replace(/\r?\n/g, '<br />')}
                  </td>
                </tr>
              </table>

              <div style="text-align:center;margin:22px 0 18px 0;">
                <a href="${escapeHtml(productUrl)}" style="display:inline-block;background-color:#0284C7;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;padding:12px 24px;border-radius:6px;">
                  Ver respuesta en el producto
                </a>
              </div>

              ${
                contactRowsHtml
                  ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px 14px;">
                      <tr>
                        <td colspan="2" style="padding:0 0 6px 0;font-size:12px;font-weight:800;color:#0f172a;text-transform:uppercase;letter-spacing:0.03em;">
                          Atención al cliente — ${escapeHtml(biz.tradeName)}
                        </td>
                      </tr>
                      ${contactRowsHtml}
                    </table>`
                  : ''
              }
            </td>
          </tr>
          <tr>
            <td style="padding:14px 24px;background-color:#f8fafc;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;text-align:center;line-height:1.5;">
              ${escapeHtml(footerMetaParts.join(' · '))}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    `${(biz.tradeName || effectiveStoreName).toUpperCase()} — Respuesta a tu consulta`,
    '',
    `¡Hola ${safeCustomerName}!`,
    `Respondieron tu consulta sobre: ${safeProductTitle}`,
    '',
    `Tu pregunta: ${safeQuestion}`,
    `Respuesta (${safeAnsweredBy}): ${safeAnswer}`,
    '',
    `Ver producto: ${productUrl}`,
    '',
    biz.whatsapp ? `WhatsApp: ${biz.whatsapp}` : '',
    biz.email ? `Email: ${biz.email}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return {
    subject,
    html,
    text,
    replyTo: validReplyTo,
    senderName: biz.tradeName || effectiveStoreName,
  };
}

async function sendViaConfiguredProvider(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  senderName?: string;
}): Promise<{
  ok: boolean;
  provider: EmailProvider;
  mode: 'live' | 'sandbox';
  messageId: string;
  error?: string;
}> {
  const { provider, fromAddress, replyTo: defaultReplyTo, resendKey, sendgridKey } =
    resolveEmailProvider();
  const effectiveReplyTo =
    params.replyTo && EMAIL_REGEX.test(params.replyTo)
      ? params.replyTo
      : defaultReplyTo && EMAIL_REGEX.test(defaultReplyTo)
      ? defaultReplyTo
      : undefined;

  if (provider === 'resend') {
    const apiKey = resendKey;
    const resendPayload: Record<string, unknown> = {
      from: fromAddress,
      to: [params.to],
      subject: params.subject,
      html: params.html,
      text: params.text,
    };
    if (effectiveReplyTo) {
      resendPayload.reply_to = effectiveReplyTo;
    }

    const response = await fetchWithTimeout('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(resendPayload),
    });

    const rawBody = await response.text().catch(() => '');
    let data: {
      id?: string;
      message?: string;
      name?: string;
      statusCode?: number;
      error?: { message?: string } | string;
    } = {};
    if (rawBody) {
      try {
        data = JSON.parse(rawBody);
      } catch {
        data = { message: rawBody };
      }
    }

    if (!response.ok) {
      const nestedError =
        typeof data?.error === 'string' ? data.error : data?.error?.message;
      const exactMessage =
        data?.message ||
        nestedError ||
        rawBody ||
        `Resend API error (${response.status})`;
      return {
        ok: false,
        provider: 'resend',
        mode: 'live',
        messageId: '',
        error: exactMessage,
      };
    }

    return {
      ok: true,
      provider: 'resend',
      mode: 'live',
      messageId: data.id || `resend-${Date.now()}`,
    };
  }

  if (provider === 'sendgrid') {
    const apiKey = sendgridKey;
    const fromEmailMatch = fromAddress.match(/<([^>]+)>/);
    const fromEmail = fromEmailMatch ? fromEmailMatch[1] : fromAddress;
    const fromName = fromEmailMatch
      ? fromAddress.replace(/<[^>]+>/, '').trim()
      : params.senderName || 'El Pirata CBA';

    const sgPayload: Record<string, unknown> = {
      personalizations: [
        {
          to: [{ email: params.to }],
          subject: params.subject,
        },
      ],
      from: {
        email: fromEmail,
        name: fromName || 'El Pirata CBA',
      },
      content: [
        { type: 'text/plain', value: params.text },
        { type: 'text/html', value: params.html },
      ],
    };

    if (effectiveReplyTo) {
      sgPayload.reply_to = {
        email: effectiveReplyTo,
        name: params.senderName || fromName || 'El Pirata CBA',
      };
    }

    const response = await fetchWithTimeout('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(sgPayload),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      return {
        ok: false,
        provider: 'sendgrid',
        mode: 'live',
        messageId: '',
        error: errorText || `SendGrid API error (${response.status})`,
      };
    }

    return {
      ok: true,
      provider: 'sendgrid',
      mode: 'live',
      messageId: response.headers.get('x-message-id') || `sg-${Date.now()}`,
    };
  }

  return {
    ok: true,
    provider: 'preview',
    mode: 'sandbox',
    messageId: `preview-${Date.now()}`,
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '6mb' }));

  app.post('/api/visual-search', async (req, res) => {
    try {
      const apiKey = (process.env.GEMINI_API_KEY || '').trim();
      if (!apiKey) {
        res.status(503).json({
          ok: false,
          error:
            'La búsqueda visual por foto requiere configurar GEMINI_API_KEY en el servidor.',
        });
        return;
      }

      const body = (req.body || {}) as {
        imageBase64?: string;
        mimeType?: string;
        catalog?: Array<{
          id: string;
          title: string;
          category: string;
          categoryLabel?: string;
        }>;
      };

      const rawBase64 = String(body.imageBase64 || '').trim();
      const cleanedBase64 = rawBase64.replace(/^data:[^;]+;base64,/, '');
      const mimeType = String(body.mimeType || 'image/jpeg').trim();

      if (!cleanedBase64 || !/^image\/(jpeg|jpg|png|webp|gif|heic|heif)$/i.test(mimeType)) {
        res.status(400).json({
          ok: false,
          error: 'Enviá una imagen válida (JPG, PNG o WebP) para analizar.',
        });
        return;
      }

      const catalogList = Array.isArray(body.catalog)
        ? body.catalog.slice(0, 60)
        : [];

      const catalogText = catalogList
        .map(
          (item) =>
            `- ID: ${item.id} | Categoría: ${item.category} (${item.categoryLabel || item.category}) | Título: ${item.title}`
        )
        .join('\n');

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const prompt = [
        'Analizá la foto enviada por un comprador de una tienda e-commerce en Argentina (El Pirata CBA).',
        'Identificá el producto principal visible en la foto y comparalo contra nuestro catálogo.',
        '',
        'Catálogo disponible:',
        catalogText || '(Sin artículos provistos)',
        '',
        'Devolvé un JSON estricto con:',
        '- detectedObject: nombre corto y claro en español del objeto visto en la foto (ej. "Auriculares inalámbricos", "Taladro eléctrico", "Cafetera espresso").',
        '- searchQuery: término breve (1 a 3 palabras en español) ideal para buscar este producto o similares en el catálogo.',
        '- suggestedCategory: el ID de categoría más cercano del catálogo (electronica, hogar, herramientas, iluminacion, moda, gaming, o "all" si no aplica).',
        '- matchedProductIds: lista ordenada (máximo 6 IDs) de los productos del catálogo que mejor coincidan visualmente o funcionalmente con la foto. Si ninguno coincide de forma directa, incluí los más cercanos por categoría.',
        '- confidence: "alta", "media" o "baja".',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
                data: cleanedBase64,
              },
            },
            { text: prompt },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedObject: {
                type: Type.STRING,
                description: 'Nombre corto del producto detectado en español.',
              },
              searchQuery: {
                type: Type.STRING,
                description: 'Consulta breve de búsqueda en español (1 a 3 palabras).',
              },
              suggestedCategory: {
                type: Type.STRING,
                description: 'ID de categoría sugerida o "all".',
              },
              matchedProductIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'IDs ordenados de productos coincidentes del catálogo.',
              },
              confidence: {
                type: Type.STRING,
                description: 'Nivel de confianza: alta, media o baja.',
              },
            },
            required: [
              'detectedObject',
              'searchQuery',
              'suggestedCategory',
              'matchedProductIds',
              'confidence',
            ],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        detectedObject?: string;
        searchQuery?: string;
        suggestedCategory?: string;
        matchedProductIds?: string[];
        confidence?: string;
      };

      res.json({
        ok: true,
        detectedObject: String(parsed.detectedObject || 'Artículo detectado').trim(),
        searchQuery: String(parsed.searchQuery || parsed.detectedObject || '').trim(),
        suggestedCategory: String(parsed.suggestedCategory || 'all').trim(),
        matchedProductIds: Array.isArray(parsed.matchedProductIds)
          ? parsed.matchedProductIds.map((id) => String(id))
          : [],
        confidence: String(parsed.confidence || 'media'),
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'No pudimos analizar la imagen en este momento.';
      res.status(502).json({
        ok: false,
        error: message,
      });
    }
  });

  app.post('/api/gemini/optimize-prompt', async (req, res) => {
    try {
      const apiKey = (process.env.GEMINI_API_KEY || '').trim();
      if (!apiKey) {
        res.status(503).json({
          ok: false,
          error:
            'La clave GEMINI_API_KEY no está configurada en el servidor. Configurala en Settings > Secrets para usar el Optimizador de Prompts.',
        });
        return;
      }

      const body = (req.body || {}) as {
        productTitle?: string;
        categoryLabel?: string;
        rawDescription?: string;
        targetAudience?: string;
        tone?: string;
        focusKeywords?: string;
        brandContext?: string;
      };

      const rawDescription = String(body.rawDescription || '').trim();
      const productTitle = String(body.productTitle || '').trim();
      const categoryLabel = String(body.categoryLabel || '').trim();
      const targetAudience = String(body.targetAudience || 'consumidor-final').trim();
      const tone = String(body.tone || 'persuasivo').trim();
      const focusKeywords = String(body.focusKeywords || '').trim();
      const brandContext = String(body.brandContext || 'El Pirata CBA').trim();

      if (!rawDescription || rawDescription.length < 8) {
        res.status(400).json({
          ok: false,
          error: 'Ingresá una descripción base de al menos 8 caracteres para optimizar.',
        });
        return;
      }

      const audienceLabelMap: Record<string, string> = {
        'consumidor-final': 'Consumidor final en Argentina (compra minorista online)',
        mayorista: 'Compradores mayoristas y revendedores en Argentina',
        'ecommerce-ml': 'Compradores de marketplace estilo Mercado Libre (comparación rápida y envío Full)',
      };
      const toneLabelMap: Record<string, string> = {
        persuasivo: 'Persuasivo orientado a conversión y beneficios claros',
        profesional: 'Profesional, claro y confiable',
        tecnico: 'Técnico detallado con énfasis en especificaciones y calidad',
        'cercano-ar': 'Cercano en español rioplatense/argentino ("vos", directo y amigable)',
      };

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction = [
        `Sos un especialista senior en SEO e-commerce y copywriting de conversión para "${brandContext}" (tienda online argentina con envíos a todo el país desde Córdoba).`,
        'Transformás borradores o descripciones simples de productos en contenido optimizado para buscadores (Google y buscadores internos de marketplace) y marketing digital.',
        'Escribí siempre en español natural de Argentina (claro, sin exageraciones falsas ni promesas médicas/legales inventadas).',
        'No inventes especificaciones técnicas numéricas que no surjan del borrador o título; si faltan datos, resaltá valor de uso, practicidad, garantía y experiencia de compra.',
        'Respetá las extensiones recomendadas: Título SEO entre 45 y 68 caracteres; Meta Descripción entre 130 y 158 caracteres.',
      ].join(' ');

      const userPrompt = [
        productTitle ? `Título actual del producto: ${productTitle}` : 'Título actual: (No especificado, sugerilo en seoTitle)',
        categoryLabel ? `Categoría: ${categoryLabel}` : '',
        `Público objetivo: ${audienceLabelMap[targetAudience] || targetAudience}`,
        `Tono deseado: ${toneLabelMap[tone] || tone}`,
        focusKeywords ? `Palabras clave foco sugeridas por el administrador: ${focusKeywords}` : '',
        '',
        'Descripción / borrador ingresado por el administrador:',
        rawDescription.slice(0, 4000),
      ]
        .filter(Boolean)
        .join('\n');

      const generateOptimized = async () =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: userPrompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                seoTitle: {
                  type: Type.STRING,
                  description: 'Título optimizado para SEO y ficha de producto (45 a 68 caracteres).',
                },
                metaDescription: {
                  type: Type.STRING,
                  description: 'Meta descripción SEO persuasiva de 130 a 158 caracteres.',
                },
                seoKeywords: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Lista de 6 a 10 palabras clave o frases long-tail relevantes para SEO.',
                },
                optimizedDescription: {
                  type: Type.STRING,
                  description: 'Descripción completa optimizada para SEO y conversión en e-commerce (2 a 3 párrafos bien estructurados).',
                },
                bulletHighlights: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Entre 4 y 6 beneficios o puntos clave de venta escaneables.',
                },
                adHeadline: {
                  type: Type.STRING,
                  description: 'Titular breve y de alto impacto para campaña publicitaria o banner.',
                },
                marketingHooks: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Exactamente 3 copys cortos para redes sociales, WhatsApp o anuncios.',
                },
                promptTemplateUsed: {
                  type: Type.STRING,
                  description: 'Prompt maestro reutilizable que resume el enfoque SEO y de marketing aplicado.',
                },
              },
              required: [
                'seoTitle',
                'metaDescription',
                'seoKeywords',
                'optimizedDescription',
                'bulletHighlights',
                'adHeadline',
                'marketingHooks',
                'promptTemplateUsed',
              ],
            },
          },
        });

      let response;
      let lastError: unknown = null;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          response = await generateOptimized();
          lastError = null;
          break;
        } catch (err) {
          lastError = err;
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 600));
          }
        }
      }

      if (!response) {
        throw lastError || new Error('No se obtuvo respuesta del modelo Gemini.');
      }

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        seoTitle?: string;
        metaDescription?: string;
        seoKeywords?: string[];
        optimizedDescription?: string;
        bulletHighlights?: string[];
        adHeadline?: string;
        marketingHooks?: string[];
        promptTemplateUsed?: string;
      };

      res.json({
        ok: true,
        result: {
          seoTitle: String(parsed.seoTitle || productTitle || '').trim(),
          metaDescription: String(parsed.metaDescription || '').trim(),
          seoKeywords: Array.isArray(parsed.seoKeywords)
            ? parsed.seoKeywords.map((k) => String(k).trim()).filter(Boolean)
            : [],
          optimizedDescription: String(parsed.optimizedDescription || '').trim(),
          bulletHighlights: Array.isArray(parsed.bulletHighlights)
            ? parsed.bulletHighlights.map((b) => String(b).trim()).filter(Boolean)
            : [],
          adHeadline: String(parsed.adHeadline || '').trim(),
          marketingHooks: Array.isArray(parsed.marketingHooks)
            ? parsed.marketingHooks.map((h) => String(h).trim()).filter(Boolean)
            : [],
          promptTemplateUsed: String(parsed.promptTemplateUsed || '').trim(),
        },
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'No pudimos optimizar la descripción con Gemini en este momento.';
      res.status(502).json({
        ok: false,
        error: message,
      });
    }
  });

  app.post('/api/gemini/product-seo', async (req, res) => {
    try {
      const apiKey = (process.env.GEMINI_API_KEY || '').trim();
      if (!apiKey) {
        res.status(503).json({
          ok: false,
          error:
            'La clave GEMINI_API_KEY no está configurada en el servidor. Configurala en Settings > Secrets para generar SEO con Gemini.',
        });
        return;
      }

      const body = (req.body || {}) as {
        title?: string;
        description?: string;
        categoryLabel?: string;
      };

      const title = String(body.title || '').trim();
      const description = String(body.description || '').trim();
      const categoryLabel = String(body.categoryLabel || '').trim();

      if (title.length < 2 && description.length < 2) {
        res.status(400).json({
          ok: false,
          error:
            'Completá al menos el nombre o una descripción breve del producto para generar el SEO.',
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction = [
        'Sos un especialista en SEO para e-commerce en Argentina (tienda online El Pirata CBA, envíos desde Córdoba a todo el país).',
        'A partir del título y descripción de un producto, generás únicamente una meta descripción persuasiva para buscadores y una lista curada de etiquetas/palabras clave SEO relevantes.',
        'Escribí en español rioplatense/argentino claro y natural, sin promesas falsas ni datos técnicos inventados.',
        'La metaDescription debe tener idealmente entre 130 y 160 caracteres (máximo absoluto 170) con un llamado a la acción natural.',
        'Las seoTags deben ser entre 6 y 12 términos de búsqueda concretos (sin símbolo #, sin duplicados, en minúsculas salvo siglas como USB, LED, ANC, 5G, CBA).',
      ].join(' ');

      const userPrompt = [
        title ? `Título del producto: ${title.slice(0, 220)}` : '',
        categoryLabel ? `Categoría: ${categoryLabel.slice(0, 120)}` : '',
        description
          ? `Descripción del producto:\n${description.slice(0, 4000)}`
          : 'Descripción: (No provista; basate en el título y categoría del producto)',
      ]
        .filter(Boolean)
        .join('\n');

      const generateSeo = async () =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: userPrompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                metaDescription: {
                  type: Type.STRING,
                  description:
                    'Meta descripción SEO atractiva para Google entre 130 y 160 caracteres.',
                },
                seoTags: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description:
                    'Lista de entre 6 y 12 etiquetas o palabras clave SEO relevantes para búsqueda en tienda y Google.',
                },
              },
              required: ['metaDescription', 'seoTags'],
            },
          },
        });

      let response;
      let lastError: unknown = null;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          response = await generateSeo();
          lastError = null;
          break;
        } catch (err) {
          lastError = err;
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 600));
          }
        }
      }

      if (!response) {
        throw lastError || new Error('No se obtuvo respuesta del modelo Gemini.');
      }

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        metaDescription?: string;
        seoTags?: string[];
      };

      const metaDescription = String(parsed.metaDescription || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 300);

      const seenTags = new Set<string>();
      const seoTags: string[] = [];
      if (Array.isArray(parsed.seoTags)) {
        for (const item of parsed.seoTags) {
          const cleanTag = String(item || '')
            .replace(/^#+/, '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 80);
          if (!cleanTag) continue;
          const key = cleanTag.toLowerCase();
          if (seenTags.has(key)) continue;
          seenTags.add(key);
          seoTags.push(cleanTag);
          if (seoTags.length >= 20) break;
        }
      }

      res.json({
        ok: true,
        result: {
          metaDescription,
          seoTags,
        },
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'No pudimos generar las metaetiquetas SEO con Gemini en este momento.';
      res.status(502).json({
        ok: false,
        error: message,
      });
    }
  });

  app.post('/api/gemini/recommendations', async (req, res) => {
    try {
      const apiKey = (process.env.GEMINI_API_KEY || '').trim();
      if (!apiKey) {
        res.status(503).json({
          ok: false,
          error:
            'La clave GEMINI_API_KEY no está configurada en el servidor. Configurala en Settings > Secrets para generar recomendaciones con Gemini.',
        });
        return;
      }

      const body = (req.body || {}) as {
        viewedProductIds?: unknown;
        recentSearches?: unknown;
        catalog?: unknown;
      };

      const viewedProductIds = Array.isArray(body.viewedProductIds)
        ? Array.from(
            new Set(
              body.viewedProductIds
                .map((id) => String(id ?? '').trim().slice(0, 64))
                .filter(Boolean)
            )
          ).slice(0, 24)
        : [];

      if (viewedProductIds.length === 0) {
        res.status(400).json({
          ok: false,
          error:
            'Enviá al menos un ID de producto visto en el historial para generar recomendaciones.',
        });
        return;
      }

      interface CatalogInputItem {
        id: string;
        title: string;
        category: string;
        categoryLabel: string;
        price: number;
      }

      const rawCatalog = Array.isArray(body.catalog) ? body.catalog : [];
      const catalog: CatalogInputItem[] = [];
      const seenCatalogIds = new Set<string>();

      for (const raw of rawCatalog) {
        if (!raw || typeof raw !== 'object') continue;
        const record = raw as Record<string, unknown>;
        const id = String(record.id ?? '').trim().slice(0, 64);
        const title = String(record.title ?? '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 160);
        if (!id || !title || seenCatalogIds.has(id)) continue;
        seenCatalogIds.add(id);
        catalog.push({
          id,
          title,
          category: String(record.category ?? '').trim().slice(0, 60),
          categoryLabel: String(record.categoryLabel ?? record.category ?? '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 80),
          price: Number.isFinite(Number(record.price)) ? Number(record.price) : 0,
        });
        if (catalog.length >= 80) break;
      }

      if (catalog.length === 0) {
        res.status(400).json({
          ok: false,
          error: 'Enviá el catálogo de productos disponibles para recomendar.',
        });
        return;
      }

      const recentSearches = Array.isArray(body.recentSearches)
        ? body.recentSearches
            .map((term) => String(term ?? '').replace(/\s+/g, ' ').trim().slice(0, 80))
            .filter(Boolean)
            .slice(0, 6)
        : [];

      const catalogById = new Map(catalog.map((item) => [item.id, item]));
      const viewedIdSet = new Set(viewedProductIds);
      const unviewedCount = catalog.filter((item) => !viewedIdSet.has(item.id)).length;

      const viewedHistoryLines = viewedProductIds.map((id, index) => {
        const match = catalogById.get(id);
        if (!match) return `${index + 1}. ID: ${id}`;
        return `${index + 1}. ID: ${match.id} | Categoría: ${
          match.categoryLabel || match.category || 'General'
        } | Precio: ${formatARS(match.price)} | Título: ${match.title}`;
      });

      const candidateCatalog =
        unviewedCount >= 3
          ? catalog.filter((item) => !viewedIdSet.has(item.id))
          : catalog;

      const candidateLines = candidateCatalog.map(
        (item) =>
          `- ID: ${item.id} | Categoría: ${
            item.categoryLabel || item.category || 'General'
          } | Precio: ${formatARS(item.price)} | Título: ${item.title}`
      );

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction = [
        'Actúa como un sistema de recomendación para un e-commerce argentino (El Pirata CBA).',
        'Basado en el historial de navegación del usuario, que incluye los IDs de los productos vistos, generá una lista de exactamente tres productos sugeridos que sean complementarios o similares.',
        'Devolvé la respuesta estrictamente en formato JSON siguiendo el esquema requerido.',
        'Reglas obligatorias: usá únicamente IDs exactos de la lista de productos candidatos provista, sin repetir IDs ni inventar códigos nuevos.',
        'Cada motivo ("reason") debe ser claro, útil y escrito en español de Argentina (máximo 90 caracteres).',
      ].join(' ');

      const userPrompt = [
        'Historial de navegación del usuario (del más reciente al más antiguo):',
        viewedHistoryLines.join('\n'),
        recentSearches.length > 0
          ? `\nBúsquedas recientes del usuario: ${recentSearches.join(', ')}`
          : '',
        '\nProductos disponibles en el catálogo para recomendar (elegí exactamente 3 IDs distintos):',
        candidateLines.join('\n'),
      ]
        .filter(Boolean)
        .join('\n');

      const generateRecommendations = async () =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: userPrompt,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                recommendations: {
                  type: Type.ARRAY,
                  description:
                    'Lista exacta de tres productos sugeridos complementarios o similares.',
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      productId: {
                        type: Type.STRING,
                        description:
                          'ID exacto de un producto presente en el catálogo disponible.',
                      },
                      relationType: {
                        type: Type.STRING,
                        description:
                          'Tipo de relación con el historial: "complementario" o "similar".',
                      },
                      reason: {
                        type: Type.STRING,
                        description:
                          'Motivo breve en español argentino (máximo 90 caracteres).',
                      },
                    },
                    required: ['productId', 'relationType', 'reason'],
                  },
                },
              },
              required: ['recommendations'],
            },
          },
        });

      let response;
      let lastError: unknown = null;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          response = await generateRecommendations();
          lastError = null;
          break;
        } catch (err) {
          lastError = err;
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 600));
          }
        }
      }

      if (!response) {
        throw lastError || new Error('No se obtuvo respuesta del modelo Gemini.');
      }

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        recommendations?: Array<{
          productId?: string;
          relationType?: string;
          reason?: string;
        }>;
      };

      const candidateIdSet = new Set(candidateCatalog.map((c) => c.id));
      const pickedIds = new Set<string>();
      const validRecommendations: Array<{
        productId: string;
        relationType: 'complementario' | 'similar';
        reason: string;
      }> = [];

      if (Array.isArray(parsed.recommendations)) {
        for (const rec of parsed.recommendations) {
          const productId = String(rec?.productId ?? '').trim();
          if (!productId || !candidateIdSet.has(productId) || pickedIds.has(productId)) {
            continue;
          }
          pickedIds.add(productId);
          const rawRelation = String(rec?.relationType ?? '')
            .trim()
            .toLowerCase();
          const relationType: 'complementario' | 'similar' =
            rawRelation.includes('complement') ? 'complementario' : 'similar';
          const reason = String(rec?.reason ?? '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 120);

          validRecommendations.push({
            productId,
            relationType,
            reason:
              reason ||
              (relationType === 'complementario'
                ? 'Complementa los artículos que estuviste viendo'
                : 'Similar a tu historial reciente'),
          });

          if (validRecommendations.length >= 3) break;
        }
      }

      if (validRecommendations.length === 0) {
        res.status(502).json({
          ok: false,
          error:
            'El modelo no devolvió IDs válidos del catálogo. Reintentá nuevamente.',
        });
        return;
      }

      res.setHeader('Cache-Control', 'no-store');
      res.json({
        ok: true,
        recommendations: validRecommendations,
        viewedProductIds,
        model: 'gemini-4-hydrogen',
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'No pudimos generar recomendaciones de productos con Gemini en este momento.';
      res.status(502).json({
        ok: false,
        error: message,
      });
    }
  });

  app.get('/api/email/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getEmailServiceStatusPayload());
  });

  app.post('/api/email/verify', async (req, res) => {
    try {
      const body = (req.body || {}) as {
        provider?: 'resend' | 'sendgrid';
        apiKey?: string;
      };
      const targetProvider: 'resend' | 'sendgrid' =
        body.provider === 'sendgrid' ? 'sendgrid' : 'resend';
      const enteredKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
      const effectiveKey =
        enteredKey ||
        (targetProvider === 'resend'
          ? runtimeEmailConfig.resendApiKey
          : runtimeEmailConfig.sendgridApiKey);

      const check = await verifyEmailProviderConnection({
        provider: targetProvider,
        apiKey: effectiveKey,
      });

      if (!check.ok) {
        res.status(400).json(check);
        return;
      }

      runtimeEmailConfig.lastVerifiedAt = new Date().toISOString();
      runtimeEmailConfig.lastVerifiedDetail = check.detail || '';
      res.json(check);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Error interno al verificar la conectividad del proveedor de email.',
      });
    }
  });

  app.post('/api/email/config', async (req, res) => {
    try {
      const body = (req.body || {}) as {
        providerPreference?: EmailProviderPreference;
        resendApiKey?: string;
        sendgridApiKey?: string;
        fromAddress?: string;
        replyTo?: string;
        verifyBeforeSave?: boolean;
        clearProvider?: 'resend' | 'sendgrid' | 'all';
      };

      if (body.clearProvider === 'all') {
        runtimeEmailConfig.resendApiKey = '';
        runtimeEmailConfig.sendgridApiKey = '';
        runtimeEmailConfig.providerPreference = 'auto';
        runtimeEmailConfig.fromAddress = '';
        runtimeEmailConfig.replyTo = '';
        runtimeEmailConfig.lastVerifiedAt = '';
        runtimeEmailConfig.lastVerifiedDetail = '';
        res.json({
          ok: true,
          ...getEmailServiceStatusPayload(),
        });
        return;
      }

      if (body.clearProvider === 'resend') {
        runtimeEmailConfig.resendApiKey = '';
        if (runtimeEmailConfig.providerPreference === 'resend') {
          runtimeEmailConfig.providerPreference = 'auto';
        }
        res.json({ ok: true, ...getEmailServiceStatusPayload() });
        return;
      }

      if (body.clearProvider === 'sendgrid') {
        runtimeEmailConfig.sendgridApiKey = '';
        if (runtimeEmailConfig.providerPreference === 'sendgrid') {
          runtimeEmailConfig.providerPreference = 'auto';
        }
        res.json({ ok: true, ...getEmailServiceStatusPayload() });
        return;
      }

      const nextPreference: EmailProviderPreference =
        body.providerPreference === 'resend' ||
        body.providerPreference === 'sendgrid' ||
        body.providerPreference === 'auto'
          ? body.providerPreference
          : runtimeEmailConfig.providerPreference;

      const nextResendKey =
        typeof body.resendApiKey === 'string' && body.resendApiKey.trim()
          ? body.resendApiKey.trim()
          : runtimeEmailConfig.resendApiKey;
      const nextSendgridKey =
        typeof body.sendgridApiKey === 'string' && body.sendgridApiKey.trim()
          ? body.sendgridApiKey.trim()
          : runtimeEmailConfig.sendgridApiKey;

      const nextFromAddress =
        typeof body.fromAddress === 'string'
          ? body.fromAddress.trim()
          : runtimeEmailConfig.fromAddress;
      const nextReplyTo =
        typeof body.replyTo === 'string'
          ? body.replyTo.trim()
          : runtimeEmailConfig.replyTo;

      let verifiedDetail = runtimeEmailConfig.lastVerifiedDetail;
      let verifiedAt = runtimeEmailConfig.lastVerifiedAt;

      if (body.verifyBeforeSave !== false) {
        const providersToValidate: ('resend' | 'sendgrid')[] = [];
        if (nextPreference === 'resend') {
          providersToValidate.push('resend');
        } else if (nextPreference === 'sendgrid') {
          providersToValidate.push('sendgrid');
        } else {
          if (typeof body.resendApiKey === 'string' && body.resendApiKey.trim()) {
            providersToValidate.push('resend');
          }
          if (typeof body.sendgridApiKey === 'string' && body.sendgridApiKey.trim()) {
            providersToValidate.push('sendgrid');
          }
          if (providersToValidate.length === 0) {
            if (nextResendKey) providersToValidate.push('resend');
            else if (nextSendgridKey) providersToValidate.push('sendgrid');
          }
        }

        if (providersToValidate.length === 0) {
          res.status(400).json({
            ok: false,
            error:
              'Ingresá una API Key de Resend o SendGrid antes de validar y guardar.',
          });
          return;
        }

        const details: string[] = [];
        for (const p of providersToValidate) {
          const check = await verifyEmailProviderConnection({
            provider: p,
            apiKey: p === 'resend' ? nextResendKey : nextSendgridKey,
          });
          if (!check.ok) {
            res.status(400).json({
              ok: false,
              provider: p,
              error: check.error || `No se pudo validar ${p}.`,
            });
            return;
          }
          if (check.detail) details.push(check.detail);
        }
        verifiedAt = new Date().toISOString();
        verifiedDetail = details.join(' | ');
      }

      runtimeEmailConfig.providerPreference = nextPreference;
      runtimeEmailConfig.resendApiKey = nextResendKey;
      runtimeEmailConfig.sendgridApiKey = nextSendgridKey;
      runtimeEmailConfig.fromAddress = nextFromAddress;
      runtimeEmailConfig.replyTo = nextReplyTo;
      runtimeEmailConfig.lastVerifiedAt = verifiedAt;
      runtimeEmailConfig.lastVerifiedDetail = verifiedDetail;

      res.json({
        ok: true,
        ...getEmailServiceStatusPayload(),
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'No se pudo aplicar la configuración de email en el servidor.',
      });
    }
  });

  app.post('/api/email/order-status', async (req, res) => {
    try {
      const body = (req.body || {}) as {
        to?: string;
        order?: OrderPayload;
        newStatus?: string;
        previousStatus?: string;
        customTemplate?: CustomEmailTemplatePayload;
        storeName?: string;
        businessInfo?: BusinessInfoPayload;
      };

      const to = String(body.to || body.order?.customerEmail || '').trim();
      if (!to || !EMAIL_REGEX.test(to)) {
        res.status(400).json({
          ok: false,
          error: 'Se requiere un correo electrónico de destino válido.',
        });
        return;
      }

      if (!body.order || !body.order.id) {
        res.status(400).json({
          ok: false,
          error: 'Faltan los datos del pedido para enviar la notificación.',
        });
        return;
      }

      const newStatus = String(body.newStatus || body.order.status || 'Pendiente');
      const appBaseUrl =
        (process.env.APP_URL || '').trim() ||
        `${req.protocol}://${req.get('host') || `localhost:${port}`}`;

      const rendered = buildOrderStatusEmail({
        order: body.order,
        newStatus,
        previousStatus: body.previousStatus,
        appBaseUrl,
        customTemplate: body.customTemplate,
        storeName: body.storeName,
        businessInfo: body.businessInfo,
      });

      const result = await sendViaConfiguredProvider({
        to,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
        replyTo: rendered.replyTo,
        senderName: rendered.senderName,
      });

      const sentAt = new Date().toISOString();

      if (!result.ok) {
        res.status(502).json({
          ok: false,
          provider: result.provider,
          mode: result.mode,
          to,
          subject: rendered.subject,
          sentAt,
          error: result.error || 'No se pudo enviar el correo desde el proveedor configurado.',
        });
        return;
      }

      res.json({
        ok: true,
        provider: result.provider,
        mode: result.mode,
        messageId: result.messageId,
        to,
        subject: rendered.subject,
        sentAt,
        htmlPreview: rendered.html,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Error interno al procesar el envío de correo.',
      });
    }
  });

  app.post('/api/email/test', async (req, res) => {
    try {
      const body = (req.body || {}) as {
        to?: string;
        order?: OrderPayload;
        statusOverride?: string;
        customTemplate?: CustomEmailTemplatePayload;
        storeName?: string;
        businessInfo?: BusinessInfoPayload;
      };

      const to = String(body.to || '').trim();
      if (!to || !EMAIL_REGEX.test(to)) {
        res.status(400).json({
          ok: false,
          error: 'Ingresá un correo válido para enviar la prueba.',
        });
        return;
      }

      const sampleOrder: OrderPayload = body.order?.id
        ? body.order
        : {
            id: 'PIR-DEMO',
            total: 49900,
            status: 'Enviado',
            trackingNumber: 'CBA-PRUEBA01',
            shippingAddress: {
              fullName: 'Cliente El Pirata CBA',
              street: 'Av. Colón 1450',
              city: 'Córdoba',
              postalCode: '5000',
              state: 'Córdoba',
            },
            items: [
              {
                product: {
                  id: 'PIR-1003',
                  title: 'Reflector LED Solar Exterior 200W',
                  price: 49900,
                },
                quantity: 1,
              },
            ],
          };

      const appBaseUrl =
        (process.env.APP_URL || '').trim() ||
        `${req.protocol}://${req.get('host') || `localhost:${port}`}`;

      const effectiveStatus = String(body.statusOverride || sampleOrder.status || 'Enviado');

      const rendered = buildOrderStatusEmail({
        order: sampleOrder,
        newStatus: effectiveStatus,
        previousStatus: 'Pendiente',
        appBaseUrl,
        customTemplate: body.customTemplate,
        storeName: body.storeName,
        businessInfo: body.businessInfo,
      });

      const result = await sendViaConfiguredProvider({
        to,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
        replyTo: rendered.replyTo,
        senderName: rendered.senderName,
      });

      const sentAt = new Date().toISOString();
      if (!result.ok) {
        res.status(502).json({
          ok: false,
          provider: result.provider,
          mode: result.mode,
          to,
          subject: rendered.subject,
          sentAt,
          error: result.error,
        });
        return;
      }

      res.json({
        ok: true,
        provider: result.provider,
        mode: result.mode,
        messageId: result.messageId,
        to,
        subject: rendered.subject,
        sentAt,
        htmlPreview: rendered.html,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Error interno al enviar el correo de prueba.',
      });
    }
  });

  app.post('/api/email/question-answered', async (req, res) => {
    try {
      const body = (req.body || {}) as {
        to?: string;
        customerName?: string;
        productId?: string;
        productTitle?: string;
        question?: string;
        answer?: string;
        answeredByName?: string;
        storeName?: string;
        businessInfo?: BusinessInfoPayload;
      };

      const to = String(body.to || '').trim();
      if (!to || !EMAIL_REGEX.test(to)) {
        res.status(400).json({
          ok: false,
          error: 'Se requiere un correo electrónico válido para notificar al comprador.',
        });
        return;
      }

      const productId = String(body.productId || '').trim();
      const productTitle = String(body.productTitle || '').trim();
      const question = String(body.question || '').trim();
      const answer = String(body.answer || '').trim();

      if (!productId || !productTitle || !question || !answer) {
        res.status(400).json({
          ok: false,
          error: 'Faltan datos del producto, la consulta o la respuesta para enviar el correo.',
        });
        return;
      }

      const appBaseUrl =
        (process.env.APP_URL || '').trim() ||
        `${req.protocol}://${req.get('host') || `localhost:${port}`}`;

      const rendered = buildQuestionAnsweredEmail({
        customerName: body.customerName,
        productId,
        productTitle,
        question,
        answer,
        answeredByName: body.answeredByName,
        appBaseUrl,
        storeName: body.storeName,
        businessInfo: body.businessInfo,
      });

      const result = await sendViaConfiguredProvider({
        to,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
        replyTo: rendered.replyTo,
        senderName: rendered.senderName,
      });

      const sentAt = new Date().toISOString();

      if (!result.ok) {
        res.status(502).json({
          ok: false,
          provider: result.provider,
          mode: result.mode,
          to,
          subject: rendered.subject,
          sentAt,
          error:
            result.error ||
            'No se pudo enviar el aviso de respuesta desde el proveedor configurado.',
        });
        return;
      }

      res.json({
        ok: true,
        provider: result.provider,
        mode: result.mode,
        messageId: result.messageId,
        to,
        subject: rendered.subject,
        sentAt,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Error interno al enviar la notificación de respuesta.',
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Mercado Pago Checkout Pro & Payment Verification Endpoints
  // ---------------------------------------------------------------------------
  let runtimeMpAccessToken = (process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();
  let runtimeMpAccount: {
    nickname?: string;
    email?: string;
    siteId?: string;
  } | null = null;

  type MappedPaymentStatus =
    | 'Pendiente'
    | 'Abonado'
    | 'En revisión'
    | 'Rechazado'
    | 'Reembolsado';

  const verifiedOrderPayments = new Map<
    string,
    {
      orderId: string;
      mpPaymentId: string;
      mpStatus: string;
      paymentStatus: MappedPaymentStatus;
      detail?: string;
      updatedAt: string;
    }
  >();

  const resolveMpAccessToken = (): string =>
    (runtimeMpAccessToken || process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();

  const mapMpStatus = (mpStatus: string): MappedPaymentStatus => {
    const normalized = String(mpStatus || '').trim().toLowerCase();
    if (normalized === 'approved') return 'Abonado';
    if (normalized === 'in_process' || normalized === 'authorized') return 'En revisión';
    if (normalized === 'pending' || normalized === 'in_mediation') return 'Pendiente';
    if (normalized === 'rejected' || normalized === 'cancelled') return 'Rechazado';
    if (normalized === 'refunded' || normalized === 'charged_back') return 'Reembolsado';
    return 'Pendiente';
  };

  app.get('/api/payments/status', (_req, res) => {
    const token = resolveMpAccessToken();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      configured: Boolean(token),
      provider: token ? 'mercadopago' : 'manual',
      account: runtimeMpAccount,
    });
  });

  app.post('/api/payments/config', async (req, res) => {
    try {
      const body = (req.body || {}) as {
        accessToken?: string;
        clear?: boolean;
      };

      if (body.clear) {
        runtimeMpAccessToken = '';
        runtimeMpAccount = null;
        res.json({
          ok: true,
          configured: Boolean((process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim()),
          provider: (process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim()
            ? 'mercadopago'
            : 'manual',
          account: null,
        });
        return;
      }

      const candidateToken = String(body.accessToken || '').trim();
      if (!candidateToken || candidateToken.length < 15) {
        res.status(400).json({
          ok: false,
          error:
            'Ingresá un Access Token válido de Mercado Pago (TEST-... o APP_USR-...).',
        });
        return;
      }

      const verifyRes = await fetchWithTimeout('https://api.mercadopago.com/users/me', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${candidateToken}`,
          'Content-Type': 'application/json',
        },
      });

      const verifyText = await verifyRes.text().catch(() => '');
      let verifyJson: {
        nickname?: string;
        email?: string;
        site_id?: string;
        message?: string;
        error?: string;
      } = {};
      if (verifyText) {
        try {
          verifyJson = JSON.parse(verifyText);
        } catch {
          verifyJson = { message: verifyText };
        }
      }

      if (!verifyRes.ok) {
        res.status(400).json({
          ok: false,
          error:
            verifyJson.message ||
            verifyJson.error ||
            `Mercado Pago rechazó el Access Token (HTTP ${verifyRes.status}).`,
        });
        return;
      }

      runtimeMpAccessToken = candidateToken;
      runtimeMpAccount = {
        nickname: verifyJson.nickname,
        email: verifyJson.email,
        siteId: verifyJson.site_id,
      };

      res.json({
        ok: true,
        configured: true,
        provider: 'mercadopago',
        account: runtimeMpAccount,
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'No pudimos verificar el Access Token contra Mercado Pago.',
      });
    }
  });

  app.post('/api/payments/create-preference', async (req, res) => {
    try {
      const body = (req.body || {}) as {
        orderId?: string;
        items?: { title?: string; quantity?: number; unitPrice?: number }[];
        shippingCost?: number;
        payerName?: string;
        payerEmail?: string;
        backUrl?: string;
      };

      const orderId = String(body.orderId || '').trim();
      if (!orderId) {
        res.status(400).json({
          ok: false,
          error: 'Se requiere orderId para generar la preferencia de pago.',
        });
        return;
      }

      const token = resolveMpAccessToken();
      if (!token) {
        res.json({
          ok: true,
          mode: 'manual',
          preferenceId: null,
          initPoint: null,
          reason:
            'Mercado Pago no tiene Access Token configurado. El pedido se registró para cobro y confirmación manual.',
        });
        return;
      }

      const appBaseUrl =
        String(body.backUrl || '').trim() ||
        (process.env.APP_URL || '').trim() ||
        `${req.protocol}://${req.get('host') || `localhost:${port}`}`;

      const mpItems = (Array.isArray(body.items) ? body.items : [])
        .filter((it) => Number(it.unitPrice) > 0 && Number(it.quantity) > 0)
        .slice(0, 50)
        .map((it, idx) => ({
          id: `item-${idx + 1}`,
          title: String(it.title || 'Producto El Pirata CBA').slice(0, 200),
          quantity: Math.max(1, Math.round(Number(it.quantity) || 1)),
          currency_id: 'ARS',
          unit_price: Number(it.unitPrice),
        }));

      if (mpItems.length === 0) {
        res.status(400).json({
          ok: false,
          error: 'El pedido no tiene artículos con importe válido para cobrar.',
        });
        return;
      }

      const shippingCost = Math.max(0, Number(body.shippingCost) || 0);
      const prefPayload: Record<string, unknown> = {
        items: mpItems,
        external_reference: orderId,
        statement_descriptor: 'EL PIRATA CBA',
        back_urls: {
          success: `${appBaseUrl}/?view=orders&orderId=${encodeURIComponent(orderId)}&mp=success`,
          pending: `${appBaseUrl}/?view=orders&orderId=${encodeURIComponent(orderId)}&mp=pending`,
          failure: `${appBaseUrl}/?view=orders&orderId=${encodeURIComponent(orderId)}&mp=failure`,
        },
        auto_return: 'approved',
        notification_url: `${appBaseUrl}/api/payments/mercadopago/webhook`,
      };

      if (shippingCost > 0) {
        prefPayload.shipments = {
          cost: shippingCost,
          mode: 'not_specified',
        };
      }

      if (body.payerEmail || body.payerName) {
        prefPayload.payer = {
          ...(body.payerName ? { name: String(body.payerName).slice(0, 120) } : {}),
          ...(body.payerEmail && EMAIL_REGEX.test(String(body.payerEmail).trim())
            ? { email: String(body.payerEmail).trim() }
            : {}),
        };
      }

      const mpRes = await fetchWithTimeout('https://api.mercadopago.com/checkout/preferences', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(prefPayload),
      });

      const rawText = await mpRes.text().catch(() => '');
      let mpData: {
        id?: string;
        init_point?: string;
        sandbox_init_point?: string;
        message?: string;
        error?: string;
      } = {};
      if (rawText) {
        try {
          mpData = JSON.parse(rawText);
        } catch {
          mpData = { message: rawText };
        }
      }

      if (!mpRes.ok || !mpData.id) {
        res.status(502).json({
          ok: false,
          error:
            mpData.message ||
            mpData.error ||
            `Mercado Pago rechazó crear la preferencia (HTTP ${mpRes.status}).`,
        });
        return;
      }

      res.json({
        ok: true,
        mode: 'live',
        preferenceId: mpData.id,
        initPoint: mpData.init_point || mpData.sandbox_init_point || null,
        sandboxInitPoint: mpData.sandbox_init_point || null,
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'No se pudo generar la preferencia de Mercado Pago.',
      });
    }
  });

  app.post('/api/payments/mercadopago/webhook', async (req, res) => {
    try {
      const body = (req.body || {}) as {
        type?: string;
        topic?: string;
        data?: { id?: string | number };
      };
      const topic = String(body.type || body.topic || req.query.type || req.query.topic || '');
      const paymentId = String(
        body.data?.id || req.query['data.id'] || req.query.id || ''
      ).trim();

      const token = resolveMpAccessToken();
      if (topic === 'payment' && paymentId && token) {
        const payRes = await fetchWithTimeout(
          `https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          }
        );
        if (payRes.ok) {
          const payData = (await payRes.json()) as {
            id?: number | string;
            status?: string;
            status_detail?: string;
            external_reference?: string;
          };
          const orderId = String(payData.external_reference || '').trim();
          if (orderId) {
            verifiedOrderPayments.set(orderId, {
              orderId,
              mpPaymentId: String(payData.id || paymentId),
              mpStatus: String(payData.status || 'pending'),
              paymentStatus: mapMpStatus(String(payData.status || 'pending')),
              detail: payData.status_detail,
              updatedAt: new Date().toISOString(),
            });
          }
        }
      }

      res.status(200).json({ ok: true });
    } catch {
      res.status(200).json({ ok: true });
    }
  });

  app.get('/api/payments/order/:orderId', async (req, res) => {
    try {
      const orderId = String(req.params.orderId || '').trim();
      if (!orderId) {
        res.status(400).json({ ok: false, error: 'Falta orderId.' });
        return;
      }

      const cached = verifiedOrderPayments.get(orderId);
      if (cached && cached.paymentStatus === 'Abonado') {
        const updatedMs = Date.parse(cached.updatedAt);
        if (Number.isFinite(updatedMs) && Date.now() - updatedMs < PAYMENT_VERIFIED_TTL_MS) {
          res.json({ ok: true, found: true, mode: 'verified-cache', ...cached });
          return;
        }
      }
      const token = resolveMpAccessToken();

      if (token) {
        const searchRes = await fetchWithTimeout(
          `https://api.mercadopago.com/v1/payments/search?sort=date_created&criteria=desc&external_reference=${encodeURIComponent(
            orderId
          )}`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          }
        );

        if (searchRes.ok) {
          const searchJson = (await searchRes.json()) as {
            results?: Array<{
              id?: number | string;
              status?: string;
              status_detail?: string;
            }>;
          };
          const latest = searchJson.results?.[0];
          if (latest) {
            const mapped = {
              orderId,
              mpPaymentId: String(latest.id || ''),
              mpStatus: String(latest.status || 'pending'),
              paymentStatus: mapMpStatus(String(latest.status || 'pending')),
              detail: latest.status_detail,
              updatedAt: new Date().toISOString(),
            };
            verifiedOrderPayments.set(orderId, mapped);
            res.json({ ok: true, found: true, mode: 'live', ...mapped });
            return;
          }
        }
      }

      if (cached) {
        res.json({ ok: true, found: true, mode: 'webhook-cache', ...cached });
        return;
      }

      res.json({
        ok: true,
        found: false,
        mode: token ? 'live' : 'manual',
        orderId,
        paymentStatus: 'Pendiente',
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'No pudimos consultar el estado del pago.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        etag: true,
        setHeaders(res, filePath) {
          const normalized = filePath.replace(/\\/g, '/');
          if (normalized.includes('/assets/')) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (
            normalized.endsWith('/index.html') ||
            normalized.endsWith('/sw.js') ||
            normalized.endsWith('/registerSW.js') ||
            normalized.endsWith('/manifest.webmanifest')
          ) {
            res.setHeader('Cache-Control', 'no-cache');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=3600');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`El Pirata CBA server running on http://0.0.0.0:${port}`);
  });
}

void startServer();
