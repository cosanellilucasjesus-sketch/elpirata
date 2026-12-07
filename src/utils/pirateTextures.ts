import type { CSSProperties } from 'react';
import precatTreasureMapPhoto from '../assets/images/precat_treasure_map_1796615409068.jpg';
import precatShipPlanksPhoto from '../assets/images/precat_ship_planks_1796615409397.jpg';
import precatOceanWavesPhoto from '../assets/images/precat_ocean_waves_1796615410599.jpg';
import precatCompassRosePhoto from '../assets/images/precat_compass_rose_1796615411633.jpg';
import precatSkullDoubloonsPhoto from '../assets/images/precat_skull_doubloons_1796615412330.jpg';
import precatGoldAnchorPhoto from '../assets/images/precat_gold_anchor_1796615413296.jpg';
import texCarraraMarblePhoto from '../assets/images/texture_carrara_marble_1796514771418.jpg';
import texObsidianMarblePhoto from '../assets/images/texture_obsidian_gold_marble_1796514773348.jpg';
import texTerrazzoPhoto from '../assets/images/texture_modern_terrazzo_1796516408459.jpg';
import texTravertinePhoto from '../assets/images/texture_concrete_travertine_1796514773070.jpg';
import texBrushedTitaniumPhoto from '../assets/images/texture_brushed_titanium_1796514784238.jpg';
import texWovenLinenPhoto from '../assets/images/texture_woven_linen_1796514772967.jpg';
import texCarpentryWoodPhoto from '../assets/images/texture_carpentry_wood_1796515767156.jpg';
import {
  getRelativeLuminance,
  hexToRgba,
  sanitizeHexColor,
} from './badgeColors';
import {
  PirateCarouselTexture,
  MarbleCarouselTexture,
  ModernCarouselTexture,
  CategoryCarouselTexture,
  PrecategoryTextureGroup,
  PrecategoryTextureOption,
  normalizeCategoryCarouselTexture,
} from './pirateTextureTypes';

export type {
  PirateCarouselTexture,
  MarbleCarouselTexture,
  ModernCarouselTexture,
  CategoryCarouselTexture,
  PrecategoryTextureGroup,
  PrecategoryTextureOption,
};
export { normalizeCategoryCarouselTexture };

export const PRECATEGORY_TEXTURE_GROUPS: Array<{
  id: 'all' | Exclude<PrecategoryTextureGroup, 'none'>;
  label: string;
}> = [
  { id: 'all', label: 'Todas (58)' },
  { id: 'marmolado', label: 'Marmolado (20)' },
  { id: 'piratas', label: 'Piratas (8)' },
  { id: 'geometrica', label: 'Geométricas (8)' },
  { id: 'arquitectonica', label: 'Arquitectura (8)' },
  { id: 'organica', label: 'Orgánicas (7)' },
  { id: 'lujo', label: 'Lujo & Déco (7)' },
];

export const PRECATEGORY_NONE_TEXTURE: PrecategoryTextureOption = {
  id: 'none',
  label: 'Sin textura',
  description: 'Fondo liso o degradado sin trama',
  group: 'none',
  defaultLightColor: '#0C4A6E',
  defaultDarkColor: '#F8FAFC',
  defaultOpacity: 28,
};

export const PRECATEGORY_PIRATE_ONLY_TEXTURES: PrecategoryTextureOption[] = [
  {
    id: 'treasure-map',
    label: 'Mapa del Tesoro',
    description: 'Pergamino envejecido con rutas, relieve e islas',
    group: 'piratas',
    defaultLightColor: '#92400E',
    defaultDarkColor: '#FDE047',
    defaultOpacity: 40,
  },
  {
    id: 'ship-planks',
    label: 'Tablones Navío',
    description: 'Madera de roble con veta natural y clavos forjados',
    group: 'piratas',
    defaultLightColor: '#78350F',
    defaultDarkColor: '#FDBA74',
    defaultOpacity: 38,
  },
  {
    id: 'ocean-waves',
    label: 'Olas Alta Mar',
    description: 'Oleaje oceánico profundo con crestas iluminadas',
    group: 'piratas',
    defaultLightColor: '#0369A1',
    defaultDarkColor: '#7DD3FC',
    defaultOpacity: 36,
  },
  {
    id: 'compass-rose',
    label: 'Rosa Vientos',
    description: 'Brújula náutica biselada en relieve de latón',
    group: 'piratas',
    defaultLightColor: '#0C4A6E',
    defaultDarkColor: '#BAE6FD',
    defaultOpacity: 34,
  },
  {
    id: 'skull-doubloons',
    label: 'Calaveras y Oro',
    description: 'Doblones acuñados con relieve metálico y calaveras',
    group: 'piratas',
    defaultLightColor: '#B45309',
    defaultDarkColor: '#FACC15',
    defaultOpacity: 36,
  },
  {
    id: 'gold-anchor',
    label: 'Anclas y Timones',
    description: 'Anclas forjadas y timones navales en 3D',
    group: 'piratas',
    defaultLightColor: '#0C4A6E',
    defaultDarkColor: '#38BDF8',
    defaultOpacity: 34,
  },
  {
    id: 'rope-net',
    label: 'Red Marinera',
    description: 'Sogas de cáñamo trenzadas con nudos en relieve',
    group: 'piratas',
    defaultLightColor: '#9A3412',
    defaultDarkColor: '#FED7AA',
    defaultOpacity: 36,
  },
  {
    id: 'corsair-stripes',
    label: 'Velamen Corsario',
    description: 'Lona tejida de vela con franjas y costuras',
    group: 'piratas',
    defaultLightColor: '#0284C7',
    defaultDarkColor: '#E0F2FE',
    defaultOpacity: 32,
  },
];

export const PRECATEGORY_MARBLE_TEXTURES: PrecategoryTextureOption[] = [
  {
    id: 'marble-orange-sunset',
    label: 'Mármol Naranja Ámbar',
    description: 'Mármol naranja uniforme con vetas marfil, cobre y dorado',
    group: 'marmolado',
    defaultLightColor: '#F97316',
    defaultDarkColor: '#FB923C',
    defaultOpacity: 100,
  },
  {
    id: 'marble-sky-celeste',
    label: 'Mármol Celeste Cielo',
    description: 'Piedra celeste uniforme con finas vetas blancas y azul glacial',
    group: 'marmolado',
    defaultLightColor: '#38BDF8',
    defaultDarkColor: '#7DD3FC',
    defaultOpacity: 100,
  },
  {
    id: 'marble-yellow-onyx',
    label: 'Ónix Amarillo Sol',
    description: 'Mármol amarillo uniforme con vetas crema y miel',
    group: 'marmolado',
    defaultLightColor: '#FACC15',
    defaultDarkColor: '#FDE047',
    defaultOpacity: 100,
  },
  {
    id: 'marble-silver-mist',
    label: 'Mármol Plateado',
    description: 'Plata satinada uniforme con vetas cristalinas y grafito',
    group: 'marmolado',
    defaultLightColor: '#CBD5E1',
    defaultDarkColor: '#E2E8F0',
    defaultOpacity: 100,
  },
  {
    id: 'marble-gold-calacatta',
    label: 'Calacatta Dorado',
    description: 'Mármol dorado uniforme con vetas marfil y oro brillante',
    group: 'marmolado',
    defaultLightColor: '#D9A438',
    defaultDarkColor: '#FDE68A',
    defaultOpacity: 100,
  },
  {
    id: 'marble-black-gold',
    label: 'Negro Marquina Oro',
    description: 'Obsidiana uniforme con vetas doradas brillantes y blanco',
    group: 'marmolado',
    defaultLightColor: '#111827',
    defaultDarkColor: '#FACC15',
    defaultOpacity: 100,
  },
  {
    id: 'marble-white-carrara',
    label: 'Carrara Clásico',
    description: 'Mármol blanco perla uniforme con suaves vetas gris azulado',
    group: 'marmolado',
    defaultLightColor: '#F1F5F9',
    defaultDarkColor: '#F8FAFC',
    defaultOpacity: 100,
  },
  {
    id: 'marble-emerald-verde',
    label: 'Mármol Esmeralda',
    description: 'Piedra verde esmeralda uniforme con vetas jade claro y oro',
    group: 'marmolado',
    defaultLightColor: '#10B981',
    defaultDarkColor: '#6EE7B7',
    defaultOpacity: 100,
  },
  {
    id: 'marble-rose-quartz',
    label: 'Cuarzo Rosa',
    description: 'Mármol rosa uniforme con vetas nacaradas y oro rosa',
    group: 'marmolado',
    defaultLightColor: '#FB7185',
    defaultDarkColor: '#FDA4AF',
    defaultOpacity: 100,
  },
  {
    id: 'marble-cobalt-blue',
    label: 'Lapislázuli Azul',
    description: 'Azul cobalto uniforme con vetas celestes y pirita dorada',
    group: 'marmolado',
    defaultLightColor: '#2563EB',
    defaultDarkColor: '#93C5FD',
    defaultOpacity: 100,
  },
  {
    id: 'marble-turquoise-aqua',
    label: 'Mármol Turquesa',
    description: 'Turquesa uniforme con vetas blancas y destellos dorados',
    group: 'marmolado',
    defaultLightColor: '#14B8A6',
    defaultDarkColor: '#5EEAD4',
    defaultOpacity: 100,
  },
  {
    id: 'marble-crimson-ruby',
    label: 'Mármol Rojo Rubí',
    description: 'Rojo carmesí uniforme con vetas blanco crema y dorado',
    group: 'marmolado',
    defaultLightColor: '#DC2626',
    defaultDarkColor: '#FCA5A5',
    defaultOpacity: 100,
  },
  {
    id: 'marble-violet-amethyst',
    label: 'Mármol Amatista',
    description: 'Violeta mineral uniforme con vetas de cuarzo y plata',
    group: 'marmolado',
    defaultLightColor: '#8B5CF6',
    defaultDarkColor: '#DDD6FE',
    defaultOpacity: 100,
  },
  {
    id: 'marble-peach-coral',
    label: 'Coral Durazno',
    description: 'Naranja coral uniforme con vetas marfil y oro suave',
    group: 'marmolado',
    defaultLightColor: '#FB923C',
    defaultDarkColor: '#FED7AA',
    defaultOpacity: 100,
  },
  {
    id: 'marble-chocolate-emperador',
    label: 'Emperador Bronce',
    description: 'Marrón chocolate uniforme con finas vetas doradas y crema',
    group: 'marmolado',
    defaultLightColor: '#78350F',
    defaultDarkColor: '#FDE68A',
    defaultOpacity: 100,
  },
  {
    id: 'marble-mint-jade',
    label: 'Ónix Verde Menta',
    description: 'Verde menta uniforme con finas vetas crema y plata',
    group: 'marmolado',
    defaultLightColor: '#34D399',
    defaultDarkColor: '#A7F3D0',
    defaultOpacity: 100,
  },
  {
    id: 'marble-champagne-cream',
    label: 'Champagne Dorado',
    description: 'Crema marfil uniforme con vetas doradas satinadas',
    group: 'marmolado',
    defaultLightColor: '#F3E5C2',
    defaultDarkColor: '#FEF3C7',
    defaultOpacity: 100,
  },
  {
    id: 'marble-lilac-pearl',
    label: 'Lila Plateado',
    description: 'Lila perlado uniforme con vetas plateadas y celestes',
    group: 'marmolado',
    defaultLightColor: '#C084FC',
    defaultDarkColor: '#E9D5FF',
    defaultOpacity: 100,
  },
  {
    id: 'marble-copper-rust',
    label: 'Naranja Cobre',
    description: 'Naranja cobrizo uniforme con vetas marfil y gris acero',
    group: 'marmolado',
    defaultLightColor: '#C2410C',
    defaultDarkColor: '#FDBA74',
    defaultOpacity: 100,
  },
  {
    id: 'marble-aurora-pearl',
    label: 'Aurora Celeste',
    description: 'Celeste claro uniforme con vetas blancas, lila y dorado',
    group: 'marmolado',
    defaultLightColor: '#7DD3FC',
    defaultDarkColor: '#BAE6FD',
    defaultOpacity: 100,
  },
];

