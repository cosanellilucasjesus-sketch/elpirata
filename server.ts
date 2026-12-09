import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  authorizeOrderStatusEmailRequest,
  requireVerifiedAdmin,
} from './server/authGuard.ts';
import {
  handleEmailConfigRequest,
  handleEmailOrderStatusRequest,
  handleEmailQuestionAnsweredRequest,
  handleEmailStatusRequest,
  handleEmailTestRequest,
  handleEmailVerifyRequest,
  resolveSafeAppBaseUrl,
} from './server/emailService.ts';
import {
  handleOptimizePromptRequest,
  handleProductSeoRequest,
  handleRecommendationsRequest,
  handleVisualSearchRequest,
} from './server/geminiService.ts';
import {
  handleCreatePreferenceRequest,
  handleMercadoPagoWebhookRequest,
  handlePaymentOrderLookupRequest,
  handlePaymentsConfigRequest,
  handlePaymentsStatusRequest,
} from './server/paymentsService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function requireAdminMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): Promise<void> {
  const guard = await requireVerifiedAdmin(req.headers);
  if (!guard.ok) {
    res.status(guard.statusCode).json({
      ok: false,
      error: guard.error,
    });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  const port = Number(process.env.PORT) || 3000;

  app.use('/api', (req, res, next) => {
    const originHeader =
      typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
    if (originHeader) {
      try {
        const parsedOrigin = new URL(originHeader);
        const forwardedHost =
          typeof req.headers['x-forwarded-host'] === 'string'
            ? req.headers['x-forwarded-host']
            : '';
        const requestHost = (forwardedHost || req.get('host') || '')
          .split(',')[0]
          .trim()
          .toLowerCase();
        if (requestHost && parsedOrigin.host.toLowerCase() === requestHost) {
          res.setHeader('Access-Control-Allow-Origin', parsedOrigin.origin);
          res.setHeader('Vary', 'Origin');
        }
      } catch {
        // Ignore malformed Origin header
      }
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Requested-With'
    );
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(
    express.json({
      limit: '6mb',
      type: ['application/json', 'application/*+json', 'text/plain'],
    })
  );

  app.use(
    (
      err: unknown,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (
        err &&
        typeof err === 'object' &&
        'status' in err &&
        req.path.startsWith('/api')
      ) {
        const status = Number((err as { status?: number }).status) || 400;
        res.status(status).json({
          ok: false,
          error:
            status === 413
              ? 'El cuerpo de la solicitud supera el tamaño máximo permitido (6 MB).'
              : 'El cuerpo enviado no es un JSON válido.',
        });
        return;
      }
      next(err);
    }
  );

  // ---------------------------------------------------------------------------
  // AI & Catalog Search Endpoints
  // ---------------------------------------------------------------------------
  app.post('/api/visual-search', async (req, res) => {
    try {
      const payload = req.body;
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        res.status(400).json({
          ok: false,
          error: 'El cuerpo de la solicitud debe ser un objeto JSON válido con la imagen.',
        });
        return;
      }

      const { imageBase64, mimeType, catalog } = payload as Record<string, unknown>;
      if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
        res.status(400).json({
          ok: false,
          error: 'Falta el campo imageBase64 con la imagen codificada para analizar.',
        });
        return;
      }

      if (mimeType !== undefined && typeof mimeType !== 'string') {
        res.status(400).json({
          ok: false,
          error: 'El campo mimeType debe ser una cadena de texto válida.',
        });
        return;
      }

      if (catalog !== undefined && !Array.isArray(catalog)) {
        res.status(400).json({
          ok: false,
          error: 'El campo catalog debe ser una lista de productos.',
        });
        return;
      }

      const result = await handleVisualSearchRequest(payload);
      if (res.headersSent) return;

      if (result.statusCode === 200) {
        res.setHeader('Cache-Control', 'no-store');
      }
      res.status(result.statusCode).json(result.body);
    } catch (err) {
      if (res.headersSent) return;
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'No pudimos procesar la imagen en este momento.';
      res.status(500).json({
        ok: false,
        error: message,
      });
    }
  });

  app.post('/api/gemini/optimize-prompt', requireAdminMiddleware, async (req, res) => {
    const result = await handleOptimizePromptRequest(req.body);
    res.status(result.statusCode).json(result.body);
  });

  app.post('/api/gemini/product-seo', requireAdminMiddleware, async (req, res) => {
    const result = await handleProductSeoRequest(req.body);
    res.status(result.statusCode).json(result.body);
  });

  app.post('/api/gemini/recommendations', async (req, res) => {
    const result = await handleRecommendationsRequest(req.body);
    if (result.statusCode === 200) {
      res.setHeader('Cache-Control', 'no-store');
    }
    res.status(result.statusCode).json(result.body);
  });

  // ---------------------------------------------------------------------------
  // Transactional Email Endpoints (Resend / SendGrid)
  // ---------------------------------------------------------------------------
  app.get('/api/email/status', (_req, res) => {
    const result = handleEmailStatusRequest();
    res.setHeader('Cache-Control', 'no-store');
    res.status(result.statusCode).json(result.body);
  });

  app.post('/api/email/verify', requireAdminMiddleware, async (req, res) => {
    const result = await handleEmailVerifyRequest(req.body);
    res.status(result.statusCode).json(result.body);
  });

  app.post('/api/email/config', requireAdminMiddleware, async (req, res) => {
    const result = await handleEmailConfigRequest(req.body);
    res.status(result.statusCode).json(result.body);
  });

  app.post(['/api/email/order-status', '/api/email/send'], async (req, res) => {
    const authCheck = await authorizeOrderStatusEmailRequest(req.headers, req.body);
    if (!authCheck.ok) {
      res.status(authCheck.statusCode).json({
        ok: false,
        error: authCheck.error,
      });
      return;
    }
    const appBaseUrl = resolveSafeAppBaseUrl({
      protocol: req.protocol,
      host: req.get('x-forwarded-host') || req.get('host'),
      fallbackPort: port,
    });
    const result = await handleEmailOrderStatusRequest(
      authCheck.effectiveBody,
      appBaseUrl
    );
    res.status(result.statusCode).json(result.body);
  });

  app.post('/api/email/test', requireAdminMiddleware, async (req, res) => {
    const appBaseUrl = resolveSafeAppBaseUrl({
      protocol: req.protocol,
      host: req.get('x-forwarded-host') || req.get('host'),
      fallbackPort: port,
    });
    const result = await handleEmailTestRequest(req.body, appBaseUrl);
    res.status(result.statusCode).json(result.body);
  });

  app.post('/api/email/question-answered', requireAdminMiddleware, async (req, res) => {
    const appBaseUrl = resolveSafeAppBaseUrl({
      protocol: req.protocol,
      host: req.get('x-forwarded-host') || req.get('host'),
      fallbackPort: port,
    });
    const result = await handleEmailQuestionAnsweredRequest(req.body, appBaseUrl);
    res.status(result.statusCode).json(result.body);
  });

  // ---------------------------------------------------------------------------
  // Mercado Pago Checkout Pro & Payment Verification Endpoints
  // ---------------------------------------------------------------------------
  app.get('/api/payments/status', (_req, res) => {
    const result = handlePaymentsStatusRequest();
    res.setHeader('Cache-Control', 'no-store');
    res.status(result.statusCode).json(result.body);
  });

  app.post('/api/payments/config', requireAdminMiddleware, async (req, res) => {
    const result = await handlePaymentsConfigRequest(req.body);
    res.status(result.statusCode).json(result.body);
  });

  app.post('/api/payments/create-preference', async (req, res) => {
    const appBaseUrl = resolveSafeAppBaseUrl({
      protocol: req.protocol,
      host: req.get('x-forwarded-host') || req.get('host'),
      fallbackPort: port,
    });
    const result = await handleCreatePreferenceRequest(req.body, appBaseUrl);
    res.status(result.statusCode).json(result.body);
  });

  app.post('/api/payments/mercadopago/webhook', async (req, res) => {
    const query: Record<string, string | undefined> = {};
    for (const [k, v] of Object.entries(req.query)) {
      if (typeof v === 'string') query[k] = v;
    }
    const result = await handleMercadoPagoWebhookRequest({
      rawBody: req.body,
      query,
      signatureHeader:
        typeof req.headers['x-signature'] === 'string'
          ? req.headers['x-signature']
          : undefined,
      requestIdHeader:
        typeof req.headers['x-request-id'] === 'string'
          ? req.headers['x-request-id']
          : undefined,
    });
    res.status(result.statusCode).json(result.body);
  });

  app.get('/api/payments/order/:orderId', async (req, res) => {
    const result = await handlePaymentOrderLookupRequest(
      String(req.params.orderId || '')
    );
    res.status(result.statusCode).json(result.body);
  });

  app.use('/api', (req, res) => {
    const normalizedPath = req.path.replace(/\/+$/, '') || '/';
    const getOnlyRoutes = new Set(['/email/status', '/payments/status']);
    const postOnlyRoutes = new Set([
      '/email/verify',
      '/email/config',
      '/email/order-status',
      '/email/send',
      '/email/test',
      '/email/question-answered',
      '/visual-search',
      '/gemini/optimize-prompt',
      '/gemini/product-seo',
      '/gemini/recommendations',
      '/payments/config',
      '/payments/create-preference',
      '/payments/mercadopago/webhook',
    ]);

    if (
      getOnlyRoutes.has(normalizedPath) ||
      normalizedPath.startsWith('/payments/order/')
    ) {
      res.setHeader('Allow', 'GET, OPTIONS');
      res.status(405).json({
        ok: false,
        error: `Método ${req.method} no permitido para /api${normalizedPath}. Usá GET.`,
      });
      return;
    }

    if (postOnlyRoutes.has(normalizedPath)) {
      res.setHeader('Allow', 'POST, OPTIONS');
      res.status(405).json({
        ok: false,
        error: `Método ${req.method} no permitido para /api${normalizedPath}. Usá POST.`,
      });
      return;
    }

    res.status(404).json({
      ok: false,
      error: `Ruta de API no encontrada: /api${normalizedPath}`,
    });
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
 
