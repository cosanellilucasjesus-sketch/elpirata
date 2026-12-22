import { Order, ProductCardBackgroundConfig } from '../types';
import { INITIAL_PRODUCTS } from './products';
import {
  DEFAULT_ORDER_EMAIL_TEMPLATES,
  OrderEmailTemplatesMap,
} from '../utils/emailTemplates';

export interface AdminCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  ordersCount: number;
  totalSpent: number;
  lastOrderDate: string;
}

export interface DailySalesPoint {
  day: string;
  shortDay: string;
  revenue: number;
  orders: number;
}

export interface MonthlySalesPoint {
  month: string;
  shortMonth: string;
  revenue: number;
  orders: number;
}

export function sanitizeShareUrl(raw?: string | null): string {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(trimmed)) {
      try {
        const withProto = new URL(`https://${trimmed}`);
        return withProto.protocol === 'https:' ? withProto.toString() : '';
      } catch {
        return '';
      }
    }
    return '';
  }
}

export interface PirataBusinessInfo {
  tradeName: string;
  address: string;
  cityProvince: string;
  phone: string;
  whatsapp: string;
  email: string;
  businessHours: string;
  pickupNote: string;
  instagram: string;
  cuit: string;
  shareUrl?: string;
  shareTitle?: string;
  shareText?: string;
}

export const DEFAULT_PIRATA_BUSINESS_INFO: PirataBusinessInfo = {
  tradeName: 'El Pirata CBA · Importaciones & Marketplace',
  address: 'Córdoba Capital, Argentina',
  cityProvince: 'Córdoba Capital, Córdoba (CP 5000)',
  phone: '+54 9 351 600-0000',
  whatsapp: '+54 9 351 600-0000',
  email: 'contacto@elpiratacba.com',
  businessHours: 'Lun a Vie 9:00 a 18:30 · Sáb 9:30 a 13:30',
  pickupNote: 'Retiro sin cargo en sucursal / depósito central Córdoba.',
  instagram: '@elpiratacba',
  cuit: '',
  shareUrl: '',
  shareTitle: '',
  shareText: '',
};

export function mergePirataBusinessInfo(
  raw?: Partial<PirataBusinessInfo> | null
): PirataBusinessInfo {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PIRATA_BUSINESS_INFO };
  }
  return {
    tradeName:
      typeof raw.tradeName === 'string' && raw.tradeName.trim()
        ? raw.tradeName.trim()
        : DEFAULT_PIRATA_BUSINESS_INFO.tradeName,
    address:
      typeof raw.address === 'string' && raw.address.trim()
        ? raw.address.trim()
        : DEFAULT_PIRATA_BUSINESS_INFO.address,
    cityProvince:
      typeof raw.cityProvince === 'string' && raw.cityProvince.trim()
        ? raw.cityProvince.trim()
        : DEFAULT_PIRATA_BUSINESS_INFO.cityProvince,
    phone:
      typeof raw.phone === 'string' ? raw.phone.trim() : DEFAULT_PIRATA_BUSINESS_INFO.phone,
    whatsapp:
      typeof raw.whatsapp === 'string'
        ? raw.whatsapp.trim()
        : DEFAULT_PIRATA_BUSINESS_INFO.whatsapp,
    email:
      typeof raw.email === 'string' ? raw.email.trim() : DEFAULT_PIRATA_BUSINESS_INFO.email,
    businessHours:
      typeof raw.businessHours === 'string' && raw.businessHours.trim()
        ? raw.businessHours.trim()
        : DEFAULT_PIRATA_BUSINESS_INFO.businessHours,
    pickupNote:
      typeof raw.pickupNote === 'string' && raw.pickupNote.trim()
        ? raw.pickupNote.trim()
        : DEFAULT_PIRATA_BUSINESS_INFO.pickupNote,
    instagram:
      typeof raw.instagram === 'string'
        ? raw.instagram.trim()
        : DEFAULT_PIRATA_BUSINESS_INFO.instagram,
    cuit:
      typeof raw.cuit === 'string' ? raw.cuit.trim() : DEFAULT_PIRATA_BUSINESS_INFO.cuit,
    shareUrl:
      typeof raw.shareUrl === 'string' ? sanitizeShareUrl(raw.shareUrl) : '',
    shareTitle:
      typeof raw.shareTitle === 'string' ? raw.shareTitle.trim().slice(0, 120) : '',
    shareText:
      typeof raw.shareText === 'string' ? raw.shareText.trim().slice(0, 260) : '',
  };
}

