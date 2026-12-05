export type PirateCarouselTexture =
  | 'treasure-map'
  | 'ship-planks'
  | 'ocean-waves'
  | 'compass-rose'
  | 'rope-net'
  | 'skull-doubloons'
  | 'gold-anchor'
  | 'corsair-stripes';

export type MarbleCarouselTexture =
  | 'marble-orange-sunset'
  | 'marble-sky-celeste'
  | 'marble-yellow-onyx'
  | 'marble-silver-mist'
  | 'marble-gold-calacatta'
  | 'marble-black-gold'
  | 'marble-white-carrara'
  | 'marble-emerald-verde'
  | 'marble-rose-quartz'
  | 'marble-cobalt-blue'
  | 'marble-turquoise-aqua'
  | 'marble-crimson-ruby'
  | 'marble-violet-amethyst'
  | 'marble-peach-coral'
  | 'marble-chocolate-emperador'
  | 'marble-mint-jade'
  | 'marble-champagne-cream'
  | 'marble-lilac-pearl'
  | 'marble-copper-rust'
  | 'marble-aurora-pearl';

export type ModernCarouselTexture =
  | 'micro-dots'
  | 'fine-grid'
  | 'isometric-grid'
  | 'hex-mesh'
  | 'diamond-lattice'
  | 'bauhaus-arcs'
  | 'chevron-sleek'
  | 'prism-facets'
  | 'fluted-glass'
  | 'herringbone'
  | 'terrazzo-chips'
  | 'travertine-grain'
  | 'brushed-metal'
  | 'subway-offset'
  | 'cane-rattan'
  | 'shoji-lattice'
  | 'fine-linen'
  | 'silk-twill'
  | 'topographic-flow'
  | 'flowing-dunes'
  | 'zen-ripples'
  | 'botanical-leaves'
  | 'water-caustics'
  | 'art-deco-fans'
  | 'deco-sunburst'
  | 'seigaiha-luxury'
  | 'guilloche-wave'
  | 'watch-knurling'
  | 'celestial-stars'
  | 'monogram-mesh';

export type CategoryCarouselTexture =
  | 'none'
  | PirateCarouselTexture
  | MarbleCarouselTexture
  | ModernCarouselTexture;

export type PrecategoryTextureGroup =
  | 'none'
  | 'marmolado'
  | 'piratas'
  | 'geometrica'
  | 'arquitectonica'
  | 'organica'
  | 'lujo';

export interface PrecategoryTextureOption {
  id: CategoryCarouselTexture;
  label: string;
  description: string;
  group: PrecategoryTextureGroup;
  defaultLightColor: string;
  defaultDarkColor: string;
  defaultOpacity: number;
}

const VALID_CAROUSEL_TEXTURES = new Set<string>([
  'none',
  'treasure-map',
  'ship-planks',
  'ocean-waves',
  'compass-rose',
  'skull-doubloons',
  'gold-anchor',
  'rope-net',
  'corsair-stripes',
  'marble-orange-sunset',
  'marble-sky-celeste',
  'marble-yellow-onyx',
  'marble-silver-mist',
  'marble-gold-calacatta',
  'marble-black-gold',
  'marble-white-carrara',
  'marble-emerald-verde',
  'marble-rose-quartz',
  'marble-cobalt-blue',
  'marble-turquoise-aqua',
  'marble-crimson-ruby',
  'marble-violet-amethyst',
  'marble-peach-coral',
  'marble-chocolate-emperador',
  'marble-mint-jade',
  'marble-champagne-cream',
  'marble-lilac-pearl',
  'marble-copper-rust',
  'marble-aurora-pearl',
  'micro-dots',
  'fine-grid',
  'isometric-grid',
  'hex-mesh',
  'diamond-lattice',
  'bauhaus-arcs',
  'chevron-sleek',
  'prism-facets',
  'fluted-glass',
  'herringbone',
  'terrazzo-chips',
  'travertine-grain',
  'brushed-metal',
  'subway-offset',
  'cane-rattan',
  'shoji-lattice',
  'fine-linen',
  'silk-twill',
  'topographic-flow',
  'flowing-dunes',
  'zen-ripples',
  'botanical-leaves',
  'water-caustics',
  'art-deco-fans',
  'deco-sunburst',
  'seigaiha-luxury',
  'guilloche-wave',
  'watch-knurling',
  'celestial-stars',
  'monogram-mesh',
]);

export function normalizeCategoryCarouselTexture(
  raw: unknown
): CategoryCarouselTexture {
  if (raw === 'marble-veins') {
    return 'marble-white-carrara';
  }
  if (typeof raw === 'string' && VALID_CAROUSEL_TEXTURES.has(raw)) {
    return raw as CategoryCarouselTexture;
  }
  return 'none';
}
