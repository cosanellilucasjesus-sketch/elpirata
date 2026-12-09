import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { formatARS } from './emailService.ts';

export interface GeminiHandlerResult {
  statusCode: number;
  body: Record<string, unknown>;
}

const MAX_VISUAL_SEARCH_BASE64_CHARS = 5_500_000;

function createGenAiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function handleVisualSearchRequest(
  rawBody: unknown
): Promise<GeminiHandlerResult> {
  try {
    const ai = createGenAiClient();
    if (!ai) {
      return {
        statusCode: 503,
        body: {
          ok: false,
          error:
            'La búsqueda visual por foto requiere configurar GEMINI_API_KEY en el servidor.',
        },
      };
    }

    const body =
      rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
        ? (rawBody as {
            imageBase64?: string;
            mimeType?: string;
            catalog?: Array<{
              id: string;
              title: string;
              category: string;
              categoryLabel?: string;
            }>;
          })
        : {};

    const rawBase64 = String(body.imageBase64 || '').trim();
    const dataUrlMatch = rawBase64.match(/^data:([^;,]+)(?:;[^,]*)?;base64,(.*)$/is);
    const extractedMimeType = dataUrlMatch?.[1]?.trim().toLowerCase();
    const cleanedBase64 = (dataUrlMatch ? dataUrlMatch[2] : rawBase64)
      .replace(/^data:[^;]+;base64,/i, '')
      .replace(/\s+/g, '');
    const rawMimeType = String(body.mimeType || extractedMimeType || 'image/jpeg')
      .split(';')[0]
      .trim()
      .toLowerCase();
    const mimeType = rawMimeType === 'image/jpg' ? 'image/jpeg' : rawMimeType;

    if (
      !cleanedBase64 ||
      cleanedBase64.length > MAX_VISUAL_SEARCH_BASE64_CHARS ||
      !/^image\/(jpeg|png|webp|gif|heic|heif)$/i.test(mimeType)
    ) {
      return {
        statusCode: 400,
        body: {
          ok: false,
          error:
            'Enviá una imagen válida (JPG, PNG o WebP, máximo 4 MB) para analizar.',
        },
      };
    }

    const catalogList = Array.isArray(body.catalog)
      ? body.catalog.slice(0, 60)
      : [];

    const catalogText = catalogList
      .map(
        (item) =>
          `- ID: ${String(item?.id || '').slice(0, 64)} | Categoría: ${String(
            item?.category || ''
          ).slice(0, 60)} (${String(
            item?.categoryLabel || item?.category || ''
          ).slice(0, 80)}) | Título: ${String(item?.title || '').slice(0, 160)}`
      )
      .join('\n');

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

    const runVisualSearch = async () =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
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

    let response;
    let lastError: unknown = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        response = await runVisualSearch();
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

    const rawText = (response.text ?? '{}')
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();
    const parsed = JSON.parse(rawText || '{}') as {
      detectedObject?: string;
      searchQuery?: string;
      suggestedCategory?: string;
      matchedProductIds?: string[];
      confidence?: string;
    };

    return {
      statusCode: 200,
      body: {
        ok: true,
        detectedObject: String(parsed.detectedObject || 'Artículo detectado').trim(),
        searchQuery: String(parsed.searchQuery || parsed.detectedObject || '').trim(),
        suggestedCategory: String(parsed.suggestedCategory || 'all').trim(),
        matchedProductIds: Array.isArray(parsed.matchedProductIds)
          ? parsed.matchedProductIds.map((id) => String(id))
          : [],
        confidence: String(parsed.confidence || 'media'),
      },
    };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'No pudimos analizar la imagen en este momento.';
    return {
      statusCode: 502,
      body: {
        ok: false,
        error: message,
      },
    };
  }
}

