import { Product } from '../types';

export interface SanitizedBannerLink {
  href: string;
  kind: 'external' | 'hash' | 'internal';
}

export function sanitizeBannerLinkUrl(rawUrl?: string): SanitizedBannerLink | null {
  const clean = (rawUrl || '').trim();
  if (!clean) return null;
  if (/^(?:javascript|data|vbscript):/i.test(clean)) return null;
  if (clean.startsWith('#')) {
    return { href: clean, kind: 'hash' };
  }
  if (clean.startsWith('/') || clean.startsWith('?')) {
    return { href: clean, kind: 'internal' };
  }
  if (/^(?:https?:\/\/|mailto:|tel:)/i.test(clean)) {
    return { href: clean, kind: 'external' };
  }
  if (/^[a-z0-9.-]+\.[a-z]{2,}(?:\/.*)?$/i.test(clean)) {
    return { href: `https://${clean}`, kind: 'external' };
  }
  return null;
}

export function buildProductDetailHref(productId?: string): string {
  const clean = (productId || '').trim();
  if (!clean) return '';
  return `?productId=${encodeURIComponent(clean)}`;
}

export function buildCategoryHref(categoryId?: string): string {
  const clean = (categoryId || '').trim();
  if (!clean || clean === 'all') return '#catalogo';
  return `?categoria=${encodeURIComponent(clean)}`;
}

