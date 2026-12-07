import textureCarraraMarble from '../assets/images/texture_carrara_marble_1796514771418.jpg';
import textureObsidianGoldMarble from '../assets/images/texture_obsidian_gold_marble_1796514773348.jpg';
import textureWalnutWood from '../assets/images/texture_walnut_wood_1796514772154.jpg';
import textureBrushedTitanium from '../assets/images/texture_brushed_titanium_1796514784238.jpg';
import textureConcreteTravertine from '../assets/images/texture_concrete_travertine_1796514773070.jpg';
import textureWovenLinen from '../assets/images/texture_woven_linen_1796514772967.jpg';
import textureCarpentryWood from '../assets/images/texture_carpentry_wood_1796515767156.jpg';
import textureGamingLed from '../assets/images/texture_gaming_led_1796515767841.jpg';
import textureElectricCircuit from '../assets/images/texture_electric_circuit_1796515768400.jpg';
import textureSolarEnergy from '../assets/images/texture_solar_energy_1796515768978.jpg';
import textureElectronicsMesh from '../assets/images/texture_electronics_mesh_1796516407732.jpg';
import textureCarpentryBirch from '../assets/images/texture_carpentry_birch_1796516408127.jpg';
import textureModernTerrazzo from '../assets/images/texture_modern_terrazzo_1796516408459.jpg';
import {
  getContrastTextColor,
  hexToRgba,
  sanitizeHexColor,
  toColorWithOpacity,
} from '../utils/badgeColors';
import type { PromoBannerGridConfig } from '../components/PromoBannerGrid';
import type { HeroBannerSettings } from './heroBannerConfig';
import type {
  ProductCardBackgroundConfig,
  ProductCardBackgroundFit,
  ProductCardBackgroundMode,
  ProductCardBackgroundTone,
  ProductCardImageSurface,
} from '../types';

export interface PhotorealisticTexturePreset {
  id: string;
  name: string;
  subtitle: string;
  materialCategory: 'Piedra' | 'Madera' | 'Metal' | 'Textil' | 'Digital' | 'Energía';
  src: string;
  tone: 'light' | 'dark';
  resolution: string;
  accentHex: string;
  themeLabel?: string;
}

export interface CardVisualStylePreset {
  id: string;
  mode: 'glass' | 'clean';
  name: string;
  subtitle: string;
  styleGroup: 'Vidrio Cristalizado' | 'Limpio y Moderno';
  tone: 'light' | 'dark';
  accentHex: string;
  cardBackgroundCss: string;
  cardBorderCss: string;
  cardShadowCss: string;
  glintOverlayCss?: string;
  backdropFilterCss?: string;
  defaultImageSurface: ProductCardImageSurface;
  previewSwatchCss: string;
}

export const PHOTOREALISTIC_CARD_TEXTURES: PhotorealisticTexturePreset[] = [
  {
    id: 'carpentry-oak',
    name: 'Roble Carpintero',
    subtitle: 'Veta de roble artesanal para carpintería, madera y taller',
    materialCategory: 'Madera',
    src: textureCarpentryWood,
    tone: 'light',
    resolution: 'Studio HD 3:4',
    accentHex: '#B45309',
    themeLabel: 'Carpintería y Madera',
  },
  {
    id: 'carpentry-birch',
    name: 'Ensamble Abedul Nórdico',
    subtitle: 'Unión de ebanistería en madera clara con veta fina natural',
    materialCategory: 'Madera',
    src: textureCarpentryBirch,
    tone: 'light',
    resolution: 'Studio HD 3:4',
    accentHex: '#D97706',
    themeLabel: 'Carpintería Fina',
  },
  {
    id: 'walnut-wood',
    name: 'Nogal Americano',
    subtitle: 'Veta de madera oscura en acabado satinado premium',
    materialCategory: 'Madera',
    src: textureWalnutWood,
    tone: 'dark',
    resolution: 'Studio HD 3:4',
    accentHex: '#92400E',
    themeLabel: 'Ebanistería Oscura',
  },
  {
    id: 'electric-circuit',
    name: 'Circuito Eléctrico PCB',
    subtitle: 'Pistas de cobre y energía sobre placa técnica oscura',
    materialCategory: 'Energía',
    src: textureElectricCircuit,
    tone: 'dark',
    resolution: 'Studio HD 3:4',
    accentHex: '#D97706',
    themeLabel: 'Electrónica y Circuitos',
  },
  {
    id: 'electronics-mesh',
    name: 'Malla Anodizada & Cobre',
    subtitle: 'Chasis acústico de aluminio cepillado con núcleo de cobre',
    materialCategory: 'Metal',
    src: textureElectronicsMesh,
    tone: 'dark',
    resolution: 'Studio HD 3:4',
    accentHex: '#EA580C',
    themeLabel: 'Audio y Electrónica',
  },
  {
    id: 'brushed-titanium',
    name: 'Titanio Cepillado',
    subtitle: 'Metal anodizado oscuro con micro-cepillado industrial',
    materialCategory: 'Metal',
    src: textureBrushedTitanium,
    tone: 'dark',
    resolution: 'Studio HD 3:4',
    accentHex: '#475569',
    themeLabel: 'Hardware y Tecnología',
  },
  {
    id: 'gaming-led',
    name: 'Carbono & LED Gamer',
    subtitle: 'Fibra de carbono mate con haces de luz LED cian y ámbar',
    materialCategory: 'Digital',
    src: textureGamingLed,
    tone: 'dark',
    resolution: 'Studio HD 3:4',
    accentHex: '#06B6D4',
    themeLabel: 'Gaming y Digital',
  },
  {
    id: 'solar-energy',
    name: 'Energía Fotovoltaica',
    subtitle: 'Vidrio solar oscuro con refracción cálida de alta potencia',
    materialCategory: 'Energía',
    src: textureSolarEnergy,
    tone: 'dark',
    resolution: 'Studio HD 3:4',
    accentHex: '#F59E0B',
    themeLabel: 'Iluminación y Energía Solar',
  },
  {
    id: 'carrara-marble',
    name: 'Mármol Carrara',
    subtitle: 'Vetas grises sobre piedra blanca satinada',
    materialCategory: 'Piedra',
    src: textureCarraraMarble,
    tone: 'light',
    resolution: 'Studio HD 3:4',
    accentHex: '#94A3B8',
    themeLabel: 'Hogar y Cocina',
  },
  {
    id: 'modern-terrazzo',
    name: 'Terrazo Mineral Estudio',
    subtitle: 'Superficie blanca arquitectónica con incrustaciones minerales',
    materialCategory: 'Piedra',
    src: textureModernTerrazzo,
    tone: 'light',
    resolution: 'Studio HD 3:4',
    accentHex: '#64748B',
    themeLabel: 'Bazar y Diseño',
  },
  {
    id: 'obsidian-gold',
    name: 'Obsidiana & Oro',
    subtitle: 'Mármol negro Marquina con vetas doradas',
    materialCategory: 'Piedra',
    src: textureObsidianGoldMarble,
    tone: 'dark',
    resolution: 'Studio HD 3:4',
    accentHex: '#D97706',
  },
  {
    id: 'concrete-travertine',
    name: 'Cemento & Travertino',
    subtitle: 'Superficie arquitectónica en piedra mineral',
    materialCategory: 'Piedra',
    src: textureConcreteTravertine,
    tone: 'light',
    resolution: 'Studio HD 3:4',
    accentHex: '#A8A29E',
  },
  {
    id: 'woven-linen',
    name: 'Lino Belga Natural',
    subtitle: 'Trama textil tejida en tono arena cálido',
    materialCategory: 'Textil',
    src: textureWovenLinen,
    tone: 'light',
    resolution: 'Studio HD 3:4',
    accentHex: '#C2B29F',
    themeLabel: 'Moda y Textil',
  },
];

