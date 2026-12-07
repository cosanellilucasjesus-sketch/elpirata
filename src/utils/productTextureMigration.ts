import type { Product, ProductCardBackgroundConfig } from '../types';
import {
  findTextureById,
  findVisualStyleById,
  normalizeProductCardBackground,
  resolveThematicCardBackgroundForProduct,
} from '../config/productCardCustomization';
import { sanitizeHexColor } from './badgeColors';

export const THEMATIC_TEXTURE_MIGRATION_VERSION = 'v3';

export interface ProductTextureMigrationOptions {
  /**
   * Si es true, recalcula tarjetas con estilos previos (texturas, vidrio o diseños limpios)
   * para redistribuir la variedad visual por categoría (siempre preserva diseños custom subidos).
   */
  overwriteExistingTextures?: boolean;
  /**
   * Paleta opcional de tienda para alinear bordes o fondos al banner Ofertas Relámpago.
   */
  storeCardBackground?: ProductCardBackgroundConfig;
}

export interface ProductTextureMigrationResult {
  products: Product[];
  updatedProducts: Product[];
  migratedCount: number;
  skippedCount: number;
  breakdown: Record<string, number>;
}

export interface RetroactivePaletteApplyOptions {
  scope: 'full' | 'border-only';
  preserveCustomUploads?: boolean;
}

export interface RetroactivePaletteApplyResult {
  products: Product[];
  updatedProducts: Product[];
  updatedCount: number;
  skippedCount: number;
}

/**
 * Verifica si algún producto del catálogo todavía carece de un estilo visual o textura asignada.
 */
export function needsThematicTextureMigration(products: Product[]): boolean {
  return products.some((p) => !normalizeProductCardBackground(p.cardBackground));
}

function resolveDefaultFlashBorderForCard(
  config: ProductCardBackgroundConfig
): { cardBorderColor: string; palettePresetId: string } {
  if (config.mode === 'texture') {
    const preset = findTextureById(config.textureId);
    return {
      cardBorderColor: preset.tone === 'dark' ? '#FACC1566' : '#FDE68A',
      palettePresetId: 'flash-amber-soft',
    };
  }
  if (config.mode === 'glass' || config.mode === 'clean') {
    const style = findVisualStyleById(config.visualStyleId, config.mode);
    return {
      cardBorderColor: style.tone === 'dark' ? '#FACC1566' : '#FDE68A',
      palettePresetId: 'flash-amber-soft',
    };
  }
  return {
    cardBorderColor: '#FDE68A',
    palettePresetId: 'flash-amber-soft',
  };
}

/**
 * Recorre el listado de productos existente y asigna de forma retroactiva el estilo visual
 * dinámico acorde a la categoría y naturaleza de cada producto (texturas fotorrealistas
 * temáticas para carpintería/electrónica/gaming/hogar, efectos de vidrio cristalizado o
 * diseños limpios y modernos) armonizado con la paleta del banner Ofertas Relámpago.
 */
export function migrateProductsWithThematicTextures(
  products: Product[],
  options: ProductTextureMigrationOptions = {}
): ProductTextureMigrationResult {
  const { overwriteExistingTextures = false, storeCardBackground } = options;
  const normalizedStorePalette = normalizeProductCardBackground(storeCardBackground);
  const updatedProducts: Product[] = [];
  const breakdown: Record<string, number> = {};
  let migratedCount = 0;
  let skippedCount = 0;

  const nextProducts = products.map((product) => {
    const currentNormalized = normalizeProductCardBackground(product.cardBackground);

    // Preservar siempre diseños gráficos personalizados subidos por usuario/admin
    if (currentNormalized?.mode === 'custom') {
      skippedCount += 1;
      return product;
    }

    const thematicConfig = resolveThematicCardBackgroundForProduct({
      id: product.id,
      category: product.category,
      categoryLabel: product.categoryLabel,
      title: product.title,
      description: product.description,
    });
    const flashHarmony = resolveDefaultFlashBorderForCard(thematicConfig);
    const harmonizedConfig: ProductCardBackgroundConfig = {
      ...thematicConfig,
      palettePresetId:
        normalizedStorePalette?.palettePresetId || flashHarmony.palettePresetId,
      cardBorderColor:
        normalizedStorePalette?.cardBorderColor || flashHarmony.cardBorderColor,
    };

    const styleKey =
      harmonizedConfig.textureId ||
      harmonizedConfig.visualStyleId ||
      harmonizedConfig.mode;

    const currentKey =
      currentNormalized?.textureId ||
      currentNormalized?.visualStyleId ||
      currentNormalized?.mode;

    const missingFlashBorder =
      !currentNormalized?.cardBorderColor && !currentNormalized?.cardBgColor;

    const shouldAssign =
      !currentNormalized ||
      (overwriteExistingTextures &&
        (currentNormalized.mode !== harmonizedConfig.mode ||
          currentKey !== styleKey ||
          missingFlashBorder));

    if (!shouldAssign) {
      skippedCount += 1;
      return product;
    }

    const mergedConfig: ProductCardBackgroundConfig =
      currentNormalized &&
      currentNormalized.mode === harmonizedConfig.mode &&
      currentKey === styleKey &&
      missingFlashBorder
        ? {
            ...currentNormalized,
            palettePresetId: harmonizedConfig.palettePresetId,
            cardBorderColor: harmonizedConfig.cardBorderColor,
          }
        : harmonizedConfig;

    const migratedProduct: Product = {
      ...product,
      cardBackground: mergedConfig,
    };

    migratedCount += 1;
    breakdown[styleKey] = (breakdown[styleKey] || 0) + 1;
    updatedProducts.push(migratedProduct);
    return migratedProduct;
  });

  return {
    products: nextProducts,
    updatedProducts,
    migratedCount,
    skippedCount,
    breakdown,
  };
}

