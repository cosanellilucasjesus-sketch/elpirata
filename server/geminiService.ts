import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { formatARS } from './emailService.ts';

export interface GeminiHandlerResult {
  statusCode: number;
  body: Record<string, unknown>;
}

const MAX_VISUAL_SEARCH_BASE64_CHARS = 5_500_000;
const MIN_VISUAL_SEARCH_IMAGE_BYTES = 12;
const MAX_VISUAL_SEARCH_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_VISUAL_SEARCH_CATALOG_ITEMS = 200;
const ALLOWED_VISUAL_SEARCH_MIME_REGEX = /^image\/(jpeg|png|webp|gif|heic|heif)$/i;
const DEFAULT_CATEGORIES = new Set([
  'electronica',
  'hogar',
  'herramientas',
  'iluminacion',
  'moda',
  'gaming',
  'all',
]);

function detectImageMimeFromBuffer(buf: Buffer): string | null {
  if (buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }

  // GIF: "GIF87a" / "GIF89a"
  const gifHeader = buf.toString('ascii', 0, 6);
  if (gifHeader === 'GIF87a' || gifHeader === 'GIF89a') {
    return 'image/gif';
  }

  // ISO BMFF (HEIC/HEIF): "ftyp" at offset 4
  if (buf.toString('ascii', 4, 8) === 'ftyp') {
    const brand = buf.toString('ascii', 8, 12).toLowerCase();
    if (brand === 'heic' || brand === 'heix' || brand === 'hevc' || brand === 'hevx') {
      return 'image/heic';
    }
    if (brand === 'mif1' || brand === 'msf1' || brand === 'heif') {
      return 'image/heif';
    }
  }

  return null;
}

type Base64ParseResult =
  | { ok: true; canonicalBase64: string; mimeType: string; byteLength: number }
  | { ok: false; code: string; error: string; details: string };