export function extractProductIdFromLink(rawUrl?: string): string | undefined {
  const clean = (rawUrl || '').trim();
  if (!clean) return undefined;
  const lower = clean.toLowerCase();
  if (lower.startsWith('#producto:') || lower.startsWith('#product:')) {
    const id = clean.slice(clean.indexOf(':') + 1).trim();
    return id || undefined;
  }
  try {
    const base =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://elpiratacba.local';
    const parsed = new URL(clean, base);
    const paramId =
      parsed.searchParams.get('productId') ||
      parsed.searchParams.get('producto') ||
      parsed.searchParams.get('product');
    if (paramId && paramId.trim()) {
      return paramId.trim();
    }
  } catch {
    // fallback regex below
  }
  const match = clean.match(/[?&#](?:productId|producto|product)=([^&#]+)/i);
  if (match?.[1]) {
    try {
      return decodeURIComponent(match[1]).trim() || undefined;
    } catch {
      return match[1].trim() || undefined;
    }
  }
  return undefined;
}

export function extractCategoryIdFromLink(rawUrl?: string): string | undefined {
  const clean = (rawUrl || '').trim();
  if (!clean) return undefined;
  const lower = clean.toLowerCase();
  if (lower.startsWith('#categoria:') || lower.startsWith('#category:')) {
    const catId = clean.slice(clean.indexOf(':') + 1).trim();
    return catId || undefined;
  }
  try {
    const base =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://elpiratacba.local';
    const parsed = new URL(clean, base);
    const catParam =
      parsed.searchParams.get('categoria') ||
      parsed.searchParams.get('category');
    if (catParam && catParam.trim()) {
      return catParam.trim();
    }
  } catch {
    // ignore parse failure
  }
  const match = clean.match(/[?&#](?:categoria|category)=([^&#]+)/i);
  if (match?.[1]) {
    try {
      return decodeURIComponent(match[1]).trim() || undefined;
    } catch {
      return match[1].trim() || undefined;
    }
  }
  return undefined;
}

export function findProductByBannerMedia(
  products: Product[],
  options: {
    productId?: string;
    linkUrl?: string;
    image?: string;
    title?: string;
    categoryId?: string;
    fallbackToFirstActive?: boolean;
  }
): Product | undefined {
  if (!Array.isArray(products) || products.length === 0) return undefined;

  const targetId =
    (options.productId || '').trim() ||
    extractProductIdFromLink(options.linkUrl);
  if (targetId) {
    const byId = products.find((p) => p.id === targetId);
    if (byId) return byId;
  }

  const cleanImage = (options.image || '').trim();
  if (cleanImage) {
    const byImage = products.find(
      (p) =>
        p.isActive !== false &&
        (p.image === cleanImage || p.additionalImages?.includes(cleanImage))
    );
    if (byImage) return byImage;
  }

  const cleanTitle = (options.title || '').trim().toLowerCase();
  if (cleanTitle) {
    const byTitle = products.find(
      (p) =>
        p.isActive !== false &&
        (p.title.toLowerCase() === cleanTitle ||
          p.title.toLowerCase().includes(cleanTitle) ||
          (p.title.length >= 10 &&
            cleanTitle.includes(p.title.toLowerCase().slice(0, 18))))
    );
    if (byTitle) return byTitle;
  }

  if (options.fallbackToFirstActive) {
    if (options.categoryId && options.categoryId !== 'all') {
      const byCat = products.find(
        (p) => p.isActive !== false && p.category === options.categoryId
      );
      if (byCat) return byCat;
    }
    return products.find((p) => p.isActive !== false) || products[0];
  }

  return undefined;
}

export type BannerRedirectType = 'product' | 'category';

export function inferBannerRedirectType(options: {
  redirectType?: BannerRedirectType;
  productId?: string;
  categoryId?: string;
  linkUrl?: string;
}): BannerRedirectType {
  if (options.redirectType === 'product' || options.redirectType === 'category') {
    return options.redirectType;
  }
  const hasExplicitProd =
    Boolean((options.productId || '').trim()) ||
    Boolean(extractProductIdFromLink(options.linkUrl));
  if (hasExplicitProd) {
    return 'product';
  }
  if ((options.categoryId || '').trim()) {
    return 'category';
  }
  if (extractCategoryIdFromLink(options.linkUrl)) {
    return 'category';
  }
  return 'category';
}

export type ResolvedBannerDestination =
  | { type: 'product'; product: Product; href: string }
  | { type: 'link'; href: string; kind: 'external' | 'hash' | 'internal' }
  | { type: 'category'; categoryId: string; href: string };

export function resolveBannerDestination(
  products: Product[],
  options: {
    redirectType?: BannerRedirectType;
    productId?: string;
    linkUrl?: string;
    categoryId?: string;
    image?: string;
    title?: string;
    matchByImage?: boolean;
  }
): ResolvedBannerDestination | null {
  const directProductId = (options.productId || '').trim();
  const linkProductId = extractProductIdFromLink(options.linkUrl);
  const resolvedProductId = directProductId || linkProductId;
  const linkCategoryId = extractCategoryIdFromLink(options.linkUrl);
  const cleanCategory = (options.categoryId || linkCategoryId || '').trim();
  const safeLink = sanitizeBannerLinkUrl(options.linkUrl);

  if (options.redirectType === 'category') {
    if (safeLink?.kind === 'external') {
      return {
        type: 'link',
        href: safeLink.href,
        kind: 'external',
      };
    }
    if (
      safeLink?.kind === 'hash' &&
      (safeLink.href.toLowerCase() === '#ofertas' ||
        safeLink.href.toLowerCase() === '#offers')
    ) {
      return {
        type: 'link',
        href: safeLink.href,
        kind: 'hash',
      };
    }
    if (cleanCategory) {
      return {
        type: 'category',
        categoryId: cleanCategory,
        href: buildCategoryHref(cleanCategory),
      };
    }
    if (safeLink) {
      return {
        type: 'link',
        href: safeLink.href,
        kind: safeLink.kind,
      };
    }
    return null;
  }

  if (resolvedProductId) {
    const matched = products.find((p) => p.id === resolvedProductId);
    if (matched) {
      return {
        type: 'product',
        product: matched,
        href: buildProductDetailHref(matched.id),
      };
    }
  }

  if (safeLink) {
    if (linkCategoryId && !resolvedProductId) {
      return {
        type: 'category',
        categoryId: linkCategoryId,
        href: buildCategoryHref(linkCategoryId),
      };
    }
    return {
      type: 'link',
      href: safeLink.href,
      kind: safeLink.kind,
    };
  }

  if (options.redirectType !== 'product' && cleanCategory && cleanCategory !== 'all') {
    return {
      type: 'category',
      categoryId: cleanCategory,
      href: buildCategoryHref(cleanCategory),
    };
  }

  if (options.matchByImage) {
    const byMedia = findProductByBannerMedia(products, {
      image: options.image,
      title: options.title,
      categoryId: cleanCategory || undefined,
    });
    if (byMedia) {
      return {
        type: 'product',
        product: byMedia,
        href: buildProductDetailHref(byMedia.id),
      };
    }
  }

  if (cleanCategory) {
    return {
      type: 'category',
      categoryId: cleanCategory,
      href: buildCategoryHref(cleanCategory),
    };
  }

  return null;
}