export const PRECATEGORY_MODERN_TEXTURES: PrecategoryTextureOption[] = [
  // ---- Geométricas Modernas (8) ----
  {
    id: 'micro-dots',
    label: 'Micro Puntos',
    description: 'Perforado metálico con bisel interior realista',
    group: 'geometrica',
    defaultLightColor: '#334155',
    defaultDarkColor: '#E2E8F0',
    defaultOpacity: 34,
  },
  {
    id: 'fine-grid',
    label: 'Retícula Fina',
    description: 'Ranuras fresadas de precisión arquitectónica',
    group: 'geometrica',
    defaultLightColor: '#475569',
    defaultDarkColor: '#94A3B8',
    defaultOpacity: 30,
  },
  {
    id: 'isometric-grid',
    label: 'Cubos Isométricos',
    description: 'Bloques 3D iluminados en tres planos reales',
    group: 'geometrica',
    defaultLightColor: '#0284C7',
    defaultDarkColor: '#7DD3FC',
    defaultOpacity: 30,
  },
  {
    id: 'hex-mesh',
    label: 'Panal Minimal',
    description: 'Celdas hexagonales cóncavas estilo panel acústico',
    group: 'geometrica',
    defaultLightColor: '#334155',
    defaultDarkColor: '#BAE6FD',
    defaultOpacity: 32,
  },
  {
    id: 'diamond-lattice',
    label: 'Rombos Acolchados',
    description: 'Capitoné de rombos con costura y volumen',
    group: 'geometrica',
    defaultLightColor: '#1E293B',
    defaultDarkColor: '#CBD5E1',
    defaultOpacity: 32,
  },
  {
    id: 'bauhaus-arcs',
    label: 'Arcos Bauhaus',
    description: 'Piezas cerámicas en relieve con sombra proyectada',
    group: 'geometrica',
    defaultLightColor: '#0F172A',
    defaultDarkColor: '#E2E8F0',
    defaultOpacity: 30,
  },
  {
    id: 'chevron-sleek',
    label: 'Chevron Esculpido',
    description: 'Listones en espiga con caras de luz y sombra',
    group: 'geometrica',
    defaultLightColor: '#334155',
    defaultDarkColor: '#CBD5E1',
    defaultOpacity: 32,
  },
  {
    id: 'prism-facets',
    label: 'Facetas Prisma',
    description: 'Cristal tallado multifacético con reflejos especulares',
    group: 'geometrica',
    defaultLightColor: '#0369A1',
    defaultDarkColor: '#93C5FD',
    defaultOpacity: 32,
  },

  // ---- Arquitectónicas y Materiales (8) ----
  {
    id: 'fluted-glass',
    label: 'Vidrio Acanalado',
    description: 'Vidrio arquitectónico estriado con refracción real',
    group: 'arquitectonica',
    defaultLightColor: '#475569',
    defaultDarkColor: '#E2E8F0',
    defaultOpacity: 34,
  },
  {
    id: 'herringbone',
    label: 'Espiga Parquet',
    description: 'Parquet de madera natural con vetas por tabla',
    group: 'arquitectonica',
    defaultLightColor: '#78350F',
    defaultDarkColor: '#FDE68A',
    defaultOpacity: 34,
  },
  {
    id: 'terrazzo-chips',
    label: 'Terrazo Veneciano',
    description: 'Piedra pulida con fragmentos minerales de mármol',
    group: 'arquitectonica',
    defaultLightColor: '#334155',
    defaultDarkColor: '#E2E8F0',
    defaultOpacity: 38,
  },
  {
    id: 'travertine-grain',
    label: 'Travertino Natural',
    description: 'Vetas sedimentarias horizontales y poros de piedra',
    group: 'arquitectonica',
    defaultLightColor: '#78716C',
    defaultDarkColor: '#E7E5E4',
    defaultOpacity: 38,
  },
  {
    id: 'brushed-metal',
    label: 'Acero Cepillado',
    description: 'Metal satinado con microcepillado y reflejo real',
    group: 'arquitectonica',
    defaultLightColor: '#475569',
    defaultDarkColor: '#CBD5E1',
    defaultOpacity: 38,
  },
  {
    id: 'subway-offset',
    label: 'Azulejo Biselado',
    description: 'Cerámica esmaltada con bisel 3D y junta profunda',
    group: 'arquitectonica',
    defaultLightColor: '#475569',
    defaultDarkColor: '#CBD5E1',
    defaultOpacity: 34,
  },
  {
    id: 'cane-rattan',
    label: 'Esterilla Rattan',
    description: 'Fibra natural tejida con brillo cilíndrico y sombra',
    group: 'arquitectonica',
    defaultLightColor: '#92400E',
    defaultDarkColor: '#FDE68A',
    defaultOpacity: 34,
  },
  {
    id: 'shoji-lattice',
    label: 'Papel Shoji',
    description: 'Papel washi fibroso tras listones de cedro',
    group: 'arquitectonica',
    defaultLightColor: '#334155',
    defaultDarkColor: '#E2E8F0',
    defaultOpacity: 34,
  },

  // ---- Orgánicas y Textiles (7) ----
  {
    id: 'fine-linen',
    label: 'Lino Natural',
    description: 'Tela tejida orgánica con fibras cruzadas visibles',
    group: 'organica',
    defaultLightColor: '#57534E',
    defaultDarkColor: '#E7E5E4',
    defaultOpacity: 38,
  },
  {
    id: 'silk-twill',
    label: 'Sarga de Seda',
    description: 'Tejido diagonal satinado con brillo textil realista',
    group: 'organica',
    defaultLightColor: '#334155',
    defaultDarkColor: '#E2E8F0',
    defaultOpacity: 34,
  },
  {
    id: 'topographic-flow',
    label: 'Relieve Terreno',
    description: 'Curvas de nivel sombreadas en terrazas 3D',
    group: 'organica',
    defaultLightColor: '#0F172A',
    defaultDarkColor: '#BAE6FD',
    defaultOpacity: 32,
  },
  {
    id: 'flowing-dunes',
    label: 'Arena y Dunas',
    description: 'Dunas esculpidas con grano fino de arena y sombra',
    group: 'organica',
    defaultLightColor: '#475569',
    defaultDarkColor: '#E2E8F0',
    defaultOpacity: 36,
  },
  {
    id: 'zen-ripples',
    label: 'Arena Zen',
    description: 'Surcos rastrillados en arena mineral realista',
    group: 'organica',
    defaultLightColor: '#334155',
    defaultDarkColor: '#CBD5E1',
    defaultOpacity: 36,
  },
  {
    id: 'botanical-leaves',
    label: 'Follaje Translúcido',
    description: 'Hojas con nervaduras finas y profundidad suave',
    group: 'organica',
    defaultLightColor: '#0F766E',
    defaultDarkColor: '#99F6E4',
    defaultOpacity: 32,
  },
  {
    id: 'water-caustics',
    label: 'Reflejos Agua',
    description: 'Cáusticas luminosas reales sobre agua cristalina',
    group: 'organica',
    defaultLightColor: '#0284C7',
    defaultDarkColor: '#7DD3FC',
    defaultOpacity: 36,
  },

  // ---- Editorial, Art Déco y Lujo (7) ----
  {
    id: 'art-deco-fans',
    label: 'Abanicos Metálicos',
    description: 'Escamas Art Déco repujadas con brillo metálico',
    group: 'lujo',
    defaultLightColor: '#B45309',
    defaultDarkColor: '#FDE047',
    defaultOpacity: 34,
  },
  {
    id: 'deco-sunburst',
    label: 'Arcos Dorados',
    description: 'Relieve Art Déco con rayos y arcos metalizados',
    group: 'lujo',
    defaultLightColor: '#92400E',
    defaultDarkColor: '#FDE047',
    defaultOpacity: 32,
  },
  {
    id: 'seigaiha-luxury',
    label: 'Brocado Seigaiha',
    description: 'Escamas de seda brocada en capas con sombra',
    group: 'lujo',
    defaultLightColor: '#0C4A6E',
    defaultDarkColor: '#BAE6FD',
    defaultOpacity: 32,
  },
  {
    id: 'guilloche-wave',
    label: 'Guilloché Relojero',
    description: 'Grabado metálico de alta relojería con brillo',
    group: 'lujo',
    defaultLightColor: '#334155',
    defaultDarkColor: '#E2E8F0',
    defaultOpacity: 32,
  },
  {
    id: 'watch-knurling',
    label: 'Clous de Paris',
    description: 'Puntas piramidales 3D de esfera de reloj',
    group: 'lujo',
    defaultLightColor: '#334155',
    defaultDarkColor: '#CBD5E1',
    defaultOpacity: 34,
  },
  {
    id: 'celestial-stars',
    label: 'Polvo Estelar',
    description: 'Destellos luminosos con halo atmosférico real',
    group: 'lujo',
    defaultLightColor: '#B45309',
    defaultDarkColor: '#FEF08A',
    defaultOpacity: 36,
  },
  {
    id: 'monogram-mesh',
    label: 'Cuero Saffiano',
    description: 'Grano cruzado de cuero fino y trama boutique',
    group: 'lujo',
    defaultLightColor: '#1E293B',
    defaultDarkColor: '#FDE68A',
    defaultOpacity: 34,
  },
];

export const PRECATEGORY_ALL_TEXTURES: PrecategoryTextureOption[] = [
  PRECATEGORY_NONE_TEXTURE,
  ...PRECATEGORY_MARBLE_TEXTURES,
  ...PRECATEGORY_PIRATE_ONLY_TEXTURES,
  ...PRECATEGORY_MODERN_TEXTURES,
];

// Alias compatible con referencias existentes (incluye Ninguna + 20 Marmolado + 8 Piratas + 30 Modernas)
export const PRECATEGORY_PIRATE_TEXTURES: PrecategoryTextureOption[] =
  PRECATEGORY_ALL_TEXTURES;

interface TextureSvgResult {
  svg: string;
  size: string;
}

interface TonePalette {
  hi: string;
  hiSoft: string;
  mid: string;
  sh: string;
  deep: string;
  isDarkBg: boolean;
}

function parseRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length < 6) return [15, 23, 42];
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

function mixHex(hexA: string, hexB: string, ratioB: number): string {
  const [r1, g1, b1] = parseRgb(hexA);
  const [r2, g2, b2] = parseRgb(hexB);
  const t = Math.max(0, Math.min(1, ratioB));
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r1 + (r2 - r1) * t)}${toHex(g1 + (g2 - g1) * t)}${toHex(
    b1 + (b2 - b1) * t
  )}`;
}

function buildTonePalette(baseHex: string, isDarkBg: boolean): TonePalette {
  return {
    hi: mixHex(baseHex, '#FFFFFF', isDarkBg ? 0.56 : 0.68),
    hiSoft: mixHex(baseHex, '#FFFFFF', 0.34),
    mid: baseHex,
    sh: mixHex(baseHex, '#0F172A', isDarkBg ? 0.52 : 0.44),
    deep: mixHex(baseHex, '#020617', 0.72),
    isDarkBg,
  };
}

function wrapSvg(w: number, h: number, body: string): string {
  return `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}' fill='none'>${body}</svg>`;
}

type MarbleArchStyle = 'calacatta' | 'onyx' | 'marquina' | 'breccia' | 'carrara';

interface MarbleRecipe {
  arch: MarbleArchStyle;
  seed: number;
  baseColor: string;
  cloud: string;
  veinPrimary: string;
  veinSecondary: string;
  accent: string;
  veinScale: number;
}

const MARBLE_RECIPES: Record<MarbleCarouselTexture, MarbleRecipe> = {
  'marble-orange-sunset': {
    arch: 'onyx',
    seed: 11,
    baseColor: '#F97316',
    cloud: '#EA580C',
    veinPrimary: '#FFF7ED',
    veinSecondary: '#9A3412',
    accent: '#FDE047',
    veinScale: 16,
  },
  'marble-sky-celeste': {
    arch: 'carrara',
    seed: 17,
    baseColor: '#38BDF8',
    cloud: '#0EA5E9',
    veinPrimary: '#FFFFFF',
    veinSecondary: '#0369A1',
    accent: '#E0F2FE',
    veinScale: 15,
  },
  'marble-yellow-onyx': {
    arch: 'onyx',
    seed: 23,
    baseColor: '#FACC15',
    cloud: '#EAB308',
    veinPrimary: '#FFFFFF',
    veinSecondary: '#A16207',
    accent: '#FEF9C3',
    veinScale: 16,
  },
  'marble-silver-mist': {
    arch: 'calacatta',
    seed: 29,
    baseColor: '#CBD5E1',
    cloud: '#94A3B8',
    veinPrimary: '#FFFFFF',
    veinSecondary: '#475569',
    accent: '#F1F5F9',
    veinScale: 15,
  },
  'marble-gold-calacatta': {
    arch: 'calacatta',
    seed: 31,
    baseColor: '#D9A438',
    cloud: '#B4821E',
    veinPrimary: '#FFFBEB',
    veinSecondary: '#78350F',
    accent: '#FEF08A',
    veinScale: 17,
  },
  'marble-black-gold': {
    arch: 'marquina',
    seed: 37,
    baseColor: '#111827',
    cloud: '#1F2937',
    veinPrimary: '#FACC15',
    veinSecondary: '#F8FAFC',
    accent: '#F59E0B',
    veinScale: 14,
  },
  'marble-white-carrara': {
    arch: 'carrara',
    seed: 41,
    baseColor: '#F1F5F9',
    cloud: '#CBD5E1',
    veinPrimary: '#64748B',
    veinSecondary: '#FFFFFF',
    accent: '#94A3B8',
    veinScale: 15,
  },
  'marble-emerald-verde': {
    arch: 'breccia',
    seed: 43,
    baseColor: '#10B981',
    cloud: '#059669',
    veinPrimary: '#ECFDF5',
    veinSecondary: '#065F46',
    accent: '#FDE047',
    veinScale: 16,
  },
  'marble-rose-quartz': {
    arch: 'carrara',
    seed: 47,
    baseColor: '#FB7185',
    cloud: '#F43F5E',
    veinPrimary: '#FFFFFF',
    veinSecondary: '#9F1239',
    accent: '#FFE4E6',
    veinScale: 15,
  },
  'marble-cobalt-blue': {
    arch: 'marquina',
    seed: 53,
    baseColor: '#2563EB',
    cloud: '#1D4ED8',
    veinPrimary: '#FDE047',
    veinSecondary: '#E0F2FE',
    accent: '#FFFFFF',
    veinScale: 15,
  },
  'marble-turquoise-aqua': {
    arch: 'onyx',
    seed: 59,
    baseColor: '#14B8A6',
    cloud: '#0D9488',
    veinPrimary: '#FFFFFF',
    veinSecondary: '#115E59',
    accent: '#FDE68A',
    veinScale: 16,
  },
  'marble-crimson-ruby': {
    arch: 'breccia',
    seed: 61,
    baseColor: '#DC2626',
    cloud: '#B91C1C',
    veinPrimary: '#FFF1F2',
    veinSecondary: '#7F1D1D',
    accent: '#FDE047',
    veinScale: 16,
  },
  'marble-violet-amethyst': {
    arch: 'breccia',
    seed: 67,
    baseColor: '#8B5CF6',
    cloud: '#7C3AED',
    veinPrimary: '#FFFFFF',
    veinSecondary: '#4C1D95',
    accent: '#F5D0FE',
    veinScale: 15,
  },
  'marble-peach-coral': {
    arch: 'onyx',
    seed: 71,
    baseColor: '#FB923C',
    cloud: '#F97316',
    veinPrimary: '#FFFFFF',
    veinSecondary: '#9A3412',
    accent: '#FEF3C7',
    veinScale: 15,
  },
  'marble-chocolate-emperador': {
    arch: 'marquina',
    seed: 73,
    baseColor: '#78350F',
    cloud: '#5C270A',
    veinPrimary: '#FDE68A',
    veinSecondary: '#FFFBEB',
    accent: '#F59E0B',
    veinScale: 14,
  },
  'marble-mint-jade': {
    arch: 'carrara',
    seed: 79,
    baseColor: '#34D399',
    cloud: '#10B981',
    veinPrimary: '#FFFFFF',
    veinSecondary: '#065F46',
    accent: '#D1FAE5',
    veinScale: 15,
  },
  'marble-champagne-cream': {
    arch: 'calacatta',
    seed: 83,
    baseColor: '#F3E5C2',
    cloud: '#DFCA9A',
    veinPrimary: '#D97706',
    veinSecondary: '#FFFFFF',
    accent: '#92400E',
    veinScale: 16,
  },
  'marble-lilac-pearl': {
    arch: 'carrara',
    seed: 89,
    baseColor: '#C084FC',
    cloud: '#A855F7',
    veinPrimary: '#FFFFFF',
    veinSecondary: '#6B21A8',
    accent: '#E0F2FE',
    veinScale: 15,
  },
  'marble-copper-rust': {
    arch: 'breccia',
    seed: 97,
    baseColor: '#C2410C',
    cloud: '#9A3412',
    veinPrimary: '#FEF3C7',
    veinSecondary: '#94A3B8',
    accent: '#F59E0B',
    veinScale: 16,
  },
  'marble-aurora-pearl': {
    arch: 'onyx',
    seed: 101,
    baseColor: '#7DD3FC',
    cloud: '#38BDF8',
    veinPrimary: '#FFFFFF',
    veinSecondary: '#C4B5FD',
    accent: '#FDE68A',
    veinScale: 16,
  },
};