export async function handleOptimizePromptRequest(
  rawBody: unknown
): Promise<GeminiHandlerResult> {
  try {
    const ai = createGenAiClient();
    if (!ai) {
      return {
        statusCode: 503,
        body: {
          ok: false,
          error:
            'La clave GEMINI_API_KEY no está configurada en el servidor. Configurala en Settings > Secrets para usar el Optimizador de Prompts.',
        },
      };
    }

    const body =
      rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
        ? (rawBody as {
            productTitle?: string;
            categoryLabel?: string;
            rawDescription?: string;
            targetAudience?: string;
            tone?: string;
            focusKeywords?: string;
            brandContext?: string;
          })
        : {};

    const rawDescription = String(body.rawDescription || '').trim();
    const productTitle = String(body.productTitle || '').trim().slice(0, 200);
    const categoryLabel = String(body.categoryLabel || '').trim().slice(0, 120);
    const targetAudience = String(body.targetAudience || 'consumidor-final').trim();
    const tone = String(body.tone || 'persuasivo').trim();
    const focusKeywords = String(body.focusKeywords || '').trim().slice(0, 300);
    const brandContext = String(body.brandContext || 'El Pirata CBA').trim().slice(0, 120);

    if (!rawDescription || rawDescription.length < 8) {
      return {
        statusCode: 400,
        body: {
          ok: false,
          error:
            'Ingresá una descripción base de al menos 8 caracteres para optimizar.',
        },
      };
    }

    const audienceLabelMap: Record<string, string> = {
      'consumidor-final': 'Consumidor final en Argentina (compra minorista online)',
      mayorista: 'Compradores mayoristas y revendedores en Argentina',
      'ecommerce-ml':
        'Compradores de marketplace estilo Mercado Libre (comparación rápida y envío Full)',
    };
    const toneLabelMap: Record<string, string> = {
      persuasivo: 'Persuasivo orientado a conversión y beneficios claros',
      profesional: 'Profesional, claro y confiable',
      tecnico: 'Técnico detallado con énfasis en especificaciones y calidad',
      'cercano-ar':
        'Cercano en español rioplatense/argentino ("vos", directo y amigable)',
    };

    const systemInstruction = [
      `Sos un especialista senior en SEO e-commerce y copywriting de conversión para "${brandContext}" (tienda online argentina con envíos a todo el país desde Córdoba).`,
      'Transformás borradores o descripciones simples de productos en contenido optimizado para buscadores (Google y buscadores internos de marketplace) y marketing digital.',
      'Escribí siempre en español natural de Argentina (claro, sin exageraciones falsas ni promesas médicas/legales inventadas).',
      'No inventes especificaciones técnicas numéricas que no surjan del borrador o título; si faltan datos, resaltá valor de uso, practicidad, garantía y experiencia de compra.',
      'Respetá las extensiones recomendadas: Título SEO entre 45 y 68 caracteres; Meta Descripción entre 130 y 158 caracteres.',
    ].join(' ');

    const userPrompt = [
      productTitle
        ? `Título actual del producto: ${productTitle}`
        : 'Título actual: (No especificado, sugerilo en seoTitle)',
      categoryLabel ? `Categoría: ${categoryLabel}` : '',
      `Público objetivo: ${audienceLabelMap[targetAudience] || targetAudience}`,
      `Tono deseado: ${toneLabelMap[tone] || tone}`,
      focusKeywords
        ? `Palabras clave foco sugeridas por el administrador: ${focusKeywords}`
        : '',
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
                description:
                  'Título optimizado para SEO y ficha de producto (45 a 68 caracteres).',
              },
              metaDescription: {
                type: Type.STRING,
                description:
                  'Meta descripción SEO persuasiva de 130 a 158 caracteres.',
              },
              seoKeywords: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  'Lista de 6 a 10 palabras clave o frases long-tail relevantes para SEO.',
              },
              optimizedDescription: {
                type: Type.STRING,
                description:
                  'Descripción completa optimizada para SEO y conversión en e-commerce (2 a 3 párrafos bien estructurados).',
              },
              bulletHighlights: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  'Entre 4 y 6 beneficios o puntos clave de venta escaneables.',
              },
              adHeadline: {
                type: Type.STRING,
                description:
                  'Titular breve y de alto impacto para campaña publicitaria o banner.',
              },
              marketingHooks: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  'Exactamente 3 copys cortos para redes sociales, WhatsApp o anuncios.',
              },
              promptTemplateUsed: {
                type: Type.STRING,
                description:
                  'Prompt maestro reutilizable que resume el enfoque SEO y de marketing aplicado.',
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

    return {
      statusCode: 200,
      body: {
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
      },
    };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'No pudimos optimizar la descripción con Gemini en este momento.';
    return {
      statusCode: 502,
      body: {
        ok: false,
        error: message,
      },
    };
  }
}

export async function handleProductSeoRequest(
  rawBody: unknown
): Promise<GeminiHandlerResult> {
  try {
    const ai = createGenAiClient();
    if (!ai) {
      return {
        statusCode: 503,
        body: {
          ok: false,
          error:
            'La clave GEMINI_API_KEY no está configurada en el servidor. Configurala en Settings > Secrets para generar SEO con Gemini.',
        },
      };
    }

    const body =
      rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
        ? (rawBody as {
            title?: string;
            description?: string;
            categoryLabel?: string;
          })
        : {};

    const title = String(body.title || '').trim();
    const description = String(body.description || '').trim();
    const categoryLabel = String(body.categoryLabel || '').trim();

    if (title.length < 2 && description.length < 2) {
      return {
        statusCode: 400,
        body: {
          ok: false,
          error:
            'Completá al menos el nombre o una descripción breve del producto para generar el SEO.',
        },
      };
    }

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

    return {
      statusCode: 200,
      body: {
        ok: true,
        result: {
          metaDescription,
          seoTags,
        },
      },
    };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'No pudimos generar las metaetiquetas SEO con Gemini en este momento.';
    return {
      statusCode: 502,
      body: {
        ok: false,
        error: message,
      },
    };
  }
}

export async function handleRecommendationsRequest(
  rawBody: unknown
): Promise<GeminiHandlerResult> {
  try {
    const ai = createGenAiClient();
    if (!ai) {
      return {
        statusCode: 503,
        body: {
          ok: false,
          error:
            'La clave GEMINI_API_KEY no está configurada en el servidor. Configurala en Settings > Secrets para generar recomendaciones con Gemini.',
        },
      };
    }

    const body =
      rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
        ? (rawBody as {
            viewedProductIds?: unknown;
            recentSearches?: unknown;
            catalog?: unknown;
          })
        : {};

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
      return {
        statusCode: 400,
        body: {
          ok: false,
          error:
            'Enviá al menos un ID de producto visto en el historial para generar recomendaciones.',
        },
      };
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
      return {
        statusCode: 400,
        body: {
          ok: false,
          error: 'Enviá el catálogo de productos disponibles para recomendar.',
        },
      };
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
        const relationType: 'complementario' | 'similar' = rawRelation.includes(
          'complement'
        )
          ? 'complementario'
          : 'similar';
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
      return {
        statusCode: 502,
        body: {
          ok: false,
          error:
            'El modelo no devolvió IDs válidos del catálogo. Reintentá nuevamente.',
        },
      };
    }

    return {
      statusCode: 200,
      body: {
        ok: true,
        recommendations: validRecommendations,
        viewedProductIds,
        model: 'gemini-4-hydrogen',
      },
    };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'No pudimos generar recomendaciones de productos con Gemini en este momento.';
    return {
      statusCode: 502,
      body: {
        ok: false,
        error: message,
      },
    };
  }
}
