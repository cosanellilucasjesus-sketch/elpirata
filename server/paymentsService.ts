import crypto from 'node:crypto';
import { EMAIL_REGEX, fetchWithTimeout } from './emailService.ts';

export type MappedPaymentStatus =
  | 'Pendiente'
  | 'Abonado'
  | 'En revisión'
  | 'Rechazado'
  | 'Reembolsado';

export interface PaymentsHandlerResult {
  statusCode: number;
  body: Record<string, unknown>;
}

const PAYMENT_VERIFIED_TTL_MS = 5 * 60 * 1000;
const ORDER_ID_REGEX = /^[A-Za-z0-9_-]{3,64}$/;

let runtimeMpAccessToken = (process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();
let runtimeMpAccount: {
  nickname?: string;
  email?: string;
  siteId?: string;
} | null = null;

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

function resolveMpAccessToken(): string {
  return (runtimeMpAccessToken || process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();
}

function mapMpStatus(mpStatus: string): MappedPaymentStatus {
  const normalized = String(mpStatus || '').trim().toLowerCase();
  if (normalized === 'approved') return 'Abonado';
  if (normalized === 'in_process' || normalized === 'authorized') return 'En revisión';
  if (normalized === 'pending' || normalized === 'in_mediation') return 'Pendiente';
  if (normalized === 'rejected' || normalized === 'cancelled') return 'Rechazado';
  if (normalized === 'refunded' || normalized === 'charged_back') return 'Reembolsado';
  return 'Pendiente';
}

export function resolveTrustedCheckoutBaseUrl(
  safeServerBaseUrl: string,
  clientBackUrl?: unknown
): string {
  const candidate = String(clientBackUrl || '').trim();
  if (!candidate) return safeServerBaseUrl;
  try {
    const serverOrigin = new URL(safeServerBaseUrl).origin;
    const candidateUrl = new URL(candidate);
    if (
      (candidateUrl.protocol === 'http:' || candidateUrl.protocol === 'https:') &&
      candidateUrl.origin === serverOrigin
    ) {
      return candidateUrl.origin;
    }
  } catch {
    // Ignore malformed client backUrl and keep server-derived origin
  }
  return safeServerBaseUrl;
}

export function verifyMercadoPagoWebhookSignature(params: {
  signatureHeader?: string;
  requestIdHeader?: string;
  dataId?: string;
  secret?: string;
}): boolean {
  const secret = String(params.secret || process.env.MERCADOPAGO_WEBHOOK_SECRET || '').trim();
  if (!secret) return true;

  const rawSig = String(params.signatureHeader || '').trim();
  if (!rawSig) return false;

  let ts = '';
  let v1 = '';
  for (const part of rawSig.split(',')) {
    const [rawKey, ...rest] = part.split('=');
    const key = String(rawKey || '').trim().toLowerCase();
    const val = rest.join('=').trim();
    if (key === 'ts') ts = val;
    else if (key === 'v1') v1 = val;
  }

  if (!ts || !v1 || !/^[a-f0-9]+$/i.test(v1)) {
    return false;
  }

  const manifestSegments: string[] = [];
  if (params.dataId) manifestSegments.push(`id:${params.dataId}`);
  if (params.requestIdHeader) {
    manifestSegments.push(`request-id:${params.requestIdHeader.trim()}`);
  }
  manifestSegments.push(`ts:${ts}`);
  const manifest = `${manifestSegments.join(';')};`;

  const expectedHex = crypto
    .createHmac('sha256', secret)
    .update(manifest)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const receivedBuf = Buffer.from(v1.toLowerCase(), 'hex');
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

export function handlePaymentsStatusRequest(): PaymentsHandlerResult {
  const token = resolveMpAccessToken();
  return {
    statusCode: 200,
    body: {
      configured: Boolean(token),
      provider: token ? 'mercadopago' : 'manual',
      account: runtimeMpAccount,
    },
  };
}

export async function handlePaymentsConfigRequest(
  rawBody: unknown
): Promise<PaymentsHandlerResult> {
  try {
    const body =
      rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
        ? (rawBody as {
            accessToken?: string;
            clear?: boolean;
          })
        : {};

    if (body.clear) {
      runtimeMpAccessToken = '';
      runtimeMpAccount = null;
      const envToken = (process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();
      return {
        statusCode: 200,
        body: {
          ok: true,
          configured: Boolean(envToken),
          provider: envToken ? 'mercadopago' : 'manual',
          account: null,
        },
      };
    }

    const candidateToken = String(body.accessToken || '').trim();
    if (!candidateToken || candidateToken.length < 15) {
      return {
        statusCode: 400,
        body: {
          ok: false,
          error:
            'Ingresá un Access Token válido de Mercado Pago (TEST-... o APP_USR-...).',
        },
      };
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
      return {
        statusCode: 400,
        body: {
          ok: false,
          error:
            verifyJson.message ||
            verifyJson.error ||
            `Mercado Pago rechazó el Access Token (HTTP ${verifyRes.status}).`,
        },
      };
    }

    runtimeMpAccessToken = candidateToken;
    runtimeMpAccount = {
      nickname: verifyJson.nickname,
      email: verifyJson.email,
      siteId: verifyJson.site_id,
    };

    return {
      statusCode: 200,
      body: {
        ok: true,
        configured: true,
        provider: 'mercadopago',
        account: runtimeMpAccount,
      },
    };
  } catch (err) {
    return {
      statusCode: 502,
      body: {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'No pudimos verificar el Access Token contra Mercado Pago.',
      },
    };
  }
}

export async function handleCreatePreferenceRequest(
  rawBody: unknown,
  safeServerBaseUrl: string
): Promise<PaymentsHandlerResult> {
  try {
    const body =
      rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
        ? (rawBody as {
            orderId?: string;
            items?: { title?: string; quantity?: number; unitPrice?: number }[];
            shippingCost?: number;
            payerName?: string;
            payerEmail?: string;
            backUrl?: string;
          })
        : {};

    const orderId = String(body.orderId || '').trim();
    if (!orderId || !ORDER_ID_REGEX.test(orderId)) {
      return {
        statusCode: 400,
        body: {
          ok: false,
          error: 'Se requiere un orderId válido para generar la preferencia de pago.',
        },
      };
    }

    const token = resolveMpAccessToken();
    if (!token) {
      return {
        statusCode: 200,
        body: {
          ok: true,
          mode: 'manual',
          preferenceId: null,
          initPoint: null,
          reason:
            'Mercado Pago no tiene Access Token configurado. El pedido se registró para cobro y confirmación manual.',
        },
      };
    }

    const appBaseUrl = resolveTrustedCheckoutBaseUrl(safeServerBaseUrl, body.backUrl);

    const mpItems = (Array.isArray(body.items) ? body.items : [])
      .filter(
        (it) =>
          Number.isFinite(Number(it?.unitPrice)) &&
          Number(it?.unitPrice) > 0 &&
          Number.isFinite(Number(it?.quantity)) &&
          Number(it?.quantity) > 0
      )
      .slice(0, 50)
      .map((it, idx) => ({
        id: `item-${idx + 1}`,
        title: String(it.title || 'Producto El Pirata CBA').slice(0, 200),
        quantity: Math.max(1, Math.min(999, Math.round(Number(it.quantity) || 1))),
        currency_id: 'ARS',
        unit_price: Number(it.unitPrice),
      }));

    if (mpItems.length === 0) {
      return {
        statusCode: 400,
        body: {
          ok: false,
          error: 'El pedido no tiene artículos con importe válido para cobrar.',
        },
      };
    }

    const shippingCost = Number.isFinite(Number(body.shippingCost))
      ? Math.max(0, Number(body.shippingCost))
      : 0;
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

    const mpRes = await fetchWithTimeout(
      'https://api.mercadopago.com/checkout/preferences',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(prefPayload),
      }
    );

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
      return {
        statusCode: 502,
        body: {
          ok: false,
          error:
            mpData.message ||
            mpData.error ||
            `Mercado Pago rechazó crear la preferencia (HTTP ${mpRes.status}).`,
        },
      };
    }

    return {
      statusCode: 200,
      body: {
        ok: true,
        mode: 'live',
        preferenceId: mpData.id,
        initPoint: mpData.init_point || mpData.sandbox_init_point || null,
        sandboxInitPoint: mpData.sandbox_init_point || null,
      },
    };
  } catch (err) {
    return {
      statusCode: 502,
      body: {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'No se pudo generar la preferencia de Mercado Pago.',
      },
    };
  }
}

export async function handleMercadoPagoWebhookRequest(params: {
  rawBody: unknown;
  query: Record<string, string | undefined>;
  signatureHeader?: string;
  requestIdHeader?: string;
}): Promise<PaymentsHandlerResult> {
  try {
    const body =
      params.rawBody &&
      typeof params.rawBody === 'object' &&
      !Array.isArray(params.rawBody)
        ? (params.rawBody as {
            type?: string;
            topic?: string;
            data?: { id?: string | number };
          })
        : {};

    const topic = String(
      body.type || body.topic || params.query.type || params.query.topic || ''
    );
    const paymentId = String(
      body.data?.id || params.query['data.id'] || params.query.id || ''
    ).trim();

    if (
      !verifyMercadoPagoWebhookSignature({
        signatureHeader: params.signatureHeader,
        requestIdHeader: params.requestIdHeader,
        dataId: paymentId,
      })
    ) {
      return {
        statusCode: 401,
        body: {
          ok: false,
          error: 'Firma de webhook de Mercado Pago inválida.',
        },
      };
    }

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

    return {
      statusCode: 200,
      body: { ok: true },
    };
  } catch {
    return {
      statusCode: 200,
      body: { ok: true },
    };
  }
}

export async function handlePaymentOrderLookupRequest(
  rawOrderId: string
): Promise<PaymentsHandlerResult> {
  try {
    const orderId = String(rawOrderId || '').trim();
    if (!orderId || !ORDER_ID_REGEX.test(orderId)) {
      return {
        statusCode: 400,
        body: { ok: false, error: 'Se requiere un orderId válido.' },
      };
    }

    const cached = verifiedOrderPayments.get(orderId);
    if (cached && cached.paymentStatus === 'Abonado') {
      const updatedMs = Date.parse(cached.updatedAt);
      if (Number.isFinite(updatedMs) && Date.now() - updatedMs < PAYMENT_VERIFIED_TTL_MS) {
        return {
          statusCode: 200,
          body: { ok: true, found: true, mode: 'verified-cache', ...cached },
        };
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
          return {
            statusCode: 200,
            body: { ok: true, found: true, mode: 'live', ...mapped },
          };
        }
      }
    }

    if (cached) {
      return {
        statusCode: 200,
        body: { ok: true, found: true, mode: 'webhook-cache', ...cached },
      };
    }

    return {
      statusCode: 200,
      body: {
        ok: true,
        found: false,
        mode: token ? 'live' : 'manual',
        orderId,
        paymentStatus: 'Pendiente',
      },
    };
  } catch (err) {
    return {
      statusCode: 502,
      body: {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'No pudimos consultar el estado del pago.',
      },
    };
  }
}
 
