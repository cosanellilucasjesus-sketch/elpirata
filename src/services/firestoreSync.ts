import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  onSnapshot,
  query,
  where,
  orderBy,
  documentId,
  limit,
  startAfter,
  writeBatch,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
  Query,
  QuerySnapshot,
  QueryDocumentSnapshot,
  DocumentData,
  DocumentReference,
  DocumentSnapshot,
} from 'firebase/firestore';

export const DEFAULT_PRODUCTS_PAGE_LIMIT = 200;
export const DEFAULT_ORDERS_PAGE_LIMIT = 60;
export const DEFAULT_IMAGES_PAGE_LIMIT = 40;
export const DEFAULT_REVIEWS_PAGE_LIMIT = 40;
export const DEFAULT_QUESTIONS_PAGE_LIMIT = 50;
export const DEFAULT_ADMIN_QUESTIONS_PAGE_LIMIT = 60;

export interface FirestorePageMeta {
  hasMore: boolean;
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
}
import {
  db,
  OperationType,
  handleFirestoreError,
} from '../firebase';
import {
  Product,
  ProductCardBackgroundConfig,
  CategoryItem,
  UploadedImage,
  Order,
  OrderPaymentStatus,
  CartItem,
  PriceAlertPreference,
  Question,
  Review,
} from '../types';
import { normalizeProductCardBackground } from '../config/productCardCustomization';
import {
  applyCardPaletteToCatalogProducts,
  migrateProductsWithThematicTextures,
  RetroactivePaletteApplyOptions,
} from '../utils/productTextureMigration';
import { AuthUser } from '../components/AuthModal';
import {
  HeroBannerSettings,
  normalizeHeroDesignStyle,
  normalizeHeroStyleConfig,
  sanitizeHeroOverlayLayout,
} from '../config/heroBannerConfig';
import {
  CategoryBannerConfig,
  CategoryBannersMap,
} from '../config/categoryBannerConfig';
import {
  PromoBannerGridConfig,
  sanitizePirataPlusConfig,
  sanitizeVisualCategoriesSectionStyle,
} from '../components/PromoBannerGrid';
import {
  SeoSettings,
  StoreSettings,
  mergePirataBusinessInfo,
} from '../data/adminMockData';
import {
  mergeOrderEmailTemplates,
  ORDER_EMAIL_TEMPLATE_STATUSES,
  OrderEmailTemplatesMap,
} from '../utils/emailTemplates';
import { sanitizeHexColor } from '../utils/badgeColors';
import { normalizeCategoryCarouselTexture } from '../utils/pirateTextureTypes';
import { normalizeFlashTimerColor } from '../utils/timerTheme';
import { sanitizeCloudinaryVideoConfig } from '../utils/video';
import { compressDataUrlForFirestore } from './imageCompression';

const DEFAULT_FALLBACK_IMAGE = '/src/assets/images/smartphone_flagship_1794503214082.jpg';
const MAX_DOC_BYTES = 900_000;
const MAX_MEDIA_CHARS = 280_000;
const MAX_GALLERY_IMAGE_CHARS = 420_000;

export function sanitizeId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 128);
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

function clampString(value: unknown, maxLen: number, fallback = ''): string {
  const str = typeof value === 'string' ? value : fallback;
  return str.length > maxLen ? str.slice(0, maxLen) : str;
}