function buildRealisticMarbleSvg(
  id: MarbleCarouselTexture,
  p: TonePalette,
  hasCustomColor: boolean,
  customBaseHex: string,
  veinStrength = 1
): TextureSvgResult {
  const recipe = MARBLE_RECIPES[id];
  const baseColor = hasCustomColor ? customBaseHex : recipe.baseColor;
  const isLightCustom = hasCustomColor
    ? getRelativeLuminance(baseColor) > 0.58
    : false;
  const cloudHex = hasCustomColor ? p.mid : recipe.cloud;
  const veinPrimary = hasCustomColor
    ? isLightCustom
      ? '#475569'
      : '#FFFFFF'
    : recipe.veinPrimary;
  const veinSecondary = hasCustomColor ? p.deep : recipe.veinSecondary;
  const accent = hasCustomColor ? p.hiSoft : recipe.accent;

  const [cr, cg, cb] = parseRgb(cloudHex);
  const rNorm = (cr / 255).toFixed(3);
  const gNorm = (cg / 255).toFixed(3);
  const bNorm = (cb / 255).toFixed(3);

  const vScale = Math.max(0.15, Math.min(1, veinStrength));
  const op = (baseOp: number) =>
    Math.min(0.95, baseOp * vScale).toFixed(2);

  // Seamless periodic curves crossing x=0 and x=240 at identical Y so horizontal tiling has zero seam
  let basePaths = '';
  if (recipe.arch === 'calacatta') {
    basePaths = `
      <path d='M0 72 C58 52 108 26 164 42 C196 52 218 64 240 72' stroke='${cloudHex}' stroke-width='7' stroke-opacity='${op(0.16)}' stroke-linecap='round'/>
      <path d='M0 72 C58 52 108 26 164 42 C196 52 218 64 240 72' stroke='${veinSecondary}' stroke-width='2.1' stroke-opacity='${op(0.42)}' stroke-linecap='round'/>
      <path d='M0 72 C58 52 108 26 164 42 C196 52 218 64 240 72' stroke='${veinPrimary}' stroke-width='1.35' stroke-opacity='${op(0.88)}' stroke-linecap='round'/>
      <path d='M62 48 C96 66 132 82 184 96' stroke='${veinPrimary}' stroke-width='1.05' stroke-opacity='${op(0.75)}' stroke-linecap='round'/>
      <path d='M126 36 C144 56 160 74 196 80' stroke='${accent}' stroke-width='0.8' stroke-opacity='${op(0.72)}' stroke-linecap='round'/>
    `;
  } else if (recipe.arch === 'onyx') {
    basePaths = `
      <path d='M0 32 C60 16 120 48 180 28 C208 18 224 26 240 32' stroke='${veinPrimary}' stroke-width='6' stroke-opacity='${op(0.18)}' stroke-linecap='round'/>
      <path d='M0 32 C60 16 120 48 180 28 C208 18 224 26 240 32' stroke='${accent}' stroke-width='1.8' stroke-opacity='${op(0.58)}' stroke-linecap='round'/>
      <path d='M0 76 C56 96 116 54 176 78 C206 90 224 82 240 76' stroke='${cloudHex}' stroke-width='7' stroke-opacity='${op(0.16)}' stroke-linecap='round'/>
      <path d='M0 76 C56 96 116 54 176 78 C206 90 224 82 240 76' stroke='${veinPrimary}' stroke-width='1.4' stroke-opacity='${op(0.86)}' stroke-linecap='round'/>
      <path d='M48 34 C86 48 134 38 168 62' stroke='${veinSecondary}' stroke-width='0.9' stroke-opacity='${op(0.45)}' stroke-linecap='round'/>
    `;
  } else if (recipe.arch === 'marquina') {
    basePaths = `
      <path d='M0 44 L56 58 L112 36 L176 68 L240 44' stroke='${veinPrimary}' stroke-width='2.6' stroke-opacity='${op(0.2)}' stroke-linecap='round' stroke-linejoin='round'/>
      <path d='M0 44 L56 58 L112 36 L176 68 L240 44' stroke='${veinPrimary}' stroke-width='1.35' stroke-opacity='${op(0.92)}' stroke-linecap='round' stroke-linejoin='round'/>
      <path d='M56 58 L38 96 L84 106' stroke='${veinSecondary}' stroke-width='0.95' stroke-opacity='${op(0.75)}' stroke-linecap='round'/>
      <path d='M112 36 L138 14 M176 68 L158 104' stroke='${accent}' stroke-width='0.9' stroke-opacity='${op(0.8)}' stroke-linecap='round'/>
      <path d='M0 86 L78 78 L138 98 L240 86' stroke='${veinSecondary}' stroke-width='0.7' stroke-opacity='${op(0.5)}' stroke-linecap='round'/>
    `;
  } else if (recipe.arch === 'breccia') {
    basePaths = `
      <path d='M0 42 C48 22 96 64 148 38 C184 20 212 50 240 42' stroke='${cloudHex}' stroke-width='8' stroke-opacity='${op(0.18)}' stroke-linecap='round'/>
      <path d='M0 42 C48 22 96 64 148 38 C184 20 212 50 240 42' stroke='${veinPrimary}' stroke-width='1.45' stroke-opacity='${op(0.88)}' stroke-linecap='round'/>
      <path d='M0 88 C52 68 102 98 158 76 C192 62 216 92 240 88' stroke='${veinSecondary}' stroke-width='1.8' stroke-opacity='${op(0.46)}' stroke-linecap='round'/>
      <path d='M0 88 C52 68 102 98 158 76 C192 62 216 92 240 88' stroke='${accent}' stroke-width='0.9' stroke-opacity='${op(0.8)}' stroke-linecap='round'/>
      <path d='M84 18 C98 44 78 68 108 104 M168 18 C152 50 182 78 164 106' stroke='${veinPrimary}' stroke-width='0.75' stroke-opacity='${op(0.62)}' stroke-linecap='round'/>
    `;
  } else {
    basePaths = `
      <path d='M0 34 C54 18 102 52 158 32 C192 20 216 40 240 34' stroke='${cloudHex}' stroke-width='6.5' stroke-opacity='${op(0.15)}' stroke-linecap='round'/>
      <path d='M0 34 C54 18 102 52 158 32 C192 20 216 40 240 34' stroke='${veinPrimary}' stroke-width='1.45' stroke-opacity='${op(0.86)}' stroke-linecap='round'/>
      <path d='M0 84 C48 68 98 102 152 82 C190 68 214 90 240 84' stroke='${veinSecondary}' stroke-width='1.05' stroke-opacity='${op(0.48)}' stroke-linecap='round'/>
      <path d='M52 34 C72 56 96 72 134 82' stroke='${veinPrimary}' stroke-width='1' stroke-opacity='${op(0.72)}' stroke-linecap='round'/>
      <path d='M148 34 C168 54 190 66 222 80' stroke='${accent}' stroke-width='0.8' stroke-opacity='${op(0.68)}' stroke-linecap='round'/>
    `;
  }

  return {
    size: '240px 120px',
    svg: wrapSvg(
      240,
      120,
      `<defs>
        <filter id='mc' x='0' y='0' width='240' height='120' filterUnits='userSpaceOnUse'>
          <feTurbulence type='fractalNoise' baseFrequency='0.032 0.042' numOctaves='3' seed='${recipe.seed}' stitchTiles='stitch' result='n'/>
          <feColorMatrix type='matrix' values='0 0 0 0 ${rNorm}  0 0 0 0 ${gNorm}  0 0 0 0 ${bNorm}  0 0 0 0.14 0' in='n'/>
        </filter>
        <filter id='vw' x='0' y='0' width='240' height='120' filterUnits='userSpaceOnUse'>
          <feTurbulence type='turbulence' baseFrequency='0.025 0.038' numOctaves='3' seed='${recipe.seed + 9}' stitchTiles='stitch' result='t'/>
          <feDisplacementMap in='SourceGraphic' in2='t' scale='${recipe.veinScale}' xChannelSelector='R' yChannelSelector='G'/>
        </filter>
        <g id='mv'>${basePaths}</g>
      </defs>
      <rect width='240' height='120' filter='url(#mc)'/>
      <g filter='url(#vw)'>
        <use href='#mv' x='-240'/>
        <use href='#mv' x='0'/>
        <use href='#mv' x='240'/>
      </g>`
    ),
  };
}