/**
 * Aplica de forma retroactiva la paleta de colores (fondo, degradado y/o borde)
 * seleccionada en el panel de administración a todos los productos existentes del catálogo.
 */
export function applyCardPaletteToCatalogProducts(
  products: Product[],
  paletteConfig: ProductCardBackgroundConfig | undefined,
  options: RetroactivePaletteApplyOptions = { scope: 'full', preserveCustomUploads: true }
): RetroactivePaletteApplyResult {
  const { scope = 'full', preserveCustomUploads = true } = options;
  const normalizedTarget = normalizeProductCardBackground(paletteConfig);
  const updatedProducts: Product[] = [];
  let updatedCount = 0;
  let skippedCount = 0;

  const targetBg = sanitizeHexColor(normalizedTarget?.cardBgColor);
  const targetBgEnd = sanitizeHexColor(normalizedTarget?.cardBgColorEnd);
  const targetBorder = sanitizeHexColor(normalizedTarget?.cardBorderColor);
  const targetPresetId = normalizedTarget?.palettePresetId;

  const nextProducts = products.map((product) => {
    const current = normalizeProductCardBackground(product.cardBackground);

    if (scope === 'full' && preserveCustomUploads && current?.mode === 'custom') {
      // Conservar la imagen custom subida, pero sincronizar su borde si existe
      if (targetBorder && current.cardBorderColor !== targetBorder) {
        const nextConfig = normalizeProductCardBackground({
          ...current,
          cardBorderColor: targetBorder,
          palettePresetId: targetPresetId,
        });
        const nextProduct: Product = { ...product, cardBackground: nextConfig };
        updatedCount += 1;
        updatedProducts.push(nextProduct);
        return nextProduct;
      }
      skippedCount += 1;
      return product;
    }

    let nextConfig: ProductCardBackgroundConfig | undefined;

    if (!normalizedTarget) {
      // Limpiar colores personalizados manteniendo estilo temático
      if (!current) {
        skippedCount += 1;
        return product;
      }
      const { cardBgColor: _b1, cardBgColorEnd: _b2, cardBorderColor: _b3, palettePresetId: _p, ...rest } = current;
      nextConfig = normalizeProductCardBackground(rest);
    } else if (scope === 'border-only') {
      const base =
        current ||
        resolveThematicCardBackgroundForProduct({
          id: product.id,
          category: product.category,
          categoryLabel: product.categoryLabel,
          title: product.title,
          description: product.description,
        });
      nextConfig = normalizeProductCardBackground({
        ...base,
        palettePresetId: targetPresetId,
        cardBorderColor: targetBorder,
      });
    } else {
      // scope === 'full'
      nextConfig = normalizeProductCardBackground({
        ...normalizedTarget,
        ...(targetBg ? { cardBgColor: targetBg } : {}),
        ...(targetBgEnd ? { cardBgColorEnd: targetBgEnd } : {}),
        ...(targetBorder ? { cardBorderColor: targetBorder } : {}),
        ...(targetPresetId ? { palettePresetId: targetPresetId } : {}),
      });
    }

    if (JSON.stringify(current || null) === JSON.stringify(nextConfig || null)) {
      skippedCount += 1;
      return product;
    }

    const updatedProduct: Product = {
      ...product,
      cardBackground: nextConfig,
    };
    updatedCount += 1;
    updatedProducts.push(updatedProduct);
    return updatedProduct;
  });

  return {
    products: nextProducts,
    updatedProducts,
    updatedCount,
    skippedCount,
  };
}