function parseBase64ImageInput(
  rawImageInput: string,
  declaredMimeType?: string
): Base64ParseResult {
  const trimmed = rawImageInput.trim();
  if (!trimmed) {
    return {
      ok: false,
      code: 'EMPTY_IMAGE_BASE64',
      error: 'La imagen codificada en base64 está vacía. Seleccioná o sacá una foto nuevamente.',
      details: 'El campo de imagen base64 llegó vacío después de recortar espacios.',
    };
  }

  // Soporta tanto cadena base64 pura (enviada por VisualSearchModal) como Data URL completo (incluso sin MIME)
  const dataUrlMatch = trimmed.match(/^data:([^;,]*)(?:;[^,]*)?;base64,(.*)$/is);
  const extractedMime = dataUrlMatch?.[1]?.trim().toLowerCase() || undefined;
  const rawPayload = dataUrlMatch ? dataUrlMatch[2] : trimmed;
  const normalizedUrlChars = rawPayload.includes('%')
    ? rawPayload.replace(/%2b/gi, '+').replace(/%2f/gi, '/').replace(/%3d/gi, '=')
    : rawPayload;
  const payloadPart = normalizedUrlChars
    .replace(/\s+/g, '')
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  if (!payloadPart) {
    return {
      ok: false,
      code: 'EMPTY_BASE64_PAYLOAD',
      error: 'No se encontraron datos de imagen dentro de la cadena enviada.',
      details: 'El prefijo Data URL no contenía carga útil base64 después de ";base64,".',
    };
  }

  if (payloadPart.length > MAX_VISUAL_SEARCH_BASE64_CHARS) {
    return {
      ok: false,
      code: 'BASE64_TOO_LARGE',
      error:
        'La imagen supera el tamaño máximo permitido (4 MB). Probá con una foto más liviana.',
      details: `Longitud base64 (${payloadPart.length} chars) excede el límite de ${MAX_VISUAL_SEARCH_BASE64_CHARS} caracteres.`,
    };
  }

  // Quitar padding previo y validar sintaxis estricta de base64
  const unpadded = payloadPart.replace(/=+$/, '');
  if (!unpadded) {
    return {
      ok: false,
      code: 'ONLY_PADDING_BASE64',
      error: 'La imagen enviada no contiene bytes válidos.',
      details: 'La cadena contenía únicamente caracteres de relleno "=".',
    };
  }

  if (unpadded.length % 4 === 1) {
    return {
      ok: false,
      code: 'INVALID_BASE64_LENGTH',
      error: 'La cadena base64 de la imagen está truncada o corrupta.',
      details: `Longitud base64 sin relleno inválida (${unpadded.length} chars; módulo 4 === 1).`,
    };
  }

  if (!/^[A-Za-z0-9+/]+$/.test(unpadded)) {
    const invalidMatch = unpadded.match(/[^A-Za-z0-9+/]/);
    return {
      ok: false,
      code: 'INVALID_BASE64_CHARS',
      error: 'La cadena base64 contiene caracteres inválidos y no pudo decodificarse.',
      details: `Se encontró un carácter no permitido en base64 (${JSON.stringify(invalidMatch?.[0] || '')}).`,
    };
  }

  const mod = unpadded.length % 4;
  const paddedBase64 = mod === 0 ? unpadded : unpadded + '='.repeat(4 - mod);
  const decodedBuffer = Buffer.from(paddedBase64, 'base64');

  if (decodedBuffer.byteLength < MIN_VISUAL_SEARCH_IMAGE_BYTES) {
    return {
      ok: false,
      code: 'IMAGE_TOO_SMALL',
      error: 'La imagen enviada está vacía o incompleta.',
      details: `Buffer decodificado demasiado pequeño (${decodedBuffer.byteLength} bytes; mínimo ${MIN_VISUAL_SEARCH_IMAGE_BYTES} bytes).`,
    };
  }

  if (decodedBuffer.byteLength > MAX_VISUAL_SEARCH_IMAGE_BYTES) {
    return {
      ok: false,
      code: 'IMAGE_BYTES_TOO_LARGE',
      error: 'La imagen decodificada supera el límite permitido de 4 MB.',
      details: `Tamaño decodificado (${decodedBuffer.byteLength} bytes) excede ${MAX_VISUAL_SEARCH_IMAGE_BYTES} bytes.`,
    };
  }

  // Verificar la firma binaria real para evitar desajustes entre mimeType declarado y bytes reales
  const detectedMime = detectImageMimeFromBuffer(decodedBuffer);
  if (!detectedMime) {
    const headerHex = decodedBuffer.subarray(0, 12).toString('hex');
    return {
      ok: false,
      code: 'INVALID_IMAGE_MAGIC_BYTES',
      error:
        'El archivo decodificado no es una imagen válida. Usá formato JPG, PNG, WebP o GIF.',
      details: `Cabecera binaria no reconocida como imagen (primeros bytes hex: ${headerHex}, mimeType declarado: ${declaredMimeType || extractedMime || 'ninguno'}).`,
    };
  }

  const normalizedDeclared = (declaredMimeType || extractedMime || detectedMime)
    .split(';')[0]
    .trim()
    .toLowerCase();
  const safeDeclared =
    normalizedDeclared === 'image/jpg' ? 'image/jpeg' : normalizedDeclared;

  const resolvedMimeType = ALLOWED_VISUAL_SEARCH_MIME_REGEX.test(detectedMime)
    ? detectedMime
    : safeDeclared;

  if (!ALLOWED_VISUAL_SEARCH_MIME_REGEX.test(resolvedMimeType)) {
    return {
      ok: false,
      code: 'UNSUPPORTED_IMAGE_MIME',
      error: `Formato de imagen no compatible (${resolvedMimeType}). Usá JPG, PNG, WebP o GIF.`,
      details: `El MIME resuelto "${resolvedMimeType}" no está en la lista permitida.`,
    };
  }

  return {
    ok: true,
    canonicalBase64: decodedBuffer.toString('base64'),
    mimeType: resolvedMimeType,
    byteLength: decodedBuffer.byteLength,
  };
}