export const CARD_VISUAL_STYLES: CardVisualStylePreset[] = [
  // --- Efectos de Vidrio Cristalizado ---
  {
    id: 'crystal-ice',
    mode: 'glass',
    name: 'Vidrio Cristalizado Ártico',
    subtitle: 'Cristal esmerilado luminoso con destellos prismáticos de borde',
    styleGroup: 'Vidrio Cristalizado',
    tone: 'light',
    accentHex: '#0EA5E9',
    cardBackgroundCss:
      'linear-gradient(155deg, rgba(255, 255, 255, 0.90) 0%, rgba(224, 242, 254, 0.68) 48%, rgba(240, 249, 255, 0.84) 100%)',
    cardBorderCss: '1px solid rgba(255, 255, 255, 0.94)',
    cardShadowCss:
      '0 14px 34px -12px rgba(2, 132, 199, 0.24), 0 0 0 1px rgba(56, 189, 248, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.98), inset 0 -1px 0 rgba(125, 211, 252, 0.35)',
    glintOverlayCss:
      'linear-gradient(128deg, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.08) 38%, rgba(125,211,252,0.16) 64%, rgba(255,255,255,0.45) 100%)',
    backdropFilterCss: 'blur(20px) saturate(185%)',
    defaultImageSurface: 'frosted',
    previewSwatchCss:
      'linear-gradient(135deg, #ffffff 0%, #bae6fd 52%, #e0f2fe 100%)',
  },
  {
    id: 'crystal-aurora',
    mode: 'glass',
    name: 'Cristal Boreal Esmerilado',
    subtitle: 'Vidrio traslúcido con refracción cian y azul glacial suave',
    styleGroup: 'Vidrio Cristalizado',
    tone: 'light',
    accentHex: '#06B6D4',
    cardBackgroundCss:
      'linear-gradient(150deg, rgba(240, 253, 250, 0.88) 0%, rgba(224, 242, 254, 0.72) 55%, rgba(238, 242, 255, 0.82) 100%)',
    cardBorderCss: '1px solid rgba(186, 230, 253, 0.85)',
    cardShadowCss:
      '0 14px 32px -12px rgba(6, 182, 212, 0.22), 0 0 0 1px rgba(45, 212, 191, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.96)',
    glintOverlayCss:
      'radial-gradient(circle at 18% 12%, rgba(255,255,255,0.75) 0%, transparent 45%), linear-gradient(145deg, rgba(45,212,191,0.10) 0%, rgba(56,189,248,0.08) 100%)',
    backdropFilterCss: 'blur(22px) saturate(190%)',
    defaultImageSurface: 'frosted',
    previewSwatchCss:
      'linear-gradient(135deg, #ecfeff 0%, #a5f3fc 48%, #e0e7ff 100%)',
  },
  {
    id: 'crystal-smoked',
    mode: 'glass',
    name: 'Cristal Ahumado Obsidiana',
    subtitle: 'Vidrio oscuro ahumado con bisel plateado para tecnología pro',
    styleGroup: 'Vidrio Cristalizado',
    tone: 'dark',
    accentHex: '#38BDF8',
    cardBackgroundCss:
      'linear-gradient(155deg, rgba(15, 23, 42, 0.88) 0%, rgba(12, 24, 46, 0.82) 52%, rgba(9, 14, 28, 0.92) 100%)',
    cardBorderCss: '1px solid rgba(186, 230, 253, 0.24)',
    cardShadowCss:
      '0 16px 36px -12px rgba(2, 6, 23, 0.65), 0 0 0 1px rgba(56, 189, 248, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.24)',
    glintOverlayCss:
      'linear-gradient(132deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.02) 34%, rgba(56,189,248,0.09) 70%, rgba(255,255,255,0.10) 100%)',
    backdropFilterCss: 'blur(22px) saturate(175%)',
    defaultImageSurface: 'frosted',
    previewSwatchCss:
      'linear-gradient(135deg, #1e293b 0%, #0f172a 55%, #0c4a6e 100%)',
  },
  {
    id: 'crystal-amber',
    mode: 'glass',
    name: 'Cristal Solar Ámbar',
    subtitle: 'Vidrio satinado cálido con reflejos dorados de estudio',
    styleGroup: 'Vidrio Cristalizado',
    tone: 'light',
    accentHex: '#D97706',
    cardBackgroundCss:
      'linear-gradient(155deg, rgba(255, 255, 255, 0.90) 0%, rgba(254, 243, 199, 0.66) 52%, rgba(255, 247, 237, 0.86) 100%)',
    cardBorderCss: '1px solid rgba(253, 230, 138, 0.78)',
    cardShadowCss:
      '0 14px 32px -12px rgba(217, 119, 6, 0.20), 0 0 0 1px rgba(245, 158, 11, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.96)',
    glintOverlayCss:
      'linear-gradient(130deg, rgba(255,255,255,0.72) 0%, rgba(251,191,36,0.10) 48%, rgba(255,255,255,0.38) 100%)',
    backdropFilterCss: 'blur(20px) saturate(175%)',
    defaultImageSurface: 'frosted',
    previewSwatchCss:
      'linear-gradient(135deg, #fffbeb 0%, #fde68a 52%, #ffedd5 100%)',
  },
  {
    id: 'crystal-prism',
    mode: 'glass',
    name: 'Cristal Facetado Diamante',
    subtitle: 'Efecto vidrio biselado geométrico de alta refracción',
    styleGroup: 'Vidrio Cristalizado',
    tone: 'light',
    accentHex: '#0284C7',
    cardBackgroundCss:
      'linear-gradient(160deg, rgba(248, 250, 252, 0.92) 0%, rgba(226, 232, 240, 0.72) 50%, rgba(241, 245, 249, 0.88) 100%)',
    cardBorderCss: '1px solid rgba(255, 255, 255, 0.95)',
    cardShadowCss:
      '0 14px 34px -12px rgba(15, 23, 42, 0.18), 0 0 0 1px rgba(148, 163, 184, 0.28), inset 0 1px 0 #ffffff, inset 1px 0 0 rgba(255, 255, 255, 0.8)',
    glintOverlayCss:
      'repeating-linear-gradient(125deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 48px, rgba(226,232,240,0.06) 48px, rgba(226,232,240,0.06) 96px)',
    backdropFilterCss: 'blur(18px) saturate(165%)',
    defaultImageSurface: 'frosted',
    previewSwatchCss:
      'linear-gradient(125deg, #ffffff 0%, #e2e8f0 45%, #f8fafc 70%, #cbd5e1 100%)',
  },

  // --- Diseños Limpios y Modernos ---
  {
    id: 'clean-minimal',
    mode: 'clean',
    name: 'Blanco Puro Minimalista',
    subtitle: 'Superficie blanca arquitectónica de contraste impecable',
    styleGroup: 'Limpio y Moderno',
    tone: 'light',
    accentHex: '#0F172A',
    cardBackgroundCss: '#FFFFFF',
    cardBorderCss: '1px solid #E2E8F0',
    cardShadowCss: '0 8px 24px -12px rgba(15, 23, 42, 0.10)',
    defaultImageSurface: 'solid',
    previewSwatchCss: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
  },
  {
    id: 'clean-nordic',
    mode: 'clean',
    name: 'Papel Nórdico Cálido',
    subtitle: 'Tono marfil suave de diseño editorial contemporáneo',
    styleGroup: 'Limpio y Moderno',
    tone: 'light',
    accentHex: '#78716C',
    cardBackgroundCss: 'linear-gradient(180deg, #FCFBF8 0%, #F5F2EB 100%)',
    cardBorderCss: '1px solid #E7E5E4',
    cardShadowCss: '0 8px 22px -12px rgba(28, 25, 23, 0.09)',
    defaultImageSurface: 'transparent',
    previewSwatchCss: 'linear-gradient(180deg, #fcfbf8 0%, #efeae0 100%)',
  },
  {
    id: 'clean-editorial',
    mode: 'clean',
    name: 'Estudio Galería Gris',
    subtitle: 'Lienzo gris perla satinado estilo showroom moderno',
    styleGroup: 'Limpio y Moderno',
    tone: 'light',
    accentHex: '#334155',
    cardBackgroundCss: 'linear-gradient(180deg, #F8FAFC 0%, #EDF2F7 100%)',
    cardBorderCss: '1px solid #CBD5E1',
    cardShadowCss: '0 8px 22px -12px rgba(15, 23, 42, 0.11)',
    defaultImageSurface: 'solid',
    previewSwatchCss: 'linear-gradient(180deg, #f8fafc 0%, #e2e8f0 100%)',
  },
  {
    id: 'clean-graphite',
    mode: 'clean',
    name: 'Grafito Mate Moderno',
    subtitle: 'Acabado carbón minimalista con filete fino de contraste',
    styleGroup: 'Limpio y Moderno',
    tone: 'dark',
    accentHex: '#38BDF8',
    cardBackgroundCss: 'linear-gradient(180deg, #1E1E22 0%, #141417 100%)',
    cardBorderCss: '1px solid rgba(255, 255, 255, 0.13)',
    cardShadowCss: '0 14px 30px -12px rgba(0, 0, 0, 0.52)',
    defaultImageSurface: 'frosted',
    previewSwatchCss: 'linear-gradient(180deg, #27272a 0%, #18181b 100%)',
  },
  {
    id: 'clean-midnight',
    mode: 'clean',
    name: 'Azul Ejecutivo Mate',
    subtitle: 'Azul marino profundo limpio para hardware y tecnología',
    styleGroup: 'Limpio y Moderno',
    tone: 'dark',
    accentHex: '#0EA5E9',
    cardBackgroundCss: 'linear-gradient(170deg, #0F1C33 0%, #091121 100%)',
    cardBorderCss: '1px solid rgba(56, 189, 248, 0.22)',
    cardShadowCss: '0 14px 30px -12px rgba(2, 6, 23, 0.56)',
    defaultImageSurface: 'frosted',
    previewSwatchCss: 'linear-gradient(180deg, #172554 0%, #091121 100%)',
  },
];

