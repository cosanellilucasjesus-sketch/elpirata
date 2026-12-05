import { DEFAULT_SEO_SETTINGS, SeoSettings } from '../data/adminMockData';

export const SEO_STORAGE_KEY = 'pirata_seo_settings';
const JSON_LD_SCRIPT_ID = 'pirata-seo-jsonld';

export const loadSeoSettings = (): SeoSettings => {
  if (typeof window === 'undefined') return DEFAULT_SEO_SETTINGS;
  try {
    const raw = localStorage.getItem(SEO_STORAGE_KEY);
    if (!raw) return DEFAULT_SEO_SETTINGS;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return {
        ...DEFAULT_SEO_SETTINGS,
        ...parsed,
      };
    }
  } catch {
    // Fallback to default SEO settings
  }
  return DEFAULT_SEO_SETTINGS;
};

export const saveSeoSettings = (settings: SeoSettings): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SEO_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
};

export const resolveCanonicalUrl = (customCanonical?: string): string => {
  const clean = (customCanonical || '').trim();
  if (clean) return clean;
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}${window.location.pathname}`;
};

export const resolveAbsoluteAssetUrl = (pathOrUrl: string): string => {
  const clean = pathOrUrl.trim();
  if (!clean) return '';
  if (/^https?:\/\/|^data:image\//i.test(clean)) return clean;
  if (typeof window === 'undefined') return clean;
  const normalized = clean.startsWith('/') ? clean : `/${clean}`;
  return `${window.location.origin}${normalized}`;
};

const upsertMetaTag = (
  attrName: 'name' | 'property',
  attrValue: string,
  content: string
) => {
  if (typeof document === 'undefined') return;
  const selector = `meta[${attrName}="${attrValue}"]`;
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!content.trim()) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
};

const upsertLinkTag = (rel: string, href: string) => {
  if (typeof document === 'undefined') return;
  const selector = `link[rel="${rel}"]`;
  let el = document.head.querySelector<HTMLLinkElement>(selector);
  if (!href.trim()) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
};

export const buildStoreJsonLd = (seo: SeoSettings): Record<string, unknown> => {
  const canonical = resolveCanonicalUrl(seo.canonicalUrl);
  const image = resolveAbsoluteAssetUrl(seo.ogImage || '/pwa-512x512.png');

  return {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: seo.ogSiteName.trim() || 'El Pirata CBA',
    description: seo.description.trim() || DEFAULT_SEO_SETTINGS.description,
    url: canonical || undefined,
    image: image || undefined,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Córdoba',
      addressRegion: 'Córdoba',
      postalCode: '5000',
      addressCountry: 'AR',
    },
  };
};

export const applySeoMetadataToDocument = (seo: SeoSettings): void => {
  if (typeof document === 'undefined') return;

  const title = seo.title.trim() || DEFAULT_SEO_SETTINGS.title;
  const description = seo.description.trim() || DEFAULT_SEO_SETTINGS.description;
  const ogTitle = seo.ogTitle.trim() || title;
  const ogDescription = seo.ogDescription.trim() || description;
  const ogSiteName = seo.ogSiteName.trim() || DEFAULT_SEO_SETTINGS.ogSiteName;
  const ogImage = resolveAbsoluteAssetUrl(seo.ogImage || DEFAULT_SEO_SETTINGS.ogImage);
  const canonicalUrl = resolveCanonicalUrl(seo.canonicalUrl);

  document.title = title;

  // Standard SEO Meta Tags
  upsertMetaTag('name', 'description', description);
  upsertMetaTag('name', 'keywords', seo.keywords.trim());
  upsertMetaTag('name', 'robots', seo.robots);
  upsertLinkTag('canonical', canonicalUrl);

  // OpenGraph Tags
  upsertMetaTag('property', 'og:type', 'website');
  upsertMetaTag('property', 'og:title', ogTitle);
  upsertMetaTag('property', 'og:description', ogDescription);
  upsertMetaTag('property', 'og:site_name', ogSiteName);
  upsertMetaTag('property', 'og:url', canonicalUrl);
  upsertMetaTag('property', 'og:image', ogImage);

  // Twitter / X Cards
  upsertMetaTag('name', 'twitter:card', seo.twitterCard);
  upsertMetaTag('name', 'twitter:title', ogTitle);
  upsertMetaTag('name', 'twitter:description', ogDescription);
  upsertMetaTag('name', 'twitter:image', ogImage);

  // Schema.org JSON-LD
  const existingScript = document.getElementById(JSON_LD_SCRIPT_ID);
  if (seo.enableJsonLd) {
    const jsonLd = JSON.stringify(buildStoreJsonLd(seo), null, 2);
    if (existingScript) {
      existingScript.textContent = jsonLd;
    } else {
      const script = document.createElement('script');
      script.id = JSON_LD_SCRIPT_ID;
      script.type = 'application/ld+json';
      script.textContent = jsonLd;
      document.head.appendChild(script);
    }
  } else if (existingScript) {
    existingScript.remove();
  }
};
