import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  authorizeOrderStatusEmailRequest,
  requireVerifiedAdmin,
} from './authGuard.ts';
import {
  resolveSafeAppBaseUrl,
  type EmailHandlerResult,
} from './emailService.ts';

export interface ServerlessRequest extends IncomingMessage {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
}

export interface ServerlessResponse extends ServerResponse {
  status?: (code: number) => ServerlessResponse;
  json?: (payload: unknown) => void;
}

export interface ServerlessDispatchContext {
  req: ServerlessRequest;
  appBaseUrl: string;
  query: Record<string, string | undefined>;
  readHeader: (name: string) => string;
}

const MAX_BODY_BYTES = 6 * 1024 * 1024;

function readHeaderValue(
  req: IncomingMessage,
  name: string
): string {
  const val = req.headers[name.toLowerCase()];
  if (Array.isArray(val)) return String(val[0] || '');
  return typeof val === 'string' ? val : '';
}

function parseQueryRecord(req: ServerlessRequest): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  if (req.query && typeof req.query === 'object') {
    for (const [k, v] of Object.entries(req.query)) {
      if (Array.isArray(v)) out[k] = typeof v[0] === 'string' ? v[0] : undefined;
      else if (typeof v === 'string') out[k] = v;
    }
  }
  const urlStr = typeof req.url === 'string' ? req.url : '';
  if (urlStr.includes('?')) {
    try {
      const parsed = new URL(urlStr, 'http://localhost');
      for (const [k, v] of parsed.searchParams.entries()) {
        if (out[k] === undefined) out[k] = v;
      }
    } catch {
      // Ignore malformed URL query
    }
  }
  return out;
}

function applySameOriginCorsHeaders(
  req: IncomingMessage,
  res: ServerResponse,
  allowedMethods: string
): void {
  const origin = readHeaderValue(req, 'origin').trim();
  if (origin) {
    try {
      const parsedOrigin = new URL(origin);
      const requestHost = (
        readHeaderValue(req, 'x-forwarded-host') ||
        readHeaderValue(req, 'host')
      )
        .split(',')[0]
        .trim()
        .toLowerCase();
      const originHost = parsedOrigin.host.toLowerCase();
      const isExactMatch = Boolean(requestHost && originHost === requestHost);
      const isWwwSiblingMatch = Boolean(
        requestHost &&
          parsedOrigin.protocol === 'https:' &&
          originHost.replace(/^www\./, '') === requestHost.replace(/^www\./, '')
      );
      if (isExactMatch || isWwwSiblingMatch) {
        res.setHeader('Access-Control-Allow-Origin', parsedOrigin.origin);
        res.setHeader('Vary', 'Origin');
      }
    } catch {
      // Ignore invalid Origin header
    }
  }
  res.setHeader('Access-Control-Allow-Methods', `${allowedMethods}, OPTIONS`);
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Requested-With'
  );
}

function writeJsonResponse(
  res: ServerlessResponse,
  statusCode: number,
  payload: unknown
): void {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    const withStatus = res.status(statusCode);
    if (typeof withStatus.json === 'function') {
      withStatus.json(payload);
      return;
    }
  }
  res.statusCode = statusCode;
  res.end(JSON.stringify(payload));
}

async function parseRequestJsonBody(req: ServerlessRequest): Promise<unknown> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      const trimmed = req.body.trim();
      if (!trimmed) return {};
      return JSON.parse(trimmed);
    }
    if (Buffer.isBuffer(req.body)) {
      const text = req.body.toString('utf8').trim();
      if (!text) return {};
      return JSON.parse(text);
    }
    return req.body;
  }

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });

    req.on('error', (err) => reject(err));
  });
}