export interface ShippingZoneConfig {
  id: string;
  name: string;
  provinces: string[];
  postalCodeFrom?: number;
  postalCodeTo?: number;
  cost: number;
  estimatedDays: string;
  enabled: boolean;
}

export const DEFAULT_SHIPPING_ZONES: ShippingZoneConfig[] = [
  {
    id: 'cba-capital',
    name: 'Córdoba Capital',
    provinces: ['Córdoba'],
    postalCodeFrom: 5000,
    postalCodeTo: 5022,
    cost: 3500,
    estimatedDays: 'Entrega en el día o 24 hs hábiles',
    enabled: true,
  },
  {
    id: 'cba-interior',
    name: 'Interior de Córdoba',
    provinces: ['Córdoba'],
    postalCodeFrom: 5023,
    postalCodeTo: 5999,
    cost: 5200,
    estimatedDays: '24 a 48 hs hábiles',
    enabled: true,
  },
  {
    id: 'amba',
    name: 'CABA y GBA (AMBA)',
    provinces: ['CABA', 'Buenos Aires'],
    postalCodeFrom: 1000,
    postalCodeTo: 1999,
    cost: 6900,
    estimatedDays: '48 a 72 hs hábiles',
    enabled: true,
  },
  {
    id: 'centro-litoral',
    name: 'Centro, Cuyo y Litoral',
    provinces: ['Buenos Aires', 'Santa Fe', 'Entre Ríos', 'Mendoza', 'San Luis', 'La Pampa'],
    cost: 7800,
    estimatedDays: '2 a 4 días hábiles',
    enabled: true,
  },
  {
    id: 'resto-pais',
    name: 'Resto del País (NOA / NEA / Patagonia)',
    provinces: [],
    cost: 9500,
    estimatedDays: '3 a 6 días hábiles',
    enabled: true,
  },
];

export interface StoreSettings {
  storeName: string;
  currency: 'ARS' | 'USD';
  standardShippingCost: number;
  freeShippingThreshold: number;
  freeShippingForMarkedProducts?: boolean;
  shippingZones?: ShippingZoneConfig[];
  paymentTransferAlias?: string;
  paymentTransferCbu?: string;
  paymentTransferHolder?: string;
  paymentMethods: {
    mercadopago: boolean;
    creditCard: boolean;
    debitTransfer: boolean;
    cashOnDelivery: boolean;
  };
  emailTemplates?: OrderEmailTemplatesMap;
  businessInfo?: PirataBusinessInfo;
  productCardBackground?: ProductCardBackgroundConfig;
  cardStylesVersion?: string;
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'EL PIRATA CBA',
  currency: 'ARS',
  standardShippingCost: 5900,
  freeShippingThreshold: 120000,
  freeShippingForMarkedProducts: true,
  shippingZones: DEFAULT_SHIPPING_ZONES,
  paymentTransferAlias: 'ELPIRATA.CBA.PAGOS',
  paymentTransferCbu: '',
  paymentTransferHolder: 'El Pirata CBA Importaciones',
  paymentMethods: {
    mercadopago: true,
    creditCard: true,
    debitTransfer: true,
    cashOnDelivery: false,
  },
  emailTemplates: DEFAULT_ORDER_EMAIL_TEMPLATES,
  businessInfo: DEFAULT_PIRATA_BUSINESS_INFO,
  cardStylesVersion: 'v2',
};

export interface SeoSettings {
  title: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogSiteName: string;
  twitterCard: 'summary_large_image' | 'summary';
  keywords: string;
  canonicalUrl: string;
  robots: 'index, follow' | 'noindex, nofollow';
  enableJsonLd: boolean;
}

export const DEFAULT_SEO_SETTINGS: SeoSettings = {
  title: 'El Pirata CBA - Artículos Importados de China',
  description:
    'El Pirata CBA - Tienda importadora y exportadora de artículos de China: electrónica, herramientas, hogar, iluminación LED, moda y más.',
  ogTitle: 'El Pirata CBA - Artículos Importados de China',
  ogDescription:
    'Importación directa mayorista y minorista desde Córdoba Capital a todo el país: electrónica, herramientas, hogar e iluminación LED.',
  ogImage: '/pwa-512x512.png',
  ogSiteName: 'El Pirata CBA',
  twitterCard: 'summary_large_image',
  keywords:
    'importadora china, mayorista cordoba, electronica, herramientas, iluminacion led, bazar, el pirata cba',
  canonicalUrl: '',
  robots: 'index, follow',
  enableJsonLd: true,
};

