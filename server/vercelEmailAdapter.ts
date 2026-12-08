import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  resolveSafeAppBaseUrl,
  type EmailHandlerResult,
} from './emailService.ts';

export interface ServerlessRequest extends IncomingMessage {
  body?: unknown;
}

export interface ServerlessResponse extends ServerResponse {
  status?: (code: number) => ServerlessResponse;
  json?: (payload: unknown) => void;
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
      if (requestHost && parsedOrigin.host.toLowerCase() === requestHost) {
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
    run: (body: unknown, appBaseUrl: string) => Promise<EmailHandlerResult> | EmailHandlerResult;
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
    res.setHeader('Allow', `${options.allowedMethod}, OPTIONS`);
    writeJsonResponse(res, 405, {
      ok: false,
      error: `Método HTTP ${method} no permitido. Usá ${options.allowedMethod} para esta ruta.`,
    });
    return;
  }

  let parsedBody: unknown = {};
  if (method === 'POST') {
    try {
      parsedBody = await parseRequestJsonBody(req);
    } catch (err) {
      const code = err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400;
      writeJsonResponse(res, code, {
        ok: false,
        error:
          code === 413
            ? 'El cuerpo de la solicitud supera el límite permitido.'
            : 'El cuerpo enviado no es un JSON válido.',
      });
      return;
    }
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

  if (options.allowedMethod === 'GET') {
    res.setHeader('Cache-Control', 'no-store');
  }

  const result = await options.run(parsedBody, appBaseUrl);
  writeJsonResponse(res, result.statusCode, result.body);
}
