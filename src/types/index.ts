export type ProductCategory = string;

export interface CategoryItem {
  id: string;
  label: string;
}

export interface UploadedImage {
  id: string;
  name: string;
  dataUrl: string;
  uploadedAt: string;
}

export type ProductCardBackgroundMode =
  | 'default'
  | 'glass'
  | 'clean'
  | 'texture'
  | 'custom';
export type ProductCardBackgroundFit = 'cover' | 'contain' | 'tile';
export type ProductCardBackgroundTone = 'auto' | 'light' | 'dark';
export type ProductCardImageSurface = 'frosted' | 'solid' | 'transparent';

export interface ProductCardBackgroundConfig {
  mode: ProductCardBackgroundMode;
  textureId?: string;
  visualStyleId?: string;
  palettePresetId?: string;
  cardBgColor?: string;
  cardBgColorEnd?: string;
  cardBorderColor?: string;
  customImageUrl?: string;
  customDesignName?: string;
  resolutionLabel?: string;
  opacity?: number;
  scrimStrength?: number;
  fit?: ProductCardBackgroundFit;
  imageSurface?: ProductCardImageSurface;
  tone?: ProductCardBackgroundTone;
  detectedTone?: 'light' | 'dark';
}

export interface Product {
  id: string;
  title: string;
  price: number;
  originalPrice?: number;
  wholesaleNote?: string;
  currency: string;
  installments: {
    quantity: number;
    amount: number;
    hasInterest: boolean;
  };
  image: string;
  additionalImages?: string[];
  videoUrl?: string;
  category: ProductCategory;
  categoryLabel: string;
  condition: 'Nuevo' | 'Importado Directo';
  soldQuantity: number;
  rating: number;
  reviewCount: number;
  isFull: boolean;
  freeShipping: boolean;
  shippingEstimation: string;
  offerBadgeColor?: string;
  freeShippingBadgeColor?: string;
  cardBackground?: ProductCardBackgroundConfig;
  isBestSeller?: boolean;
  isActive?: boolean;
  variants?: string[];
  stock: number;
  seller: {
    name: string;
    level: string;
    reputationScore: number;
    salesLast60Days: number;
    goodAttention: boolean;
    dispatchOnTime: boolean;
  };
  specs: {
    name: string;
    value: string;
  }[];
  description: string;
  seoMetaDescription?: string;
  seoTags?: string[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Question {
  id: string;
  productId: string;
  productTitle?: string;
  userId?: string;
  askerName?: string;
  question: string;
  answer?: string;
  answeredByName?: string;
  date: string;
  answerDate?: string;
  isPublic?: boolean;
  notifyByEmail?: boolean;
  createdAtMs?: number;
  updatedAtMs?: number;
  answeredAtMs?: number;
}

export interface Review {
  id: string;
  productId?: string;
  userId?: string;
  author: string;
  rating: number;
  date: string;
  title: string;
  comment: string;
  helpfulCount: number;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export type OrderPaymentStatus =
  | 'Pendiente'
  | 'Abonado'
  | 'En revisión'
  | 'Rechazado'
  | 'Reembolsado';

export interface Order {
  id: string;
  items: CartItem[];
  subtotal?: number;
  shippingCost?: number;
  shippingZone?: string;
  total: number;
  shippingAddress: {
    fullName: string;
    street: string;
    city: string;
    postalCode: string;
    state: string;
  };
  customerEmail?: string;
  customerPhone?: string;
  paymentMethod: string;
  paymentStatus?: OrderPaymentStatus;
  paymentReference?: string;
  paymentUrl?: string;
  carrierName?: string;
  dispatchNotes?: string;
  createdAt: string;
  status:
    | 'Pendiente'
    | 'En preparación'
    | 'Enviado'
    | 'Entregado'
    | 'Cancelado'
    | 'Preparando envío'
    | 'En camino';
  trackingNumber: string;
}

export interface FilterState {
  category: string;
  searchQuery: string;
  onlyFull: boolean;
  onlyFreeShipping: boolean;
  onlyInstallmentsWithoutInterest: boolean;
  onlyOffers?: boolean;
  minPrice?: number | null;
  maxPrice?: number | null;
  brand?: string | null;
  subcategory?: string | null;
  sortBy: 'relevance' | 'price-asc' | 'price-desc' | 'rating';
}

export interface PriceAlertPreference {
  productId: string;
  enabled: boolean;
  mode: 'any-drop' | 'target-price';
  targetPrice: number;
  lastNotifiedPrice?: number;
  updatedAt: string;
}

export interface EmailNotificationPreferences {
  subscribed: boolean;
  frequency: 'instant' | 'daily' | 'weekly';
  flashDeals: boolean;
  priceDrops: boolean;
  orderUpdates: boolean;
  orderConfirmation: boolean;
  shippingStatusUpdates: boolean;
  restockAlerts: boolean;
  updatedAt?: string;
}