function stripUndefinedDeep<T>(val: T): T {
  if (Array.isArray(val)) {
    return val
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (val && typeof val === 'object' && !(val instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return val;
}

export function estimateUtf8Bytes(payload: unknown): number {
  try {
    return new Blob([JSON.stringify(payload)]).size;
  } catch {
    return JSON.stringify(payload).length * 2;
  }
}

export async function sanitizeMediaForCloud(
  rawUrl: string | undefined,
  maxChars = MAX_MEDIA_CHARS
): Promise<{ url: string; skippedOversize: boolean }> {
  const url = (rawUrl || '').trim();
  if (!url) return { url: '', skippedOversize: false };
  if (url.startsWith('blob:')) {
    return { url: '', skippedOversize: true };
  }
  if (url.startsWith('data:video/')) {
    if (url.length > maxChars) {
      return { url: '', skippedOversize: true };
    }
    return { url, skippedOversize: false };
  }
  if (url.startsWith('data:image/')) {
    if (url.startsWith('data:image/svg+xml')) {
      return url.length > maxChars
        ? { url: '', skippedOversize: true }
        : { url, skippedOversize: false };
    }
    if (typeof document === 'undefined') {
      return url.length > maxChars
        ? { url: '', skippedOversize: true }
        : { url, skippedOversize: false };
    }
    try {
      const result = await compressDataUrlForFirestore(url, {
        maxChars,
        optimizeNonWebpAboveChars: 48_000,
      });
      if (result.dataUrl && result.dataUrl.length <= maxChars) {
        return { url: result.dataUrl, skippedOversize: false };
      }
      return { url: '', skippedOversize: true };
    } catch {
      return url.length <= maxChars
        ? { url, skippedOversize: false }
        : { url: '', skippedOversize: true };
    }
  }
  if (url.length > maxChars) {
    return { url: url.slice(0, maxChars), skippedOversize: true };
  }
  return { url, skippedOversize: false };
}

function sanitizeSyncMediaSync(url: string | undefined, maxChars = MAX_MEDIA_CHARS): string {
  const clean = (url || '').trim();
  if (!clean || clean.startsWith('blob:')) return '';
  if (clean.length > maxChars) return '';
  return clean;
}

async function sanitizeCardBackgroundForCloud(
  raw: unknown
): Promise<{
  config?: ProductCardBackgroundConfig;
  skippedOversizeMedia: boolean;
}> {
  const normalized =
    raw && typeof raw === 'object'
      ? normalizeProductCardBackground(
          raw as Partial<ProductCardBackgroundConfig>
        )
      : undefined;
  if (!normalized) {
    return { config: undefined, skippedOversizeMedia: false };
  }

  let skippedOversizeMedia = false;
  let customImageUrl = normalized.customImageUrl;

  if (normalized.mode === 'custom') {
    const mediaRes = await sanitizeMediaForCloud(
      normalized.customImageUrl,
      MAX_MEDIA_CHARS
    );
    if (mediaRes.skippedOversize) {
      skippedOversizeMedia = true;
    }
    if (!mediaRes.url) {
      return { config: undefined, skippedOversizeMedia };
    }
    customImageUrl = mediaRes.url;
  } else {
    customImageUrl = undefined;
  }

  const sanitized = stripUndefinedDeep({
    mode: normalized.mode,
    textureId: normalized.textureId
      ? clampString(normalized.textureId, 64)
      : undefined,
    visualStyleId: normalized.visualStyleId
      ? clampString(normalized.visualStyleId, 64)
      : undefined,
    palettePresetId: normalized.palettePresetId
      ? clampString(normalized.palettePresetId, 64)
      : undefined,
    cardBgColor: sanitizeHexColor(normalized.cardBgColor),
    cardBgColorEnd: sanitizeHexColor(normalized.cardBgColorEnd),
    cardBorderColor: sanitizeHexColor(normalized.cardBorderColor),
    customImageUrl,
    customDesignName: normalized.customDesignName
      ? clampString(normalized.customDesignName, 120)
      : undefined,
    resolutionLabel: normalized.resolutionLabel
      ? clampString(normalized.resolutionLabel, 40)
      : undefined,
    opacity: normalized.opacity,
    scrimStrength: normalized.scrimStrength,
    fit: normalized.fit,
    imageSurface: normalized.imageSurface,
    tone: normalized.tone,
    detectedTone: normalized.detectedTone,
  }) as ProductCardBackgroundConfig;

  return { config: sanitized, skippedOversizeMedia };
}

export async function buildProductPayload(product: Product): Promise<{
  id: string;
  fields: Record<string, unknown>;
  skippedOversizeMedia: boolean;
}> {
  const id = sanitizeId(product.id, 'PIR');
  let skippedOversizeMedia = false;

  const primaryMedia = await sanitizeMediaForCloud(
    typeof product.image === 'string' ? product.image : undefined,
    MAX_MEDIA_CHARS
  );
  if (primaryMedia.skippedOversize) skippedOversizeMedia = true;
  const safeImage = primaryMedia.url || DEFAULT_FALLBACK_IMAGE;

  const safeAdditional: string[] = [];
  for (const extra of (Array.isArray(product.additionalImages) ? product.additionalImages : []).slice(0, 10)) {
    if (typeof extra !== 'string') continue;
    const res = await sanitizeMediaForCloud(extra, MAX_MEDIA_CHARS);
    if (res.skippedOversize) skippedOversizeMedia = true;
    if (res.url && !safeAdditional.includes(res.url)) {
      safeAdditional.push(res.url);
    }
  }

  let safeVideoUrl: string | undefined;
  if (typeof product.videoUrl === 'string' && product.videoUrl.trim()) {
    const vidRes = await sanitizeMediaForCloud(product.videoUrl, MAX_MEDIA_CHARS);
    if (vidRes.skippedOversize) skippedOversizeMedia = true;
    if (vidRes.url) safeVideoUrl = vidRes.url;
  }

  const safeSpecs = (Array.isArray(product.specs) ? product.specs : []).slice(0, 30).map((s) => ({
    name: clampString(String(s?.name ?? ''), 120),
    value: clampString(String(s?.value ?? ''), 300),
  }));

  const safeVariants = (Array.isArray(product.variants) ? product.variants : [])
    .map((v) => clampString(String(v ?? ''), 120).trim())
    .filter(Boolean)
    .slice(0, 20);

  const safeCurrency =
    product.currency === 'ARS' || product.currency === 'USD' || product.currency === '$'
      ? product.currency
      : '$';

  const safeCondition =
    product.condition === 'Nuevo' || product.condition === 'Importado Directo'
      ? product.condition
      : 'Importado Directo';

  const safeTitle =
    clampString(String(product.title ?? '').trim() || 'Artículo importado', 200);
  const safeCategoryLabel =
    clampString(String(product.categoryLabel ?? '').trim() || 'General', 120);

  const fields: Record<string, unknown> = {
    id,
    title: safeTitle,
    price: Math.max(0, Number(product.price) || 0),
    currency: safeCurrency,
    installments: {
      quantity: Math.max(1, Number(product.installments?.quantity) || 6),
      amount: Math.max(0, Number(product.installments?.amount) || 0),
      hasInterest: Boolean(product.installments?.hasInterest),
    },
    image: safeImage,
    category: sanitizeId(typeof product.category === 'string' ? product.category : 'general', 'cat'),
    categoryLabel: safeCategoryLabel,
    condition: safeCondition,
    soldQuantity: Math.max(0, Number(product.soldQuantity) || 0),
    rating: Math.min(5, Math.max(0, Number(product.rating) || 5)),
    reviewCount: Math.max(0, Number(product.reviewCount) || 0),
    isFull: Boolean(product.isFull),
    freeShipping: Boolean(product.freeShipping),
    shippingEstimation: clampString(
      typeof product.shippingEstimation === 'string'
        ? product.shippingEstimation
        : 'Despacho desde Córdoba',
      200
    ),
    isActive: product.isActive !== false,
    stock: Math.max(0, Number(product.stock) || 0),
    seller: stripUndefinedDeep({
      name: clampString(
        typeof product.seller?.name === 'string' && product.seller.name.trim()
          ? product.seller.name
          : 'EL PIRATA CBA · IMPORTACIONES',
        120
      ),
      level: clampString(
        typeof product.seller?.level === 'string' && product.seller.level.trim()
          ? product.seller.level
          : 'Importador Directo Verificado',
        120
      ),
      reputationScore: Number(product.seller?.reputationScore) || 5,
      salesLast60Days: Number(product.seller?.salesLast60Days) || 0,
      goodAttention: product.seller?.goodAttention !== false,
      dispatchOnTime: product.seller?.dispatchOnTime !== false,
    }),
    specs: safeSpecs,
    description: clampString(typeof product.description === 'string' ? product.description : '', 5000),
  };

  if (
    typeof product.originalPrice === 'number' &&
    Number.isFinite(product.originalPrice) &&
    product.originalPrice > 0
  ) {
    fields.originalPrice = product.originalPrice;
  }
  if (typeof product.wholesaleNote === 'string' && product.wholesaleNote.trim()) {
    fields.wholesaleNote = clampString(product.wholesaleNote.trim(), 300);
  }
  if (safeAdditional.length > 0) {
    fields.additionalImages = safeAdditional;
  }
  if (safeVideoUrl) {
    fields.videoUrl = safeVideoUrl;
  }
  const safeOfferColor = sanitizeHexColor(product.offerBadgeColor);
  if (safeOfferColor) {
    fields.offerBadgeColor = safeOfferColor;
  }
  const safeShippingColor = sanitizeHexColor(product.freeShippingBadgeColor);
  if (safeShippingColor) {
    fields.freeShippingBadgeColor = safeShippingColor;
  }
  if (typeof product.isBestSeller === 'boolean') {
    fields.isBestSeller = product.isBestSeller;
  }
  if (safeVariants.length > 0) {
    fields.variants = safeVariants;
  }

  const safeSeoMeta = clampString(
    typeof product.seoMetaDescription === 'string' ? product.seoMetaDescription.trim() : '',
    320
  );
  if (safeSeoMeta) {
    fields.seoMetaDescription = safeSeoMeta;
  }

  const safeSeoTags = Array.from(
    new Set(
      (Array.isArray(product.seoTags) ? product.seoTags : [])
        .map((t) => clampString(String(t || '').trim(), 80))
        .filter(Boolean)
    )
  ).slice(0, 20);
  if (safeSeoTags.length > 0) {
    fields.seoTags = safeSeoTags;
  }

  const cardBgRes = await sanitizeCardBackgroundForCloud(product.cardBackground);
  if (cardBgRes.skippedOversizeMedia) skippedOversizeMedia = true;
  if (cardBgRes.config) {
    fields.cardBackground = cardBgRes.config;
  }

  // Enforce < 900 KB document limit
  if (estimateUtf8Bytes(fields) > MAX_DOC_BYTES && Array.isArray(fields.additionalImages)) {
    fields.additionalImages = (fields.additionalImages as string[]).slice(0, 2);
  }

  return { id, fields, skippedOversizeMedia };
}

const PRODUCT_ALLOWED_KEYS = new Set([
  'id',
  'title',
  'price',
  'originalPrice',
  'wholesaleNote',
  'currency',
  'installments',
  'image',
  'additionalImages',
  'videoUrl',
  'category',
  'categoryLabel',
  'condition',
  'soldQuantity',
  'rating',
  'reviewCount',
  'isFull',
  'freeShipping',
  'shippingEstimation',
  'offerBadgeColor',
  'freeShippingBadgeColor',
  'isBestSeller',
  'isActive',
  'variants',
  'stock',
  'seller',
  'specs',
  'description',
  'seoMetaDescription',
  'seoTags',
  'cardBackground',
  'createdAt',
  'updatedAt',
]);

const PRODUCT_OPTIONAL_KEYS = [
  'originalPrice',
  'wholesaleNote',
  'additionalImages',
  'videoUrl',
  'offerBadgeColor',
  'freeShippingBadgeColor',
  'isBestSeller',
  'variants',
  'seoMetaDescription',
  'seoTags',
  'cardBackground',
] as const;

function isFirestoreTimestampValue(val: unknown): boolean {
  if (!val || typeof val !== 'object') return false;
  if (val instanceof Timestamp) return true;
  const candidate = val as { toMillis?: unknown; seconds?: unknown };
  return (
    typeof candidate.toMillis === 'function' ||
    typeof candidate.seconds === 'number'
  );
}

function canUpdateProductInPlace(
  existingData: DocumentData | undefined,
  docId: string
): boolean {
  if (!existingData || typeof existingData !== 'object') return false;
  if (existingData.id !== docId) return false;
  if (!isFirestoreTimestampValue(existingData.createdAt)) return false;
  return Object.keys(existingData).every((k) => PRODUCT_ALLOWED_KEYS.has(k));
}

function buildProductUpdatePayload(
  fields: Record<string, unknown>
): Record<string, unknown> {
  const updatePayload: Record<string, unknown> = {
    ...fields,
    updatedAt: serverTimestamp(),
  };
  delete updatePayload.id;
  for (const key of PRODUCT_OPTIONAL_KEYS) {
    if (!(key in fields)) {
      updatePayload[key] = deleteField();
    }
  }
  return updatePayload;
}

interface PreparedProductWrite {
  ref: DocumentReference<DocumentData>;
  mode: 'create' | 'update' | 'repair';
  fields: Record<string, unknown>;
}

async function writeSinglePreparedProduct(item: PreparedProductWrite): Promise<void> {
  if (item.mode === 'create') {
    await setDoc(item.ref, {
      ...item.fields,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return;
  }

  if (item.mode === 'update') {
    try {
      await updateDoc(item.ref, buildProductUpdatePayload(item.fields));
      return;
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      const msg = err instanceof Error ? err.message : String(err);
      if (!code.includes('permission-denied') && !msg.includes('Missing or insufficient permissions')) {
        throw err;
      }
      // Existing document violates an immutable/legacy invariant; repair via delete + recreate
      await deleteDoc(item.ref);
      await setDoc(item.ref, {
        ...item.fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    }
  }

  await deleteDoc(item.ref);
  await setDoc(item.ref, {
    ...item.fields,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

async function commitPreparedProductWrites(
  items: PreparedProductWrite[]
): Promise<void> {
  const chunkSize = 20;
  for (let i = 0; i < items.length; i += chunkSize) {
    const slice = items.slice(i, i + chunkSize);
    const repairItems = slice.filter((item) => item.mode === 'repair');
    const batchItems = slice.filter((item) => item.mode !== 'repair');

    if (batchItems.length > 0) {
      const batch = writeBatch(db);
      for (const item of batchItems) {
        if (item.mode === 'update') {
          batch.update(item.ref, buildProductUpdatePayload(item.fields));
        } else {
          batch.set(item.ref, {
            ...item.fields,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
      try {
        await batch.commit();
      } catch {
        for (const item of batchItems) {
          await writeSinglePreparedProduct(item);
        }
      }
    }

    for (const item of repairItems) {
      await writeSinglePreparedProduct(item);
    }
  }
}

export async function saveProductToFirestore(
  product: Product
): Promise<{ skippedOversizeMedia: boolean }> {
  const { id, fields, skippedOversizeMedia } = await buildProductPayload(product);
  const ref = doc(db, 'products', id);
  try {
    const snap: DocumentSnapshot<DocumentData> = await getDoc(ref);
    const mode: PreparedProductWrite['mode'] = !snap.exists()
      ? 'create'
      : canUpdateProductInPlace(snap.data(), id)
        ? 'update'
        : 'repair';
    await writeSinglePreparedProduct({ ref, mode, fields });
    return { skippedOversizeMedia };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${id}`);
  }
}

export async function saveProductsBulkToFirestore(
  products: Product[]
): Promise<{ skippedOversizeMedia: boolean }> {
  let skippedOversizeMedia = false;
  try {
    const prepared: PreparedProductWrite[] = [];
    for (const prod of products) {
      const payload = await buildProductPayload(prod);
      if (payload.skippedOversizeMedia) skippedOversizeMedia = true;
      const ref = doc(db, 'products', payload.id);
      const snap = await getDoc(ref);
      const mode: PreparedProductWrite['mode'] = !snap.exists()
        ? 'create'
        : canUpdateProductInPlace(snap.data(), payload.id)
          ? 'update'
          : 'repair';
      prepared.push({ ref, mode, fields: payload.fields });
    }

    await commitPreparedProductWrites(prepared);
    return { skippedOversizeMedia };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }
}

export async function migrateExistingProductsTexturesInFirestore(options?: {
  overwriteExistingTextures?: boolean;
}): Promise<{
  totalScanned: number;
  migratedCount: number;
  skippedCount: number;
  breakdown: Record<string, number>;
}> {
  let totalScanned = 0;
  let migratedCount = 0;
  let skippedCount = 0;
  const breakdown: Record<string, number> = {};

  try {
    let lastDoc: QueryDocumentSnapshot<DocumentData> | null = null;
    const pageLimit = DEFAULT_PRODUCTS_PAGE_LIMIT;

    while (true) {
      const q: Query<DocumentData> = lastDoc
        ? query(
            collection(db, 'products'),
            orderBy(documentId()),
            startAfter(lastDoc),
            limit(pageLimit)
          )
        : query(
            collection(db, 'products'),
            orderBy(documentId()),
            limit(pageLimit)
          );

      const snap: QuerySnapshot<DocumentData> = await getDocs(q);
      if (snap.empty) break;

      totalScanned += snap.docs.length;
      const docMetaById = new Map<
        string,
        { docId: string; rawData: DocumentData }
      >();
      const batchProducts: Product[] = snap.docs.map(
        (d: QueryDocumentSnapshot<DocumentData>) => {
          const data = d.data();
          const productId = sanitizeId(String(d.id || data.id || ''), 'PIR');
          docMetaById.set(productId, { docId: d.id, rawData: data });
          return {
            ...data,
            id: productId,
          } as Product;
        }
      );

      const migration = migrateProductsWithThematicTextures(batchProducts, options);
      skippedCount += migration.skippedCount;

      for (const [key, count] of Object.entries(migration.breakdown)) {
        breakdown[key] = (breakdown[key] || 0) + count;
      }

      if (migration.updatedProducts.length > 0) {
        const preparedWrites: PreparedProductWrite[] = [];
        for (const updatedProd of migration.updatedProducts) {
          const meta = docMetaById.get(updatedProd.id);
          const targetDocId = meta?.docId || sanitizeId(updatedProd.id, 'PIR');
          const sanitizedPayload = await buildProductPayload({
            ...updatedProd,
            id: targetDocId,
          });
          const canUpdate =
            Boolean(meta) &&
            canUpdateProductInPlace(meta?.rawData, sanitizedPayload.id) &&
            meta?.docId === sanitizedPayload.id;
          preparedWrites.push({
            ref: doc(db, 'products', sanitizedPayload.id),
            mode: canUpdate ? 'update' : 'repair',
            fields: sanitizedPayload.fields,
          });
          migratedCount += 1;
        }

        if (preparedWrites.length > 0) {
          await commitPreparedProductWrites(preparedWrites);
        }
      }

      if (snap.docs.length < pageLimit) break;
      lastDoc = snap.docs[snap.docs.length - 1];
    }

    return {
      totalScanned,
      migratedCount,
      skippedCount,
      breakdown,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }
}

export async function applyCardPaletteToFirestoreProducts(
  paletteConfig: ProductCardBackgroundConfig | undefined,
  options: RetroactivePaletteApplyOptions = { scope: 'full', preserveCustomUploads: true }
): Promise<{
  totalScanned: number;
  updatedCount: number;
  skippedCount: number;
}> {
  let totalScanned = 0;
  let updatedCount = 0;
  let skippedCount = 0;

  try {
    let lastDoc: QueryDocumentSnapshot<DocumentData> | null = null;
    const pageLimit = DEFAULT_PRODUCTS_PAGE_LIMIT;

    while (true) {
      const q: Query<DocumentData> = lastDoc
        ? query(
            collection(db, 'products'),
            orderBy(documentId()),
            startAfter(lastDoc),
            limit(pageLimit)
          )
        : query(
            collection(db, 'products'),
            orderBy(documentId()),
            limit(pageLimit)
          );

      const snap: QuerySnapshot<DocumentData> = await getDocs(q);
      if (snap.empty) break;

      totalScanned += snap.docs.length;
      const docMetaById = new Map<
        string,
        { docId: string; rawData: DocumentData }
      >();
      const batchProducts: Product[] = snap.docs.map(
        (d: QueryDocumentSnapshot<DocumentData>) => {
          const data = d.data();
          const productId = sanitizeId(String(d.id || data.id || ''), 'PIR');
          docMetaById.set(productId, { docId: d.id, rawData: data });
          return {
            ...data,
            id: productId,
          } as Product;
        }
      );

      const applied = applyCardPaletteToCatalogProducts(
        batchProducts,
        paletteConfig,
        options
      );
      skippedCount += applied.skippedCount;

      if (applied.updatedProducts.length > 0) {
        const preparedWrites: PreparedProductWrite[] = [];
        for (const updatedProd of applied.updatedProducts) {
          const meta = docMetaById.get(updatedProd.id);
          const targetDocId = meta?.docId || sanitizeId(updatedProd.id, 'PIR');
          const sanitizedPayload = await buildProductPayload({
            ...updatedProd,
            id: targetDocId,
          });
          const canUpdate =
            Boolean(meta) &&
            canUpdateProductInPlace(meta?.rawData, sanitizedPayload.id) &&
            meta?.docId === sanitizedPayload.id;
          preparedWrites.push({
            ref: doc(db, 'products', sanitizedPayload.id),
            mode: canUpdate ? 'update' : 'repair',
            fields: sanitizedPayload.fields,
          });
          updatedCount += 1;
        }

        if (preparedWrites.length > 0) {
          await commitPreparedProductWrites(preparedWrites);
        }
      }

      if (snap.docs.length < pageLimit) break;
      lastDoc = snap.docs[snap.docs.length - 1];
    }

    return {
      totalScanned,
      updatedCount,
      skippedCount,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }
}

export async function deleteProductFromFirestore(productId: string): Promise<void> {
  const id = sanitizeId(productId);
  try {
    await deleteDoc(doc(db, 'products', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${id}`);
  }
}

export async function saveCategoryToFirestore(
  category: CategoryItem,
  order: number
): Promise<void> {
  const id = sanitizeId(category.id, 'cat');
  if (id === 'all') return;
  const ref = doc(db, 'categories', id);
  const label = clampString(category.label.trim() || id, 120);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        label,
        order: Math.max(0, order),
        isPublic: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id,
        label,
        order: Math.max(0, order),
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${id}`);
  }
}

export async function deleteCategoryFromFirestore(categoryId: string): Promise<void> {
  const id = sanitizeId(categoryId);
  if (id === 'all') return;
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${id}`);
  }
}

const MEDIA_KEY_SET = new Set([
  'image',
  'backgroundImage',
  'videoUrl',
  'mobileImage',
  'mobileVideoUrl',
  'heroBackgroundImage',
]);

async function sanitizeOverrideMediaDeep(
  value: unknown,
  onSkip: () => void,
  maxBytes = 140_000
): Promise<unknown> {
  if (value === null || value === undefined) return undefined;
  if (Array.isArray(value)) {
    const out: unknown[] = [];
    for (const item of value) {
      if (typeof item === 'string' && (item.startsWith('data:') || item.startsWith('blob:') || item.startsWith('http'))) {
        const res = await sanitizeMediaForCloud(item, maxBytes);
        if (res.skippedOversize) onSkip();
        out.push(res.url);
      } else {
        out.push(await sanitizeOverrideMediaDeep(item, onSkip, maxBytes));
      }
    }
    return out;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      if (MEDIA_KEY_SET.has(k) && typeof v === 'string') {
        if (!v) {
          out[k] = '';
        } else {
          const res = await sanitizeMediaForCloud(v, k === 'videoUrl' ? 180_000 : maxBytes);
          if (res.skippedOversize) onSkip();
          out[k] = res.url;
        }
      } else if (k === 'images' && Array.isArray(v)) {
        const imgs: string[] = [];
        for (const img of v.slice(0, 4)) {
          if (typeof img === 'string') {
            const res = await sanitizeMediaForCloud(img, 100_000);
            if (res.skippedOversize) onSkip();
            if (res.url) imgs.push(res.url);
          }
        }
        out[k] = imgs;
      } else {
        const sanitizedVal = await sanitizeOverrideMediaDeep(v, onSkip, maxBytes);
        if (sanitizedVal !== undefined) out[k] = sanitizedVal;
      }
    }
    return Object.keys(out).length > 0 ? out : undefined;
  }
  return value;
}

export async function saveCategoryBannerToFirestore(
  config: CategoryBannerConfig
): Promise<{ skippedOversizeMedia: boolean }> {
  const categoryId = sanitizeId(config.categoryId, 'cat');
  let skippedOversizeMedia = false;

  const heroBgRes = await sanitizeMediaForCloud(config.heroBackgroundImage, MAX_MEDIA_CHARS);
  if (heroBgRes.skippedOversize) skippedOversizeMedia = true;

  const safeHeroSlides = [];
  for (const slide of (config.heroSlides || []).slice(0, 12)) {
    const bgRes = await sanitizeMediaForCloud(slide.backgroundImage, 150_000);
    const mobileImgRes =
      slide.mobileIndependent && slide.mobileImage
        ? await sanitizeMediaForCloud(slide.mobileImage, 120_000)
        : { url: '', skippedOversize: false };
    const vidRes = await sanitizeMediaForCloud(slide.videoUrl, 250_000);
    const mobileVidRes =
      slide.mobileIndependent && slide.mobileVideoUrl
        ? await sanitizeMediaForCloud(slide.mobileVideoUrl, 150_000)
        : { url: '', skippedOversize: false };
    if (
      bgRes.skippedOversize ||
      mobileImgRes.skippedOversize ||
      vidRes.skippedOversize ||
      mobileVidRes.skippedOversize
    ) {
      skippedOversizeMedia = true;
    }
    safeHeroSlides.push(
      stripUndefinedDeep({
        id: clampString(slide.id, 128),
        kicker: clampString(slide.kicker, 160),
        title: clampString(slide.title, 200),
        description: clampString(slide.description, 600),
        extra: slide.extra ? clampString(slide.extra, 200) : undefined,
        kickerColor: sanitizeHexColor(slide.kickerColor),
        titleColor: sanitizeHexColor(slide.titleColor),
        descriptionColor: sanitizeHexColor(slide.descriptionColor),
        extraColor: sanitizeHexColor(slide.extraColor),
        bgColor: sanitizeHexColor(slide.bgColor),
        bgColorEnd: sanitizeHexColor(slide.bgColorEnd),
        bgGradient: slide.bgGradient ? clampString(slide.bgGradient, 180) : undefined,
        bgOpacity:
          typeof slide.bgOpacity === 'number' && Number.isFinite(slide.bgOpacity)
            ? Math.max(0, Math.min(1, Number(slide.bgOpacity.toFixed(2))))
            : undefined,
        customColorsEnabled:
          typeof slide.customColorsEnabled === 'boolean'
            ? slide.customColorsEnabled
            : undefined,
        isBrandArt: Boolean(slide.isBrandArt) || undefined,
        backgroundImage: bgRes.url,
        mobileImage: slide.mobileIndependent ? (mobileImgRes.url || undefined) : undefined,
        mediaMode: slide.mediaMode === 'video' ? 'video' : 'image',
        videoLayout:
          slide.videoLayout === 'thumbnail'
            ? 'thumbnail'
            : slide.videoLayout === 'background'
              ? 'background'
              : undefined,
        videoUrl: vidRes.url,
        mobileVideoUrl: slide.mobileIndependent ? (mobileVidRes.url || undefined) : undefined,
        mobileIndependent: slide.mobileIndependent === true ? true : undefined,
        videoCloudinary: sanitizeCloudinaryVideoConfig(slide.videoCloudinary),
        overlayLayout: sanitizeHeroOverlayLayout(slide.overlayLayout),
        designStyle: normalizeHeroDesignStyle(slide.designStyle),
        showTimer: Boolean(slide.showTimer) || undefined,
        timerHours:
          typeof slide.timerHours === 'number' && Number.isFinite(slide.timerHours)
            ? Math.max(1, Math.min(999, Math.round(slide.timerHours)))
            : undefined,
        timerExpiresAt: slide.timerExpiresAt
          ? clampString(slide.timerExpiresAt.trim(), 80)
          : undefined,
        timerLabel: slide.timerLabel ? clampString(slide.timerLabel, 80) : undefined,
        timerColor: slide.timerColor
          ? normalizeFlashTimerColor(slide.timerColor)
          : undefined,
        timerOpacity:
          typeof slide.timerOpacity === 'number' && Number.isFinite(slide.timerOpacity)
            ? Math.max(0, Math.min(100, Math.round(slide.timerOpacity)))
            : undefined,
        redirectType:
          slide.redirectType === 'product' || slide.redirectType === 'category'
            ? slide.redirectType
            : undefined,
        productId: slide.productId ? clampString(slide.productId, 128) : undefined,
        linkUrl: slide.linkUrl ? clampString(slide.linkUrl.trim(), 500) : undefined,
        ctaText: typeof slide.ctaText === 'string' ? clampString(slide.ctaText.trim(), 80) : undefined,
        targetCategory: slide.targetCategory
          ? clampString(slide.targetCategory.trim(), 120)
          : undefined,
        secondaryCta:
          typeof slide.secondaryCta === 'string'
            ? clampString(slide.secondaryCta, 80)
            : undefined,
        secondaryCategory: slide.secondaryCategory
          ? clampString(slide.secondaryCategory.trim(), 120)
          : undefined,
        secondaryRedirectType:
          slide.secondaryRedirectType === 'product' ||
          slide.secondaryRedirectType === 'category'
            ? slide.secondaryRedirectType
            : undefined,
        secondaryProductId: slide.secondaryProductId
          ? clampString(slide.secondaryProductId.trim(), 128)
          : undefined,
        secondaryLinkUrl: slide.secondaryLinkUrl
          ? clampString(slide.secondaryLinkUrl.trim(), 500)
          : undefined,
        isActive: slide.isActive !== false,
        desktopOverride: slide.desktopOverride
          ? await sanitizeOverrideMediaDeep(slide.desktopOverride, () => {
              skippedOversizeMedia = true;
            })
          : undefined,
        mobileOverride: slide.mobileOverride
          ? await sanitizeOverrideMediaDeep(slide.mobileOverride, () => {
              skippedOversizeMedia = true;
            })
          : undefined,
      })
    );
  }

  const safeFloatingSlides = [];
  for (const slide of (config.floatingSlides || []).slice(0, 16)) {
    const imgRes = await sanitizeMediaForCloud(slide.image, 120_000);
    const vidRes = await sanitizeMediaForCloud(slide.videoUrl, 200_000);
    if (imgRes.skippedOversize || vidRes.skippedOversize) skippedOversizeMedia = true;
    safeFloatingSlides.push(
      stripUndefinedDeep({
        id: clampString(slide.id, 128),
        image: imgRes.url,
        mediaMode: slide.mediaMode === 'video' ? 'video' : 'image',
        videoLayout:
          slide.videoLayout === 'thumbnail'
            ? 'thumbnail'
            : slide.videoLayout === 'background'
              ? 'background'
              : undefined,
        videoUrl: vidRes.url,
        videoCloudinary: sanitizeCloudinaryVideoConfig(slide.videoCloudinary),
        title: clampString(slide.title || '', 160),
        caption: clampString(slide.caption || '', 240),
        extra: slide.extra ? clampString(slide.extra, 200) : undefined,
        titleColor: sanitizeHexColor(slide.titleColor),
        captionColor: sanitizeHexColor(slide.captionColor),
        extraColor: sanitizeHexColor(slide.extraColor),
        bgColor: sanitizeHexColor(slide.bgColor),
        bgColorEnd: sanitizeHexColor(slide.bgColorEnd),
        redirectType:
          slide.redirectType === 'product' || slide.redirectType === 'category'
            ? slide.redirectType
            : undefined,
        productId: slide.productId ? clampString(slide.productId, 128) : undefined,
        categoryId: slide.categoryId
          ? clampString(slide.categoryId.trim(), 120)
          : undefined,
        linkUrl: slide.linkUrl ? clampString(slide.linkUrl.trim(), 500) : undefined,
        isCustomUpload: Boolean(slide.isCustomUpload),
        isActive: slide.isActive !== false,
        desktopOverride: slide.desktopOverride
          ? await sanitizeOverrideMediaDeep(slide.desktopOverride, () => {
              skippedOversizeMedia = true;
            })
          : undefined,
        mobileOverride: slide.mobileOverride
          ? await sanitizeOverrideMediaDeep(slide.mobileOverride, () => {
              skippedOversizeMedia = true;
            })
          : undefined,
      })
    );
  }

  const safeSubcategories = (config.subcategories || []).slice(0, 30).map((sub) =>
    stripUndefinedDeep({
      ...sub,
      id: clampString(sub.id, 128),
      label: clampString(sub.label, 120),
      image: sub.image ? sanitizeSyncMediaSync(sub.image, 80_000) : undefined,
    })
  );

  const safeSurfaceTheme =
    config.surfaceTheme === 'sky' ||
    config.surfaceTheme === 'neutral' ||
    config.surfaceTheme === 'warm' ||
    config.surfaceTheme === 'none'
      ? config.surfaceTheme
      : 'sky';

  const rawVisualCard = config.styleConfig?.visualCard;
  let safeStyleConfig: Record<string, unknown> = config.styleConfig
    ? {
        ...config.styleConfig,
        carouselTexture: normalizeCategoryCarouselTexture(
          config.styleConfig.carouselTexture
        ),
        carouselTextureColor: sanitizeHexColor(
          config.styleConfig.carouselTextureColor
        ),
        carouselTextureOpacity:
          typeof config.styleConfig.carouselTextureOpacity === 'number' &&
          Number.isFinite(config.styleConfig.carouselTextureOpacity)
            ? Math.max(
                0,
                Math.min(100, Math.round(config.styleConfig.carouselTextureOpacity))
              )
            : undefined,
        heroMaxWidthPx:
          typeof config.styleConfig.heroMaxWidthPx === 'number' &&
          Number.isFinite(config.styleConfig.heroMaxWidthPx)
            ? Math.max(720, Math.min(1600, Math.round(config.styleConfig.heroMaxWidthPx)))
            : undefined,
        heroDesktopHeightPx:
          typeof config.styleConfig.heroDesktopHeightPx === 'number' &&
          Number.isFinite(config.styleConfig.heroDesktopHeightPx)
            ? Math.max(160, Math.min(540, Math.round(config.styleConfig.heroDesktopHeightPx)))
            : undefined,
        heroMobileHeightPx:
          typeof config.styleConfig.heroMobileHeightPx === 'number' &&
          Number.isFinite(config.styleConfig.heroMobileHeightPx)
            ? Math.max(120, Math.min(380, Math.round(config.styleConfig.heroMobileHeightPx)))
            : undefined,
        floatingHeightPx:
          typeof config.styleConfig.floatingHeightPx === 'number' &&
          Number.isFinite(config.styleConfig.floatingHeightPx)
            ? Math.max(120, Math.min(420, Math.round(config.styleConfig.floatingHeightPx)))
            : undefined,
        heroStyle: config.styleConfig.heroStyle
          ? normalizeHeroStyleConfig(config.styleConfig.heroStyle)
          : undefined,
      }
    : {};

  if (rawVisualCard && typeof rawVisualCard === 'object') {
    const visualImgRes = await sanitizeMediaForCloud(
      rawVisualCard.imageCleared ? '' : rawVisualCard.image,
      120_000
    );
    if (visualImgRes.skippedOversize) skippedOversizeMedia = true;
    safeStyleConfig = {
      ...safeStyleConfig,
      visualCard: stripUndefinedDeep({
        enabled: rawVisualCard.enabled !== false,
        title: clampString(rawVisualCard.title || '', 120),
        eyebrow: clampString(rawVisualCard.eyebrow || '', 40),
        promoText: clampString(rawVisualCard.promoText || '', 60),
        promoColor: sanitizeHexColor(rawVisualCard.promoColor),
        subtitle: clampString(rawVisualCard.subtitle || '', 120),
        subtitleColor: sanitizeHexColor(rawVisualCard.subtitleColor),
        bgColor: sanitizeHexColor(rawVisualCard.bgColor),
        bgColorEnd: sanitizeHexColor(rawVisualCard.bgColorEnd),
        borderColor: sanitizeHexColor(rawVisualCard.borderColor),
        titleColor: sanitizeHexColor(rawVisualCard.titleColor),
        eyebrowColor: sanitizeHexColor(rawVisualCard.eyebrowColor),
        metaColor: sanitizeHexColor(rawVisualCard.metaColor),
        stripColor: sanitizeHexColor(rawVisualCard.stripColor),
        image: rawVisualCard.imageCleared ? '' : visualImgRes.url,
        imageCleared: Boolean(rawVisualCard.imageCleared),
        theme: rawVisualCard.theme || 'pirata-sky',
      }),
    };
  }
  const rawSecBanners = config.styleConfig?.secondaryBanners;
  if (Array.isArray(rawSecBanners)) {
    const safeSecList = [];
    for (const sec of rawSecBanners.slice(0, 6)) {
      const secImgRes = await sanitizeMediaForCloud(sec.image, 100_000);
      const secVidRes = await sanitizeMediaForCloud(sec.videoUrl, 120_000);
      if (secImgRes.skippedOversize || secVidRes.skippedOversize) skippedOversizeMedia = true;
      let secCarouselImgs: string[] | undefined;
      if (Array.isArray(sec.images)) {
        secCarouselImgs = [];
        for (const rawImg of sec.images.slice(0, 4)) {
          if (typeof rawImg !== 'string' || !rawImg.trim()) continue;
          const res = await sanitizeMediaForCloud(rawImg.trim(), 80_000);
          if (res.skippedOversize) skippedOversizeMedia = true;
          if (res.url) secCarouselImgs.push(res.url);
        }
      }
      safeSecList.push(
        stripUndefinedDeep({
          id: clampString(sec.id || 'cat-sec', 80),
          isActive: sec.isActive !== false,
          eyebrow: typeof sec.eyebrow === 'string' ? clampString(sec.eyebrow, 40) : '',
          title: typeof sec.title === 'string' ? clampString(sec.title, 90) : '',
          promoText: typeof sec.promoText === 'string' ? clampString(sec.promoText, 40) : '',
          subtitle: typeof sec.subtitle === 'string' ? clampString(sec.subtitle, 80) : '',
          ctaText: typeof sec.ctaText === 'string' ? clampString(sec.ctaText, 40) : '',
          image: secImgRes.url,
          images: secCarouselImgs && secCarouselImgs.length > 0 ? secCarouselImgs : undefined,
          carouselEnabled: typeof sec.carouselEnabled === 'boolean' ? sec.carouselEnabled : undefined,
          carouselIntervalSeconds:
            typeof sec.carouselIntervalSeconds === 'number' && Number.isFinite(sec.carouselIntervalSeconds)
              ? Math.max(2, Math.min(10, Math.round(sec.carouselIntervalSeconds * 10) / 10))
              : undefined,
          mediaMode: sec.mediaMode === 'video' ? 'video' : undefined,
          videoUrl: secVidRes.url || undefined,
          videoLayout:
            sec.videoLayout === 'thumbnail'
              ? 'thumbnail'
              : sec.videoLayout === 'background'
                ? 'background'
                : undefined,
          videoCloudinary: sanitizeCloudinaryVideoConfig(sec.videoCloudinary),
          redirectType:
            sec.redirectType === 'product' || sec.redirectType === 'category'
              ? sec.redirectType
              : undefined,
          productId: sec.productId ? clampString(sec.productId, 128) : undefined,
          linkUrl: sec.linkUrl ? clampString(sec.linkUrl.trim(), 500) : undefined,
          categoryId: sec.categoryId ? clampString(sec.categoryId.trim(), 80) : undefined,
          bgColor: sanitizeHexColor(sec.bgColor),
          bgColorEnd: sanitizeHexColor(sec.bgColorEnd),
          titleColor: sanitizeHexColor(sec.titleColor),
          accentColor: sanitizeHexColor(sec.accentColor),
          eyebrowColor: sanitizeHexColor(sec.eyebrowColor),
          desktopHeightPx:
            typeof sec.desktopHeightPx === 'number' && Number.isFinite(sec.desktopHeightPx)
              ? Math.max(72, Math.min(380, Math.round(sec.desktopHeightPx)))
              : undefined,
          widthPercent:
            typeof sec.widthPercent === 'number' && Number.isFinite(sec.widthPercent)
              ? Math.max(40, Math.min(100, Math.round(sec.widthPercent)))
              : undefined,
          aspectPreset:
            sec.aspectPreset === '16/9' ||
            sec.aspectPreset === '4/3' ||
            sec.aspectPreset === '3/2' ||
            sec.aspectPreset === '21/9' ||
            sec.aspectPreset === '1/1' ||
            sec.aspectPreset === '3/4'
              ? sec.aspectPreset
              : undefined,
          colSpan:
            typeof sec.colSpan === 'number' && Number.isFinite(sec.colSpan)
              ? Math.max(1, Math.min(12, Math.round(sec.colSpan)))
              : undefined,
          heightWeight:
            typeof sec.heightWeight === 'number' && Number.isFinite(sec.heightWeight)
              ? Math.max(0.5, Math.min(3, Math.round(sec.heightWeight * 10) / 10))
              : undefined,
        })
      );
    }
    safeStyleConfig = {
      ...safeStyleConfig,
      showSecondaryBanners: config.styleConfig?.showSecondaryBanners !== false,
      secondaryBanners: safeSecList,
    };
  } else if (typeof config.styleConfig?.showSecondaryBanners === 'boolean') {
    safeStyleConfig = {
      ...safeStyleConfig,
      showSecondaryBanners: config.styleConfig.showSecondaryBanners,
    };
  }
  if (config.styleConfig?.desktopOverride) {
    safeStyleConfig.desktopOverride = await sanitizeOverrideMediaDeep(
      config.styleConfig.desktopOverride,
      () => {
        skippedOversizeMedia = true;
      }
    );
  }
  if (config.styleConfig?.mobileOverride) {
    safeStyleConfig.mobileOverride = await sanitizeOverrideMediaDeep(
      config.styleConfig.mobileOverride,
      () => {
        skippedOversizeMedia = true;
      }
    );
  }
  safeStyleConfig = stripUndefinedDeep(safeStyleConfig);

  const safeHeroCountdown = config.heroCountdown
    ? {
        enabled: Boolean(config.heroCountdown.enabled),
        title: clampString(config.heroCountdown.title || '', 120),
        expiresAt: clampString(config.heroCountdown.expiresAt || '', 80),
        timerColor: config.heroCountdown.timerColor
          ? normalizeFlashTimerColor(config.heroCountdown.timerColor)
          : undefined,
        timerOpacity:
          typeof config.heroCountdown.timerOpacity === 'number' &&
          Number.isFinite(config.heroCountdown.timerOpacity)
            ? Math.max(0, Math.min(100, Math.round(config.heroCountdown.timerOpacity)))
            : undefined,
        bgColor: sanitizeHexColor(config.heroCountdown.bgColor),
        bgColorEnd: sanitizeHexColor(config.heroCountdown.bgColorEnd),
      }
    : undefined;

  const payload: Record<string, unknown> = stripUndefinedDeep({
    categoryId,
    isPublic: true,
    enabled: config.enabled !== false,
    showHeroBanner: config.showHeroBanner !== false,
    heroKicker: clampString(config.heroKicker || '', 160),
    heroTitle: clampString(config.heroTitle || '', 200),
    heroDescription: clampString(config.heroDescription || '', 600),
    heroBackgroundImage: heroBgRes.url,
    heroSlides: safeHeroSlides,
    heroAutoplaySeconds:
      typeof config.heroAutoplaySeconds === 'number' &&
      Number.isFinite(config.heroAutoplaySeconds)
        ? Math.max(0, Math.min(60, Math.round(config.heroAutoplaySeconds)))
        : undefined,
    heroCountdown: safeHeroCountdown,
    heroInactiveMode:
      config.heroInactiveMode === 'product-grid'
        ? 'product-grid'
        : config.heroInactiveMode === 'hidden'
          ? 'hidden'
          : undefined,
    heroReplacementGridTitle: config.heroReplacementGridTitle
      ? clampString(config.heroReplacementGridTitle, 140)
      : undefined,
    heroReplacementGridSubtitle: config.heroReplacementGridSubtitle
      ? clampString(config.heroReplacementGridSubtitle, 240)
      : undefined,
    heroReplacementProductIds: Array.isArray(config.heroReplacementProductIds)
      ? config.heroReplacementProductIds
          .filter((id): id is string => typeof id === 'string' && Boolean(id.trim()))
          .slice(0, 8)
      : undefined,
    heroReplacementMaxItems:
      typeof config.heroReplacementMaxItems === 'number' &&
      Number.isFinite(config.heroReplacementMaxItems)
        ? Math.max(2, Math.min(8, Math.round(config.heroReplacementMaxItems)))
        : undefined,
    showFloatingCarousel: config.showFloatingCarousel !== false,
    floatingSlides: safeFloatingSlides,
    styleConfig: safeStyleConfig,
    showBrandFilter: config.showBrandFilter !== false,
    showFiltersButton: config.showFiltersButton !== false,
    showQuickFilters: config.showQuickFilters !== false,
    quickFilters: (config.quickFilters || []).slice(0, 12),
    showSubcategories: config.showSubcategories !== false,
    subcategoriesTitle: clampString(config.subcategoriesTitle || '', 160),
    subcategoriesSubtitle: clampString(config.subcategoriesSubtitle || '', 160),
    showCategorySubtitle: config.showCategorySubtitle !== false,
    surfaceTheme: safeSurfaceTheme,
    subcategories: safeSubcategories,
  });

  if (estimateUtf8Bytes(payload) > MAX_DOC_BYTES) {
    skippedOversizeMedia = true;
    payload.floatingSlides = (safeFloatingSlides || []).map((s) => ({
      ...s,
      image: s.image.startsWith('data:') ? '' : s.image,
      videoUrl: s.videoUrl.startsWith('data:') ? '' : s.videoUrl,
    }));
  }

  if (estimateUtf8Bytes(payload) > MAX_DOC_BYTES) {
    payload.heroSlides = (safeHeroSlides || []).map((s) => ({
      ...s,
      backgroundImage: s.backgroundImage.startsWith('data:') ? '' : s.backgroundImage,
      mobileImage:
        typeof s.mobileImage === 'string' && s.mobileImage.startsWith('data:')
          ? ''
          : s.mobileImage,
      videoUrl: s.videoUrl.startsWith('data:') ? '' : s.videoUrl,
      mobileVideoUrl:
        typeof s.mobileVideoUrl === 'string' && s.mobileVideoUrl.startsWith('data:')
          ? ''
          : s.mobileVideoUrl,
    }));
  }

  if (estimateUtf8Bytes(payload) > MAX_DOC_BYTES && Array.isArray(safeStyleConfig.secondaryBanners)) {
    skippedOversizeMedia = true;
    safeStyleConfig = {
      ...safeStyleConfig,
      secondaryBanners: (safeStyleConfig.secondaryBanners as Array<Record<string, unknown>>).map((b) => ({
        ...b,
        image: typeof b.image === 'string' && b.image.startsWith('data:') ? '' : b.image,
        ...(Array.isArray(b.images)
          ? {
              images: (b.images as unknown[]).filter(
                (u): u is string => typeof u === 'string' && !u.startsWith('data:')
              ),
            }
          : {}),
        videoUrl: typeof b.videoUrl === 'string' && b.videoUrl.startsWith('data:') ? '' : b.videoUrl,
      })),
    };
    payload.styleConfig = safeStyleConfig;
  }

  if (estimateUtf8Bytes(payload) > MAX_DOC_BYTES && rawVisualCard) {
    skippedOversizeMedia = true;
    payload.styleConfig = {
      ...safeStyleConfig,
      visualCard: {
        ...(safeStyleConfig.visualCard as Record<string, unknown>),
        image:
          typeof (safeStyleConfig.visualCard as Record<string, unknown>).image === 'string' &&
          String((safeStyleConfig.visualCard as Record<string, unknown>).image).startsWith('data:')
            ? ''
            : (safeStyleConfig.visualCard as Record<string, unknown>).image,
      },
    };
  }

  const ref = doc(db, 'categoryBanners', categoryId);
  try {
    await setDoc(ref, {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    return { skippedOversizeMedia };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categoryBanners/${categoryId}`);
  }
}

export async function saveCategoryBannersMapToFirestore(
  map: CategoryBannersMap
): Promise<{ skippedOversizeMedia: boolean }> {
  let skippedOversizeMedia = false;
  for (const config of Object.values(map)) {
    if (!config || !config.categoryId || config.categoryId === 'all') continue;
    const res = await saveCategoryBannerToFirestore(config);
    if (res.skippedOversizeMedia) skippedOversizeMedia = true;
  }
  return { skippedOversizeMedia };
}

export async function deleteCategoryBannerFromFirestore(
  categoryId: string
): Promise<void> {
  if (!categoryId || categoryId === 'all') return;
  const safeId = sanitizeId(categoryId, 'cat');
  if (!safeId || safeId === 'all') return;
  try {
    await deleteDoc(doc(db, 'categoryBanners', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categoryBanners/${safeId}`);
  }
}

async function sanitizeStoreConfigData(
  id: 'heroBanner' | 'promoBanner' | 'seo' | 'settings',
  rawData: unknown
): Promise<{ data: Record<string, unknown>; skippedOversizeMedia: boolean }> {
  let skippedOversizeMedia = false;
  const clean = stripUndefinedDeep(rawData) as Record<string, unknown>;

  if (id === 'heroBanner') {
    const hero = clean as unknown as HeroBannerSettings;
    const nextSlides = [];
    for (const slide of (hero.slides || []).slice(0, 12)) {
      const imgRes = await sanitizeMediaForCloud(slide.image, 180_000);
      const mobileImgRes = slide.mobileImage
        ? await sanitizeMediaForCloud(slide.mobileImage, 140_000)
        : { url: '', skippedOversize: false };
      const vidRes = await sanitizeMediaForCloud(slide.videoUrl, 180_000);
      const mobileVidRes = slide.mobileVideoUrl
        ? await sanitizeMediaForCloud(slide.mobileVideoUrl, 150_000)
        : { url: '', skippedOversize: false };
      if (
        imgRes.skippedOversize ||
        mobileImgRes.skippedOversize ||
        vidRes.skippedOversize ||
        mobileVidRes.skippedOversize
      ) {
        skippedOversizeMedia = true;
      }
      nextSlides.push({
        ...slide,
        isActive: slide.isActive !== false,
        redirectType:
          slide.redirectType === 'product' || slide.redirectType === 'category'
            ? slide.redirectType
            : undefined,
        productId: slide.productId ? clampString(String(slide.productId).trim(), 128) : undefined,
        linkUrl: slide.linkUrl ? clampString(String(slide.linkUrl).trim(), 500) : undefined,
        secondaryRedirectType:
          slide.secondaryRedirectType === 'product' ||
          slide.secondaryRedirectType === 'category'
            ? slide.secondaryRedirectType
            : undefined,
        secondaryProductId: slide.secondaryProductId
          ? clampString(String(slide.secondaryProductId).trim(), 128)
          : undefined,
        secondaryLinkUrl: slide.secondaryLinkUrl
          ? clampString(String(slide.secondaryLinkUrl).trim(), 500)
          : undefined,
        image: imgRes.url || '',
        mobileImage: slide.mobileIndependent ? (mobileImgRes.url || undefined) : undefined,
        videoUrl: vidRes.url || '',
        mobileVideoUrl: slide.mobileIndependent ? (mobileVidRes.url || undefined) : undefined,
        videoLayout:
          slide.videoLayout === 'thumbnail'
            ? 'thumbnail'
            : slide.videoLayout === 'background'
              ? 'background'
              : undefined,
        videoCloudinary: sanitizeCloudinaryVideoConfig(slide.videoCloudinary),
        mobileIndependent: slide.mobileIndependent === true ? true : undefined,
        overlayLayout: sanitizeHeroOverlayLayout(slide.overlayLayout),
        desktopOverride: slide.desktopOverride
          ? await sanitizeOverrideMediaDeep(slide.desktopOverride, () => {
              skippedOversizeMedia = true;
            })
          : undefined,
        mobileOverride: slide.mobileOverride
          ? await sanitizeOverrideMediaDeep(slide.mobileOverride, () => {
              skippedOversizeMedia = true;
            })
          : undefined,
      });
    }

    const nextSecondaryBanners = [];
    if (Array.isArray(hero.secondaryBanners)) {
      for (const sec of hero.secondaryBanners.slice(0, 6)) {
        const secImgRes = await sanitizeMediaForCloud(sec.image, 120_000);
        const secVidRes = await sanitizeMediaForCloud(sec.videoUrl, 120_000);
        if (secImgRes.skippedOversize || secVidRes.skippedOversize) {
          skippedOversizeMedia = true;
        }
        let secCarouselImgs: string[] | undefined;
        if (Array.isArray(sec.images)) {
          secCarouselImgs = [];
          for (const rawImg of sec.images.slice(0, 4)) {
            if (typeof rawImg !== 'string' || !rawImg.trim()) continue;
            const res = await sanitizeMediaForCloud(rawImg.trim(), 80_000);
            if (res.skippedOversize) skippedOversizeMedia = true;
            if (res.url) secCarouselImgs.push(res.url);
          }
        }
        const secDesktopHeight =
          typeof sec.desktopHeightPx === 'number' && Number.isFinite(sec.desktopHeightPx)
            ? Math.max(72, Math.min(380, Math.round(sec.desktopHeightPx)))
            : undefined;
        const secWidthPct =
          typeof sec.widthPercent === 'number' && Number.isFinite(sec.widthPercent)
            ? Math.max(40, Math.min(100, Math.round(sec.widthPercent)))
            : undefined;
        const secAspect =
          sec.aspectPreset === '16/9' ||
          sec.aspectPreset === '4/3' ||
          sec.aspectPreset === '3/2' ||
          sec.aspectPreset === '21/9' ||
          sec.aspectPreset === '1/1' ||
          sec.aspectPreset === '3/4'
            ? sec.aspectPreset
            : undefined;
        const secColSpan =
          typeof sec.colSpan === 'number' && Number.isFinite(sec.colSpan)
            ? Math.max(1, Math.min(12, Math.round(sec.colSpan)))
            : undefined;
        const secWeight =
          typeof sec.heightWeight === 'number' && Number.isFinite(sec.heightWeight)
            ? Math.max(0.5, Math.min(3, Math.round(sec.heightWeight * 10) / 10))
            : undefined;
        nextSecondaryBanners.push(
          stripUndefinedDeep({
            id: clampString(sec.id || 'hero-sec', 80),
            isActive: sec.isActive !== false,
            eyebrow: typeof sec.eyebrow === 'string' ? clampString(sec.eyebrow, 40) : '',
            title: typeof sec.title === 'string' ? clampString(sec.title, 90) : '',
            promoText: typeof sec.promoText === 'string' ? clampString(sec.promoText, 40) : '',
            subtitle: typeof sec.subtitle === 'string' ? clampString(sec.subtitle, 80) : '',
            ctaText: typeof sec.ctaText === 'string' ? clampString(sec.ctaText, 40) : '',
            image: secImgRes.url,
            images: secCarouselImgs && secCarouselImgs.length > 0 ? secCarouselImgs : undefined,
            carouselEnabled: typeof sec.carouselEnabled === 'boolean' ? sec.carouselEnabled : undefined,
            carouselIntervalSeconds:
              typeof sec.carouselIntervalSeconds === 'number' && Number.isFinite(sec.carouselIntervalSeconds)
                ? Math.max(2, Math.min(10, Math.round(sec.carouselIntervalSeconds * 10) / 10))
                : undefined,
            mediaMode: sec.mediaMode === 'video' ? 'video' : undefined,
            videoUrl: secVidRes.url || undefined,
            videoLayout:
              sec.videoLayout === 'thumbnail'
                ? 'thumbnail'
                : sec.videoLayout === 'background'
                  ? 'background'
                  : undefined,
            videoCloudinary: sanitizeCloudinaryVideoConfig(sec.videoCloudinary),
            redirectType:
              sec.redirectType === 'product' || sec.redirectType === 'category'
                ? sec.redirectType
                : undefined,
            productId: sec.productId ? clampString(String(sec.productId).trim(), 128) : undefined,
            linkUrl: sec.linkUrl ? clampString(String(sec.linkUrl).trim(), 500) : undefined,
            categoryId: sec.categoryId ? clampString(String(sec.categoryId).trim(), 80) : undefined,
            bgColor: sanitizeHexColor(sec.bgColor),
            bgColorEnd: sanitizeHexColor(sec.bgColorEnd),
            titleColor: sanitizeHexColor(sec.titleColor),
            accentColor: sanitizeHexColor(sec.accentColor),
            eyebrowColor: sanitizeHexColor(sec.eyebrowColor),
            desktopHeightPx: secDesktopHeight,
            widthPercent: secWidthPct && secWidthPct < 100 ? secWidthPct : undefined,
            aspectPreset: secAspect,
            colSpan: secColSpan && secColSpan > 1 ? secColSpan : undefined,
            heightWeight: secWeight && secWeight !== 1 ? secWeight : undefined,
          })
        );
      }
    }

    const safeReplacementIds = Array.isArray(hero.replacementProductIds)
      ? Array.from(
          new Set(
            hero.replacementProductIds
              .map((pid) => clampString(String(pid || '').trim(), 128))
              .filter(Boolean)
          )
        ).slice(0, 12)
      : undefined;
    const maxItems = Number(hero.replacementMaxItems);
    const payload = stripUndefinedDeep({
      ...hero,
      style: normalizeHeroStyleConfig(hero.style),
      isActive: typeof hero.isActive === 'boolean' ? hero.isActive : true,
      showSecondaryBanners:
        typeof hero.showSecondaryBanners === 'boolean' ? hero.showSecondaryBanners : true,
      ...(Array.isArray(hero.secondaryBanners)
        ? { secondaryBanners: nextSecondaryBanners }
        : {}),
      inactiveMode: hero.inactiveMode === 'hidden' ? 'hidden' : 'product-grid',
      replacementGridTitle:
        typeof hero.replacementGridTitle === 'string'
          ? clampString(hero.replacementGridTitle.trim(), 140)
          : undefined,
      replacementGridSubtitle:
        typeof hero.replacementGridSubtitle === 'string'
          ? clampString(hero.replacementGridSubtitle.trim(), 220)
          : undefined,
      replacementProductIds:
        safeReplacementIds && safeReplacementIds.length > 0 ? safeReplacementIds : undefined,
      replacementMaxItems: maxItems === 6 || maxItems === 8 ? maxItems : 4,
      slides: nextSlides,
      desktopOverride: hero.desktopOverride
        ? await sanitizeOverrideMediaDeep(hero.desktopOverride, () => {
            skippedOversizeMedia = true;
          })
        : undefined,
      mobileOverride: hero.mobileOverride
        ? await sanitizeOverrideMediaDeep(hero.mobileOverride, () => {
            skippedOversizeMedia = true;
          })
        : undefined,
    }) as unknown as Record<string, unknown>;
    return { data: payload, skippedOversizeMedia };
  }

  if (id === 'promoBanner') {
    const promo = clean as unknown as PromoBannerGridConfig;
    const sanitizeItem = async (item: PromoBannerGridConfig['items'][number]) => {
      const imgRes = await sanitizeMediaForCloud(item.image, 120_000);
      const vidRes = await sanitizeMediaForCloud(item.videoUrl, 120_000);
      if (imgRes.skippedOversize || vidRes.skippedOversize) skippedOversizeMedia = true;
      const safeImgs: string[] = [];
      for (const extra of (item.images || []).slice(0, 4)) {
        const res = await sanitizeMediaForCloud(extra, 100_000);
        if (res.skippedOversize) skippedOversizeMedia = true;
        if (res.url) safeImgs.push(res.url);
      }
      const isFree = Boolean(item.isFreeCard);
      return {
        ...item,
        redirectType:
          item.redirectType === 'product' || item.redirectType === 'category'
            ? item.redirectType
            : undefined,
        isFreeCard: isFree || undefined,
        productId:
          item.redirectType === 'category'
            ? undefined
            : item.productId
              ? clampString(String(item.productId).trim(), 128)
              : undefined,
        categoryId: item.categoryId
          ? clampString(String(item.categoryId).trim(), 120)
          : undefined,
        customPrice:
          typeof item.customPrice === 'number' &&
          Number.isFinite(item.customPrice) &&
          item.customPrice > 0
            ? Math.round(item.customPrice)
            : undefined,
        customOriginalPrice:
          typeof item.customOriginalPrice === 'number' &&
          Number.isFinite(item.customOriginalPrice) &&
          item.customOriginalPrice > 0
            ? Math.round(item.customOriginalPrice)
            : undefined,
        linkUrl: item.linkUrl ? clampString(item.linkUrl.trim(), 500) : undefined,
        image: imgRes.url || '',
        videoUrl: vidRes.url || '',
        videoLayout:
          item.videoLayout === 'thumbnail'
            ? 'thumbnail'
            : item.videoLayout === 'background'
              ? 'background'
              : undefined,
        videoCloudinary: sanitizeCloudinaryVideoConfig(item.videoCloudinary),
        images: safeImgs.length > 0 ? safeImgs : undefined,
        desktopOverride: item.desktopOverride
          ? await sanitizeOverrideMediaDeep(item.desktopOverride, () => {
              skippedOversizeMedia = true;
            })
          : undefined,
        mobileOverride: item.mobileOverride
          ? await sanitizeOverrideMediaDeep(item.mobileOverride, () => {
              skippedOversizeMedia = true;
            })
          : undefined,
      };
    };

    const nextItems = [];
    for (const item of (promo.items || []).slice(0, 24)) {
      nextItems.push(await sanitizeItem(item));
    }

    const nextBlocks = [];
    for (const block of (promo.blocks || []).slice(0, 12)) {
      const blockItems = [];
      for (const item of (block.items || []).slice(0, 24)) {
        blockItems.push(await sanitizeItem(item));
      }
      nextBlocks.push({
        ...block,
        isHidden: block.isHidden ? true : undefined,
        bgOpacity:
          typeof block.bgOpacity === 'number' && Number.isFinite(block.bgOpacity)
            ? Math.max(0, Math.min(1, Number(block.bgOpacity.toFixed(2))))
            : undefined,
        bgNoShadow: block.bgNoShadow ? true : undefined,
        mediaHeightPx:
          typeof block.mediaHeightPx === 'number' && Number.isFinite(block.mediaHeightPx)
            ? Math.max(88, Math.min(360, Math.round(block.mediaHeightPx)))
            : undefined,
        items: blockItems,
        desktopOverride: block.desktopOverride
          ? await sanitizeOverrideMediaDeep(block.desktopOverride, () => {
              skippedOversizeMedia = true;
            })
          : undefined,
        mobileOverride: block.mobileOverride
          ? await sanitizeOverrideMediaDeep(block.mobileOverride, () => {
              skippedOversizeMedia = true;
            })
          : undefined,
      });
    }

    const validSectionsOrder = ['hero', 'pirata-plus', 'promo-blocks'];
    const safeSectionsOrder = Array.isArray(promo.homeSectionsOrder)
      ? promo.homeSectionsOrder.filter(
          (s, idx, arr) =>
            typeof s === 'string' &&
            validSectionsOrder.includes(s) &&
            arr.indexOf(s) === idx
        )
      : undefined;

    const payload = stripUndefinedDeep({
      desktopColumns: promo.desktopColumns,
      items: nextItems,
      blocks: nextBlocks,
      modularInitialized: promo.modularInitialized ? true : undefined,
      showVisualCategoriesOnHome:
        typeof promo.showVisualCategoriesOnHome === 'boolean'
          ? promo.showVisualCategoriesOnHome
          : undefined,
      visualCategoriesSectionStyle: sanitizeVisualCategoriesSectionStyle(
        promo.visualCategoriesSectionStyle
      ),
      pirataPlusBanner: promo.pirataPlusBanner
        ? sanitizePirataPlusConfig(promo.pirataPlusBanner)
        : undefined,
      homeSectionsOrder:
        safeSectionsOrder && safeSectionsOrder.length > 0
          ? safeSectionsOrder
          : undefined,
      desktopOverride: promo.desktopOverride
        ? await sanitizeOverrideMediaDeep(promo.desktopOverride, () => {
            skippedOversizeMedia = true;
          })
        : undefined,
      mobileOverride: promo.mobileOverride
        ? await sanitizeOverrideMediaDeep(promo.mobileOverride, () => {
            skippedOversizeMedia = true;
          })
        : undefined,
    }) as unknown as Record<string, unknown>;

    if (estimateUtf8Bytes(payload) > MAX_DOC_BYTES) {
      skippedOversizeMedia = true;
    }

    return { data: payload, skippedOversizeMedia };
  }

  if (id === 'seo') {
    const seo = clean as unknown as SeoSettings;
    const ogRes = await sanitizeMediaForCloud(seo.ogImage, 180_000);
    if (ogRes.skippedOversize) skippedOversizeMedia = true;
    return {
      data: stripUndefinedDeep({
        ...seo,
        ogImage: ogRes.url || '/pwa-512x512.png',
      }) as unknown as Record<string, unknown>,
      skippedOversizeMedia,
    };
  }

  if (id === 'settings') {
    const settings = clean as unknown as StoreSettings;
    const mergedTemplates = mergeOrderEmailTemplates(settings.emailTemplates);
    const sanitizedTemplates = {} as OrderEmailTemplatesMap;
    for (const status of ORDER_EMAIL_TEMPLATE_STATUSES) {
      const tpl = mergedTemplates[status];
      sanitizedTemplates[status] = {
        enabled: tpl.enabled !== false,
        subject: clampString(tpl.subject, 300),
        headline: clampString(tpl.headline, 240),
        body: clampString(tpl.body, 3000),
        ctaLabel: clampString(tpl.ctaLabel, 120),
        accentColor: clampString(tpl.accentColor, 32) || '#0284C7',
      };
    }

    const mergedBusiness = mergePirataBusinessInfo(settings.businessInfo);
    const sanitizedBusiness = {
      tradeName: clampString(mergedBusiness.tradeName, 160),
      address: clampString(mergedBusiness.address, 220),
      cityProvince: clampString(mergedBusiness.cityProvince, 140),
      phone: clampString(mergedBusiness.phone, 60),
      whatsapp: clampString(mergedBusiness.whatsapp, 60),
      email: clampString(mergedBusiness.email, 160),
      businessHours: clampString(mergedBusiness.businessHours, 180),
      pickupNote: clampString(mergedBusiness.pickupNote, 240),
      instagram: clampString(mergedBusiness.instagram, 120),
      cuit: clampString(mergedBusiness.cuit, 40),
      shareUrl: clampString(mergedBusiness.shareUrl || '', 300),
      shareTitle: clampString(mergedBusiness.shareTitle || '', 120),
      shareText: clampString(mergedBusiness.shareText || '', 260),
    };

    const sanitizedZones = Array.isArray(settings.shippingZones)
      ? settings.shippingZones.slice(0, 20).map((z, idx) => ({
          id: sanitizeId(z.id || `zone-${idx + 1}`, 'zone'),
          name: clampString(String(z.name || `Zona ${idx + 1}`), 80),
          provinces: Array.isArray(z.provinces)
            ? z.provinces.map((p) => clampString(String(p), 60)).filter(Boolean).slice(0, 25)
            : [],
          ...(typeof z.postalCodeFrom === 'number' && Number.isFinite(z.postalCodeFrom)
            ? { postalCodeFrom: Math.max(0, Math.round(z.postalCodeFrom)) }
            : {}),
          ...(typeof z.postalCodeTo === 'number' && Number.isFinite(z.postalCodeTo)
            ? { postalCodeTo: Math.max(0, Math.round(z.postalCodeTo)) }
            : {}),
          cost: Math.max(0, Number(z.cost) || 0),
          estimatedDays: clampString(String(z.estimatedDays || '24 a 72 hs hábiles'), 80),
          enabled: z.enabled !== false,
        }))
      : undefined;

    const cardBgRes = await sanitizeCardBackgroundForCloud(
      settings.productCardBackground
    );
    if (cardBgRes.skippedOversizeMedia) {
      skippedOversizeMedia = true;
    }

    return {
      data: stripUndefinedDeep({
        storeName: clampString(settings.storeName || 'EL PIRATA CBA', 120),
        currency: settings.currency === 'USD' ? 'USD' : 'ARS',
        standardShippingCost: Math.max(0, Number(settings.standardShippingCost) || 0),
        freeShippingThreshold: Math.max(0, Number(settings.freeShippingThreshold) || 0),
        freeShippingForMarkedProducts: settings.freeShippingForMarkedProducts !== false,
        shippingZones: sanitizedZones,
        paymentTransferAlias: clampString(settings.paymentTransferAlias || '', 80),
        paymentTransferCbu: clampString(settings.paymentTransferCbu || '', 40),
        paymentTransferHolder: clampString(settings.paymentTransferHolder || '', 120),
        paymentMethods: {
          mercadopago: settings.paymentMethods?.mercadopago !== false,
          creditCard: settings.paymentMethods?.creditCard !== false,
          debitTransfer: settings.paymentMethods?.debitTransfer !== false,
          cashOnDelivery: Boolean(settings.paymentMethods?.cashOnDelivery),
        },
        emailTemplates: sanitizedTemplates,
        businessInfo: sanitizedBusiness,
        productCardBackground: cardBgRes.config,
        cardStylesVersion: settings.cardStylesVersion
          ? clampString(settings.cardStylesVersion, 32)
          : undefined,
      }) as unknown as Record<string, unknown>,
      skippedOversizeMedia,
    };
  }

  return { data: clean, skippedOversizeMedia };
}

export async function saveStoreConfigToFirestore(
  id: 'heroBanner' | 'promoBanner' | 'seo' | 'settings',
  rawData: unknown
): Promise<{ skippedOversizeMedia: boolean }> {
  const { data, skippedOversizeMedia } = await sanitizeStoreConfigData(id, rawData);
  const ref = doc(db, 'storeConfig', id);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        data,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id,
        data,
        updatedAt: serverTimestamp(),
      });
    }
    return { skippedOversizeMedia };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `storeConfig/${id}`);
  }
}

export async function saveUploadedImageToFirestore(
  img: UploadedImage,
  ownerUid: string
): Promise<{ skippedOversizeMedia: boolean }> {
  const id = sanitizeId(img.id, 'img');
  const mediaRes = await sanitizeMediaForCloud(img.dataUrl, MAX_GALLERY_IMAGE_CHARS);
  if (!mediaRes.url) {
    return { skippedOversizeMedia: true };
  }
  const ref = doc(db, 'uploadedImages', id);
  try {
    await setDoc(ref, {
      id,
      name: clampString(img.name.trim() || 'Imagen', 160),
      dataUrl: mediaRes.url,
      uploadedAt: clampString(img.uploadedAt || new Date().toLocaleDateString('es-AR'), 64),
      ownerUid: sanitizeId(ownerUid),
      createdAt: serverTimestamp(),
    });
    return { skippedOversizeMedia: mediaRes.skippedOversize };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `uploadedImages/${id}`);
  }
}

export async function deleteUploadedImageFromFirestore(imageId: string): Promise<void> {
  const id = sanitizeId(imageId);
  try {
    await deleteDoc(doc(db, 'uploadedImages', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `uploadedImages/${id}`);
  }
}

function buildUserProfileFields(uid: string, user: AuthUser): Record<string, unknown> {
  const fields: Record<string, unknown> = {
    uid: sanitizeId(uid),
    name: clampString(user.name.trim() || 'Cliente El Pirata CBA', 120),
    email: clampString(user.email.trim() || 'cliente@elpiratacba.com', 200),
    postalCode: clampString(user.postalCode.trim() || '5000', 16),
    accountType: user.accountType === 'mayorista' ? 'mayorista' : 'cliente',
  };
  if (typeof user.phone === 'string') fields.phone = clampString(user.phone, 40);
  if (typeof user.documentId === 'string') fields.documentId = clampString(user.documentId, 40);
  if (typeof user.address === 'string') fields.address = clampString(user.address, 250);
  if (typeof user.addressReference === 'string') fields.addressReference = clampString(user.addressReference, 250);
  if (typeof user.city === 'string') fields.city = clampString(user.city, 120);
  if (typeof user.province === 'string') fields.province = clampString(user.province, 80);
  if (user.accountType === 'mayorista' && user.businessName) {
    fields.businessName = clampString(user.businessName, 160);
  }
  if (user.emailNotifications && typeof user.emailNotifications === 'object') {
    fields.emailNotifications = stripUndefinedDeep(user.emailNotifications);
  }
  return fields;
}

export async function upsertUserProfileToFirestore(
  uid: string,
  user: AuthUser
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const ref = doc(db, 'users', safeUid);
  const fields = buildUserProfileFields(safeUid, user);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const updatePayload: Record<string, unknown> = {
        ...fields,
        updatedAt: serverTimestamp(),
      };
      delete updatePayload.uid;
      delete updatePayload.email;
      if (!('businessName' in fields)) {
        updatePayload.businessName = deleteField();
      }
      await updateDoc(ref, updatePayload);
    } else {
      await setDoc(ref, {
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${safeUid}`);
  }
}

function compactProductForCart(product: Product): Product {
  return stripUndefinedDeep({
    ...product,
    image: sanitizeSyncMediaSync(product.image, 120_000) || DEFAULT_FALLBACK_IMAGE,
    additionalImages: undefined,
    videoUrl: undefined,
    seoMetaDescription: undefined,
    seoTags: undefined,
    description: clampString(product.description || '', 400),
    specs: (product.specs || []).slice(0, 5),
  });
}

export interface CloudUserPreferencesPayload {
  cart: CartItem[];
  favorites: string[];
  priceAlerts: Record<string, PriceAlertPreference>;
  compareIds?: string[];
  postalCode: string;
  theme: 'light' | 'dark';
}

function buildSanitizedPreferencesPayload(
  safeUid: string,
  prefs: CloudUserPreferencesPayload
): Record<string, unknown> {
  const safeCart = (prefs.cart || []).slice(0, 50).map((item) => ({
    product: compactProductForCart(item.product),
    quantity: Math.min(999, Math.max(1, Math.round(Number(item.quantity) || 1))),
  }));

  const safeFavorites = Array.from(new Set(prefs.favorites || []))
    .map((id) => clampString(id, 128))
    .filter(Boolean)
    .slice(0, 200);

  const safePriceAlerts: Record<string, PriceAlertPreference> = {};
  for (const [k, v] of Object.entries(prefs.priceAlerts || {}).slice(0, 100)) {
    if (!v) continue;
    safePriceAlerts[clampString(k, 128)] = stripUndefinedDeep(v);
  }

  return {
    userId: safeUid,
    cart: safeCart,
    favorites: safeFavorites,
    priceAlerts: safePriceAlerts,
    compareIds: [],
    postalCode: clampString(prefs.postalCode || '5000', 16),
    theme: prefs.theme === 'dark' ? 'dark' : 'light',
  };
}

export async function ensureUserProfileInFirestore(
  uid: string,
  fallbackProfile: AuthUser,
  initialPrefs: CloudUserPreferencesPayload
): Promise<{ created: boolean }> {
  const safeUid = sanitizeId(uid);
  const userRef = doc(db, 'users', safeUid);
  const prefRef = doc(db, 'users', safeUid, 'preferences', 'storefront');
  try {
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      const batch = writeBatch(db);
      batch.set(userRef, {
        ...buildUserProfileFields(safeUid, fallbackProfile),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(prefRef, {
        ...buildSanitizedPreferencesPayload(safeUid, initialPrefs),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return { created: true };
    }
    const prefSnap = await getDoc(prefRef);
    if (!prefSnap.exists()) {
      await setDoc(prefRef, {
        ...buildSanitizedPreferencesPayload(safeUid, initialPrefs),
        updatedAt: serverTimestamp(),
      });
    }
    return { created: false };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${safeUid}`);
  }
}

export async function upsertUserPreferencesToFirestore(
  uid: string,
  prefs: CloudUserPreferencesPayload,
  fallbackProfile?: AuthUser
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const prefRef = doc(db, 'users', safeUid, 'preferences', 'storefront');
  const userRef = doc(db, 'users', safeUid);

  const prefFields = buildSanitizedPreferencesPayload(safeUid, prefs);

  try {
    const [userSnap, prefSnap] = await Promise.all([getDoc(userRef), getDoc(prefRef)]);
    if (!userSnap.exists() && fallbackProfile) {
      const batch = writeBatch(db);
      batch.set(userRef, {
        ...buildUserProfileFields(safeUid, fallbackProfile),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(prefRef, {
        ...prefFields,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return;
    }

    if (prefSnap.exists()) {
      const updatePayload: Record<string, unknown> = {
        ...prefFields,
        updatedAt: serverTimestamp(),
      };
      delete updatePayload.userId;
      await updateDoc(prefRef, updatePayload);
    } else {
      await setDoc(prefRef, {
        ...prefFields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `users/${safeUid}/preferences/storefront`
    );
  }
}

export async function createOrderInFirestore(
  order: Order,
  userId: string
): Promise<void> {
  const safeOrderId = sanitizeId(order.id, 'PIR');
  const safeUid = sanitizeId(userId);
  const safeItems = (order.items || []).slice(0, 50).map((item) => ({
    product: compactProductForCart(item.product),
    quantity: Math.min(999, Math.max(1, Math.round(Number(item.quantity) || 1))),
  }));

  const payload: Record<string, unknown> = {
    id: safeOrderId,
    userId: safeUid,
    items: safeItems,
    total: Math.max(0, Number(order.total) || 0),
    shippingAddress: {
      fullName: clampString(order.shippingAddress.fullName.trim() || 'Cliente', 140),
      street: clampString(order.shippingAddress.street.trim() || 'Córdoba', 250),
      city: clampString(order.shippingAddress.city.trim() || 'Córdoba', 120),
      postalCode: clampString(order.shippingAddress.postalCode.trim() || '5000', 16),
      state: clampString(order.shippingAddress.state.trim() || 'Córdoba', 80),
    },
    paymentMethod: clampString(order.paymentMethod || 'Mercado Pago', 120),
    createdAtLabel: clampString(
      order.createdAt || new Date().toLocaleDateString('es-AR'),
      64
    ),
    status: 'Pendiente',
    trackingNumber: clampString(order.trackingNumber || `CBA-${Date.now()}`, 64),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (typeof order.subtotal === 'number' && Number.isFinite(order.subtotal) && order.subtotal >= 0) {
    payload.subtotal = order.subtotal;
  }
  if (
    typeof order.shippingCost === 'number' &&
    Number.isFinite(order.shippingCost) &&
    order.shippingCost >= 0
  ) {
    payload.shippingCost = order.shippingCost;
  }
  if (order.shippingZone && order.shippingZone.trim()) {
    payload.shippingZone = clampString(order.shippingZone.trim(), 120);
  }
  if (order.customerEmail && order.customerEmail.trim()) {
    payload.customerEmail = clampString(order.customerEmail.trim(), 200);
  }
  if (order.customerPhone && order.customerPhone.trim()) {
    payload.customerPhone = clampString(order.customerPhone.trim(), 40);
  }
  payload.paymentStatus =
    order.paymentStatus === 'En revisión' ? 'En revisión' : 'Pendiente';
  if (order.paymentReference && order.paymentReference.trim()) {
    payload.paymentReference = clampString(order.paymentReference.trim(), 160);
  }
  if (order.paymentUrl && order.paymentUrl.trim()) {
    payload.paymentUrl = clampString(order.paymentUrl.trim(), 400);
  }
  if (order.carrierName && order.carrierName.trim()) {
    payload.carrierName = clampString(order.carrierName.trim(), 100);
  }
  if (order.dispatchNotes && order.dispatchNotes.trim()) {
    payload.dispatchNotes = clampString(order.dispatchNotes.trim(), 400);
  }

  try {
    await setDoc(doc(db, 'orders', safeOrderId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${safeOrderId}`);
  }
}

export async function updateOrderStatusInFirestore(
  orderId: string,
  newStatus: Order['status']
): Promise<void> {
  const safeOrderId = sanitizeId(orderId);
  try {
    await updateDoc(doc(db, 'orders', safeOrderId), {
      status: newStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${safeOrderId}`);
  }
}

export async function updateOrderLogisticsInFirestore(
  orderId: string,
  updates: {
    status?: Order['status'];
    trackingNumber?: string;
    carrierName?: string;
    paymentStatus?: OrderPaymentStatus;
    paymentReference?: string;
    dispatchNotes?: string;
  }
): Promise<void> {
  const safeOrderId = sanitizeId(orderId);
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.status) {
    payload.status = updates.status;
  }
  if (typeof updates.trackingNumber === 'string' && updates.trackingNumber.trim()) {
    payload.trackingNumber = clampString(updates.trackingNumber.trim(), 64);
  }
  if (typeof updates.carrierName === 'string') {
    payload.carrierName = updates.carrierName.trim()
      ? clampString(updates.carrierName.trim(), 100)
      : deleteField();
  }
  if (updates.paymentStatus) {
    payload.paymentStatus = updates.paymentStatus;
  }
  if (typeof updates.paymentReference === 'string') {
    payload.paymentReference = updates.paymentReference.trim()
      ? clampString(updates.paymentReference.trim(), 160)
      : deleteField();
  }
  if (typeof updates.dispatchNotes === 'string') {
    payload.dispatchNotes = updates.dispatchNotes.trim()
      ? clampString(updates.dispatchNotes.trim(), 400)
      : deleteField();
  }

  try {
    await updateDoc(doc(db, 'orders', safeOrderId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${safeOrderId}`);
  }
}

export async function deleteOrderFromFirestore(orderId: string): Promise<void> {
  const safeOrderId = sanitizeId(orderId);
  try {
    await deleteDoc(doc(db, 'orders', safeOrderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `orders/${safeOrderId}`);
  }
}

export async function seedInitialStorefrontToFirestore(params: {
  products: Product[];
  categories: CategoryItem[];
  heroBannerSettings: HeroBannerSettings;
  promoBannerConfig: PromoBannerGridConfig;
  seoSettings: SeoSettings;
  storeSettings: StoreSettings;
  categoryBannersMap: CategoryBannersMap;
}): Promise<void> {
  try {
    const [prodSnap, catSnap, heroSnap, promoSnap, seoSnap, settingsSnap] =
      await Promise.all([
        getDocs(query(collection(db, 'products'), limit(1))),
        getDocs(query(collection(db, 'categories'), where('isPublic', '==', true), limit(1))),
        getDoc(doc(db, 'storeConfig', 'heroBanner')),
        getDoc(doc(db, 'storeConfig', 'promoBanner')),
        getDoc(doc(db, 'storeConfig', 'seo')),
        getDoc(doc(db, 'storeConfig', 'settings')),
      ]);

    if (prodSnap.empty && params.products.length > 0) {
      await saveProductsBulkToFirestore(params.products);
    }

    if (catSnap.empty && params.categories.length > 0) {
      let orderIdx = 1;
      for (const cat of params.categories) {
        if (cat.id === 'all') continue;
        await saveCategoryToFirestore(cat, orderIdx++);
      }
    }

    if (!heroSnap.exists()) {
      await saveStoreConfigToFirestore('heroBanner', params.heroBannerSettings);
    }
    if (!promoSnap.exists()) {
      await saveStoreConfigToFirestore('promoBanner', params.promoBannerConfig);
    }
    if (!seoSnap.exists()) {
      await saveStoreConfigToFirestore('seo', params.seoSettings);
    }
    if (!settingsSnap.exists()) {
      await saveStoreConfigToFirestore('settings', params.storeSettings);
    }
    if (Object.keys(params.categoryBannersMap || {}).length > 0) {
      const catBannersSnap = await getDocs(
        query(collection(db, 'categoryBanners'), where('isPublic', '==', true), limit(1))
      );
      if (catBannersSnap.empty) {
        await saveCategoryBannersMapToFirestore(params.categoryBannersMap);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'storefront/seed');
  }
}

export interface PublicStorefrontCallbacks {
  onProducts: (products: Product[]) => void;
  onProductsMeta?: (meta: FirestorePageMeta) => void;
  onCategories: (categories: CategoryItem[]) => void;
  onCategoryBanners: (map: CategoryBannersMap) => void;
  onHeroBanner: (settings: HeroBannerSettings) => void;
  onPromoBanner: (config: PromoBannerGridConfig) => void;
  onSeoSettings: (seo: SeoSettings) => void;
  onStoreSettings: (settings: StoreSettings) => void;
  onError: (error: Error) => void;
}

export function subscribePublicStorefront(
  isAdmin: boolean,
  callbacks: PublicStorefrontCallbacks
): Unsubscribe {
  const unsubscribers: Unsubscribe[] = [];

  const handleListenerError = (path: string, err: unknown) => {
    try {
      handleFirestoreError(err, OperationType.LIST, path);
    } catch (wrapped) {
      callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  };

  const productsRef = isAdmin
    ? query(collection(db, 'products'), limit(DEFAULT_PRODUCTS_PAGE_LIMIT))
    : query(
        collection(db, 'products'),
        where('isActive', '==', true),
        limit(DEFAULT_PRODUCTS_PAGE_LIMIT)
      );

  unsubscribers.push(
    onSnapshot(
      productsRef,
      (snap) => {
        callbacks.onProductsMeta?.({
          hasMore: snap.docs.length >= DEFAULT_PRODUCTS_PAGE_LIMIT,
          lastDoc: snap.docs[snap.docs.length - 1] ?? null,
        });
        if (snap.empty) return;
        const list = snap.docs.map((d) => {
          const data = d.data();
          return {
            ...data,
            id: data.id || d.id,
          } as Product;
        });
        list.sort((a, b) => (b.soldQuantity || 0) - (a.soldQuantity || 0));
        callbacks.onProducts(list);
      },
      (err) => handleListenerError('products', err)
    )
  );

  const categoriesRef = isAdmin
    ? collection(db, 'categories')
    : query(collection(db, 'categories'), where('isPublic', '==', true));

  unsubscribers.push(
    onSnapshot(
      categoriesRef,
      (snap) => {
        if (snap.empty) return;
        const rows = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            label: String(data.label || d.id),
            order: typeof data.order === 'number' ? data.order : 999,
          };
        });
        rows.sort((a, b) => a.order - b.order);
        const normalized: CategoryItem[] = [
          { id: 'all', label: 'Todo' },
          ...rows
            .filter((r) => r.id !== 'all')
            .map(({ id, label }) => ({ id, label })),
        ];
        callbacks.onCategories(normalized);
      },
      (err) => handleListenerError('categories', err)
    )
  );

  const bannersRef = isAdmin
    ? collection(db, 'categoryBanners')
    : query(collection(db, 'categoryBanners'), where('isPublic', '==', true));

  unsubscribers.push(
    onSnapshot(
      bannersRef,
      (snap) => {
        if (snap.empty) return;
        const nextMap: CategoryBannersMap = {};
        snap.docs.forEach((d) => {
          const data = d.data() as CategoryBannerConfig & { categoryId?: string };
          const catId = data.categoryId || d.id;
          nextMap[catId] = {
            ...data,
            categoryId: catId,
          };
        });
        callbacks.onCategoryBanners(nextMap);
      },
      (err) => handleListenerError('categoryBanners', err)
    )
  );

  const attachConfigDoc = <T>(
    configId: 'heroBanner' | 'promoBanner' | 'seo' | 'settings',
    onData: (val: T) => void
  ) => {
    unsubscribers.push(
      onSnapshot(
        doc(db, 'storeConfig', configId),
        (snap) => {
          if (!snap.exists()) return;
          const docData = snap.data();
          if (docData && docData.data && typeof docData.data === 'object') {
            onData(docData.data as T);
          }
        },
        (err) => handleListenerError(`storeConfig/${configId}`, err)
      )
    );
  };

  attachConfigDoc<HeroBannerSettings>('heroBanner', callbacks.onHeroBanner);
  attachConfigDoc<PromoBannerGridConfig>('promoBanner', callbacks.onPromoBanner);
  attachConfigDoc<SeoSettings>('seo', callbacks.onSeoSettings);
  attachConfigDoc<StoreSettings>('settings', callbacks.onStoreSettings);

  return () => {
    unsubscribers.forEach((u) => u());
  };
}

export async function fetchMorePublicProductsFromFirestore(
  isAdmin: boolean,
  lastDoc: QueryDocumentSnapshot<DocumentData>,
  pageLimit = DEFAULT_PRODUCTS_PAGE_LIMIT
): Promise<{ products: Product[]; meta: FirestorePageMeta }> {
  try {
    const q = isAdmin
      ? query(collection(db, 'products'), startAfter(lastDoc), limit(pageLimit))
      : query(
          collection(db, 'products'),
          where('isActive', '==', true),
          startAfter(lastDoc),
          limit(pageLimit)
        );
    const snap = await getDocs(q);
    const products = snap.docs.map((d) => {
      const data = d.data();
      return {
        ...data,
        id: data.id || d.id,
      } as Product;
    });
    products.sort((a, b) => (b.soldQuantity || 0) - (a.soldQuantity || 0));
    return {
      products,
      meta: {
        hasMore: snap.docs.length >= pageLimit,
        lastDoc: snap.docs[snap.docs.length - 1] ?? null,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export interface UserCloudCallbacks {
  onProfile: (user: AuthUser) => void;
  onPreferences: (prefs: CloudUserPreferencesPayload) => void;
  onOrders: (orders: Order[]) => void;
  onOrdersMeta?: (meta: FirestorePageMeta) => void;
  onUploadedImages?: (images: UploadedImage[]) => void;
  onUploadedImagesMeta?: (meta: FirestorePageMeta) => void;
  onError: (error: Error) => void;
}

function mapOrderSnapshotDoc(d: QueryDocumentSnapshot<DocumentData>): {
  order: Order;
  ts: number;
} {
  const data = d.data();
  const createdTs =
    data.createdAt && typeof data.createdAt.toMillis === 'function'
      ? data.createdAt.toMillis()
      : 0;
  return {
    ts: createdTs,
    order: {
      id: String(data.id || d.id),
      items: Array.isArray(data.items) ? (data.items as CartItem[]) : [],
      subtotal: typeof data.subtotal === 'number' ? data.subtotal : undefined,
      shippingCost:
        typeof data.shippingCost === 'number' ? data.shippingCost : undefined,
      shippingZone: data.shippingZone ? String(data.shippingZone) : undefined,
      total: Number(data.total) || 0,
      shippingAddress: data.shippingAddress || {
        fullName: '',
        street: '',
        city: '',
        postalCode: '5000',
        state: 'Córdoba',
      },
      customerEmail: data.customerEmail ? String(data.customerEmail) : undefined,
      customerPhone: data.customerPhone ? String(data.customerPhone) : undefined,
      paymentMethod: String(data.paymentMethod || ''),
      paymentStatus: data.paymentStatus
        ? (String(data.paymentStatus) as OrderPaymentStatus)
        : undefined,
      paymentReference: data.paymentReference
        ? String(data.paymentReference)
        : undefined,
      paymentUrl: data.paymentUrl ? String(data.paymentUrl) : undefined,
      carrierName: data.carrierName ? String(data.carrierName) : undefined,
      dispatchNotes: data.dispatchNotes ? String(data.dispatchNotes) : undefined,
      createdAt: String(data.createdAtLabel || 'Hoy'),
      status: (data.status || 'Pendiente') as Order['status'],
      trackingNumber: String(data.trackingNumber || ''),
    },
  };
}

function mapUploadedImageSnapshotDoc(d: QueryDocumentSnapshot<DocumentData>): {
  img: UploadedImage;
  ts: number;
} {
  const data = d.data();
  const ts =
    data.createdAt && typeof data.createdAt.toMillis === 'function'
      ? data.createdAt.toMillis()
      : 0;
  return {
    ts,
    img: {
      id: String(data.id || d.id),
      name: String(data.name || 'Imagen'),
      dataUrl: String(data.dataUrl || ''),
      uploadedAt: String(data.uploadedAt || ''),
    },
  };
}

export function subscribeUserCloudState(
  uid: string,
  isAdmin: boolean,
  callbacks: UserCloudCallbacks
): Unsubscribe {
  const safeUid = sanitizeId(uid);
  const unsubscribers: Unsubscribe[] = [];
  let cancelled = false;

  const handleListenerError = (path: string, err: unknown) => {
    try {
      handleFirestoreError(err, OperationType.GET, path);
    } catch (wrapped) {
      callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  };

  let prefUnsub: Unsubscribe | null = null;

  const attachPreferencesListener = () => {
    if (cancelled || prefUnsub) return;
    prefUnsub = onSnapshot(
      doc(db, 'users', safeUid, 'preferences', 'storefront'),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        callbacks.onPreferences({
          cart: Array.isArray(d.cart) ? (d.cart as CartItem[]) : [],
          favorites: Array.isArray(d.favorites) ? (d.favorites as string[]) : [],
          priceAlerts:
            d.priceAlerts && typeof d.priceAlerts === 'object'
              ? (d.priceAlerts as Record<string, PriceAlertPreference>)
              : {},
          postalCode: typeof d.postalCode === 'string' ? d.postalCode : '5000',
          theme: d.theme === 'dark' ? 'dark' : 'light',
        });
      },
      (err) =>
        handleListenerError(`users/${safeUid}/preferences/storefront`, err)
    );
    unsubscribers.push(prefUnsub);
  };

  unsubscribers.push(
    onSnapshot(
      doc(db, 'users', safeUid),
      (snap) => {
        if (!snap.exists()) return;
        attachPreferencesListener();
        const d = snap.data();
        const profile: AuthUser = {
          name: String(d.name || ''),
          phone: String(d.phone || ''),
          documentId: String(d.documentId || ''),
          address: String(d.address || ''),
          addressReference: d.addressReference ? String(d.addressReference) : undefined,
          city: String(d.city || ''),
          province: String(d.province || 'Córdoba'),
          postalCode: String(d.postalCode || '5000'),
          email: String(d.email || ''),
          accountType: d.accountType === 'mayorista' ? 'mayorista' : 'cliente',
          businessName: d.businessName ? String(d.businessName) : undefined,
          emailNotifications: d.emailNotifications || undefined,
        };
        callbacks.onProfile(profile);
      },
      (err) => handleListenerError(`users/${safeUid}`, err)
    )
  );

  const ordersRef = isAdmin
    ? query(
        collection(db, 'orders'),
        orderBy('createdAt', 'desc'),
        limit(DEFAULT_ORDERS_PAGE_LIMIT)
      )
    : query(
        collection(db, 'orders'),
        where('userId', '==', safeUid),
        limit(DEFAULT_ORDERS_PAGE_LIMIT)
      );

  unsubscribers.push(
    onSnapshot(
      ordersRef,
      (snap) => {
        const rows = snap.docs.map(mapOrderSnapshotDoc);
        rows.sort((a, b) => b.ts - a.ts);
        callbacks.onOrdersMeta?.({
          hasMore: snap.docs.length >= DEFAULT_ORDERS_PAGE_LIMIT,
          lastDoc: snap.docs[snap.docs.length - 1] ?? null,
        });
        callbacks.onOrders(rows.map((r) => r.order));
      },
      (err) => handleListenerError('orders', err)
    )
  );

  if (isAdmin && callbacks.onUploadedImages) {
    const onImages = callbacks.onUploadedImages;
    const imagesRef = query(
      collection(db, 'uploadedImages'),
      orderBy('createdAt', 'desc'),
      limit(DEFAULT_IMAGES_PAGE_LIMIT)
    );
    unsubscribers.push(
      onSnapshot(
        imagesRef,
        (snap) => {
          const imgs = snap.docs.map(mapUploadedImageSnapshotDoc);
          imgs.sort((a, b) => b.ts - a.ts);
          callbacks.onUploadedImagesMeta?.({
            hasMore: snap.docs.length >= DEFAULT_IMAGES_PAGE_LIMIT,
            lastDoc: snap.docs[snap.docs.length - 1] ?? null,
          });
          onImages(imgs.map((r) => r.img));
        },
        (err) => handleListenerError('uploadedImages', err)
      )
    );
  }

  return () => {
    cancelled = true;
    unsubscribers.forEach((u) => u());
  };
}

export async function fetchMoreOrdersFromFirestore(
  uid: string,
  isAdmin: boolean,
  lastDoc: QueryDocumentSnapshot<DocumentData>,
  pageLimit = DEFAULT_ORDERS_PAGE_LIMIT
): Promise<{ orders: Order[]; meta: FirestorePageMeta }> {
  const safeUid = sanitizeId(uid);
  try {
    const q = isAdmin
      ? query(
          collection(db, 'orders'),
          orderBy('createdAt', 'desc'),
          startAfter(lastDoc),
          limit(pageLimit)
        )
      : query(
          collection(db, 'orders'),
          where('userId', '==', safeUid),
          startAfter(lastDoc),
          limit(pageLimit)
        );
    const snap = await getDocs(q);
    const rows = snap.docs.map(mapOrderSnapshotDoc);
    rows.sort((a, b) => b.ts - a.ts);
    return {
      orders: rows.map((r) => r.order),
      meta: {
        hasMore: snap.docs.length >= pageLimit,
        lastDoc: snap.docs[snap.docs.length - 1] ?? null,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function fetchMoreUploadedImagesFromFirestore(
  lastDoc: QueryDocumentSnapshot<DocumentData>,
  pageLimit = DEFAULT_IMAGES_PAGE_LIMIT
): Promise<{ images: UploadedImage[]; meta: FirestorePageMeta }> {
  try {
    const q = query(
      collection(db, 'uploadedImages'),
      orderBy('createdAt', 'desc'),
      startAfter(lastDoc),
      limit(pageLimit)
    );
    const snap = await getDocs(q);
    const imgs = snap.docs.map(mapUploadedImageSnapshotDoc);
    imgs.sort((a, b) => b.ts - a.ts);
    return {
      images: imgs.map((r) => r.img),
      meta: {
        hasMore: snap.docs.length >= pageLimit,
        lastDoc: snap.docs[snap.docs.length - 1] ?? null,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'uploadedImages');
  }
}

export const REVIEW_AUTHOR_MAX_LEN = 80;
export const REVIEW_TITLE_MAX_LEN = 100;
export const REVIEW_COMMENT_MIN_LEN = 3;
export const REVIEW_COMMENT_MAX_LEN = 400;

function mapProductReviewDoc(
  d: QueryDocumentSnapshot<DocumentData>,
  safeProductId: string
): Review {
  const data = d.data();
  const createdAtMs =
    data.createdAt && typeof data.createdAt.toMillis === 'function'
      ? data.createdAt.toMillis()
      : 0;
  const updatedAtMs =
    data.updatedAt && typeof data.updatedAt.toMillis === 'function'
      ? data.updatedAt.toMillis()
      : createdAtMs;
  return {
    id: String(data.id || d.id),
    productId: String(data.productId || safeProductId),
    userId: String(data.userId || d.id),
    author: clampString(data.author || 'Usuario registrado', REVIEW_AUTHOR_MAX_LEN),
    rating: Math.min(5, Math.max(1, Math.round(Number(data.rating) || 5))),
    date: clampString(data.dateLabel || 'Reciente', 64),
    title: clampString(data.title || '', REVIEW_TITLE_MAX_LEN),
    comment: clampString(data.comment || '', REVIEW_COMMENT_MAX_LEN),
    helpfulCount: Math.max(0, Math.round(Number(data.helpfulCount) || 0)),
    createdAtMs,
    updatedAtMs,
  };
}

export function subscribeProductReviews(
  productId: string,
  onReviews: (reviews: Review[]) => void,
  onError?: (error: Error) => void,
  onMeta?: (meta: FirestorePageMeta) => void
): Unsubscribe {
  const safeProductId = sanitizeId(productId, 'PIR');
  const reviewsQuery = query(
    collection(db, 'products', safeProductId, 'reviews'),
    where('isPublic', '==', true),
    limit(DEFAULT_REVIEWS_PAGE_LIMIT)
  );

  return onSnapshot(
    reviewsQuery,
    (snap) => {
      const list: Review[] = snap.docs.map((d) => mapProductReviewDoc(d, safeProductId));
      list.sort(
        (a, b) =>
          (b.updatedAtMs || b.createdAtMs || 0) - (a.updatedAtMs || a.createdAtMs || 0)
      );
      onMeta?.({
        hasMore: snap.docs.length >= DEFAULT_REVIEWS_PAGE_LIMIT,
        lastDoc: snap.docs[snap.docs.length - 1] ?? null,
      });
      onReviews(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, `products/${safeProductId}/reviews`);
      } catch (wrapped) {
        if (onError) {
          onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    }
  );
}

export async function fetchMoreProductReviewsFromFirestore(
  productId: string,
  lastDoc: QueryDocumentSnapshot<DocumentData>,
  pageLimit = DEFAULT_REVIEWS_PAGE_LIMIT
): Promise<{ reviews: Review[]; meta: FirestorePageMeta }> {
  const safeProductId = sanitizeId(productId, 'PIR');
  try {
    const q = query(
      collection(db, 'products', safeProductId, 'reviews'),
      where('isPublic', '==', true),
      startAfter(lastDoc),
      limit(pageLimit)
    );
    const snap = await getDocs(q);
    const reviews = snap.docs.map((d) => mapProductReviewDoc(d, safeProductId));
    reviews.sort(
      (a, b) =>
        (b.updatedAtMs || b.createdAtMs || 0) - (a.updatedAtMs || a.createdAtMs || 0)
    );
    return {
      reviews,
      meta: {
        hasMore: snap.docs.length >= pageLimit,
        lastDoc: snap.docs[snap.docs.length - 1] ?? null,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `products/${safeProductId}/reviews`);
  }
}

export async function upsertProductReviewInFirestore(params: {
  productId: string;
  userId: string;
  author: string;
  rating: number;
  title?: string;
  comment: string;
}): Promise<void> {
  const safeProductId = sanitizeId(params.productId, 'PIR');
  const safeUid = sanitizeId(params.userId, 'user');
  const trimmedComment = (params.comment || '').trim();
  if (trimmedComment.length < REVIEW_COMMENT_MIN_LEN) {
    throw new Error(
      `El comentario debe tener al menos ${REVIEW_COMMENT_MIN_LEN} caracteres.`
    );
  }

  const safeAuthor = clampString(
    (params.author || '').trim() || 'Cliente registrado',
    REVIEW_AUTHOR_MAX_LEN
  );
  const safeTitle = clampString((params.title || '').trim(), REVIEW_TITLE_MAX_LEN);
  const safeComment = clampString(trimmedComment, REVIEW_COMMENT_MAX_LEN);
  const safeRating = Math.min(5, Math.max(1, Math.round(Number(params.rating) || 5)));
  const dateLabel = clampString(
    new Date().toLocaleDateString('es-AR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    64
  );

  const reviewRef = doc(db, 'products', safeProductId, 'reviews', safeUid);

  try {
    const existingSnap = await getDoc(reviewRef);
    if (existingSnap.exists()) {
      await updateDoc(reviewRef, {
        author: safeAuthor,
        rating: safeRating,
        title: safeTitle,
        comment: safeComment,
        dateLabel,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(reviewRef, {
        id: safeUid,
        productId: safeProductId,
        userId: safeUid,
        author: safeAuthor,
        rating: safeRating,
        title: safeTitle,
        comment: safeComment,
        helpfulCount: 0,
        dateLabel,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `products/${safeProductId}/reviews/${safeUid}`
    );
  }
}

export async function deleteProductReviewFromFirestore(
  productId: string,
  userId: string
): Promise<void> {
  const safeProductId = sanitizeId(productId, 'PIR');
  const safeUid = sanitizeId(userId, 'user');
  try {
    await deleteDoc(doc(db, 'products', safeProductId, 'reviews', safeUid));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `products/${safeProductId}/reviews/${safeUid}`
    );
  }
}

export interface AdminEmailIntegrationConfig {
  id: 'email';
  providerPreference: 'auto' | 'resend' | 'sendgrid';
  resendApiKey?: string;
  sendgridApiKey?: string;
  fromAddress: string;
  replyTo?: string;
  lastVerifiedAt?: string;
  lastVerifiedProvider?: 'resend' | 'sendgrid' | 'preview' | 'none';
  lastVerifiedDetail?: string;
  updatedByUid?: string;
}

export async function saveAdminEmailIntegrationToFirestore(
  config: AdminEmailIntegrationConfig,
  adminUid: string
): Promise<void> {
  const safeUid = sanitizeId(adminUid, 'admin');
  const safePref =
    config.providerPreference === 'resend' || config.providerPreference === 'sendgrid'
      ? config.providerPreference
      : 'auto';
  const safeLastProvider =
    config.lastVerifiedProvider === 'resend' ||
    config.lastVerifiedProvider === 'sendgrid' ||
    config.lastVerifiedProvider === 'preview'
      ? config.lastVerifiedProvider
      : 'none';

  const payload: Record<string, unknown> = {
    id: 'email',
    providerPreference: safePref,
    resendApiKey: clampString((config.resendApiKey || '').trim(), 300),
    sendgridApiKey: clampString((config.sendgridApiKey || '').trim(), 300),
    fromAddress: clampString((config.fromAddress || '').trim(), 200),
    replyTo: clampString((config.replyTo || '').trim(), 200),
    lastVerifiedAt: clampString((config.lastVerifiedAt || '').trim(), 64),
    lastVerifiedProvider: safeLastProvider,
    lastVerifiedDetail: clampString((config.lastVerifiedDetail || '').trim(), 300),
    updatedByUid: safeUid,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'adminIntegrations', 'email'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'adminIntegrations/email');
  }
}

export async function fetchAdminEmailIntegrationFromFirestore(): Promise<AdminEmailIntegrationConfig | null> {
  try {
    const snap = await getDoc(doc(db, 'adminIntegrations', 'email'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      id: 'email',
      providerPreference:
        d.providerPreference === 'resend' || d.providerPreference === 'sendgrid'
          ? d.providerPreference
          : 'auto',
      resendApiKey: typeof d.resendApiKey === 'string' ? d.resendApiKey : '',
      sendgridApiKey: typeof d.sendgridApiKey === 'string' ? d.sendgridApiKey : '',
      fromAddress: typeof d.fromAddress === 'string' ? d.fromAddress : '',
      replyTo: typeof d.replyTo === 'string' ? d.replyTo : '',
      lastVerifiedAt: typeof d.lastVerifiedAt === 'string' ? d.lastVerifiedAt : '',
      lastVerifiedProvider:
        d.lastVerifiedProvider === 'resend' ||
        d.lastVerifiedProvider === 'sendgrid' ||
        d.lastVerifiedProvider === 'preview'
          ? d.lastVerifiedProvider
          : 'none',
      lastVerifiedDetail:
        typeof d.lastVerifiedDetail === 'string' ? d.lastVerifiedDetail : '',
      updatedByUid: typeof d.updatedByUid === 'string' ? d.updatedByUid : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'adminIntegrations/email');
  }
}

export async function deleteAdminEmailIntegrationFromFirestore(): Promise<void> {
  try {
    await deleteDoc(doc(db, 'adminIntegrations', 'email'));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'adminIntegrations/email');
  }
}

export const QUESTION_MIN_LEN = 5;
export const QUESTION_MAX_LEN = 400;
export const QUESTION_ANSWER_MAX_LEN = 1000;
export const QUESTION_ASKER_MAX_LEN = 80;
export const QUESTION_SELLER_NAME_MAX_LEN = 80;

function formatSpanishShortDate(date = new Date()): string {
  return clampString(
    date.toLocaleDateString('es-AR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    64
  );
}

function mapProductQuestionDoc(
  docId: string,
  data: Record<string, unknown>
): Question {
  const toMillis = (val: unknown): number => {
    if (
      val &&
      typeof val === 'object' &&
      'toMillis' in val &&
      typeof (val as { toMillis?: unknown }).toMillis === 'function'
    ) {
      return (val as { toMillis: () => number }).toMillis();
    }
    return 0;
  };

  const createdAtMs = toMillis(data.createdAt);
  const updatedAtMs = toMillis(data.updatedAt) || createdAtMs;
  const answeredAtMs = toMillis(data.answeredAt);
  const rawAnswer = clampString(data.answer || '', QUESTION_ANSWER_MAX_LEN).trim();

  return {
    id: String(data.id || docId),
    productId: String(data.productId || ''),
    productTitle: clampString(data.productTitle || '', 200) || undefined,
    userId: typeof data.userId === 'string' && data.userId ? data.userId : undefined,
    askerName: clampString(data.askerName || 'Comprador', QUESTION_ASKER_MAX_LEN),
    question: clampString(data.question || '', QUESTION_MAX_LEN),
    answer: rawAnswer || undefined,
    answeredByName: rawAnswer
      ? clampString(
          data.answeredByName || 'El Pirata CBA · Vendedor',
          QUESTION_SELLER_NAME_MAX_LEN
        )
      : undefined,
    date: clampString(data.dateLabel || 'Reciente', 64),
    answerDate: rawAnswer
      ? clampString(data.answerDateLabel || 'Respondida', 64)
      : undefined,
    isPublic: data.isPublic !== false,
    notifyByEmail: data.notifyByEmail !== false,
    createdAtMs,
    updatedAtMs,
    answeredAtMs: answeredAtMs || undefined,
  };
}

export function subscribeProductQuestions(
  productId: string,
  onQuestions: (questions: Question[]) => void,
  onError?: (error: Error) => void,
  onMeta?: (meta: FirestorePageMeta) => void
): Unsubscribe {
  const safeProductId = sanitizeId(productId, 'PIR');
  const questionsQuery = query(
    collection(db, 'productQuestions'),
    where('productId', '==', safeProductId),
    where('isPublic', '==', true),
    limit(DEFAULT_QUESTIONS_PAGE_LIMIT)
  );

  return onSnapshot(
    questionsQuery,
    (snap) => {
      const list: Question[] = snap.docs.map((d) =>
        mapProductQuestionDoc(d.id, d.data() as Record<string, unknown>)
      );
      list.sort(
        (a, b) =>
          (b.createdAtMs || b.updatedAtMs || 0) - (a.createdAtMs || a.updatedAtMs || 0)
      );
      onMeta?.({
        hasMore: snap.docs.length >= DEFAULT_QUESTIONS_PAGE_LIMIT,
        lastDoc: snap.docs[snap.docs.length - 1] ?? null,
      });
      onQuestions(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'productQuestions');
      } catch (wrapped) {
        if (onError) {
          onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    }
  );
}

export async function fetchMoreProductQuestionsFromFirestore(
  productId: string,
  lastDoc: QueryDocumentSnapshot<DocumentData>,
  pageLimit = DEFAULT_QUESTIONS_PAGE_LIMIT
): Promise<{ questions: Question[]; meta: FirestorePageMeta }> {
  const safeProductId = sanitizeId(productId, 'PIR');
  try {
    const q = query(
      collection(db, 'productQuestions'),
      where('productId', '==', safeProductId),
      where('isPublic', '==', true),
      startAfter(lastDoc),
      limit(pageLimit)
    );
    const snap = await getDocs(q);
    const questions = snap.docs.map((d) =>
      mapProductQuestionDoc(d.id, d.data() as Record<string, unknown>)
    );
    questions.sort(
      (a, b) =>
        (b.createdAtMs || b.updatedAtMs || 0) - (a.createdAtMs || a.updatedAtMs || 0)
    );
    return {
      questions,
      meta: {
        hasMore: snap.docs.length >= pageLimit,
        lastDoc: snap.docs[snap.docs.length - 1] ?? null,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'productQuestions');
  }
}

export function subscribeAllProductQuestionsForAdmin(
  onQuestions: (questions: Question[]) => void,
  onError?: (error: Error) => void,
  onMeta?: (meta: FirestorePageMeta) => void
): Unsubscribe {
  const adminQuestionsQuery = query(
    collection(db, 'productQuestions'),
    orderBy('createdAt', 'desc'),
    limit(DEFAULT_ADMIN_QUESTIONS_PAGE_LIMIT)
  );
  return onSnapshot(
    adminQuestionsQuery,
    (snap) => {
      const list: Question[] = snap.docs.map((d) =>
        mapProductQuestionDoc(d.id, d.data() as Record<string, unknown>)
      );
      list.sort((a, b) => {
        const aPending = !a.answer;
        const bPending = !b.answer;
        if (aPending !== bPending) return aPending ? -1 : 1;
        return (
          (b.createdAtMs || b.updatedAtMs || 0) -
          (a.createdAtMs || a.updatedAtMs || 0)
        );
      });
      onMeta?.({
        hasMore: snap.docs.length >= DEFAULT_ADMIN_QUESTIONS_PAGE_LIMIT,
        lastDoc: snap.docs[snap.docs.length - 1] ?? null,
      });
      onQuestions(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'productQuestions');
      } catch (wrapped) {
        if (onError) {
          onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    }
  );
}

export async function fetchMoreAdminProductQuestionsFromFirestore(
  lastDoc: QueryDocumentSnapshot<DocumentData>,
  pageLimit = DEFAULT_ADMIN_QUESTIONS_PAGE_LIMIT
): Promise<{ questions: Question[]; meta: FirestorePageMeta }> {
  try {
    const q = query(
      collection(db, 'productQuestions'),
      orderBy('createdAt', 'desc'),
      startAfter(lastDoc),
      limit(pageLimit)
    );
    const snap = await getDocs(q);
    const questions = snap.docs.map((d) =>
      mapProductQuestionDoc(d.id, d.data() as Record<string, unknown>)
    );
    questions.sort((a, b) => {
      const aPending = !a.answer;
      const bPending = !b.answer;
      if (aPending !== bPending) return aPending ? -1 : 1;
      return (
        (b.createdAtMs || b.updatedAtMs || 0) -
        (a.createdAtMs || a.updatedAtMs || 0)
      );
    });
    return {
      questions,
      meta: {
        hasMore: snap.docs.length >= pageLimit,
        lastDoc: snap.docs[snap.docs.length - 1] ?? null,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'productQuestions');
  }
}

export async function createProductQuestionInFirestore(params: {
  productId: string;
  productTitle: string;
  userId: string;
  askerName: string;
  question: string;
  notifyByEmail?: boolean;
}): Promise<Question> {
  const safeProductId = sanitizeId(params.productId, 'PIR');
  const safeUid = sanitizeId(params.userId, 'user');
  const trimmedQuestion = (params.question || '').trim();
  if (trimmedQuestion.length < QUESTION_MIN_LEN) {
    throw new Error(
      `Tu consulta debe tener al menos ${QUESTION_MIN_LEN} caracteres.`
    );
  }

  const questionId = sanitizeId(
    `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    'q'
  );
  const safeProductTitle = clampString(
    (params.productTitle || '').trim() || 'Artículo El Pirata CBA',
    200
  );
  const safeAskerName = clampString(
    (params.askerName || '').trim() || 'Cliente registrado',
    QUESTION_ASKER_MAX_LEN
  );
  const safeQuestion = clampString(trimmedQuestion, QUESTION_MAX_LEN);
  const dateLabel = formatSpanishShortDate();
  const notifyByEmail = params.notifyByEmail !== false;

  try {
    await setDoc(doc(db, 'productQuestions', questionId), {
      id: questionId,
      productId: safeProductId,
      productTitle: safeProductTitle,
      userId: safeUid,
      askerName: safeAskerName,
      question: safeQuestion,
      answer: '',
      answeredByName: '',
      dateLabel,
      answerDateLabel: '',
      isPublic: true,
      notifyByEmail,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `productQuestions/${questionId}`
    );
  }

  return {
    id: questionId,
    productId: safeProductId,
    productTitle: safeProductTitle,
    userId: safeUid,
    askerName: safeAskerName,
    question: safeQuestion,
    date: dateLabel,
    isPublic: true,
    notifyByEmail,
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };
}

export async function answerProductQuestionInFirestore(params: {
  questionId: string;
  answer: string;
  answeredByName?: string;
  productTitle?: string;
  isPublic?: boolean;
}): Promise<{ answerDateLabel: string; answeredByName: string; trimmedAnswer: string }> {
  const safeId = sanitizeId(params.questionId, 'q');
  const trimmedAnswer = clampString((params.answer || '').trim(), QUESTION_ANSWER_MAX_LEN);
  const safeResponder = trimmedAnswer
    ? clampString(
        (params.answeredByName || '').trim() || 'El Pirata CBA · Vendedor',
        QUESTION_SELLER_NAME_MAX_LEN
      )
    : '';
  const answerDateLabel = trimmedAnswer ? formatSpanishShortDate() : '';

  const payload: Record<string, unknown> = {
    answer: trimmedAnswer,
    answeredByName: safeResponder,
    answerDateLabel,
    answeredAt: trimmedAnswer ? serverTimestamp() : deleteField(),
    updatedAt: serverTimestamp(),
  };
  if (typeof params.isPublic === 'boolean') {
    payload.isPublic = params.isPublic;
  }
  if (params.productTitle && params.productTitle.trim()) {
    payload.productTitle = clampString(params.productTitle.trim(), 200);
  }

  try {
    await updateDoc(doc(db, 'productQuestions', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `productQuestions/${safeId}`);
  }

  return { answerDateLabel, answeredByName: safeResponder, trimmedAnswer };
}

export async function toggleProductQuestionVisibilityInFirestore(
  questionId: string,
  isPublic: boolean
): Promise<void> {
  const safeId = sanitizeId(questionId, 'q');
  try {
    await updateDoc(doc(db, 'productQuestions', safeId), {
      isPublic: Boolean(isPublic),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `productQuestions/${safeId}`);
  }
}

export async function deleteProductQuestionFromFirestore(
  questionId: string
): Promise<void> {
  const safeId = sanitizeId(questionId, 'q');
  try {
    await deleteDoc(doc(db, 'productQuestions', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `productQuestions/${safeId}`);
  }
}

export async function getCustomerEmailForQuestionReply(userId: string): Promise<{
  email: string;
  name: string;
  subscribed: boolean;
} | null> {
  const safeUid = sanitizeId(userId, 'user');
  try {
    const snap = await getDoc(doc(db, 'users', safeUid));
    if (!snap.exists()) return null;
    const d = snap.data();
    const email = typeof d.email === 'string' ? d.email.trim() : '';
    const name = typeof d.name === 'string' ? d.name.trim() : '';
    const prefs =
      d.emailNotifications && typeof d.emailNotifications === 'object'
        ? (d.emailNotifications as { subscribed?: boolean })
        : undefined;
    return {
      email,
      name,
      subscribed: prefs?.subscribed !== false,
    };
  } catch {
    return null;
  }
}