export interface FlashOfferPalettePreset {
  id: string;
  name: string;
  subtitle: string;
  cardBgColor: string;
  cardBgColorEnd?: string;
  cardBorderColor: string;
  accentHex: string;
  tone: 'light' | 'dark';
  imageSurface: ProductCardImageSurface;
  recommendedMode: 'clean' | 'glass';
  recommendedStyleId: string;
}

export interface FlashBannerResolvedPalette {
  bgColor: string;
  bgColorEnd?: string;
  borderColor: string;
  accentColor: string;
  tone: 'light' | 'dark';
  isLiveCustom: boolean;
  sourceLabel: string;
}

export const FLASH_OFFER_CARD_PALETTES: FlashOfferPalettePreset[] = [
  {
    id: 'flash-amber-soft',
    name: 'Amarillo Relámpago Suave',
    subtitle: 'Tono cálido exacto del banner Ofertas Relámpago con borde dorado',
    cardBgColor: '#FFFBEB',
    cardBgColorEnd: '#FFFFFF',
    cardBorderColor: '#FDE68A',
    accentHex: '#FFE600',
    tone: 'light',
    imageSurface: 'frosted',
    recommendedMode: 'clean',
    recommendedStyleId: 'clean-minimal',
  },
  {
    id: 'flash-solar-gold',
    name: 'Ámbar Dorado Flash',
    subtitle: 'Degradado dorado luminoso con marco ámbar definido',
    cardBgColor: '#FEF3C7',
    cardBgColorEnd: '#FFFDF5',
    cardBorderColor: '#F59E0B',
    accentHex: '#F59E0B',
    tone: 'light',
    imageSurface: 'solid',
    recommendedMode: 'clean',
    recommendedStyleId: 'clean-minimal',
  },
  {
    id: 'flash-yellow-impact',
    name: 'Amarillo Oferta Directa',
    subtitle: 'Inspirado en la cinta relámpago de alto impacto visual',
    cardBgColor: '#FFF7CC',
    cardBgColorEnd: '#FFFFFF',
    cardBorderColor: '#EAB308',
    accentHex: '#FFE600',
    tone: 'light',
    imageSurface: 'solid',
    recommendedMode: 'clean',
    recommendedStyleId: 'clean-minimal',
  },
  {
    id: 'flash-orange-cba',
    name: 'Naranja Relámpago CBA',
    subtitle: 'Fondo marfil cálido con borde naranja de oferta destacada',
    cardBgColor: '#FFF7ED',
    cardBgColorEnd: '#FFFFFF',
    cardBorderColor: '#FB923C',
    accentHex: '#EA580C',
    tone: 'light',
    imageSurface: 'solid',
    recommendedMode: 'clean',
    recommendedStyleId: 'clean-minimal',
  },
  {
    id: 'flash-crystal-amber',
    name: 'Cristal Flash Translúcido',
    subtitle: 'Vidrio esmerilado tono relámpago con filete amarillo cristal',
    cardBgColor: '#FFFBEBE6',
    cardBgColorEnd: '#FFFFFFDB',
    cardBorderColor: '#FACC15CC',
    accentHex: '#FACC15',
    tone: 'light',
    imageSurface: 'frosted',
    recommendedMode: 'glass',
    recommendedStyleId: 'crystal-amber',
  },
  {
    id: 'flash-slate-gold',
    name: 'Pizarra & Oro Relámpago',
    subtitle: 'Contraste oscuro profesional con borde amarillo relámpago',
    cardBgColor: '#0F172A',
    cardBgColorEnd: '#1E293B',
    cardBorderColor: '#FACC15',
    accentHex: '#FFE600',
    tone: 'dark',
    imageSurface: 'frosted',
    recommendedMode: 'clean',
    recommendedStyleId: 'clean-midnight',
  },
];

