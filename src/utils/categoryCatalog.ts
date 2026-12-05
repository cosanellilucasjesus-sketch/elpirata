import { CategoryItem, Product } from '../types';

export type SubcategoryIconKey =
  | 'smartphone'
  | 'headphones'
  | 'watch'
  | 'battery'
  | 'cpu'
  | 'coffee'
  | 'utensils'
  | 'sparkles'
  | 'wind'
  | 'wrench'
  | 'hammer'
  | 'briefcase'
  | 'sun'
  | 'lightbulb'
  | 'zap'
  | 'luggage'
  | 'backpack'
  | 'laptop'
  | 'gamepad'
  | 'monitor'
  | 'trophy'
  | 'package'
  | 'tag';

export interface SubcategoryOption {
  id: string;
  label: string;
  image?: string;
  preferIcon?: boolean;
  isActive?: boolean;
  iconKey: SubcategoryIconKey;
  keywords: string[];
  filterMode?: 'keywords' | 'offers' | 'full' | 'free-shipping' | 'best-seller';
}

export const SUBCATEGORY_ICON_OPTIONS: Array<{
  key: SubcategoryIconKey;
  label: string;
}> = [
  { key: 'smartphone', label: 'Celular' },
  { key: 'headphones', label: 'Audio' },
  { key: 'watch', label: 'Reloj' },
  { key: 'battery', label: 'Batería' },
  { key: 'cpu', label: 'Tech' },
  { key: 'coffee', label: 'Cafetera' },
  { key: 'utensils', label: 'Cocina' },
  { key: 'sparkles', label: 'Hogar' },
  { key: 'wind', label: 'Clima' },
  { key: 'wrench', label: 'Taladro' },
  { key: 'hammer', label: 'Ferretería' },
  { key: 'briefcase', label: 'Maletín' },
  { key: 'sun', label: 'Solar' },
  { key: 'lightbulb', label: 'Lámpara' },
  { key: 'zap', label: 'Rápido' },
  { key: 'luggage', label: 'Viaje' },
  { key: 'backpack', label: 'Mochila' },
  { key: 'laptop', label: 'Notebook' },
  { key: 'gamepad', label: 'Gaming' },
  { key: 'monitor', label: 'Pantalla' },
  { key: 'trophy', label: 'Destacado' },
  { key: 'tag', label: 'Oferta' },
  { key: 'package', label: 'Producto' },
];

const KNOWN_BRANDS: Array<{ label: string; patterns: RegExp[] }> = [
  { label: 'Nexus', patterns: [/\bnexus\b/i] },
  { label: 'Sonic Elite', patterns: [/\bsonic\s*elite\b/i, /\bsonic\b/i] },
  { label: 'Xiaomi', patterns: [/\bxiaomi\b/i, /\bredmi\b/i] },
  { label: 'Samsung', patterns: [/\bsamsung\b/i, /\bgalaxy\b/i] },
  { label: 'Motorola', patterns: [/\bmotorola\b/i, /\bmoto\s+g\b/i] },
  { label: 'Apple', patterns: [/\bapple\b/i, /\biphone\b/i, /\bmacbook\b/i] },
  { label: 'Intel', patterns: [/\bintel\b/i, /\bcore\s*i[3579]\b/i] },
  { label: 'Lenovo', patterns: [/\blenovo\b/i] },
  { label: 'HP', patterns: [/\bhp\b/i] },
  { label: 'Asus', patterns: [/\basus\b/i] },
  { label: 'Sony', patterns: [/\bsony\b/i] },
  { label: 'JBL', patterns: [/\bjbl\b/i] },
  { label: 'Philips', patterns: [/\bphilips\b/i] },
  { label: 'Bosch', patterns: [/\bbosch\b/i] },
  { label: 'DeWalt', patterns: [/\bdewalt\b/i] },
  { label: 'Makita', patterns: [/\bmakita\b/i] },
  { label: 'Stanley', patterns: [/\bstanley\b/i] },
  { label: 'Einhell', patterns: [/\beinhell\b/i] },
  { label: 'Black+Decker', patterns: [/black\s*\+?\s*decker/i] },
];

const CATEGORY_FALLBACK_BRAND: Record<string, string> = {
  electronica: 'El Pirata Tech',
  herramientas: 'Brushless Pro',
  iluminacion: 'SolarPro LED',
  moda: 'UrbanPack',
  hogar: 'Barista Home',
  gaming: 'El Pirata Gaming',
};

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function extractProductBrand(product: Product): string {
  const brandSpec = product.specs?.find((spec) =>
    /^(marca|fabricante|brand|línea|linea)$/i.test(spec.name.trim())
  );
  if (brandSpec && brandSpec.value.trim()) {
    return brandSpec.value.trim();
  }

  const haystack = `${product.title} ${product.description}`;
  for (const entry of KNOWN_BRANDS) {
    if (entry.patterns.some((pattern) => pattern.test(haystack))) {
      return entry.label;
    }
  }

  return CATEGORY_FALLBACK_BRAND[product.category] || 'Importado Directo';
}

