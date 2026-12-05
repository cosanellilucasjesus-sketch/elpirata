import { Order } from '../types';

export type OrderEmailTemplateStatus =
  | 'Pendiente'
  | 'En preparación'
  | 'Enviado'
  | 'Entregado'
  | 'Cancelado';

export interface OrderEmailTemplate {
  enabled: boolean;
  subject: string;
  headline: string;
  body: string;
  ctaLabel: string;
  accentColor: string;
}

export type OrderEmailTemplatesMap = Record<OrderEmailTemplateStatus, OrderEmailTemplate>;

export const ORDER_EMAIL_TEMPLATE_STATUSES: OrderEmailTemplateStatus[] = [
  'Pendiente',
  'En preparación',
  'Enviado',
  'Entregado',
  'Cancelado',
];

export interface EmailBusinessInfo {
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

export const DEFAULT_EMAIL_BUSINESS_INFO: Required<EmailBusinessInfo> = {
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

export interface EmailTemplateVariableMeta {
  key: string;
  token: string;
  label: string;
  example: string;
}

export const EMAIL_TEMPLATE_VARIABLES: EmailTemplateVariableMeta[] = [
  {
    key: 'cliente_nombre',
    token: '{{cliente_nombre}}',
    label: 'Nombre del cliente',
    example: 'Valentina Morales',
  },
  {
    key: 'cliente_telefono',
    token: '{{cliente_telefono}}',
    label: 'Teléfono del cliente',
    example: '+54 9 351 642-1190',
  },
  {
    key: 'cliente_email',
    token: '{{cliente_email}}',
    label: 'Email del cliente',
    example: 'valentina.morales@gmail.com',
  },
  {
    key: 'numero_pedido',
    token: '{{numero_pedido}}',
    label: 'Número de pedido',
    example: 'PIR-842910',
  },
  {
    key: 'estado_pedido',
    token: '{{estado_pedido}}',
    label: 'Estado actual',
    example: 'En preparación',
  },
  {
    key: 'estado_anterior',
    token: '{{estado_anterior}}',
    label: 'Estado anterior',
    example: 'Pendiente',
  },
  {
    key: 'codigo_seguimiento',
    token: '{{codigo_seguimiento}}',
    label: 'Código de seguimiento',
    example: 'CBA-98410234',
  },
  {
    key: 'total_pedido',
    token: '{{total_pedido}}',
    label: 'Total del pedido',
    example: '$ 1.119.800',
  },
  {
    key: 'direccion_entrega',
    token: '{{direccion_entrega}}',
    label: 'Dirección de entrega',
    example: 'Av. Colón 1480, Córdoba Capital, Córdoba, CP 5000',
  },
  {
    key: 'metodo_pago',
    token: '{{metodo_pago}}',
    label: 'Método de pago',
    example: 'Mercado Pago',
  },
  {
    key: 'fecha_pedido',
    token: '{{fecha_pedido}}',
    label: 'Fecha del pedido',
    example: 'Hoy · 14:22',
  },
  {
    key: 'lista_productos',
    token: '{{lista_productos}}',
    label: 'Resumen de productos',
    example: '1× Smartphone Pro, 1× Cargador GaN 65W',
  },
  {
    key: 'tienda_nombre',
    token: '{{tienda_nombre}}',
    label: 'Nombre de la tienda',
    example: 'EL PIRATA CBA',
  },
  {
    key: 'tienda_razon_social',
    token: '{{tienda_razon_social}}',
    label: 'Nombre comercial del negocio',
    example: 'El Pirata CBA · Importaciones & Marketplace',
  },
  {
    key: 'tienda_direccion',
    token: '{{tienda_direccion}}',
    label: 'Dirección del negocio',
    example: 'Av. Colón 1480 · Córdoba Capital, Córdoba (CP 5000)',
  },
  {
    key: 'tienda_telefono',
    token: '{{tienda_telefono}}',
    label: 'Teléfono del negocio',
    example: '+54 9 351 600-0000',
  },
  {
    key: 'tienda_whatsapp',
    token: '{{tienda_whatsapp}}',
    label: 'WhatsApp del negocio',
    example: '+54 9 351 600-0000',
  },
  {
    key: 'tienda_email',
    token: '{{tienda_email}}',
    label: 'Email de atención del negocio',
    example: 'contacto@elpiratacba.com',
  },
  {
    key: 'tienda_horarios',
    token: '{{tienda_horarios}}',
    label: 'Horarios de atención',
    example: 'Lun a Vie 9:00 a 18:30 · Sáb 9:30 a 13:30',
  },
  {
    key: 'tienda_retiro',
    token: '{{tienda_retiro}}',
    label: 'Nota de retiro en sucursal',
    example: 'Retiro sin cargo en sucursal / depósito central Córdoba.',
  },
  {
    key: 'tienda_instagram',
    token: '{{tienda_instagram}}',
    label: 'Instagram del negocio',
    example: '@elpiratacba',
  },
];

export const DEFAULT_ORDER_EMAIL_TEMPLATES: OrderEmailTemplatesMap = {
  Pendiente: {
    enabled: true,
    subject: 'Pedido #{{numero_pedido}} confirmado — {{tienda_nombre}}',
    headline: '¡Recibimos tu compra, {{cliente_nombre}}!',
    body: [
      'Hola {{cliente_nombre}}, confirmamos tu pedido #{{numero_pedido}} (seguimiento {{codigo_seguimiento}}) en estado {{estado_pedido}}.',
      '',
      'Datos registrados para tu entrega:',
      '• Destinatario: {{cliente_nombre}}',
      '• Dirección de entrega: {{direccion_entrega}}',
      '• Teléfono de contacto: {{cliente_telefono}}',
      '• Productos adquiridos: {{lista_productos}}',
      '• Total abonado: {{total_pedido}} ({{metodo_pago}})',
      '',
      'En breve nuestro equipo en Córdoba comenzará a preparar tu pedido.',
    ].join('\n'),
    ctaLabel: 'Ver seguimiento del pedido',
    accentColor: '#D97706',
  },
  'En preparación': {
    enabled: true,
    subject: 'Estamos preparando tu pedido #{{numero_pedido}} — {{tienda_nombre}}',
    headline: 'Tu pedido está en preparación',
    body: [
      'Hola {{cliente_nombre}}, nuestro depósito en Córdoba está embalando y verificando tu pedido #{{numero_pedido}} ({{lista_productos}}).',
      '',
      'Código de seguimiento asignado: {{codigo_seguimiento}}.',
      'Dirección de entrega: {{direccion_entrega}} · Teléfono de contacto: {{cliente_telefono}}.',
    ].join('\n'),
    ctaLabel: 'Seguir preparación del envío',
    accentColor: '#0284C7',
  },
  Enviado: {
    enabled: true,
    subject: '¡Tu pedido #{{numero_pedido}} ya está en camino! — {{tienda_nombre}}',
    headline: '¡Despachamos tu compra!',
    body: [
      'Hola {{cliente_nombre}}, tu pedido #{{numero_pedido}} ({{lista_productos}}) salió desde Córdoba y ya está en camino.',
      '',
      'Seguimiento del envío: {{codigo_seguimiento}}.',
      'Destino: {{direccion_entrega}} · Teléfono de contacto: {{cliente_telefono}}.',
    ].join('\n'),
    ctaLabel: 'Rastrear envío ahora',
    accentColor: '#4F46E5',
  },
  Entregado: {
    enabled: true,
    subject: 'Pedido #{{numero_pedido}} entregado — {{tienda_nombre}}',
    headline: '¡Tu compra fue entregada!',
    body: [
      'Hola {{cliente_nombre}}, registramos la entrega exitosa de tu pedido #{{numero_pedido}}.',
      '',
      'Gracias por confiar en {{tienda_nombre}}. Si necesitás asesoramiento postventa o factura, respondé este correo.',
    ].join('\n'),
    ctaLabel: 'Ver detalle de mi compra',
    accentColor: '#059669',
  },
  Cancelado: {
    enabled: true,
    subject: 'Actualización sobre tu pedido #{{numero_pedido}} — {{tienda_nombre}}',
    headline: 'Pedido cancelado',
    body: [
      'Hola {{cliente_nombre}}, te informamos que el pedido #{{numero_pedido}} pasó al estado Cancelado.',
      '',
      'Si realizaste un pago o tenés alguna consulta sobre el reintegro, respondé este correo para ayudarte.',
    ].join('\n'),
    ctaLabel: 'Consultar estado del pedido',
    accentColor: '#E11D48',
  },
};

export function normalizeOrderStatusForTemplate(status: string): OrderEmailTemplateStatus {
  const clean = String(status || '').trim();
  if (clean === 'Preparando envío' || clean === 'En preparación') {
    return 'En preparación';
  }
  if (clean === 'En camino' || clean === 'Enviado') {
    return 'Enviado';
  }
  if (clean === 'Entregado') return 'Entregado';
  if (clean === 'Cancelado') return 'Cancelado';
  return 'Pendiente';
}

export function cloneDefaultOrderEmailTemplates(): OrderEmailTemplatesMap {
  return {
    Pendiente: { ...DEFAULT_ORDER_EMAIL_TEMPLATES.Pendiente },
    'En preparación': { ...DEFAULT_ORDER_EMAIL_TEMPLATES['En preparación'] },
    Enviado: { ...DEFAULT_ORDER_EMAIL_TEMPLATES.Enviado },
    Entregado: { ...DEFAULT_ORDER_EMAIL_TEMPLATES.Entregado },
    Cancelado: { ...DEFAULT_ORDER_EMAIL_TEMPLATES.Cancelado },
  };
}

export function mergeOrderEmailTemplates(
  raw?: Partial<Record<string, Partial<OrderEmailTemplate>>> | null
): OrderEmailTemplatesMap {
  const base = cloneDefaultOrderEmailTemplates();
  if (!raw || typeof raw !== 'object') {
    return base;
  }

  for (const status of ORDER_EMAIL_TEMPLATE_STATUSES) {
    const incoming = raw[status];
    if (!incoming || typeof incoming !== 'object') continue;
    const def = base[status];
    base[status] = {
      enabled: typeof incoming.enabled === 'boolean' ? incoming.enabled : def.enabled,
      subject:
        typeof incoming.subject === 'string' && incoming.subject.trim()
          ? incoming.subject
          : def.subject,
      headline:
        typeof incoming.headline === 'string' && incoming.headline.trim()
          ? incoming.headline
          : def.headline,
      body:
        typeof incoming.body === 'string' && incoming.body.trim()
          ? incoming.body
          : def.body,
      ctaLabel:
        typeof incoming.ctaLabel === 'string' && incoming.ctaLabel.trim()
          ? incoming.ctaLabel
          : def.ctaLabel,
      accentColor:
        typeof incoming.accentColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(incoming.accentColor.trim())
          ? incoming.accentColor.trim()
          : def.accentColor,
    };
  }

  return base;
}

export function resolveOrderEmailTemplate(
  templatesMap: OrderEmailTemplatesMap | undefined | null,
  status: string
): OrderEmailTemplate {
  const normalized = normalizeOrderStatusForTemplate(status);
  if (templatesMap && templatesMap[normalized]) {
    return {
      ...DEFAULT_ORDER_EMAIL_TEMPLATES[normalized],
      ...templatesMap[normalized],
    };
  }
  return { ...DEFAULT_ORDER_EMAIL_TEMPLATES[normalized] };
}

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

export function normalizeBusinessInfoForEmail(
  raw?: EmailBusinessInfo | null
): Required<EmailBusinessInfo> {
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

function formatFullBusinessAddress(biz: Required<EmailBusinessInfo>): string {
  const parts = [biz.address, biz.cityProvince].filter(Boolean);
  return parts.join(' · ') || 'Córdoba, Argentina';
}

function buildWhatsappUrl(rawWhatsapp: string): string | null {
  const digits = String(rawWhatsapp || '').replace(/\D+/g, '');
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}`;
}

export interface ExtractedOrderPurchaseItem {
  id: string;
  title: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  lineText: string;
}

export interface ExtractedOrderPurchaseData {
  orderId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  fullAddress: string;
  items: ExtractedOrderPurchaseItem[];
  itemsSummary: string;
  totalAmount: number;
  totalFormatted: string;
  paymentMethod: string;
  trackingNumber: string;
  createdAt: string;
  normalizedStatus: OrderEmailTemplateStatus;
}

export function extractOrderPurchaseSummary(
  order: Order,
  statusOverride?: string
): ExtractedOrderPurchaseData {
  const customerName = order.shippingAddress?.fullName?.trim() || 'Cliente';
  const customerPhone = String(order.customerPhone || '').trim();
  const customerEmail = String(order.customerEmail || '').trim();
  const fullAddress = [
    order.shippingAddress?.street?.trim(),
    order.shippingAddress?.city?.trim(),
    order.shippingAddress?.state?.trim(),
    order.shippingAddress?.postalCode?.trim()
      ? `CP ${order.shippingAddress.postalCode.trim()}`
      : '',
  ]
    .filter(Boolean)
    .join(', ');

  const items: ExtractedOrderPurchaseItem[] = (order.items || []).map((entry, idx) => {
    const quantity = Math.max(1, Number(entry?.quantity) || 1);
    const unitPrice = Number(entry?.product?.price) || 0;
    const title = String(entry?.product?.title || 'Artículo').trim() || 'Artículo';
    const subtotal = unitPrice * quantity;
    return {
      id: String(entry?.product?.id || `item-${idx}`),
      title,
      quantity,
      unitPrice,
      subtotal,
      lineText: `${quantity}× ${title}`,
    };
  });

  const itemsSummary = items.map((item) => item.lineText).join(', ');
  const totalAmount = Number(order.total) || 0;

  return {
    orderId: String(order.id || ''),
    customerName,
    customerPhone,
    customerEmail,
    fullAddress: fullAddress || 'Córdoba, Argentina',
    items,
    itemsSummary: itemsSummary || 'Artículos del pedido',
    totalAmount,
    totalFormatted: formatARS(totalAmount),
    paymentMethod: String(order.paymentMethod || 'Mercado Pago'),
    trackingNumber: String(order.trackingNumber || 'Pendiente de asignación'),
    createdAt: String(order.createdAt || 'Hoy'),
    normalizedStatus: normalizeOrderStatusForTemplate(statusOverride || order.status),
  };
}

export function buildOrderVariableValues(params: {
  order: Order;
  newStatus: string;
  previousStatus?: string;
  storeName?: string;
  businessInfo?: EmailBusinessInfo | null;
}): Record<string, string> {
  const { order, newStatus, previousStatus, storeName, businessInfo } = params;
  const biz = normalizeBusinessInfoForEmail(businessInfo);
  const effectiveStoreName = String(storeName || biz.tradeName || 'EL PIRATA CBA').trim() || 'EL PIRATA CBA';
  const extracted = extractOrderPurchaseSummary(order, newStatus);

  return {
    cliente_nombre: extracted.customerName,
    cliente_telefono: extracted.customerPhone || 'No informado',
    cliente_email: extracted.customerEmail || 'No informado',
    numero_pedido: extracted.orderId,
    estado_pedido: String(newStatus || order.status || 'Pendiente'),
    estado_anterior: String(previousStatus || 'Pendiente'),
    codigo_seguimiento: extracted.trackingNumber,
    total_pedido: extracted.totalFormatted,
    direccion_entrega: extracted.fullAddress,
    metodo_pago: extracted.paymentMethod,
    fecha_pedido: extracted.createdAt,
    lista_productos: extracted.itemsSummary,
    tienda_nombre: effectiveStoreName,
    tienda_razon_social: biz.tradeName,
    tienda_direccion: formatFullBusinessAddress(biz),
    tienda_telefono: biz.phone || biz.whatsapp,
    tienda_whatsapp: biz.whatsapp || biz.phone,
    tienda_email: biz.email,
    tienda_horarios: biz.businessHours,
    tienda_retiro: biz.pickupNote,
    tienda_instagram: biz.instagram,
  };
}

export function interpolateEmailTemplateText(
  templateText: string,
  variables: Record<string, string>
): string {
  return String(templateText || '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (match, rawKey) => {
    const key = String(rawKey || '').toLowerCase();
    return Object.prototype.hasOwnProperty.call(variables, key) ? variables[key] : match;
  });
}

export function renderOrderEmailPreview(params: {
  template: OrderEmailTemplate;
  order: Order;
  newStatus: string;
  previousStatus?: string;
  storeName?: string;
  businessInfo?: EmailBusinessInfo | null;
  appBaseUrl?: string;
}): {
  subject: string;
  headline: string;
  body: string;
  ctaLabel: string;
  accentColor: string;
  html: string;
  text: string;
} {
  const { template, order, newStatus, previousStatus, storeName, businessInfo, appBaseUrl = '' } = params;
  const biz = normalizeBusinessInfoForEmail(businessInfo);
  const fullBizAddress = formatFullBusinessAddress(biz);
  const whatsappUrl = buildWhatsappUrl(biz.whatsapp);

  const vars = buildOrderVariableValues({
    order,
    newStatus,
    previousStatus,
    storeName,
    businessInfo: biz,
  });

  const subject = interpolateEmailTemplateText(template.subject, vars);
  const headline = interpolateEmailTemplateText(template.headline, vars);
  const body = interpolateEmailTemplateText(template.body, vars);
  const ctaLabel =
    interpolateEmailTemplateText(template.ctaLabel || 'Ver seguimiento del pedido', vars) ||
    'Ver seguimiento del pedido';
  const accentColor = /^#[0-9a-fA-F]{3,8}$/.test((template.accentColor || '').trim())
    ? template.accentColor.trim()
    : '#0284C7';

  const orderId = vars.numero_pedido;
  const tracking = order.trackingNumber || '';
  const addressLine = vars.direccion_entrega;
  const customerPhone = String(order.customerPhone || '').trim();
  const safeStoreTitle = (biz.tradeName || vars.tienda_nombre).toUpperCase();
  const trackingUrl = `${appBaseUrl.replace(/\/$/, '')}/?view=orders&orderId=${encodeURIComponent(orderId)}`;

  const itemsRowsHtml = (order.items || [])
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

  const bodyHtml = escapeHtml(body).replace(/\r?\n/g, '<br />');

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

  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:20px 10px;background-color:#f1f5f9;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
          <tr>
            <td style="background:linear-gradient(90deg,#0284C7,#0EA5E9,#EA580C);padding:18px 22px;color:#ffffff;">
              <div style="font-size:17px;font-weight:800;letter-spacing:-0.02em;">${escapeHtml(safeStoreTitle)}</div>
              <div style="font-size:12px;opacity:0.92;margin-top:3px;">${escapeHtml(biz.cityProvince || 'Córdoba, Argentina')} · Notificación de pedido</div>
            </td>
          </tr>
          <tr>
            <td style="padding:22px;">
              <div style="display:inline-block;padding:4px 12px;border-radius:999px;background-color:${accentColor};color:#ffffff;font-size:12px;font-weight:700;margin-bottom:12px;">
                ${escapeHtml(newStatus)}
              </div>
              <h1 style="margin:0 0 10px 0;font-size:20px;line-height:1.25;color:#0f172a;">
                ${escapeHtml(headline)}
              </h1>
              <p style="margin:0 0 18px 0;font-size:14px;line-height:1.6;color:#334155;">
                ${bodyHtml}
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px 14px;margin-bottom:16px;">
                <tr>
                  <td style="padding:4px 0;font-size:13px;color:#64748b;">Número de pedido:</td>
                  <td style="padding:4px 0;font-size:13px;font-weight:700;color:#0f172a;text-align:right;">#${escapeHtml(orderId)}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;font-size:13px;color:#64748b;">Cliente / Destinatario:</td>
                  <td style="padding:4px 0;font-size:13px;font-weight:600;color:#0f172a;text-align:right;">${escapeHtml(vars.cliente_nombre)}</td>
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

              <div style="text-align:center;margin:20px 0 18px 0;">
                <a href="${escapeHtml(trackingUrl)}" style="display:inline-block;background-color:#0284C7;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;padding:11px 22px;border-radius:6px;">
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
            <td style="padding:14px 22px;background-color:#f8fafc;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;text-align:center;line-height:1.5;">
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
    `${safeStoreTitle} - ${headline}`,
    '',
    body,
    '',
    `Pedido: #${orderId}`,
    `Cliente: ${vars.cliente_nombre}`,
    customerPhone ? `Teléfono: ${customerPhone}` : '',
    `Estado actual: ${newStatus}`,
    tracking ? `Seguimiento: ${tracking}` : '',
    addressLine ? `Entrega: ${addressLine}` : '',
    `Productos: ${vars.lista_productos}`,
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
    headline,
    body,
    ctaLabel,
    accentColor,
    html,
    text: textLines.join('\n'),
  };
}
