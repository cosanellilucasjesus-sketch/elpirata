import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import {
  EMAIL_REGEX,
  fetchWithTimeout,
  formatARS,
  handleEmailConfigRequest,
  handleEmailOrderStatusRequest,
  handleEmailQuestionAnsweredRequest,
  handleEmailStatusRequest,
  handleEmailTestRequest,
  handleEmailVerifyRequest,
  resolveSafeAppBaseUrl,
} from './server/emailService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PAYMENT_VERIFIED_TTL_MS = 5 * 60 * 1000;

async function startServer() {
  const app = express();
  app.disable('x-powered-by');app.use(express.json());
  const port = Number(process.env.PORT) || 3000;

  app.use('/api', (req, res, next) => {
    const originHeader = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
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
      if (err && typeof err === 'object' && 'status' in err && req.path.startsWith('/api')) {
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
    const result = handleEmailStatusRequest();
    res.setHeader('Cache-Control', 'no-store');
    res.status(result.statusCode).json(result.body);
  });

  app.post('/api/email/verify', async (req, res) => {
    const result = await handleEmailVerifyRequest(req.body);
    res.status(result.statusCode).json(result.body);
  });

  app.post('/api/email/config', async (req, res) => {
    const result = await handleEmailConfigRequest(req.body);
    res.status(result.statusCode).json(result.body);
  });

  app.post(['/api/email/order-status', '/api/email/send'], async (req, res) => {
    const appBaseUrl = resolveSafeAppBaseUrl({
      protocol: req.protocol,
      host: req.get('x-forwarded-host') || req.get('host'),
      fallbackPort: port,
    });
    const result = await handleEmailOrderStatusRequest(req.body, appBaseUrl);
    res.status(result.statusCode).json(result.body);
  });

  app.post('/api/email/test', async (req, res) => {
    const appBaseUrl = resolveSafeAppBaseUrl({
      protocol: req.protocol,
      host: req.get('x-forwarded-host') || req.get('host'),
      fallbackPort: port,
    });
    const result = await handleEmailTestRequest(req.body, appBaseUrl);
    res.status(result.statusCode).json(result.body);
  });

  app.post('/api/email/question-answered', async (req, res) => {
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

    if (getOnlyRoutes.has(normalizedPath) || normalizedPath.startsWith('/payments/order/')) {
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
 