function logVisualSearch400(
  code: string,
  details: string,
  meta?: Record<string, unknown>
): void {
  console.warn('[api/visual-search] 400 Bad Request:', {
    code,
    details,
    ...meta,
  });
}

function formatGeminiVisualSearchError(err: unknown): {
  statusCode: number;
  code: string;
  message: string;
  details: string;
} {
  const rawMessage = err instanceof Error ? err.message : String(err || '');
  let extractedMessage = rawMessage;
  let apiCode: number | undefined;

  try {
    const parsed = JSON.parse(rawMessage) as {
      error?: { code?: number; message?: string; status?: string };
    };
    if (parsed?.error) {
      apiCode = typeof parsed.error.code === 'number' ? parsed.error.code : undefined;
      if (parsed.error.message) {
        extractedMessage = parsed.error.message;
      }
    }
  } catch {
    // rawMessage is not JSON
  }

  const lower = extractedMessage.toLowerCase();
  if (
    apiCode === 400 ||
    lower.includes('unable to process input image') ||
    lower.includes('invalid_argument')
  ) {
    return {
      statusCode: 400,
      code: 'GEMINI_INVALID_IMAGE',
      message:
        'Gemini no pudo decodificar la imagen enviada. Probá con otra foto en formato JPG, PNG o WebP.',
      details: extractedMessage || 'INVALID_ARGUMENT desde Gemini API.',
    };
  }
  if (apiCode === 403 || lower.includes('permission_denied') || lower.includes('api_key')) {
    return {
      statusCode: 503,
      code: 'GEMINI_AUTH_ERROR',
      message:
        'La clave de Gemini no tiene permisos válidos en el servidor. Revisá GEMINI_API_KEY en Settings > Secrets.',
      details: extractedMessage,
    };
  }
  if (apiCode === 429 || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      statusCode: 429,
      code: 'GEMINI_RATE_LIMITED',
      message:
        'El servicio de búsqueda visual recibió demasiadas solicitudes. Intentá nuevamente en unos segundos.',
      details: extractedMessage,
    };
  }

  return {
    statusCode: 502,
    code: 'GEMINI_UPSTREAM_ERROR',
    message: 'No pudimos analizar la imagen en este momento. Intentá nuevamente.',
    details: extractedMessage || 'Error desconocido al invocar Gemini.',
  };
}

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
    let parsedRawBody: unknown = rawBody;
    if (typeof parsedRawBody === 'string') {
      const trimmedBody = parsedRawBody.trim();
      if (!trimmedBody) {
        const details = 'El cuerpo de texto recibido estaba vacío.';
        logVisualSearch400('EMPTY_REQUEST_BODY', details);
        return {
          statusCode: 400,
          body: {
            ok: false,
            code: 'EMPTY_REQUEST_BODY',
            error: 'El cuerpo de la solicitud está vacío.',
            details,
          },
        };
      }
      try {
        parsedRawBody = JSON.parse(trimmedBody);
      } catch (parseErr) {
        const details =
          parseErr instanceof Error
            ? `JSON inválido: ${parseErr.message}`
            : 'No se pudo parsear el cuerpo como JSON.';
        logVisualSearch400('INVALID_JSON_BODY', details);
        return {
          statusCode: 400,
          body: {
            ok: false,
            code: 'INVALID_JSON_BODY',
            error: 'El cuerpo de la solicitud debe ser un objeto JSON válido.',
            details,
          },
        };
      }
    }

    if (!parsedRawBody || typeof parsedRawBody !== 'object' || Array.isArray(parsedRawBody)) {
      const details = `Tipo de cuerpo inesperado: ${
        Array.isArray(parsedRawBody) ? 'array' : typeof parsedRawBody
      }.`;
      logVisualSearch400('INVALID_BODY_OBJECT', details);
      return {
        statusCode: 400,
        body: {
          ok: false,
          code: 'INVALID_BODY_OBJECT',
          error: 'El cuerpo de la solicitud debe ser un objeto JSON válido.',
          details,
        },
      };
    }

    const body = parsedRawBody as {
      imageBase64?: unknown;
      image64?: unknown;
      image?: unknown;
      dataUrl?: unknown;
      mimeType?: unknown;
      catalog?: unknown;
    };

    const rawImageCandidate =
      typeof body.imageBase64 === 'string'
        ? body.imageBase64
        : typeof body.image64 === 'string'
          ? body.image64
          : typeof body.dataUrl === 'string'
            ? body.dataUrl
            : typeof body.image === 'string'
              ? body.image
              : null;

    if (rawImageCandidate === null) {
      const receivedKeys = Object.keys(body);
      const details = `Falta una cadena base64 válida en imageBase64/image64. Claves recibidas: [${receivedKeys.join(', ')}].`;
      logVisualSearch400('MISSING_IMAGE_BASE64', details, { receivedKeys });
      return {
        statusCode: 400,
        body: {
          ok: false,
          code: 'MISSING_IMAGE_BASE64',
          error:
            'Falta el campo imageBase64 con la imagen codificada en base64 para analizar.',
          details,
        },
      };
    }

    if (body.mimeType !== undefined && typeof body.mimeType !== 'string') {
      const details = `Se esperaba mimeType como string y se recibió ${typeof body.mimeType}.`;
      logVisualSearch400('INVALID_MIME_TYPE_FIELD', details);
      return {
        statusCode: 400,
        body: {
          ok: false,
          code: 'INVALID_MIME_TYPE_FIELD',
          error: 'El campo mimeType debe ser una cadena de texto válida.',
          details,
        },
      };
    }

    if (body.catalog !== undefined && !Array.isArray(body.catalog)) {
      const details = `Se esperaba catalog como array y se recibió ${typeof body.catalog}.`;
      logVisualSearch400('INVALID_CATALOG_FIELD', details);
      return {
        statusCode: 400,
        body: {
          ok: false,
          code: 'INVALID_CATALOG_FIELD',
          error: 'El campo catalog debe ser una lista de productos.',
          details,
        },
      };
    }

    const parsedImage = parseBase64ImageInput(
      rawImageCandidate,
      typeof body.mimeType === 'string' ? body.mimeType : undefined
    );

    if (parsedImage.ok === false) {
      logVisualSearch400(parsedImage.code, parsedImage.details, {
        declaredMimeType:
          typeof body.mimeType === 'string' ? body.mimeType : undefined,
        rawLength: rawImageCandidate.length,
      });
      return {
        statusCode: 400,
        body: {
          ok: false,
          code: parsedImage.code,
          error: parsedImage.error,
          details: parsedImage.details,
        },
      };
    }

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

    const rawCatalog = Array.isArray(body.catalog) ? body.catalog : [];
    const catalogList: Array<{
      id: string;
      title: string;
      category: string;
      categoryLabel: string;
    }> = [];
    const catalogIdSet = new Set<string>();
    const allowedCategories = new Set<string>(DEFAULT_CATEGORIES);

    for (const rawItem of rawCatalog) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const item = rawItem as Record<string, unknown>;
      const id = String(item.id ?? '').trim().slice(0, 64);
      const title = String(item.title ?? '').replace(/\s+/g, ' ').trim().slice(0, 160);
      if (!id || !title || catalogIdSet.has(id)) continue;
      const category = String(item.category ?? '').trim().toLowerCase().slice(0, 60);
      if (category) allowedCategories.add(category);
      catalogIdSet.add(id);
      catalogList.push({
        id,
        title,
        category,
        categoryLabel: String(item.categoryLabel ?? item.category ?? '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 80),
      });
      if (catalogList.length >= MAX_VISUAL_SEARCH_CATALOG_ITEMS) break;
    }

    const catalogText = catalogList
      .map(
        (item) =>
          `- ID: ${item.id} | Categoría: ${item.category || 'general'} (${
            item.categoryLabel || item.category || 'General'
          }) | Título: ${item.title}`
      )
      .join('\n');

    const categoryOptionsText = Array.from(allowedCategories).join(', ');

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
      `- suggestedCategory: el ID de categoría más cercano (${categoryOptionsText}) o "all" si no aplica.`,
      '- matchedProductIds: lista ordenada (máximo 4 IDs exactos del catálogo provisto) de los productos que mejor coincidan visualmente o funcionalmente con la foto. Si ninguno coincide de forma directa, incluí los más cercanos por categoría o dejá [] si el catálogo está vacío.',
      '- confidence: "alta", "media" o "baja".',
    ].join('\n');

    const runVisualSearch = async () =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: parsedImage.mimeType,
                  data: parsedImage.canonicalBase64,
                },
              },
              { text: prompt },
            ],
          },
        ],
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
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
        const formatted = formatGeminiVisualSearchError(err);
        if (formatted.statusCode === 400 || formatted.statusCode === 503) {
          break;
        }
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

    let parsed: {
      detectedObject?: unknown;
      searchQuery?: unknown;
      suggestedCategory?: unknown;
      matchedProductIds?: unknown;
      confidence?: unknown;
    } = {};

    try {
      const candidate = JSON.parse(rawText || '{}');
      if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
        parsed = candidate;
      }
    } catch {
      return {
        statusCode: 502,
        body: {
          ok: false,
          error:
            'No pudimos interpretar la respuesta del análisis visual. Intentá nuevamente.',
        },
      };
    }

    const detectedObject =
      String(parsed.detectedObject || 'Artículo detectado')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 120) || 'Artículo detectado';

    const searchQuery =
      String(parsed.searchQuery || detectedObject)
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 80) || detectedObject;

    const rawSuggestedCategory = String(parsed.suggestedCategory || 'all')
      .trim()
      .toLowerCase()
      .slice(0, 60);
    const suggestedCategory = allowedCategories.has(rawSuggestedCategory)
      ? rawSuggestedCategory
      : 'all';

    const seenMatchedIds = new Set<string>();
    const matchedProductIds: string[] = [];
    if (Array.isArray(parsed.matchedProductIds)) {
      for (const rawId of parsed.matchedProductIds) {
        const id = String(rawId ?? '').trim();
        if (!id || seenMatchedIds.has(id)) continue;
        if (catalogIdSet.size > 0 && !catalogIdSet.has(id)) continue;
        seenMatchedIds.add(id);
        matchedProductIds.push(id);
        if (matchedProductIds.length >= 6) break;
      }
    }

    const rawConfidence = String(parsed.confidence || 'media')
      .trim()
      .toLowerCase();
    const confidence =
      rawConfidence === 'alta' || rawConfidence === 'high'
        ? 'alta'
        : rawConfidence === 'baja' || rawConfidence === 'low'
        ? 'baja'
        : 'media';

    return {
      statusCode: 200,
      body: {
        ok: true,
        detectedObject,
        searchQuery,
        suggestedCategory,
        matchedProductIds,
        confidence,
      },
    };
  } catch (err) {
    const formatted = formatGeminiVisualSearchError(err);
    if (formatted.statusCode === 400) {
      logVisualSearch400(formatted.code, formatted.details);
    } else {
      console.error(`[api/visual-search] ${formatted.statusCode} Error:`, {
        code: formatted.code,
        details: formatted.details,
      });
    }
    return {
      statusCode: formatted.statusCode,
      body: {
        ok: false,
        code: formatted.code,
        error: formatted.message,
        details: formatted.details,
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