function resolveColorTone(bgColor?: string, bgColorEnd?: string): 'light' | 'dark' {
  const candidates = [sanitizeHexColor(bgColor), sanitizeHexColor(bgColorEnd)].filter(
    (c): c is string => Boolean(c)
  );
  for (const hex of candidates) {
    const rgba = hexToRgba(hex);
    if (rgba && rgba.a >= 0.45) {
      return getContrastTextColor(hex) === '#FFFFFF' ? 'dark' : 'light';
    }
  }
  return 'light';
}

export function extractFlashBannerPalette(
  promoConfig?: Partial<PromoBannerGridConfig> | null,
  heroSettings?: Partial<HeroBannerSettings> | null
): FlashBannerResolvedPalette {
  const blocks = Array.isArray(promoConfig?.blocks) ? promoConfig.blocks : [];
  const flashBlock =
    blocks.find(
      (b) => b.blockStyle === 'flash-offers' || b.id === 'block-ofertas-relampago'
    ) || blocks[0];
  const flashListCard = (flashBlock?.items || promoConfig?.items || []).find(
    (item) => item.variant === 'flash-list'
  );

  const blockBg = sanitizeHexColor(flashBlock?.bgColor);
  const blockBgEnd = sanitizeHexColor(flashBlock?.bgColorEnd);
  const blockBorder = sanitizeHexColor(flashBlock?.borderColor);
  const blockBadge = sanitizeHexColor(flashBlock?.badgeColor);

  const listBg = sanitizeHexColor(flashListCard?.cardBgColor);
  const listBgEnd = sanitizeHexColor(flashListCard?.cardBgColorEnd);
  const listBorder = sanitizeHexColor(flashListCard?.cardBorderColor);

  const countdownBg = sanitizeHexColor(heroSettings?.countdown?.bgColor);
  const countdownBgEnd = sanitizeHexColor(heroSettings?.countdown?.bgColorEnd);

  const hasBlockCustom = Boolean(blockBg || blockBgEnd || blockBorder || blockBadge);
  const hasListCustom = Boolean(listBg || listBgEnd || listBorder);
  const hasHeroCustom = Boolean(countdownBg || countdownBgEnd);

  const bgColor = blockBg || listBg || countdownBg || '#FFFBEB';
  const bgColorEnd = hasBlockCustom
    ? blockBgEnd || (blockBg ? undefined : '#FFFFFF')
    : hasListCustom
      ? listBgEnd
      : hasHeroCustom
        ? countdownBgEnd
        : '#FFFFFF';
  const borderColor = blockBorder || listBorder || blockBadge || '#FDE68A';
  const accentColor = blockBadge || '#FFE600';
  const isLiveCustom = hasBlockCustom || hasListCustom || hasHeroCustom;

  return {
    bgColor,
    bgColorEnd,
    borderColor,
    accentColor,
    tone: resolveColorTone(bgColor, bgColorEnd),
    isLiveCustom,
    sourceLabel: isLiveCustom
      ? 'Sincronizado con tu banner Ofertas Relámpago'
      : 'Paleta oficial del banner Ofertas Relámpago',
  };
}

export const DEFAULT_CARD_BACKGROUND_CONFIG: ProductCardBackgroundConfig = {
  mode: 'default',
  opacity: 94,
  scrimStrength: 24,
  fit: 'cover',
  imageSurface: 'frosted',
  tone: 'auto',
};

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function normalizeMode(raw: unknown): ProductCardBackgroundMode {
  if (
    raw === 'texture' ||
    raw === 'custom' ||
    raw === 'glass' ||
    raw === 'clean' ||
    raw === 'default'
  ) {
    return raw;
  }
  return 'default';
}

function normalizeFit(raw: unknown): ProductCardBackgroundFit {
  if (raw === 'cover' || raw === 'contain' || raw === 'tile') return raw;
  return 'cover';
}

function normalizeImageSurface(raw: unknown): ProductCardImageSurface {
  if (raw === 'frosted' || raw === 'solid' || raw === 'transparent') return raw;
  return 'frosted';
}

function normalizeTone(raw: unknown): ProductCardBackgroundTone {
  if (raw === 'auto' || raw === 'light' || raw === 'dark') return raw;
  return 'auto';
}