function buildPirateSvgMarkup(
  texture: Exclude<CategoryCarouselTexture, 'none'>,
  p: TonePalette,
  hasCustomColor: boolean,
  baseHex: string,
  veinStrength: number
): TextureSvgResult {
  if (texture in MARBLE_RECIPES) {
    return buildRealisticMarbleSvg(
      texture as MarbleCarouselTexture,
      p,
      hasCustomColor,
      baseHex,
      veinStrength
    );
  }
  const { hi, hiSoft, mid, sh, deep } = p;
  switch (texture) {
    // ======================== PIRATAS (8) ========================
    case 'treasure-map':
      return {
        size: '160px 96px',
        svg: wrapSvg(
          160,
          96,
          `<defs>
            <filter id='parch' x='0' y='0' width='100%' height='100%'>
              <feTurbulence type='fractalNoise' baseFrequency='0.045' numOctaves='3' seed='11' result='n'/>
              <feColorMatrix type='matrix' values='0 0 0 0 0.55  0 0 0 0 0.36  0 0 0 0 0.14  0 0 0 0.24 0' in='n'/>
            </filter>
            <radialGradient id='stain' cx='32%' cy='36%' r='58%'>
              <stop offset='0%' stop-color='${hiSoft}' stop-opacity='0.26'/>
              <stop offset='70%' stop-color='${mid}' stop-opacity='0.14'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.32'/>
            </radialGradient>
            <linearGradient id='fold' x1='0' y1='0' x2='1' y2='1'>
              <stop offset='0%' stop-color='#FFFFFF' stop-opacity='0'/>
              <stop offset='48%' stop-color='#FFFFFF' stop-opacity='0.2'/>
              <stop offset='50%' stop-color='${deep}' stop-opacity='0.26'/>
              <stop offset='55%' stop-color='#FFFFFF' stop-opacity='0'/>
            </linearGradient>
          </defs>
          <rect width='160' height='96' fill='url(#stain)'/>
          <rect width='160' height='96' filter='url(#parch)'/>
          <rect width='160' height='96' fill='url(#fold)'/>
          <path d='M0 48 H160 M80 0 V96 M0 0 L160 96 M160 0 L0 96' stroke='${mid}' stroke-width='0.55' stroke-opacity='0.28'/>
          <path d='M12 30 C24 14 52 16 48 34 C44 48 16 46 12 30 Z' fill='${hiSoft}' fill-opacity='0.28' stroke='${sh}' stroke-width='1.3'/>
          <path d='M16 30 C25 20 44 21 41 33 C38 42 18 40 16 30 Z' stroke='${mid}' stroke-width='0.75' stroke-opacity='0.55' stroke-dasharray='2 2'/>
          <path d='M92 68 C104 54 134 52 142 66 C148 78 122 86 102 80 Z' fill='${hiSoft}' fill-opacity='0.22' stroke='${sh}' stroke-width='1.15'/>
          <path d='M8 70 Q44 26 84 50 T152 30' stroke='#FFFFFF' stroke-width='2.6' stroke-opacity='0.22' stroke-dasharray='6 4' stroke-linecap='round'/>
          <path d='M8 69 Q44 25 84 49 T152 29' stroke='${deep}' stroke-width='1.8' stroke-opacity='0.82' stroke-dasharray='6 4' stroke-linecap='round'/>
          <path d='M118 40 L132 54 M132 40 L118 54' stroke='#FFFFFF' stroke-width='3.2' stroke-opacity='0.3' stroke-linecap='round'/>
          <path d='M118 39 L132 53 M132 39 L118 53' stroke='${deep}' stroke-width='2.4' stroke-linecap='round'/>
          <circle cx='125' cy='46' r='13' stroke='${mid}' stroke-width='1' stroke-dasharray='3 2.5' stroke-opacity='0.65'/>
          <circle cx='78' cy='47' r='3.2' fill='${mid}' stroke='${hi}' stroke-width='0.9'/>`
        ),
      };
    case 'ship-planks':
      return {
        size: '160px 72px',
        svg: wrapSvg(
          160,
          72,
          `<defs>
            <filter id='wood' x='0' y='0' width='100%' height='100%'>
              <feTurbulence type='fractalNoise' baseFrequency='0.025 0.34' numOctaves='3' seed='4' result='wg'/>
              <feColorMatrix type='matrix' values='0 0 0 0 0.25  0 0 0 0 0.14  0 0 0 0 0.05  0 0 0 0.42 0' in='wg'/>
            </filter>
            <linearGradient id='p1' x1='0' y1='0' x2='0' y2='1'>
              <stop offset='0%' stop-color='${hiSoft}' stop-opacity='0.34'/>
              <stop offset='50%' stop-color='${mid}' stop-opacity='0.22'/>
              <stop offset='100%' stop-color='${sh}' stop-opacity='0.38'/>
            </linearGradient>
            <linearGradient id='p2' x1='0' y1='0' x2='0' y2='1'>
              <stop offset='0%' stop-color='${mid}' stop-opacity='0.28'/>
              <stop offset='55%' stop-color='${sh}' stop-opacity='0.24'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.34'/>
            </linearGradient>
            <radialGradient id='nail' cx='35%' cy='32%' r='65%'>
              <stop offset='0%' stop-color='#FFFFFF' stop-opacity='0.92'/>
              <stop offset='45%' stop-color='${hiSoft}' stop-opacity='0.95'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.95'/>
            </radialGradient>
          </defs>
          <rect x='0' y='0' width='160' height='24' fill='url(#p1)'/>
          <rect x='0' y='24' width='160' height='24' fill='url(#p2)'/>
          <rect x='0' y='48' width='160' height='24' fill='url(#p1)'/>
          <rect width='160' height='72' filter='url(#wood)'/>
          <path d='M0 1.2 H160 M0 25.2 H160 M0 49.2 H160' stroke='#FFFFFF' stroke-width='0.9' stroke-opacity='0.28'/>
          <path d='M0 0 H160 M0 24 H160 M0 48 H160 M0 71.5 H160' stroke='${deep}' stroke-width='1.7' stroke-opacity='0.82'/>
          <path d='M54 0 V24 M118 24 V48 M28 48 V72' stroke='${deep}' stroke-width='1.6' stroke-opacity='0.78'/>
          <path d='M55.2 0 V24 M119.2 24 V48 M29.2 48 V72' stroke='#FFFFFF' stroke-width='0.75' stroke-opacity='0.25'/>
          <path d='M8 12 Q28 7 46 13 M68 10 Q106 16 148 9 M14 35 Q62 29 108 37 M128 34 Q145 31 157 36 M40 59 Q88 53 144 61' stroke='${sh}' stroke-width='0.85' stroke-opacity='0.45' stroke-linecap='round'/>
          <circle cx='49' cy='6.5' r='2.1' fill='${deep}' fill-opacity='0.5'/><circle cx='49' cy='6' r='1.7' fill='url(#nail)'/>
          <circle cx='49' cy='18.5' r='2.1' fill='${deep}' fill-opacity='0.5'/><circle cx='49' cy='18' r='1.7' fill='url(#nail)'/>
          <circle cx='113' cy='30.5' r='2.1' fill='${deep}' fill-opacity='0.5'/><circle cx='113' cy='30' r='1.7' fill='url(#nail)'/>
          <circle cx='113' cy='42.5' r='2.1' fill='${deep}' fill-opacity='0.5'/><circle cx='113' cy='42' r='1.7' fill='url(#nail)'/>
          <circle cx='23' cy='54.5' r='2.1' fill='${deep}' fill-opacity='0.5'/><circle cx='23' cy='54' r='1.7' fill='url(#nail)'/>
          <circle cx='23' cy='66.5' r='2.1' fill='${deep}' fill-opacity='0.5'/><circle cx='23' cy='66' r='1.7' fill='url(#nail)'/>`
        ),
      };
    case 'ocean-waves':
      return {
        size: '120px 56px',
        svg: wrapSvg(
          120,
          56,
          `<defs>
            <linearGradient id='sea1' x1='0' y1='0' x2='0' y2='1'>
              <stop offset='0%' stop-color='#FFFFFF' stop-opacity='0.42'/>
              <stop offset='25%' stop-color='${hiSoft}' stop-opacity='0.45'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.12'/>
            </linearGradient>
            <linearGradient id='sea2' x1='0' y1='0' x2='0' y2='1'>
              <stop offset='0%' stop-color='${hi}' stop-opacity='0.5'/>
              <stop offset='35%' stop-color='${mid}' stop-opacity='0.36'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.06'/>
            </linearGradient>
          </defs>
          <path d='M0 14 Q15 3 30 14 T60 14 T90 14 T120 14 V34 H0 Z' fill='url(#sea2)'/>
          <path d='M0 14 Q15 3 30 14 T60 14 T90 14 T120 14' stroke='#FFFFFF' stroke-width='1.5' stroke-opacity='0.55' stroke-linecap='round'/>
          <path d='M-15 30 Q0 18 15 30 T45 30 T75 30 T105 30 T135 30 V50 H-15 Z' fill='url(#sea1)'/>
          <path d='M-15 30 Q0 18 15 30 T45 30 T75 30 T105 30 T135 30' stroke='${sh}' stroke-width='1.35' stroke-opacity='0.7' stroke-linecap='round'/>
          <path d='M0 46 Q15 35 30 46 T60 46 T90 46 T120 46 V56 H0 Z' fill='url(#sea2)'/>
          <path d='M0 46 Q15 35 30 46 T60 46 T90 46 T120 46' stroke='#FFFFFF' stroke-width='1.35' stroke-opacity='0.5' stroke-linecap='round'/>
          <path d='M10 21 Q22 18 34 22 M68 38 Q82 35 94 39' stroke='#FFFFFF' stroke-width='1' stroke-opacity='0.45' stroke-linecap='round'/>`
        ),
      };
    case 'compass-rose':
      return {
        size: '108px 108px',
        svg: wrapSvg(
          108,
          108,
          `<defs>
            <radialGradient id='brass' cx='36%' cy='32%' r='70%'>
              <stop offset='0%' stop-color='#FFFFFF' stop-opacity='0.4'/>
              <stop offset='45%' stop-color='${mid}' stop-opacity='0.26'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.42'/>
            </radialGradient>
            <radialGradient id='hub' cx='35%' cy='30%' r='70%'>
              <stop offset='0%' stop-color='#FFFFFF'/>
              <stop offset='45%' stop-color='${hiSoft}'/>
              <stop offset='100%' stop-color='${deep}'/>
            </radialGradient>
          </defs>
          <path d='M54 0 V108 M0 54 H108 M0 0 L108 108 M108 0 L0 108' stroke='${mid}' stroke-width='0.65' stroke-opacity='0.34' stroke-dasharray='3 4'/>
          <circle cx='54' cy='54' r='31' fill='url(#brass)' stroke='${deep}' stroke-width='1.3' stroke-opacity='0.68'/>
          <circle cx='54' cy='54' r='29.8' stroke='#FFFFFF' stroke-width='0.8' stroke-opacity='0.45'/>
          <circle cx='54' cy='54' r='22' stroke='${sh}' stroke-width='1.1' stroke-dasharray='2 2.5' stroke-opacity='0.7'/>
          <polygon points='34,34 54,48 54,54' fill='${hi}' fill-opacity='0.85'/><polygon points='34,34 48,54 54,54' fill='${sh}' fill-opacity='0.78'/>
          <polygon points='74,34 54,48 54,54' fill='${sh}' fill-opacity='0.78'/><polygon points='74,34 60,54 54,54' fill='${hi}' fill-opacity='0.85'/>
          <polygon points='74,74 60,54 54,54' fill='${deep}' fill-opacity='0.8'/><polygon points='74,74 54,60 54,54' fill='${mid}' fill-opacity='0.85'/>
          <polygon points='34,74 48,54 54,54' fill='${mid}' fill-opacity='0.85'/><polygon points='34,74 54,60 54,54' fill='${deep}' fill-opacity='0.8'/>
          <polygon points='54,14 60,48 54,54' fill='${hi}'/><polygon points='54,14 48,48 54,54' fill='${deep}'/>
          <polygon points='94,54 60,48 54,54' fill='${sh}'/><polygon points='94,54 60,60 54,54' fill='${hi}'/>
          <polygon points='54,94 60,60 54,54' fill='${deep}'/><polygon points='54,94 48,60 54,54' fill='${mid}'/>
          <polygon points='14,54 48,48 54,54' fill='${hi}'/><polygon points='14,54 48,60 54,54' fill='${sh}'/>
          <circle cx='54' cy='54' r='4.5' fill='url(#hub)' stroke='${deep}' stroke-width='0.9'/>`
        ),
      };
    case 'skull-doubloons':
      return {
        size: '120px 80px',
        svg: wrapSvg(
          120,
          80,
          `<defs>
            <radialGradient id='coin' cx='32%' cy='28%' r='72%'>
              <stop offset='0%' stop-color='#FFFFFF' stop-opacity='0.88'/>
              <stop offset='32%' stop-color='${hiSoft}' stop-opacity='0.88'/>
              <stop offset='72%' stop-color='${mid}' stop-opacity='0.88'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.95'/>
            </radialGradient>
            <linearGradient id='bone' x1='0' y1='0' x2='1' y2='1'>
              <stop offset='0%' stop-color='#FFFFFF' stop-opacity='0.88'/>
              <stop offset='55%' stop-color='${hiSoft}' stop-opacity='0.85'/>
              <stop offset='100%' stop-color='${sh}' stop-opacity='0.9'/>
            </linearGradient>
          </defs>
          <path d='M16 48 L46 37 M16 37 L46 48' stroke='${deep}' stroke-width='3.2' stroke-opacity='0.45' stroke-linecap='round'/>
          <path d='M16 47 L46 36 M16 36 L46 47' stroke='url(#bone)' stroke-width='2.4' stroke-linecap='round'/>
          <path d='M21 25 C21 15 41 15 41 25 C41 30 37.5 32.5 36.5 35 V40 H25.5 V35 C24.5 32.5 21 30 21 25 Z' fill='${deep}' fill-opacity='0.35' transform='translate(1,1.4)'/>
          <path d='M21 25 C21 15 41 15 41 25 C41 30 37.5 32.5 36.5 35 V40 H25.5 V35 C24.5 32.5 21 30 21 25 Z' fill='url(#bone)' stroke='${deep}' stroke-width='1.1'/>
          <circle cx='26.8' cy='25.5' r='2.3' fill='${deep}'/>
          <circle cx='35.2' cy='25.5' r='2.3' fill='${deep}'/>
          <path d='M31 29 L29.8 32 H32.2 Z M28 40 V36.5 M31 40 V36.5 M34 40 V36.5' stroke='${deep}' stroke-width='1.1' stroke-linecap='round'/>
          <circle cx='89.5' cy='51.5' r='15.5' fill='${deep}' fill-opacity='0.35'/>
          <circle cx='88' cy='50' r='15.5' fill='url(#coin)' stroke='${deep}' stroke-width='1.35'/>
          <circle cx='88' cy='50' r='12' stroke='${deep}' stroke-width='1' stroke-dasharray='1.8 1.8' stroke-opacity='0.72'/>
          <circle cx='88' cy='50' r='11.2' stroke='#FFFFFF' stroke-width='0.6' stroke-opacity='0.5'/>
          <path d='M88 42 L93 50 L88 58 L83 50 Z' fill='${deep}' fill-opacity='0.6' stroke='#FFFFFF' stroke-width='0.65' stroke-opacity='0.55'/>
          <circle cx='66' cy='22' r='4.2' fill='url(#coin)' stroke='${deep}' stroke-width='0.8'/>`
        ),
      };
    case 'gold-anchor':
      return {
        size: '124px 80px',
        svg: wrapSvg(
          124,
          80,
          `<defs>
            <linearGradient id='metal' x1='0' y1='0' x2='1' y2='1'>
              <stop offset='0%' stop-color='#FFFFFF' stop-opacity='0.9'/>
              <stop offset='40%' stop-color='${hiSoft}'/>
              <stop offset='100%' stop-color='${deep}'/>
            </linearGradient>
          </defs>
          <g transform='translate(1.2,1.5)' opacity='0.35'>
            <circle cx='30' cy='18' r='4' stroke='${deep}' stroke-width='2.2'/>
            <path d='M30 22 V52 M21 29 H39 M16 41 C16 50 22 55 30 55 C38 55 44 50 44 41' stroke='${deep}' stroke-width='2.4' stroke-linecap='round'/>
          </g>
          <circle cx='30' cy='18' r='4' stroke='url(#metal)' stroke-width='2.1'/>
          <path d='M30 22 V52 M21 29 H39 M16 41 C16 50 22 55 30 55 C38 55 44 50 44 41' stroke='url(#metal)' stroke-width='2.3' stroke-linecap='round'/>
          <path d='M13.5 43 L16 38 L20.5 41.5 M46.5 43 L44 38 L39.5 41.5' stroke='${deep}' stroke-width='1.8' fill='${hiSoft}' stroke-linecap='round' stroke-linejoin='round'/>
          <g transform='translate(1.2,1.5)' opacity='0.35'>
            <circle cx='90' cy='46' r='12.5' stroke='${deep}' stroke-width='2.5'/>
            <path d='M90 29 V63 M73 46 H107 M78 34 L102 58 M102 34 L78 58' stroke='${deep}' stroke-width='1.8'/>
          </g>
          <path d='M90 29 V63 M73 46 H107 M78 34 L102 58 M102 34 L78 58' stroke='url(#metal)' stroke-width='1.9' stroke-linecap='round'/>
          <circle cx='90' cy='46' r='12.5' stroke='url(#metal)' stroke-width='2.6'/>
          <circle cx='90' cy='46' r='4' fill='url(#metal)' stroke='${deep}' stroke-width='1'/>`
        ),
      };
    case 'rope-net':
      return {
        size: '48px 48px',
        svg: wrapSvg(
          48,
          48,
          `<defs>
            <filter id='hemp' x='-10%' y='-10%' width='120%' height='120%'>
              <feTurbulence type='fractalNoise' baseFrequency='0.55' numOctaves='2' seed='15' result='hp'/>
              <feColorMatrix type='matrix' values='0 0 0 0 0.48  0 0 0 0 0.36  0 0 0 0 0.22  0 0 0 0.28 0' in='hp' result='grain'/>
              <feMerge>
                <feMergeNode in='SourceGraphic'/>
                <feMergeNode in='grain'/>
              </feMerge>
            </filter>
            <filter id='rsh' x='-20%' y='-20%' width='140%' height='140%'>
              <feGaussianBlur stdDeviation='1.1'/>
            </filter>
            <linearGradient id='rpA' x1='0' y1='0' x2='1' y2='1'>
              <stop offset='0%' stop-color='${hi}'/>
              <stop offset='45%' stop-color='${mid}'/>
              <stop offset='100%' stop-color='${deep}'/>
            </linearGradient>
            <linearGradient id='rpB' x1='1' y1='0' x2='0' y2='1'>
              <stop offset='0%' stop-color='${hi}'/>
              <stop offset='45%' stop-color='${mid}'/>
              <stop offset='100%' stop-color='${deep}'/>
            </linearGradient>
            <radialGradient id='knot' cx='35%' cy='30%' r='70%'>
              <stop offset='0%' stop-color='#FFFFFF' stop-opacity='0.9'/>
              <stop offset='45%' stop-color='${hiSoft}'/>
              <stop offset='100%' stop-color='${deep}'/>
            </radialGradient>
          </defs>
          <path d='M0 2.5 L48 50.5 M48 2.5 L0 50.5' stroke='${deep}' stroke-width='5.8' stroke-opacity='0.24' filter='url(#rsh)'/>
          <g filter='url(#hemp)'>
            <path d='M0 0 L48 48' stroke='url(#rpB)' stroke-width='4.4'/>
            <path d='M0 0 L48 48' stroke='${deep}' stroke-width='4.4' stroke-dasharray='2.5 3.5' stroke-opacity='0.48'/>
            <path d='M0 0 L48 48' stroke='#FFFFFF' stroke-width='1.15' stroke-dasharray='2.5 3.5' stroke-dashoffset='1.5' stroke-opacity='0.46'/>
            <path d='M48 0 L0 48' stroke='url(#rpA)' stroke-width='4.4'/>
            <path d='M48 0 L0 48' stroke='${deep}' stroke-width='4.4' stroke-dasharray='2.5 3.5' stroke-opacity='0.48'/>
            <path d='M48 0 L0 48' stroke='#FFFFFF' stroke-width='1.15' stroke-dasharray='2.5 3.5' stroke-dashoffset='1.5' stroke-opacity='0.46'/>
          </g>
          <circle cx='24.4' cy='25.4' r='5.6' fill='${deep}' fill-opacity='0.32' filter='url(#rsh)'/>
          <circle cx='24' cy='24' r='4.9' fill='url(#knot)' stroke='${deep}' stroke-width='0.9'/>
          <circle cx='0' cy='0' r='4.6' fill='url(#knot)' stroke='${deep}' stroke-width='0.9'/>
          <circle cx='48' cy='0' r='4.6' fill='url(#knot)' stroke='${deep}' stroke-width='0.9'/>
          <circle cx='0' cy='48' r='4.6' fill='url(#knot)' stroke='${deep}' stroke-width='0.9'/>
          <circle cx='48' cy='48' r='4.6' fill='url(#knot)' stroke='${deep}' stroke-width='0.9'/>`
        ),
      };
    case 'corsair-stripes':
      return {
        size: '48px 48px',
        svg: wrapSvg(
          48,
          48,
          `<defs>
            <filter id='canvas' x='0' y='0' width='100%' height='100%'>
              <feTurbulence type='fractalNoise' baseFrequency='0.42 0.48' numOctaves='3' seed='7' result='cv'/>
              <feColorMatrix type='matrix' values='0 0 0 0 0.22  0 0 0 0 0.26  0 0 0 0 0.30  0 0 0 0.28 0' in='cv'/>
            </filter>
            <linearGradient id='sail' x1='0' y1='0' x2='1' y2='1'>
              <stop offset='0%' stop-color='${hiSoft}' stop-opacity='0.46'/>
              <stop offset='50%' stop-color='${mid}' stop-opacity='0.54'/>
              <stop offset='100%' stop-color='${sh}' stop-opacity='0.46'/>
            </linearGradient>
          </defs>
          <path d='M-12 36 L36 -12 L48 0 L0 48 Z M12 60 L60 12 L48 0 L0 48 Z' fill='url(#sail)'/>
          <rect width='48' height='48' filter='url(#canvas)'/>
          <path d='M0 12 H48 M0 36 H48' stroke='#FFFFFF' stroke-width='0.45' stroke-opacity='0.22'/>
          <path d='M12 0 V48 M36 0 V48' stroke='${deep}' stroke-width='0.4' stroke-opacity='0.14'/>
          <path d='M-12 36 L36 -12 M0 48 L48 0' stroke='#FFFFFF' stroke-width='1.1' stroke-opacity='0.4'/>
          <path d='M-9 39 L39 -9 M3 51 L51 3' stroke='${deep}' stroke-width='1.15' stroke-dasharray='3.5 2.5' stroke-opacity='0.74'/>`
        ),
      };

    // ======================== GEOMÉTRICAS MODERNAS (13) ========================
    case 'micro-dots':
      return {
        size: '18px 18px',
        svg: wrapSvg(
          18,
          18,
          `<defs>
            <linearGradient id='hole' x1='0' y1='0' x2='0' y2='1'>
              <stop offset='0%' stop-color='${deep}'/>
              <stop offset='65%' stop-color='${mid}'/>
              <stop offset='100%' stop-color='${hi}'/>
            </linearGradient>
          </defs>
          <circle cx='4.5' cy='5.2' r='1.8' fill='#FFFFFF' fill-opacity='0.52'/>
          <circle cx='4.5' cy='4.5' r='1.75' fill='url(#hole)'/>
          <circle cx='13.5' cy='14.2' r='1.8' fill='#FFFFFF' fill-opacity='0.52'/>
          <circle cx='13.5' cy='13.5' r='1.75' fill='url(#hole)'/>`
        ),
      };
    case 'fine-grid':
      return {
        size: '24px 24px',
        svg: wrapSvg(
          24,
          24,
          `<path d='M24 0.9 H0.9 V24' stroke='#FFFFFF' stroke-width='0.9' stroke-opacity='0.48'/>
          <path d='M24 0 H0 V24' stroke='${deep}' stroke-width='0.95' stroke-opacity='0.72'/>
          <circle cx='0' cy='0' r='1.7' fill='${hi}' stroke='${deep}' stroke-width='0.65'/>`
        ),
      };
    case 'isometric-grid':
      return {
        size: '44px 26px',
        svg: wrapSvg(
          44,
          26,
          `<polygon points='22,0 44,13 22,26 0,13' fill='${hi}' fill-opacity='0.42'/>
          <polygon points='0,13 22,26 22,39 0,26' fill='${mid}' fill-opacity='0.52'/>
          <polygon points='44,13 22,26 22,39 44,26' fill='${deep}' fill-opacity='0.64'/>
          <polygon points='0,0 22,0 0,13' fill='${deep}' fill-opacity='0.56'/>
          <polygon points='44,0 22,0 44,13' fill='${mid}' fill-opacity='0.46'/>
          <path d='M0 13 L22 0 L44 13 L22 26 Z M22 26 V39' stroke='#FFFFFF' stroke-width='0.8' stroke-opacity='0.45'/>
          <path d='M0 13 L22 26 L44 13' stroke='${deep}' stroke-width='0.75' stroke-opacity='0.55'/>`
        ),
      };
    case 'hex-mesh':
      return {
        size: '48px 42px',
        svg: wrapSvg(
          48,
          42,
          `<defs>
            <radialGradient id='hcell' cx='38%' cy='34%' r='70%'>
              <stop offset='0%' stop-color='${deep}' stop-opacity='0.45'/>
              <stop offset='75%' stop-color='${mid}' stop-opacity='0.18'/>
              <stop offset='100%' stop-color='#FFFFFF' stop-opacity='0.36'/>
            </radialGradient>
          </defs>
          <path d='M12 1 L23 7.5 V20.5 L12 27 L1 20.5 V7.5 Z' fill='url(#hcell)' stroke='${deep}' stroke-width='1.15' stroke-opacity='0.72'/>
          <path d='M2 8 L12 2 L22 8' stroke='#FFFFFF' stroke-width='0.85' stroke-opacity='0.5'/>
          <path d='M36 22 L47 28.5 V41.5 M24 21 L36 28 M24 7 L36 0 L48 7' fill='url(#hcell)' stroke='${deep}' stroke-width='1.1' stroke-opacity='0.65'/>
          <path d='M0 42 L12 35 L24 42' stroke='#FFFFFF' stroke-width='0.8' stroke-opacity='0.4'/>`
        ),
      };
    case 'diamond-lattice':
      return {
        size: '40px 60px',
        svg: wrapSvg(
          40,
          60,
          `<defs>
            <linearGradient id='qlt' x1='0' y1='0' x2='1' y2='1'>
              <stop offset='0%' stop-color='#FFFFFF' stop-opacity='0.44'/>
              <stop offset='50%' stop-color='${mid}' stop-opacity='0.14'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.42'/>
            </linearGradient>
            <radialGradient id='btn' cx='35%' cy='30%' r='70%'>
              <stop offset='0%' stop-color='#FFFFFF'/>
              <stop offset='100%' stop-color='${deep}'/>
            </radialGradient>
          </defs>
          <polygon points='20,0 40,30 20,60 0,30' fill='url(#qlt)'/>
          <path d='M20 0 L40 30 L20 60 L0 30 Z' stroke='${deep}' stroke-width='1.2' stroke-opacity='0.7'/>
          <path d='M20 1.4 L38.5 30 M20 1.4 L1.5 30' stroke='#FFFFFF' stroke-width='0.9' stroke-opacity='0.48'/>
          <circle cx='20' cy='30' r='2.4' fill='url(#btn)' stroke='${deep}' stroke-width='0.6'/>`
        ),
      };
    case 'bauhaus-arcs':
      return {
        size: '56px 56px',
        svg: wrapSvg(
          56,
          56,
          `<defs>
            <linearGradient id='bh1' x1='0' y1='0' x2='1' y2='1'>
              <stop offset='0%' stop-color='${hi}' stop-opacity='0.65'/>
              <stop offset='100%' stop-color='${mid}' stop-opacity='0.35'/>
            </linearGradient>
            <linearGradient id='bh2' x1='0' y1='0' x2='1' y2='1'>
              <stop offset='0%' stop-color='${mid}' stop-opacity='0.48'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.58'/>
            </linearGradient>
          </defs>
          <path d='M0 0 H28 A28 28 0 0 1 0 28 Z' fill='url(#bh1)' stroke='${deep}' stroke-width='0.8' stroke-opacity='0.5'/>
          <path d='M28 56 H56 V28 A28 28 0 0 0 28 56 Z' fill='url(#bh2)' stroke='#FFFFFF' stroke-width='0.8' stroke-opacity='0.45'/>
          <path d='M0 28 A28 28 0 0 0 28 56' stroke='${deep}' stroke-width='1.4' stroke-opacity='0.45'/>
          <circle cx='29' cy='29' r='8' fill='${deep}' fill-opacity='0.28'/>
          <circle cx='28' cy='28' r='8' fill='url(#bh1)' stroke='${deep}' stroke-width='1'/>`
        ),
      };
    case 'chevron-sleek':
      return {
        size: '40px 28px',
        svg: wrapSvg(
          40,
          28,
          `<polygon points='0,18 20,2 20,16 0,32' fill='${hi}' fill-opacity='0.5'/>
          <polygon points='20,2 40,18 40,32 20,16' fill='${sh}' fill-opacity='0.55'/>
          <polygon points='0,4 20,-12 20,2 0,18' fill='${mid}' fill-opacity='0.25'/>
          <polygon points='20,-12 40,4 40,18 20,2' fill='${deep}' fill-opacity='0.32'/>
          <path d='M0 18 L20 2 L40 18' stroke='#FFFFFF' stroke-width='1.1' stroke-opacity='0.55'/>
          <path d='M0 18 L20 2 L40 18' stroke='${deep}' stroke-width='0.9' stroke-opacity='0.35' transform='translate(0,1.2)'/>`
        ),
      };
    case 'prism-facets':
      return {
        size: '64px 56px',
        svg: wrapSvg(
          64,
          56,
          `<defs>
            <linearGradient id='f1' x1='0' y1='0' x2='1' y2='1'>
              <stop offset='0%' stop-color='#FFFFFF' stop-opacity='0.65'/>
              <stop offset='100%' stop-color='${hiSoft}' stop-opacity='0.45'/>
            </linearGradient>
            <linearGradient id='f2' x1='0' y1='0' x2='0' y2='1'>
              <stop offset='0%' stop-color='${mid}' stop-opacity='0.45'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.65'/>
            </linearGradient>
          </defs>
          <polygon points='0,28 20,0 32,28' fill='url(#f1)'/>
          <polygon points='20,0 48,14 32,28' fill='${hi}' fill-opacity='0.52'/>
          <polygon points='48,14 64,28 32,28' fill='${mid}' fill-opacity='0.42'/>
          <polygon points='32,28 64,28 44,56' fill='url(#f2)'/>
          <polygon points='32,28 44,56 16,42' fill='${sh}' fill-opacity='0.55'/>
          <polygon points='0,28 32,28 16,42' fill='${mid}' fill-opacity='0.34'/>
          <path d='M0 28 L20 0 L48 14 L64 28 L44 56 L16 42 Z M20 0 L32 28 L64 28 M32 28 L16 42 M48 14 L32 28 L44 56' stroke='#FFFFFF' stroke-width='0.85' stroke-opacity='0.55'/>`
        ),
      };

    // ======================== ARQUITECTÓNICAS Y MATERIALES (13) ========================
    case 'fluted-glass':
      return {
        size: '16px 40px',
        svg: wrapSvg(
          16,
          40,
          `<defs>
            <linearGradient id='fg' x1='0' y1='0' x2='1' y2='0'>
              <stop offset='0%' stop-color='${deep}' stop-opacity='0.62'/>
              <stop offset='14%' stop-color='#FFFFFF' stop-opacity='0.72'/>
              <stop offset='34%' stop-color='${hi}' stop-opacity='0.36'/>
              <stop offset='66%' stop-color='${mid}' stop-opacity='0.18'/>
              <stop offset='88%' stop-color='${sh}' stop-opacity='0.48'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.62'/>
            </linearGradient>
          </defs>
          <rect x='0' y='0' width='16' height='40' fill='url(#fg)'/>
          <path d='M2.2 0 V40' stroke='#FFFFFF' stroke-width='0.9' stroke-opacity='0.55'/>`
        ),
      };
    case 'herringbone':
      return {
        size: '48px 48px',
        svg: wrapSvg(
          48,
          48,
          `<defs>
            <linearGradient id='hbL' x1='0' y1='0' x2='1' y2='1'>
              <stop offset='0%' stop-color='${hiSoft}' stop-opacity='0.46'/>
              <stop offset='50%' stop-color='${mid}' stop-opacity='0.32'/>
              <stop offset='100%' stop-color='${sh}' stop-opacity='0.42'/>
            </linearGradient>
            <linearGradient id='hbR' x1='1' y1='0' x2='0' y2='1'>
              <stop offset='0%' stop-color='${mid}' stop-opacity='0.38'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.48'/>
            </linearGradient>
          </defs>
          <polygon points='0,12 12,0 12,12 0,24' fill='url(#hbL)'/>
          <polygon points='12,0 24,12 24,24 12,12' fill='url(#hbR)'/>
          <polygon points='24,12 36,0 36,12 24,24' fill='url(#hbL)'/>
          <polygon points='36,0 48,12 48,24 36,12' fill='url(#hbR)'/>
          <polygon points='0,24 12,12 12,24 0,36' fill='url(#hbL)'/>
          <polygon points='12,12 24,24 24,36 12,24' fill='url(#hbR)'/>
          <polygon points='24,24 36,12 36,24 24,36' fill='url(#hbL)'/>
          <polygon points='36,12 48,24 48,36 36,24' fill='url(#hbR)'/>
          <polygon points='0,36 12,24 12,36 0,48' fill='url(#hbL)'/>
          <polygon points='12,24 24,36 24,48 12,36' fill='url(#hbR)'/>
          <polygon points='24,36 36,24 36,36 24,48' fill='url(#hbL)'/>
          <polygon points='36,24 48,36 48,48 36,36' fill='url(#hbR)'/>
          <path d='M0 12 L12 0 L24 12 L36 0 L48 12 M0 24 L12 12 L24 24 L36 12 L48 24 M0 36 L12 24 L24 36 L36 24 L48 36 M0 48 L12 36 L24 48 L36 36 L48 48' stroke='${deep}' stroke-width='1.1' stroke-opacity='0.7'/>
          <path d='M12 0 V48 M24 0 V48 M36 0 V48 M0 0 V48' stroke='${deep}' stroke-width='1' stroke-opacity='0.6'/>`
        ),
      };
    case 'terrazzo-chips':
      return {
        size: '104px 88px',
        svg: wrapSvg(
          104,
          88,
          `<defs>
            <filter id='tz' x='0' y='0' width='100%' height='100%'>
              <feTurbulence type='fractalNoise' baseFrequency='0.55' numOctaves='2' seed='3' result='tzN'/>
              <feColorMatrix type='matrix' values='0 0 0 0 0.25  0 0 0 0 0.25  0 0 0 0 0.28  0 0 0 0.16 0' in='tzN'/>
            </filter>
          </defs>
          <rect width='104' height='88' filter='url(#tz)'/>
          <polygon points='12,12 26,7 30,21 15,25' fill='${deep}' fill-opacity='0.72' stroke='#FFFFFF' stroke-width='0.65' stroke-opacity='0.5'/>
          <polygon points='62,12 77,19 70,32 56,23' fill='${hiSoft}' fill-opacity='0.78' stroke='${deep}' stroke-width='0.8' stroke-opacity='0.45'/>
          <polygon points='38,44 52,38 56,53 41,56' fill='${mid}' fill-opacity='0.68' stroke='#FFFFFF' stroke-width='0.6' stroke-opacity='0.45'/>
          <polygon points='82,54 96,47 98,64 84,67' fill='${deep}' fill-opacity='0.75'/>
          <polygon points='8,58 23,53 19,70 7,67' fill='${hi}' fill-opacity='0.75' stroke='${sh}' stroke-width='0.8' stroke-opacity='0.5'/>
          <polygon points='46,10 55,6 54,17 44,18' fill='${sh}' fill-opacity='0.55'/>
          <polygon points='58,66 72,62 74,77 61,79' fill='${mid}' fill-opacity='0.55' stroke='#FFFFFF' stroke-width='0.6' stroke-opacity='0.4'/>
          <circle cx='34' cy='28' r='2.4' fill='${deep}' fill-opacity='0.65'/>
          <circle cx='85' cy='31' r='2.1' fill='${hiSoft}' fill-opacity='0.8' stroke='${sh}' stroke-width='0.6'/>
          <circle cx='30' cy='76' r='2.3' fill='${sh}' fill-opacity='0.6'/>`
        ),
      };
    case 'travertine-grain':
      return {
        size: '150px 64px',
        svg: wrapSvg(
          150,
          64,
          `<defs>
            <filter id='trav' x='0' y='0' width='100%' height='100%'>
              <feTurbulence type='fractalNoise' baseFrequency='0.015 0.24' numOctaves='3' seed='9' result='tr'/>
              <feColorMatrix type='matrix' values='0 0 0 0 0.45  0 0 0 0 0.41  0 0 0 0 0.36  0 0 0 0.34 0' in='tr'/>
            </filter>
            <linearGradient id='tband' x1='0' y1='0' x2='0' y2='1'>
              <stop offset='0%' stop-color='${hi}' stop-opacity='0.24'/>
              <stop offset='35%' stop-color='${mid}' stop-opacity='0.14'/>
              <stop offset='68%' stop-color='${sh}' stop-opacity='0.28'/>
              <stop offset='100%' stop-color='${hiSoft}' stop-opacity='0.18'/>
            </linearGradient>
          </defs>
          <rect width='150' height='64' fill='url(#tband)'/>
          <rect width='150' height='64' filter='url(#trav)'/>
          <path d='M0 12 H52 M62 12 H132 M10 26 H86 M98 26 H150 M0 42 H38 M48 42 H112 M122 42 H150 M22 55 H120' stroke='${deep}' stroke-width='1.4' stroke-opacity='0.58' stroke-linecap='round'/>
          <path d='M10 13.2 H48 M12 27.2 H82 M50 43.2 H108' stroke='#FFFFFF' stroke-width='0.8' stroke-opacity='0.42' stroke-linecap='round'/>`
        ),
      };
    case 'brushed-metal':
      return {
        size: '140px 44px',
        svg: wrapSvg(
          140,
          44,
          `<defs>
            <filter id='brush' x='0' y='0' width='100%' height='100%'>
              <feTurbulence type='fractalNoise' baseFrequency='0.008 0.72' numOctaves='2' seed='5' result='br'/>
              <feColorMatrix type='matrix' values='0 0 0 0 0.22  0 0 0 0 0.26  0 0 0 0 0.32  0 0 0 0.38 0' in='br'/>
            </filter>
            <linearGradient id='sheen' x1='0' y1='0' x2='1' y2='0.25'>
              <stop offset='0%' stop-color='${sh}' stop-opacity='0.25'/>
              <stop offset='32%' stop-color='#FFFFFF' stop-opacity='0.55'/>
              <stop offset='54%' stop-color='${mid}' stop-opacity='0.2'/>
              <stop offset='82%' stop-color='#FFFFFF' stop-opacity='0.45'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.3'/>
            </linearGradient>
          </defs>
          <rect width='140' height='44' fill='url(#sheen)'/>
          <rect width='140' height='44' filter='url(#brush)'/>
          <path d='M0 7 H64 M78 7 H140 M18 16 H108 M0 25 H46 M60 25 H128 M24 35 H96' stroke='#FFFFFF' stroke-width='0.7' stroke-opacity='0.48'/>`
        ),
      };
    case 'subway-offset':
      return {
        size: '64px 32px',
        svg: wrapSvg(
          64,
          32,
          `<defs>
            <linearGradient id='tile' x1='0' y1='0' x2='0' y2='1'>
              <stop offset='0%' stop-color='#FFFFFF' stop-opacity='0.62'/>
              <stop offset='20%' stop-color='${hi}' stop-opacity='0.26'/>
              <stop offset='82%' stop-color='${mid}' stop-opacity='0.28'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.46'/>
            </linearGradient>
          </defs>
          <rect x='0' y='0' width='32' height='16' fill='url(#tile)'/>
          <rect x='32' y='0' width='32' height='16' fill='url(#tile)'/>
          <rect x='-16' y='16' width='32' height='16' fill='url(#tile)'/>
          <rect x='16' y='16' width='32' height='16' fill='url(#tile)'/>
          <rect x='48' y='16' width='32' height='16' fill='url(#tile)'/>
          <path d='M0 16 H64 M0 31.5 H64 M32 0 V16 M16 16 V32 M48 16 V32' stroke='${deep}' stroke-width='1.5' stroke-opacity='0.78'/>
          <path d='M0 1 H64 M0 17 H64' stroke='#FFFFFF' stroke-width='0.9' stroke-opacity='0.55'/>`
        ),
      };
    case 'cane-rattan':
      return {
        size: '40px 40px',
        svg: wrapSvg(
          40,
          40,
          `<defs>
            <linearGradient id='cnH' x1='0' y1='0' x2='0' y2='1'>
              <stop offset='0%' stop-color='#FFFFFF' stop-opacity='0.65'/>
              <stop offset='45%' stop-color='${hiSoft}' stop-opacity='0.75'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.82'/>
            </linearGradient>
            <linearGradient id='cnV' x1='0' y1='0' x2='1' y2='0'>
              <stop offset='0%' stop-color='#FFFFFF' stop-opacity='0.65'/>
              <stop offset='45%' stop-color='${mid}' stop-opacity='0.75'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.82'/>
            </linearGradient>
          </defs>
          <path d='M0 10 H40 M0 30 H40' stroke='url(#cnH)' stroke-width='3'/>
          <path d='M10 0 V40 M30 0 V40' stroke='url(#cnV)' stroke-width='3'/>
          <path d='M0 20 L20 0 L40 20 L20 40 Z' stroke='${deep}' stroke-width='2.6' stroke-opacity='0.35' transform='translate(0.7,0.8)'/>
          <path d='M0 20 L20 0 L40 20 L20 40 Z' stroke='${hiSoft}' stroke-width='2.2'/>
          <circle cx='20' cy='20' r='2.8' fill='${deep}' fill-opacity='0.38'/>`
        ),
      };
    case 'shoji-lattice':
      return {
        size: '64px 48px',
        svg: wrapSvg(
          64,
          48,
          `<defs>
            <filter id='washi' x='0' y='0' width='100%' height='100%'>
              <feTurbulence type='fractalNoise' baseFrequency='0.18' numOctaves='2' seed='12' result='ws'/>
              <feColorMatrix type='matrix' values='0 0 0 0 0.88  0 0 0 0 0.86  0 0 0 0 0.80  0 0 0 0.25 0' in='ws'/>
            </filter>
          </defs>
          <rect width='64' height='48' filter='url(#washi)'/>
          <path d='M21 0 V48 M43 0 V48 M0 16 H64 M0 32 H64' stroke='${deep}' stroke-width='2.4' stroke-opacity='0.28' transform='translate(1,1.1)'/>
          <path d='M21 0 V48 M43 0 V48 M0 16 H64 M0 32 H64' stroke='${sh}' stroke-width='1.8' stroke-opacity='0.78'/>
          <rect x='0.75' y='0.75' width='62.5' height='46.5' stroke='${deep}' stroke-width='1.8' stroke-opacity='0.82'/>
          <path d='M21.8 0 V48 M43.8 0 V48 M0 16.8 H64 M0 32.8 H64' stroke='#FFFFFF' stroke-width='0.7' stroke-opacity='0.45'/>`
        ),
      };

    // ======================== ORGÁNICAS Y TEXTILES (12) ========================
    case 'fine-linen':
      return {
        size: '20px 20px',
        svg: wrapSvg(
          20,
          20,
          `<defs>
            <filter id='ln' x='0' y='0' width='100%' height='100%'>
              <feTurbulence type='fractalNoise' baseFrequency='0.35' numOctaves='2' seed='2' result='lf'/>
              <feColorMatrix type='matrix' values='0 0 0 0 0.45  0 0 0 0 0.42  0 0 0 0 0.36  0 0 0 0.22 0' in='lf'/>
            </filter>
          </defs>
          <rect width='20' height='20' filter='url(#ln)'/>
          <path d='M0 5 H20 M0 15 H20' stroke='${sh}' stroke-width='1.5' stroke-opacity='0.48' stroke-dasharray='6 2'/>
          <path d='M0 5.9 H20 M0 15.9 H20' stroke='#FFFFFF' stroke-width='0.75' stroke-opacity='0.48' stroke-dasharray='6 2'/>
          <path d='M5 0 V20 M15 0 V20' stroke='${deep}' stroke-width='1.4' stroke-opacity='0.44' stroke-dasharray='5 2'/>
          <path d='M5.9 0 V20 M15.9 0 V20' stroke='#FFFFFF' stroke-width='0.7' stroke-opacity='0.42' stroke-dasharray='5 2'/>`
        ),
      };
    case 'silk-twill':
      return {
        size: '20px 20px',
        svg: wrapSvg(
          20,
          20,
          `<defs>
            <linearGradient id='tw' x1='0' y1='0' x2='1' y2='1'>
              <stop offset='0%' stop-color='${deep}' stop-opacity='0.52'/>
              <stop offset='35%' stop-color='#FFFFFF' stop-opacity='0.65'/>
              <stop offset='70%' stop-color='${mid}' stop-opacity='0.32'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.52'/>
            </linearGradient>
          </defs>
          <rect width='20' height='20' fill='url(#tw)'/>
          <path d='M-5 15 L15 -5 M0 20 L20 0 M5 25 L25 5' stroke='#FFFFFF' stroke-width='1.2' stroke-opacity='0.48'/>
          <path d='M-4 16 L16 -4 M1 21 L21 1 M6 26 L26 6' stroke='${deep}' stroke-width='1' stroke-opacity='0.55'/>`
        ),
      };
    case 'topographic-flow':
      return {
        size: '140px 88px',
        svg: wrapSvg(
          140,
          88,
          `<path d='M0 24 C36 8 62 42 98 24 C122 12 130 22 140 24 V88 H0 Z' fill='${hiSoft}' fill-opacity='0.18'/>
          <path d='M0 44 C34 26 64 60 100 42 C122 30 132 42 140 44 V88 H0 Z' fill='${mid}' fill-opacity='0.18'/>
          <path d='M0 64 C32 46 66 80 102 62 C124 50 132 62 140 64 V88 H0 Z' fill='${deep}' fill-opacity='0.18'/>
          <path d='M0 24 C36 8 62 42 98 24 C122 12 130 22 140 24 M0 44 C34 26 64 60 100 42 C122 30 132 42 140 44 M0 64 C32 46 66 80 102 62 C124 50 132 62 140 64' stroke='#FFFFFF' stroke-width='1.1' stroke-opacity='0.48' transform='translate(0,1)'/>
          <path d='M0 24 C36 8 62 42 98 24 C122 12 130 22 140 24 M0 44 C34 26 64 60 100 42 C122 30 132 42 140 44 M0 64 C32 46 66 80 102 62 C124 50 132 62 140 64' stroke='${deep}' stroke-width='1.2' stroke-opacity='0.75'/>
          <ellipse cx='52' cy='46' rx='18' ry='10' fill='${hi}' fill-opacity='0.24' stroke='${deep}' stroke-width='1'/>`
        ),
      };
    case 'flowing-dunes':
      return {
        size: '132px 56px',
        svg: wrapSvg(
          132,
          56,
          `<defs>
            <filter id='sand' x='0' y='0' width='100%' height='100%'>
              <feTurbulence type='fractalNoise' baseFrequency='0.45' numOctaves='2' seed='6' result='sn'/>
              <feColorMatrix type='matrix' values='0 0 0 0 0.4  0 0 0 0 0.35  0 0 0 0 0.28  0 0 0 0.22 0' in='sn'/>
            </filter>
            <linearGradient id='dune' x1='0' y1='0' x2='0' y2='1'>
              <stop offset='0%' stop-color='#FFFFFF' stop-opacity='0.52'/>
              <stop offset='38%' stop-color='${hiSoft}' stop-opacity='0.34'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.42'/>
            </linearGradient>
          </defs>
          <path d='M0 16 C33 3 66 29 99 16 C115 10 124 14 132 16 V56 H0 Z' fill='url(#dune)'/>
          <path d='M0 36 C33 23 66 49 99 36 C115 30 124 34 132 36 V56 H0 Z' fill='url(#dune)'/>
          <rect width='132' height='56' filter='url(#sand)'/>
          <path d='M0 16 C33 3 66 29 99 16 C115 10 124 14 132 16 M0 36 C33 23 66 49 99 36 C115 30 124 34 132 36' stroke='#FFFFFF' stroke-width='1.2' stroke-opacity='0.58'/>`
        ),
      };
    case 'zen-ripples':
      return {
        size: '80px 44px',
        svg: wrapSvg(
          80,
          44,
          `<defs>
            <filter id='zsand' x='0' y='0' width='100%' height='100%'>
              <feTurbulence type='fractalNoise' baseFrequency='0.5' numOctaves='2' seed='8' result='zs'/>
              <feColorMatrix type='matrix' values='0 0 0 0 0.45  0 0 0 0 0.43  0 0 0 0 0.38  0 0 0 0.2 0' in='zs'/>
            </filter>
          </defs>
          <rect width='80' height='44' filter='url(#zsand)'/>
          <path d='M0 44 A40 40 0 0 1 80 44 M11 44 A29 29 0 0 1 69 44 M22 44 A18 18 0 0 1 58 44 M32 44 A8 8 0 0 1 48 44' stroke='#FFFFFF' stroke-width='2' stroke-opacity='0.55' transform='translate(0,-0.8)'/>
          <path d='M0 44 A40 40 0 0 1 80 44 M11 44 A29 29 0 0 1 69 44 M22 44 A18 18 0 0 1 58 44 M32 44 A8 8 0 0 1 48 44' stroke='${deep}' stroke-width='1.6' stroke-opacity='0.68' transform='translate(0,1)'/>`
        ),
      };
    case 'botanical-leaves':
      return {
        size: '88px 80px',
        svg: wrapSvg(
          88,
          80,
          `<defs>
            <linearGradient id='leaf' x1='0' y1='0' x2='1' y2='1'>
              <stop offset='0%' stop-color='#FFFFFF' stop-opacity='0.55'/>
              <stop offset='45%' stop-color='${mid}' stop-opacity='0.5'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.65'/>
            </linearGradient>
          </defs>
          <path d='M18 66 C22 44 36 26 58 14' stroke='${deep}' stroke-width='1.6' stroke-opacity='0.72' stroke-linecap='round'/>
          <path d='M28 48 C16 41 16 27 28 25 C36 35 35 44 28 48 Z' fill='url(#leaf)' stroke='${deep}' stroke-width='1'/>
          <path d='M28 48 L24 31' stroke='#FFFFFF' stroke-width='0.75' stroke-opacity='0.55'/>
          <path d='M40 34 C47 20 61 20 63 32 C53 39 45 39 40 34 Z' fill='url(#leaf)' stroke='${deep}' stroke-width='1'/>
          <path d='M40 34 L55 27' stroke='#FFFFFF' stroke-width='0.75' stroke-opacity='0.55'/>
          <path d='M62 64 C55 52 62 41 74 41 C76 53 69 62 62 64 Z' fill='url(#leaf)' stroke='${deep}' stroke-width='1'/>
          <path d='M62 64 L69 47' stroke='#FFFFFF' stroke-width='0.7' stroke-opacity='0.5'/>`
        ),
      };
    case 'water-caustics':
      return {
        size: '96px 96px',
        svg: wrapSvg(
          96,
          96,
          `<defs>
            <filter id='causticGlow' x='-10%' y='-10%' width='120%' height='120%'>
              <feGaussianBlur stdDeviation='1.2' result='blur'/>
              <feMerge>
                <feMergeNode in='blur'/>
                <feMergeNode in='SourceGraphic'/>
              </feMerge>
            </filter>
            <radialGradient id='pool' cx='50%' cy='50%' r='65%'>
              <stop offset='0%' stop-color='${hi}' stop-opacity='0.34'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.14'/>
            </radialGradient>
          </defs>
          <rect width='96' height='96' fill='url(#pool)'/>
          <g filter='url(#causticGlow)'>
            <path d='M12 18 Q32 4 50 22 T84 18 Q74 42 54 48 T18 58 Q6 40 12 18 Z' stroke='#FFFFFF' stroke-width='2.1' stroke-opacity='0.68'/>
            <path d='M48 52 Q66 66 86 58 M6 78 Q34 90 60 76 M32 0 Q42 18 28 28' stroke='${hi}' stroke-width='1.8' stroke-opacity='0.62'/>
          </g>
          <path d='M12 18 Q32 4 50 22 T84 18 Q74 42 54 48 T18 58 Q6 40 12 18 Z' stroke='${mid}' stroke-width='0.9' stroke-opacity='0.55'/>`
        ),
      };
    // ======================== EDITORIAL, ART DÉCO Y LUJO (7) ========================
    case 'art-deco-fans':
      return {
        size: '56px 56px',
        svg: wrapSvg(
          56,
          56,
          `<defs>
            <radialGradient id='fan' cx='50%' cy='100%' r='100%'>
              <stop offset='0%' stop-color='${deep}' stop-opacity='0.6'/>
              <stop offset='45%' stop-color='${hiSoft}' stop-opacity='0.52'/>
              <stop offset='82%' stop-color='#FFFFFF' stop-opacity='0.62'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.68'/>
            </radialGradient>
          </defs>
          <path d='M0 56 A28 28 0 0 1 56 56 Z' fill='url(#fan)' stroke='${deep}' stroke-width='1.2'/>
          <path d='M8 56 A20 20 0 0 1 48 56 M16 56 A12 12 0 0 1 40 56' stroke='#FFFFFF' stroke-width='0.95' stroke-opacity='0.62'/>
          <path d='M28 56 L12 31 M28 56 L28 28 M28 56 L44 31' stroke='${deep}' stroke-width='0.9' stroke-opacity='0.6'/>`
        ),
      };
    case 'deco-sunburst':
      return {
        size: '64px 64px',
        svg: wrapSvg(
          64,
          64,
          `<defs>
            <linearGradient id='sb' x1='0' y1='1' x2='1' y2='0'>
              <stop offset='0%' stop-color='${deep}' stop-opacity='0.55'/>
              <stop offset='50%' stop-color='#FFFFFF' stop-opacity='0.6'/>
              <stop offset='100%' stop-color='${mid}' stop-opacity='0.48'/>
            </linearGradient>
          </defs>
          <path d='M8 64 V32 A24 24 0 0 1 56 32 V64 Z' fill='url(#sb)' stroke='${deep}' stroke-width='1.3'/>
          <path d='M16 64 V34 A16 16 0 0 1 48 34 V64' stroke='#FFFFFF' stroke-width='1' stroke-opacity='0.6'/>
          <path d='M32 34 L15 10 M32 34 L32 6 M32 34 L49 10' stroke='#FFFFFF' stroke-width='1.8' stroke-opacity='0.45' stroke-linecap='round'/>
          <path d='M32 34 L15 10 M32 34 L32 6 M32 34 L49 10' stroke='${deep}' stroke-width='1' stroke-linecap='round'/>`
        ),
      };
    case 'seigaiha-luxury':
      return {
        size: '64px 32px',
        svg: wrapSvg(
          64,
          32,
          `<defs>
            <radialGradient id='sg' cx='50%' cy='90%' r='95%'>
              <stop offset='0%' stop-color='${hiSoft}' stop-opacity='0.48'/>
              <stop offset='72%' stop-color='${mid}' stop-opacity='0.34'/>
              <stop offset='100%' stop-color='${deep}' stop-opacity='0.56'/>
            </radialGradient>
          </defs>
          <path d='M-32 16 A32 32 0 0 1 32 16 M32 16 A32 32 0 0 1 96 16' fill='url(#sg)' stroke='${deep}' stroke-width='1.2'/>
          <path d='M0 32 A32 32 0 0 1 64 32 Z' fill='url(#sg)' stroke='${deep}' stroke-width='1.25'/>
          <path d='M8 32 A24 24 0 0 1 56 32 M16 32 A16 16 0 0 1 48 32 M24 32 A8 8 0 0 1 40 32' stroke='#FFFFFF' stroke-width='0.9' stroke-opacity='0.55'/>`
        ),
      };
    case 'guilloche-wave':
      return {
        size: '96px 40px',
        svg: wrapSvg(
          96,
          40,
          `<path d='M0 20 Q24 2 48 20 T96 20 M0 20 Q24 38 48 20 T96 20' stroke='#FFFFFF' stroke-width='2.1' stroke-opacity='0.5' transform='translate(0,-0.6)'/>
          <path d='M0 20 Q24 2 48 20 T96 20 M0 20 Q24 38 48 20 T96 20' stroke='${deep}' stroke-width='1.2' stroke-opacity='0.78'/>
          <path d='M0 10 Q24 28 48 10 T96 10 M0 30 Q24 12 48 30 T96 30' stroke='${mid}' stroke-width='0.95' stroke-opacity='0.58'/>
          <circle cx='24' cy='20' r='1.6' fill='#FFFFFF' opacity='0.75'/><circle cx='72' cy='20' r='1.6' fill='#FFFFFF' opacity='0.75'/>`
        ),
      };
    case 'watch-knurling':
      return {
        size: '24px 24px',
        svg: wrapSvg(
          24,
          24,
          `<defs>
            <filter id='mgrain' x='0' y='0' width='100%' height='100%'>
              <feTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='2' seed='3' result='mg'/>
              <feColorMatrix type='matrix' values='0 0 0 0 0.15  0 0 0 0 0.18  0 0 0 0 0.22  0 0 0 0.16 0' in='mg'/>
            </filter>
          </defs>
          <polygon points='12,0 24,12 12,12' fill='${hi}' fill-opacity='0.76'/>
          <polygon points='12,0 0,12 12,12' fill='#FFFFFF' fill-opacity='0.68'/>
          <polygon points='24,12 12,24 12,12' fill='${deep}' fill-opacity='0.78'/>
          <polygon points='0,12 12,24 12,12' fill='${sh}' fill-opacity='0.64'/>
          <rect width='24' height='24' filter='url(#mgrain)'/>
          <path d='M0 0 L24 24 M24 0 L0 24' stroke='${deep}' stroke-width='0.75' stroke-opacity='0.68'/>
          <circle cx='12' cy='12' r='1.2' fill='#FFFFFF' fill-opacity='0.88'/>`
        ),
      };
    case 'celestial-stars':
      return {
        size: '88px 76px',
        svg: wrapSvg(
          88,
          76,
          `<defs>
            <radialGradient id='glow' cx='50%' cy='50%' r='50%'>
              <stop offset='0%' stop-color='#FFFFFF' stop-opacity='0.95'/>
              <stop offset='35%' stop-color='${hi}' stop-opacity='0.58'/>
              <stop offset='100%' stop-color='${mid}' stop-opacity='0'/>
            </radialGradient>
            <filter id='bokeh' x='-20%' y='-20%' width='140%' height='140%'>
              <feGaussianBlur stdDeviation='1.6'/>
            </filter>
          </defs>
          <circle cx='22' cy='23' r='14' fill='url(#glow)' filter='url(#bokeh)'/>
          <path d='M22 12 L24.2 20.8 L33 23 L24.2 25.2 L22 34 L19.8 25.2 L11 23 L19.8 20.8 Z' fill='#FFFFFF' stroke='${mid}' stroke-width='0.6'/>
          <circle cx='64' cy='50' r='11' fill='url(#glow)' filter='url(#bokeh)'/>
          <path d='M64 42 L65.6 48.4 L72 50 L65.6 51.6 L64 58 L62.4 51.6 L56 50 L62.4 48.4 Z' fill='#FFFFFF' stroke='${mid}' stroke-width='0.5'/>
          <circle cx='60' cy='16' r='2.4' fill='#FFFFFF' opacity='0.75' filter='url(#bokeh)'/>
          <circle cx='18' cy='58' r='2.5' fill='${hi}' opacity='0.72' filter='url(#bokeh)'/>
          <circle cx='46' cy='35' r='1.4' fill='#FFFFFF' opacity='0.78'/>`
        ),
      };
    case 'monogram-mesh':
    default:
      return {
        size: '48px 48px',
        svg: wrapSvg(
          48,
          48,
          `<defs>
            <filter id='saffiano' x='0' y='0' width='100%' height='100%'>
              <feTurbulence type='fractalNoise' baseFrequency='0.48' numOctaves='3' seed='14' result='sf'/>
              <feColorMatrix type='matrix' values='0 0 0 0 0.25  0 0 0 0 0.22  0 0 0 0 0.20  0 0 0 0.30 0' in='sf'/>
            </filter>
          </defs>
          <rect width='48' height='48' filter='url(#saffiano)'/>
          <path d='M0 24 L24 0 L48 24 L24 48 Z' fill='${hiSoft}' fill-opacity='0.18' stroke='${deep}' stroke-width='1.2' stroke-opacity='0.72'/>
          <rect x='14' y='14' width='20' height='20' rx='4' fill='${mid}' fill-opacity='0.22' stroke='#FFFFFF' stroke-width='0.9' stroke-opacity='0.52'/>
          <rect x='14' y='14' width='20' height='20' rx='4' stroke='${deep}' stroke-width='0.9' stroke-opacity='0.72'/>
          <circle cx='24' cy='24' r='2.5' fill='#FFFFFF' stroke='${deep}' stroke-width='0.8'/>`
        ),
      };
  }
}

