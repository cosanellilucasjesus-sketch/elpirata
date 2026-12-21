import React, { useState, useRef, useEffect, useMemo, useCallback, lazy, Suspense } from 'react';
import {
  LayoutDashboard,
  Package,
  PackagePlus,
  FolderTree,
  ShoppingBag,
  Users,
  Settings,
  ArrowLeft,
  LogOut,
  Upload,
  Trash2,
  Check,
  Plus,
  Search,
  Edit3,
  Download,
  RotateCcw,
  Link as LinkIcon,
  ExternalLink,
  X,
  Sun,
  Moon,
  Menu,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Tag,
  Globe,
  Images,
  Video,
  SlidersHorizontal,
  CheckCircle2,
  XCircle,
  Loader2,
  Mail,
  Sparkles,
  KeyRound,
  MessageSquare,
  LayoutGrid,
  Layers,
  Monitor,
  Palette,
  Zap,
  Store,
  FileSpreadsheet,
} from 'lucide-react';
import { OptimizedImage } from './OptimizedImage';
import { ProductCardCustomizerEditor } from './ProductCardCustomizerModal';
import {
  extractFlashBannerPalette,
  normalizeProductCardBackground,
  resolveCardBackgroundVisual,
  resolveThematicCardBackgroundForProduct,
} from '../config/productCardCustomization';
import {
  Product,
  ProductCardBackgroundConfig,
  CategoryItem,
  UploadedImage,
  Order,
  OrderPaymentStatus,
  Question,
} from '../types';
import {
  FirestorePageMeta,
  fetchMoreAdminProductQuestionsFromFirestore,
  subscribeAllProductQuestionsForAdmin,
} from '../services/firestoreSync';
import { workerFetchJson } from '../utils/backgroundWorker';
import { getFirebaseAuthHeaders } from '../firebase';
import { mergeShippingZones } from '../utils/shippingCalculator';
import {
  VideoFileMetadata,
  formatVideoBytes,
  formatVideoDuration,
  isFirebaseStorageUrl,
  parseProductVideoSource,
} from '../utils/video';
import {
  CloudVideoSourceKind,
  uploadVideoWithSmartFallback,
} from '../services/mediaStorage';
import { exportProductsCatalogToCsv } from '../utils/csvExport';
import {
  StagedImageValidation,
  WEBP_COMPRESSION_PRESETS,
  WebpCompressionPresetId,
  estimateDataUrlBytes,
  formatFileBytes,
  inspectAndStageImageFile,
  isSupportedImageFile,
  MIN_RECOMMENDED_RESOLUTION,
} from '../utils/imageValidation';
import {
  CompressionSessionStats,
  compressDataUrlForFirestore,
  getCompressionSessionStats,
  subscribeCompressionSessionStats,
} from '../services/imageCompression';
import {
  MOCK_ADMIN_ORDERS,
  MOCK_ADMIN_CUSTOMERS,
  WEEKLY_SALES_DATA,
  MONTHLY_SALES_DATA,
  DEFAULT_STORE_SETTINGS,
  DEFAULT_SEO_SETTINGS,
  StoreSettings,
  SeoSettings,
  AdminCustomer,
  mergePirataBusinessInfo,
} from '../data/adminMockData';
import {
  DEFAULT_HERO_BANNER_SETTINGS,
  HeroBannerSettings,
} from '../config/heroBannerConfig';
import { AdminOverview } from './admin/AdminOverview';

const AdminOrdersView = lazy(() =>
  import('./admin/AdminOrdersView').then((m) => ({ default: m.AdminOrdersView }))
);
const AdminCustomersView = lazy(() =>
  import('./admin/AdminCustomersAndSettings').then((m) => ({ default: m.AdminCustomersView }))
);
const AdminSettingsView = lazy(() =>
  import('./admin/AdminCustomersAndSettings').then((m) => ({ default: m.AdminSettingsView }))
);
const AdminSeoEditor = lazy(() =>
  import('./admin/AdminSeoEditor').then((m) => ({ default: m.AdminSeoEditor }))
);
const AdminCategoryBannersEditor = lazy(() =>
  import('./admin/AdminCategoryBannersEditor').then((m) => ({
    default: m.AdminCategoryBannersEditor,
  }))
);
const AdminBannersStudioPanel = lazy(() =>
  import('./admin/AdminBannersStudioPanel').then((m) => ({
    default: m.AdminBannersStudioPanel,
  }))
);
const AdminEmailTemplatesEditor = lazy(() =>
  import('./admin/AdminEmailTemplatesEditor').then((m) => ({
    default: m.AdminEmailTemplatesEditor,
  }))
);
const AdminEmailCredentialsPanel = lazy(() =>
  import('./admin/AdminEmailCredentialsPanel').then((m) => ({
    default: m.AdminEmailCredentialsPanel,
  }))
);
const AdminPirataInfoView = lazy(() =>
  import('./admin/AdminPirataInfoView').then((m) => ({ default: m.AdminPirataInfoView }))
);
const AdminQuestionsPanel = lazy(() =>
  import('./admin/AdminQuestionsPanel').then((m) => ({ default: m.AdminQuestionsPanel }))
);

const AdminModuleFallback: React.FC<{ label?: string }> = ({
  label = 'Cargando módulo...',
}) => (
  <div
    role="status"
    aria-live="polite"
    className="flex flex-col items-center justify-center min-h-[280px] gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-xs font-semibold text-slate-500 dark:text-slate-400"
  >
    <Loader2 className="w-6 h-6 animate-spin text-[#4BA2B6]" />
    <span>{label}</span>
  </div>
);
import {
  mergeOrderEmailTemplates,
  OrderEmailTemplate,
  OrderEmailTemplateStatus,
} from '../utils/emailTemplates';
import {
  DEFAULT_PROMO_BANNER_CONFIG,
  PromoBannerGridConfig,
  clampBenefitStripCount,
  resolvePromoGridBlocks,
  sanitizePirataPlusConfig,
  savePromoBannerConfig,
  syncConfigWithBlocks,
} from './PromoBannerGrid';
import {
  CategoryBannersMap,
  loadCategoryBannersMap,
} from '../config/categoryBannerConfig';
import { PushPermissionState } from '../services/pushNotifications';
import {
  EmailServiceStatus,
  OrderEmailLogItem,
} from '../services/orderEmailNotifications';
import { BadgeColorControl } from './admin/BadgeColorControl';
import {
  FREE_SHIPPING_COLOR_PRESETS,
  OFFER_BADGE_COLOR_PRESETS,
  sanitizeHexColor,
} from '../utils/badgeColors';

export type AdminSection =
  | 'dashboard'
  | 'catalog-list'
  | 'catalog-create'
  | 'catalog-bulk'
  | 'catalog-images'
  | 'catalog-categories'
  | 'orders'
  | 'questions'
  | 'customers'
  | 'banners'
  | 'email-templates'
  | 'email-credentials'
  | 'pirata-info'
  | 'seo'
  | 'settings';

interface AdminDashboardProps {
  products: Product[];
  categories: CategoryItem[];
  uploadedImages: UploadedImage[];
  orders: Order[];
  seoSettings?: SeoSettings;
  onSaveSeoSettings?: (next: SeoSettings) => void;
  heroBannerSettings?: HeroBannerSettings;
  onSaveHeroBannerSettings?: (
    next: HeroBannerSettings,
    options?: { silent?: boolean; skipCloud?: boolean }
  ) => void;
  promoBannerConfig?: PromoBannerGridConfig;
  onSavePromoBannerConfig?: (
    next: PromoBannerGridConfig,
    options?: { silent?: boolean; skipCloud?: boolean }
  ) => void;
  categoryBannersMap?: CategoryBannersMap;
  onSaveCategoryBannersMap?: (
    next: CategoryBannersMap,
    silent?: boolean,
    skipCloud?: boolean
  ) => void;
  storeSettings?: StoreSettings;
  onSaveStoreSettings?: (next: StoreSettings) => void;
  onUpdateOrderStatus: (orderId: string, status: Order['status']) => void;
  onUpdateOrderLogistics?: (
    orderId: string,
    updates: {
      status?: Order['status'];
      trackingNumber?: string;
      carrierName?: string;
      paymentStatus?: OrderPaymentStatus;
      paymentReference?: string;
      dispatchNotes?: string;
    }
  ) => Promise<void> | void;
  onDeleteOrder?: (orderId: string) => Promise<void> | void;
  onNotifyOrderStatus?: (
    order: Order,
    status: Order['status'],
    previousStatus?: Order['status']
  ) => Promise<OrderEmailLogItem | void> | void;
  pushPermission?: PushPermissionState;
  onRequestPushPermission?: () => void;
  emailServiceStatus?: EmailServiceStatus;
  onEmailServiceStatusChange?: (next: EmailServiceStatus) => void;
  emailLogs?: OrderEmailLogItem[];
  onSendTestTemplateEmail?: (
    targetEmail: string,
    sampleOrder: Order,
    customTemplate: OrderEmailTemplate,
    statusOverride: OrderEmailTemplateStatus
  ) => Promise<OrderEmailLogItem | void>;
  onAddImage: (img: UploadedImage) => void;
  onDeleteImage: (id: string) => void;
  onAddProduct: (product: Product) => void;
  onAddProductsBulk: (products: Product[]) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  onResetCatalog: () => void;
  onAddCategory: (cat: CategoryItem) => void;
  onUpdateCategory: (id: string, newLabel: string) => void;
  onDeleteCategory: (id: string) => void;
  onExitToStore: () => void;
  onLockAdmin: () => void;
  showToast: (msg: string) => void;
  isCloudAdmin?: boolean;
  onEmailErrorAlert?: (
    title: string,
    message: string,
    recipient: string,
    provider: string
  ) => void;
  hasMoreOrders?: boolean;
  isLoadingMoreOrders?: boolean;
  onLoadMoreOrders?: () => void;
  hasMoreImages?: boolean;
  isLoadingMoreImages?: boolean;
  onLoadMoreImages?: () => void;
  onMigrateCategoryTextures?: (
    overwriteExisting?: boolean
  ) => Promise<{ migratedCount: number; totalScanned: number }> | { migratedCount: number; totalScanned: number };
  onApplyCardPaletteRetroactively?: (
    config: ProductCardBackgroundConfig | undefined,
    options: { scope: 'full' | 'border-only' }
  ) => Promise<{ updatedCount: number; totalScanned: number }> | { updatedCount: number; totalScanned: number };
}

interface BatchRow {
  tempId: string;
  title: string;
  category: string;
  price: string;
  stock: string;
  wholesaleNote: string;
  image: string;
}

const DEFAULT_FALLBACK_IMAGE = '/src/assets/images/smartphone_flagship_1794503214082.jpg';

const extractDraggedImageUrl = (dt: DataTransfer): string | null => {
  const uriList = dt.getData('text/uri-list');
  if (uriList) {
    const firstUrl = uriList
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line && !line.startsWith('#'));
    if (firstUrl && /^https?:\/\/|^data:image\//i.test(firstUrl)) {
      return firstUrl;
    }
  }

  const html = dt.getData('text/html');
  if (html) {
    const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (match?.[1]) return match[1];
  }

  const plain = dt.getData('text/plain')?.trim();
  if (plain && /^https?:\/\/.+\.(jpe?g|png|webp|gif|svg|avif)/i.test(plain)) {
    return plain;
  }

  return null;
};

