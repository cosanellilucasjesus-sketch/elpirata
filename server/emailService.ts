export type EmailProvider = 'resend' | 'sendgrid' | 'preview';
export type EmailProviderPreference = 'auto' | 'resend' | 'sendgrid';

export interface OrderItemPayload {
  product: {
    id: string;
    title: string;
    price: number;
  };
  quantity: number;
}

export interface OrderPayload {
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

export interface CustomEmailTemplatePayload {
  enabled?: boolean;
  subject?: string;
  headline?: string;
  body?: string;
  ctaLabel?: string;
  accentColor?: string;
}

export interface BusinessInfoPayload {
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

export interface EmailHandlerResult {
  statusCode: number;
  body: Record<string, unknown>;
}

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const EXTERNAL_API_TIMEOUT_MS = 12000;

export const DEFAULT_EMAIL_BUSINESS_INFO: Required<BusinessInfoPayload> = {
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

export function normalizeBusinessInfoPayload(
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

function escapeHtml(input: unknown): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatARS(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `$ ${new Intl.NumberFormat('es-AR', {
    maximumFractionDigits: 0,
  }).format(safe)}`;
}

export function resolveSafeAppBaseUrl(params: {
  protocol?: string;
  host?: string;
  fallbackPort?: number;
}): string {
  const envUrl = (process.env.APP_URL || '').trim();
  if (envUrl && /^https?:\/\//i.test(envUrl)) {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch {
      // Fallback to host header
    }
  }
  const rawProto = String(params.protocol || 'https').toLowerCase();
  const proto = rawProto === 'http' ? 'http' : 'https';
  const rawHost = String(params.host || `localhost:${params.fallbackPort || 3000}`)
    .replace(/[^a-zA-Z0-9.:-]/g, '')
    .trim();
  const safeHost = rawHost || `localhost:${params.fallbackPort || 3000}`;
  return `${proto}://${safeHost}`;
}

export const runtimeEmailConfig: {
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

export function resolveEmailProvider(): {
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

export function getEmailServiceStatusPayload() {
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

export async function fetchWithTimeout(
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

export async function verifyEmailProviderConnection(params: {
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
      } catch {
        // Ignore parse error
      }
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

export function buildOrderStatusEmail(params: {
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
  const fullBizAddress =
    [biz.address, biz.cityProvince].filter(Boolean).join(' · ') || 'Córdoba, Argentina';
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

  const effectiveStoreName =
    String(storeName || biz.tradeName || 'EL PIRATA CBA').trim() || 'EL PIRATA CBA';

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

export function buildQuestionAnsweredEmail(params: {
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

export async function sendViaConfiguredProvider(params: {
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

function normalizeOrderPayload(raw: unknown): OrderPayload | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' || typeof obj.id === 'number' ? String(obj.id).trim() : '';
  if (!id) return null;

  const rawItems = Array.isArray(obj.items) ? obj.items : [];
  const items: OrderItemPayload[] = [];
  for (const entry of rawItems.slice(0, 60)) {
    if (!entry || typeof entry !== 'object') continue;
    const itemObj = entry as Record<string, unknown>;
    const rawProd =
      itemObj.product && typeof itemObj.product === 'object'
        ? (itemObj.product as Record<string, unknown>)
        : null;
    if (!rawProd) continue;
    items.push({
      product: {
        id: String(rawProd.id ?? ''),
        title: String(rawProd.title ?? 'Artículo'),
        price: Number.isFinite(Number(rawProd.price)) ? Number(rawProd.price) : 0,
      },
      quantity: Math.max(1, Math.round(Number(itemObj.quantity) || 1)),
    });
  }

  const rawAddr =
    obj.shippingAddress && typeof obj.shippingAddress === 'object'
      ? (obj.shippingAddress as Record<string, unknown>)
      : undefined;

  return {
    id,
    items,
    total: Number.isFinite(Number(obj.total)) ? Number(obj.total) : 0,
    shippingAddress: rawAddr
      ? {
          fullName: typeof rawAddr.fullName === 'string' ? rawAddr.fullName : undefined,
          street: typeof rawAddr.street === 'string' ? rawAddr.street : undefined,
          city: typeof rawAddr.city === 'string' ? rawAddr.city : undefined,
          postalCode: typeof rawAddr.postalCode === 'string' ? rawAddr.postalCode : undefined,
          state: typeof rawAddr.state === 'string' ? rawAddr.state : undefined,
        }
      : undefined,
    customerEmail: typeof obj.customerEmail === 'string' ? obj.customerEmail : undefined,
    customerPhone: typeof obj.customerPhone === 'string' ? obj.customerPhone : undefined,
    paymentMethod: typeof obj.paymentMethod === 'string' ? obj.paymentMethod : undefined,
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : undefined,
    status: typeof obj.status === 'string' && obj.status.trim() ? obj.status : 'Pendiente',
    trackingNumber: typeof obj.trackingNumber === 'string' ? obj.trackingNumber : undefined,
  };
}

export function handleEmailStatusRequest(): EmailHandlerResult {
  return {
    statusCode: 200,
    body: getEmailServiceStatusPayload(),
  };
}

export async function handleEmailVerifyRequest(rawBody: unknown): Promise<EmailHandlerResult> {
  try {
    const body =
      rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
        ? (rawBody as Record<string, unknown>)
        : {};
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
      return { statusCode: 400, body: check };
    }

    runtimeEmailConfig.lastVerifiedAt = new Date().toISOString();
    runtimeEmailConfig.lastVerifiedDetail = check.detail || '';
    return { statusCode: 200, body: check };
  } catch (err) {
    return {
      statusCode: 500,
      body: {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Error interno al verificar la conectividad del proveedor de email.',
      },
    };
  }
}

export async function handleEmailConfigRequest(rawBody: unknown): Promise<EmailHandlerResult> {
  try {
    const body =
      rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
        ? (rawBody as {
            providerPreference?: EmailProviderPreference;
            resendApiKey?: string;
            sendgridApiKey?: string;
            fromAddress?: string;
            replyTo?: string;
            verifyBeforeSave?: boolean;
            clearProvider?: 'resend' | 'sendgrid' | 'all';
          })
        : {};

    if (body.clearProvider === 'all') {
      runtimeEmailConfig.resendApiKey = '';
      runtimeEmailConfig.sendgridApiKey = '';
      runtimeEmailConfig.providerPreference = 'auto';
      runtimeEmailConfig.fromAddress = '';
      runtimeEmailConfig.replyTo = '';
      runtimeEmailConfig.lastVerifiedAt = '';
      runtimeEmailConfig.lastVerifiedDetail = '';
      return {
        statusCode: 200,
        body: { ok: true, ...getEmailServiceStatusPayload() },
      };
    }

    if (body.clearProvider === 'resend') {
      runtimeEmailConfig.resendApiKey = '';
      if (runtimeEmailConfig.providerPreference === 'resend') {
        runtimeEmailConfig.providerPreference = 'auto';
      }
      return {
        statusCode: 200,
        body: { ok: true, ...getEmailServiceStatusPayload() },
      };
    }

    if (body.clearProvider === 'sendgrid') {
      runtimeEmailConfig.sendgridApiKey = '';
      if (runtimeEmailConfig.providerPreference === 'sendgrid') {
        runtimeEmailConfig.providerPreference = 'auto';
      }
      return {
        statusCode: 200,
        body: { ok: true, ...getEmailServiceStatusPayload() },
      };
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
        return {
          statusCode: 400,
          body: {
            ok: false,
            error:
              'Ingresá una API Key de Resend o SendGrid antes de validar y guardar.',
          },
        };
      }

      const details: string[] = [];
      for (const p of providersToValidate) {
        const check = await verifyEmailProviderConnection({
          provider: p,
          apiKey: p === 'resend' ? nextResendKey : nextSendgridKey,
        });
        if (!check.ok) {
          return {
            statusCode: 400,
            body: {
              ok: false,
              provider: p,
              error: check.error || `No se pudo validar ${p}.`,
            },
          };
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

    return {
      statusCode: 200,
      body: {
        ok: true,
        ...getEmailServiceStatusPayload(),
      },
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'No se pudo aplicar la configuración de email en el servidor.',
      },
    };
  }
}

export async function handleEmailOrderStatusRequest(
  rawBody: unknown,
  appBaseUrl: string
): Promise<EmailHandlerResult> {
  try {
    const body =
      rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
        ? (rawBody as {
            to?: string;
            order?: unknown;
            newStatus?: string;
            previousStatus?: string;
            customTemplate?: CustomEmailTemplatePayload;
            storeName?: string;
            businessInfo?: BusinessInfoPayload;
          })
        : {};

    const normalizedOrder = normalizeOrderPayload(body.order);
    const to = String(body.to || normalizedOrder?.customerEmail || '').trim();
    if (!to || !EMAIL_REGEX.test(to)) {
      return {
        statusCode: 400,
        body: {
          ok: false,
          error: 'Se requiere un correo electrónico de destino válido.',
        },
      };
    }

    if (!normalizedOrder) {
      return {
        statusCode: 400,
        body: {
          ok: false,
          error: 'Faltan los datos del pedido para enviar la notificación.',
        },
      };
    }

    const newStatus = String(body.newStatus || normalizedOrder.status || 'Pendiente');
    const rendered = buildOrderStatusEmail({
      order: normalizedOrder,
      newStatus,
      previousStatus:
        typeof body.previousStatus === 'string' ? body.previousStatus : undefined,
      appBaseUrl,
      customTemplate: body.customTemplate,
      storeName: typeof body.storeName === 'string' ? body.storeName : undefined,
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
      return {
        statusCode: 502,
        body: {
          ok: false,
          provider: result.provider,
          mode: result.mode,
          to,
          subject: rendered.subject,
          sentAt,
          error:
            result.error ||
            'No se pudo enviar el correo desde el proveedor configurado.',
        },
      };
    }

    return {
      statusCode: 200,
      body: {
        ok: true,
        provider: result.provider,
        mode: result.mode,
        messageId: result.messageId,
        to,
        subject: rendered.subject,
        sentAt,
        htmlPreview: rendered.html,
      },
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Error interno al procesar el envío de correo.',
      },
    };
  }
}

export async function handleEmailTestRequest(
  rawBody: unknown,
  appBaseUrl: string
): Promise<EmailHandlerResult> {
  try {
    const body =
      rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
        ? (rawBody as {
            to?: string;
            order?: unknown;
            statusOverride?: string;
            customTemplate?: CustomEmailTemplatePayload;
            storeName?: string;
            businessInfo?: BusinessInfoPayload;
          })
        : {};

    const to = String(body.to || '').trim();
    if (!to || !EMAIL_REGEX.test(to)) {
      return {
        statusCode: 400,
        body: {
          ok: false,
          error: 'Ingresá un correo válido para enviar la prueba.',
        },
      };
    }

    const normalizedOrder = normalizeOrderPayload(body.order);
    const sampleOrder: OrderPayload = normalizedOrder || {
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

    const effectiveStatus = String(
      body.statusOverride || sampleOrder.status || 'Enviado'
    );

    const rendered = buildOrderStatusEmail({
      order: sampleOrder,
      newStatus: effectiveStatus,
      previousStatus: 'Pendiente',
      appBaseUrl,
      customTemplate: body.customTemplate,
      storeName: typeof body.storeName === 'string' ? body.storeName : undefined,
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
      return {
        statusCode: 502,
        body: {
          ok: false,
          provider: result.provider,
          mode: result.mode,
          to,
          subject: rendered.subject,
          sentAt,
          error: result.error,
        },
      };
    }

    return {
      statusCode: 200,
      body: {
        ok: true,
        provider: result.provider,
        mode: result.mode,
        messageId: result.messageId,
        to,
        subject: rendered.subject,
        sentAt,
        htmlPreview: rendered.html,
      },
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Error interno al enviar el correo de prueba.',
      },
    };
  }
}

export async function handleEmailQuestionAnsweredRequest(
  rawBody: unknown,
  appBaseUrl: string
): Promise<EmailHandlerResult> {
  try {
    const body =
      rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
        ? (rawBody as {
            to?: string;
            customerName?: string;
            productId?: string;
            productTitle?: string;
            question?: string;
            answer?: string;
            answeredByName?: string;
            storeName?: string;
            businessInfo?: BusinessInfoPayload;
          })
        : {};

    const to = String(body.to || '').trim();
    if (!to || !EMAIL_REGEX.test(to)) {
      return {
        statusCode: 400,
        body: {
          ok: false,
          error: 'Se requiere un correo electrónico válido para notificar al comprador.',
        },
      };
    }

    const productId = String(body.productId || '').trim();
    const productTitle = String(body.productTitle || '').trim();
    const question = String(body.question || '').trim();
    const answer = String(body.answer || '').trim();

    if (!productId || !productTitle || !question || !answer) {
      return {
        statusCode: 400,
        body: {
          ok: false,
          error:
            'Faltan datos del producto, la consulta o la respuesta para enviar el correo.',
        },
      };
    }

    const rendered = buildQuestionAnsweredEmail({
      customerName: typeof body.customerName === 'string' ? body.customerName : undefined,
      productId,
      productTitle,
      question,
      answer,
      answeredByName:
        typeof body.answeredByName === 'string' ? body.answeredByName : undefined,
      appBaseUrl,
      storeName: typeof body.storeName === 'string' ? body.storeName : undefined,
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
      return {
        statusCode: 502,
        body: {
          ok: false,
          provider: result.provider,
          mode: result.mode,
          to,
          subject: rendered.subject,
          sentAt,
          error:
            result.error ||
            'No se pudo enviar el aviso de respuesta desde el proveedor configurado.',
        },
      };
    }

    return {
      statusCode: 200,
      body: {
        ok: true,
        provider: result.provider,
        mode: result.mode,
        messageId: result.messageId,
        to,
        subject: rendered.subject,
        sentAt,
      },
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Error interno al enviar la notificación de respuesta.',
      },
    };
  }
}