export function resolvePirateTextureInkColor(
  texture: CategoryCarouselTexture,
  customColor?: string,
  bgHex?: string,
  isTransparentBg?: boolean
): string {
  const cleanCustom = sanitizeHexColor(customColor);
  if (cleanCustom) return cleanCustom;

  const preset =
    PRECATEGORY_ALL_TEXTURES.find((t) => t.id === texture) ||
    PRECATEGORY_NONE_TEXTURE;

  if (isTransparentBg) {
    return preset.defaultLightColor;
  }

  const cleanBg = sanitizeHexColor(bgHex);
  const isDarkBg = cleanBg ? getRelativeLuminance(cleanBg) < 0.38 : false;
  return isDarkBg ? preset.defaultDarkColor : preset.defaultLightColor;
}

const DARK_MARBLE_IDS = new Set<MarbleCarouselTexture>([
  'marble-black-gold',
  'marble-chocolate-emperador',
  'marble-cobalt-blue',
  'marble-crimson-ruby',
  'marble-copper-rust',
]);

function toRgbaString(hex: string, alpha: number): string {
  const [r, g, b] = parseRgb(hex);
  const clamped = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${clamped.toFixed(2)})`;
}

function buildHerringboneOverlaySvg(p: TonePalette): string {
  const svg = wrapSvg(
    48,
    48,
    `<defs>
      <linearGradient id='hbL' x1='0' y1='0' x2='1' y2='1'>
        <stop offset='0%' stop-color='#FFFFFF' stop-opacity='0.24'/>
        <stop offset='50%' stop-color='${p.mid}' stop-opacity='0.14'/>
        <stop offset='100%' stop-color='${p.deep}' stop-opacity='0.28'/>
      </linearGradient>
      <linearGradient id='hbR' x1='1' y1='0' x2='0' y2='1'>
        <stop offset='0%' stop-color='${p.mid}' stop-opacity='0.18'/>
        <stop offset='100%' stop-color='${p.deep}' stop-opacity='0.34'/>
      </linearGradient>
    </defs>
    <polygon points='0,12 12,0 12,12 0,24' fill='url(#hbL)'/>
    <polygon points='12,0 24,12 24,24 12,12' fill='url(#hbR)'/>
    <polygon points='24,12 36,0 36,12 24,24' fill='url(#hbL)'/>
    <polygon points='36,0 48,12 48,24 36,12' fill='url(#hbR)'/>
    <polygon points='0,24 12,12 12,24 0,36' fill='url(#hbL)'/>
    <polygon points='12,12 24,24 24,36 12,24' fill='url(#hbR)'/>
    <polygon points='24,24 36,12 36,24 24,36' fill='url(#hbL)'/>
    <polygon points='36,12 48,24 48,36 36,24' fill='url(#hbR)'/>
    <polygon points='0,36 12,24 12,36 0,48' fill='url(#hbL)'/>
    <polygon points='12,24 24,36 24,48 12,36' fill='url(#hbR)'/>
    <polygon points='24,36 36,24 36,36 24,48' fill='url(#hbL)'/>
    <polygon points='36,24 48,36 48,48 36,36' fill='url(#hbR)'/>
    <path d='M0 12 L12 0 L24 12 L36 0 L48 12 M0 24 L12 12 L24 24 L36 12 L48 24 M0 36 L12 24 L24 36 L36 24 L48 36 M0 48 L12 36 L24 48 L36 36 L48 48' stroke='${p.deep}' stroke-width='1.1' stroke-opacity='0.62'/>
    <path d='M12 0 V48 M24 0 V48 M36 0 V48 M0 0 V48' stroke='${p.deep}' stroke-width='1' stroke-opacity='0.52'/>`
  );
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function buildPirateTextureStyle(params: {
  texture?: CategoryCarouselTexture;
  color?: string;
  opacityPct?: number;
  bgHex?: string;
  isTransparentBg?: boolean;
}): CSSProperties | undefined {
  const texture = normalizeCategoryCarouselTexture(params.texture);
  if (texture === 'none') return undefined;

  const preset =
    PRECATEGORY_ALL_TEXTURES.find((t) => t.id === texture) ||
    PRECATEGORY_NONE_TEXTURE;

  const cleanBg = sanitizeHexColor(params.bgHex);
  const isDarkBg =
    !params.isTransparentBg && cleanBg
      ? getRelativeLuminance(cleanBg) < 0.38
      : false;

  const resolvedColor = resolvePirateTextureInkColor(
    texture,
    params.color,
    params.bgHex,
    params.isTransparentBg
  );
  const rgba = hexToRgba(resolvedColor);
  const baseHex = resolvedColor.slice(0, 7);
  const colorAlpha = rgba ? rgba.a : 1;

  const rawPct =
    typeof params.opacityPct === 'number' && Number.isFinite(params.opacityPct)
      ? Math.max(0, Math.min(100, params.opacityPct))
      : preset.defaultOpacity;

  const finalOpacity = Number(((rawPct / 100) * colorAlpha).toFixed(3));
  if (finalOpacity <= 0) return undefined;

  const hasCustomColor = Boolean(sanitizeHexColor(params.color));
  const isMarble = texture in MARBLE_RECIPES;
  const palette = buildTonePalette(baseHex, isDarkBg);

  if (isMarble) {
    const recipe = MARBLE_RECIPES[texture as MarbleCarouselTexture];
    const marbleBaseHex = hasCustomColor ? baseHex : recipe.baseColor;
    const isDarkStone = hasCustomColor
      ? getRelativeLuminance(marbleBaseHex) < 0.32
      : DARK_MARBLE_IDS.has(texture as MarbleCarouselTexture);
    const stonePhoto = isDarkStone
      ? texObsidianMarblePhoto
      : texCarraraMarblePhoto;
    const { svg, size } = buildRealisticMarbleSvg(
      texture as MarbleCarouselTexture,
      palette,
      hasCustomColor,
      baseHex,
      rawPct / 100
    );
    const tintWash = `linear-gradient(135deg, ${toRgbaString(
      marbleBaseHex,
      isDarkStone ? 0.72 : 0.68
    )} 0%, ${toRgbaString(
      hasCustomColor ? palette.mid : recipe.cloud,
      isDarkStone ? 0.62 : 0.56
    )} 100%)`;

    return {
      backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(
        svg
      )}"), ${tintWash}, url("${stonePhoto}")`,
      backgroundRepeat: 'repeat, no-repeat, no-repeat',
      backgroundSize: `${size}, 100% 100%, cover`,
      backgroundPosition: 'center, center, center',
      opacity: Number(colorAlpha.toFixed(3)),
    };
  }

  const customTintLayer = hasCustomColor
    ? `linear-gradient(180deg, ${toRgbaString(baseHex, 0.28)}, ${toRgbaString(
        baseHex,
        0.22
      )}), `
    : '';
  const customTintRepeat = hasCustomColor ? 'no-repeat, ' : '';
  const customTintSize = hasCustomColor ? '100% 100%, ' : '';
  const customTintPos = hasCustomColor ? 'center, ' : '';
  const studioHarmonyVeil =
    'linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0) 48%, rgba(15,23,42,0.12) 100%)';

  const photoBackdropMap: Partial<
    Record<
      Exclude<CategoryCarouselTexture, 'none'>,
      {
        photo: string;
        repeat: string;
        size: string;
        position: string;
        filter: string;
      }
    >
  > = {
    'treasure-map': {
      photo: precatTreasureMapPhoto,
      repeat: 'repeat-x',
      size: 'auto 100%',
      position: 'center',
      filter: 'saturate(0.92) contrast(0.96)',
    },
    'ship-planks': {
      photo: precatShipPlanksPhoto,
      repeat: 'repeat-x',
      size: 'auto 116%',
      position: 'center',
      filter: 'saturate(0.9) contrast(0.95)',
    },
    'ocean-waves': {
      photo: precatOceanWavesPhoto,
      repeat: 'repeat-x',
      size: 'auto 106%',
      position: 'center',
      filter: 'saturate(0.9) contrast(0.95)',
    },
    'compass-rose': {
      photo: precatCompassRosePhoto,
      repeat: 'repeat',
      size: 'auto 100%',
      position: 'center',
      filter: 'saturate(0.92) contrast(0.95)',
    },
    'skull-doubloons': {
      photo: precatSkullDoubloonsPhoto,
      repeat: 'repeat',
      size: 'auto 100%',
      position: 'center',
      filter: 'saturate(0.9) contrast(0.95)',
    },
    'gold-anchor': {
      photo: precatGoldAnchorPhoto,
      repeat: 'repeat',
      size: 'auto 100%',
      position: 'center',
      filter: 'saturate(0.92) contrast(0.95)',
    },
    'terrazzo-chips': {
      photo: texTerrazzoPhoto,
      repeat: 'no-repeat',
      size: 'cover',
      position: 'center 76%',
      filter: 'saturate(0.94) contrast(0.96)',
    },
    'travertine-grain': {
      photo: texTravertinePhoto,
      repeat: 'no-repeat',
      size: 'cover',
      position: 'center 82%',
      filter: 'saturate(0.92) contrast(0.96)',
    },
    'brushed-metal': {
      photo: texBrushedTitaniumPhoto,
      repeat: 'no-repeat',
      size: 'cover',
      position: 'center',
      filter: 'contrast(0.94) brightness(1.04)',
    },
    'fine-linen': {
      photo: texWovenLinenPhoto,
      repeat: 'no-repeat',
      size: 'cover',
      position: 'center',
      filter: 'saturate(0.9) contrast(0.94)',
    },
  };

  if (texture === 'herringbone') {
    const parquetJoints = buildHerringboneOverlaySvg(palette);
    return {
      backgroundImage: `${customTintLayer}${studioHarmonyVeil}, ${parquetJoints}, url("${texCarpentryWoodPhoto}")`,
      backgroundRepeat: `${customTintRepeat}no-repeat, repeat, no-repeat`,
      backgroundSize: `${customTintSize}100% 100%, 48px 48px, cover`,
      backgroundPosition: `${customTintPos}center, center, center`,
      filter: 'saturate(0.92) contrast(0.96)',
      opacity: finalOpacity,
    };
  }

  const photoPreset = photoBackdropMap[texture];
  if (photoPreset) {
    return {
      backgroundImage: `${customTintLayer}${studioHarmonyVeil}, url("${photoPreset.photo}")`,
      backgroundRepeat: `${customTintRepeat}no-repeat, ${photoPreset.repeat}`,
      backgroundSize: `${customTintSize}100% 100%, ${photoPreset.size}`,
      backgroundPosition: `${customTintPos}center, ${photoPreset.position}`,
      filter: photoPreset.filter,
      opacity: finalOpacity,
    };
  }

  const { svg, size } = buildPirateSvgMarkup(
    texture,
    palette,
    hasCustomColor,
    baseHex,
    rawPct / 100
  );
  return {
    backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
    backgroundRepeat: 'repeat',
    backgroundSize: size,
    opacity: finalOpacity,
  };
}