const slugifyCategory = (label: string): string => {
  return label
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  products,
  categories,
  uploadedImages,
  orders: storefrontOrders,
  seoSettings = DEFAULT_SEO_SETTINGS,
  onSaveSeoSettings,
  heroBannerSettings = DEFAULT_HERO_BANNER_SETTINGS,
  onSaveHeroBannerSettings,
  promoBannerConfig = DEFAULT_PROMO_BANNER_CONFIG,
  onSavePromoBannerConfig,
  categoryBannersMap: externalCategoryBannersMap,
  onSaveCategoryBannersMap,
  storeSettings: externalStoreSettings,
  onSaveStoreSettings,
  onUpdateOrderStatus,
  onUpdateOrderLogistics,
  onDeleteOrder,
  onNotifyOrderStatus,
  pushPermission = 'default',
  onRequestPushPermission,
  emailServiceStatus,
  onEmailServiceStatusChange,
  emailLogs = [],
  onSendTestTemplateEmail,
  onAddImage,
  onDeleteImage,
  onAddProduct,
  onAddProductsBulk,
  onUpdateProduct,
  onDeleteProduct,
  onResetCatalog,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onExitToStore,
  onLockAdmin,
  showToast,
  isCloudAdmin = false,
  onEmailErrorAlert,
  hasMoreOrders = false,
  isLoadingMoreOrders = false,
  onLoadMoreOrders,
  hasMoreImages = false,
  isLoadingMoreImages = false,
  onLoadMoreImages,
  onMigrateCategoryTextures,
  onApplyCardPaletteRetroactively,
}) => {
  const [isMigratingTextures, setIsMigratingTextures] = useState(false);
  const flashBannerPalette = useMemo(
    () => extractFlashBannerPalette(promoBannerConfig, heroBannerSettings),
    [promoBannerConfig, heroBannerSettings]
  );
  const [fallbackCategoryBannersMap, setFallbackCategoryBannersMap] =
    useState<CategoryBannersMap>(() => loadCategoryBannersMap());
  const effectiveCategoryBannersMap =
    externalCategoryBannersMap ?? fallbackCategoryBannersMap;

  // Dark Mode by default + toggleable Claro/Oscuro
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('pirata_admin_dark_mode');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('pirata_admin_dark_mode', String(darkMode));
    } catch {}
  }, [darkMode]);

  // SPA Navigation & Mobile Collapsible Sidebar
  const [activeSection, setActiveSection] = useState<AdminSection>('dashboard');
  const [activeBannerTab, setActiveBannerTab] = useState<
    | 'hero-main'
    | 'hero-grid'
    | 'pirata-plus'
    | 'promo-blocks'
    | 'home-categories'
    | 'category'
  >('hero-main');
  const [selectedCategoryBannerId, setSelectedCategoryBannerId] = useState<
    string | null
  >(null);
  const [catalogMenuExpanded, setCatalogMenuExpanded] = useState(true);
  const [bannersMenuExpanded, setBannersMenuExpanded] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileSidebarOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileSidebarOpen]);

  const isDashboardMountedRef = useRef(true);
  const seoAbortRef = useRef<AbortController | null>(null);
  const unsavedVideoBlobUrlsRef = useRef<Set<string>>(new Set());

  const revokeUnsavedVideoBlobs = (excludeUrl?: string) => {
    for (const url of Array.from(unsavedVideoBlobUrlsRef.current)) {
      if (excludeUrl && url === excludeUrl) continue;
      try {
        URL.revokeObjectURL(url);
      } catch {}
      unsavedVideoBlobUrlsRef.current.delete(url);
    }
  };

  useEffect(() => {
    isDashboardMountedRef.current = true;
    return () => {
      isDashboardMountedRef.current = false;
      seoAbortRef.current?.abort();
      seoAbortRef.current = null;
      revokeUnsavedVideoBlobs();
    };
  }, []);

  // Marketplace Product Q&A Inbox (Cloud Realtime + Cursor Pagination)
  const [adminQuestions, setAdminQuestions] = useState<Question[]>([]);
  const [extraAdminQuestions, setExtraAdminQuestions] = useState<Question[]>([]);
  const [hasMoreAdminQuestions, setHasMoreAdminQuestions] = useState(false);
  const [isLoadingMoreAdminQuestions, setIsLoadingMoreAdminQuestions] = useState(false);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [questionsLoadError, setQuestionsLoadError] = useState<string | null>(null);
  const adminQuestionsMetaRef = useRef<FirestorePageMeta | null>(null);
  const extraAdminQuestionsLenRef = useRef(0);
  extraAdminQuestionsLenRef.current = extraAdminQuestions.length;

  useEffect(() => {
    adminQuestionsMetaRef.current = null;
    setExtraAdminQuestions([]);
    setHasMoreAdminQuestions(false);
    setIsLoadingMoreAdminQuestions(false);

    if (!isCloudAdmin) {
      setAdminQuestions([]);
      setIsLoadingQuestions(false);
      setQuestionsLoadError(null);
      return;
    }
    setIsLoadingQuestions(true);
    setQuestionsLoadError(null);
    const unsub = subscribeAllProductQuestionsForAdmin(
      (list) => {
        setAdminQuestions(list);
        setIsLoadingQuestions(false);
        setQuestionsLoadError(null);
      },
      (err) => {
        setIsLoadingQuestions(false);
        setQuestionsLoadError(
          err.message || 'No se pudieron sincronizar las preguntas en la nube.'
        );
      },
      (meta) => {
        if (!adminQuestionsMetaRef.current || extraAdminQuestionsLenRef.current === 0) {
          adminQuestionsMetaRef.current = meta;
          setHasMoreAdminQuestions(meta.hasMore);
        }
      }
    );
    return () => unsub();
  }, [isCloudAdmin]);

  const mergedAdminQuestions = useMemo(() => {
    if (extraAdminQuestions.length === 0) return adminQuestions;
    const seen = new Set<string>();
    const merged: Question[] = [];
    for (const q of adminQuestions) {
      if (!seen.has(q.id)) {
        seen.add(q.id);
        merged.push(q);
      }
    }
    for (const q of extraAdminQuestions) {
      if (!seen.has(q.id)) {
        seen.add(q.id);
        merged.push(q);
      }
    }
    return merged;
  }, [adminQuestions, extraAdminQuestions]);

  const handleLoadMoreAdminQuestions = async () => {
    const cursor = adminQuestionsMetaRef.current?.lastDoc;
    if (!cursor || isLoadingMoreAdminQuestions) return;
    setIsLoadingMoreAdminQuestions(true);
    try {
      const res = await fetchMoreAdminProductQuestionsFromFirestore(cursor);
      if (!isDashboardMountedRef.current) return;
      adminQuestionsMetaRef.current = res.meta;
      setHasMoreAdminQuestions(res.meta.hasMore);
      if (res.questions.length > 0) {
        setExtraAdminQuestions((prev) => {
          const seen = new Set(prev.map((q) => q.id));
          return [...prev, ...res.questions.filter((q) => !seen.has(q.id))];
        });
      }
    } catch {
      if (isDashboardMountedRef.current) {
        showToast('No se pudieron cargar más preguntas de la nube');
      }
    } finally {
      if (isDashboardMountedRef.current) {
        setIsLoadingMoreAdminQuestions(false);
      }
    }
  };

  // Store Settings (persisted locally and in cloud when connected)
  const [fallbackStoreSettings, setFallbackStoreSettings] = useState<StoreSettings>(() => {
    try {
      const saved = localStorage.getItem('pirata_store_settings');
      const parsed = saved ? JSON.parse(saved) : null;
      return parsed && typeof parsed === 'object' && parsed.paymentMethods
        ? {
            ...DEFAULT_STORE_SETTINGS,
            ...parsed,
            shippingZones: mergeShippingZones(parsed.shippingZones),
            emailTemplates: mergeOrderEmailTemplates(parsed.emailTemplates),
            businessInfo: mergePirataBusinessInfo(parsed.businessInfo),
          }
        : DEFAULT_STORE_SETTINGS;
    } catch {
      return DEFAULT_STORE_SETTINGS;
    }
  });

  const storeSettings = externalStoreSettings ?? fallbackStoreSettings;

  const handleSaveSettings = (next: StoreSettings) => {
    setFallbackStoreSettings(next);
    try {
      localStorage.setItem('pirata_store_settings', JSON.stringify(next));
    } catch {}
    if (onSaveStoreSettings) {
      onSaveStoreSettings(next);
    } else {
      showToast('Configuración de tienda guardada');
    }
  };

  // Mock Orders merged with real storefront Checkout orders
  const [mockOrders, setMockOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem('pirata_admin_mock_orders');
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : MOCK_ADMIN_ORDERS;
    } catch {
      return MOCK_ADMIN_ORDERS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('pirata_admin_mock_orders', JSON.stringify(mockOrders));
    } catch {}
  }, [mockOrders]);

  const allOrders = useMemo(() => {
    const storefrontIds = new Set(storefrontOrders.map((o) => o.id));
    return [...storefrontOrders, ...mockOrders.filter((m) => !storefrontIds.has(m.id))];
  }, [storefrontOrders, mockOrders]);

  const [selectedOrderDetail, setSelectedOrderDetail] = useState<Order | null>(null);

  const handleOrderStatusChange = (orderId: string, newStatus: Order['status']) => {
    const storefrontOrder = storefrontOrders.find((o) => o.id === orderId);
    const mockOrder = mockOrders.find((o) => o.id === orderId);
    if (storefrontOrder) {
      onUpdateOrderStatus(orderId, newStatus);
    } else if (mockOrder) {
      setMockOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
      if (onNotifyOrderStatus) {
        void onNotifyOrderStatus(mockOrder, newStatus, mockOrder.status);
      }
    }
    if (selectedOrderDetail?.id === orderId) {
      setSelectedOrderDetail((prev) => (prev ? { ...prev, status: newStatus } : null));
    }
    const emailTarget = (storefrontOrder || mockOrder)?.customerEmail;
    showToast(
      pushPermission === 'granted'
        ? `Pedido #${orderId} actualizado a "${newStatus}" · Enviando Push y Email${emailTarget ? ` (${emailTarget})` : ''}`
        : `Pedido #${orderId} actualizado a "${newStatus}"${emailTarget ? ` · Procesando Email a ${emailTarget}` : ''}`
    );
  };

  const handleOrderLogisticsUpdate = async (
    orderId: string,
    updates: {
      status?: Order['status'];
      trackingNumber?: string;
      carrierName?: string;
      paymentStatus?: OrderPaymentStatus;
      paymentReference?: string;
      dispatchNotes?: string;
    }
  ) => {
    const storefrontOrder = storefrontOrders.find((o) => o.id === orderId);
    const mockOrder = mockOrders.find((o) => o.id === orderId);

    if (storefrontOrder && onUpdateOrderLogistics) {
      await onUpdateOrderLogistics(orderId, updates);
    } else if (mockOrder) {
      setMockOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, ...updates } : o))
      );
    }

    if (selectedOrderDetail?.id === orderId) {
      setSelectedOrderDetail((prev) => (prev ? { ...prev, ...updates } : null));
    }
    showToast(`Logística y pago del pedido #${orderId} actualizados`);
  };

  const handleDeleteOrder = async (orderId: string) => {
    const isStorefrontOrder = storefrontOrders.some((o) => o.id === orderId);
    const isMockOrder = mockOrders.some((o) => o.id === orderId);

    if (isStorefrontOrder && onDeleteOrder) {
      await onDeleteOrder(orderId);
    }
    if (isMockOrder) {
      setMockOrders((prev) => prev.filter((o) => o.id !== orderId));
    }
    if (selectedOrderDetail?.id === orderId) {
      setSelectedOrderDetail(null);
    }
    showToast(`Pedido #${orderId} eliminado`);
  };

  // Merged Customers Directory (from mock + live orders)
  const allCustomers = useMemo<AdminCustomer[]>(() => {
    const map = new Map<string, AdminCustomer>();
    MOCK_ADMIN_CUSTOMERS.forEach((c) => map.set(c.email.toLowerCase(), { ...c }));

    storefrontOrders.forEach((o) => {
      const key = (o.customerEmail || o.shippingAddress.fullName).toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.ordersCount += 1;
        existing.totalSpent += o.total;
        existing.lastOrderDate = o.createdAt;
      } else {
        map.set(key, {
          id: `CUST-${o.id.slice(-4)}`,
          name: o.shippingAddress.fullName,
          email: o.customerEmail || 'cliente@tienda.com',
          phone: o.customerPhone || 'Sin teléfono',
          city: `${o.shippingAddress.city}, ${o.shippingAddress.state}`,
          ordersCount: 1,
          totalSpent: o.total,
          lastOrderDate: o.createdAt,
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
  }, [storefrontOrders]);

  const selectableCategories = useMemo(
    () => categories.filter((c) => c.id !== 'all'),
    [categories]
  );
  const firstCatId = selectableCategories[0]?.id || 'electronica';

  // --- Product Catalog List Filters & Inline Quick Edit ---
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategoryFilter, setCatalogCategoryFilter] = useState('all');
  const [catalogStatusFilter, setCatalogStatusFilter] = useState<
    'all' | 'active' | 'paused' | 'low-stock'
  >('all');
  const [quickEditId, setQuickEditId] = useState<string | null>(null);
  const [quickEditPrice, setQuickEditPrice] = useState('');
  const [quickEditStock, setQuickEditStock] = useState('');
  const [deleteConfirmProduct, setDeleteConfirmProduct] = useState<Product | null>(null);
  const [catalogPage, setCatalogPage] = useState(1);
  const CATALOG_PAGE_SIZE = 20;
  const [galleryPage, setGalleryPage] = useState(1);
  const GALLERY_PAGE_SIZE = 20;

  useEffect(() => {
    setCatalogPage(1);
  }, [catalogSearch, catalogCategoryFilter, catalogStatusFilter]);

  const totalGalleryPages = Math.max(
    1,
    Math.ceil(uploadedImages.length / GALLERY_PAGE_SIZE)
  );
  const safeGalleryPage = Math.min(galleryPage, totalGalleryPages);
  const galleryStartIdx = (safeGalleryPage - 1) * GALLERY_PAGE_SIZE;
  const paginatedGalleryImages = useMemo(
    () =>
      uploadedImages.slice(
        galleryStartIdx,
        galleryStartIdx + GALLERY_PAGE_SIZE
      ),
    [uploadedImages, galleryStartIdx]
  );

  const filteredCatalogProducts = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (catalogCategoryFilter !== 'all' && p.category !== catalogCategoryFilter) return false;
      if (catalogStatusFilter === 'active' && p.isActive === false) return false;
      if (catalogStatusFilter === 'paused' && p.isActive !== false) return false;
      if (catalogStatusFilter === 'low-stock' && p.stock > 10) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [products, catalogSearch, catalogCategoryFilter, catalogStatusFilter]);

  const totalCatalogPages = Math.max(
    1,
    Math.ceil(filteredCatalogProducts.length / CATALOG_PAGE_SIZE)
  );
  const safeCatalogPage = Math.min(catalogPage, totalCatalogPages);
  const catalogStartIdx = (safeCatalogPage - 1) * CATALOG_PAGE_SIZE;
  const paginatedCatalogProducts = useMemo(
    () =>
      filteredCatalogProducts.slice(
        catalogStartIdx,
        catalogStartIdx + CATALOG_PAGE_SIZE
      ),
    [filteredCatalogProducts, catalogStartIdx]
  );

  const handleStartQuickEdit = (p: Product) => {
    setQuickEditId(p.id);
    setQuickEditPrice(String(p.price));
    setQuickEditStock(String(p.stock));
  };

  const handleSaveQuickEdit = (p: Product) => {
    const nextPrice = Number(quickEditPrice);
    const nextStock = Math.max(0, Number(quickEditStock) || 0);
    if (!nextPrice || nextPrice <= 0) {
      showToast('Ingresá un precio válido mayor a 0');
      return;
    }
    onUpdateProduct({
      ...p,
      price: nextPrice,
      stock: nextStock,
      installments: {
        ...p.installments,
        amount: Math.round(nextPrice / Math.max(1, p.installments.quantity || 6)),
      },
    });
    setQuickEditId(null);
    showToast(`Precio y stock de "${p.title.slice(0, 24)}..." actualizados`);
  };

  const handleToggleProductActive = (p: Product) => {
    const nextActive = p.isActive === false;
    onUpdateProduct({ ...p, isActive: nextActive });
    showToast(
      nextActive
        ? `"${p.title.slice(0, 24)}..." activado en la tienda`
        : `"${p.title.slice(0, 24)}..." pausado (oculto en tienda)`
    );
  };

  // --- Image Upload & Drag/Drop Helpers with Live Validation ---
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [imageNameInput, setImageNameInput] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isProductDragging, setIsProductDragging] = useState(false);
  const [isExtraImagesDragging, setIsExtraImagesDragging] = useState(false);
  const [webpPreset, setWebpPreset] = useState<WebpCompressionPresetId>('standard');
  const [stagedImages, setStagedImages] = useState<StagedImageValidation[]>([]);
  const [isAnalyzingImages, setIsAnalyzingImages] = useState(false);
  const [isCompressingProductImage, setIsCompressingProductImage] = useState(false);
  const [isCompressingExtraImages, setIsCompressingExtraImages] = useState(false);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [compressionStats, setCompressionStats] = useState<CompressionSessionStats>(() =>
    getCompressionSessionStats()
  );
  const stagedImagesRef = useRef<StagedImageValidation[]>([]);
  stagedImagesRef.current = stagedImages;

  useEffect(() => {
    setCompressionStats(getCompressionSessionStats());
    return subscribeCompressionSessionStats(() => {
      setCompressionStats(getCompressionSessionStats());
    });
  }, []);

  useEffect(() => {
    return () => {
      stagedImagesRef.current.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, []);

  useEffect(() => {
    const preventWindowDrag = (e: DragEvent) => {
      e.preventDefault();
    };
    window.addEventListener('dragover', preventWindowDrag);
    window.addEventListener('drop', preventWindowDrag);
    return () => {
      window.removeEventListener('dragover', preventWindowDrag);
      window.removeEventListener('drop', preventWindowDrag);
    };
  }, []);

  const handleFilesSelected = async (
    files: FileList | File[] | null,
    dataTransfer?: DataTransfer
  ) => {
    const fileArray = files ? Array.from(files) : [];

    if (fileArray.length === 0 && dataTransfer) {
      const draggedUrl = extractDraggedImageUrl(dataTransfer);
      if (draggedUrl) {
        onAddImage({
          id: `img-${Date.now()}`,
          name: 'Imagen arrastrada',
          dataUrl: draggedUrl,
          uploadedAt: new Date().toLocaleDateString('es-AR'),
        });
        showToast('Imagen agregada a la galería desde enlace');
        return;
      }
      showToast('No se detectó archivo de imagen. Tocá el cuadro para elegir desde tu galería.');
      return;
    }

    if (fileArray.length === 0) return;

    setIsAnalyzingImages(true);
    try {
      const analyzed = await Promise.all(
        fileArray.map((file, idx) => inspectAndStageImageFile(file, idx, webpPreset))
      );
      if (!isDashboardMountedRef.current) {
        analyzed.forEach((a) => {
          if (a.previewUrl) URL.revokeObjectURL(a.previewUrl);
        });
        return;
      }
      setStagedImages((prev) => [...analyzed, ...prev]);
      const validCount = analyzed.filter((a) => a.severity !== 'error').length;
      const errorCount = analyzed.length - validCount;
      if (errorCount > 0 && validCount === 0) {
        showToast('Archivo rechazado: revisá el formato o el límite de peso (máx. 10 MB).');
      } else if (errorCount > 0) {
        showToast(
          `${validCount} previsualizadas (${errorCount} con error). Revisá antes de subir.`
        );
      } else {
        showToast(
          validCount === 1
            ? 'Imagen analizada. Confirmá para guardarla en la galería.'
            : `${validCount} imágenes analizadas. Confirmá para guardarlas en la galería.`
        );
      }
    } finally {
      if (isDashboardMountedRef.current) {
        setIsAnalyzingImages(false);
      }
    }
  };

  const handleRemoveStagedImage = (id: string) => {
    setStagedImages((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleClearStagedImages = () => {
    setStagedImages((prev) => {
      prev.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
      return [];
    });
  };

  const handleCommitStagedImages = () => {
    const uploadable = stagedImages.filter(
      (item) => item.severity !== 'error' && item.compressedDataUrl
    );
    if (uploadable.length === 0) {
      showToast('No hay imágenes válidas para guardar en la galería');
      return;
    }
    const today = new Date().toLocaleDateString('es-AR');
    uploadable.forEach((item, idx) => {
      onAddImage({
        id: `img-${Date.now()}-${idx}`,
        name: item.name.trim() || `Imagen ${idx + 1}`,
        dataUrl: item.compressedDataUrl!,
        uploadedAt: today,
      });
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
    setStagedImages((prev) => prev.filter((item) => item.severity === 'error'));
    showToast(
      uploadable.length === 1
        ? 'Imagen subida a la galería'
        : `${uploadable.length} imágenes subidas a la galería`
    );
  };

  const handlePasteImage = (e: React.ClipboardEvent, assignToProduct = false) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const files: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const f = items[i].getAsFile();
        if (f) files.push(f);
      }
    }
    if (files.length > 0) {
      e.preventDefault();
      if (assignToProduct) {
        void handleProductDirectImageUpload(files);
      } else {
        void handleFilesSelected(files);
      }
    }
  };

  const handleAddImageByUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawUrl = imageUrlInput.trim();
    if (!rawUrl) return;

    let finalUrl = rawUrl;
    let savingsNote = '';
    if (rawUrl.startsWith('data:image/')) {
      try {
        const presetCfg = WEBP_COMPRESSION_PRESETS[webpPreset];
        const compressed = await compressDataUrlForFirestore(rawUrl, {
          maxDimension: presetCfg.maxDimension,
          maxChars: 400_000,
          optimizeNonWebpAboveChars: 36_000,
        });
        if (compressed.dataUrl) {
          finalUrl = compressed.dataUrl;
          if (compressed.savingsPct > 0) {
            savingsNote = ` (WebP -${compressed.savingsPct}%)`;
          }
        }
      } catch {
        // Usar URL original si falla la decodificación
      }
    }

    onAddImage({
      id: `img-${Date.now()}`,
      name: imageNameInput.trim() || 'Imagen externa',
      dataUrl: finalUrl,
      uploadedAt: new Date().toLocaleDateString('es-AR'),
    });
    setImageUrlInput('');
    setImageNameInput('');
    showToast(`Imagen agregada a la galería${savingsNote}`);
  };

  // --- Create / Edit Single Product ---
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodTitle, setProdTitle] = useState('');
  const [prodCategory, setProdCategory] = useState(firstCatId);
  const [prodPrice, setProdPrice] = useState('');
  const [prodOriginalPrice, setProdOriginalPrice] = useState('');
  const [prodStock, setProdStock] = useState('25');
  const [prodWholesaleNote, setProdWholesaleNote] = useState('Pack mayorista (5+ u.): 15% OFF');
  const [prodInstallments, setProdInstallments] = useState(6);
  const [prodIsFull, setProdIsFull] = useState(true);
  const [prodFreeShipping, setProdFreeShipping] = useState(true);
  const [prodOfferBadgeColor, setProdOfferBadgeColor] = useState('');
  const [prodFreeShippingBadgeColor, setProdFreeShippingBadgeColor] = useState('');
  const [prodCardBackground, setProdCardBackground] = useState<
    ProductCardBackgroundConfig | undefined
  >(undefined);
  const [prodIsActive, setProdIsActive] = useState(true);
  const [prodVariants, setProdVariants] = useState<string[]>([]);
  const [variantInput, setVariantInput] = useState('');
  const [prodImage, setProdImage] = useState(
    uploadedImages[0]?.dataUrl || DEFAULT_FALLBACK_IMAGE
  );
  const [prodImageStats, setProdImageStats] = useState<{
    width: number;
    height: number;
    bytes: number | null;
    format?: 'webp' | 'jpeg' | 'svg';
    savingsPct?: number;
    error?: string;
    warning?: string;
  }>({ width: 0, height: 0, bytes: null });
  const [prodAdditionalImages, setProdAdditionalImages] = useState<string[]>([]);
  const [extraImageUrlInput, setExtraImageUrlInput] = useState('');
  const [prodVideoUrl, setProdVideoUrl] = useState('');
  const [videoUploadProgress, setVideoUploadProgress] = useState<number | null>(null);
  const [prodVideoMeta, setProdVideoMeta] = useState<VideoFileMetadata | null>(null);
  const [prodVideoSource, setProdVideoSource] = useState<
    CloudVideoSourceKind | 'external' | null
  >(null);
  const [isProductVideoDragging, setIsProductVideoDragging] = useState(false);
  const [prodDescription, setProdDescription] = useState('');
  const [prodSeoMetaDescription, setProdSeoMetaDescription] = useState('');
  const [prodSeoTags, setProdSeoTags] = useState<string[]>([]);
  const [seoTagInput, setSeoTagInput] = useState('');
  const [isGeneratingProductSeo, setIsGeneratingProductSeo] = useState(false);
  const [productSeoError, setProductSeoError] = useState<string | null>(null);

  const resetProductForm = () => {
    revokeUnsavedVideoBlobs();
    setEditingProductId(null);
    setProdTitle('');
    setProdCategory(firstCatId);
    setProdPrice('');
    setProdOriginalPrice('');
    setProdStock('25');
    setProdWholesaleNote('Pack mayorista (5+ u.): 15% OFF');
    setProdInstallments(6);
    setProdIsFull(true);
    setProdFreeShipping(true);
    setProdOfferBadgeColor('');
    setProdFreeShippingBadgeColor('');
    setProdCardBackground(undefined);
    setProdIsActive(true);
    setProdVariants([]);
    setVariantInput('');
    setProdImage(uploadedImages[0]?.dataUrl || DEFAULT_FALLBACK_IMAGE);
    setProdImageStats({ width: 0, height: 0, bytes: null });
    setProdAdditionalImages([]);
    setExtraImageUrlInput('');
    setProdVideoUrl('');
    setVideoUploadProgress(null);
    setProdVideoMeta(null);
    setProdVideoSource(null);
    setProdDescription('');
    setProdSeoMetaDescription('');
    setProdSeoTags([]);
    setSeoTagInput('');
    setProductSeoError(null);
  };

  const handleLoadProductIntoEditor = (product: Product) => {
    setEditingProductId(product.id);
    setProdTitle(product.title);
    setProdCategory(product.category);
    setProdPrice(String(product.price));
    setProdOriginalPrice(product.originalPrice ? String(product.originalPrice) : '');
    setProdStock(String(product.stock));
    setProdWholesaleNote(product.wholesaleNote || '');
    setProdInstallments(product.installments.quantity || 6);
    setProdIsFull(product.isFull);
    setProdFreeShipping(product.freeShipping);
    setProdOfferBadgeColor(product.offerBadgeColor || '');
    setProdFreeShippingBadgeColor(product.freeShippingBadgeColor || '');
    setProdCardBackground(product.cardBackground);
    setProdIsActive(product.isActive !== false);
    setProdVariants(product.variants || []);
    setProdImage(product.image);
    const extras = (product.additionalImages || []).filter(
      (img) => Boolean(img) && img !== product.image
    );
    setProdAdditionalImages(Array.from(new Set(extras)));
    setExtraImageUrlInput('');
    setProdVideoUrl(product.videoUrl || '');
    setVideoUploadProgress(null);
    setProdVideoMeta(null);
    setProdVideoSource(
      product.videoUrl
        ? isFirebaseStorageUrl(product.videoUrl)
          ? 'firebase-storage'
          : product.videoUrl.startsWith('data:video/')
          ? 'local-dataurl'
          : product.videoUrl.startsWith('blob:')
          ? 'session-blob'
          : 'external'
        : null
    );
    setProdDescription(product.description);
    setProdSeoMetaDescription(product.seoMetaDescription || '');
    setProdSeoTags(Array.isArray(product.seoTags) ? product.seoTags : []);
    setSeoTagInput('');
    setProductSeoError(null);
    setActiveSection('catalog-create');
    setCatalogMenuExpanded(true);
  };

  const handleAddVariantTag = () => {
    const clean = variantInput.trim();
    if (!clean) return;
    if (!prodVariants.includes(clean)) {
      setProdVariants((prev) => [...prev, clean]);
    }
    setVariantInput('');
  };

  const handleAddSeoTag = () => {
    const parts = seoTagInput
      .split(',')
      .map((part) => part.replace(/^#+/, '').trim().slice(0, 80))
      .filter(Boolean);
    if (parts.length === 0) return;
    setProdSeoTags((prev) => {
      const seen = new Set(prev.map((t) => t.toLowerCase()));
      const next = [...prev];
      for (const p of parts) {
        if (!seen.has(p.toLowerCase()) && next.length < 20) {
          seen.add(p.toLowerCase());
          next.push(p);
        }
      }
      return next;
    });
    setSeoTagInput('');
  };

  const handleGenerateProductSeo = async () => {
    const title = prodTitle.trim();
    const description = prodDescription.trim();
    if (title.length < 2 && description.length < 2) {
      const msg =
        'Completá al menos el nombre o una descripción del producto para generar SEO con Gemini.';
      setProductSeoError(msg);
      showToast(msg);
      return;
    }

    const catObj = selectableCategories.find((c) => c.id === prodCategory);
    const categoryLabel = catObj?.label || '';

    seoAbortRef.current?.abort();
    const controller = new AbortController();
    seoAbortRef.current = controller;

    setIsGeneratingProductSeo(true);
    setProductSeoError(null);
    try {
      const headers = await getFirebaseAuthHeaders({
        'Content-Type': 'application/json',
      });
      const response = await workerFetchJson<{
        ok?: boolean;
        error?: string;
        result?: {
          metaDescription?: string;
          seoTags?: string[];
        };
      }>('/api/gemini/product-seo', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title,
          description,
          categoryLabel,
        }),
        signal: controller.signal,
      });
      if (!isDashboardMountedRef.current || controller.signal.aborted) return;

      const payload = response.data;
      if (!response.ok || !payload?.ok || !payload.result) {
        throw new Error(
          payload?.error || 'No se pudo generar el SEO del producto con Gemini.'
        );
      }

      if (payload.result.metaDescription) {
        setProdSeoMetaDescription(payload.result.metaDescription);
      }
      if (Array.isArray(payload.result.seoTags)) {
        setProdSeoTags(payload.result.seoTags);
      }
      showToast('Meta descripción y etiquetas SEO generadas con Gemini');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (!isDashboardMountedRef.current) return;
      const msg =
        err instanceof Error
          ? err.message
          : 'Error al generar SEO con Gemini.';
      setProductSeoError(msg);
      showToast(msg);
    } finally {
      if (seoAbortRef.current === controller) {
        seoAbortRef.current = null;
      }
      if (isDashboardMountedRef.current) {
        setIsGeneratingProductSeo(false);
      }
    }
  };

  const handleProductDirectImageUpload = async (
    files: FileList | File[] | null,
    dataTransfer?: DataTransfer
  ) => {
    const fileArray = files ? Array.from(files) : [];
    const file = fileArray[0];

    if (!file && dataTransfer) {
      const draggedUrl = extractDraggedImageUrl(dataTransfer);
      if (draggedUrl) {
        let finalUrl = draggedUrl;
        let savingsPct = 0;
        let compressedBytes: number | null = estimateDataUrlBytes(draggedUrl);
        if (draggedUrl.startsWith('data:image/')) {
          setIsCompressingProductImage(true);
          try {
            const presetCfg = WEBP_COMPRESSION_PRESETS[webpPreset];
            const res = await compressDataUrlForFirestore(draggedUrl, {
              maxDimension: presetCfg.maxDimension,
              maxChars: 270_000,
              optimizeNonWebpAboveChars: 36_000,
            });
            finalUrl = res.dataUrl;
            savingsPct = res.savingsPct;
            compressedBytes = res.compressedBytes;
          } catch {
            // Mantener origen
          } finally {
            setIsCompressingProductImage(false);
          }
        }
        onAddImage({
          id: `img-${Date.now()}`,
          name: 'Imagen de producto',
          dataUrl: finalUrl,
          uploadedAt: new Date().toLocaleDateString('es-AR'),
        });
        setProdImage(finalUrl);
        setProdImageStats({
          width: 0,
          height: 0,
          bytes: compressedBytes,
          format: finalUrl.startsWith('data:image/webp') ? 'webp' : undefined,
          savingsPct: savingsPct > 0 ? savingsPct : undefined,
        });
        showToast(
          savingsPct > 0
            ? `Imagen comprimida (WebP -${savingsPct}%) y asignada al producto`
            : 'Imagen asignada al producto'
        );
        return;
      }
    }

    if (!file) return;
    if (!isSupportedImageFile(file)) {
      const msg = `Formato no compatible: "${file.name}"`;
      setProdImageStats((prev) => ({ ...prev, error: msg, warning: undefined }));
      showToast(msg);
      return;
    }

    setIsCompressingProductImage(true);
    try {
      const staged = await inspectAndStageImageFile(file, 0, webpPreset);
      if (staged.previewUrl) URL.revokeObjectURL(staged.previewUrl);
      if (!isDashboardMountedRef.current) return;

      if (staged.severity === 'error' || !staged.compressedDataUrl) {
        const errMsg = staged.messages[0] || 'No se pudo procesar la imagen.';
        setProdImageStats((prev) => ({ ...prev, error: errMsg, warning: undefined }));
        showToast(errMsg);
        return;
      }

      onAddImage({
        id: `img-${Date.now()}`,
        name: staged.name || 'Imagen de producto',
        dataUrl: staged.compressedDataUrl,
        uploadedAt: new Date().toLocaleDateString('es-AR'),
      });
      setProdImage(staged.compressedDataUrl);
      setProdImageStats({
        width: staged.outputWidth || staged.width,
        height: staged.outputHeight || staged.height,
        bytes: staged.compressedBytes ?? staged.originalBytes,
        format: staged.outputFormat,
        savingsPct: staged.savingsPct,
        warning: staged.severity === 'warning' ? staged.messages.join(' ') : undefined,
        error: undefined,
      });
      const savingsNote =
        staged.outputFormat === 'webp' && staged.savingsPct && staged.savingsPct > 0
          ? ` · WebP -${staged.savingsPct}%`
          : '';
      showToast(
        staged.severity === 'warning'
          ? `Imagen optimizada y asignada${savingsNote} (revisá la advertencia)`
          : `Imagen optimizada (${staged.outputWidth || staged.width}×${staged.outputHeight || staged.height} px${savingsNote})`
      );
    } finally {
      if (isDashboardMountedRef.current) {
        setIsCompressingProductImage(false);
      }
    }
  };

  const handleAddExtraProductImages = async (files: FileList | File[] | null) => {
    const fileArray = files ? Array.from(files) : [];
    if (fileArray.length === 0) return;

    setIsCompressingExtraImages(true);
    try {
      const addedUrls: string[] = [];
      let rejectedCount = 0;
      let totalSavedBytes = 0;
      for (const file of fileArray) {
        const staged = await inspectAndStageImageFile(file, addedUrls.length, webpPreset);
        if (staged.previewUrl) URL.revokeObjectURL(staged.previewUrl);
        if (!isDashboardMountedRef.current) return;
        if (staged.severity === 'error' || !staged.compressedDataUrl) {
          rejectedCount++;
          continue;
        }
        if (staged.compressedBytes && staged.originalBytes > staged.compressedBytes) {
          totalSavedBytes += staged.originalBytes - staged.compressedBytes;
        }
        onAddImage({
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: staged.name || 'Foto adicional',
          dataUrl: staged.compressedDataUrl,
          uploadedAt: new Date().toLocaleDateString('es-AR'),
        });
        addedUrls.push(staged.compressedDataUrl);
      }

      if (!isDashboardMountedRef.current) return;

      if (addedUrls.length > 0) {
        setProdAdditionalImages((prev) => Array.from(new Set([...prev, ...addedUrls])));
        const savedLabel =
          totalSavedBytes > 0 ? ` · ahorro ${formatFileBytes(totalSavedBytes)} en WebP` : '';
        showToast(
          rejectedCount > 0
            ? `${addedUrls.length} agregadas (${rejectedCount} rechazadas por formato o >10 MB)${savedLabel}`
            : addedUrls.length === 1
            ? `Foto optimizada y agregada al carrusel${savedLabel}`
            : `${addedUrls.length} fotos optimizadas y agregadas al carrusel${savedLabel}`
        );
      } else {
        showToast('No se pudieron cargar las imágenes (verificá formato o límite de 10 MB)');
      }
    } finally {
      if (isDashboardMountedRef.current) {
        setIsCompressingExtraImages(false);
      }
    }
  };

  const handleAddExtraImageUrl = async () => {
    const rawClean = extraImageUrlInput.trim();
    if (!rawClean) return;

    let finalUrl = rawClean;
    if (rawClean.startsWith('data:image/')) {
      setIsCompressingExtraImages(true);
      try {
        const presetCfg = WEBP_COMPRESSION_PRESETS[webpPreset];
        const res = await compressDataUrlForFirestore(rawClean, {
          maxDimension: presetCfg.maxDimension,
          maxChars: 270_000,
          optimizeNonWebpAboveChars: 36_000,
        });
        finalUrl = res.dataUrl || rawClean;
      } catch {
        finalUrl = rawClean;
      } finally {
        if (isDashboardMountedRef.current) {
          setIsCompressingExtraImages(false);
        }
      }
    }

    if (!isDashboardMountedRef.current) return;
    if (finalUrl !== prodImage && !prodAdditionalImages.includes(finalUrl)) {
      setProdAdditionalImages((prev) => [...prev, finalUrl]);
    }
    setExtraImageUrlInput('');
  };

  const handleProductVideoUpload = async (files: FileList | File[] | null) => {
    const file = files?.[0];
    if (!file) return;
    setVideoUploadProgress(1);
    try {
      const res = await uploadVideoWithSmartFallback(file, {
        folder: 'products',
        onProgress: (pct) => {
          if (isDashboardMountedRef.current) {
            setVideoUploadProgress(pct);
          }
        },
      });
      if (!isDashboardMountedRef.current) {
        if (res.url?.startsWith('blob:')) {
          try {
            URL.revokeObjectURL(res.url);
          } catch {}
        }
        return;
      }
      if (!res.ok || !res.url) {
        showToast(res.message);
        return;
      }
      if (res.url.startsWith('blob:')) {
        revokeUnsavedVideoBlobs(res.url);
        unsavedVideoBlobUrlsRef.current.add(res.url);
      } else {
        revokeUnsavedVideoBlobs();
      }
      setProdVideoUrl(res.url);
      setProdVideoMeta(res.metadata || null);
      setProdVideoSource(res.source);
      showToast(res.message);
    } finally {
      if (isDashboardMountedRef.current) {
        setVideoUploadProgress(null);
      }
    }
  };

  const handleSaveSingleProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingProduct) return;

    const numericPrice = Number(prodPrice);
    const numericOriginal = prodOriginalPrice ? Number(prodOriginalPrice) : undefined;
    const numericStock = Math.max(0, Number(prodStock) || 0);

    if (!prodTitle.trim() || !numericPrice || numericPrice <= 0) {
      showToast('Completá nombre y precio válido');
      return;
    }

    setIsSavingProduct(true);
    try {
      const presetCfg = WEBP_COMPRESSION_PRESETS[webpPreset];
      let finalPrimaryImage = prodImage.trim() || DEFAULT_FALLBACK_IMAGE;
      if (finalPrimaryImage.startsWith('data:image/')) {
        try {
          const compressed = await compressDataUrlForFirestore(finalPrimaryImage, {
            maxDimension: presetCfg.maxDimension,
            maxChars: 270_000,
            optimizeNonWebpAboveChars: 36_000,
          });
          if (compressed.dataUrl) {
            finalPrimaryImage = compressed.dataUrl;
          }
        } catch {
          // Continuar con imagen disponible; firestoreSync vuelve a validar
        }
      }

      const compressedExtras: string[] = [];
      for (const rawExtra of prodAdditionalImages.map((u) => u.trim()).filter(Boolean)) {
        if (rawExtra.startsWith('data:image/')) {
          try {
            const compressed = await compressDataUrlForFirestore(rawExtra, {
              maxDimension: presetCfg.maxDimension,
              maxChars: 270_000,
              optimizeNonWebpAboveChars: 36_000,
            });
            if (compressed.dataUrl) {
              compressedExtras.push(compressed.dataUrl);
              continue;
            }
          } catch {
            // Fallback a original
          }
        }
        compressedExtras.push(rawExtra);
      }

      const catObj = selectableCategories.find((c) => c.id === prodCategory);
      const categoryLabel = catObj?.label || 'General';
      const existing = editingProductId
        ? products.find((p) => p.id === editingProductId)
        : null;

      const specs = existing?.specs ? [...existing.specs] : [
        { name: 'Origen', value: 'Importación directa de fábrica' },
        { name: 'Garantía', value: 'Garantía directa El Pirata CBA' },
      ];

      if (prodVariants.length > 0) {
        const idx = specs.findIndex((s) => s.name === 'Variantes disponibles');
        const specEntry = { name: 'Variantes disponibles', value: prodVariants.join(', ') };
        if (idx >= 0) specs[idx] = specEntry;
        else specs.unshift(specEntry);
      }

      const targetProductId = existing
        ? existing.id
        : `PIR-${Math.floor(1100 + Math.random() * 8800)}`;

      const productPayload: Product = {
        id: targetProductId,
        title: prodTitle.trim(),
        price: numericPrice,
        originalPrice:
          numericOriginal && numericOriginal > numericPrice ? numericOriginal : undefined,
        wholesaleNote: prodWholesaleNote.trim() || undefined,
        currency: '$',
        installments: {
          quantity: prodInstallments,
          amount: Math.round(numericPrice / Math.max(1, prodInstallments)),
          hasInterest: false,
        },
        image: finalPrimaryImage,
        additionalImages: Array.from(
          new Set([finalPrimaryImage, ...compressedExtras])
        ),
        videoUrl: prodVideoUrl.trim() || undefined,
        category: prodCategory,
        categoryLabel,
        condition: 'Importado Directo',
        soldQuantity: existing ? existing.soldQuantity : 0,
        rating: existing ? existing.rating : 5.0,
        reviewCount: existing ? existing.reviewCount : 0,
        isFull: prodIsFull,
        freeShipping: prodFreeShipping,
        offerBadgeColor: sanitizeHexColor(prodOfferBadgeColor),
        freeShippingBadgeColor: sanitizeHexColor(prodFreeShippingBadgeColor),
        shippingEstimation: prodIsFull
          ? 'Despacho inmediato desde Córdoba'
          : 'Envío en 24/48 hs hábiles',
        isBestSeller: existing?.isBestSeller ?? false,
        isActive: prodIsActive,
        variants: prodVariants,
        stock: numericStock,
        seller: existing
          ? existing.seller
          : {
              name: `${storeSettings.storeName} · IMPORTACIONES`,
              level: 'Importador Directo Verificado',
              reputationScore: 5,
              salesLast60Days: 3250,
              goodAttention: true,
              dispatchOnTime: true,
            },
        specs,
        description:
          prodDescription.trim() ||
          'Artículo importado directamente por El Pirata CBA. Disponible para venta minorista y mayorista.',
        seoMetaDescription: prodSeoMetaDescription.trim() || undefined,
        seoTags: prodSeoTags.map((t) => t.trim()).filter(Boolean),
        cardBackground:
          prodCardBackground ??
          (() => {
            const storeBg = normalizeProductCardBackground(
              storeSettings.productCardBackground
            );
            if (storeBg?.cardBgColor) {
              return storeBg;
            }
            const thematic = resolveThematicCardBackgroundForProduct({
              id: targetProductId,
              category: prodCategory,
              categoryLabel,
              title: prodTitle.trim(),
              description: prodDescription.trim(),
            });
            const isDark = resolveCardBackgroundVisual(thematic).resolvedTone === 'dark';
            return {
              ...thematic,
              palettePresetId: storeBg?.palettePresetId || 'flash-amber-soft',
              cardBorderColor:
                storeBg?.cardBorderColor || (isDark ? '#FACC1566' : '#FDE68A'),
            };
          })(),
      };

      if (existing) {
        onUpdateProduct(productPayload);
        showToast('Producto optimizado y actualizado en el catálogo');
      } else {
        onAddProduct(productPayload);
        showToast('¡Producto optimizado y publicado en el catálogo!');
      }
      const savedVideoUrl = prodVideoUrl.trim();
      if (savedVideoUrl.startsWith('blob:')) {
        unsavedVideoBlobUrlsRef.current.delete(savedVideoUrl);
        revokeUnsavedVideoBlobs(savedVideoUrl);
      } else {
        revokeUnsavedVideoBlobs();
      }
      resetProductForm();
      setActiveSection('catalog-list');
    } finally {
      if (isDashboardMountedRef.current) {
        setIsSavingProduct(false);
      }
    }
  };

  // --- Bulk Product Importer ---
  const [csvText, setCsvText] = useState('');
  const csvFileInputRef = useRef<HTMLInputElement>(null);
  const [batchRows, setBatchRows] = useState<BatchRow[]>([
    {
      tempId: 'row-1',
      title: '',
      category: firstCatId,
      price: '',
      stock: '20',
      wholesaleNote: 'Llevando 5+ u.: 15% OFF',
      image: uploadedImages[0]?.dataUrl || DEFAULT_FALLBACK_IMAGE,
    },
    {
      tempId: 'row-2',
      title: '',
      category: firstCatId,
      price: '',
      stock: '20',
      wholesaleNote: 'Llevando 5+ u.: 15% OFF',
      image: uploadedImages[0]?.dataUrl || DEFAULT_FALLBACK_IMAGE,
    },
  ]);

  const handleAddBatchRow = () => {
    setBatchRows((prev) => [
      ...prev,
      {
        tempId: `row-${Date.now()}`,
        title: '',
        category: firstCatId,
        price: '',
        stock: '20',
        wholesaleNote: 'Pack mayorista disponible',
        image: uploadedImages[0]?.dataUrl || DEFAULT_FALLBACK_IMAGE,
      },
    ]);
  };

  const buildProductFromQuickFields = (fields: {
    title: string;
    category: string;
    price: number;
    stock: number;
    wholesaleNote?: string;
    image?: string;
  }): Product => {
    const catMatch =
      selectableCategories.find((c) => c.id === fields.category) ||
      selectableCategories.find(
        (c) => c.label.toLowerCase() === fields.category.toLowerCase()
      ) ||
      selectableCategories[0];

    const generatedId = `PIR-${Math.floor(1100 + Math.random() * 8800)}-${Math.floor(Math.random() * 99)}`;

    return {
      id: generatedId,
      title: fields.title.trim(),
      price: fields.price,
      wholesaleNote: fields.wholesaleNote?.trim() || undefined,
      currency: '$',
      installments: {
        quantity: 6,
        amount: Math.round(fields.price / 6),
        hasInterest: false,
      },
      image: fields.image || DEFAULT_FALLBACK_IMAGE,
      additionalImages: [fields.image || DEFAULT_FALLBACK_IMAGE],
      category: catMatch?.id || 'electronica',
      categoryLabel: catMatch?.label || 'Electrónica y Gadgets',
      condition: 'Importado Directo',
      soldQuantity: 0,
      rating: 5.0,
      reviewCount: 0,
      isFull: true,
      freeShipping: true,
      shippingEstimation: 'Despacho inmediato desde Córdoba',
      isBestSeller: false,
      isActive: true,
      stock: fields.stock,
      seller: {
        name: `${storeSettings.storeName} · IMPORTACIONES`,
        level: 'Importador Directo Verificado',
        reputationScore: 5,
        salesLast60Days: 3250,
        goodAttention: true,
        dispatchOnTime: true,
      },
      specs: [{ name: 'Origen', value: 'Importación directa de China' }],
      description:
        'Artículo cargado al catálogo de El Pirata CBA. Venta minorista y mayorista con envíos desde Córdoba.',
      cardBackground: (() => {
        const storeBg = normalizeProductCardBackground(
          storeSettings.productCardBackground
        );
        if (storeBg?.cardBgColor) {
          return storeBg;
        }
        const thematic = resolveThematicCardBackgroundForProduct({
          id: generatedId,
          category: catMatch?.id || 'electronica',
          categoryLabel: catMatch?.label || 'Electrónica y Gadgets',
          title: fields.title.trim(),
        });
        const isDark = resolveCardBackgroundVisual(thematic).resolvedTone === 'dark';
        return {
          ...thematic,
          palettePresetId: storeBg?.palettePresetId || 'flash-amber-soft',
          cardBorderColor:
            storeBg?.cardBorderColor || (isDark ? '#FACC1566' : '#FDE68A'),
        };
      })(),
    };
  };

  const handleSaveBatchRows = () => {
    const valid = batchRows.filter((r) => r.title.trim() && Number(r.price) > 0);
    if (valid.length === 0) {
      showToast('Completá al menos una fila con título y precio');
      return;
    }

    const newProducts = valid.map((r) =>
      buildProductFromQuickFields({
        title: r.title,
        category: r.category,
        price: Number(r.price),
        stock: Math.max(0, Number(r.stock) || 10),
        wholesaleNote: r.wholesaleNote,
        image: r.image,
      })
    );

    onAddProductsBulk(newProducts);
    setBatchRows([
      {
        tempId: `row-${Date.now()}`,
        title: '',
        category: firstCatId,
        price: '',
        stock: '20',
        wholesaleNote: 'Llevando 5+ u.: 15% OFF',
        image: uploadedImages[0]?.dataUrl || DEFAULT_FALLBACK_IMAGE,
      },
    ]);
    showToast(`¡Se cargaron ${newProducts.length} productos al catálogo!`);
    setActiveSection('catalog-list');
  };

  const handleImportCsv = () => {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      showToast('Pegá líneas CSV o cargá un archivo primero');
      return;
    }

    const parsed: Product[] = [];
    for (const line of lines) {
      if (line.toLowerCase().startsWith('titulo;') || line.toLowerCase().startsWith('titulo,')) {
        continue;
      }
      const sep = line.includes(';') ? ';' : ',';
      const cols = line.split(sep).map((c) => c.trim());
      const [title, category, priceRaw, stockRaw, wholesaleNote, imageUrl] = cols;
      const price = Number((priceRaw || '').replace(/[^0-9.]/g, ''));
      const stock = Math.max(0, Number(stockRaw) || 15);
      if (title && price > 0) {
        parsed.push(
          buildProductFromQuickFields({
            title,
            category: category || firstCatId,
            price,
            stock,
            wholesaleNote,
            image: imageUrl || uploadedImages[0]?.dataUrl || DEFAULT_FALLBACK_IMAGE,
          })
        );
      }
    }

    if (parsed.length === 0) {
      showToast('No se encontraron filas válidas (formato: Título;Categoría;Precio;Stock)');
      return;
    }

    onAddProductsBulk(parsed);
    setCsvText('');
    showToast(`¡${parsed.length} productos importados correctamente!`);
    setActiveSection('catalog-list');
  };

  const handleDownloadCsvTemplate = () => {
    const template = [
      'Titulo;Categoria;Precio;Stock;NotaMayorista',
      `Auriculares Bluetooth TWS Pro;${firstCatId};34900;50;Pack x10 u.: 20% OFF`,
      `Linterna Tactica LED Recargable;iluminacion;22500;80;Caja x12 u.: 18% OFF`,
    ].join('\n');
    const blob = new Blob([template], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'plantilla_productos_el_pirata.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvFileUpload = (files: FileList | null) => {
    if (!files || !files[0]) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result || ''));
      showToast('Archivo CSV cargado. Revisá y confirmá la importación.');
    };
    reader.readAsText(files[0]);
  };

  // --- Categories ---
  const [newCategoryLabel, setNewCategoryLabel] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatLabel, setEditingCatLabel] = useState('');

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newCategoryLabel.trim();
    if (!label) return;
    let id = slugifyCategory(label) || `cat-${Date.now()}`;
    if (categories.some((c) => c.id === id)) {
      id = `${id}-${Date.now().toString().slice(-3)}`;
    }
    onAddCategory({ id, label });
    setNewCategoryLabel('');
    showToast(`Categoría "${label}" creada`);
  };

  const pendingOrdersCount = useMemo(
    () =>
      allOrders.filter(
        (o) =>
          o.status === 'Pendiente' ||
          o.status === 'En preparación' ||
          o.status === 'Preparando envío'
      ).length,
    [allOrders]
  );
  const pendingQuestionsCount = useMemo(
    () => mergedAdminQuestions.filter((q) => !q.answer || !q.answer.trim()).length,
    [mergedAdminQuestions]
  );

  const isCatalogSection = activeSection.startsWith('catalog-');
  const isBannersSection = activeSection === 'banners';

  const promoBlocksCount = useMemo(
    () => resolvePromoGridBlocks(promoBannerConfig).length,
    [promoBannerConfig]
  );

  const benefitStripStatusLabel = useMemo(() => {
    const p = sanitizePirataPlusConfig(promoBannerConfig.pirataPlusBanner);
    const h = clampBenefitStripCount(p.homeCount, p.enabled === false ? 0 : 1);
    const c = clampBenefitStripCount(p.categoryCount, p.enabled === false ? 0 : 1);
    return h === 0 && c === 0 ? 'OFF' : `P:${h} · C:${c}`;
  }, [promoBannerConfig.pirataPlusBanner]);

  const navigateTo = useCallback(
    (section: AdminSection | 'banners-home' | 'banners-category') => {
      if (section === 'banners-home') {
        setActiveSection('banners');
        setActiveBannerTab('hero-main');
        setBannersMenuExpanded(true);
      } else if (section === 'banners-category') {
        setActiveSection('banners');
        setActiveBannerTab('category');
        setBannersMenuExpanded(true);
      } else {
        setActiveSection(section);
        if (section.startsWith('catalog-')) {
          setCatalogMenuExpanded(true);
        } else if (section === 'banners') {
          setBannersMenuExpanded(true);
        }
      }
      setMobileSidebarOpen(false);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    []
  );

  const navigateToBannerTab = useCallback(
    (
      tab:
        | 'hero-main'
        | 'hero-grid'
        | 'pirata-plus'
        | 'promo-blocks'
        | 'home-categories'
        | 'category'
    ) => {
      setActiveBannerTab(tab);
      setActiveSection('banners');
      setBannersMenuExpanded(true);
      setMobileSidebarOpen(false);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    []
  );

  const openCreateNewProduct = () => {
    resetProductForm();
    navigateTo('catalog-create');
  };

  const breadcrumbLabels: Record<AdminSection, string> = {
    dashboard: 'Principal / Inicio',
    'catalog-list': 'Catálogo / Editar productos',
    'catalog-create': editingProductId
      ? 'Catálogo / Editar producto'
      : 'Catálogo / Agregar producto',
    'catalog-bulk': 'Catálogo / Carga Masiva',
    'catalog-images': 'Catálogo / Galería de Imágenes',
    'catalog-categories': 'Catálogo / Categorías',
    orders: 'Operación / Ventas y Pedidos',
    questions: 'Operación / Preguntas y Respuestas',
    customers: 'Operación / Clientes',
    banners:
      activeBannerTab === 'hero-main'
        ? 'Diseño / Banners / Banner Hero'
        : activeBannerTab === 'hero-grid'
        ? 'Diseño / Banners / Cuadrícula 4 Bloques'
        : activeBannerTab === 'pirata-plus'
        ? 'Diseño / Banners / Franjas Beneficios'
        : activeBannerTab === 'promo-blocks'
        ? 'Diseño / Banners / Bloques Promo'
        : activeBannerTab === 'home-categories'
        ? 'Diseño / Banners / Categorías en Portada'
        : 'Diseño / Banners / Por Categoría',
    'email-templates': 'Comunicación / Plantillas de Email',
    'email-credentials': 'Comunicación / Proveedores de Email',
    'pirata-info': 'Tienda / Datos del Pirata',
    seo: 'Diseño / SEO y Metaetiquetas',
    settings: 'Tienda / Configuración',
  };

  const formatMoney = (amount: number) => {
    const val = storeSettings.currency === 'USD' ? Math.round(amount / 1150) : amount;
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: storeSettings.currency,
      maximumFractionDigits: 0,
    }).format(val);
  };

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
      <div className="p-4 space-y-5 overflow-y-auto">
        {/* Brand Block */}
        <div className="flex items-center gap-3 px-2 pb-4 border-b border-slate-200 dark:border-slate-800">
          <img
            src="/assets/aistudio/1794456050777_22d370c3.jpg"
            alt={storeSettings.storeName}
            className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
          />
          <div className="min-w-0">
            <span className="font-extrabold text-sm text-slate-900 dark:text-white block truncate">
              {storeSettings.storeName}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              Panel Administrador
            </span>
          </div>
        </div>

        {/* Hierarchical Navigation Links */}
        <nav aria-label="Navegación principal del panel" className="space-y-5 text-xs font-semibold">
          {/* Grupo 1: Principal */}
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Principal
            </p>
            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className={`w-full min-h-[40px] flex items-center gap-3 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeSection === 'dashboard'
                  ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span>Inicio</span>
            </button>
          </div>

          {/* Grupo 2: Operación y Ventas */}
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Operación
            </p>
            <button
              type="button"
              onClick={() => navigateTo('orders')}
              className={`w-full min-h-[40px] flex items-center justify-between px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeSection === 'orders'
                  ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span className="truncate">Ventas y Pedidos</span>
              </span>
              {pendingOrdersCount > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums shrink-0 ${
                    activeSection === 'orders'
                      ? 'bg-[#4BA2B6]/15 text-[#4BA2B6] border border-[#4BA2B6]/30'
                      : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                  }`}
                >
                  {pendingOrdersCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigateTo('questions')}
              className={`w-full min-h-[40px] flex items-center justify-between px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeSection === 'questions'
                  ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span className="truncate">Preguntas</span>
              </span>
              {pendingQuestionsCount > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums shrink-0 ${
                    activeSection === 'questions'
                      ? 'bg-[#4BA2B6]/15 text-[#4BA2B6] border border-[#4BA2B6]/30'
                      : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                  }`}
                >
                  {pendingQuestionsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigateTo('customers')}
              className={`w-full min-h-[40px] flex items-center gap-3 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeSection === 'customers'
                  ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>Clientes</span>
            </button>
          </div>

          {/* Grupo 3: Catálogo (Accordion con todos los submódulos) */}
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Catálogo
            </p>
            <button
              type="button"
              onClick={() => setCatalogMenuExpanded((prev) => !prev)}
              aria-expanded={catalogMenuExpanded}
              className={`w-full min-h-[40px] flex items-center justify-between gap-2 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                isCatalogSection
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Package className="w-4 h-4 shrink-0 text-[#4BA2B6]" />
                <span className="truncate">Catálogo de Productos</span>
              </span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform ${
                  catalogMenuExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>

            {catalogMenuExpanded && (
              <div className="pl-3 ml-3 border-l border-slate-200 dark:border-slate-800 space-y-1">
                <button
                  type="button"
                  onClick={() => navigateTo('catalog-list')}
                  className={`w-full min-h-[36px] flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                    activeSection === 'catalog-list'
                      ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-[#4BA2B6]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Edit3 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Editar productos</span>
                  </span>
                  <span className="tabular-nums opacity-80 shrink-0">{products.length}</span>
                </button>

                <button
                  type="button"
                  onClick={openCreateNewProduct}
                  className={`w-full min-h-[36px] flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                    activeSection === 'catalog-create'
                      ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-[#4BA2B6]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <PackagePlus className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Agregar producto</span>
                  </span>
                  {editingProductId && activeSection === 'catalog-create' && (
                    <span className="text-[10px] font-bold text-[#4BA2B6] shrink-0">Ed.</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('catalog-bulk')}
                  className={`w-full min-h-[36px] flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                    activeSection === 'catalog-bulk'
                      ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-[#4BA2B6]'
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Carga masiva</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('catalog-images')}
                  className={`w-full min-h-[36px] flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                    activeSection === 'catalog-images'
                      ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-[#4BA2B6]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Upload className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Galería de imágenes</span>
                  </span>
                  <span className="tabular-nums opacity-80 shrink-0">{uploadedImages.length}</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('catalog-categories')}
                  className={`w-full min-h-[36px] flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                    activeSection === 'catalog-categories'
                      ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-[#4BA2B6]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <FolderTree className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Categorías</span>
                  </span>
                  <span className="tabular-nums opacity-80 shrink-0">
                    {selectableCategories.length}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Grupo 4: Diseño y Marketing */}
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Diseño y Marketing
            </p>
            <button
              type="button"
              onClick={() => setBannersMenuExpanded((prev) => !prev)}
              aria-expanded={bannersMenuExpanded}
              className={`w-full min-h-[40px] flex items-center justify-between gap-2 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                isBannersSection
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Images className="w-4 h-4 shrink-0 text-[#4BA2B6]" />
                <span className="truncate">Gestión de Banners</span>
              </span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform ${
                  bannersMenuExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>

            {bannersMenuExpanded && (
              <div className="pl-3 ml-3 border-l border-slate-200 dark:border-slate-800 space-y-1">
                {(
                  [
                    { id: 'hero-main', label: 'Banner Hero', icon: Images },
                    { id: 'hero-grid', label: 'Cuadrícula 4 Bloques', icon: Monitor },
                    { id: 'pirata-plus', label: 'Franjas Beneficios', icon: Sparkles },
                    { id: 'promo-blocks', label: 'Bloques Promo', icon: LayoutGrid },
                    { id: 'home-categories', label: 'Cat. en Portada', icon: Layers },
                    { id: 'category', label: 'Por Categoría', icon: SlidersHorizontal },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const isActiveSub =
                    activeSection === 'banners' && activeBannerTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateToBannerTab(item.id)}
                      className={`w-full min-h-[36px] flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                        isActiveSub
                          ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-[#4BA2B6]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => navigateTo('seo')}
              className={`w-full min-h-[40px] flex items-center gap-3 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeSection === 'seo'
                  ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Globe className="w-4 h-4 shrink-0" />
              <span className="truncate">SEO y Metaetiquetas</span>
            </button>
          </div>

          {/* Grupo 5: Comunicación y Tienda */}
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Comunicación y Tienda
            </p>
            <button
              type="button"
              onClick={() => navigateTo('email-templates')}
              className={`w-full min-h-[40px] flex items-center gap-3 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeSection === 'email-templates'
                  ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Mail className="w-4 h-4 shrink-0" />
              <span className="truncate">Plantillas de Email</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('email-credentials')}
              className={`w-full min-h-[40px] flex items-center gap-3 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeSection === 'email-credentials'
                  ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <KeyRound className="w-4 h-4 shrink-0" />
              <span className="truncate">Proveedores de Email</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('pirata-info')}
              className={`w-full min-h-[40px] flex items-center gap-3 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeSection === 'pirata-info'
                  ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Store className="w-4 h-4 shrink-0" />
              <span className="truncate">Datos del Pirata</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('settings')}
              className={`w-full min-h-[40px] flex items-center gap-3 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                activeSection === 'settings'
                  ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>Configuración</span>
            </button>
          </div>
        </nav>
      </div>

      {/* Bottom Lock Action */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-xs">
        <button
          type="button"
          onClick={onLockAdmin}
          className="glass-btn-danger-outline w-full min-h-[40px] flex items-center justify-center gap-2 px-3 py-2 text-rose-600 dark:text-rose-400 font-semibold rounded-lg cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Bloquear Admin</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex font-sans transition-colors overflow-x-clip">
        {/* Desktop Persistent Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
          {sidebarContent}
        </aside>

        {/* Mobile Collapsible Sidebar Drawer */}
        {mobileSidebarOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden flex bg-black/60 backdrop-blur-[1px] animate-in fade-in"
            onClick={() => setMobileSidebarOpen(false)}
          >
            <div
              className="w-72 max-w-[85vw] h-full animate-in slide-in-from-left duration-200 relative"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                aria-label="Cerrar menú lateral"
                className="glass-btn-icon absolute top-3 right-3 z-10 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              {sidebarContent}
            </div>
          </div>
        )}

        {/* Main SPA Content Column */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Top Bar */}
          <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 pt-[env(safe-area-inset-top)]">
            <div className="px-3 sm:px-6 lg:px-8 min-h-14 sm:min-h-16 py-2 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 basis-[170px]">
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(true)}
                  aria-label="Abrir menú lateral"
                  className="glass-btn-surface lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 shrink-0 cursor-pointer"
                >
                  <Menu className="w-5 h-5" />
                </button>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 min-w-0">
                    <span className="truncate">{storeSettings.storeName}</span>
                    <span className="shrink-0">/</span>
                    <span className="font-semibold text-[#4BA2B6] truncate">
                      {breadcrumbLabels[activeSection]}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Actions: Volver al Panel + Theme Switch + Ver Tienda */}
              <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 max-w-full ml-auto">
                {activeSection !== 'dashboard' && (
                  <button
                    type="button"
                    onClick={() => navigateTo('dashboard')}
                    className="glass-btn-surface min-h-[38px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-slate-700 dark:text-slate-200 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                    <span className="sm:hidden">Panel</span>
                    <span className="hidden sm:inline">Volver al panel</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setDarkMode((prev) => !prev)}
                  title={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                  aria-label={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                  className="glass-btn-surface min-h-[38px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-slate-700 dark:text-slate-200 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {darkMode ? (
                    <>
                      <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="hidden sm:inline">Claro</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-4 h-4 text-slate-700 shrink-0" />
                      <span className="hidden sm:inline">Oscuro</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onExitToStore}
                  className="glass-btn-primary min-h-[38px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 text-xs font-bold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                  <span>Ver Tienda</span>
                </button>
              </div>
            </div>
          </header>

          {/* Active SPA Viewport */}
          <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto pb-[max(2rem,env(safe-area-inset-bottom))]">
            {/* 1. INICIO (DASHBOARD) */}
            {activeSection === 'dashboard' && (
              <AdminOverview
                products={products}
                orders={allOrders}
                weeklySales={WEEKLY_SALES_DATA}
                monthlySales={MONTHLY_SALES_DATA}
                currency={storeSettings.currency}
                darkMode={darkMode}
                onOpenOrderDetail={(order) => {
                  setSelectedOrderDetail(order);
                  navigateTo('orders');
                }}
                onNavigateSection={(sec) => {
                  if (sec === 'catalog-create') {
                    openCreateNewProduct();
                  } else {
                    navigateTo(sec as AdminSection);
                  }
                }}
                onFilterLowStock={() => {
                  setCatalogSearch('');
                  setCatalogCategoryFilter('all');
                  setCatalogStatusFilter('low-stock');
                  navigateTo('catalog-list');
                }}
              />
            )}

            {/* 2A. CATÁLOGO: VER Y EDITAR PRODUCTOS */}
            {activeSection === 'catalog-list' && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                      Catálogo de Productos
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                      Editá precios y stock al instante, pausá artículos o publicá nuevos productos.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 max-w-full">
                    <button
                      type="button"
                      disabled={filteredCatalogProducts.length === 0}
                      onClick={() => {
                        const isFiltered =
                          catalogSearch.trim() !== '' ||
                          catalogCategoryFilter !== 'all' ||
                          catalogStatusFilter !== 'all';
                        const count = exportProductsCatalogToCsv(
                          filteredCatalogProducts,
                          isFiltered ? 'filtrado' : 'completo'
                        );
                        showToast(
                          `Catálogo exportado en CSV (${count} ${count === 1 ? 'producto' : 'productos'})`
                        );
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Download className="w-4 h-4 text-[#0EA5E9]" />
                      <span>Exportar CSV ({filteredCatalogProducts.length})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        resetProductForm();
                        navigateTo('catalog-create');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Nuevo Producto</span>
                    </button>
                  </div>
                </div>

                {/* Search + Category + Status Filters */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                  <div className="flex flex-col md:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        inputMode="search"
                        value={catalogSearch}
                        onChange={(e) => setCatalogSearch(e.target.value)}
                        placeholder="Buscar producto por nombre, SKU o categoría..."
                        className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:border-[#0EA5E9]"
                      />
                      {catalogSearch && (
                        <button
                          type="button"
                          onClick={() => setCatalogSearch('')}
                          aria-label="Limpiar búsqueda"
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <select
                      value={catalogCategoryFilter}
                      onChange={(e) => setCatalogCategoryFilter(e.target.value)}
                      className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9] cursor-pointer"
                    >
                      <option value="all">Todas las categorías</option>
                      {selectableCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      {[
                        { id: 'all', label: 'Todos' },
                        { id: 'active', label: 'Activos' },
                        { id: 'paused', label: 'Pausados' },
                        { id: 'low-stock', label: 'Stock bajo (≤10)' },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() =>
                            setCatalogStatusFilter(
                              f.id as 'all' | 'active' | 'paused' | 'low-stock'
                            )
                          }
                          className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                            catalogStatusFilter === f.id
                              ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {onMigrateCategoryTextures && (
                        <button
                          type="button"
                          disabled={isMigratingTextures}
                          onClick={async () => {
                            if (isMigratingTextures) return;
                            setIsMigratingTextures(true);
                            try {
                              const res = await onMigrateCategoryTextures(true);
                              if (res.migratedCount > 0) {
                                showToast(
                                  `Estilos dinámicos (texturas HD, vidrio y diseños modernos) aplicados en ${res.migratedCount} productos`
                                );
                              } else {
                                showToast('Todas las tarjetas ya tenían su diseño dinámico asignado');
                              }
                            } finally {
                              if (isDashboardMountedRef.current) {
                                setIsMigratingTextures(false);
                              }
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-sky-200 dark:border-sky-800/70 bg-sky-50/70 dark:bg-sky-950/30 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/40 disabled:opacity-60 transition-colors cursor-pointer"
                        >
                          {isMigratingTextures ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Palette className="w-3.5 h-3.5" />
                          )}
                          <span>Aplicar diseños por categoría</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => navigateTo('settings')}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-amber-300 dark:border-amber-600/50 bg-amber-50/80 dark:bg-amber-950/30 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors cursor-pointer"
                      >
                        <Zap className="w-3.5 h-3.5 text-[#EA580C] fill-[#FFE600]" />
                        <span>Paleta Ofertas Relámpago</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onResetCatalog();
                          showToast('Catálogo inicial restaurado');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Restaurar ejemplo</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Catalog Table */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {filteredCatalogProducts.length === 0 ? (
                    <div className="p-10 text-center space-y-2 text-xs text-slate-500 dark:text-slate-400">
                      <Package className="w-8 h-8 mx-auto text-slate-400" />
                      <p className="font-semibold text-slate-700 dark:text-slate-200">
                        No hay productos que coincidan con tu búsqueda
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setCatalogSearch('');
                          setCatalogCategoryFilter('all');
                          setCatalogStatusFilter('all');
                        }}
                        className="mt-1 px-4 py-2 bg-transparent border border-[#4BA2B6] text-[#4BA2B6] font-semibold rounded-lg cursor-pointer"
                      >
                        Limpiar filtros
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Mobile Cards View (actions always visible without horizontal scroll) */}
                      <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                        {paginatedCatalogProducts.map((p) => {
                          const isEditingQuick = quickEditId === p.id;
                          const isActive = p.isActive !== false;
                          return (
                            <div key={`mob-${p.id}`} className="p-3.5 space-y-3 text-xs">
                              <div className="flex items-start gap-3">
                                <OptimizedImage
                                  src={p.image}
                                  alt={p.title}
                                  imageVariant="thumb"
                                  className="w-12 h-12 rounded-lg object-cover bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="font-semibold text-slate-900 dark:text-slate-100 line-clamp-2">
                                    {p.title}
                                  </p>
                                  <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                                    <span className="font-mono">{p.id}</span>
                                    <span>·</span>
                                    <span className="truncate">{p.categoryLabel}</span>
                                    {p.videoUrl && (
                                      <>
                                        <span>·</span>
                                        <span className="inline-flex items-center gap-0.5 text-[#0EA5E9] font-semibold">
                                          <Video className="w-3 h-3" />
                                          <span>Video</span>
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg p-2.5">
                                {isEditingQuick ? (
                                  <div className="flex items-center gap-2 flex-1">
                                    <input
                                      type="number"
                                      min={1}
                                      value={quickEditPrice}
                                      onChange={(e) => setQuickEditPrice(e.target.value)}
                                      aria-label="Editar precio rápido"
                                      className="w-24 px-2 py-1.5 bg-white dark:bg-slate-950 border border-[#0EA5E9] rounded-md text-xs font-bold tabular-nums"
                                    />
                                    <input
                                      type="number"
                                      min={0}
                                      value={quickEditStock}
                                      onChange={(e) => setQuickEditStock(e.target.value)}
                                      aria-label="Editar stock rápido"
                                      className="w-16 px-2 py-1.5 bg-white dark:bg-slate-950 border border-[#0EA5E9] rounded-md text-xs font-bold tabular-nums"
                                    />
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-3">
                                    <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                                      {formatMoney(p.price)}
                                    </span>
                                    <span
                                      className={`font-bold tabular-nums ${
                                        p.stock <= 10
                                          ? 'text-amber-600 dark:text-amber-400'
                                          : 'text-slate-600 dark:text-slate-300'
                                      }`}
                                    >
                                      Stock: {p.stock} u.
                                    </span>
                                  </div>
                                )}

                                <button
                                  type="button"
                                  onClick={() => handleToggleProductActive(p)}
                                  className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${
                                    isActive
                                      ? 'bg-[#4BA2B6]/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30'
                                      : 'bg-slate-500/15 text-slate-500 dark:text-slate-400 border-slate-500/30'
                                  }`}
                                >
                                  {isActive ? 'Activo' : 'Pausado'}
                                </button>
                              </div>

                              {isEditingQuick ? (
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleSaveQuickEdit(p)}
                                    className="flex-1 min-h-[38px] bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Guardar</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setQuickEditId(null)}
                                    className="px-3 min-h-[38px] bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold rounded-lg cursor-pointer"
                                  >
                                    Cancelar
                                  </button>
                                </div>
                              ) : (
                                <div className="grid grid-cols-3 gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleStartQuickEdit(p)}
                                    className="min-h-[38px] px-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-lg cursor-pointer"
                                  >
                                    Precio/Stock
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleLoadProductIntoEditor(p)}
                                    className="min-h-[38px] px-2 bg-[#4BA2B6]/10 hover:bg-[#3E8DA0] text-[#0EA5E9] hover:text-white font-semibold rounded-lg flex items-center justify-center gap-1 transition-colors cursor-pointer"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    <span>Editar</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteConfirmProduct(p)}
                                    className="min-h-[38px] px-2 bg-[#4BA2B6]/10 hover:bg-[#3E8DA0] text-rose-500 hover:text-white font-semibold rounded-lg flex items-center justify-center gap-1 transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Eliminar</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Desktop Table View */}
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400">
                              <th className="py-3 px-4 font-semibold">Producto</th>
                              <th className="py-3 px-4 font-semibold">Categoría</th>
                              <th className="py-3 px-4 font-semibold text-right">Precio</th>
                              <th className="py-3 px-4 font-semibold text-right">Stock</th>
                              <th className="py-3 px-4 font-semibold">Estado</th>
                              <th className="py-3 px-4 font-semibold text-right">Acciones</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {paginatedCatalogProducts.map((p) => {
                              const isEditingQuick = quickEditId === p.id;
                              const isActive = p.isActive !== false;
                              return (
                                <tr
                                  key={p.id}
                                  className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                >
                                  <td className="py-3 px-4">
                                    <div className="flex items-center gap-3 max-w-xs">
                                      <OptimizedImage
                                        src={p.image}
                                        alt={p.title}
                                        imageVariant="thumb"
                                        className="w-11 h-11 rounded-lg object-cover bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0"
                                      />
                                      <div className="min-w-0">
                                        <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                                          {p.title}
                                        </p>
                                        <div className="flex items-center gap-2 text-[11px] text-slate-400">
                                          <span className="font-mono">{p.id}</span>
                                          {p.variants && p.variants.length > 0 && (
                                            <span>· {p.variants.join(', ')}</span>
                                          )}
                                          {p.videoUrl && (
                                            <span className="inline-flex items-center gap-0.5 text-[#0EA5E9] font-semibold">
                                              · <Video className="w-3 h-3" /> Video
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </td>

                                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                    {p.categoryLabel}
                                  </td>

                                  {/* Quick Editable Price */}
                                  <td className="py-3 px-4 text-right whitespace-nowrap">
                                    {isEditingQuick ? (
                                      <input
                                        type="number"
                                        min={1}
                                        value={quickEditPrice}
                                        onChange={(e) => setQuickEditPrice(e.target.value)}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') handleSaveQuickEdit(p);
                                          if (e.key === 'Escape') setQuickEditId(null);
                                        }}
                                        aria-label="Editar precio rápido"
                                        className="w-24 px-2 py-1 text-right bg-white dark:bg-slate-950 border border-[#0EA5E9] rounded-md text-xs font-bold tabular-nums focus:outline-hidden"
                                      />
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => handleStartQuickEdit(p)}
                                        title="Clic para editar precio rápido"
                                        className="font-bold text-slate-900 dark:text-slate-100 tabular-nums hover:text-[#0EA5E9] cursor-pointer"
                                      >
                                        {formatMoney(p.price)}
                                      </button>
                                    )}
                                  </td>

                                  {/* Quick Editable Stock */}
                                  <td className="py-3 px-4 text-right whitespace-nowrap">
                                    {isEditingQuick ? (
                                      <input
                                        type="number"
                                        min={0}
                                        value={quickEditStock}
                                        onChange={(e) => setQuickEditStock(e.target.value)}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') handleSaveQuickEdit(p);
                                          if (e.key === 'Escape') setQuickEditId(null);
                                        }}
                                        aria-label="Editar stock rápido"
                                        className="w-16 px-2 py-1 text-right bg-white dark:bg-slate-950 border border-[#0EA5E9] rounded-md text-xs font-bold tabular-nums focus:outline-hidden"
                                      />
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => handleStartQuickEdit(p)}
                                        title="Clic para editar stock rápido"
                                        className={`font-bold tabular-nums cursor-pointer ${
                                          p.stock <= 10
                                            ? 'text-amber-600 dark:text-amber-400'
                                            : 'text-slate-700 dark:text-slate-300'
                                        }`}
                                      >
                                        {p.stock} u.
                                      </button>
                                    )}
                                  </td>

                                  {/* Active / Paused Toggle */}
                                  <td className="py-3 px-4 whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() => handleToggleProductActive(p)}
                                      className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors cursor-pointer ${
                                        isActive
                                          ? 'bg-[#4BA2B6]/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30'
                                          : 'bg-slate-500/15 text-slate-500 dark:text-slate-400 border-slate-500/30'
                                      }`}
                                    >
                                      {isActive ? 'Activo' : 'Pausado'}
                                    </button>
                                  </td>

                                  {/* Row Actions */}
                                  <td className="py-3 px-4 text-right whitespace-nowrap">
                                    {isEditingQuick ? (
                                      <div className="inline-flex items-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() => handleSaveQuickEdit(p)}
                                          className="px-2.5 py-1.5 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] rounded-md inline-flex items-center gap-1 font-semibold cursor-pointer"
                                          title="Guardar cambios rápidos"
                                        >
                                          <Check className="w-3.5 h-3.5" />
                                          <span>Guardar</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setQuickEditId(null)}
                                          className="p-1.5 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-md cursor-pointer"
                                          title="Cancelar"
                                        >
                                          <X className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="inline-flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => handleStartQuickEdit(p)}
                                          className="px-2 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-md text-[11px] font-semibold cursor-pointer"
                                          title="Edición rápida de precio/stock"
                                        >
                                          Precio/Stock
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleLoadProductIntoEditor(p)}
                                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#4BA2B6]/10 hover:bg-[#3E8DA0] text-[#0EA5E9] hover:text-white rounded-md text-[11px] font-semibold transition-colors cursor-pointer"
                                          title="Editar producto completo"
                                        >
                                          <Edit3 className="w-3.5 h-3.5" />
                                          <span>Editar</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setDeleteConfirmProduct(p)}
                                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#4BA2B6]/10 hover:bg-[#3E8DA0] text-rose-500 hover:text-white rounded-md text-[11px] font-semibold transition-colors cursor-pointer"
                                          title="Quitar o eliminar producto"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                          <span>Eliminar</span>
                                        </button>
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {totalCatalogPages > 1 && (
                        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 text-xs">
                          <span className="text-slate-600 dark:text-slate-300 tabular-nums">
                            Mostrando{' '}
                            <strong className="text-slate-900 dark:text-slate-100">
                              {catalogStartIdx + 1}–
                              {Math.min(
                                catalogStartIdx + CATALOG_PAGE_SIZE,
                                filteredCatalogProducts.length
                              )}
                            </strong>{' '}
                            de{' '}
                            <strong className="text-slate-900 dark:text-slate-100">
                              {filteredCatalogProducts.length}
                            </strong>{' '}
                            productos
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={safeCatalogPage <= 1}
                              onClick={() =>
                                setCatalogPage((p) => Math.max(1, p - 1))
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                              <span>Anterior</span>
                            </button>
                            <span className="px-2.5 py-1 font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                              {safeCatalogPage} / {totalCatalogPages}
                            </span>
                            <button
                              type="button"
                              disabled={safeCatalogPage >= totalCatalogPages}
                              onClick={() =>
                                setCatalogPage((p) =>
                                  Math.min(totalCatalogPages, p + 1)
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <span>Siguiente</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* 2B. CATÁLOGO: SUBIR / CREAR PRODUCTO */}
            {activeSection === 'catalog-create' && (
              <section
                onPaste={(e) => handlePasteImage(e, true)}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-6 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                      {editingProductId ? 'Editar Producto Existente' : 'Agregar producto'}
                    </h2>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                      Completá ficha, variantes y cargá o arrastrá la foto del artículo.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {editingProductId && (
                      <button
                        type="button"
                        onClick={resetProductForm}
                        className="px-3 py-1.5 border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-lg font-semibold cursor-pointer"
                      >
                        Cancelar edición
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigateTo('catalog-list')}
                      className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg font-semibold cursor-pointer"
                    >
                      Volver al listado
                    </button>
                  </div>
                </div>

                <form
                  onSubmit={handleSaveSingleProduct}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-6"
                >
                  {/* Left: Fields */}
                  <div className="lg:col-span-7 space-y-4 min-w-0">
                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-700 dark:text-slate-200 block">
                        Nombre del producto *
                      </label>
                      <input
                        type="text"
                        value={prodTitle}
                        onChange={(e) => setProdTitle(e.target.value)}
                        placeholder="Ej: Auriculares Bluetooth TWS Pro"
                        required
                        className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-700 dark:text-slate-200 block">
                        Descripción detallada
                      </label>
                      <textarea
                        rows={4}
                        value={prodDescription}
                        onChange={(e) => setProdDescription(e.target.value)}
                        placeholder="Características técnicas, usos, contenido de la caja..."
                        className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                      />
                    </div>

                    {/* SEO del producto generado con Gemini */}
                    <div className="space-y-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                            <Globe className="w-3.5 h-3.5 text-[#0EA5E9]" />
                            <span>SEO del producto (Meta descripción y Etiquetas)</span>
                          </span>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Generá automáticamente metadatos para Google y el buscador de la tienda según el título y la descripción.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => void handleGenerateProductSeo()}
                          disabled={isGeneratingProductSeo}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 disabled:opacity-60 text-[#4BA2B6] text-xs font-bold transition-colors cursor-pointer shrink-0 shadow-xs"
                        >
                          {isGeneratingProductSeo ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Generando SEO...</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Generar SEO con Gemini</span>
                            </>
                          )}
                        </button>
                      </div>

                      {productSeoError && (
                        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-400 text-[11px] font-medium">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{productSeoError}</span>
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label className="font-semibold text-slate-700 dark:text-slate-200">
                            Meta descripción SEO
                          </label>
                          <span
                            className={`text-[11px] font-semibold tabular-nums ${
                              prodSeoMetaDescription.trim().length > 165
                                ? 'text-amber-600 dark:text-amber-400'
                                : prodSeoMetaDescription.trim().length >= 120
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {prodSeoMetaDescription.trim().length} / 160 caracteres recomendados
                          </span>
                        </div>
                        <textarea
                          rows={2}
                          maxLength={320}
                          value={prodSeoMetaDescription}
                          onChange={(e) => setProdSeoMetaDescription(e.target.value)}
                          placeholder="Descripción breve y persuasiva para buscadores (130-160 caracteres)..."
                          className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label className="font-semibold text-slate-700 dark:text-slate-200">
                            Etiquetas SEO ({prodSeoTags.length}/20)
                          </label>
                          {prodSeoTags.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setProdSeoTags([])}
                              className="text-[11px] text-slate-500 hover:text-rose-500 font-semibold cursor-pointer"
                            >
                              Limpiar etiquetas
                            </button>
                          )}
                        </div>

                        <div className="flex flex-wrap sm:flex-nowrap gap-2">
                          <input
                            type="text"
                            value={seoTagInput}
                            onChange={(e) => setSeoTagInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddSeoTag();
                              }
                            }}
                            placeholder="Ej: auriculares bluetooth, envio gratis cordoba (separá con coma o Enter)"
                            className="flex-1 min-w-0 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                          />
                          <button
                            type="button"
                            onClick={handleAddSeoTag}
                            className="px-3 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-[#3E8DA0] hover:text-white text-slate-800 dark:text-slate-100 font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Agregar
                          </button>
                        </div>

                        {prodSeoTags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {prodSeoTags.map((tag) => (
                              <span
                                key={tag}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-white dark:bg-slate-900 border border-sky-500/30 rounded-md text-[11px] font-medium text-slate-800 dark:text-slate-200"
                              >
                                <span>{tag}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setProdSeoTags((prev) => prev.filter((item) => item !== tag))
                                  }
                                  className="text-slate-400 hover:text-rose-500 cursor-pointer"
                                  aria-label={`Quitar etiqueta SEO ${tag}`}
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-700 dark:text-slate-200 block">
                          Precio ($) *
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={prodPrice}
                          onChange={(e) => setProdPrice(e.target.value)}
                          placeholder="49900"
                          required
                          className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 tabular-nums focus:outline-hidden focus:border-[#0EA5E9]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-700 dark:text-slate-200 block">
                          Precio anterior ($)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={prodOriginalPrice}
                          onChange={(e) => setProdOriginalPrice(e.target.value)}
                          placeholder="65000"
                          className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 tabular-nums focus:outline-hidden focus:border-[#0EA5E9]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-700 dark:text-slate-200 block">
                          Stock inicial *
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={prodStock}
                          onChange={(e) => setProdStock(e.target.value)}
                          required
                          className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 tabular-nums focus:outline-hidden focus:border-[#0EA5E9]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-700 dark:text-slate-200 block">
                          Categoría *
                        </label>
                        <select
                          value={prodCategory}
                          onChange={(e) => setProdCategory(e.target.value)}
                          className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9] cursor-pointer"
                        >
                          {selectableCategories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-700 dark:text-slate-200 block">
                          Estado en tienda
                        </label>
                        <select
                          value={prodIsActive ? 'active' : 'paused'}
                          onChange={(e) => setProdIsActive(e.target.value === 'active')}
                          className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9] cursor-pointer"
                        >
                          <option value="active">Activo (visible al público)</option>
                          <option value="paused">Pausado (oculto en tienda)</option>
                        </select>
                      </div>
                    </div>

                    {/* Variantes (talle / color) */}
                    <div className="space-y-2 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                          <Tag className="w-3.5 h-3.5 text-[#0EA5E9]" />
                          <span>Variantes (Talle / Color / Modelo)</span>
                        </label>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setProdVariants(['Negro', 'Blanco', 'Azul'])}
                            className="text-[11px] text-[#0EA5E9] hover:underline cursor-pointer"
                          >
                            + Colores
                          </button>
                          <span className="text-slate-400">·</span>
                          <button
                            type="button"
                            onClick={() => setProdVariants(['S', 'M', 'L', 'XL'])}
                            className="text-[11px] text-[#0EA5E9] hover:underline cursor-pointer"
                          >
                            + Talles
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap sm:flex-nowrap gap-2">
                        <input
                          type="text"
                          value={variantInput}
                          onChange={(e) => setVariantInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddVariantTag();
                            }
                          }}
                          placeholder="Ej: Negro Matte, Talle L, 256GB..."
                          className="flex-1 min-w-0 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                        />
                        <button
                          type="button"
                          onClick={handleAddVariantTag}
                          className="px-3 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-[#3E8DA0] hover:text-white text-slate-800 dark:text-slate-100 font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Agregar
                        </button>
                      </div>

                      {prodVariants.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {prodVariants.map((v) => (
                            <span
                              key={v}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-xs font-medium text-slate-800 dark:text-slate-200"
                            >
                              <span>{v}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setProdVariants((prev) => prev.filter((item) => item !== v))
                                }
                                className="text-slate-400 hover:text-rose-500 cursor-pointer"
                                aria-label={`Quitar variante ${v}`}
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-700 dark:text-slate-200 block">
                          Nota mayorista (opcional)
                        </label>
                        <input
                          type="text"
                          value={prodWholesaleNote}
                          onChange={(e) => setProdWholesaleNote(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-700 dark:text-slate-200 block">
                          Cuotas sin interés
                        </label>
                        <select
                          value={prodInstallments}
                          onChange={(e) => setProdInstallments(Number(e.target.value))}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9] cursor-pointer"
                        >
                          <option value={1}>1 pago</option>
                          <option value={3}>3 cuotas sin interés</option>
                          <option value={6}>6 cuotas sin interés</option>
                          <option value={12}>12 cuotas sin interés</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 pt-1">
                      <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={prodIsFull}
                          onChange={(e) => setProdIsFull(e.target.checked)}
                          className="w-4 h-4 accent-[#EA580C]"
                        />
                        <span className="font-semibold">Stock inmediato CBA</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={prodFreeShipping}
                          onChange={(e) => setProdFreeShipping(e.target.checked)}
                          className="w-4 h-4 accent-[#0EA5E9]"
                        />
                        <span className="font-semibold">Envío gratis</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <BadgeColorControl
                        label="Color de % OFF"
                        value={prodOfferBadgeColor}
                        presets={OFFER_BADGE_COLOR_PRESETS}
                        previewText="25% OFF"
                        previewMode="pill"
                        defaultHexHint="#16A34A"
                        onChange={(next) => setProdOfferBadgeColor(next || '')}
                      />
                      <BadgeColorControl
                        label="Color de Envío gratis"
                        value={prodFreeShippingBadgeColor}
                        presets={FREE_SHIPPING_COLOR_PRESETS}
                        previewText="Envío gratis"
                        previewMode="text"
                        defaultHexHint="#0284C7"
                        onChange={(next) => setProdFreeShippingBadgeColor(next || '')}
                      />
                    </div>

                    {isCloudAdmin && (
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                            <Palette className="w-3.5 h-3.5 text-[#0EA5E9]" />
                            <span>Estilo visual dinámico de esta tarjeta</span>
                          </span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400">
                            {prodCardBackground ? 'Personalizado' : 'Estilo automático / tienda'}
                          </span>
                        </div>
                        <ProductCardCustomizerEditor
                          compact
                          allowInheritStore
                          value={prodCardBackground}
                          storeDefault={storeSettings.productCardBackground}
                          flashBannerPalette={flashBannerPalette}
                          previewProduct={{
                            id: editingProductId || 'preview-draft',
                            title: prodTitle.trim() || 'Artículo importado El Pirata CBA',
                            price: Number(prodPrice) || 49900,
                            originalPrice:
                              Number(prodOriginalPrice) > (Number(prodPrice) || 0)
                                ? Number(prodOriginalPrice)
                                : undefined,
                            wholesaleNote: prodWholesaleNote.trim() || undefined,
                            currency: '$',
                            installments: {
                              quantity: prodInstallments,
                              amount: Math.round(
                                (Number(prodPrice) || 49900) / Math.max(1, prodInstallments)
                              ),
                              hasInterest: false,
                            },
                            image: prodImage,
                            additionalImages: prodAdditionalImages,
                            category: prodCategory,
                            categoryLabel:
                              categories.find((c) => c.id === prodCategory)?.label || 'Catálogo',
                            condition: 'Importado Directo',
                            soldQuantity: 120,
                            rating: 5,
                            reviewCount: 18,
                            isFull: prodIsFull,
                            freeShipping: prodFreeShipping,
                            offerBadgeColor: sanitizeHexColor(prodOfferBadgeColor),
                            freeShippingBadgeColor: sanitizeHexColor(prodFreeShippingBadgeColor),
                            shippingEstimation: prodIsFull
                              ? 'Despacho inmediato desde Córdoba'
                              : 'Envío en 24/48 hs hábiles',
                            isActive: prodIsActive,
                            stock: Number(prodStock) || 25,
                            seller: {
                              name: storeSettings.storeName || 'EL PIRATA CBA',
                              level: 'Importador Directo Verificado',
                              reputationScore: 5,
                              salesLast60Days: 3250,
                              goodAttention: true,
                              dispatchOnTime: true,
                            },
                            specs: [],
                            description: prodDescription,
                            cardBackground: prodCardBackground,
                          }}
                          uploadedImages={uploadedImages}
                          onChange={setProdCardBackground}
                        />
                      </div>
                    )}
                  </div>

                  {/* Right: Image Upload + Live Validation Preview */}
                  <div className="lg:col-span-5 space-y-4 min-w-0">
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-slate-800 dark:text-slate-100 text-sm">
                          Imagen del producto
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          Compresor Canvas WebP · Máx. 10 MB
                        </span>
                      </div>

                      <div
                        role="group"
                        aria-label="Perfil de compresión WebP para producto"
                        className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-1.5"
                      >
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1.5">
                          Compresión:
                        </span>
                        <div className="flex flex-wrap items-center gap-1">
                          {(Object.keys(WEBP_COMPRESSION_PRESETS) as WebpCompressionPresetId[]).map((presetKey) => {
                            const preset = WEBP_COMPRESSION_PRESETS[presetKey];
                            const active = webpPreset === presetKey;
                            const label =
                              presetKey === 'compact'
                                ? 'Liviano'
                                : presetKey === 'standard'
                                ? 'Estándar'
                                : 'Nitidez';
                            return (
                              <button
                                key={presetKey}
                                type="button"
                                onClick={() => setWebpPreset(presetKey)}
                                title={preset.label}
                                aria-pressed={active}
                                className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <label
                        htmlFor="admin-product-file-input"
                        onDragEnter={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setIsProductDragging(true);
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          e.dataTransfer.dropEffect = 'copy';
                          setIsProductDragging(true);
                        }}
                        onDragLeave={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setIsProductDragging(false);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setIsProductDragging(false);
                          void handleProductDirectImageUpload(
                            e.dataTransfer.files,
                            e.dataTransfer
                          );
                        }}
                        className={`relative aspect-square w-full max-w-[260px] mx-auto bg-white dark:bg-slate-900 border-2 border-dashed rounded-xl flex items-center justify-center overflow-hidden p-2 cursor-pointer transition-all block ${
                          isProductDragging
                            ? 'border-[#EA580C] bg-orange-500/10 ring-2 ring-[#EA580C]/30 scale-[1.01]'
                            : 'border-slate-300 dark:border-slate-600 hover:border-[#0EA5E9]'
                        }`}
                      >
                        <input
                          id="admin-product-file-input"
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            void handleProductDirectImageUpload(e.target.files);
                            e.target.value = '';
                          }}
                          className="sr-only"
                        />
                        <img
                          src={prodImage || DEFAULT_FALLBACK_IMAGE}
                          alt="Vista previa"
                          referrerPolicy="no-referrer"
                          onLoad={(e) => {
                            const w = e.currentTarget.naturalWidth;
                            const h = e.currentTarget.naturalHeight;
                            const dataBytes = estimateDataUrlBytes(prodImage);
                            const lowRes =
                              w > 0 &&
                              h > 0 &&
                              (w < MIN_RECOMMENDED_RESOLUTION || h < MIN_RECOMMENDED_RESOLUTION);
                            setProdImageStats((prev) => ({
                              ...prev,
                              width: prev.width || w,
                              height: prev.height || h,
                              bytes: prev.bytes ?? dataBytes,
                              warning:
                                prev.warning ||
                                (lowRes
                                  ? `Resolución baja (${w}×${h} px). Recomendado ≥ ${MIN_RECOMMENDED_RESOLUTION}×${MIN_RECOMMENDED_RESOLUTION} px.`
                                  : undefined),
                            }));
                          }}
                          className="w-full h-full object-contain pointer-events-none"
                        />
                        {isCompressingProductImage && (
                          <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-[1px] flex flex-col items-center justify-center gap-1.5 text-white p-3 pointer-events-none">
                            <Loader2 className="w-7 h-7 text-[#0EA5E9] animate-spin" />
                            <span className="text-xs font-bold text-center">
                              Comprimiendo a WebP...
                            </span>
                          </div>
                        )}
                        {!isCompressingProductImage && isProductDragging && (
                          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[1px] flex flex-col items-center justify-center gap-1.5 text-white p-3 pointer-events-none">
                            <Upload className="w-7 h-7 text-[#F97316]" />
                            <span className="text-xs font-bold text-center">
                              Soltá para comprimir y previsualizar
                            </span>
                          </div>
                        )}
                        {!isCompressingProductImage && !isProductDragging && (
                          <span className="absolute bottom-2 inset-x-2 text-center text-[11px] font-semibold bg-slate-900/80 text-white py-1.5 rounded-lg pointer-events-none">
                            Tocá o arrastrá una foto aquí
                          </span>
                        )}
                      </label>

                      {/* Real-time resolution & WebP weight telemetry strip */}
                      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 space-y-1 text-[11px]">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-slate-600 dark:text-slate-300 tabular-nums">
                          <span>
                            Resolución:{' '}
                            <strong className="text-slate-900 dark:text-slate-100">
                              {prodImageStats.width > 0
                                ? `${prodImageStats.width} × ${prodImageStats.height} px`
                                : 'Detectando...'}
                            </strong>
                          </span>
                          <span>
                            Peso:{' '}
                            <strong className="text-slate-900 dark:text-slate-100">
                              {prodImageStats.bytes != null
                                ? `${formatFileBytes(prodImageStats.bytes)}${
                                    prodImageStats.format
                                      ? ` (${prodImageStats.format.toUpperCase()}${
                                          prodImageStats.savingsPct && prodImageStats.savingsPct > 0
                                            ? ` · -${prodImageStats.savingsPct}%`
                                            : ''
                                        })`
                                      : ''
                                  }`
                                : 'Enlace externo'}
                            </strong>
                          </span>
                        </div>

                        {prodImageStats.error ? (
                          <p className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-semibold">
                            <XCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{prodImageStats.error}</span>
                          </p>
                        ) : prodImageStats.warning ? (
                          <p className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-semibold">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>{prodImageStats.warning}</span>
                          </p>
                        ) : prodImageStats.width > 0 ? (
                          <p className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {prodImageStats.format === 'webp'
                                ? 'Compresión WebP automática lista para catálogo'
                                : 'Validación correcta: apta para ficha y catálogo'}
                            </span>
                          </p>
                        ) : null}
                      </div>

                      <div className="space-y-1.5">
                        <label className="font-semibold text-slate-600 dark:text-slate-300 block">
                          O pegá una URL de imagen
                        </label>
                        <input
                          type="text"
                          value={prodImage}
                          onChange={(e) => {
                            setProdImage(e.target.value);
                            setProdImageStats({ width: 0, height: 0, bytes: null });
                          }}
                          className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                        />
                      </div>

                      <div
                        onDragEnter={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setIsExtraImagesDragging(true);
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          e.dataTransfer.dropEffect = 'copy';
                          setIsExtraImagesDragging(true);
                        }}
                        onDragLeave={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setIsExtraImagesDragging(false);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setIsExtraImagesDragging(false);
                          void handleAddExtraProductImages(e.dataTransfer.files);
                        }}
                        className={`space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700 rounded-lg transition-colors ${
                          isExtraImagesDragging
                            ? 'bg-sky-500/10 ring-1 ring-[#0EA5E9] p-2'
                            : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            Carrusel de fotos adicionales ({prodAdditionalImages.length})
                          </span>
                          <label className="px-2.5 py-1 rounded-md bg-sky-500/10 hover:bg-sky-500/20 text-[#0EA5E9] font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1">
                            {isCompressingExtraImages && (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            )}
                            <span>{isCompressingExtraImages ? 'Comprimiendo...' : '+ Subir fotos'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              onChange={(e) => {
                                void handleAddExtraProductImages(e.target.files);
                                e.target.value = '';
                              }}
                              className="sr-only"
                            />
                          </label>
                        </div>

                        <div className="flex flex-wrap sm:flex-nowrap gap-1.5">
                          <input
                            type="text"
                            value={extraImageUrlInput}
                            onChange={(e) => setExtraImageUrlInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddExtraImageUrl();
                              }
                            }}
                            placeholder="Pegar URL o arrastrar fotos aquí..."
                            className="flex-1 min-w-0 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                          />
                          <button
                            type="button"
                            onClick={handleAddExtraImageUrl}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Agregar
                          </button>
                        </div>

                        {prodAdditionalImages.length > 0 && (
                          <div className="grid grid-cols-4 gap-2 pt-1">
                            {prodAdditionalImages.map((extraUrl, idx) => (
                              <div
                                key={`${extraUrl}-${idx}`}
                                className="relative aspect-square rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 p-0.5 overflow-hidden group"
                              >
                                <img
                                  src={extraUrl}
                                  alt={`Foto extra ${idx + 1}`}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-contain"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setProdAdditionalImages((prev) =>
                                      prev.filter((_, i) => i !== idx)
                                    )
                                  }
                                  title="Quitar del carrusel"
                                  aria-label="Quitar foto del carrusel"
                                  className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-slate-900/80 text-white flex items-center justify-center hover:bg-[#3E8DA0] transition-colors cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {uploadedImages.length > 0 && (
                        <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-700">
                          <span className="font-semibold text-slate-600 dark:text-slate-300 block">
                            Elegir de tu galería subida (tocá para principal o + para carrusel):
                          </span>
                          <div className="grid grid-cols-4 gap-2 max-h-32 overflow-y-auto">
                            {uploadedImages.map((img) => {
                              const inCarousel = prodAdditionalImages.includes(img.dataUrl);
                              return (
                                <div key={img.id} className="relative">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setProdImage(img.dataUrl);
                                      setProdImageStats({ width: 0, height: 0, bytes: null });
                                    }}
                                    className={`w-full aspect-square rounded-lg border-2 overflow-hidden bg-white dark:bg-slate-900 p-0.5 cursor-pointer ${
                                      prodImage === img.dataUrl
                                        ? 'border-[#4BA2B6]'
                                        : 'border-slate-200 dark:border-slate-700 hover:border-[#3E8DA0]'
                                    }`}
                                  >
                                    <img
                                      src={img.dataUrl}
                                      alt={img.name}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-contain"
                                    />
                                  </button>
                                  {prodImage !== img.dataUrl && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setProdAdditionalImages((prev) =>
                                          inCarousel
                                            ? prev.filter((u) => u !== img.dataUrl)
                                            : [...prev, img.dataUrl]
                                        )
                                      }
                                      title={
                                        inCarousel
                                          ? 'Quitar del carrusel'
                                          : 'Agregar al carrusel'
                                      }
                                      className={`absolute bottom-1 right-1 px-1.5 py-0.5 rounded-sm text-[10px] font-bold cursor-pointer ${
                                        inCarousel
                                          ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                                          : 'bg-slate-900/75 text-[#4BA2B6] hover:bg-[#4BA2B6]/10'
                                      }`}
                                    >
                                      {inCarousel ? '✓' : '+'}
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Product Video Upload & Preview */}
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 text-sm">
                          <Video className="w-4 h-4 text-[#0EA5E9]" />
                          <span>Video del producto (opcional)</span>
                        </span>
                        {prodVideoUrl.trim() && (
                          <button
                            type="button"
                            onClick={() => {
                              revokeUnsavedVideoBlobs();
                              setProdVideoUrl('');
                              setProdVideoMeta(null);
                              setProdVideoSource(null);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-rose-500 hover:bg-[#3E8DA0]/10 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Quitar video</span>
                          </button>
                        )}
                      </div>

                      {videoUploadProgress !== null && (
                        <div className="p-2.5 rounded-lg bg-sky-500/10 border border-sky-500/30 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] font-semibold text-[#0EA5E9]">
                            <span className="inline-flex items-center gap-1.5">
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Subiendo video a la nube...</span>
                            </span>
                            <span className="tabular-nums">{videoUploadProgress}%</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                            <div
                              className="h-full bg-[#0EA5E9] transition-all duration-200"
                              style={{ width: `${videoUploadProgress}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {(() => {
                        const parsedPreview = parseProductVideoSource(prodVideoUrl);
                        return parsedPreview ? (
                          <div className="space-y-2">
                            <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-black">
                              {parsedPreview.type === 'iframe' ? (
                                <iframe
                                  src={parsedPreview.src}
                                  title="Vista previa del video del producto"
                                  className="w-full aspect-video"
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                  allowFullScreen
                                />
                              ) : (
                                <video
                                  key={parsedPreview.src}
                                  src={parsedPreview.src}
                                  ref={(el) => {
                                    if (!el) return;
                                    el.defaultMuted = true;
                                    el.muted = true;
                                    el.setAttribute('muted', '');
                                    el.setAttribute('autoplay', '');
                                  }}
                                  onCanPlay={(e) => {
                                    const el = e.currentTarget;
                                    el.defaultMuted = true;
                                    el.muted = true;
                                    if (el.paused) {
                                      void el.play().catch(() => {});
                                    }
                                  }}
                                  onError={(e) => {
                                    const el = e.currentTarget;
                                    const raw = prodVideoUrl.trim();
                                    if (
                                      !el.dataset.rawFallback &&
                                      raw &&
                                      raw !== parsedPreview.src &&
                                      !/player\.cloudinary\.com\/embed/i.test(raw)
                                    ) {
                                      el.dataset.rawFallback = '1';
                                      el.src = raw;
                                    }
                                  }}
                                  autoPlay
                                  muted
                                  loop
                                  controls
                                  playsInline
                                  preload="auto"
                                  className="w-full max-h-48 object-contain"
                                />
                              )}
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                              <span className="font-semibold text-slate-700 dark:text-slate-200">
                                {prodVideoSource === 'firebase-storage' ||
                                isFirebaseStorageUrl(prodVideoUrl)
                                  ? 'Guardado en la nube (Firebase Storage)'
                                  : prodVideoUrl.startsWith('data:video/')
                                  ? 'Guardado en almacenamiento local'
                                  : prodVideoUrl.startsWith('blob:')
                                  ? 'Enlace temporal de esta sesión'
                                  : 'Enlace multimedia externo'}
                              </span>
                              {prodVideoMeta && (
                                <span className="tabular-nums">
                                  {[
                                    prodVideoMeta.width && prodVideoMeta.height
                                      ? `${prodVideoMeta.width}×${prodVideoMeta.height} px`
                                      : '',
                                    formatVideoDuration(prodVideoMeta.durationSeconds),
                                    formatVideoBytes(prodVideoMeta.sizeBytes),
                                  ]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <label
                            htmlFor="admin-product-video-input"
                            onDragEnter={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setIsProductVideoDragging(true);
                            }}
                            onDragOver={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              e.dataTransfer.dropEffect = 'copy';
                              setIsProductVideoDragging(true);
                            }}
                            onDragLeave={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setIsProductVideoDragging(false);
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setIsProductVideoDragging(false);
                              void handleProductVideoUpload(e.dataTransfer.files);
                            }}
                            className={`flex flex-col items-center justify-center gap-1.5 py-5 px-3 rounded-xl border-2 border-dashed text-center cursor-pointer transition-colors ${
                              isProductVideoDragging
                                ? 'border-[#EA580C] bg-orange-500/10'
                                : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:border-[#0EA5E9]'
                            }`}
                          >
                            <Video className="w-5 h-5 text-[#0EA5E9]" />
                            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                              {isProductVideoDragging
                                ? 'Soltá el video aquí'
                                : 'Tocá o arrastrá un video MP4 / WebM / MOV'}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              Hasta 50 MB (subida directa a Firebase Storage) o pegá un enlace abajo
                            </span>
                          </label>
                        );
                      })()}

                      <input
                        id="admin-product-video-input"
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime,video/*"
                        onChange={(e) => {
                          void handleProductVideoUpload(e.target.files);
                          e.target.value = '';
                        }}
                        className="sr-only"
                      />

                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                        <label
                          htmlFor="admin-product-video-input"
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-[#0EA5E9] font-semibold cursor-pointer shrink-0 transition-colors"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{prodVideoUrl.trim() ? 'Cambiar video' : 'Subir video'}</span>
                        </label>
                        <input
                          type="text"
                          value={
                            prodVideoUrl.startsWith('data:video/')
                              ? '[Archivo de video cargado]'
                              : prodVideoUrl.startsWith('blob:')
                              ? '[Video temporal de esta sesión]'
                              : prodVideoUrl
                          }
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            if (
                              nextVal === '[Archivo de video cargado]' ||
                              nextVal === '[Video temporal de esta sesión]'
                            ) {
                              return;
                            }
                            revokeUnsavedVideoBlobs();
                            setProdVideoUrl(nextVal);
                            setProdVideoMeta(null);
                            setProdVideoSource(
                              isFirebaseStorageUrl(nextVal) ? 'firebase-storage' : 'external'
                            );
                          }}
                          placeholder="O pegá URL .mp4 / YouTube / Vimeo..."
                          className="flex-1 min-w-0 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSavingProduct || isCompressingProductImage || isCompressingExtraImages}
                      className="w-full py-3 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 disabled:opacity-60 text-[#4BA2B6] text-sm font-bold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {isSavingProduct ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Check className="w-4 h-4" />
                      )}
                      <span>
                        {isSavingProduct
                          ? 'Comprimiendo y guardando en Firestore...'
                          : editingProductId
                          ? 'Guardar cambios del producto'
                          : 'Publicar producto'}
                      </span>
                    </button>

                    {editingProductId && (
                      <button
                        type="button"
                        onClick={() => {
                          const target = products.find((p) => p.id === editingProductId);
                          if (target) setDeleteConfirmProduct(target);
                        }}
                        className="w-full py-2.5 bg-[#4BA2B6]/10 hover:bg-[#3E8DA0] text-rose-500 hover:text-white border border-rose-500/25 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Quitar / Eliminar producto del catálogo</span>
                      </button>
                    )}
                  </div>
                </form>
              </section>
            )}

            {/* 2C. CATÁLOGO: CARGAR EN LOTE */}
            {activeSection === 'catalog-bulk' && (
              <div className="space-y-5 text-xs">
                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        Carga Rápida en Lote
                      </h2>
                      <p className="text-slate-500 dark:text-slate-400">
                        Agregá varios productos juntos en tabla o importá un archivo CSV.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddBatchRow}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#4BA2B6]/15 text-[#0EA5E9] hover:bg-[#3E8DA0] hover:text-white font-bold rounded-lg transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Agregar fila</span>
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                          <th className="py-2 pr-2">Nombre *</th>
                          <th className="py-2 px-2">Categoría</th>
                          <th className="py-2 px-2">Precio ($) *</th>
                          <th className="py-2 px-2">Stock</th>
                          <th className="py-2 px-2">Nota Mayorista</th>
                          <th className="py-2 pl-2 text-right">Quitar</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {batchRows.map((row) => (
                          <tr key={row.tempId}>
                            <td className="py-2 pr-2 min-w-[200px]">
                              <input
                                type="text"
                                value={row.title}
                                onChange={(e) =>
                                  setBatchRows((prev) =>
                                    prev.map((r) =>
                                      r.tempId === row.tempId
                                        ? { ...r, title: e.target.value }
                                        : r
                                    )
                                  )
                                }
                                placeholder="Nombre del artículo..."
                                className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                              />
                            </td>
                            <td className="py-2 px-2 min-w-[160px]">
                              <select
                                value={row.category}
                                onChange={(e) =>
                                  setBatchRows((prev) =>
                                    prev.map((r) =>
                                      r.tempId === row.tempId
                                        ? { ...r, category: e.target.value }
                                        : r
                                    )
                                  )
                                }
                                className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                              >
                                {selectableCategories.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.label}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-2 px-2 w-28">
                              <input
                                type="number"
                                min={1}
                                value={row.price}
                                onChange={(e) =>
                                  setBatchRows((prev) =>
                                    prev.map((r) =>
                                      r.tempId === row.tempId
                                        ? { ...r, price: e.target.value }
                                        : r
                                    )
                                  )
                                }
                                placeholder="29900"
                                className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 tabular-nums"
                              />
                            </td>
                            <td className="py-2 px-2 w-24">
                              <input
                                type="number"
                                min={0}
                                value={row.stock}
                                onChange={(e) =>
                                  setBatchRows((prev) =>
                                    prev.map((r) =>
                                      r.tempId === row.tempId
                                        ? { ...r, stock: e.target.value }
                                        : r
                                    )
                                  )
                                }
                                className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 tabular-nums"
                              />
                            </td>
                            <td className="py-2 px-2 min-w-[160px]">
                              <input
                                type="text"
                                value={row.wholesaleNote}
                                onChange={(e) =>
                                  setBatchRows((prev) =>
                                    prev.map((r) =>
                                      r.tempId === row.tempId
                                        ? { ...r, wholesaleNote: e.target.value }
                                        : r
                                    )
                                  )
                                }
                                className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                              />
                            </td>
                            <td className="py-2 pl-2 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  setBatchRows((prev) =>
                                    prev.length > 1
                                      ? prev.filter((r) => r.tempId !== row.tempId)
                                      : prev
                                  )
                                }
                                className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                                title="Quitar fila"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={handleSaveBatchRows}
                      className="px-5 py-2.5 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>Cargar lote al catálogo</span>
                    </button>
                  </div>
                </section>

                {/* CSV Import */}
                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      Importar por CSV / Excel
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 max-w-full">
                      <button
                        type="button"
                        onClick={handleDownloadCsvTemplate}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold rounded-lg cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Descargar plantilla</span>
                      </button>
                      <input
                        ref={csvFileInputRef}
                        type="file"
                        accept=".csv,.txt"
                        onChange={(e) => handleCsvFileUpload(e.target.files)}
                        className="sr-only"
                      />
                      <button
                        type="button"
                        onClick={() => csvFileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-transparent border border-[#4BA2B6] text-[#4BA2B6] font-semibold rounded-lg cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Subir CSV</span>
                      </button>
                    </div>
                  </div>

                  <textarea
                    rows={4}
                    value={csvText}
                    onChange={(e) => setCsvText(e.target.value)}
                    placeholder="Pegá líneas con formato: Título;Categoría;Precio;Stock;NotaMayorista"
                    className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                  />

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleImportCsv}
                      className="px-5 py-2.5 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] font-bold rounded-lg cursor-pointer"
                    >
                      Procesar e importar líneas
                    </button>
                  </div>
                </section>
              </div>
            )}

            {/* 2D. CATÁLOGO: SUBIR IMÁGENES */}
            {activeSection === 'catalog-images' && (
              <section
                onPaste={(e) => handlePasteImage(e, false)}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-6 text-xs"
              >
                <div className="border-b border-slate-200 dark:border-slate-800 pb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                      Galería y Compresor WebP Automático
                    </h2>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                      Las fotos JPG y PNG se comprimen en tu navegador mediante Canvas a WebP liviano antes de enviarse a Firestore. SVG se conserva vectorial.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 self-start">
                    {compressionStats.processedCount > 0 && (
                      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold tabular-nums">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Ahorrado en Firestore: {formatFileBytes(compressionStats.totalSavedBytes)} (-{compressionStats.averageSavingsPct}% · {compressionStats.processedCount} {compressionStats.processedCount === 1 ? 'img' : 'imgs'})
                        </span>
                      </div>
                    )}

                    <div
                      role="group"
                      aria-label="Perfil de compresión WebP automático"
                      className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    >
                      {(Object.keys(WEBP_COMPRESSION_PRESETS) as WebpCompressionPresetId[]).map((presetKey) => {
                        const preset = WEBP_COMPRESSION_PRESETS[presetKey];
                        const active = webpPreset === presetKey;
                        const shortTitle =
                          presetKey === 'compact'
                            ? 'Liviano 720px'
                            : presetKey === 'standard'
                              ? 'Estándar 900px'
                              : 'Nitidez 1280px';
                        return (
                          <button
                            key={presetKey}
                            type="button"
                            onClick={() => setWebpPreset(presetKey)}
                            aria-pressed={active}
                            title={preset.label}
                            className={`px-2.5 py-1.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                              active
                                ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6] shadow-xs'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700'
                            }`}
                          >
                            {shortTitle}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <label
                  htmlFor="admin-gallery-file-input"
                  onDragEnter={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDragging(true);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    e.dataTransfer.dropEffect = 'copy';
                    setIsDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDragging(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDragging(false);
                    void handleFilesSelected(e.dataTransfer.files, e.dataTransfer);
                  }}
                  className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all block select-none ${
                    isDragging
                      ? 'border-[#EA580C] bg-orange-500/10 ring-2 ring-[#EA580C]/30 scale-[1.005]'
                      : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 hover:border-[#0EA5E9]'
                  }`}
                >
                  <input
                    id="admin-gallery-file-input"
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      void handleFilesSelected(e.target.files);
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                  <div className="pointer-events-none space-y-1.5">
                    {isAnalyzingImages ? (
                      <Loader2 className="w-9 h-9 mx-auto text-[#0EA5E9] animate-spin" />
                    ) : (
                      <Upload className={`w-9 h-9 mx-auto ${isDragging ? 'text-[#EA580C]' : 'text-[#0EA5E9]'}`} />
                    )}
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {isAnalyzingImages
                        ? 'Comprimiendo con Canvas WebP y analizando resolución...'
                        : isDragging
                        ? 'Soltá para comprimir y validar tus imágenes'
                        : 'Tocá o arrastrá tus imágenes aquí'}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      Compatible con JPG, PNG, WebP, SVG y Ctrl+V · Peso máx. 10 MB · Resolución recomendada ≥ {MIN_RECOMMENDED_RESOLUTION}×{MIN_RECOMMENDED_RESOLUTION} px
                    </p>
                  </div>
                </label>

                {stagedImages.length > 0 && (() => {
                  const uploadableItems = stagedImages.filter((s) => s.severity !== 'error');
                  const uploadableCount = uploadableItems.length;
                  const batchOriginalBytes = uploadableItems.reduce((acc, s) => acc + s.originalBytes, 0);
                  const batchCompressedBytes = uploadableItems.reduce(
                    (acc, s) => acc + (s.compressedBytes ?? s.originalBytes),
                    0
                  );
                  const batchSavedBytes = Math.max(0, batchOriginalBytes - batchCompressedBytes);
                  const batchSavingsPct =
                    batchOriginalBytes > 0
                      ? Math.round((batchSavedBytes / batchOriginalBytes) * 100)
                      : 0;
                  return (
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-200 dark:border-slate-700 pb-3">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            Previsualización y compresión WebP ({stagedImages.length})
                          </h3>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {batchSavedBytes > 0
                              ? `Optimización lista para Firestore: ${formatFileBytes(batchOriginalBytes)} → ${formatFileBytes(batchCompressedBytes)} (-${batchSavingsPct}% de ahorro)`
                              : 'Verificá dimensiones en píxeles y peso optimizado antes de incorporar a la galería sincronizada.'}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 max-w-full">
                          <button
                            type="button"
                            onClick={handleClearStagedImages}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Limpiar bandeja
                          </button>
                          <button
                            type="button"
                            disabled={uploadableCount === 0}
                            onClick={handleCommitStagedImages}
                            className="px-4 py-1.5 rounded-lg bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 disabled:opacity-50 text-[#4BA2B6] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Subir válidas ({uploadableCount})</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {stagedImages.map((item) => {
                          const borderTone =
                            item.severity === 'error'
                              ? 'border-rose-300 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/20'
                              : item.severity === 'warning'
                              ? 'border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900'
                              : 'border-emerald-300/80 dark:border-emerald-800/80 bg-white dark:bg-slate-900';

                          return (
                            <div
                              key={item.id}
                              className={`rounded-xl border p-3 flex gap-3 items-start ${borderTone}`}
                            >
                              <div className="w-20 h-20 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 overflow-hidden flex items-center justify-center shrink-0">
                                {item.previewUrl ? (
                                  <img
                                    src={item.previewUrl}
                                    alt={item.name}
                                    className="w-full h-full object-contain"
                                  />
                                ) : (
                                  <XCircle className="w-6 h-6 text-rose-500" />
                                )}
                              </div>

                              <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="flex items-start justify-between gap-1.5">
                                  <input
                                    type="text"
                                    value={item.name}
                                    aria-label="Nombre de la imagen"
                                    disabled={item.severity === 'error'}
                                    onChange={(e) =>
                                      setStagedImages((prev) =>
                                        prev.map((s) =>
                                          s.id === item.id ? { ...s, name: e.target.value } : s
                                        )
                                      )
                                    }
                                    className="w-full min-w-0 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9] disabled:opacity-60"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveStagedImage(item.id)}
                                    aria-label="Quitar de previsualización"
                                    className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                  <span>
                                    {item.outputWidth && item.outputHeight
                                      ? `${item.outputWidth} × ${item.outputHeight} px`
                                      : item.width > 0
                                        ? `${item.width} × ${item.height} px`
                                        : 'Sin resolución'}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>
                                    {formatFileBytes(item.originalBytes)}
                                    {item.compressedBytes && item.compressedBytes < item.originalBytes
                                      ? ` → ${formatFileBytes(item.compressedBytes)}`
                                      : ''}
                                  </span>
                                  {item.outputFormat && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                                        {item.outputFormat.toUpperCase()}
                                        {item.savingsPct && item.savingsPct > 0 ? ` -${item.savingsPct}%` : ''}
                                      </span>
                                    </>
                                  )}
                                </div>

                                <div className="space-y-0.5">
                                  {item.messages.map((msg, idx) => (
                                    <p
                                      key={idx}
                                      className={`flex items-start gap-1 text-[11px] font-semibold leading-snug ${
                                        item.severity === 'error'
                                          ? 'text-rose-600 dark:text-rose-400'
                                          : item.severity === 'warning'
                                          ? 'text-amber-600 dark:text-amber-400'
                                          : 'text-emerald-600 dark:text-emerald-400'
                                      }`}
                                    >
                                      {item.severity === 'error' ? (
                                        <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                      ) : item.severity === 'warning' ? (
                                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                      ) : (
                                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                      )}
                                      <span>{msg}</span>
                                    </p>
                                  ))}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                <form
                  onSubmit={handleAddImageByUrl}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 bg-slate-50 dark:bg-slate-800/60 p-4 border border-slate-200 dark:border-slate-700 rounded-xl"
                >
                  <div className="sm:col-span-4">
                    <input
                      type="text"
                      value={imageNameInput}
                      onChange={(e) => setImageNameInput(e.target.value)}
                      placeholder="Nombre (ej: Termo 1L)"
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="sm:col-span-6 relative">
                    <LinkIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="url"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="https://... enlace directo"
                      required
                      className="w-full pl-8 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      className="w-full py-2 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] font-bold rounded-lg cursor-pointer"
                    >
                      Agregar
                    </button>
                  </div>
                </form>

                {uploadedImages.length === 0 ? (
                  <p className="text-center py-6 text-slate-500 dark:text-slate-400">
                    Todavía no subiste imágenes personalizadas.
                  </p>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                      {paginatedGalleryImages.map((img) => (
                        <div
                          key={img.id}
                          className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-800/40 flex flex-col"
                        >
                          <div className="aspect-square bg-white dark:bg-slate-900 p-2 flex items-center justify-center">
                            <img
                              src={img.dataUrl}
                              alt={img.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain"
                            />
                          </div>
                          <div className="p-2.5 space-y-2 border-t border-slate-200 dark:border-slate-800">
                            <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {img.name}
                            </p>
                            <div className="flex items-center justify-between gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setProdImage(img.dataUrl);
                                  setProdImageStats({ width: 0, height: 0, bytes: null });
                                  navigateTo('catalog-create');
                                  showToast('Imagen asignada al formulario');
                                }}
                                className="flex-1 py-1 bg-transparent border border-[#4BA2B6] text-[#4BA2B6] font-semibold rounded-md flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>Usar</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteImage(img.id);
                                  showToast('Imagen eliminada');
                                }}
                                className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                                title="Eliminar imagen"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {(totalGalleryPages > 1 || (hasMoreImages && onLoadMoreImages)) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/70 dark:bg-slate-800/30 text-xs">
                        <span className="text-slate-600 dark:text-slate-300 tabular-nums">
                          Mostrando{' '}
                          <strong className="text-slate-900 dark:text-slate-100">
                            {galleryStartIdx + 1}–
                            {Math.min(
                              galleryStartIdx + GALLERY_PAGE_SIZE,
                              uploadedImages.length
                            )}
                          </strong>{' '}
                          de{' '}
                          <strong className="text-slate-900 dark:text-slate-100">
                            {uploadedImages.length}
                          </strong>{' '}
                          imágenes
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {totalGalleryPages > 1 && (
                            <>
                              <button
                                type="button"
                                disabled={safeGalleryPage <= 1}
                                onClick={() => setGalleryPage((p) => Math.max(1, p - 1))}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                                <span>Anterior</span>
                              </button>
                              <span className="px-2.5 py-1 font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                                {safeGalleryPage} / {totalGalleryPages}
                              </span>
                              <button
                                type="button"
                                disabled={safeGalleryPage >= totalGalleryPages}
                                onClick={() =>
                                  setGalleryPage((p) => Math.min(totalGalleryPages, p + 1))
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                              >
                                <span>Siguiente</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          {hasMoreImages &&
                            onLoadMoreImages &&
                            safeGalleryPage >= totalGalleryPages && (
                              <button
                                type="button"
                                disabled={isLoadingMoreImages}
                                onClick={onLoadMoreImages}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-[#0284C7] dark:text-sky-300 font-semibold cursor-pointer disabled:opacity-50"
                              >
                                {isLoadingMoreImages && (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                )}
                                <span>
                                  {isLoadingMoreImages
                                    ? 'Cargando...'
                                    : 'Cargar más de la nube'}
                                </span>
                              </button>
                            )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* 2E. CATÁLOGO: CATEGORÍAS */}
            {activeSection === 'catalog-categories' && (
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5 text-xs">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                    Gestión de Categorías
                  </h2>
                  <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                    Creá, renombrá o eliminá categorías. Los cambios se sincronizan en vivo con la tienda.
                  </p>
                </div>

                <form
                  onSubmit={handleCreateCategory}
                  className="flex flex-col sm:flex-row gap-2.5 bg-slate-50 dark:bg-slate-800/60 p-4 border border-slate-200 dark:border-slate-700 rounded-xl"
                >
                  <input
                    type="text"
                    value={newCategoryLabel}
                    onChange={(e) => setNewCategoryLabel(e.target.value)}
                    placeholder="Nombre de nueva categoría (Ej: Bazar, Automotor, Juguetes...)"
                    required
                    className="flex-1 px-3 py-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] font-bold rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Agregar categoría</span>
                  </button>
                </form>

                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {selectableCategories.map((cat) => {
                    const count = products.filter((p) => p.category === cat.id).length;
                    const isEditingThis = editingCatId === cat.id;

                    return (
                      <div
                        key={cat.id}
                        className="p-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {isEditingThis ? (
                            <input
                              type="text"
                              value={editingCatLabel}
                              onChange={(e) => setEditingCatLabel(e.target.value)}
                              className="w-full min-w-0 px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-[#0EA5E9] rounded-lg text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-hidden"
                            />
                          ) : (
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 dark:text-slate-100 text-sm truncate">
                                {cat.label}
                              </p>
                              <span className="font-mono text-[11px] text-slate-400">
                                {cat.id}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:gap-3 max-w-full">
                          <span className="text-slate-500 dark:text-slate-400 font-semibold tabular-nums">
                            {count} {count === 1 ? 'producto' : 'productos'}
                          </span>

                          {isEditingThis ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  if (editingCatLabel.trim()) {
                                    onUpdateCategory(cat.id, editingCatLabel.trim());
                                    showToast('Categoría actualizada');
                                  }
                                  setEditingCatId(null);
                                }}
                                className="p-1.5 bg-transparent border border-[#4BA2B6] text-[#4BA2B6] rounded-lg cursor-pointer"
                                title="Guardar"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingCatId(null)}
                                className="px-2.5 py-1 border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-lg cursor-pointer"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedCategoryBannerId(cat.id);
                                  navigateToBannerTab('category');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-slate-700 text-[#0284C7] dark:text-sky-300 font-semibold hover:bg-sky-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                                title="Editar carruseles, precategorías y diseño"
                              >
                                <SlidersHorizontal className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Banners</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCatId(cat.id);
                                  setEditingCatLabel(cat.label);
                                }}
                                className="p-1.5 text-[#0EA5E9] hover:bg-[#3E8DA0]/10 rounded-lg cursor-pointer"
                                title="Renombrar categoría"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (count > 0) {
                                    showToast(
                                      `Mové o eliminá los ${count} productos antes de borrar esta categoría`
                                    );
                                    return;
                                  }
                                  onDeleteCategory(cat.id);
                                  showToast(`Categoría "${cat.label}" eliminada`);
                                }}
                                className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-[#3E8DA0]/10 rounded-lg cursor-pointer"
                                title="Eliminar categoría"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 3. VENTAS Y PEDIDOS */}
            {activeSection === 'orders' && (
              <Suspense fallback={<AdminModuleFallback label="Cargando pedidos..." />}>
                <AdminOrdersView
                  orders={allOrders}
                  currency={storeSettings.currency}
                  selectedOrder={selectedOrderDetail}
                  onSelectOrder={setSelectedOrderDetail}
                  onChangeOrderStatus={handleOrderStatusChange}
                  onUpdateOrderLogistics={handleOrderLogisticsUpdate}
                  onDeleteOrder={handleDeleteOrder}
                  pushPermission={pushPermission}
                  onRequestPushPermission={onRequestPushPermission}
                  emailServiceStatus={emailServiceStatus}
                  emailLogs={emailLogs}
                  storeName={storeSettings.storeName}
                  emailTemplates={storeSettings.emailTemplates}
                  businessInfo={storeSettings.businessInfo}
                  onNotify={showToast}
                  hasMoreOrders={hasMoreOrders}
                  isLoadingMoreOrders={isLoadingMoreOrders}
                  onLoadMoreOrders={onLoadMoreOrders}
                  onSendPushAlert={async (order) => {
                    const res = onNotifyOrderStatus
                      ? await onNotifyOrderStatus(order, order.status)
                      : undefined;
                    showToast(
                      order.customerEmail
                        ? `Notificando pedido #${order.id} (Push + Email a ${order.customerEmail})`
                        : `Alerta Push enviada para pedido #${order.id}`
                    );
                    return res;
                  }}
                />
              </Suspense>
            )}

            {/* 4. CLIENTES */}
            {activeSection === 'customers' && (
              <Suspense fallback={<AdminModuleFallback label="Cargando clientes..." />}>
                <AdminCustomersView
                  customers={allCustomers}
                  currency={storeSettings.currency}
                />
              </Suspense>
            )}

            {/* 5. SEO Y METAETIQUETAS */}
            {activeSection === 'seo' && (
              <Suspense fallback={<AdminModuleFallback label="Cargando editor SEO..." />}>
                <AdminSeoEditor
                  seoSettings={seoSettings}
                  storeName={storeSettings.storeName}
                  uploadedImages={uploadedImages}
                  onSaveSeo={(next) => {
                    if (onSaveSeoSettings) {
                      onSaveSeoSettings(next);
                    } else {
                      showToast('Metaetiquetas SEO actualizadas');
                    }
                  }}
                  showToast={showToast}
                />
              </Suspense>
            )}

            {/* 5. PANEL UNIFICADO DE BANNERS (HERO, PROMO Y CATEGORÍAS) */}
            {activeSection === 'banners' && (
              <div className="space-y-3">
                {/* Unified Header + 3-Tab Switcher */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 sm:p-4 space-y-3">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Images className="w-4 h-4 text-[#4BA2B6] shrink-0" />
                      <div className="min-w-0">
                        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight truncate">
                          Gestión de Banners
                        </h2>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          Administrá Hero de portada, bloques promocionales y banners por categoría desde un único panel.
                        </p>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
                      <span>{heroBannerSettings.slides.length} placas Hero</span>
                      <span aria-hidden="true" className="mx-1.5 text-slate-300 dark:text-slate-600">
                        ·
                      </span>
                      <span>{promoBlocksCount} bloques promo</span>
                      <span aria-hidden="true" className="mx-1.5 text-slate-300 dark:text-slate-600">
                        ·
                      </span>
                      <span>{selectableCategories.length} categorías</span>
                    </div>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Secciones independientes de gestión de banners"
                    className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 rounded-lg"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeBannerTab === 'hero-main'}
                      onClick={() => navigateToBannerTab('hero-main')}
                      className={`min-h-[38px] px-2.5 py-1.5 rounded-md text-xs font-bold flex items-center justify-between gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#4BA2B6] ${
                        activeBannerTab === 'hero-main'
                          ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6] shadow-2xs'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-900/60'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <Images className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Banner Hero</span>
                      </span>
                      <span
                        className={`text-[11px] tabular-nums shrink-0 ${
                          activeBannerTab === 'hero-main'
                            ? 'text-[#4BA2B6]'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {heroBannerSettings.slides.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeBannerTab === 'hero-grid'}
                      onClick={() => navigateToBannerTab('hero-grid')}
                      className={`min-h-[38px] px-2.5 py-1.5 rounded-md text-xs font-bold flex items-center justify-between gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#4BA2B6] ${
                        activeBannerTab === 'hero-grid'
                          ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6] shadow-2xs'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-900/60'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <Monitor className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Cuadrícula 4 Bloques</span>
                      </span>
                      <span
                        className={`text-[11px] tabular-nums shrink-0 ${
                          activeBannerTab === 'hero-grid'
                            ? 'text-[#4BA2B6]'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        1+{(heroBannerSettings.secondaryBanners || []).length || 3}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeBannerTab === 'pirata-plus'}
                      onClick={() => navigateToBannerTab('pirata-plus')}
                      className={`min-h-[38px] px-2.5 py-1.5 rounded-md text-xs font-bold flex items-center justify-between gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#4BA2B6] ${
                        activeBannerTab === 'pirata-plus'
                          ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6] shadow-2xs'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-900/60'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Franjas Beneficios</span>
                      </span>
                      <span
                        className={`text-[11px] tabular-nums shrink-0 ${
                          activeBannerTab === 'pirata-plus'
                            ? 'text-[#4BA2B6]'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {benefitStripStatusLabel}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeBannerTab === 'promo-blocks'}
                      onClick={() => navigateToBannerTab('promo-blocks')}
                      className={`min-h-[38px] px-2.5 py-1.5 rounded-md text-xs font-bold flex items-center justify-between gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#4BA2B6] ${
                        activeBannerTab === 'promo-blocks'
                          ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6] shadow-2xs'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-900/60'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Bloques Promo</span>
                      </span>
                      <span
                        className={`text-[11px] tabular-nums shrink-0 ${
                          activeBannerTab === 'promo-blocks'
                            ? 'text-[#4BA2B6]'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {promoBlocksCount}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeBannerTab === 'home-categories'}
                      onClick={() => navigateToBannerTab('home-categories')}
                      className={`min-h-[38px] px-2.5 py-1.5 rounded-md text-xs font-bold flex items-center justify-between gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#4BA2B6] ${
                        activeBannerTab === 'home-categories'
                          ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6] shadow-2xs'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-900/60'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <Layers className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Cat. en Portada</span>
                      </span>
                      <span
                        className={`text-[11px] tabular-nums shrink-0 ${
                          activeBannerTab === 'home-categories'
                            ? 'text-[#4BA2B6]'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {promoBannerConfig.showVisualCategoriesOnHome === false ? 'OFF' : 'ON'}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeBannerTab === 'category'}
                      onClick={() => navigateToBannerTab('category')}
                      className={`min-h-[38px] px-2.5 py-1.5 rounded-md text-xs font-bold flex items-center justify-between gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#4BA2B6] ${
                        activeBannerTab === 'category'
                          ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6] shadow-2xs'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-900/60'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Por Categoría</span>
                      </span>
                      <span
                        className={`text-[11px] tabular-nums shrink-0 ${
                          activeBannerTab === 'category'
                            ? 'text-[#4BA2B6]'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {selectableCategories.length}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Conditionally mount only the active banner editor to avoid rendering bottlenecks */}
                <Suspense fallback={<AdminModuleFallback label="Cargando editor de banners..." />}>
                  {activeBannerTab !== 'category' ? (
                    <div role="tabpanel">
                      <AdminBannersStudioPanel
                        embedded
                        externalTab={activeBannerTab}
                        onSelectSectionTab={navigateToBannerTab}
                        onOpenCategoryBanners={() => navigateToBannerTab('category')}
                        heroSettings={heroBannerSettings}
                        promoConfig={promoBannerConfig}
                        categoryBannersMap={effectiveCategoryBannersMap}
                        categories={categories}
                        products={products}
                        uploadedImages={uploadedImages}
                        onSaveHeroSettings={(next, options) => {
                          if (onSaveHeroBannerSettings) {
                            onSaveHeroBannerSettings(next, options);
                          } else if (!options?.silent) {
                            showToast('Banner principal actualizado');
                          }
                        }}
                        onSavePromoConfig={(next, options) => {
                          if (onSavePromoBannerConfig) {
                            onSavePromoBannerConfig(next, options);
                          } else if (!options?.silent) {
                            showToast('Cuadrícula de banners actualizada');
                          }
                        }}
                        onSaveCategoryBannersMap={(next, silent = false, skipCloud = false) => {
                          setFallbackCategoryBannersMap(next);
                          if (onSaveCategoryBannersMap) {
                            onSaveCategoryBannersMap(next, silent, skipCloud);
                          } else if (!silent) {
                            showToast('Banners por categoría actualizados');
                          }
                        }}
                        showToast={showToast}
                      />
                    </div>
                  ) : (
                    <div role="tabpanel">
                      <AdminCategoryBannersEditor
                        embedded
                        bannersMap={effectiveCategoryBannersMap}
                        heroSettings={heroBannerSettings}
                        promoConfig={promoBannerConfig}
                        categories={categories}
                        products={products}
                        uploadedImages={uploadedImages}
                        initialCategoryId={selectedCategoryBannerId}
                        visualSectionStyle={promoBannerConfig.visualCategoriesSectionStyle}
                        onSaveVisualSectionStyle={(nextSectionStyle) => {
                          const resolvedBlocks = resolvePromoGridBlocks(promoBannerConfig);
                          const nextPromoConfig = syncConfigWithBlocks(
                            resolvedBlocks,
                            nextSectionStyle,
                            {
                              modularInitialized: promoBannerConfig.modularInitialized,
                              showVisualCategoriesOnHome:
                                promoBannerConfig.showVisualCategoriesOnHome,
                              pirataPlusBanner: promoBannerConfig.pirataPlusBanner,
                              homeSectionsOrder: promoBannerConfig.homeSectionsOrder,
                            }
                          );
                          savePromoBannerConfig(nextPromoConfig);
                          if (onSavePromoBannerConfig) {
                            onSavePromoBannerConfig(nextPromoConfig);
                          }
                        }}
                        onSaveMap={(next, silent = false, skipCloud = false) => {
                          setFallbackCategoryBannersMap(next);
                          if (onSaveCategoryBannersMap) {
                            onSaveCategoryBannersMap(next, silent, skipCloud);
                          } else if (!silent) {
                            showToast('Banners y precategorías actualizados');
                          }
                        }}
                        onSaveHeroSettings={(next, options) => {
                          if (onSaveHeroBannerSettings) {
                            onSaveHeroBannerSettings(next, options);
                          }
                        }}
                        onSavePromoConfig={(next, options) => {
                          if (onSavePromoBannerConfig) {
                            onSavePromoBannerConfig(next, options);
                          }
                        }}
                        showToast={showToast}
                      />
                    </div>
                  )}
                </Suspense>
              </div>
            )}

            {/* 5C. PLANTILLAS DE EMAIL POR ESTADO */}
            {activeSection === 'email-templates' && (
              <Suspense fallback={<AdminModuleFallback label="Cargando plantillas de email..." />}>
                <AdminEmailTemplatesEditor
                  templates={storeSettings.emailTemplates}
                  storeName={storeSettings.storeName}
                  businessInfo={storeSettings.businessInfo}
                  orders={allOrders}
                  emailServiceStatus={emailServiceStatus}
                  onSaveTemplates={(nextTemplates) => {
                    handleSaveSettings({
                      ...storeSettings,
                      emailTemplates: nextTemplates,
                    });
                  }}
                  onSendTestEmail={onSendTestTemplateEmail}
                  onOpenBusinessInfo={() => navigateTo('pirata-info')}
                  onOpenEmailCredentials={() => navigateTo('email-credentials')}
                  showToast={showToast}
                />
              </Suspense>
            )}

            {/* 5C-2. CREDENCIALES DE PROVEEDORES DE EMAIL (RESEND / SENDGRID) */}
            {activeSection === 'email-credentials' && (
              <Suspense fallback={<AdminModuleFallback label="Cargando proveedores de email..." />}>
                <AdminEmailCredentialsPanel
                  emailServiceStatus={emailServiceStatus}
                  onEmailServiceStatusChange={onEmailServiceStatusChange}
                  onOpenEmailTemplates={() => navigateTo('email-templates')}
                  showToast={showToast}
                />
              </Suspense>
            )}

            {/* 5D. DATOS DEL PIRATA */}
            {activeSection === 'pirata-info' && (
              <Suspense fallback={<AdminModuleFallback label="Cargando datos de la tienda..." />}>
                <AdminPirataInfoView
                  businessInfo={storeSettings.businessInfo}
                  onSaveBusinessInfo={(nextBusinessInfo) => {
                    handleSaveSettings({
                      ...storeSettings,
                      businessInfo: nextBusinessInfo,
                    });
                  }}
                  onOpenEmailTemplates={() => navigateTo('email-templates')}
                  showToast={showToast}
                />
              </Suspense>
            )}

            {/* 3A-2. PREGUNTAS Y RESPUESTAS */}
            {activeSection === 'questions' && (
              <Suspense fallback={<AdminModuleFallback label="Cargando preguntas..." />}>
                <AdminQuestionsPanel
                  questions={mergedAdminQuestions}
                  products={products}
                  isCloudAdmin={isCloudAdmin}
                  isLoading={isLoadingQuestions}
                  loadError={questionsLoadError}
                  storeName={storeSettings.storeName}
                  businessInfo={storeSettings.businessInfo}
                  onEmailErrorAlert={onEmailErrorAlert}
                  showToast={showToast}
                  hasMoreCloud={hasMoreAdminQuestions}
                  isLoadingMoreCloud={isLoadingMoreAdminQuestions}
                  onLoadMoreCloud={() => void handleLoadMoreAdminQuestions()}
                />
              </Suspense>
            )}

            {/* 6. CONFIGURACIÓN */}
            {activeSection === 'settings' && (
              <Suspense fallback={<AdminModuleFallback label="Cargando configuración..." />}>
                <AdminSettingsView
                  settings={storeSettings}
                  onSaveSettings={handleSaveSettings}
                  onOpenEmailCredentials={() => navigateTo('email-credentials')}
                  previewProduct={products[0]}
                  uploadedImages={uploadedImages}
                  promoBannerConfig={promoBannerConfig}
                  heroBannerSettings={heroBannerSettings}
                  catalogCount={products.length}
                  onApplyCardPaletteRetroactively={
                    onApplyCardPaletteRetroactively
                      ? async (config, options) => {
                          return onApplyCardPaletteRetroactively(config, options);
                        }
                      : undefined
                  }
                  isCloudAdmin={isCloudAdmin}
                  showToast={showToast}
                />
              </Suspense>
            )}
          </main>
        </div>

        {/* Delete Product Confirmation Modal (Zero window.confirm) */}
        {deleteConfirmProduct && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[1px] overflow-y-auto animate-in fade-in"
            role="dialog"
            aria-modal="true"
            onClick={() => setDeleteConfirmProduct(null)}
          >
            <div
              className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Confirmar eliminación
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 break-words">
                    ¿Querés quitar permanentemente{' '}
                    <strong className="text-slate-800 dark:text-slate-200">
                      "{deleteConfirmProduct.title}"
                    </strong>{' '}
                    del catálogo de la tienda?
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmProduct(null)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const deletedId = deleteConfirmProduct.id;
                    const deletedTitle = deleteConfirmProduct.title;
                    onDeleteProduct(deletedId);
                    if (editingProductId === deletedId) {
                      resetProductForm();
                      setActiveSection('catalog-list');
                    }
                    showToast(`"${deletedTitle.slice(0, 26)}..." eliminado`);
                    setDeleteConfirmProduct(null);
                  }}
                  className="px-4 py-2 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-xs font-bold rounded-lg cursor-pointer"
                >
                  Sí, eliminar producto
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