export const WEEKLY_SALES_DATA: DailySalesPoint[] = [
  { day: 'Lunes', shortDay: 'Lun', revenue: 428500, orders: 6 },
  { day: 'Martes', shortDay: 'Mar', revenue: 615200, orders: 9 },
  { day: 'Miércoles', shortDay: 'Mié', revenue: 512900, orders: 7 },
  { day: 'Jueves', shortDay: 'Jue', revenue: 894300, orders: 12 },
  { day: 'Viernes', shortDay: 'Vie', revenue: 1142000, orders: 15 },
  { day: 'Sábado', shortDay: 'Sáb', revenue: 986400, orders: 14 },
  { day: 'Domingo', shortDay: 'Dom', revenue: 734800, orders: 10 },
];

export const MONTHLY_SALES_DATA: MonthlySalesPoint[] = [
  { month: 'Enero', shortMonth: 'Ene', revenue: 14250000, orders: 182 },
  { month: 'Febrero', shortMonth: 'Feb', revenue: 13680000, orders: 174 },
  { month: 'Marzo', shortMonth: 'Mar', revenue: 16420000, orders: 211 },
  { month: 'Abril', shortMonth: 'Abr', revenue: 15890000, orders: 198 },
  { month: 'Mayo', shortMonth: 'May', revenue: 18340000, orders: 234 },
  { month: 'Junio', shortMonth: 'Jun', revenue: 19750000, orders: 256 },
  { month: 'Julio', shortMonth: 'Jul', revenue: 21400000, orders: 279 },
  { month: 'Agosto', shortMonth: 'Ago', revenue: 20180000, orders: 261 },
  { month: 'Septiembre', shortMonth: 'Sep', revenue: 22950000, orders: 294 },
  { month: 'Octubre', shortMonth: 'Oct', revenue: 24610000, orders: 318 },
  { month: 'Noviembre', shortMonth: 'Nov', revenue: 27840000, orders: 356 },
  { month: 'Diciembre', shortMonth: 'Dic', revenue: 31200000, orders: 402 },
];

export const MOCK_ADMIN_ORDERS: Order[] = [
  {
    id: 'PIR-842910',
    items: [
      { product: INITIAL_PRODUCTS[0], quantity: 1 },
      { product: INITIAL_PRODUCTS[5], quantity: 1 },
    ],
    total: 1119800,
    shippingAddress: {
      fullName: 'Valentina Morales',
      street: 'Av. Colón 1480, Piso 4B',
      city: 'Córdoba Capital',
      postalCode: '5000',
      state: 'Córdoba',
    },
    customerEmail: 'valentina.morales@gmail.com',
    customerPhone: '+54 9 351 642-1190',
    paymentMethod: 'Tarjeta de crédito en 6 cuotas sin interés',
    createdAt: 'Hoy · 14:22',
    status: 'Pendiente',
    trackingNumber: 'CBA-98410234',
  },
  {
    id: 'PIR-842875',
    items: [
      { product: INITIAL_PRODUCTS[1], quantity: 2 },
    ],
    total: 329800,
    shippingAddress: {
      fullName: 'Matías Ferreyra',
      street: 'Bv. San Juan 742',
      city: 'Córdoba Capital',
      postalCode: '5000',
      state: 'Córdoba',
    },
    customerEmail: 'matias.ferreyra@outlook.com',
    customerPhone: '+54 9 351 519-8840',
    paymentMethod: 'Mercado Pago (Dinero en cuenta)',
    createdAt: 'Hoy · 11:45',
    status: 'En preparación',
    trackingNumber: 'CBA-98410188',
  },
  {
    id: 'PIR-842811',
    items: [
      { product: INITIAL_PRODUCTS[2], quantity: 4 },
      { product: INITIAL_PRODUCTS[3], quantity: 2 },
    ],
    total: 285400,
    shippingAddress: {
      fullName: 'Distribuidora Río Cuarto SRL',
      street: 'Av. Sabattini 2310, Local 3',
      city: 'Río Cuarto',
      postalCode: '5800',
      state: 'Córdoba',
    },
    customerEmail: 'compras@distribuidorarc.com.ar',
    customerPhone: '+54 9 358 421-7705',
    paymentMethod: 'Tarjeta de débito / Transferencia bancaria',
    createdAt: 'Hoy · 09:18',
    status: 'Enviado',
    trackingNumber: 'CBA-98409912',
  },
  {
    id: 'PIR-842764',
    items: [
      { product: INITIAL_PRODUCTS[4], quantity: 1 },
    ],
    total: 389900,
    shippingAddress: {
      fullName: 'Lucía Pereyra',
      street: 'Sarmiento 915',
      city: 'Villa Carlos Paz',
      postalCode: '5152',
      state: 'Córdoba',
    },
    customerEmail: 'lucia.pereyra@gmail.com',
    customerPhone: '+54 9 3541 612-309',
    paymentMethod: 'Tarjeta de crédito en 6 cuotas sin interés',
    createdAt: 'Ayer · 18:50',
    status: 'Entregado',
    trackingNumber: 'CBA-98409420',
  },
  {
    id: 'PIR-842702',
    items: [
      { product: INITIAL_PRODUCTS[3], quantity: 3 },
    ],
    total: 128700,
    shippingAddress: {
      fullName: 'Federico Gómez',
      street: 'Av. Santa Fe 3120, Depto 7A',
      city: 'CABA',
      postalCode: '1425',
      state: 'Buenos Aires',
    },
    customerEmail: 'fede.gomez91@gmail.com',
    customerPhone: '+54 9 11 5820-9412',
    paymentMethod: 'Mercado Pago (Dinero en cuenta)',
    createdAt: 'Ayer · 15:10',
    status: 'Pendiente',
    trackingNumber: 'CBA-98408875',
  },
  {
    id: 'PIR-842649',
    items: [
      { product: INITIAL_PRODUCTS[5], quantity: 2 },
    ],
    total: 259800,
    shippingAddress: {
      fullName: 'Camila Rodríguez',
      street: 'Mitre 445',
      city: 'Rosario',
      postalCode: '2000',
      state: 'Santa Fe',
    },
    customerEmail: 'cami.rodriguez@yahoo.com.ar',
    customerPhone: '+54 9 341 590-1244',
    paymentMethod: 'Tarjeta de crédito en 3 cuotas sin interés',
    createdAt: '10/11/2026',
    status: 'Entregado',
    trackingNumber: 'CBA-98408104',
  },
  {
    id: 'PIR-842590',
    items: [
      { product: INITIAL_PRODUCTS[1], quantity: 1 },
    ],
    total: 164900,
    shippingAddress: {
      fullName: 'Santiago López',
      street: 'Belgrano 189',
      city: 'Alta Gracia',
      postalCode: '5186',
      state: 'Córdoba',
    },
    customerEmail: 'santi.lopez@gmail.com',
    customerPhone: '+54 9 3547 501-922',
    paymentMethod: 'Tarjeta de débito / Transferencia bancaria',
    createdAt: '09/11/2026',
    status: 'Cancelado',
    trackingNumber: 'CBA-98407510',
  },
];