function normalizeSearchToken(value?: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function computeStableHash(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export interface ProductThemeMatchInput {
  id?: string;
  category?: string;
  categoryLabel?: string;
  title?: string;
  description?: string;
}

const CARPENTRY_WOOD_KEYWORDS = [
  'carpinter',
  'madera',
  'ebanist',
  'mueble',
  'roble',
  'pino',
  'abedul',
  'melamina',
  'sierra',
  'caladora',
  'fresadora',
  'cepillo',
  'lijadora',
  'taladro',
  'atornillador',
  'herramienta',
  'ferreteria',
  'taller',
];

const DARK_WOOD_KEYWORDS = ['nogal', 'wengue', 'oscuro'];

const GAMING_LED_KEYWORDS = [
  'gaming',
  'gamer',
  'rgb',
  'esport',
  'consola',
  'teclado',
  'mouse',
  'joystick',
  'gamepad',
  'silla gamer',
  'tiempo libre',
  'ultrabook',
  'notebook',
  'pc gamer',
];

const ELECTRIC_CIRCUIT_KEYWORDS = [
  'electric',
  'electronica',
  'circuito',
  'pcb',
  'energia',
  'volt',
  'amper',
  'watt',
  'tablero',
  'disyuntor',
  'termica',
  'bateria',
  'cargador',
  'cable',
  'enchufe',
  'tester',
  'multimetro',
  'inversor',
  'smartphone',
  'smartwatch',
  'auricular',
  'usb',
  'gadget',
  'tecnologia',
];

const AUDIO_TITANIUM_KEYWORDS = ['auricular', 'sonic', 'parlante', 'speaker', 'audio', 'titanio', 'titanium'];

const SOLAR_LIGHTING_KEYWORDS = [
  'iluminacion',
  'solar',
  'reflector',
  'luminaria',
  'lampara',
  'foco',
  'fotovolta',
];

const HOME_KITCHEN_KEYWORDS = ['hogar', 'cocina', 'bazar', 'cafetera', 'espresso', 'deco'];
const FASHION_TEXTILE_KEYWORDS = [
  'moda',
  'mochila',
  'viaje',
  'bolso',
  'valija',
  'textil',
  'ropa',
  'indumentaria',
];

export function findTextureById(id?: string): PhotorealisticTexturePreset {
  return (
    PHOTOREALISTIC_CARD_TEXTURES.find((t) => t.id === id) ||
    PHOTOREALISTIC_CARD_TEXTURES[0]
  );
}

export function findVisualStyleById(
  id?: string,
  expectedMode?: 'glass' | 'clean'
): CardVisualStylePreset {
  const candidates = expectedMode
    ? CARD_VISUAL_STYLES.filter((s) => s.mode === expectedMode)
    : CARD_VISUAL_STYLES;
  return candidates.find((s) => s.id === id) || candidates[0] || CARD_VISUAL_STYLES[0];
}

function buildTextureConfigFromPreset(
  preset: PhotorealisticTexturePreset
): ProductCardBackgroundConfig {
  const isDarkPreset = preset.tone === 'dark';
  return {
    mode: 'texture',
    textureId: preset.id,
    opacity: isDarkPreset ? 94 : 90,
    scrimStrength: isDarkPreset ? 28 : 22,
    fit: 'cover',
    imageSurface: 'frosted',
    tone: 'auto',
  };
}

function buildVisualStyleConfigFromPreset(
  preset: CardVisualStylePreset
): ProductCardBackgroundConfig {
  return {
    mode: preset.mode,
    visualStyleId: preset.id,
    imageSurface: preset.defaultImageSurface,
    tone: 'auto',
  };
}

export type ThematicStyleCandidate =
  | { kind: 'texture'; id: string }
  | { kind: 'glass' | 'clean'; id: string };

/**
 * Devuelve el abanico de estilos y texturas recomendados para una categoría o producto,
 * combinando texturas fotorrealistas temáticas, vidrio cristalizado y diseños limpios modernos.
 */
export function resolveCategoryStyleCandidates(
  input?: ProductThemeMatchInput | null
): ThematicStyleCandidate[] {
  const categorySlug = normalizeSearchToken(input?.category);
  const categoryLabel = normalizeSearchToken(input?.categoryLabel);
  const titleText = normalizeSearchToken(input?.title);
  const combinedPrimary = `${categorySlug} ${categoryLabel}`.trim();
  const combinedAll = `${combinedPrimary} ${titleText}`.trim();

  if (
    CARPENTRY_WOOD_KEYWORDS.some((kw) => combinedPrimary.includes(kw)) ||
    CARPENTRY_WOOD_KEYWORDS.some((kw) => titleText.includes(kw))
  ) {
    if (DARK_WOOD_KEYWORDS.some((kw) => combinedAll.includes(kw))) {
      return [
        { kind: 'texture', id: 'walnut-wood' },
        { kind: 'texture', id: 'carpentry-oak' },
        { kind: 'clean', id: 'clean-nordic' },
      ];
    }
    return [
      { kind: 'texture', id: 'carpentry-oak' },
      { kind: 'texture', id: 'carpentry-birch' },
      { kind: 'texture', id: 'walnut-wood' },
      { kind: 'clean', id: 'clean-nordic' },
      { kind: 'glass', id: 'crystal-amber' },
    ];
  }

  if (
    GAMING_LED_KEYWORDS.some((kw) => combinedPrimary.includes(kw)) ||
    GAMING_LED_KEYWORDS.some((kw) => titleText.includes(kw))
  ) {
    return [
      { kind: 'texture', id: 'gaming-led' },
      { kind: 'glass', id: 'crystal-smoked' },
      { kind: 'clean', id: 'clean-midnight' },
      { kind: 'texture', id: 'electronics-mesh' },
    ];
  }

  if (
    SOLAR_LIGHTING_KEYWORDS.some((kw) => combinedPrimary.includes(kw)) ||
    SOLAR_LIGHTING_KEYWORDS.some((kw) => titleText.includes(kw))
  ) {
    return [
      { kind: 'texture', id: 'solar-energy' },
      { kind: 'glass', id: 'crystal-amber' },
      { kind: 'glass', id: 'crystal-ice' },
      { kind: 'clean', id: 'clean-minimal' },
    ];
  }

  if (
    ELECTRIC_CIRCUIT_KEYWORDS.some((kw) => combinedPrimary.includes(kw)) ||
    ELECTRIC_CIRCUIT_KEYWORDS.some((kw) => titleText.includes(kw))
  ) {
    if (AUDIO_TITANIUM_KEYWORDS.some((kw) => titleText.includes(kw))) {
      return [
        { kind: 'texture', id: 'electronics-mesh' },
        { kind: 'texture', id: 'brushed-titanium' },
        { kind: 'glass', id: 'crystal-smoked' },
        { kind: 'texture', id: 'electric-circuit' },
        { kind: 'clean', id: 'clean-graphite' },
      ];
    }
    return [
      { kind: 'texture', id: 'electric-circuit' },
      { kind: 'glass', id: 'crystal-smoked' },
      { kind: 'texture', id: 'brushed-titanium' },
      { kind: 'clean', id: 'clean-graphite' },
      { kind: 'texture', id: 'electronics-mesh' },
      { kind: 'glass', id: 'crystal-ice' },
    ];
  }

  if (
    HOME_KITCHEN_KEYWORDS.some((kw) => combinedPrimary.includes(kw)) ||
    HOME_KITCHEN_KEYWORDS.some((kw) => titleText.includes(kw))
  ) {
    return [
      { kind: 'texture', id: 'carrara-marble' },
      { kind: 'texture', id: 'modern-terrazzo' },
      { kind: 'clean', id: 'clean-minimal' },
      { kind: 'glass', id: 'crystal-aurora' },
      { kind: 'texture', id: 'concrete-travertine' },
    ];
  }

  if (
    FASHION_TEXTILE_KEYWORDS.some((kw) => combinedPrimary.includes(kw)) ||
    FASHION_TEXTILE_KEYWORDS.some((kw) => titleText.includes(kw))
  ) {
    return [
      { kind: 'texture', id: 'woven-linen' },
      { kind: 'clean', id: 'clean-nordic' },
      { kind: 'glass', id: 'crystal-aurora' },
      { kind: 'clean', id: 'clean-editorial' },
    ];
  }

  return [
    { kind: 'glass', id: 'crystal-ice' },
    { kind: 'clean', id: 'clean-minimal' },
    { kind: 'texture', id: 'brushed-titanium' },
    { kind: 'glass', id: 'crystal-prism' },
    { kind: 'clean', id: 'clean-editorial' },
  ];
}

export function resolveCategoryThematicTexturePreset(
  input?: ProductThemeMatchInput | null
): PhotorealisticTexturePreset {
  const candidates = resolveCategoryStyleCandidates(input);
  const firstTexture = candidates.find((c) => c.kind === 'texture');
  return findTextureById(firstTexture?.id || 'brushed-titanium');
}

/**
 * Resuelve dinámicamente el estilo visual óptimo para un producto:
 * distribuye de forma determinista y coherente entre texturas fotorrealistas temáticas,
 * vidrio cristalizado y diseños limpios y modernos según categoría y atributos.
 */
export function resolveThematicCardBackgroundForProduct(
  input?: ProductThemeMatchInput | null
): ProductCardBackgroundConfig {
  const candidates = resolveCategoryStyleCandidates(input);
  const seedRaw = String(input?.id || '').trim();

  // Si conocemos el ID del producto, rotamos determinísticamente dentro de su paleta temática
  // para lograr una grilla visualmente diversa (texturas HD + vidrio cristalizado + limpios modernos).
  let chosen = candidates[0];
  if (seedRaw && candidates.length > 1) {
    const hash = computeStableHash(`${seedRaw}:${input?.category || ''}`);
    // Mantener alta probabilidad (primeros 3 candidatos) respetando el carácter temático
    chosen = candidates[hash % candidates.length];
  }

  if (chosen.kind === 'texture') {
    return buildTextureConfigFromPreset(findTextureById(chosen.id));
  }
  return buildVisualStyleConfigFromPreset(findVisualStyleById(chosen.id, chosen.kind));
}

export function resolveDynamicStyleDisplayName(
  config?: ProductCardBackgroundConfig | null
): string {
  const normalized = normalizeProductCardBackground(config);
  if (!normalized || normalized.mode === 'default') return 'Cristal Clásico';
  if (normalized.mode === 'texture') {
    return findTextureById(normalized.textureId).name;
  }
  if (normalized.mode === 'glass' || normalized.mode === 'clean') {
    return findVisualStyleById(normalized.visualStyleId, normalized.mode).name;
  }
  if (normalized.mode === 'custom') {
    return normalized.customDesignName || 'Diseño personalizado HD';
  }
  if (normalized.cardBorderColor || normalized.cardBgColor) {
    return 'Paleta Relámpago';
  }
  return 'Cristal Clásico';
}

export function normalizeProductCardBackground(
  raw?: Partial<ProductCardBackgroundConfig> | null
): ProductCardBackgroundConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined;

  const mode = normalizeMode(raw.mode);
  const textureId =
    typeof raw.textureId === 'string' && raw.textureId.trim()
      ? raw.textureId.trim().slice(0, 64)
      : undefined;
  const visualStyleId =
    typeof raw.visualStyleId === 'string' && raw.visualStyleId.trim()
      ? raw.visualStyleId.trim().slice(0, 64)
      : undefined;
  const palettePresetId =
    typeof raw.palettePresetId === 'string' && raw.palettePresetId.trim()
      ? raw.palettePresetId.trim().slice(0, 64)
      : undefined;
  const cardBgColor = sanitizeHexColor(raw.cardBgColor);
  const cardBgColorEnd = sanitizeHexColor(raw.cardBgColorEnd);
  const cardBorderColor = sanitizeHexColor(raw.cardBorderColor);
  const customImageUrl =
    typeof raw.customImageUrl === 'string' && raw.customImageUrl.trim()
      ? raw.customImageUrl.trim()
      : undefined;

  const opacity = clampNumber(raw.opacity, 20, 100, DEFAULT_CARD_BACKGROUND_CONFIG.opacity ?? 94);
  const scrimStrength = clampNumber(
    raw.scrimStrength,
    0,
    85,
    DEFAULT_CARD_BACKGROUND_CONFIG.scrimStrength ?? 24
  );
  const fit = normalizeFit(raw.fit);
  const imageSurface = normalizeImageSurface(raw.imageSurface);
  const tone = normalizeTone(raw.tone);
  const detectedTone =
    raw.detectedTone === 'dark' || raw.detectedTone === 'light'
      ? raw.detectedTone
      : undefined;
  const customDesignName =
    typeof raw.customDesignName === 'string' && raw.customDesignName.trim()
      ? raw.customDesignName.trim().slice(0, 120)
      : undefined;
  const resolutionLabel =
    typeof raw.resolutionLabel === 'string' && raw.resolutionLabel.trim()
      ? raw.resolutionLabel.trim().slice(0, 40)
      : undefined;

  const paletteFields: Partial<ProductCardBackgroundConfig> = {
    ...(palettePresetId ? { palettePresetId } : {}),
    ...(cardBgColor ? { cardBgColor } : {}),
    ...(cardBgColorEnd ? { cardBgColorEnd } : {}),
    ...(cardBorderColor ? { cardBorderColor } : {}),
  };

  if (mode === 'glass' || mode === 'clean') {
    const matchedStyle = findVisualStyleById(visualStyleId, mode);
    return {
      mode,
      visualStyleId: matchedStyle.id,
      ...paletteFields,
      imageSurface: raw.imageSurface ? imageSurface : matchedStyle.defaultImageSurface,
      tone,
    };
  }

  if (mode === 'texture') {
    const matched = PHOTOREALISTIC_CARD_TEXTURES.find((t) => t.id === textureId);
    const resolvedTextureId = matched ? matched.id : PHOTOREALISTIC_CARD_TEXTURES[0].id;
    return {
      mode: 'texture',
      textureId: resolvedTextureId,
      ...paletteFields,
      opacity,
      scrimStrength,
      fit,
      imageSurface,
      tone,
    };
  }

  if (mode === 'custom' && customImageUrl) {
    return {
      mode: 'custom',
      customImageUrl,
      customDesignName,
      resolutionLabel,
      ...paletteFields,
      opacity,
      scrimStrength,
      fit,
      imageSurface,
      tone,
      detectedTone,
    };
  }

  if (mode === 'default') {
    if (Object.keys(paletteFields).length > 0) {
      return {
        mode: 'default',
        ...paletteFields,
        ...(raw.imageSurface ? { imageSurface } : {}),
        ...(raw.tone ? { tone } : {}),
      };
    }
    return { mode: 'default' };
  }

  return undefined;
}

export function resolveEffectiveCardBackground(
  productConfig?: ProductCardBackgroundConfig | null,
  storeDefaultConfig?: ProductCardBackgroundConfig | null,
  productForTheme?: ProductThemeMatchInput | null
): ProductCardBackgroundConfig {
  const normalizedProduct = normalizeProductCardBackground(productConfig);
  if (normalizedProduct) {
    return normalizedProduct;
  }

  const normalizedStore = normalizeProductCardBackground(storeDefaultConfig);
  if (normalizedStore) {
    return normalizedStore;
  }

  if (productForTheme) {
    return resolveThematicCardBackgroundForProduct(productForTheme);
  }

  return { mode: 'default' };
}

export interface ResolvedCardBackgroundVisual {
  isCustomized: boolean;
  hasMediaLayer: boolean;
  mode: ProductCardBackgroundMode;
  src: string | null;
  preset: PhotorealisticTexturePreset | null;
  stylePreset: CardVisualStylePreset | null;
  palettePresetId?: string;
  customBgCss?: string;
  customBorderColor?: string;
  customShadowCss?: string;
  customBackdropFilterCss?: string;
  isFlashSynced?: boolean;
  flashAccentColor?: string;
  resolvedTone: 'light' | 'dark';
  opacityRatio: number;
  scrimRatio: number;
  fit: ProductCardBackgroundFit;
  imageSurface: ProductCardImageSurface;
}

function buildCustomPaletteSurface(effective: ProductCardBackgroundConfig): {
  customBgCss?: string;
  customBorderColor?: string;
  customBackdropFilterCss?: string;
  hasTranslucentBg: boolean;
} {
  const c1 = sanitizeHexColor(effective.cardBgColor);
  const c2 = sanitizeHexColor(effective.cardBgColorEnd);
  const border = sanitizeHexColor(effective.cardBorderColor);

  let customBgCss: string | undefined;
  if (c1 && c2) {
    customBgCss = `linear-gradient(160deg, ${c1} 0%, ${c2} 100%)`;
  } else if (c1) {
    customBgCss = c1;
  } else if (c2) {
    customBgCss = c2;
  }

  const hasTranslucentBg = [c1, c2].some((hex) => {
    if (!hex) return false;
    const rgba = hexToRgba(hex);
    return Boolean(rgba && rgba.a < 0.96);
  });

  return {
    customBgCss,
    customBorderColor: border,
    customBackdropFilterCss: hasTranslucentBg
      ? 'blur(16px) saturate(165%)'
      : undefined,
    hasTranslucentBg,
  };
}

function buildFlashGradientCss(
  palette: FlashBannerResolvedPalette,
  translucent = false
): string {
  const c1 = translucent
    ? toColorWithOpacity(palette.bgColor, 0.88)
    : palette.bgColor;
  const endHex = palette.bgColorEnd || palette.bgColor;
  const c2 = translucent ? toColorWithOpacity(endHex, 0.82) : endHex;
  if (palette.bgColorEnd && palette.bgColorEnd !== palette.bgColor) {
    return `linear-gradient(160deg, ${c1} 0%, ${c2} 100%)`;
  }
  return c1;
}

function resolveSyncedFlashBorder(
  palette: FlashBannerResolvedPalette,
  cardTone: 'light' | 'dark'
): string {
  if (palette.isLiveCustom || cardTone === 'light') {
    return palette.borderColor;
  }
  return '#FACC158C';
}

function buildFlashShadowCss(
  palette: FlashBannerResolvedPalette,
  cardTone: 'light' | 'dark'
): string {
  if (cardTone === 'dark') {
    return `0 14px 32px -12px rgba(2, 6, 23, 0.56), 0 0 0 1px ${toColorWithOpacity(
      palette.borderColor,
      0.22
    )}, inset 0 1px 0 rgba(255, 255, 255, 0.16)`;
  }
  return `0 12px 28px -12px ${toColorWithOpacity(
    palette.accentColor,
    0.18
  )}, 0 0 0 1px ${toColorWithOpacity(
    palette.borderColor,
    0.24
  )}, inset 0 1px 0 rgba(255, 255, 255, 0.92)`;
}

export function resolveCardBackgroundVisual(
  effective: ProductCardBackgroundConfig,
  flashBannerPalette?: FlashBannerResolvedPalette
): ResolvedCardBackgroundVisual {
  const flashPalette = flashBannerPalette || extractFlashBannerPalette();
  const opacityRatio = clampNumber(effective.opacity, 20, 100, 94) / 100;
  const scrimRatio = clampNumber(effective.scrimStrength, 0, 85, 24) / 100;
  const fit = normalizeFit(effective.fit);
  const imageSurface = normalizeImageSurface(effective.imageSurface);
  const {
    customBgCss: explicitBgCss,
    customBorderColor: explicitBorderColor,
    customBackdropFilterCss,
  } = buildCustomPaletteSurface(effective);

  const isSyncPreset =
    !effective.palettePresetId ||
    effective.palettePresetId === 'flash-banner-sync' ||
    effective.palettePresetId === 'flash-amber-soft';
  const hasExplicitFillOverride = Boolean(
    explicitBgCss && effective.palettePresetId !== 'flash-banner-sync'
  );
  const hasExplicitBorderOverride = Boolean(explicitBorderColor && !isSyncPreset);
  const hasExplicitToneOverride =
    effective.tone === 'dark' || effective.tone === 'light';

  if (effective.mode === 'glass' || effective.mode === 'clean') {
    const stylePreset = findVisualStyleById(effective.visualStyleId, effective.mode);
    const isGlass = effective.mode === 'glass';
    const shouldApplyFlashFill =
      !hasExplicitFillOverride &&
      (stylePreset.tone === 'light' ||
        (flashPalette.isLiveCustom && flashPalette.tone === 'dark'));

    const syncedBgCss =
      effective.palettePresetId === 'flash-banner-sync'
        ? buildFlashGradientCss(flashPalette, isGlass)
        : shouldApplyFlashFill
          ? buildFlashGradientCss(flashPalette, isGlass)
          : explicitBgCss;

    const resolvedTone: 'light' | 'dark' = hasExplicitToneOverride
      ? (effective.tone as 'light' | 'dark')
      : hasExplicitFillOverride
        ? resolveColorTone(effective.cardBgColor, effective.cardBgColorEnd)
        : shouldApplyFlashFill
          ? flashPalette.tone
          : stylePreset.tone;

    const syncedBorderColor = hasExplicitBorderOverride
      ? explicitBorderColor
      : resolveSyncedFlashBorder(flashPalette, resolvedTone);

    const syncedShadowCss =
      !hasExplicitBorderOverride || shouldApplyFlashFill
        ? buildFlashShadowCss(flashPalette, resolvedTone)
        : undefined;

    return {
      isCustomized: true,
      hasMediaLayer: false,
      mode: effective.mode,
      src: null,
      preset: null,
      stylePreset,
      palettePresetId: effective.palettePresetId,
      customBgCss: syncedBgCss,
      customBorderColor: syncedBorderColor,
      customShadowCss: syncedShadowCss,
      customBackdropFilterCss: customBackdropFilterCss || stylePreset.backdropFilterCss,
      isFlashSynced: !hasExplicitBorderOverride,
      flashAccentColor: flashPalette.accentColor,
      resolvedTone,
      opacityRatio: 1,
      scrimRatio: 0,
      fit: 'cover',
      imageSurface: effective.imageSurface
        ? imageSurface
        : stylePreset.defaultImageSurface,
    };
  }

  if (effective.mode === 'texture') {
    const preset =
      PHOTOREALISTIC_CARD_TEXTURES.find((t) => t.id === effective.textureId) ||
      PHOTOREALISTIC_CARD_TEXTURES[0];
    const resolvedTone: 'light' | 'dark' = hasExplicitToneOverride
      ? (effective.tone as 'light' | 'dark')
      : preset.tone;
    const syncedBorderColor = hasExplicitBorderOverride
      ? explicitBorderColor
      : resolveSyncedFlashBorder(flashPalette, resolvedTone);
    const syncedShadowCss = !hasExplicitBorderOverride
      ? buildFlashShadowCss(flashPalette, resolvedTone)
      : undefined;

    return {
      isCustomized: true,
      hasMediaLayer: true,
      mode: 'texture',
      src: preset.src,
      preset,
      stylePreset: null,
      palettePresetId: effective.palettePresetId,
      customBgCss: explicitBgCss,
      customBorderColor: syncedBorderColor,
      customShadowCss: syncedShadowCss,
      customBackdropFilterCss,
      isFlashSynced: !hasExplicitBorderOverride,
      flashAccentColor: flashPalette.accentColor,
      resolvedTone,
      opacityRatio,
      scrimRatio,
      fit,
      imageSurface,
    };
  }

  if (effective.mode === 'custom' && effective.customImageUrl) {
    const resolvedTone: 'light' | 'dark' = hasExplicitToneOverride
      ? (effective.tone as 'light' | 'dark')
      : effective.detectedTone || 'light';
    const syncedBorderColor = hasExplicitBorderOverride
      ? explicitBorderColor
      : resolveSyncedFlashBorder(flashPalette, resolvedTone);
    const syncedShadowCss = !hasExplicitBorderOverride
      ? buildFlashShadowCss(flashPalette, resolvedTone)
      : undefined;

    return {
      isCustomized: true,
      hasMediaLayer: true,
      mode: 'custom',
      src: effective.customImageUrl,
      preset: null,
      stylePreset: null,
      palettePresetId: effective.palettePresetId,
      customBgCss: explicitBgCss,
      customBorderColor: syncedBorderColor,
      customShadowCss: syncedShadowCss,
      customBackdropFilterCss,
      isFlashSynced: !hasExplicitBorderOverride,
      flashAccentColor: flashPalette.accentColor,
      resolvedTone,
      opacityRatio,
      scrimRatio,
      fit,
      imageSurface,
    };
  }

  const useLiveFlashDefaultSurface =
    !hasExplicitFillOverride &&
    (flashPalette.isLiveCustom || effective.palettePresetId === 'flash-banner-sync');

  const defaultBgCss = hasExplicitFillOverride
    ? explicitBgCss
    : useLiveFlashDefaultSurface
      ? buildFlashGradientCss(flashPalette, false)
      : undefined;

  const defaultBorderColor = hasExplicitBorderOverride
    ? explicitBorderColor
    : useLiveFlashDefaultSurface
      ? flashPalette.borderColor
      : undefined;

  const defaultResolvedTone: 'light' | 'dark' = hasExplicitToneOverride
    ? (effective.tone as 'light' | 'dark')
    : hasExplicitFillOverride
      ? resolveColorTone(effective.cardBgColor, effective.cardBgColorEnd)
      : useLiveFlashDefaultSurface
        ? flashPalette.tone
        : 'light';

  const defaultShadowCss =
    defaultBgCss || defaultBorderColor
      ? buildFlashShadowCss(flashPalette, defaultResolvedTone)
      : undefined;

  return {
    isCustomized: Boolean(defaultBgCss || defaultBorderColor),
    hasMediaLayer: false,
    mode: 'default',
    src: null,
    preset: null,
    stylePreset: null,
    palettePresetId: effective.palettePresetId,
    customBgCss: defaultBgCss,
    customBorderColor: defaultBorderColor,
    customShadowCss: defaultShadowCss,
    customBackdropFilterCss,
    isFlashSynced: !hasExplicitFillOverride && !hasExplicitBorderOverride,
    flashAccentColor: flashPalette.accentColor,
    resolvedTone: defaultResolvedTone,
    opacityRatio: 1,
    scrimRatio: 0,
    fit: 'cover',
    imageSurface,
  };
}

/**
 * Muestrea la luminancia perceptual promedio de una imagen (local o CORS-enabled)
 * para adaptar automáticamente el contraste de texto en diseños personalizados.
 */
export async function detectImageToneFromSrc(src: string): Promise<'light' | 'dark'> {
  if (typeof document === 'undefined' || !src) return 'light';
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timeout = window.setTimeout(() => resolve('light'), 1800);

    img.onerror = () => {
      window.clearTimeout(timeout);
      resolve('light');
    };

    img.onload = () => {
      window.clearTimeout(timeout);
      try {
        const canvas = document.createElement('canvas');
        const size = 24;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve('light');
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        let luminanceSum = 0;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) {
          const alpha = data[i + 3] / 255;
          if (alpha < 0.1) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          // Perceptual luminance (sRGB approx) over white backdrop for alpha blend
          const br = r * alpha + 255 * (1 - alpha);
          const bg = g * alpha + 255 * (1 - alpha);
          const bb = b * alpha + 255 * (1 - alpha);
          luminanceSum += 0.2126 * br + 0.7152 * bg + 0.0722 * bb;
          count++;
        }
        const avgLum = count > 0 ? luminanceSum / count : 200;
        resolve(avgLum < 138 ? 'dark' : 'light');
      } catch {
        resolve('light');
      }
    };

    img.src = src;
  });
}