export function isMarbleCarouselTexture(texture?: unknown): boolean {
  const normalized = normalizeCategoryCarouselTexture(texture);
  return normalized in MARBLE_RECIPES;
}

export function buildMarbleBevelOverlayStyle(
  texture?: unknown,
  customColor?: string
): CSSProperties | undefined {
  const normalized = normalizeCategoryCarouselTexture(texture);
  if (!(normalized in MARBLE_RECIPES)) return undefined;

  const cleanCustom = sanitizeHexColor(customColor);
  const slabHex = cleanCustom
    ? cleanCustom.slice(0, 7)
    : MARBLE_RECIPES[normalized as MarbleCarouselTexture].baseColor;
  const lum = getRelativeLuminance(slabHex);
  const isDarkSlab = lum < 0.25;
  const isVeryLightSlab = lum > 0.72;

  const topSpec = isDarkSlab ? 0.28 : isVeryLightSlab ? 0.78 : 0.46;
  const satinBand = isDarkSlab ? 0.08 : isVeryLightSlab ? 0.22 : 0.11;
  const bottomDepth = isDarkSlab ? 0.34 : isVeryLightSlab ? 0.09 : 0.14;
  const topBevelRim = isDarkSlab
    ? 'rgba(255, 255, 255, 0.24)'
    : isVeryLightSlab
      ? 'rgba(255, 255, 255, 0.85)'
      : 'rgba(255, 255, 255, 0.45)';
  const topChamferGlow = isDarkSlab
    ? 'rgba(255, 255, 255, 0.08)'
    : isVeryLightSlab
      ? 'rgba(255, 255, 255, 0.45)'
      : 'rgba(255, 255, 255, 0.18)';
  const bottomChamferShadow = isDarkSlab
    ? 'rgba(0, 0, 0, 0.45)'
    : isVeryLightSlab
      ? 'rgba(15, 23, 42, 0.14)'
      : 'rgba(15, 23, 42, 0.24)';
  const bottomInnerLip = isDarkSlab
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(15, 23, 42, 0.09)';

  return {
    backgroundImage: `linear-gradient(180deg, rgba(255,255,255,${topSpec}) 0%, rgba(255,255,255,${satinBand}) 16%, rgba(255,255,255,0) 52%, rgba(15,23,42,${bottomDepth}) 96%, rgba(2,6,23,${Math.min(0.42, bottomDepth + 0.08).toFixed(2)}) 100%)`,
    boxShadow: `inset 0 1px 0 ${topBevelRim}, inset 0 3px 6px ${topChamferGlow}, inset 0 -1px 0 ${bottomChamferShadow}, inset 0 -4px 8px ${bottomInnerLip}`,
  };
}