export async function dispatchServerlessEmailHandler(
  req: ServerlessRequest,
  res: ServerlessResponse,
  options: {
    allowedMethod: 'GET' | 'POST';
    auth?: 'none' | 'admin' | 'order-status';
    noStore?: boolean;
    run: (
      body: unknown,
      appBaseUrl: string,
      ctx: ServerlessDispatchContext
    ) => Promise<EmailHandlerResult> | EmailHandlerResult;
  }
): Promise<void> {
  const method = String(req.method || 'GET').toUpperCase();
  applySameOriginCorsHeaders(req, res, options.allowedMethod);

  if (method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (method !== options.allowedMethod) {
    const requestHost = (
      readHeaderValue(req, 'x-forwarded-host') || readHeaderValue(req, 'host')
    )
      .split(',')[0]
      .trim();
    const requestOrigin = readHeaderValue(req, 'origin').trim();
    console.warn('[vercel-api] 405 Method Not Allowed:', {
      method,
      expected: options.allowedMethod,
      url: req.url || '',
      host: requestHost || undefined,
      origin: requestOrigin || undefined,
    });
    res.setHeader('Allow', `${options.allowedMethod}, OPTIONS`);
    res.setHeader('Cache-Control', 'no-store');
    writeJsonResponse(res, 405, {
      ok: false,
      code: 'METHOD_NOT_ALLOWED',
      error: `Método HTTP ${method} no permitido. Usá ${options.allowedMethod} para esta ruta.`,
      details:
        method === 'GET' && options.allowedMethod === 'POST'
          ? 'La ruta solo acepta POST con JSON. Si ocurrió una redirección HTTP (ej. dominio con/sin www), reintentá directamente sobre el dominio principal.'
          : undefined,
    });
    return;
  }

  if (options.auth === 'admin') {
    const guard = await requireVerifiedAdmin(req.headers);
    if (!guard.ok) {
      writeJsonResponse(res, guard.statusCode, {
        ok: false,
        error: guard.error,
      });
      return;
    }
  }

  let parsedBody: unknown = {};
  if (method === 'POST') {
    try {
      parsedBody = await parseRequestJsonBody(req);
    } catch (err) {
      const code = err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400;
      const errorCode = code === 413 ? 'PAYLOAD_TOO_LARGE' : 'INVALID_JSON_BODY';
      const details = err instanceof Error ? err.message : 'JSON inválido.';
      console.warn(`[vercel-api] ${code} ${req.url || ''}:`, details);
      writeJsonResponse(res, code, {
        ok: false,
        code: errorCode,
        error:
          code === 413
            ? 'El cuerpo de la solicitud supera el límite permitido.'
            : 'El cuerpo enviado no es un JSON válido.',
        details,
      });
      return;
    }
  }

  if (options.auth === 'order-status') {
    const orderAuth = await authorizeOrderStatusEmailRequest(req.headers, parsedBody);
    if (!orderAuth.ok) {
      writeJsonResponse(res, orderAuth.statusCode, {
        ok: false,
        error: orderAuth.error,
      });
      return;
    }
    parsedBody = orderAuth.effectiveBody;
  }

  const forwardedProto = readHeaderValue(req, 'x-forwarded-proto')
    .split(',')[0]
    .trim();
  const host = (
    readHeaderValue(req, 'x-forwarded-host') || readHeaderValue(req, 'host')
  )
    .split(',')[0]
    .trim();

  const appBaseUrl = resolveSafeAppBaseUrl({
    protocol: forwardedProto || 'https',
    host,
  });

  if (options.allowedMethod === 'GET' || options.noStore) {
    res.setHeader('Cache-Control', 'no-store');
  }

  const query = parseQueryRecord(req);
  try {
    const result = await options.run(parsedBody, appBaseUrl, {
      req,
      appBaseUrl,
      query,
      readHeader: (name) => readHeaderValue(req, name),
    });
    writeJsonResponse(res, result.statusCode, result.body);
  } catch (err) {
    const message =
      err instanceof Error && err.message
        ? err.message
        : 'Error interno al procesar la solicitud.';
    writeJsonResponse(res, 500, {
      ok: false,
      error: message,
    });
  }
}