export const MOCK_ADMIN_CUSTOMERS: AdminCustomer[] = [
  {
    id: 'CUST-01',
    name: 'Distribuidora Río Cuarto SRL',
    email: 'compras@distribuidorarc.com.ar',
    phone: '+54 9 358 421-7705',
    city: 'Río Cuarto, Córdoba',
    ordersCount: 9,
    totalSpent: 2845000,
    lastOrderDate: 'Hoy · 09:18',
  },
  {
    id: 'CUST-02',
    name: 'Valentina Morales',
    email: 'valentina.morales@gmail.com',
    phone: '+54 9 351 642-1190',
    city: 'Córdoba Capital, Córdoba',
    ordersCount: 4,
    totalSpent: 1492600,
    lastOrderDate: 'Hoy · 14:22',
  },
  {
    id: 'CUST-03',
    name: 'Matías Ferreyra',
    email: 'matias.ferreyra@outlook.com',
    phone: '+54 9 351 519-8840',
    city: 'Córdoba Capital, Córdoba',
    ordersCount: 5,
    totalSpent: 874200,
    lastOrderDate: 'Hoy · 11:45',
  },
  {
    id: 'CUST-04',
    name: 'Lucía Pereyra',
    email: 'lucia.pereyra@gmail.com',
    phone: '+54 9 3541 612-309',
    city: 'Villa Carlos Paz, Córdoba',
    ordersCount: 3,
    totalSpent: 618900,
    lastOrderDate: 'Ayer · 18:50',
  },
  {
    id: 'CUST-05',
    name: 'Camila Rodríguez',
    email: 'cami.rodriguez@yahoo.com.ar',
    phone: '+54 9 341 590-1244',
    city: 'Rosario, Santa Fe',
    ordersCount: 2,
    totalSpent: 394700,
    lastOrderDate: '10/11/2026',
  },
  {
    id: 'CUST-06',
    name: 'Federico Gómez',
    email: 'fede.gomez91@gmail.com',
    phone: '+54 9 11 5820-9412',
    city: 'CABA, Buenos Aires',
    ordersCount: 2,
    totalSpent: 241500,
    lastOrderDate: 'Ayer · 15:10',
  },
];