export function getCategoryBrands(
  categoryProducts: Product[]
): Array<{ brand: string; count: number }> {
  const counts = new Map<string, number>();

  for (const product of categoryProducts) {
    if (product.isActive === false) continue;
    const brand = extractProductBrand(product);
    counts.set(brand, (counts.get(brand) || 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([brand, count]) => ({ brand, count }))
    .sort((a, b) => b.count - a.count || a.brand.localeCompare(b.brand, 'es-AR'));
}

export function productMatchesBrand(product: Product, selectedBrand: string): boolean {
  return extractProductBrand(product).toLowerCase() === selectedBrand.trim().toLowerCase();
}

interface SubcategoryBlueprint {
  id: string;
  label: string;
  iconKey: SubcategoryIconKey;
  keywords: string[];
}

const SUBCATEGORY_BLUEPRINTS: Record<string, SubcategoryBlueprint[]> = {
  electronica: [
    {
      id: 'celulares-5g',
      label: 'Celulares y 5G',
      iconKey: 'smartphone',
      keywords: ['smartphone', 'celular', 'telefono', '5g', 'dual sim', '200mp'],
    },
    {
      id: 'auriculares-audio',
      label: 'Audio y ANC',
      iconKey: 'headphones',
      keywords: ['auricular', 'audio', 'sonido', 'anc', 'bluetooth', 'parlante'],
    },
    {
      id: 'smartwatches',
      label: 'Smartwatches',
      iconKey: 'watch',
      keywords: ['smartwatch', 'reloj', 'amoled', 'watch', 'sumergible'],
    },
    {
      id: 'carga-energia',
      label: 'Carga Rápida',
      iconKey: 'battery',
      keywords: ['cargador', 'usb-c', '65w', 'bateria', '5000 mah'],
    },
    {
      id: 'gadgets-importados',
      label: 'Gadgets Tech',
      iconKey: 'cpu',
      keywords: ['gadget', 'gps', 'bluetooth 5.3', 'importado'],
    },
  ],
  hogar: [
    {
      id: 'cafeteras-cocina',
      label: 'Cafeteras',
      iconKey: 'coffee',
      keywords: ['cafetera', 'espresso', 'cappuccino', 'latte', 'vaporizador'],
    },
    {
      id: 'electro-hogar',
      label: 'Electrodomésticos',
      iconKey: 'utensils',
      keywords: ['acero', '220v', 'cocina', 'automatica', '15 bares'],
    },
    {
      id: 'bazar-premium',
      label: 'Bazar y Mesa',
      iconKey: 'sparkles',
      keywords: ['bazar', 'mesa', 'taza', 'vaso', 'termo'],
    },
    {
      id: 'climatizacion',
      label: 'Climatización',
      iconKey: 'wind',
      keywords: ['aire', 'ventilador', 'calefactor', 'climatizacion'],
    },
  ],
  herramientas: [
    {
      id: 'taladros-inalambricos',
      label: 'Taladros 20V',
      iconKey: 'wrench',
      keywords: ['taladro', 'atornillador', 'brushless', 'percutor', 'mandril'],
    },
    {
      id: 'baterias-litio',
      label: 'Baterías Litio',
      iconKey: 'battery',
      keywords: ['bateria', 'litio', '2.0ah', 'cargador rapido'],
    },
    {
      id: 'maletines-sets',
      label: 'Maletines y Sets',
      iconKey: 'briefcase',
      keywords: ['maletin', 'mechas', 'puntas', 'set', 'accesorios'],
    },
    {
      id: 'ferreteria-taller',
      label: 'Ferretería Pro',
      iconKey: 'hammer',
      keywords: ['ferreteria', 'taller', 'torque', '55 nm'],
    },
  ],
  iluminacion: [
    {
      id: 'reflectores-solares',
      label: 'Reflectores LED',
      iconKey: 'sun',
      keywords: ['reflector', 'solar', '200w', 'panel solar'],
    },
    {
      id: 'exterior-ip66',
      label: 'Exterior IP66',
      iconKey: 'lightbulb',
      keywords: ['exterior', 'ip66', 'patio', 'galpon', 'lluvia'],
    },
    {
      id: 'sensores-control',
      label: 'Con Sensor',
      iconKey: 'zap',
      keywords: ['sensor', 'movimiento', 'crepuscular', 'control remoto'],
    },
    {
      id: 'iluminacion-comercial',
      label: 'Comercial 6500K',
      iconKey: 'sparkles',
      keywords: ['6500k', 'smd', 'autonomia', 'locales'],
    },
  ],
  moda: [
    {
      id: 'mochilas-ejecutivas',
      label: 'Mochilas USB',
      iconKey: 'backpack',
      keywords: ['mochila', 'ejecutiva', 'notebook', '15.6', 'usb'],
    },
    {
      id: 'seguridad-antirrobo',
      label: 'Antirrobo',
      iconKey: 'briefcase',
      keywords: ['antirrobo', 'bolsillo', 'impermeable', 'oxford'],
    },
    {
      id: 'viaje-carryon',
      label: 'Viaje y Carry-On',
      iconKey: 'luggage',
      keywords: ['viaje', 'carry-on', 'valija', 'avion', 'urbana'],
    },
  ],
  gaming: [
    {
      id: 'notebooks-ultrabook',
      label: 'Notebooks',
      iconKey: 'laptop',
      keywords: ['notebook', 'ultrabook', 'core i7', '16gb', '1tb ssd'],
    },
    {
      id: 'pantallas-2k',
      label: 'Pantallas 2.8K',
      iconKey: 'monitor',
      keywords: ['pantalla', '2.8k', 'antirreflejo', '14"'],
    },
    {
      id: 'perifericos-gamer',
      label: 'Setup Gamer',
      iconKey: 'gamepad',
      keywords: ['gaming', 'gamer', 'rendimiento', 'entretenimiento'],
    },
    {
      id: 'tiempo-libre',
      label: 'Tiempo Libre',
      iconKey: 'trophy',
      keywords: ['tiempo libre', 'diseno', 'estudio', 'trabajo remoto'],
    },
  ],
};

export function findMatchingProductImage(
  categoryProducts: Product[],
  keywords: string[]
): string | undefined {
  const matched = categoryProducts.find((product) => {
    if (product.isActive === false) return false;
    const text = normalizeText(
      `${product.title} ${product.description} ${product.specs.map((s) => `${s.name} ${s.value}`).join(' ')}`
    );
    return keywords.some((kw) => text.includes(normalizeText(kw)));
  });
  return matched?.image;
}

function deriveDynamicLabelFromTitle(title: string): string {
  const words = title
    .replace(/["'()]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !/^\d+$/.test(w));
  return words.slice(0, 2).join(' ') || title.slice(0, 18);
}

export function getCategorySubcategories(
  category: CategoryItem | undefined,
  categoryProducts: Product[]
): SubcategoryOption[] {
  if (!category || category.id === 'all') {
    return [];
  }

  const activeProducts = categoryProducts.filter((p) => p.isActive !== false);
  const blueprint = SUBCATEGORY_BLUEPRINTS[category.id];

  if (blueprint && blueprint.length > 0) {
    return blueprint.map((item) => ({
      id: item.id,
      label: item.label,
      iconKey: item.iconKey,
      keywords: item.keywords,
      filterMode: 'keywords',
      image: findMatchingProductImage(activeProducts, item.keywords),
    }));
  }

  const dynamicList: SubcategoryOption[] = [];
  const seenLabels = new Set<string>();

  for (const prod of activeProducts.slice(0, 5)) {
    const label = deriveDynamicLabelFromTitle(prod.title);
    const key = normalizeText(label);
    if (seenLabels.has(key)) continue;
    seenLabels.add(key);
    const tokens = normalizeText(prod.title)
      .split(/\s+/)
      .filter((t) => t.length >= 4)
      .slice(0, 3);
    dynamicList.push({
      id: `dyn-${prod.id}`,
      label,
      iconKey: 'package',
      keywords: tokens.length > 0 ? tokens : [normalizeText(prod.title)],
      filterMode: 'keywords',
      image: prod.image,
    });
  }

  if (activeProducts.some((p) => p.originalPrice && p.originalPrice > p.price)) {
    dynamicList.push({
      id: 'dyn-offers',
      label: 'En Oferta',
      iconKey: 'tag',
      keywords: [],
      filterMode: 'offers',
    });
  }

  if (activeProducts.some((p) => p.isFull)) {
    dynamicList.push({
      id: 'dyn-full',
      label: 'Stock CBA',
      iconKey: 'zap',
      keywords: [],
      filterMode: 'full',
    });
  }

  if (activeProducts.some((p) => p.isBestSeller)) {
    dynamicList.push({
      id: 'dyn-best',
      label: 'Más Vendidos',
      iconKey: 'trophy',
      keywords: [],
      filterMode: 'best-seller',
    });
  }

  return dynamicList;
}

export function productMatchesSubcategory(
  product: Product,
  subcategory: SubcategoryOption
): boolean {
  if (subcategory.filterMode === 'offers') {
    return Boolean(product.originalPrice && product.originalPrice > product.price);
  }
  if (subcategory.filterMode === 'full') {
    return product.isFull;
  }
  if (subcategory.filterMode === 'free-shipping') {
    return product.freeShipping;
  }
  if (subcategory.filterMode === 'best-seller') {
    return Boolean(product.isBestSeller || product.soldQuantity >= 500);
  }

  const text = normalizeText(
    `${product.title} ${product.description} ${product.specs.map((s) => `${s.name} ${s.value}`).join(' ')}`
  );
  return subcategory.keywords.some((kw) => text.includes(normalizeText(kw)));
}
