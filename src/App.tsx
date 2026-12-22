/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
  useDeferredValue,
  startTransition,
  lazy,
  Suspense,
} from 'react';
import {
  ArrowLeft,
  Zap,
  Truck,
  CreditCard,
  Filter,
  Heart,
  ArrowUpDown,
  ShoppingBag,
  WifiOff,
  ChevronDown,
  ArrowUp,
  X,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useOrderPushNotifications } from './hooks/useOrderPushNotifications';
import { Product, ProductCardBackgroundConfig, CartItem, Order, OrderPaymentStatus, FilterState, CategoryItem, UploadedImage, PriceAlertPreference } from './types';
import { INITIAL_PRODUCTS, BUSINESS_CATEGORIES } from './data/products';
import { Header } from './components/Header';
import { matchesProductSearchQuery } from './components/SearchAutocomplete';
import { HeroBanner } from './components/HeroBanner';
import { PirataPlusBanner } from './components/PirataPlusBanner';
import {
  PromoBannerGrid,
  PromoBannerGridConfig,
  PromoBannerItem,
  loadPromoBannerConfig,
  resolvePromoGridBlocks,
  sanitizeHomeSectionsOrder,
  sanitizePromoLinkUrl,
  savePromoBannerConfig,
  syncConfigWithBlocks,
} from './components/PromoBannerGrid';
import { ProductCard } from './components/ProductCard';
import { MobileBottomNav } from './components/MobileBottomNav';
import {
  getCategoryBrands,
  getCategorySubcategories,
  productMatchesBrand,
  productMatchesSubcategory,
} from './utils/categoryCatalog';
import type { AuthUser } from './components/AuthModal';
import { PriceRangeFilter } from './components/PriceRangeFilter';
import { Footer } from './components/Footer';
import {
  extractCategoryIdFromLink,
  extractProductIdFromLink,
  inferBannerRedirectType,
  sanitizeBannerLinkUrl,
} from './utils/bannerLinks';
import {
  resolveCategoryBannerForDevice,
  resolveHeroSettingsForDevice,
  resolvePromoConfigForDevice,
} from './config/responsiveBannerConfig';
import { useStorefrontViewport } from './utils/useStorefrontViewport';

const BenefitsBar = lazy(() =>
  import('./components/BenefitsBar').then((m) => ({ default: m.BenefitsBar }))
);
const CategoryVisualBannersView = lazy(() =>
  import('./components/CategoryVisualBannersView').then((m) => ({
    default: m.CategoryVisualBannersView,
  }))
);

const CategoryDetailHeader = lazy(() =>
  import('./components/CategoryDetailHeader').then((m) => ({ default: m.CategoryDetailHeader }))
);
const ProductDetailModal = lazy(() =>
  import('./components/ProductDetailModal').then((m) => ({ default: m.ProductDetailModal }))
);
const CartDrawer = lazy(() =>
  import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer }))
);
const CheckoutModal = lazy(() =>
  import('./components/CheckoutModal').then((m) => ({ default: m.CheckoutModal }))
);
const PostalCodeModal = lazy(() =>
  import('./components/PostalCodeModal').then((m) => ({ default: m.PostalCodeModal }))
);
const AuthModal = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal }))
);
const OrdersAndAlertsModal = lazy(() =>
  import('./components/OrdersAndAlertsModal').then((m) => ({ default: m.OrdersAndAlertsModal }))
);
const PriceAlertsModal = lazy(() =>
  import('./components/PriceAlertsModal').then((m) => ({ default: m.PriceAlertsModal }))
);
const AdminAuthModal = lazy(() =>
  import('./components/AdminAuthModal').then((m) => ({ default: m.AdminAuthModal }))
);
const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const VisualSearchModal = lazy(() =>
  import('./components/VisualSearchModal').then((m) => ({ default: m.VisualSearchModal }))
);
const WelcomeAlertsPrompt = lazy(() =>
  import('./components/WelcomeAlertsPrompt').then((m) => ({
    default: m.WelcomeAlertsPrompt,
  }))
);
import {
  SeoSettings,
  StoreSettings,
  DEFAULT_STORE_SETTINGS,
  mergePirataBusinessInfo,
} from './data/adminMockData';
import {
  mergeOrderEmailTemplates,
  OrderEmailTemplate,
  OrderEmailTemplateStatus,
} from './utils/emailTemplates';
import {
  applySeoMetadataToDocument,
  loadSeoSettings,
  saveSeoSettings,
} from './utils/seoManager';
import {
  HeroBannerSettings,
  loadHeroBannerSettings,
  normalizeHeroBannerSettings,
  saveHeroBannerSettings,
} from './config/heroBannerConfig';
import {
  CategoryBannersMap,
  loadCategoryBannersMap,
  mergeCategoryBannersPreservingLocalMedia,
  resolveCategoryBannerConfig,
  saveCategoryBannersMap,
} from './config/categoryBannerConfig';
import {
  PRICE_ALERTS_STORAGE_KEY,
  loadPriceAlerts,
} from './utils/priceAlerts';
import { mergeShippingZones } from './utils/shippingCalculator';
import { dispatchPriceDropNotification } from './services/pushNotifications';
import { NotificationOverlay } from './components/NotificationOverlay';
import {
  showToast,
  showEmailErrorAlert,
  dismissEmailErrorAlert,
} from './utils/notificationBus';
import {
  areJsonEqual,
  scheduleIdleStorageWrite,
  scheduleIdleTask,
} from './utils/idleStorage';
import { workerFetchJson } from './utils/backgroundWorker';
import { formatNumberAR } from './utils/formatters';
import {
  EmailServiceStatus,
  OrderEmailLogItem,
  EMAIL_BROADCAST_CHANNEL,
  fetchEmailServiceStatus,
  saveEmailProviderConfigToServer,
  sendOrderStatusEmail,
  sendTestOrderEmail,
  getStoredOrderEmailLogs,
  clearOrderEmailLogs,
  getEmailProviderLabel,
} from './services/orderEmailNotifications';
import {
  normalizeEmailNotificationPreferences,
  syncEmailSubscriptionPreferences,
} from './services/emailSubscription';
import { useFirebase } from './components/FirebaseProvider';
import { auth, isPrimaryAdminUser } from './firebase';
import {
  CloudUserPreferencesPayload,
  FirestorePageMeta,
  applyCardPaletteToFirestoreProducts,
  createOrderInFirestore,
  deleteCategoryFromFirestore,
  deleteCategoryBannerFromFirestore,
  deleteProductFromFirestore,
  deleteUploadedImageFromFirestore,
  ensureUserProfileInFirestore,
  fetchAdminEmailIntegrationFromFirestore,
  fetchMoreOrdersFromFirestore,
  fetchMorePublicProductsFromFirestore,
  fetchMoreUploadedImagesFromFirestore,
  migrateExistingProductsTexturesInFirestore,
  saveCategoryBannersMapToFirestore,
  saveCategoryToFirestore,
  saveProductsBulkToFirestore,
  saveProductToFirestore,
  saveStoreConfigToFirestore,
  saveUploadedImageToFirestore,
  seedInitialStorefrontToFirestore,
  subscribePublicStorefront,
  subscribeUserCloudState,
  deleteOrderFromFirestore,
  updateOrderLogisticsInFirestore,
  updateOrderStatusInFirestore,
  upsertUserPreferencesToFirestore,
  upsertUserProfileToFirestore,
} from './services/firestoreSync';
import {
  applyCardPaletteToCatalogProducts,
  migrateProductsWithThematicTextures,
  needsThematicTextureMigration,
  THEMATIC_TEXTURE_MIGRATION_VERSION,
} from './utils/productTextureMigration';
import { extractFlashBannerPalette } from './config/productCardCustomization';

function buildPrefsSignature(prefs: CloudUserPreferencesPayload): string {
  return JSON.stringify({
    cart: prefs.cart.map((c) => ({ id: c.product.id, q: c.quantity, p: c.product.price })),
    favorites: [...prefs.favorites].sort(),
    priceAlerts: prefs.priceAlerts,
    postalCode: prefs.postalCode,
    theme: prefs.theme,
  });
}

export default function App() {
  const {
    firebaseUser,
    authReady,
    isCloudAdmin,
    userRole,
    redirectAuthEvent,
    clearRedirectAuthEvent,
    signOutCloud,
  } = useFirebase();
  const [cloudError, setCloudError] = useState<Error | null>(null);
  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem('pirata_products');
      const parsed = saved ? JSON.parse(saved) : null;
      if (Array.isArray(parsed) && parsed.length > 0) {
        const mergedLocal = parsed.map((p: Product) => {
          const seed = INITIAL_PRODUCTS.find((init) => init.id === p.id);
          if (
            seed &&
            seed.additionalImages &&
            seed.additionalImages.length > 1 &&
            (!p.additionalImages || p.additionalImages.length <= 1) &&
            p.image === seed.image
          ) {
            return { ...p, additionalImages: seed.additionalImages };
          }
          return p;
        });
        const storedStyleVersion = localStorage.getItem('pirata_card_styles_version');
        const needsLocalStyleUpgrade =
          storedStyleVersion !== THEMATIC_TEXTURE_MIGRATION_VERSION;
        const migrated = migrateProductsWithThematicTextures(mergedLocal, {
          overwriteExistingTextures: needsLocalStyleUpgrade,
        });
        if (migrated.migratedCount > 0 || needsLocalStyleUpgrade) {
          try {
            localStorage.setItem('pirata_products', JSON.stringify(migrated.products));
            localStorage.setItem(
              'pirata_card_styles_version',
              THEMATIC_TEXTURE_MIGRATION_VERSION
            );
          } catch {}
        }
        return migrated.products;
      }
      try {
        localStorage.setItem(
          'pirata_card_styles_version',
          THEMATIC_TEXTURE_MIGRATION_VERSION
        );
      } catch {}
      return INITIAL_PRODUCTS;
    } catch {
      return INITIAL_PRODUCTS;
    }
  });

  const [categories, setCategories] = useState<CategoryItem[]>(() => {
    try {
      const saved = localStorage.getItem('pirata_categories');
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : BUSINESS_CATEGORIES;
    } catch {
      return BUSINESS_CATEGORIES;
    }
  });

  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>(() => {
    try {
      const saved = localStorage.getItem('pirata_images');
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('pirata_cart');
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('pirata_favorites');
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed : ['PIR-1002'];
    } catch {
      return ['PIR-1002'];
    }
  });

  const [postalCode, setPostalCode] = useState<string>(() => {
    try {
      return localStorage.getItem('pirata_cp') || '5000';
    } catch {
      return '5000';
    }
  });

  const [filters, setFilters] = useState<FilterState>({
    category: 'all',
    searchQuery: '',
    onlyFull: false,
    onlyFreeShipping: false,
    onlyInstallmentsWithoutInterest: false,
    onlyOffers: false,
    minPrice: null,
    maxPrice: null,
    brand: null,
    subcategory: null,
    sortBy: 'relevance',
  });

  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [showAllCatalog, setShowAllCatalog] = useState(false);
  const [showVisualCategoriesView, setShowVisualCategoriesView] = useState(false);
  const [isDesktopViewport, setIsDesktopViewport] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(min-width: 768px)').matches;
  });
  const isOnline = useOnlineStatus();

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isPostalCodeModalOpen, setIsPostalCodeModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [isAdminAuthOpen, setIsAdminAuthOpen] = useState(false);
  const [isAdminViewOpen, setIsAdminViewOpen] = useState(false);
  const [checkoutItems, setCheckoutItems] = useState<CartItem[]>([]);
  const [checkoutSource, setCheckoutSource] = useState<'cart' | 'buy-now'>('cart');
  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem('pirata_orders');
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [dismissedCustomerOrderIds, setDismissedCustomerOrderIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('pirata_dismissed_customer_orders');
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
        : [];
    } catch {
      return [];
    }
  });

  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem('pirata_user');
      const parsed = saved ? JSON.parse(saved) : null;
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  });

  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem('pirata_admin_unlocked') === 'true';
    } catch {
      return false;
    }
  });

  const [isOrdersModalOpen, setIsOrdersModalOpen] = useState(false);
  const [isPriceAlertsModalOpen, setIsPriceAlertsModalOpen] = useState(false);
  const [priceAlerts, setPriceAlerts] = useState<Record<string, PriceAlertPreference>>(() =>
    loadPriceAlerts()
  );
  const prevProductPricesRef = useRef<Record<string, number>>({});
  const [highlightedOrderId, setHighlightedOrderId] = useState<string | null>(null);
  const [isVisualSearchOpen, setIsVisualSearchOpen] = useState(false);
  const [isWelcomeAlertsPromptOpen, setIsWelcomeAlertsPromptOpen] = useState(false);
  const [guestNewsletterEmail, setGuestNewsletterEmail] = useState<string>(() => {
    try {
      return localStorage.getItem('pirata_newsletter_email') || '';
    } catch {
      return '';
    }
  });
  const [guestNewsletterSubscribed, setGuestNewsletterSubscribed] = useState<boolean>(() => {
    try {
      const storedFlag = localStorage.getItem('pirata_newsletter_subscribed');
      if (storedFlag !== null) return storedFlag === '1';
      return Boolean(localStorage.getItem('pirata_newsletter_email'));
    } catch {
      return false;
    }
  });
  const [isSavingNewsletter, setIsSavingNewsletter] = useState(false);
  const [newsletterError, setNewsletterError] = useState('');
  const [seoSettings, setSeoSettings] = useState<SeoSettings>(() => loadSeoSettings());
  const [heroBannerSettings, setHeroBannerSettings] = useState<HeroBannerSettings>(() =>
    loadHeroBannerSettings()
  );
  const [promoBannerConfig, setPromoBannerConfig] = useState<PromoBannerGridConfig>(() =>
    loadPromoBannerConfig()
  );
  const [categoryBannersMap, setCategoryBannersMap] = useState<CategoryBannersMap>(() =>
    loadCategoryBannersMap()
  );
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(() => {
    try {
      const saved = localStorage.getItem('pirata_store_settings');
      const parsed = saved ? JSON.parse(saved) : null;
      return parsed && typeof parsed === 'object' && parsed.paymentMethods
        ? {
            ...DEFAULT_STORE_SETTINGS,
            ...parsed,
            emailTemplates: mergeOrderEmailTemplates(parsed.emailTemplates),
            businessInfo: mergePirataBusinessInfo(parsed.businessInfo),
            shippingZones: mergeShippingZones(parsed.shippingZones),
          }
        : DEFAULT_STORE_SETTINGS;
    } catch {
      return DEFAULT_STORE_SETTINGS;
    }
  });
  // Purge any legacy client-side card background overrides so default visual design stays locked
  useEffect(() => {
    try {
      localStorage.removeItem('pirata_local_card_backgrounds');
      localStorage.removeItem('pirata_local_store_card_bg');
    } catch {}
  }, []);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('pirata_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const firebaseUserUid = firebaseUser?.uid ?? null;
  const isPrimaryAdmin = isPrimaryAdminUser(firebaseUser);
  const firebaseUserRef = useRef(firebaseUser);
  firebaseUserRef.current = firebaseUser;
  const catalogRef = useRef<HTMLDivElement>(null);
  const seededAdminUidRef = useRef<string | null>(null);
  const rawCloudNeedsTextureMigrationRef = useRef(false);
  const migratedCloudTexturesUidRef = useRef<string | null>(null);
  const [cloudSettingsHydrated, setCloudSettingsHydrated] = useState(false);
  const activeCloudUidRef = useRef<string | null>(null);
  const pendingProfileEnsureRef = useRef<Promise<void> | null>(null);
  const currentUserRef = useRef<AuthUser | null>(null);
  currentUserRef.current = currentUser;
  const hasHydratedCloudPrefsForUidRef = useRef<string | null>(null);
  const isApplyingCloudPrefsRef = useRef(false);
  const lastSyncedPrefsSigRef = useRef('');
  const wasGuestBeforeLoginRef = useRef(false);
  const latestLocalPrefsRef = useRef<CloudUserPreferencesPayload>({
    cart,
    favorites,
    priceAlerts,
    postalCode,
    theme,
  });
  latestLocalPrefsRef.current = {
    cart,
    favorites,
    priceAlerts,
    postalCode,
    theme,
  };
  const latestStoreSnapshotRef = useRef({
    products,
    categories,
    heroBannerSettings,
    promoBannerConfig,
    seoSettings,
    storeSettings,
    categoryBannersMap,
  });
  latestStoreSnapshotRef.current = {
    products,
    categories,
    heroBannerSettings,
    promoBannerConfig,
    seoSettings,
    storeSettings,
    categoryBannersMap,
  };
  const filtersRef = useRef(filters);
  filtersRef.current = filters;
  const cartRef = useRef(cart);
  cartRef.current = cart;
  const ordersRef = useRef(orders);
  ordersRef.current = orders;
  const customerVisibleOrders = useMemo(() => {
    if (dismissedCustomerOrderIds.length === 0) return orders;
    const dismissedSet = new Set(dismissedCustomerOrderIds);
    return orders.filter((o) => !dismissedSet.has(o.id));
  }, [orders, dismissedCustomerOrderIds]);
  const [emailServiceStatus, setEmailServiceStatus] = useState<EmailServiceStatus>({
    configured: false,
    provider: 'preview',
    fromAddress: 'onboarding@resend.dev',
  });
  const [emailLogs, setEmailLogs] = useState<OrderEmailLogItem[]>(() =>
    getStoredOrderEmailLogs()
  );
  const didMountStorageRef = useRef(false);
  const isAppMountedRef = useRef(true);
  const prefsApplyTimerRef = useRef<number | null>(null);
  const productsMetaRef = useRef<FirestorePageMeta | null>(null);
  const extraCloudProductsRef = useRef<Product[]>([]);
  const [hasMoreCloudProducts, setHasMoreCloudProducts] = useState(false);
  const [isLoadingMoreProducts, setIsLoadingMoreProducts] = useState(false);
  const ordersMetaRef = useRef<FirestorePageMeta | null>(null);
  const extraCloudOrdersRef = useRef<Order[]>([]);
  const [hasMoreCloudOrders, setHasMoreCloudOrders] = useState(false);
  const [isLoadingMoreOrders, setIsLoadingMoreOrders] = useState(false);
  const imagesMetaRef = useRef<FirestorePageMeta | null>(null);
  const extraCloudImagesRef = useRef<UploadedImage[]>([]);
  const [hasMoreCloudImages, setHasMoreCloudImages] = useState(false);
  const [isLoadingMoreImages, setIsLoadingMoreImages] = useState(false);

  useEffect(() => {
    isAppMountedRef.current = true;
    return () => {
      isAppMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('pirata_theme', theme);
    } catch {}

    const applyStoreDark = !isAdminViewOpen && theme === 'dark';
    document.documentElement.classList.toggle('dark', applyStoreDark);
    document.documentElement.style.colorScheme = applyStoreDark ? 'dark' : 'light';
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', applyStoreDark ? '#0F172A' : '#4BA2B6');
    }
  }, [theme, isAdminViewOpen]);

  useEffect(() => {
    if (selectedProduct && !isAdminViewOpen) {
      const productTags =
        selectedProduct.seoTags && selectedProduct.seoTags.length > 0
          ? selectedProduct.seoTags.join(', ')
          : seoSettings.keywords;
      const productDesc =
        selectedProduct.seoMetaDescription?.trim() ||
        selectedProduct.description?.trim().slice(0, 160) ||
        seoSettings.description;
      applySeoMetadataToDocument({
        ...seoSettings,
        title: `${selectedProduct.title} | ${seoSettings.ogSiteName || 'El Pirata CBA'}`,
        description: productDesc,
        keywords: productTags,
        ogTitle: selectedProduct.title,
        ogDescription: productDesc,
        ogImage: selectedProduct.image || seoSettings.ogImage,
      });
      return;
    }
    applySeoMetadataToDocument(seoSettings);
  }, [seoSettings, selectedProduct, isAdminViewOpen]);

  const push = useOrderPushNotifications({
    onOpenOrderFromNotification: (orderId) => {
      setIsAdminViewOpen(false);
      setHighlightedOrderId(orderId || null);
      setIsOrdersModalOpen(true);
    },
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const paymentVerifyController = new AbortController();
    const params = new URLSearchParams(window.location.search);
    const mpStatus = params.get('mp');
    const urlOrderId = params.get('orderId');
    if (params.get('view') === 'orders' || mpStatus) {
      setHighlightedOrderId(urlOrderId);
      setIsOrdersModalOpen(true);
      if (mpStatus === 'success') {
        showToast('Pago registrado en Mercado Pago. Verificando acreditación...');
        if (urlOrderId) {
          void workerFetchJson<{
            paymentStatus?: OrderPaymentStatus;
            paymentReference?: string;
          }>(`/api/payments/order/${encodeURIComponent(urlOrderId)}`, {
            signal: paymentVerifyController.signal,
          })
            .then((res) => {
              if (paymentVerifyController.signal.aborted || !res.ok || !res.data) {
                return;
              }
              const data = res.data;
              if (data.paymentStatus) {
                setOrders((prev) =>
                  prev.map((o) =>
                    o.id === urlOrderId
                      ? {
                          ...o,
                          paymentStatus: data.paymentStatus as OrderPaymentStatus,
                          paymentReference: data.paymentReference || o.paymentReference,
                        }
                      : o
                  )
                );
                showToast(
                  `Estado del pago del pedido #${urlOrderId}: ${data.paymentStatus}`
                );
              }
            })
            .catch(() => {});
        }
      } else if (mpStatus === 'pending') {
        showToast('Pago en proceso en Mercado Pago. Te avisaremos al acreditarse.');
      } else if (mpStatus === 'failure') {
        showToast('El pago no se completó en Mercado Pago. Podés reintentarlo desde Mis pedidos.');
      }
    }

    const handleOrdersStorageSync = (e: StorageEvent) => {
      if (e.key === 'pirata_orders' && e.newValue) {
        try {
          const next = JSON.parse(e.newValue);
          if (Array.isArray(next)) {
            setOrders(next);
          }
        } catch {}
      }
      if (e.key === 'pirata_order_email_logs') {
        setEmailLogs(getStoredOrderEmailLogs());
      }
    };
    window.addEventListener('storage', handleOrdersStorageSync);

    let emailChannel: BroadcastChannel | null = null;
    if ('BroadcastChannel' in window) {
      try {
        emailChannel = new BroadcastChannel(EMAIL_BROADCAST_CHANNEL);
        emailChannel.onmessage = () => {
          setEmailLogs(getStoredOrderEmailLogs());
        };
      } catch {}
    }

    return () => {
      paymentVerifyController.abort();
      window.removeEventListener('storage', handleOrdersStorageSync);
      if (emailChannel) {
        emailChannel.close();
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(min-width: 768px)');
    setIsDesktopViewport(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setIsDesktopViewport(e.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const handledProductDeepLinkRef = useRef<string | null>(null);

  const syncProductUrlParam = useCallback(
    (productId: string | null, mode: 'push' | 'replace' = 'push') => {
      if (typeof window === 'undefined') return;
      try {
        const url = new URL(window.location.href);
        const current = url.searchParams.get('productId');
        if (productId) {
          if (current === productId) return;
          url.searchParams.set('productId', productId);
          url.searchParams.delete('producto');
          const next = `${url.pathname}${url.search}${url.hash}`;
          if (mode === 'push') {
            window.history.pushState({ productId }, '', next);
          } else {
            window.history.replaceState({ productId }, '', next);
          }
        } else if (current || url.searchParams.has('producto')) {
          url.searchParams.delete('productId');
          url.searchParams.delete('producto');
          const next = `${url.pathname}${url.search}${url.hash}`;
          window.history.replaceState(null, '', next);
        }
      } catch {
        // Ignore history mutation errors
      }
    },
    []
  );

  useEffect(() => {
    if (typeof window === 'undefined' || products.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const urlProductId =
      params.get('productId') || params.get('producto');
    if (!urlProductId || handledProductDeepLinkRef.current === urlProductId) return;
    const targetProduct = products.find((p) => p.id === urlProductId);
    if (targetProduct) {
      handledProductDeepLinkRef.current = urlProductId;
      setSelectedProduct(targetProduct);
    }
  }, [products]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const urlProductId =
        params.get('productId') || params.get('producto');
      if (!urlProductId) {
        handledProductDeepLinkRef.current = null;
        setSelectedProduct(null);
        return;
      }
      const match = latestStoreSnapshotRef.current.products.find(
        (p) => p.id === urlProductId
      );
      if (match) {
        handledProductDeepLinkRef.current = urlProductId;
        setSelectedProduct(match);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (!isOrdersModalOpen && !isAdminViewOpen) return;
    const controller = new AbortController();
    void fetchEmailServiceStatus(controller.signal)
      .then((status) => {
        if (!controller.signal.aborted) {
          setEmailServiceStatus(status);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [isOrdersModalOpen, isAdminViewOpen]);

  const notifyMediaWarningIfNeeded = useCallback(
    (res?: { skippedOversizeMedia?: boolean }) => {
      if (res?.skippedOversizeMedia) {
        showToast(
          'Algunas imágenes o videos muy pesados superan el límite de sincronización. Usá URL externa para videos grandes.'
        );
      }
    },
    []
  );

  // Real-time public storefront sync (catalog, categories, banners, SEO, settings)
  const effectiveIsPrimaryAdmin = authReady && isPrimaryAdmin;
  useEffect(() => {
    productsMetaRef.current = null;
    extraCloudProductsRef.current = [];
    setHasMoreCloudProducts(false);

    const unsub = subscribePublicStorefront(effectiveIsPrimaryAdmin, {
      onProducts: (cloudProducts) => {
        const extraProducts = extraCloudProductsRef.current;
        const mergedProducts =
          extraProducts.length > 0
            ? (() => {
                const seen = new Set(cloudProducts.map((p) => p.id));
                return [...cloudProducts, ...extraProducts.filter((p) => !seen.has(p.id))];
              })()
            : cloudProducts;
        if (needsThematicTextureMigration(mergedProducts)) {
          rawCloudNeedsTextureMigrationRef.current = true;
        }
        const migratedCloud = migrateProductsWithThematicTextures(mergedProducts).products;
        if (areJsonEqual(latestStoreSnapshotRef.current.products, migratedCloud)) {
          return;
        }
        startTransition(() => {
          setProducts(migratedCloud);
        });
      },
      onProductsMeta: (meta) => {
        if (!productsMetaRef.current || extraCloudProductsRef.current.length === 0) {
          productsMetaRef.current = meta;
          setHasMoreCloudProducts(meta.hasMore);
        }
      },
      onCategories: (cloudCategories) => {
        if (areJsonEqual(latestStoreSnapshotRef.current.categories, cloudCategories)) {
          return;
        }
        startTransition(() => {
          setCategories(cloudCategories);
        });
      },
      onCategoryBanners: (cloudBannersMap) => {
        const merged = mergeCategoryBannersPreservingLocalMedia(
          latestStoreSnapshotRef.current.categoryBannersMap,
          cloudBannersMap
        );
        if (areJsonEqual(latestStoreSnapshotRef.current.categoryBannersMap, merged)) {
          return;
        }
        scheduleIdleTask('save_category_banners', () => saveCategoryBannersMap(merged));
        startTransition(() => {
          setCategoryBannersMap(merged);
        });
      },
      onHeroBanner: (cloudHero) => {
        const normalizedHero = normalizeHeroBannerSettings(cloudHero);
        if (areJsonEqual(latestStoreSnapshotRef.current.heroBannerSettings, normalizedHero)) {
          return;
        }
        scheduleIdleTask('save_hero_banner', () => saveHeroBannerSettings(normalizedHero));
        startTransition(() => {
          setHeroBannerSettings(normalizedHero);
        });
      },
      onPromoBanner: (cloudPromo) => {
        const blocks = resolvePromoGridBlocks(cloudPromo);
        const normalizedPromo = syncConfigWithBlocks(
          blocks,
          cloudPromo?.visualCategoriesSectionStyle,
          {
            modularInitialized: cloudPromo?.modularInitialized,
            showVisualCategoriesOnHome: cloudPromo?.showVisualCategoriesOnHome,
            pirataPlusBanner: cloudPromo?.pirataPlusBanner,
            homeSectionsOrder: cloudPromo?.homeSectionsOrder,
          }
        );
        if (areJsonEqual(latestStoreSnapshotRef.current.promoBannerConfig, normalizedPromo)) {
          return;
        }
        scheduleIdleTask('save_promo_banner', () => savePromoBannerConfig(normalizedPromo));
        startTransition(() => {
          setPromoBannerConfig(normalizedPromo);
        });
      },
      onSeoSettings: (cloudSeo) => {
        if (areJsonEqual(latestStoreSnapshotRef.current.seoSettings, cloudSeo)) {
          return;
        }
        scheduleIdleTask('save_seo_settings', () => saveSeoSettings(cloudSeo));
        applySeoMetadataToDocument(cloudSeo);
        startTransition(() => {
          setSeoSettings(cloudSeo);
        });
      },
      onStoreSettings: (cloudSettings) => {
        setCloudSettingsHydrated(true);
        const mergedSettings: StoreSettings = {
          ...DEFAULT_STORE_SETTINGS,
          ...cloudSettings,
          emailTemplates: mergeOrderEmailTemplates(cloudSettings?.emailTemplates),
          businessInfo: mergePirataBusinessInfo(cloudSettings?.businessInfo),
          shippingZones: mergeShippingZones(cloudSettings?.shippingZones),
          cardStylesVersion: cloudSettings?.cardStylesVersion,
        };
        if (
          areJsonEqual(latestStoreSnapshotRef.current.storeSettings, mergedSettings)
        ) {
          return;
        }
        scheduleIdleStorageWrite('pirata_store_settings', mergedSettings);
        startTransition(() => {
          setStoreSettings(mergedSettings);
        });
      },
      onError: (err) => {
        setCloudError(err);
      },
    });
    return () => unsub();
  }, [effectiveIsPrimaryAdmin]);

  // Seed empty Firestore storefront collections automatically when the primary admin signs in
  useEffect(() => {
    const activeFbUser = firebaseUserRef.current;
    if (!authReady || !isCloudAdmin || !activeFbUser || !isPrimaryAdmin) return;
    if (seededAdminUidRef.current === activeFbUser.uid) return;
    seededAdminUidRef.current = activeFbUser.uid;
    let cancelled = false;
    void activeFbUser
      .getIdToken()
      .then(() => {
        if (cancelled) return;
        return seedInitialStorefrontToFirestore(latestStoreSnapshotRef.current);
      })
      .catch((err) => {
        if (!cancelled) {
          setCloudError(err instanceof Error ? err : new Error(String(err)));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, isCloudAdmin, firebaseUserUid, isPrimaryAdmin]);

  // Retroactively upgrade existing Firestore product cards (missing styles or v1 -> v2 dynamic variety) once per admin store upgrade
  useEffect(() => {
    const activeFbUser = firebaseUserRef.current;
    if (!authReady || !isCloudAdmin || !activeFbUser || !isPrimaryAdmin) return;
    const needsV2CloudStyleUpgrade =
      cloudSettingsHydrated &&
      storeSettings.cardStylesVersion !== THEMATIC_TEXTURE_MIGRATION_VERSION;
    if (!rawCloudNeedsTextureMigrationRef.current && !needsV2CloudStyleUpgrade) return;
    if (migratedCloudTexturesUidRef.current === activeFbUser.uid) return;
    migratedCloudTexturesUidRef.current = activeFbUser.uid;
    let cancelled = false;

    void activeFbUser
      .getIdToken()
      .then(() => {
        if (cancelled) return;
        return migrateExistingProductsTexturesInFirestore({
          overwriteExistingTextures: needsV2CloudStyleUpgrade,
        });
      })
      .then(() => {
        if (cancelled) return;
        rawCloudNeedsTextureMigrationRef.current = false;
        if (needsV2CloudStyleUpgrade) {
          const nextSettings: StoreSettings = {
            ...latestStoreSnapshotRef.current.storeSettings,
            cardStylesVersion: THEMATIC_TEXTURE_MIGRATION_VERSION,
          };
          setStoreSettings(nextSettings);
          scheduleIdleStorageWrite('pirata_store_settings', nextSettings);
          return saveStoreConfigToFirestore('settings', nextSettings).then(() => undefined);
        }
      })
      .catch(() => {
        if (!cancelled) {
          migratedCloudTexturesUidRef.current = null;
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    authReady,
    isCloudAdmin,
    firebaseUserUid,
    isPrimaryAdmin,
    products.length,
    cloudSettingsHydrated,
    storeSettings.cardStylesVersion,
  ]);

  // Hydrate Express email runtime config from admin-only Firestore integration doc
  useEffect(() => {
    if (!authReady || !isCloudAdmin || !firebaseUser) return;
    let cancelled = false;
    void fetchAdminEmailIntegrationFromFirestore()
      .then(async (saved) => {
        if (cancelled || !saved) return;
        const hasCreds = Boolean(
          saved.resendApiKey ||
            saved.sendgridApiKey ||
            saved.fromAddress ||
            saved.replyTo ||
            saved.providerPreference !== 'auto'
        );
        if (!hasCreds) return;
        const res = await saveEmailProviderConfigToServer({
          providerPreference: saved.providerPreference,
          resendApiKey: saved.resendApiKey,
          sendgridApiKey: saved.sendgridApiKey,
          fromAddress: saved.fromAddress,
          replyTo: saved.replyTo,
          verifyBeforeSave: false,
        });
        if (!cancelled && res.ok && res.status) {
          setEmailServiceStatus(res.status);
        }
      })
      .catch(() => {
        // Non-blocking: admin can still inspect or re-save credentials in AdminDashboard
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, isCloudAdmin, firebaseUser?.uid]);

  // Complete Android / standalone PWA redirect Google Sign-In flow
  useEffect(() => {
    if (!authReady || !redirectAuthEvent) return;

    if (redirectAuthEvent.errorMessage) {
      if (redirectAuthEvent.intent === 'admin') {
        setIsAdminAuthOpen(true);
      } else {
        setAuthModalMode('login');
        setIsAuthModalOpen(true);
      }
      return;
    }

    if (redirectAuthEvent.user) {
      const signedUser = redirectAuthEvent.user;
      const isAdminRedirect = redirectAuthEvent.intent === 'admin';
      const isAdminVerified = redirectAuthEvent.isAdmin;
      clearRedirectAuthEvent();

      if (isAdminRedirect && isAdminVerified) {
        setIsAuthModalOpen(false);
        setIsAdminAuthOpen(false);
        setIsAdminUnlocked(true);
        setIsAdminViewOpen(true);
        try {
          sessionStorage.removeItem('pirata_admin_locked');
          localStorage.setItem('pirata_admin_unlocked', 'true');
        } catch {}
        showToast('Panel de administrador desbloqueado');
      } else if (isAdminVerified) {
        setIsAuthModalOpen(false);
        setIsAdminAuthOpen(false);
        setIsAdminUnlocked(true);
        try {
          sessionStorage.removeItem('pirata_admin_locked');
          localStorage.setItem('pirata_admin_unlocked', 'true');
        } catch {}
        showToast(
          `¡Bienvenido, ${signedUser.displayName || 'Administrador'}! Acceso administrador habilitado`
        );
      } else if (!isAdminRedirect) {
        setIsAuthModalOpen(false);
        showToast(
          `¡Bienvenido, ${signedUser.displayName || signedUser.email || 'Cliente'}!`
        );
      }
    }
  }, [authReady, redirectAuthEvent, clearRedirectAuthEvent]);

  // Keep admin lock synchronized with verified cloud admin credentials
  useEffect(() => {
    if (!authReady) return;
    if (!isCloudAdmin) {
      if (isAdminUnlocked) {
        setIsAdminUnlocked(false);
        setIsAdminViewOpen(false);
      }
      try {
        localStorage.removeItem('pirata_admin_unlocked');
        sessionStorage.removeItem('pirata_admin_locked');
      } catch {}
      return;
    }

    let isManuallyLocked = false;
    try {
      isManuallyLocked = sessionStorage.getItem('pirata_admin_locked') === 'true';
    } catch {}

    if (!isManuallyLocked && !isAdminUnlocked) {
      setIsAdminUnlocked(true);
      try {
        localStorage.setItem('pirata_admin_unlocked', 'true');
      } catch {}
    }
  }, [authReady, isCloudAdmin, isAdminUnlocked]);

  // Per-user profile, cart, favorites, alerts, orders & admin gallery real-time sync
  useEffect(() => {
    if (!authReady) return;
    ordersMetaRef.current = null;
    extraCloudOrdersRef.current = [];
    setHasMoreCloudOrders(false);
    imagesMetaRef.current = null;
    extraCloudImagesRef.current = [];
    setHasMoreCloudImages(false);

    const activeFbUser = firebaseUserRef.current;

    if (!activeFbUser || !firebaseUserUid) {
      activeCloudUidRef.current = null;
      hasHydratedCloudPrefsForUidRef.current = null;
      lastSyncedPrefsSigRef.current = '';
      wasGuestBeforeLoginRef.current = true;
      setCurrentUser((prev) => {
        if (!prev) return null;
        try {
          localStorage.removeItem('pirata_user');
        } catch {}
        return null;
      });
      return;
    }

    const uid = firebaseUserUid;
    const localAtSignIn = latestLocalPrefsRef.current;
    const prevUid = activeCloudUidRef.current;
    const prevUser = currentUserRef.current;
    const emailMatches = Boolean(
      prevUser?.email &&
        activeFbUser.email &&
        prevUser.email.trim().toLowerCase() === activeFbUser.email.trim().toLowerCase()
    );
    const canReusePrevProfile = emailMatches && (!prevUid || prevUid === uid);

    if (prevUid && prevUid !== uid) {
      // Switching directly between authenticated Google accounts: do not treat previous account's cart as guest state
      wasGuestBeforeLoginRef.current = false;
    }

    if (!canReusePrevProfile) {
      hasHydratedCloudPrefsForUidRef.current = null;
      lastSyncedPrefsSigRef.current = '';
    }
    activeCloudUidRef.current = uid;

    const fallbackProfile: AuthUser = canReusePrevProfile && prevUser
      ? prevUser
      : {
          name:
            activeFbUser.displayName?.trim() ||
            activeFbUser.email?.split('@')[0] ||
            'Cliente El Pirata CBA',
          phone: '',
          documentId: '',
          address: '',
          addressReference: '',
          city: 'Córdoba',
          province: 'Córdoba',
          postalCode: localAtSignIn.postalCode || '5000',
          email: activeFbUser.email || 'cliente@elpiratacba.com',
          accountType: 'cliente',
        };

    if (!canReusePrevProfile || !prevUser) {
      setCurrentUser(fallbackProfile);
      scheduleIdleStorageWrite('pirata_user', fallbackProfile, 50);
    }

    const ensurePromise = ensureUserProfileInFirestore(
      uid,
      fallbackProfile,
      localAtSignIn
    )
      .then(() => undefined)
      .catch((err) => {
        setCloudError(err instanceof Error ? err : new Error(String(err)));
      });
    pendingProfileEnsureRef.current = ensurePromise;

    const unsub = subscribeUserCloudState(uid, isPrimaryAdmin, {
      onProfile: (cloudProfile) => {
        setCurrentUser(cloudProfile);
        if (cloudProfile.postalCode) {
          setPostalCode(cloudProfile.postalCode);
          try {
            localStorage.setItem('pirata_cp', cloudProfile.postalCode);
          } catch {}
        }
        scheduleIdleStorageWrite('pirata_user', cloudProfile, 50);
      },
      onPreferences: (cloudPrefs) => {
        const isFirstHydration = hasHydratedCloudPrefsForUidRef.current !== uid;
        let effectivePrefs = cloudPrefs;

        if (isFirstHydration && wasGuestBeforeLoginRef.current) {
          const localNow = latestLocalPrefsRef.current;
          const mergedCartMap = new Map<string, CartItem>();
          cloudPrefs.cart.forEach((it) => mergedCartMap.set(it.product.id, it));
          localNow.cart.forEach((it) => {
            if (!mergedCartMap.has(it.product.id)) {
              mergedCartMap.set(it.product.id, it);
            }
          });
          const mergedCart = Array.from(mergedCartMap.values()).slice(0, 50);
          const mergedFavorites = Array.from(
            new Set([...cloudPrefs.favorites, ...localNow.favorites])
          ).slice(0, 200);
          const mergedAlerts = {
            ...localNow.priceAlerts,
            ...cloudPrefs.priceAlerts,
          };

          effectivePrefs = {
            cart: mergedCart,
            favorites: mergedFavorites,
            priceAlerts: mergedAlerts,
            postalCode: cloudPrefs.postalCode || localNow.postalCode,
            theme: cloudPrefs.theme || localNow.theme,
          };

          if (buildPrefsSignature(effectivePrefs) !== buildPrefsSignature(cloudPrefs)) {
            void upsertUserPreferencesToFirestore(uid, effectivePrefs).catch((err) => {
              setCloudError(err instanceof Error ? err : new Error(String(err)));
            });
          }
          wasGuestBeforeLoginRef.current = false;
        }

        hasHydratedCloudPrefsForUidRef.current = uid;
        isApplyingCloudPrefsRef.current = true;
        lastSyncedPrefsSigRef.current = buildPrefsSignature(effectivePrefs);

        startTransition(() => {
          setCart(effectivePrefs.cart);
          setFavorites(effectivePrefs.favorites);
          setPriceAlerts(effectivePrefs.priceAlerts);
          setPostalCode(effectivePrefs.postalCode);
          setTheme(effectivePrefs.theme);
        });
        try {
          localStorage.setItem('pirata_cp', effectivePrefs.postalCode);
        } catch {}

        if (prefsApplyTimerRef.current !== null) {
          window.clearTimeout(prefsApplyTimerRef.current);
        }
        prefsApplyTimerRef.current = window.setTimeout(() => {
          prefsApplyTimerRef.current = null;
          isApplyingCloudPrefsRef.current = false;
        }, 0);
      },
      onOrders: (cloudOrders) => {
        const extraOrders = extraCloudOrdersRef.current;
        const mergedOrders =
          extraOrders.length > 0
            ? (() => {
                const seen = new Set(cloudOrders.map((o) => o.id));
                return [...cloudOrders, ...extraOrders.filter((o) => !seen.has(o.id))];
              })()
            : cloudOrders;
        startTransition(() => {
          setOrders(mergedOrders);
        });
      },
      onOrdersMeta: (meta) => {
        if (!ordersMetaRef.current || extraCloudOrdersRef.current.length === 0) {
          ordersMetaRef.current = meta;
          setHasMoreCloudOrders(meta.hasMore);
        }
      },
      onUploadedImages: isPrimaryAdmin
        ? (cloudImages) => {
            const extraImages = extraCloudImagesRef.current;
            const mergedImages =
              extraImages.length > 0
                ? (() => {
                    const seen = new Set(cloudImages.map((img) => img.id));
                    return [
                      ...cloudImages,
                      ...extraImages.filter((img) => !seen.has(img.id)),
                    ];
                  })()
                : cloudImages;
            startTransition(() => {
              setUploadedImages(mergedImages);
            });
          }
        : undefined,
      onUploadedImagesMeta: isPrimaryAdmin
        ? (meta) => {
            if (!imagesMetaRef.current || extraCloudImagesRef.current.length === 0) {
              imagesMetaRef.current = meta;
              setHasMoreCloudImages(meta.hasMore);
            }
          }
        : undefined,
      onError: (err) => {
        setCloudError(err);
      },
    });

    return () => {
      if (prefsApplyTimerRef.current !== null) {
        window.clearTimeout(prefsApplyTimerRef.current);
        prefsApplyTimerRef.current = null;
      }
      unsub();
    };
  }, [authReady, firebaseUserUid, isPrimaryAdmin]);

  // Debounced multi-device push when local preferences change
  useEffect(() => {
    if (!authReady || !firebaseUserUid) return;
    if (hasHydratedCloudPrefsForUidRef.current !== firebaseUserUid) return;
    if (isApplyingCloudPrefsRef.current) return;

    const currentPrefs: CloudUserPreferencesPayload = {
      cart,
      favorites,
      priceAlerts,
      postalCode,
      theme,
    };
    const nextSig = buildPrefsSignature(currentPrefs);
    if (nextSig === lastSyncedPrefsSigRef.current) return;

    const timer = window.setTimeout(() => {
      lastSyncedPrefsSigRef.current = nextSig;
      void upsertUserPreferencesToFirestore(firebaseUserUid, currentPrefs).catch((err) => {
        setCloudError(err instanceof Error ? err : new Error(String(err)));
      });
    }, 350);

    return () => window.clearTimeout(timer);
  }, [
    authReady,
    firebaseUserUid,
    cart,
    favorites,
    priceAlerts,
    postalCode,
    theme,
  ]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      showToast(
        next === 'dark'
          ? 'Modo nocturno activado para mejor lectura'
          : 'Modo claro activado'
      );
      return next;
    });
  }, []);

  const handleEnablePushNotifications = async () => {
    const res = await push.enableNotifications(true);
    if (res.ok) {
      showToast('¡Notificaciones push activadas vía Service Worker!');
    } else if (res.errorReason) {
      showToast(res.errorReason);
    }
  };

  const handleDisablePushNotifications = async () => {
    await push.disableNotifications();
    showToast('Alertas push pausadas');
  };

  useEffect(() => {
    if (isAdminViewOpen || currentUser?.emailNotifications?.subscribed) {
      setIsWelcomeAlertsPromptOpen(false);
      return;
    }

    try {
      if (
        localStorage.getItem('pirata_initial_alerts_prompted') === '1' ||
        localStorage.getItem('pirata_newsletter_email')
      ) {
        return;
      }
    } catch {
      return;
    }

    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem('pirata_initial_alerts_prompted', '1');
      } catch {}
      setIsWelcomeAlertsPromptOpen(true);
    }, 2200);

    return () => window.clearTimeout(timer);
  }, [isAdminViewOpen, currentUser?.emailNotifications?.subscribed]);

  const handleDismissWelcomeAlertsPrompt = useCallback(() => {
    try {
      localStorage.setItem('pirata_initial_alerts_prompted', '1');
    } catch {}
    setIsWelcomeAlertsPromptOpen(false);
  }, []);

  const handleAcceptWelcomeAlertsPrompt = async (
    email: string,
    alsoEnablePush: boolean
  ) => {
    const prefs = normalizeEmailNotificationPreferences({ subscribed: true });
    const result = await syncEmailSubscriptionPreferences(email, prefs);

    try {
      localStorage.setItem('pirata_initial_alerts_prompted', '1');
      localStorage.setItem('pirata_newsletter_email', email);
      localStorage.setItem('pirata_newsletter_subscribed', '1');
    } catch {}

    setGuestNewsletterEmail(email);
    setGuestNewsletterSubscribed(true);
    setIsWelcomeAlertsPromptOpen(false);

    if (currentUser) {
      handleUpdateUserProfile(
        { ...currentUser, emailNotifications: result.preferences },
        '¡Listo! Te suscribiste a las novedades y ofertas'
      );
    } else {
      showToast('¡Listo! Te suscribiste a las novedades y ofertas');
    }

    if (alsoEnablePush) {
      void push.enableNotifications(false);
    }
  };

  const handleToggleNewsletter = async (
    nextSubscribed: boolean,
    emailOverride?: string
  ) => {
    if (isSavingNewsletter) return;
    const targetEmail = (
      emailOverride ||
      currentUser?.email ||
      guestNewsletterEmail
    ).trim();
    if (!targetEmail) return;

    setNewsletterError('');
    setIsSavingNewsletter(true);

    try {
      const nextPrefs = normalizeEmailNotificationPreferences({
        ...(currentUser?.emailNotifications || {}),
        subscribed: nextSubscribed,
      });
      const result = await syncEmailSubscriptionPreferences(
        targetEmail,
        nextPrefs
      );

      try {
        localStorage.setItem('pirata_initial_alerts_prompted', '1');
        localStorage.setItem('pirata_newsletter_email', targetEmail);
        localStorage.setItem(
          'pirata_newsletter_subscribed',
          result.preferences.subscribed ? '1' : '0'
        );
      } catch {}

      setGuestNewsletterEmail(targetEmail);
      setGuestNewsletterSubscribed(result.preferences.subscribed);

      const toastMsg = result.preferences.subscribed
        ? 'Novedades y ofertas por correo activadas'
        : 'Novedades y ofertas por correo desactivadas';

      if (currentUser) {
        handleUpdateUserProfile(
          { ...currentUser, emailNotifications: result.preferences },
          toastMsg
        );
      } else {
        showToast(toastMsg);
      }
    } catch {
      setNewsletterError(
        'No pudimos actualizar tu suscripción. Intentá nuevamente.'
      );
    } finally {
      setIsSavingNewsletter(false);
    }
  };

  const dispatchOrderEmailAndSync = async (params: {
    order: Order;
    newStatus: Order['status'];
    previousStatus?: Order['status'];
    forceSend?: boolean;
  }) => {
    const recipient = params.order.customerEmail?.trim();
    const matchedUserPrefs =
      currentUser &&
      recipient &&
      currentUser.email.toLowerCase() === recipient.toLowerCase()
        ? currentUser.emailNotifications
        : undefined;

    const result = await sendOrderStatusEmail({
      order: params.order,
      newStatus: params.newStatus,
      previousStatus: params.previousStatus,
      userEmailPreferences: matchedUserPrefs,
      forceSend: params.forceSend,
      emailTemplates: storeSettings.emailTemplates,
      storeName: storeSettings.storeName,
      businessInfo: storeSettings.businessInfo,
    });
    setEmailLogs(getStoredOrderEmailLogs());
    if (!result.ok && result.mode === 'error' && result.error) {
      showEmailErrorAlert({
        title: `Error al enviar correo del pedido #${params.order.id}`,
        message: result.error,
        recipient: result.to,
        provider: getEmailProviderLabel(result.provider),
      });
    }
    return result;
  };

  const handleSendTestOrderEmail = async (
    targetEmail: string,
    sampleOrderOverride?: Order,
    customTemplateOverride?: OrderEmailTemplate,
    statusOverride?: OrderEmailTemplateStatus
  ): Promise<OrderEmailLogItem> => {
    const entry = await sendTestOrderEmail(targetEmail, sampleOrderOverride || orders[0], {
      customTemplate: customTemplateOverride,
      emailTemplates: storeSettings.emailTemplates,
      statusOverride,
      storeName: storeSettings.storeName,
      businessInfo: storeSettings.businessInfo,
    });
    setEmailLogs(getStoredOrderEmailLogs());
    if (entry.ok) {
      dismissEmailErrorAlert();
      showToast(
        entry.mode === 'live'
          ? `Correo de prueba enviado a ${targetEmail} vía ${getEmailProviderLabel(entry.provider)}`
          : `Vista previa de correo generada para ${targetEmail}`
      );
    } else {
      const exactError = entry.error || 'No se pudo enviar el correo de prueba';
      showEmailErrorAlert({
        title: 'Resend / API de correo rechazó el envío',
        message: exactError,
        recipient: targetEmail,
        provider: getEmailProviderLabel(entry.provider),
      });
    }
    return entry;
  };

  const handleUpdateOrderStatus = (orderId: string, newStatus: Order['status']) => {
    const targetOrder = orders.find((o) => o.id === orderId);
    const previousStatus = targetOrder?.status;
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
    );
    if (isCloudAdmin && targetOrder) {
      void updateOrderStatusInFirestore(orderId, newStatus).catch((err) => {
        setCloudError(err instanceof Error ? err : new Error(String(err)));
      });
    }
    if (targetOrder && previousStatus !== newStatus) {
      void push.notifyOrderStatus(targetOrder, newStatus, previousStatus);
      void dispatchOrderEmailAndSync({
        order: targetOrder,
        newStatus,
        previousStatus,
      });
    }
  };

  const handleUpdateOrderLogistics = (
    orderId: string,
    updates: {
      status?: Order['status'];
      carrierName?: string;
      trackingNumber?: string;
      paymentStatus?: OrderPaymentStatus;
      paymentReference?: string;
      paymentUrl?: string;
      dispatchNotes?: string;
    }
  ) => {
    const targetOrder = orders.find((o) => o.id === orderId);
    const previousStatus = targetOrder?.status;
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, ...updates } : o))
    );
    if (isCloudAdmin && targetOrder) {
      void updateOrderLogisticsInFirestore(orderId, updates).catch((err) => {
        setCloudError(err instanceof Error ? err : new Error(String(err)));
      });
    }
    if (targetOrder && updates.status && previousStatus !== updates.status) {
      void push.notifyOrderStatus(targetOrder, updates.status, previousStatus);
      void dispatchOrderEmailAndSync({
        order: { ...targetOrder, ...updates },
        newStatus: updates.status,
        previousStatus,
      });
    }
    showToast(`Logística y pago actualizados para el pedido #${orderId}`);
  };

  const handleCancelCustomerOrder = useCallback(async (orderId: string) => {
    const targetOrder = ordersRef.current.find((o) => o.id === orderId);
    if (
      !targetOrder ||
      targetOrder.status === 'Entregado' ||
      targetOrder.status === 'Cancelado'
    ) {
      return;
    }
    const previousStatus = targetOrder.status;
    if (firebaseUserRef.current) {
      try {
        await updateOrderStatusInFirestore(orderId, 'Cancelado');
      } catch (err) {
        setCloudError(err instanceof Error ? err : new Error(String(err)));
        showToast('No se pudo cancelar el pedido en la nube. Intentá nuevamente.');
        return;
      }
    }
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'Cancelado' } : o))
    );
    void push.notifyOrderStatus(targetOrder, 'Cancelado', previousStatus);
    showToast(`Pedido #${orderId} cancelado`);
  }, [push]);

  const handleVerifiedOrderPayment = useCallback(
    (orderId: string, nextStatus: OrderPaymentStatus) => {
      const target = ordersRef.current.find((o) => o.id === orderId);
      if (!target || target.paymentStatus === nextStatus) return;
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, paymentStatus: nextStatus } : o
        )
      );
      if (isCloudAdmin) {
        void updateOrderLogisticsInFirestore(orderId, {
          paymentStatus: nextStatus,
        }).catch(() => {});
      }
    },
    [isCloudAdmin]
  );

  const handleDeleteAdminOrder = useCallback(
    async (orderId: string) => {
      if (isCloudAdmin) {
        try {
          await deleteOrderFromFirestore(orderId);
        } catch (err) {
          setCloudError(err instanceof Error ? err : new Error(String(err)));
          showToast('No se pudo eliminar el pedido en la nube. Intentá nuevamente.');
          throw err;
        }
      }
      extraCloudOrdersRef.current = extraCloudOrdersRef.current.filter(
        (o) => o.id !== orderId
      );
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      setHighlightedOrderId((prev) => (prev === orderId ? null : prev));
    },
    [isCloudAdmin]
  );

  const handleRemoveCustomerOrderFromView = useCallback((orderId: string) => {
    setDismissedCustomerOrderIds((prev) => {
      if (prev.includes(orderId)) return prev;
      const next = [...prev, orderId];
      try {
        localStorage.setItem('pirata_dismissed_customer_orders', JSON.stringify(next));
      } catch {}
      return next;
    });

    setHighlightedOrderId((prev) => (prev === orderId ? null : prev));
    showToast(`Pedido #${orderId} ocultado de Mis Compras`);
  }, []);

  const scrollToCatalog = useCallback(() => {
    window.requestAnimationFrame(() => {
      catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  useEffect(() => {
    if (!didMountStorageRef.current) return;
    scheduleIdleStorageWrite('pirata_products', products);
  }, [products]);

  useEffect(() => {
    if (!didMountStorageRef.current) return;
    scheduleIdleStorageWrite('pirata_categories', categories);
  }, [categories]);

  useEffect(() => {
    if (!didMountStorageRef.current) return;
    scheduleIdleStorageWrite('pirata_images', uploadedImages);
  }, [uploadedImages]);

  useEffect(() => {
    if (!didMountStorageRef.current) return;
    scheduleIdleStorageWrite('pirata_cart', cart);
  }, [cart]);

  useEffect(() => {
    if (products.length === 0) return;
    const productMap = new Map(products.map((p) => [p.id, p]));
    setCart((prev) => {
      if (prev.length === 0) return prev;
      let changed = false;
      const next = prev.map((item) => {
        const live = productMap.get(item.product.id);
        if (!live) return item;
        const clampedQty =
          live.stock > 0 ? Math.min(item.quantity, live.stock) : item.quantity;
        const productDiffers =
          item.product.price !== live.price ||
          item.product.originalPrice !== live.originalPrice ||
          item.product.title !== live.title ||
          item.product.image !== live.image ||
          item.product.stock !== live.stock ||
          item.product.freeShipping !== live.freeShipping ||
          item.product.isFull !== live.isFull ||
          item.product.isActive !== live.isActive;
        if (!productDiffers && clampedQty === item.quantity) {
          return item;
        }
        changed = true;
        return {
          ...item,
          product: live,
          quantity: clampedQty,
        };
      });
      return changed ? next : prev;
    });
  }, [products]);

  useEffect(() => {
    if (!didMountStorageRef.current) return;
    scheduleIdleStorageWrite('pirata_favorites', favorites);
  }, [favorites]);

  useEffect(() => {
    if (!didMountStorageRef.current) return;
    scheduleIdleStorageWrite('pirata_orders', orders);
  }, [orders]);

  useEffect(() => {
    if (!didMountStorageRef.current) return;
    scheduleIdleStorageWrite(PRICE_ALERTS_STORAGE_KEY, priceAlerts);
  }, [priceAlerts]);

  useEffect(() => {
    didMountStorageRef.current = true;
  }, []);

  const favoritesSet = useMemo(() => new Set(favorites), [favorites]);
  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  useEffect(() => {
    const prevPrices = prevProductPricesRef.current;
    const isInitialMap = Object.keys(prevPrices).length === 0;
    const nextPrices: Record<string, number> = {};
    for (const p of products) {
      nextPrices[p.id] = p.price;
    }
    prevProductPricesRef.current = nextPrices;
    if (isInitialMap) return;

    const triggeredUpdates: Record<string, PriceAlertPreference> = {};
    for (const product of products) {
      const prevPrice = prevPrices[product.id];
      const pref = priceAlerts[product.id];
      if (
        !pref ||
        !pref.enabled ||
        !favoritesSet.has(product.id) ||
        typeof prevPrice !== 'number' ||
        product.price >= prevPrice
      ) {
        continue;
      }

      const meetsCondition =
        pref.mode === 'any-drop' ||
        (pref.mode === 'target-price' &&
          pref.targetPrice > 0 &&
          product.price <= pref.targetPrice);

      if (meetsCondition && pref.lastNotifiedPrice !== product.price) {
        triggeredUpdates[product.id] = {
          ...pref,
          lastNotifiedPrice: product.price,
          updatedAt: new Date().toISOString(),
        };
        void dispatchPriceDropNotification(product, prevPrice);
        showToast(
          `¡Bajó el precio de ${product.title}! Ahora $${formatNumberAR(product.price)}`
        );
      }
    }

    if (Object.keys(triggeredUpdates).length > 0) {
      setPriceAlerts((prev) => ({ ...prev, ...triggeredUpdates }));
    }
  }, [products, favoritesSet, priceAlerts]);

  const handleSavePostalCode = (cp: string) => {
    setPostalCode(cp);
    try {
      localStorage.setItem('pirata_cp', cp);
    } catch {}
    showToast(`Ubicación actualizada: CP ${cp}`);
  };

  const handleLogin = (
    user: AuthUser,
    options?: { skipCloudOverwrite?: boolean; isVerifiedAdmin?: boolean }
  ) => {
    const prevEmail = currentUserRef.current?.email?.trim().toLowerCase() || '';
    const nextEmail = user.email.trim().toLowerCase();
    const isSwitchingEmail = Boolean(prevEmail && nextEmail && prevEmail !== nextEmail);

    if (!prevEmail || isSwitchingEmail || !options?.skipCloudOverwrite) {
      setCurrentUser(user);
      try {
        localStorage.setItem('pirata_user', JSON.stringify(user));
      } catch {}
    }

    if (user.postalCode && (!options?.skipCloudOverwrite || !prevEmail || isSwitchingEmail)) {
      setPostalCode(user.postalCode);
      try {
        localStorage.setItem('pirata_cp', user.postalCode);
      } catch {}
    }

    const targetUid = auth.currentUser?.uid || firebaseUser?.uid;
    if (targetUid && !options?.skipCloudOverwrite) {
      const syncManualProfile = async () => {
        if (pendingProfileEnsureRef.current) {
          await pendingProfileEnsureRef.current;
        }
        await upsertUserProfileToFirestore(targetUid, user);
      };
      void syncManualProfile().catch((err) => {
        setCloudError(err instanceof Error ? err : new Error(String(err)));
      });
    }

    const adminVerified = Boolean(
      options?.isVerifiedAdmin || isPrimaryAdminUser(auth.currentUser) || isCloudAdmin
    );
    if (adminVerified) {
      setIsAdminUnlocked(true);
      try {
        sessionStorage.removeItem('pirata_admin_locked');
        localStorage.setItem('pirata_admin_unlocked', 'true');
      } catch {}
      showToast(`¡Bienvenido, ${user.name}! Acceso administrador habilitado`);
    } else {
      showToast(`¡Bienvenido, ${user.name}!`);
    }
  };

  const handleUpdateUserProfile = (
    updatedUser: AuthUser,
    toastMessage = 'Información de contacto actualizada'
  ) => {
    setCurrentUser(updatedUser);
    if (updatedUser.postalCode) {
      setPostalCode(updatedUser.postalCode);
      try {
        localStorage.setItem('pirata_cp', updatedUser.postalCode);
      } catch {}
    }
    try {
      localStorage.setItem('pirata_user', JSON.stringify(updatedUser));
    } catch {}
    const targetUid = auth.currentUser?.uid || firebaseUser?.uid;
    if (targetUid) {
      void upsertUserProfileToFirestore(targetUid, updatedUser).catch((err) => {
        setCloudError(err instanceof Error ? err : new Error(String(err)));
      });
    }
    showToast(toastMessage);
  };

  const handleLogout = () => {
    void signOutCloud();
    activeCloudUidRef.current = null;
    setCurrentUser(null);
    setIsAdminUnlocked(false);
    setIsAdminViewOpen(false);
    try {
      localStorage.removeItem('pirata_user');
      localStorage.removeItem('pirata_admin_unlocked');
      sessionStorage.removeItem('pirata_admin_locked');
    } catch {}
    showToast('Cerraste tu sesión');
  };

  const handleOpenAdmin = useCallback(() => {
    if (isCloudAdmin) {
      let isManuallyLocked = false;
      try {
        isManuallyLocked = sessionStorage.getItem('pirata_admin_locked') === 'true';
      } catch {}
      if (isAdminUnlocked || !isManuallyLocked) {
        if (!isAdminUnlocked) {
          setIsAdminUnlocked(true);
          try {
            localStorage.setItem('pirata_admin_unlocked', 'true');
          } catch {}
        }
        setIsAdminViewOpen(true);
        return;
      }
    }
    setIsAdminAuthOpen(true);
  }, [isCloudAdmin, isAdminUnlocked]);

  const handleAddToCart = useCallback((product: Product, quantity = 1) => {
    const liveProduct =
      latestStoreSnapshotRef.current.products.find((p) => p.id === product.id) ||
      product;
    if (liveProduct.isActive === false) {
      showToast('Este producto no está disponible actualmente');
      return;
    }
    if (liveProduct.stock <= 0) {
      showToast('Sin stock disponible para este producto');
      return;
    }
    const existingItem = cartRef.current.find(
      (item) => item.product.id === liveProduct.id
    );
    if (existingItem && existingItem.quantity >= liveProduct.stock) {
      showToast(
        `Ya tenés el stock máximo disponible (${liveProduct.stock} u.) en tu carrito`
      );
      return;
    }
    const safeQuantity = Math.max(1, quantity);
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === liveProduct.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === liveProduct.id
            ? {
                ...item,
                product: liveProduct,
                quantity: Math.min(
                  liveProduct.stock,
                  item.quantity + safeQuantity
                ),
              }
            : item
        );
      }
      return [
        ...prev,
        {
          product: liveProduct,
          quantity: Math.min(liveProduct.stock, safeQuantity),
        },
      ];
    });
    showToast(`¡Agregaste "${liveProduct.title.slice(0, 28)}..." al carrito!`);
  }, []);

  const handleAddOneToCart = useCallback(
    (product: Product) => handleAddToCart(product, 1),
    [handleAddToCart]
  );

  const handleSelectProductStable = useCallback(
    (product: Product) => {
      handledProductDeepLinkRef.current = product.id;
      setSelectedProduct(product);
      syncProductUrlParam(product.id, 'push');
    },
    [syncProductUrlParam]
  );

  const handleRemoveFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
    showToast('Producto eliminado del carrito');
  }, []);

  const handleUpdateCartQuantity = useCallback(
    (productId: string, quantity: number) => {
      if (quantity <= 0) {
        handleRemoveFromCart(productId);
        return;
      }
      const liveProduct = latestStoreSnapshotRef.current.products.find(
        (p) => p.id === productId
      );
      if (liveProduct && (liveProduct.isActive === false || liveProduct.stock <= 0)) {
        showToast('Este producto ya no tiene stock disponible');
        return;
      }
      const maxStock = liveProduct?.stock;
      const nextQuantity =
        typeof maxStock === 'number' && maxStock > 0
          ? Math.min(quantity, maxStock)
          : quantity;
      if (typeof maxStock === 'number' && quantity > maxStock) {
        showToast(`Stock máximo disponible: ${maxStock} u.`);
      }
      setCart((prev) =>
        prev.map((item) =>
          item.product.id === productId
            ? {
                ...item,
                product: liveProduct || item.product,
                quantity: nextQuantity,
              }
            : item
        )
      );
    },
    [handleRemoveFromCart]
  );

  const handleBuyNow = useCallback((product: Product, quantity: number) => {
    const liveProduct =
      latestStoreSnapshotRef.current.products.find((p) => p.id === product.id) ||
      product;
    if (liveProduct.isActive === false || liveProduct.stock <= 0) {
      showToast('Este producto no tiene stock disponible en este momento');
      return;
    }
    const safeQuantity = Math.min(liveProduct.stock, Math.max(1, quantity));
    setCheckoutSource('buy-now');
    setCheckoutItems([{ product: liveProduct, quantity: safeQuantity }]);
    setIsCheckoutOpen(true);
  }, []);

  const handleBuyNowOne = useCallback(
    (product: Product) => handleBuyNow(product, 1),
    [handleBuyNow]
  );

  const handleCheckoutFromCart = useCallback(() => {
    const productMap = new Map(
      latestStoreSnapshotRef.current.products.map((p) => [p.id, p])
    );
    const syncedItems = cartRef.current.map((item) => {
      const live = productMap.get(item.product.id);
      return live ? { ...item, product: live } : item;
    });
    if (syncedItems.length === 0) return;
    const hasConflict = syncedItems.some(
      (item) =>
        item.product.isActive === false ||
        item.product.stock <= 0 ||
        item.quantity > item.product.stock
    );
    if (hasConflict) {
      showToast('Revisá el stock disponible en tu carrito antes de continuar');
      return;
    }
    setCheckoutSource('cart');
    setCheckoutItems(syncedItems);
    setIsCheckoutOpen(true);
  }, []);

  const handleOrderCompleted = (order: Order) => {
    setOrders((prev) => [order, ...prev]);
    const updatedProductsForCloud: Product[] = [];
    setProducts((prev) =>
      prev.map((p) => {
        const bought = order.items.find((it) => it.product.id === p.id);
        if (!bought) return p;
        const nextProd = {
          ...p,
          stock: Math.max(0, p.stock - bought.quantity),
          soldQuantity: p.soldQuantity + bought.quantity,
        };
        updatedProductsForCloud.push(nextProd);
        return nextProd;
      })
    );
    if (firebaseUser) {
      void createOrderInFirestore(order, firebaseUser.uid).catch((err) => {
        setCloudError(err instanceof Error ? err : new Error(String(err)));
      });
      if (isCloudAdmin) {
        updatedProductsForCloud.forEach((prod) => {
          void saveProductToFirestore(prod).catch(() => {});
        });
      }
    }
    if (checkoutSource === 'cart') {
      setCart([]);
    }
    void push.notifyOrderStatus(order, order.status);
    void dispatchOrderEmailAndSync({
      order,
      newStatus: order.status,
    });
    showToast(
      order.customerEmail
        ? `¡Pedido confirmado! #${order.id} · Confirmación enviada a ${order.customerEmail}`
        : `¡Pedido confirmado! #${order.id}`
    );
  };

  const handleToggleFavorite = useCallback((product: Product) => {
    setFavorites((prev) => {
      const exists = prev.includes(product.id);
      if (exists) {
        showToast('Eliminado de tus favoritos', { undoFavorite: product });
        return prev.filter((id) => id !== product.id);
      } else {
        showToast('¡Guardado en tus favoritos!');
        return [...prev, product.id];
      }
    });
  }, []);

  const handleRestoreFavorite = useCallback((restoreItem: Product) => {
    setFavorites((prev) =>
      prev.includes(restoreItem.id) ? prev : [...prev, restoreItem.id]
    );
    showToast('¡Restaurado en Mis Favoritos!');
  }, []);

  const catalogPriceBounds = useMemo(() => {
    const activePrices = products
      .filter((p) => p.isActive !== false && Number.isFinite(p.price))
      .map((p) => p.price);

    if (activePrices.length === 0) {
      return { minBound: 0, maxBound: 100000, step: 1000 };
    }

    const rawMin = Math.min(...activePrices);
    const rawMax = Math.max(...activePrices);
    const span = rawMax - rawMin;
    const step = span <= 40000 ? 500 : span <= 200000 ? 1000 : 2500;
    const minBound = Math.max(0, Math.floor(rawMin / step) * step);
    const maxBound = Math.max(minBound + step, Math.ceil(rawMax / step) * step);

    return { minBound, maxBound, step };
  }, [products]);

  const isCategoryDetailView = !showOnlyFavorites && filters.category !== 'all';

  const isStoreHomeView =
    !showOnlyFavorites &&
    !showVisualCategoriesView &&
    filters.category === 'all' &&
    !filters.searchQuery.trim() &&
    !filters.onlyOffers &&
    !filters.onlyFull &&
    !filters.onlyFreeShipping &&
    !filters.onlyInstallmentsWithoutInterest &&
    filters.minPrice == null &&
    filters.maxPrice == null &&
    !filters.brand &&
    !filters.subcategory;

  const handleOpenVisualCategories = useCallback(() => {
    startTransition(() => {
      setFilters((f) => ({
        ...f,
        category: 'all',
        searchQuery: '',
        onlyOffers: false,
        onlyFull: false,
        onlyFreeShipping: false,
        onlyInstallmentsWithoutInterest: false,
        minPrice: null,
        maxPrice: null,
        brand: null,
        subcategory: null,
      }));
      setShowOnlyFavorites(false);
      setShowMobileFilters(false);
      setShowAllCatalog(false);
      setShowVisualCategoriesView(true);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectCategoryFromStore = useCallback((cat: string, shouldScroll = true) => {
    startTransition(() => {
      setFilters((f) => ({
        ...f,
        category: cat,
        onlyOffers: cat === 'all' ? false : f.onlyOffers,
        brand: f.category === cat ? f.brand : null,
        subcategory: f.category === cat ? f.subcategory : null,
      }));
      setShowOnlyFavorites(false);
      setShowMobileFilters(false);
      setShowAllCatalog(cat === 'all' && shouldScroll);
      setShowVisualCategoriesView(false);
    });
    if (shouldScroll) {
      scrollToCatalog();
    }
  }, [scrollToCatalog]);

  const handleSelectCategoryWithScroll = useCallback(
    (cat: string) => handleSelectCategoryFromStore(cat, true),
    [handleSelectCategoryFromStore]
  );

  const handleGoHomeFromNav = useCallback(() => {
    startTransition(() => {
      setFilters((f) => ({
        ...f,
        category: 'all',
        searchQuery: '',
        onlyOffers: false,
        onlyFull: false,
        onlyFreeShipping: false,
        onlyInstallmentsWithoutInterest: false,
        minPrice: null,
        maxPrice: null,
        brand: null,
        subcategory: null,
      }));
      setShowOnlyFavorites(false);
      setShowMobileFilters(false);
      setShowAllCatalog(false);
      setShowVisualCategoriesView(false);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenCart = useCallback(() => setIsCartOpen(true), []);
  const handleOpenOrdersFromNav = useCallback(() => {
    setHighlightedOrderId(null);
    setIsOrdersModalOpen(true);
  }, []);
  const handleOpenFavorites = useCallback(() => {
    setShowVisualCategoriesView(false);
    setShowOnlyFavorites((prev) => {
      const next = !prev;
      if (next) scrollToCatalog();
      return next;
    });
  }, [scrollToCatalog]);
  const handleSearchChange = useCallback((query: string) => {
    setFilters((f) => ({ ...f, searchQuery: query }));
  }, []);
  const handleEmptySearchClick = useCallback(
    () => showToast('Escribí el nombre o categoría del artículo a buscar'),
    []
  );
  const handleOpenPostalCodeModal = useCallback(() => setIsPostalCodeModalOpen(true), []);
  const handleOpenLogin = useCallback(() => {
    setAuthModalMode('login');
    setIsAuthModalOpen(true);
  }, []);
  const handleOpenRegister = useCallback(() => {
    setAuthModalMode('register');
    setIsAuthModalOpen(true);
  }, []);
  const handleOpenPriceAlerts = useCallback(() => setIsPriceAlertsModalOpen(true), []);
  const handleOpenVisualSearch = useCallback(() => setIsVisualSearchOpen(true), []);

  const handleFilterStockCba = useCallback(() => {
    setShowVisualCategoriesView(false);
    startTransition(() => {
      setFilters((f) => ({
        ...f,
        onlyFull: !f.onlyFull,
        category: 'all',
        brand: null,
        subcategory: null,
      }));
      setShowOnlyFavorites(false);
    });
    scrollToCatalog();
    showToast('Mostrando artículos con stock inmediato en CBA');
  }, [scrollToCatalog]);

  const handleFilterFreeShipping = useCallback(() => {
    setShowVisualCategoriesView(false);
    startTransition(() => {
      setFilters((f) => ({
        ...f,
        onlyFreeShipping: !f.onlyFreeShipping,
        category: 'all',
        brand: null,
        subcategory: null,
      }));
      setShowOnlyFavorites(false);
    });
    scrollToCatalog();
    showToast('Mostrando artículos con envío gratis');
  }, [scrollToCatalog]);

  const handleFilterInstallments = useCallback(() => {
    setShowVisualCategoriesView(false);
    startTransition(() => {
      setFilters((f) => ({
        ...f,
        onlyInstallmentsWithoutInterest: !f.onlyInstallmentsWithoutInterest,
        category: 'all',
        brand: null,
        subcategory: null,
      }));
      setShowOnlyFavorites(false);
    });
    scrollToCatalog();
    showToast('Mostrando artículos en cuotas sin interés');
  }, [scrollToCatalog]);

  const handleShowAllOffers = useCallback(() => {
    startTransition(() => {
      setFilters((f) => ({
        ...f,
        category: 'all',
        searchQuery: '',
        onlyOffers: true,
        brand: null,
        subcategory: null,
      }));
      setShowOnlyFavorites(false);
      setShowAllCatalog(false);
    });
    scrollToCatalog();
    showToast('Mostrando todas las ofertas relámpago');
  }, [scrollToCatalog]);

  const handleShowAllCatalog = useCallback(() => {
    setShowOnlyFavorites(false);
    setShowAllCatalog(true);
    scrollToCatalog();
    showToast('Mostrando todo el catálogo');
  }, [scrollToCatalog]);

  const handleHeroSelectCategory = useCallback(
    (cat: string) => {
      startTransition(() => {
        setFilters((f) => ({
          ...f,
          category: cat,
          onlyOffers: false,
          brand: f.category === cat ? f.brand : null,
          subcategory: f.category === cat ? f.subcategory : null,
        }));
        setShowMobileFilters(false);
        setShowAllCatalog(false);
      });
      scrollToCatalog();
    },
    [scrollToCatalog]
  );

  const handlePromoSelectCategory = useCallback(
    (cat: string) => {
      startTransition(() => {
        setFilters((f) => ({
          ...f,
          category: cat,
          onlyOffers: false,
          brand: f.category === cat ? f.brand : null,
          subcategory: f.category === cat ? f.subcategory : null,
        }));
        setShowOnlyFavorites(false);
        setShowMobileFilters(false);
        setShowAllCatalog(false);
      });
      scrollToCatalog();
    },
    [scrollToCatalog]
  );

  const handleNavigateBannerLink = useCallback(
    (rawHref: string): boolean => {
      const linkedProdId = extractProductIdFromLink(rawHref);
      if (linkedProdId) {
        const currentProducts = latestStoreSnapshotRef.current.products;
        const matched = currentProducts.find((p) => p.id === linkedProdId);
        if (matched) {
          handleSelectProductStable(matched);
          return true;
        }
      }

      const linkedCatId = extractCategoryIdFromLink(rawHref);
      if (linkedCatId) {
        handlePromoSelectCategory(linkedCatId);
        return true;
      }

      const safeLink = sanitizeBannerLinkUrl(rawHref);
      if (!safeLink) return false;

      if (safeLink.kind === 'hash') {
        const lower = safeLink.href.toLowerCase();
        if (lower === '#ofertas' || lower === '#offers') {
          handleShowAllOffers();
          return true;
        }
        if (lower === '#catalogo' || lower === '#catalog' || lower === '#all') {
          handleShowAllCatalog();
          return true;
        }
        const targetEl = document.getElementById(safeLink.href.slice(1));
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return true;
        }
        return false;
      }

      window.location.assign(safeLink.href);
      return true;
    },
    [
      handleShowAllOffers,
      handleShowAllCatalog,
      handlePromoSelectCategory,
      handleSelectProductStable,
    ]
  );

  const handleSelectPromoBanner = useCallback(
    (banner: PromoBannerItem) => {
      if (banner.variant === 'flash-list') {
        handleShowAllOffers();
        return;
      }

      const currentProducts = latestStoreSnapshotRef.current.products;
      const linkProductId = extractProductIdFromLink(banner.linkUrl);
      const safeCustomLink = sanitizePromoLinkUrl(banner.linkUrl);
      const effectiveRedirectType = inferBannerRedirectType({
        redirectType: banner.redirectType,
        productId: banner.productId,
        categoryId: banner.categoryId,
        linkUrl: banner.linkUrl,
      });

      if (safeCustomLink && !linkProductId && safeCustomLink.kind !== 'internal') {
        handleNavigateBannerLink(safeCustomLink.href);
        return;
      }

      if (effectiveRedirectType === 'category') {
        const targetCategoryId = (
          banner.categoryId ||
          extractCategoryIdFromLink(banner.linkUrl) ||
          ''
        ).trim();
        if (targetCategoryId === 'all') {
          handleShowAllCatalog();
          return;
        }
        if (targetCategoryId) {
          handlePromoSelectCategory(targetCategoryId);
          return;
        }
        if (banner.linkUrl && handleNavigateBannerLink(banner.linkUrl)) {
          return;
        }
        handleShowAllCatalog();
        return;
      }

      const targetProdId = banner.productId || linkProductId;
      if (banner.isFreeCard) {
        const freeProd =
          targetProdId && currentProducts.find((p) => p.id === targetProdId);
        if (freeProd) {
          handleSelectProductStable(freeProd);
          return;
        }
        if (banner.linkUrl && handleNavigateBannerLink(banner.linkUrl)) {
          return;
        }
        if (banner.categoryId && banner.categoryId !== 'all') {
          handlePromoSelectCategory(banner.categoryId);
        }
        return;
      }

      const matched =
        (targetProdId && currentProducts.find((p) => p.id === targetProdId)) ||
        (banner.image &&
          currentProducts.find(
            (p) =>
              p.isActive !== false &&
              (p.image === banner.image ||
                p.additionalImages?.includes(banner.image))
          )) ||
        (banner.categoryId &&
          currentProducts.find(
            (p) => p.category === banner.categoryId && p.isActive !== false
          )) ||
        currentProducts.find((p) => p.isActive !== false) ||
        currentProducts[0];
      if (matched) {
        handleSelectProductStable(matched);
      } else if (banner.linkUrl) {
        handleNavigateBannerLink(banner.linkUrl);
      }
    },
    [
      handleShowAllOffers,
      handleShowAllCatalog,
      handlePromoSelectCategory,
      handleNavigateBannerLink,
      handleSelectProductStable,
    ]
  );

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.id === filters.category),
    [categories, filters.category]
  );

  const productsInActiveCategory = useMemo(() => {
    if (filters.category === 'all') return [];
    return products.filter(
      (p) => p.isActive !== false && p.category === filters.category
    );
  }, [products, filters.category]);

  const categoryBrands = useMemo(
    () => getCategoryBrands(productsInActiveCategory),
    [productsInActiveCategory]
  );

  const storefrontViewport = useStorefrontViewport();

  const activeCategoryBannerConfig = useMemo(() => {
    const rawCfg = resolveCategoryBannerConfig(
      categoryBannersMap,
      activeCategoryObj,
      productsInActiveCategory
    );
    return rawCfg ? resolveCategoryBannerForDevice(rawCfg, storefrontViewport) : null;
  }, [categoryBannersMap, activeCategoryObj, productsInActiveCategory, storefrontViewport]);

  const categorySubcategories = useMemo(() => {
    if (activeCategoryBannerConfig) {
      return activeCategoryBannerConfig.subcategories;
    }
    return getCategorySubcategories(activeCategoryObj, productsInActiveCategory);
  }, [activeCategoryBannerConfig, activeCategoryObj, productsInActiveCategory]);

  const activeSubcategoryObj = useMemo(
    () =>
      categorySubcategories.find((sub) => sub.id === filters.subcategory) || null,
    [categorySubcategories, filters.subcategory]
  );

  const categoryActiveFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.brand) count += 1;
    if (filters.subcategory) count += 1;
    if (filters.onlyFull) count += 1;
    if (filters.onlyFreeShipping) count += 1;
    if (filters.onlyInstallmentsWithoutInterest) count += 1;
    if (filters.onlyOffers) count += 1;
    if (filters.minPrice != null || filters.maxPrice != null) count += 1;
    return count;
  }, [filters]);

  const deferredSearchQuery = useDeferredValue(filters.searchQuery);

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (p.isActive === false) return false;
        if (showOnlyFavorites && !favoritesSet.has(p.id)) return false;
        if (filters.category !== 'all' && p.category !== filters.category) return false;
        if (filters.brand && !productMatchesBrand(p, filters.brand)) return false;
        if (activeSubcategoryObj && !productMatchesSubcategory(p, activeSubcategoryObj)) {
          return false;
        }

        if (
          deferredSearchQuery.trim() &&
          !matchesProductSearchQuery(p, deferredSearchQuery)
        ) {
          return false;
        }

        if (filters.onlyFull && !p.isFull) return false;
        if (filters.onlyFreeShipping && !p.freeShipping) return false;
        if (filters.onlyInstallmentsWithoutInterest && p.installments.hasInterest) return false;
        if (filters.onlyOffers && (!p.originalPrice || p.originalPrice <= p.price)) return false;
        if (filters.minPrice != null && p.price < filters.minPrice) return false;
        if (filters.maxPrice != null && p.price > filters.maxPrice) return false;

        return true;
      })
      .sort((a, b) => {
        if (filters.sortBy === 'price-asc') return a.price - b.price;
        if (filters.sortBy === 'price-desc') return b.price - a.price;
        if (filters.sortBy === 'rating') return b.rating - a.rating;
        if (filters.onlyOffers) {
          const discA = a.originalPrice && a.originalPrice > a.price ? (a.originalPrice - a.price) / a.originalPrice : 0;
          const discB = b.originalPrice && b.originalPrice > b.price ? (b.originalPrice - b.price) / b.originalPrice : 0;
          return discB - discA;
        }
        return b.soldQuantity - a.soldQuantity;
      });
  }, [
    products,
    filters.category,
    filters.brand,
    filters.onlyFull,
    filters.onlyFreeShipping,
    filters.onlyInstallmentsWithoutInterest,
    filters.onlyOffers,
    filters.minPrice,
    filters.maxPrice,
    filters.sortBy,
    deferredSearchQuery,
    showOnlyFavorites,
    favoritesSet,
    activeSubcategoryObj,
  ]);

  const catalogBatchSize = isDesktopViewport ? 16 : 12;
  const [visibleCatalogCount, setVisibleCatalogCount] = useState<number>(() =>
    isDesktopViewport ? 16 : 12
  );

  useEffect(() => {
    setVisibleCatalogCount(catalogBatchSize);
  }, [
    catalogBatchSize,
    filters.category,
    filters.brand,
    filters.subcategory,
    filters.onlyFull,
    filters.onlyFreeShipping,
    filters.onlyInstallmentsWithoutInterest,
    filters.onlyOffers,
    filters.minPrice,
    filters.maxPrice,
    filters.sortBy,
    deferredSearchQuery,
    showOnlyFavorites,
  ]);

  const visibleCatalogProducts = useMemo(
    () => filteredProducts.slice(0, visibleCatalogCount),
    [filteredProducts, visibleCatalogCount]
  );

  const remainingCatalogCount = Math.max(
    0,
    filteredProducts.length - visibleCatalogProducts.length
  );

  const handleLoadMoreCloudProducts = useCallback(async () => {
    const meta = productsMetaRef.current;
    if (!meta?.hasMore || !meta.lastDoc || isLoadingMoreProducts) return;
    setIsLoadingMoreProducts(true);
    try {
      const { products: nextBatch, meta: nextMeta } =
        await fetchMorePublicProductsFromFirestore(effectiveIsPrimaryAdmin, meta.lastDoc);
      if (!isAppMountedRef.current) return;
      productsMetaRef.current = nextMeta;
      setHasMoreCloudProducts(nextMeta.hasMore);
      if (nextBatch.length > 0) {
        if (needsThematicTextureMigration(nextBatch)) {
          rawCloudNeedsTextureMigrationRef.current = true;
        }
        const migratedBatch = migrateProductsWithThematicTextures(nextBatch).products;
        const seenExtra = new Set(extraCloudProductsRef.current.map((p) => p.id));
        const unseenExtra = migratedBatch.filter((p) => !seenExtra.has(p.id));
        if (unseenExtra.length > 0) {
          extraCloudProductsRef.current = [
            ...extraCloudProductsRef.current,
            ...unseenExtra,
          ];
        }
        startTransition(() => {
          setProducts((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            const appended = migratedBatch.filter((p) => !seen.has(p.id));
            return appended.length > 0 ? [...prev, ...appended] : prev;
          });
          setVisibleCatalogCount((c) => c + catalogBatchSize);
        });
      }
    } catch (err) {
      if (isAppMountedRef.current) {
        setCloudError(err instanceof Error ? err : new Error(String(err)));
      }
    } finally {
      if (isAppMountedRef.current) {
        setIsLoadingMoreProducts(false);
      }
    }
  }, [effectiveIsPrimaryAdmin, isLoadingMoreProducts, catalogBatchSize]);

  const handleLoadMoreCloudOrders = useCallback(async () => {
    const meta = ordersMetaRef.current;
    if (!firebaseUserUid || !meta?.hasMore || !meta.lastDoc || isLoadingMoreOrders) {
      return;
    }
    setIsLoadingMoreOrders(true);
    try {
      const { orders: nextBatch, meta: nextMeta } = await fetchMoreOrdersFromFirestore(
        firebaseUserUid,
        isPrimaryAdmin,
        meta.lastDoc
      );
      if (!isAppMountedRef.current) return;
      ordersMetaRef.current = nextMeta;
      setHasMoreCloudOrders(nextMeta.hasMore);
      if (nextBatch.length > 0) {
        const seenExtra = new Set(extraCloudOrdersRef.current.map((o) => o.id));
        const unseenExtra = nextBatch.filter((o) => !seenExtra.has(o.id));
        if (unseenExtra.length > 0) {
          extraCloudOrdersRef.current = [...extraCloudOrdersRef.current, ...unseenExtra];
        }
        startTransition(() => {
          setOrders((prev) => {
            const seen = new Set(prev.map((o) => o.id));
            const appended = nextBatch.filter((o) => !seen.has(o.id));
            return appended.length > 0 ? [...prev, ...appended] : prev;
          });
        });
      }
    } catch (err) {
      if (isAppMountedRef.current) {
        setCloudError(err instanceof Error ? err : new Error(String(err)));
      }
    } finally {
      if (isAppMountedRef.current) {
        setIsLoadingMoreOrders(false);
      }
    }
  }, [firebaseUserUid, isPrimaryAdmin, isLoadingMoreOrders]);

  const handleLoadMoreCloudImages = useCallback(async () => {
    const meta = imagesMetaRef.current;
    if (!isPrimaryAdmin || !meta?.hasMore || !meta.lastDoc || isLoadingMoreImages) {
      return;
    }
    setIsLoadingMoreImages(true);
    try {
      const { images: nextBatch, meta: nextMeta } =
        await fetchMoreUploadedImagesFromFirestore(meta.lastDoc);
      if (!isAppMountedRef.current) return;
      imagesMetaRef.current = nextMeta;
      setHasMoreCloudImages(nextMeta.hasMore);
      if (nextBatch.length > 0) {
        const seenExtra = new Set(extraCloudImagesRef.current.map((img) => img.id));
        const unseenExtra = nextBatch.filter((img) => !seenExtra.has(img.id));
        if (unseenExtra.length > 0) {
          extraCloudImagesRef.current = [...extraCloudImagesRef.current, ...unseenExtra];
        }
        startTransition(() => {
          setUploadedImages((prev) => {
            const seen = new Set(prev.map((img) => img.id));
            const appended = nextBatch.filter((img) => !seen.has(img.id));
            return appended.length > 0 ? [...prev, ...appended] : prev;
          });
        });
      }
    } catch (err) {
      if (isAppMountedRef.current) {
        setCloudError(err instanceof Error ? err : new Error(String(err)));
      }
    } finally {
      if (isAppMountedRef.current) {
        setIsLoadingMoreImages(false);
      }
    }
  }, [isPrimaryAdmin, isLoadingMoreImages]);

  const activeCategoryLabel = activeCategoryObj?.label || 'Catálogo';

  const handleSearchSubmit = useCallback(
    (overrideQuery?: string) => {
      const currentFilters = filtersRef.current;
      const currentProducts = latestStoreSnapshotRef.current.products;
      const q = (
        typeof overrideQuery === 'string'
          ? overrideQuery
          : currentFilters.searchQuery
      )
        .trim()
        .toLowerCase();
      setShowOnlyFavorites(false);
      setShowVisualCategoriesView(false);
      if (q && currentFilters.category !== 'all') {
        const matchesInCategory = currentProducts.some(
          (p) =>
            p.isActive !== false &&
            p.category === currentFilters.category &&
            matchesProductSearchQuery(p, q)
        );
        const matchesAnywhere = currentProducts.some(
          (p) => p.isActive !== false && matchesProductSearchQuery(p, q)
        );
        if (!matchesInCategory && matchesAnywhere) {
          setFilters((f) => ({ ...f, category: 'all' }));
          showToast('Buscando en todo el catálogo');
        }
      }
      scrollToCatalog();
    },
    [scrollToCatalog]
  );

  const handleCloseVisualCategories = useCallback(() => {
    setShowVisualCategoriesView(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectBrand = useCallback((brand: string | null) => {
    setFilters((f) => ({ ...f, brand }));
  }, []);

  const handleSelectSubcategory = useCallback((subcategory: string | null) => {
    setFilters((f) => ({ ...f, subcategory }));
  }, []);

  const handleToggleMobileFilters = useCallback(() => {
    setShowMobileFilters((prev) => !prev);
  }, []);

  const handleReturnHomeFromCategory = useCallback(() => {
    setFilters((f) => ({
      ...f,
      category: 'all',
      searchQuery: '',
      onlyOffers: false,
      onlyFull: false,
      onlyFreeShipping: false,
      onlyInstallmentsWithoutInterest: false,
      minPrice: null,
      maxPrice: null,
      brand: null,
      subcategory: null,
    }));
    setShowOnlyFavorites(false);
    setShowMobileFilters(false);
    setShowAllCatalog(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleCloseProductModal = useCallback(() => {
    handledProductDeepLinkRef.current = null;
    setSelectedProduct(null);
    syncProductUrlParam(null, 'replace');
  }, [syncProductUrlParam]);

  const handleReviewsStatsChange = useCallback(
    (productId: string, rating: number, reviewCount: number) => {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId ? { ...p, rating, reviewCount } : p
        )
      );
      setSelectedProduct((prev) =>
        prev && prev.id === productId ? { ...prev, rating, reviewCount } : prev
      );
    },
    []
  );

  const handleCloseCart = useCallback(() => setIsCartOpen(false), []);
  const handleCloseCheckout = useCallback(() => setIsCheckoutOpen(false), []);
  const handleOpenOrderTrackerFromCheckout = useCallback(() => {
    setHighlightedOrderId(ordersRef.current[0]?.id || null);
    setIsOrdersModalOpen(true);
  }, []);
  const handleClosePostalCode = useCallback(
    () => setIsPostalCodeModalOpen(false),
    []
  );
  const handleCloseAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);
  const handleCloseOrdersModal = useCallback(
    () => setIsOrdersModalOpen(false),
    []
  );
  const handleClearEmailLogs = useCallback(() => {
    clearOrderEmailLogs();
    setEmailLogs([]);
    showToast('Historial de correos limpiado');
  }, []);
  const handleClosePriceAlertsModal = useCallback(
    () => setIsPriceAlertsModalOpen(false),
    []
  );
  const handleCloseAdminAuth = useCallback(() => setIsAdminAuthOpen(false), []);
  const handleUnlockAdminFromModal = useCallback(() => {
    setIsAdminUnlocked(true);
    setIsAdminViewOpen(true);
    try {
      sessionStorage.removeItem('pirata_admin_locked');
      localStorage.setItem('pirata_admin_unlocked', 'true');
    } catch {}
    showToast('Panel de administrador desbloqueado');
  }, []);
  const handleCloseVisualSearch = useCallback(
    () => setIsVisualSearchOpen(false),
    []
  );
  const handleApplyVisualSearch = useCallback(
    (query: string, suggestedCategory?: string) => {
      const currentCategories = latestStoreSnapshotRef.current.categories;
      const validCategory =
        suggestedCategory &&
        suggestedCategory !== 'all' &&
        currentCategories.some((c) => c.id === suggestedCategory)
          ? suggestedCategory
          : 'all';
      setFilters((f) => ({
        ...f,
        searchQuery: query,
        category: validCategory,
        onlyOffers: false,
        brand: null,
        subcategory: null,
      }));
      setShowOnlyFavorites(false);
      setShowMobileFilters(false);
      scrollToCatalog();
    },
    [scrollToCatalog]
  );

  const effectiveStoreCardBackground = storeSettings.productCardBackground;

  const handleRetroactiveTextureMigration = useCallback(
    async (overwriteExisting = true) => {
      if (!isCloudAdmin) {
        return {
          migratedCount: 0,
          totalScanned: latestStoreSnapshotRef.current.products.length,
        };
      }
      const localResult = migrateProductsWithThematicTextures(
        latestStoreSnapshotRef.current.products,
        { overwriteExistingTextures: overwriteExisting }
      );

      setProducts(localResult.products);
      try {
        localStorage.setItem('pirata_products', JSON.stringify(localResult.products));
        localStorage.setItem(
          'pirata_card_styles_version',
          THEMATIC_TEXTURE_MIGRATION_VERSION
        );
        if (overwriteExisting) {
          localStorage.removeItem('pirata_local_card_backgrounds');
        }
      } catch {}

      const cloudResult = await migrateExistingProductsTexturesInFirestore({
        overwriteExistingTextures: overwriteExisting,
      });
      rawCloudNeedsTextureMigrationRef.current = false;
      if (
        latestStoreSnapshotRef.current.storeSettings.cardStylesVersion !==
        THEMATIC_TEXTURE_MIGRATION_VERSION
      ) {
        const nextSettings: StoreSettings = {
          ...latestStoreSnapshotRef.current.storeSettings,
          cardStylesVersion: THEMATIC_TEXTURE_MIGRATION_VERSION,
        };
        setStoreSettings(nextSettings);
        scheduleIdleStorageWrite('pirata_store_settings', nextSettings);
        await saveStoreConfigToFirestore('settings', nextSettings).catch(() => {});
      }
      return {
        migratedCount: Math.max(localResult.migratedCount, cloudResult.migratedCount),
        totalScanned: Math.max(localResult.products.length, cloudResult.totalScanned),
      };
    },
    [isCloudAdmin]
  );

  const handleApplyCardPaletteRetroactively = useCallback(
    async (
      config: ProductCardBackgroundConfig | undefined,
      options: { scope: 'full' | 'border-only' }
    ): Promise<{ updatedCount: number; totalScanned: number }> => {
      if (!isCloudAdmin) {
        return {
          updatedCount: 0,
          totalScanned: latestStoreSnapshotRef.current.products.length,
        };
      }
      const localApplied = applyCardPaletteToCatalogProducts(
        latestStoreSnapshotRef.current.products,
        config,
        { scope: options.scope, preserveCustomUploads: true }
      );
      setProducts(localApplied.products);
      try {
        localStorage.setItem('pirata_products', JSON.stringify(localApplied.products));
        localStorage.setItem(
          'pirata_card_styles_version',
          THEMATIC_TEXTURE_MIGRATION_VERSION
        );
        localStorage.removeItem('pirata_local_card_backgrounds');
        localStorage.removeItem('pirata_local_store_card_bg');
      } catch {}

      const nextSettings: StoreSettings = {
        ...latestStoreSnapshotRef.current.storeSettings,
        productCardBackground: config,
        cardStylesVersion: THEMATIC_TEXTURE_MIGRATION_VERSION,
      };
      setStoreSettings(nextSettings);
      scheduleIdleStorageWrite('pirata_store_settings', nextSettings);
      await saveStoreConfigToFirestore('settings', nextSettings).catch((err) =>
        setCloudError(err instanceof Error ? err : new Error(String(err)))
      );

      const cloudRes = await applyCardPaletteToFirestoreProducts(config, {
        scope: options.scope,
        preserveCustomUploads: true,
      });
      return {
        updatedCount: Math.max(localApplied.updatedCount, cloudRes.updatedCount),
        totalScanned: Math.max(localApplied.products.length, cloudRes.totalScanned),
      };
    },
    [isCloudAdmin]
  );

  const resolvedHomeHero = useMemo(
    () => resolveHeroSettingsForDevice(heroBannerSettings, storefrontViewport),
    [heroBannerSettings, storefrontViewport]
  );

  const resolvedHomePromo = useMemo(
    () => resolvePromoConfigForDevice(promoBannerConfig, storefrontViewport),
    [promoBannerConfig, storefrontViewport]
  );

  const flashBannerPalette = useMemo(
    () => extractFlashBannerPalette(resolvedHomePromo, resolvedHomeHero),
    [resolvedHomePromo, resolvedHomeHero]
  );

  const promoBetweenBlocksSlot = useMemo(
    () =>
      isStoreHomeView &&
      !showAllCatalog &&
      resolvedHomePromo.showVisualCategoriesOnHome !== false ? (
        <Suspense fallback={null}>
          <CategoryVisualBannersView
            mode="home-grid"
            embedded
            categories={categories}
            products={products}
            categoryBannersMap={categoryBannersMap}
            sectionStyle={resolvedHomePromo.visualCategoriesSectionStyle}
            onSelectCategory={handleSelectCategoryWithScroll}
            onOpenFullView={handleOpenVisualCategories}
          />
        </Suspense>
      ) : undefined,
    [
      isStoreHomeView,
      showAllCatalog,
      resolvedHomePromo.showVisualCategoriesOnHome,
      categories,
      products,
      categoryBannersMap,
      resolvedHomePromo.visualCategoriesSectionStyle,
      handleSelectCategoryWithScroll,
      handleOpenVisualCategories,
    ]
  );

  if (isAdminViewOpen && authReady && isCloudAdmin && userRole === 'admin') {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#F4F8FB] dark:bg-slate-950 flex items-center justify-center text-xs font-semibold text-slate-600 dark:text-slate-300">
            Cargando panel de administración...
          </div>
        }
      >
        <AdminDashboard
          products={products}
          categories={categories}
          uploadedImages={uploadedImages}
          orders={orders}
          seoSettings={seoSettings}
          onSaveSeoSettings={(nextSeo) => {
            setSeoSettings(nextSeo);
            saveSeoSettings(nextSeo);
            applySeoMetadataToDocument(nextSeo);
            if (isCloudAdmin) {
              void saveStoreConfigToFirestore('seo', nextSeo)
                .then(notifyMediaWarningIfNeeded)
                .catch((err) => setCloudError(err instanceof Error ? err : new Error(String(err))));
            }
            showToast('Metaetiquetas SEO aplicadas en el sitio');
          }}
          heroBannerSettings={heroBannerSettings}
          onSaveHeroBannerSettings={(nextBanner, options) => {
            setHeroBannerSettings(nextBanner);
            saveHeroBannerSettings(nextBanner);
            if (isCloudAdmin && !options?.skipCloud) {
              void saveStoreConfigToFirestore('heroBanner', nextBanner)
                .then(notifyMediaWarningIfNeeded)
                .catch((err) => setCloudError(err instanceof Error ? err : new Error(String(err))));
            }
            if (!options?.silent) {
              showToast('Banner principal actualizado en la tienda');
            }
          }}
          promoBannerConfig={promoBannerConfig}
          onSavePromoBannerConfig={(nextConfig, options) => {
            setPromoBannerConfig(nextConfig);
            savePromoBannerConfig(nextConfig);
            if (isCloudAdmin && !options?.skipCloud) {
              void saveStoreConfigToFirestore('promoBanner', nextConfig)
                .then(notifyMediaWarningIfNeeded)
                .catch((err) => setCloudError(err instanceof Error ? err : new Error(String(err))));
            }
            if (!options?.silent) {
              showToast('Banners promocionales actualizados en la tienda');
            }
          }}
          categoryBannersMap={categoryBannersMap}
          onSaveCategoryBannersMap={(nextMap, silent = false, skipCloud = false) => {
            const prevMap = latestStoreSnapshotRef.current.categoryBannersMap;
            const removedIds = Object.keys(prevMap).filter(
              (catId) => catId !== 'all' && !(catId in nextMap)
            );
            setCategoryBannersMap(nextMap);
            saveCategoryBannersMap(nextMap);
            if (isCloudAdmin && !skipCloud) {
              void Promise.all([
                saveCategoryBannersMapToFirestore(nextMap),
                ...removedIds.map((catId) =>
                  deleteCategoryBannerFromFirestore(catId)
                ),
              ])
                .then(([saveRes]) => notifyMediaWarningIfNeeded(saveRes))
                .catch((err) => setCloudError(err instanceof Error ? err : new Error(String(err))));
            }
            if (!silent) {
              showToast('Banners y carruseles actualizados en la tienda');
            }
          }}
          storeSettings={storeSettings}
          onSaveStoreSettings={(nextSettings) => {
            setStoreSettings(nextSettings);
            try {
              localStorage.setItem('pirata_store_settings', JSON.stringify(nextSettings));
            } catch {}
            if (isCloudAdmin) {
              void saveStoreConfigToFirestore('settings', nextSettings).catch((err) =>
                setCloudError(err instanceof Error ? err : new Error(String(err)))
              );
            }
            showToast('Configuración de tienda guardada');
          }}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onUpdateOrderLogistics={handleUpdateOrderLogistics}
          onDeleteOrder={handleDeleteAdminOrder}
          onNotifyOrderStatus={async (order, status, prevStatus) => {
            void push.notifyOrderStatus(order, status, prevStatus, true);
            return dispatchOrderEmailAndSync({
              order,
              newStatus: status,
              previousStatus: prevStatus,
              forceSend: true,
            });
          }}
          pushPermission={push.permission}
          onRequestPushPermission={handleEnablePushNotifications}
          emailServiceStatus={emailServiceStatus}
          onEmailServiceStatusChange={(nextStatus) => setEmailServiceStatus(nextStatus)}
          emailLogs={emailLogs}
          onSendTestTemplateEmail={(targetEmail, sampleOrder, customTemplate, statusOverride) =>
            handleSendTestOrderEmail(targetEmail, sampleOrder, customTemplate, statusOverride)
          }
          onAddImage={(img) => {
            setUploadedImages((prev) => [img, ...prev]);
            if (isCloudAdmin && firebaseUser) {
              void saveUploadedImageToFirestore(img, firebaseUser.uid)
                .then(notifyMediaWarningIfNeeded)
                .catch((err) => setCloudError(err instanceof Error ? err : new Error(String(err))));
            }
          }}
          onDeleteImage={(id) => {
            setUploadedImages((prev) => prev.filter((img) => img.id !== id));
            if (isCloudAdmin) {
              void deleteUploadedImageFromFirestore(id).catch((err) =>
                setCloudError(err instanceof Error ? err : new Error(String(err)))
              );
            }
          }}
          onAddProduct={(prod) => {
            setProducts((prev) => [prod, ...prev]);
            if (isCloudAdmin) {
              void saveProductToFirestore(prod)
                .then(notifyMediaWarningIfNeeded)
                .catch((err) => setCloudError(err instanceof Error ? err : new Error(String(err))));
            }
          }}
          onAddProductsBulk={(newProds) => {
            setProducts((prev) => [...newProds, ...prev]);
            if (isCloudAdmin) {
              void saveProductsBulkToFirestore(newProds)
                .then(notifyMediaWarningIfNeeded)
                .catch((err) => setCloudError(err instanceof Error ? err : new Error(String(err))));
            }
          }}
          onUpdateProduct={(updated) => {
            setProducts((prev) =>
              prev.map((p) => (p.id === updated.id ? updated : p))
            );
            if (isCloudAdmin) {
              void saveProductToFirestore(updated)
                .then(notifyMediaWarningIfNeeded)
                .catch((err) => setCloudError(err instanceof Error ? err : new Error(String(err))));
            }
          }}
          onDeleteProduct={(id) => {
            setProducts((prev) => prev.filter((p) => p.id !== id));
            setCart((prev) => prev.filter((item) => item.product.id !== id));
            setFavorites((prev) => prev.filter((favId) => favId !== id));
            if (isCloudAdmin) {
              void deleteProductFromFirestore(id).catch((err) =>
                setCloudError(err instanceof Error ? err : new Error(String(err)))
              );
            }
          }}
          onResetCatalog={() => {
            setProducts(INITIAL_PRODUCTS);
            setCategories(BUSINESS_CATEGORIES);
            if (isCloudAdmin) {
              void saveProductsBulkToFirestore(INITIAL_PRODUCTS).catch((err) =>
                setCloudError(err instanceof Error ? err : new Error(String(err)))
              );
              let orderIdx = 1;
              for (const cat of BUSINESS_CATEGORIES) {
                if (cat.id === 'all') continue;
                void saveCategoryToFirestore(cat, orderIdx++);
              }
            }
          }}
          onMigrateCategoryTextures={handleRetroactiveTextureMigration}
          onApplyCardPaletteRetroactively={handleApplyCardPaletteRetroactively}
          onAddCategory={(cat) => {
            const nextOrder = categories.length + 1;
            setCategories((prev) => [...prev, cat]);
            if (isCloudAdmin) {
              void saveCategoryToFirestore(cat, nextOrder).catch((err) =>
                setCloudError(err instanceof Error ? err : new Error(String(err)))
              );
            }
          }}
          onUpdateCategory={(id, newLabel) => {
            const existingIdx = categories.findIndex((c) => c.id === id);
            const order = existingIdx >= 0 ? existingIdx + 1 : categories.length;
            setCategories((prev) =>
              prev.map((c) => (c.id === id ? { ...c, label: newLabel } : c))
            );
            const updatedAffectedProducts: Product[] = [];
            setProducts((prev) =>
              prev.map((p) => {
                if (p.category === id) {
                  const nextProd = { ...p, categoryLabel: newLabel };
                  updatedAffectedProducts.push(nextProd);
                  return nextProd;
                }
                return p;
              })
            );
            if (isCloudAdmin) {
              void saveCategoryToFirestore({ id, label: newLabel }, order).catch((err) =>
                setCloudError(err instanceof Error ? err : new Error(String(err)))
              );
              if (updatedAffectedProducts.length > 0) {
                void saveProductsBulkToFirestore(updatedAffectedProducts).catch((err) =>
                  setCloudError(err instanceof Error ? err : new Error(String(err)))
                );
              }
            }
          }}
          onDeleteCategory={(id) => {
            setCategories((prev) => prev.filter((c) => c.id !== id));
            if (filters.category === id) {
              setFilters((f) => ({
                ...f,
                category: 'all',
                brand: null,
                subcategory: null,
              }));
            }
            if (isCloudAdmin) {
              void deleteCategoryFromFirestore(id).catch((err) =>
                setCloudError(err instanceof Error ? err : new Error(String(err)))
              );
            }
          }}
          onExitToStore={() => setIsAdminViewOpen(false)}
          onLockAdmin={() => {
            setIsAdminUnlocked(false);
            setIsAdminViewOpen(false);
            try {
              localStorage.removeItem('pirata_admin_unlocked');
              sessionStorage.setItem('pirata_admin_locked', 'true');
            } catch {}
            showToast('Sesión de administrador bloqueada');
          }}
          showToast={showToast}
          isCloudAdmin={isCloudAdmin}
          onEmailErrorAlert={(title, message, recipient, provider) =>
            showEmailErrorAlert({ title, message, recipient, provider })
          }
          hasMoreOrders={hasMoreCloudOrders}
          isLoadingMoreOrders={isLoadingMoreOrders}
          onLoadMoreOrders={() => void handleLoadMoreCloudOrders()}
          hasMoreImages={hasMoreCloudImages}
          isLoadingMoreImages={isLoadingMoreImages}
          onLoadMoreImages={() => void handleLoadMoreCloudImages()}
        />
        <NotificationOverlay variant="admin" />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F8FB] dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col font-sans overflow-x-clip transition-colors pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-xs focus:bg-[#0284C7] focus:text-white focus:text-xs focus:font-bold focus:shadow-lg"
      >
        Saltar al contenido principal
      </a>
      {!isOnline && (
        <div
          role="status"
          className="glass-banner-status text-white text-xs font-semibold px-4 py-2 flex items-center justify-center gap-2"
        >
          <WifiOff className="w-3.5 h-3.5 text-orange-300 shrink-0" />
          <span>Sin conexión · Mostrando catálogo guardado en el dispositivo</span>
        </div>
      )}
      {cloudError && (
        <div
          role="alert"
          className="glass-banner-warning text-amber-50 text-xs px-4 py-2 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="truncate">
              Sincronización en la nube interrumpida: {cloudError.message.slice(0, 140)}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCloudError(null);
                seededAdminUidRef.current = null;
              }}
              className="px-2.5 py-1 rounded-lg glass-btn-overlay text-amber-100 font-bold cursor-pointer"
            >
              Reintentar
            </button>
            <button
              type="button"
              onClick={() => setCloudError(null)}
              aria-label="Cerrar aviso de sincronización"
              className="p-1 rounded-lg glass-btn-overlay text-amber-200 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
      <Header
        searchQuery={filters.searchQuery}
        onSearchChange={handleSearchChange}
        onSearchSubmit={handleSearchSubmit}
        onEmptySearchClick={handleEmptySearchClick}
        cartCount={cartCount}
        favoritesCount={favorites.length}
        onOpenCart={handleOpenCart}
        onOpenFavorites={handleOpenFavorites}
        categories={categories}
        selectedCategory={filters.category}
        onSelectCategory={handleSelectCategoryFromStore}
        postalCode={postalCode}
        onOpenPostalCodeModal={handleOpenPostalCodeModal}
        currentUser={currentUser}
        onOpenLogin={handleOpenLogin}
        onOpenRegister={handleOpenRegister}
        onFilterStockCba={handleFilterStockCba}
        onFilterFreeShipping={handleFilterFreeShipping}
        onFilterInstallments={handleFilterInstallments}
        onOpenVisualCategories={handleOpenVisualCategories}
        isVisualCategoriesActive={showVisualCategoriesView}
        onOpenAdmin={handleOpenAdmin}
        isAdmin={authReady && isCloudAdmin}
        userRole={userRole}
        ordersCount={customerVisibleOrders.length}
        unreadAlertsCount={push.unreadCount}
        onOpenOrders={handleOpenOrdersFromNav}
        onOpenPriceAlerts={handleOpenPriceAlerts}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        products={products}
        onSelectProduct={handleSelectProductStable}
        onNotify={showToast}
        onOpenVisualSearch={handleOpenVisualSearch}
        showReturnHome={isCategoryDetailView}
        onReturnHome={handleReturnHomeFromCategory}
      />

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-hidden">
        {isStoreHomeView && (() => {
          const orderedHomeSections = sanitizeHomeSectionsOrder(
            resolvedHomePromo.homeSectionsOrder
          );
          const heroPos = orderedHomeSections.indexOf('hero');
          const pirataPos = orderedHomeSections.indexOf('pirata-plus');
          const hasHeroDirectlyVisible =
            resolvedHomeHero.isActive !== false ||
            resolvedHomeHero.inactiveMode !== 'hidden';
          const hasHeroAbovePirata =
            heroPos >= 0 && pirataPos > heroPos && hasHeroDirectlyVisible;

          return (
            <div className={showAllCatalog ? 'hidden' : ''}>
              {orderedHomeSections.map((sectionKey) => {
                if (sectionKey === 'hero') {
                  return (
                    <HeroBanner
                      key="home-hero"
                      slides={resolvedHomeHero.slides}
                      showSecondaryBanners={resolvedHomeHero.showSecondaryBanners}
                      secondaryBanners={resolvedHomeHero.secondaryBanners}
                      autoplaySeconds={resolvedHomeHero.autoplaySeconds}
                      countdown={resolvedHomeHero.countdown}
                      styleConfig={resolvedHomeHero.style}
                      isActive={resolvedHomeHero.isActive}
                      inactiveMode={resolvedHomeHero.inactiveMode}
                      replacementGridTitle={resolvedHomeHero.replacementGridTitle}
                      replacementGridSubtitle={resolvedHomeHero.replacementGridSubtitle}
                      replacementProductIds={resolvedHomeHero.replacementProductIds}
                      replacementMaxItems={resolvedHomeHero.replacementMaxItems}
                      favoritesSet={favoritesSet}
                      onToggleFavorite={handleToggleFavorite}
                      onAddToCart={handleAddOneToCart}
                      onBuyNow={handleBuyNowOne}
                      storeCardBackground={effectiveStoreCardBackground}
                      flashBannerPalette={flashBannerPalette}
                      products={products}
                      scrollToCatalog={scrollToCatalog}
                      onSelectCategory={handleHeroSelectCategory}
                      onSelectProduct={handleSelectProductStable}
                      onNavigateLink={handleNavigateBannerLink}
                    />
                  );
                }
                if (sectionKey === 'pirata-plus') {
                  return (
                    <PirataPlusBanner
                      key="home-pirata-plus"
                      placement="home"
                      hasHeroAbove={hasHeroAbovePirata}
                      config={resolvedHomePromo.pirataPlusBanner}
                      onNavigateLink={handleNavigateBannerLink}
                      onFilterFreeShipping={handleFilterFreeShipping}
                      onFilterInstallments={handleFilterInstallments}
                      onFilterStockCba={handleFilterStockCba}
                      onShowAllOffers={handleShowAllOffers}
                      onOpenPriceAlerts={handleOpenPriceAlerts}
                    />
                  );
                }
                return (
                  <div
                    key="home-promo-blocks"
                    ref={isStoreHomeView && !showAllCatalog ? catalogRef : undefined}
                    className="scroll-mt-16"
                  >
                    <PromoBannerGrid
                      blocks={resolvedHomePromo.blocks}
                      desktopColumns={resolvedHomePromo.desktopColumns}
                      items={resolvedHomePromo.items}
                      modularInitialized={resolvedHomePromo.modularInitialized}
                      products={products}
                      countdownEndTime={resolvedHomeHero.countdown?.expiresAt}
                      betweenBlocksSlot={promoBetweenBlocksSlot}
                      onSelectProduct={handleSelectProductStable}
                      onShowAllOffers={handleShowAllOffers}
                      onShowAllCatalog={handleShowAllCatalog}
                      onSelectCategory={handlePromoSelectCategory}
                      onAddToCart={handleAddToCart}
                      onSelectBanner={handleSelectPromoBanner}
                    />
                  </div>
                );
              })}
            </div>
          );
        })()}

        {/* Dedicated Visual Category Banners View */}
        {showVisualCategoriesView && !isCategoryDetailView && !showOnlyFavorites && (
          <Suspense fallback={null}>
            <CategoryVisualBannersView
              mode="full-view"
              categories={categories}
              products={products}
              categoryBannersMap={categoryBannersMap}
              sectionStyle={resolvedHomePromo.visualCategoriesSectionStyle}
              onSelectCategory={handleSelectCategoryWithScroll}
              onReturnHome={handleCloseVisualCategories}
            />
            <div className="pt-2">
              <PirataPlusBanner
                placement="category"
                hasHeroAbove={false}
                config={resolvedHomePromo.pirataPlusBanner}
                onNavigateLink={handleNavigateBannerLink}
                onFilterFreeShipping={handleFilterFreeShipping}
                onFilterInstallments={handleFilterInstallments}
                onFilterStockCba={handleFilterStockCba}
                onShowAllOffers={handleShowAllOffers}
                onOpenPriceAlerts={handleOpenPriceAlerts}
              />
              <BenefitsBar />
            </div>
          </Suspense>
        )}

        {/* Category Detail Top Header (Banner principal -> Franja de beneficios -> Precategorías flotantes) */}
        {isCategoryDetailView && activeCategoryObj && (() => {
          const categoryBenefitsStrip = (
            <PirataPlusBanner
              placement="category"
              hasHeroAbove={false}
              config={resolvedHomePromo.pirataPlusBanner}
              onNavigateLink={handleNavigateBannerLink}
              onFilterFreeShipping={handleFilterFreeShipping}
              onFilterInstallments={handleFilterInstallments}
              onFilterStockCba={handleFilterStockCba}
              onShowAllOffers={handleShowAllOffers}
              onOpenPriceAlerts={handleOpenPriceAlerts}
            />
          );
          return (
            <div ref={catalogRef} className="scroll-mt-16">
              {activeCategoryBannerConfig?.enabled !== false ? (
                <Suspense
                  fallback={
                    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4">
                      <div className="h-32 rounded-2xl bg-white/75 dark:bg-slate-900/70 skeleton-shimmer relative overflow-hidden" />
                    </div>
                  }
                >
                  <CategoryDetailHeader
                    category={activeCategoryObj}
                    brands={categoryBrands}
                    subcategories={categorySubcategories}
                    filters={filters}
                    activeFiltersCount={categoryActiveFiltersCount}
                    isFilterPanelOpen={showMobileFilters}
                    bannerConfig={activeCategoryBannerConfig}
                    products={products}
                    onSelectBrand={handleSelectBrand}
                    onSelectSubcategory={handleSelectSubcategory}
                    onToggleFilterPanel={handleToggleMobileFilters}
                    onUpdateFilters={setFilters}
                    onSelectCategory={handleHeroSelectCategory}
                    onSelectProduct={handleSelectProductStable}
                    onNavigateLink={handleNavigateBannerLink}
                    scrollToCatalog={scrollToCatalog}
                    favoritesSet={favoritesSet}
                    onToggleFavorite={handleToggleFavorite}
                    onAddToCart={handleAddOneToCart}
                    onBuyNow={handleBuyNowOne}
                    storeCardBackground={effectiveStoreCardBackground}
                    flashBannerPalette={flashBannerPalette}
                    betweenHeroAndSubcategoriesSlot={categoryBenefitsStrip}
                  />
                </Suspense>
              ) : (
                categoryBenefitsStrip
              )}
            </div>
          );
        })()}

        {/* Standalone Category Bar & Individual Products Grid: hidden on Store Home view (banners only) and Visual Categories view */}
        {!showVisualCategoriesView && (!isStoreHomeView || showAllCatalog) && (
        <div>
          {/* Direct 1-Click Category Bar (shown when browsing catalog/offers/favorites; in category view CategoryDetailHeader leads the top) */}
          {!isCategoryDetailView && (
            <section
              ref={!isStoreHomeView || showAllCatalog ? catalogRef : undefined}
              className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-4 scroll-mt-16"
            >
              <div className="glass-filter-bar rounded-2xl p-2 flex items-center gap-2 overflow-x-auto touch-scroll-x transition-colors">
                {isStoreHomeView && showAllCatalog && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowAllCatalog(false);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="min-h-[40px] px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 glass-btn-subtle-orange text-[#EA580C] dark:text-orange-300 cursor-pointer"
                  >
                    ← Volver a bloques
                  </button>
                )}
                {categories.map((cat) => {
                  const isActive = !showOnlyFavorites && filters.category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setFilters((f) => ({
                          ...f,
                          category: cat.id,
                          onlyOffers: cat.id === 'all' ? false : f.onlyOffers,
                          brand: f.category === cat.id ? f.brand : null,
                          subcategory: f.category === cat.id ? f.subcategory : null,
                        }));
                        setShowOnlyFavorites(false);
                        setShowMobileFilters(false);
                        setShowAllCatalog(cat.id === 'all');
                      }}
                      className={`min-h-[40px] sm:min-h-0 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'glass-btn-primary'
                          : 'glass-btn-subtle text-slate-700 dark:text-slate-200 hover:text-[#0284C7] dark:hover:text-sky-300'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Main Products Grid & Faceted Filter Section */}
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
          {/* Breadcrumb & Section title */}
          <div className="mb-3.5 sm:mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <button
                  type="button"
                  onClick={() => {
                    setFilters((f) => ({
                      ...f,
                      category: 'all',
                      searchQuery: '',
                      onlyOffers: false,
                      onlyFull: false,
                      onlyFreeShipping: false,
                      onlyInstallmentsWithoutInterest: false,
                      minPrice: null,
                      maxPrice: null,
                      brand: null,
                      subcategory: null,
                    }));
                    setShowOnlyFavorites(false);
                    setShowMobileFilters(false);
                    setShowAllCatalog(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#0284C7] dark:hover:text-sky-400 cursor-pointer"
                >
                  Inicio
                </button>
                <span>/</span>
                <span
                  key={
                    showOnlyFavorites
                      ? 'Mis Favoritos'
                      : filters.onlyOffers && filters.category === 'all'
                      ? 'Ofertas Relámpago'
                      : activeCategoryLabel
                  }
                  className="inline-block font-medium text-slate-700 dark:text-slate-300"
                >
                  {showOnlyFavorites
                    ? 'Mis Favoritos'
                    : filters.onlyOffers && filters.category === 'all'
                    ? 'Ofertas Relámpago'
                    : activeCategoryLabel}
                </span>
                {activeSubcategoryObj && (
                  <>
                    <span>/</span>
                    <span className="font-semibold text-[#0284C7] dark:text-sky-400">
                      {activeSubcategoryObj.label}
                    </span>
                  </>
                )}
              </div>

              {!isCategoryDetailView && (
                <h2
                  key={
                    showOnlyFavorites
                      ? 'Mis Artículos Favoritos'
                      : filters.onlyOffers
                      ? 'Todas las Ofertas Relámpago'
                      : filters.searchQuery
                      ? `Resultados para "${filters.searchQuery}"`
                      : 'Artículos Importados Destacados'
                  }
                  className="text-lg sm:text-2xl font-bold text-slate-900 dark:text-slate-100"
                >
                  {showOnlyFavorites
                    ? 'Mis Artículos Favoritos'
                    : filters.onlyOffers
                    ? 'Todas las Ofertas Relámpago'
                    : filters.searchQuery
                    ? `Resultados para "${filters.searchQuery}"`
                    : 'Artículos Importados Destacados'}
                </h2>
              )}
            </div>

            {/* Results count, Mobile Filter toggle & Sort selector */}
            <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 sm:gap-3 text-xs">
              <div className="flex items-center gap-2">
                {!isCategoryDetailView && (
                  <button
                    type="button"
                    onClick={() => setShowMobileFilters((prev) => !prev)}
                    className="lg:hidden min-h-[40px] flex items-center gap-1.5 glass-btn-surface rounded-lg px-3 py-1.5 font-semibold text-[#0284C7] dark:text-sky-400 cursor-pointer"
                  >
                    <Filter className="w-3.5 h-3.5" />
                    <span>Filtros</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        showMobileFilters ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                )}

                <span className="text-slate-500 dark:text-slate-400 font-medium">
                  {filteredProducts.length}{' '}
                  {filteredProducts.length === 1 ? 'resultado' : 'resultados'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="min-h-[40px] sm:min-h-0 flex items-center gap-1.5 glass-filter-bar rounded-xl px-3 py-1.5">
                  <ArrowUpDown className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400" />
                  <span className="text-slate-500 dark:text-slate-400 font-medium hidden sm:inline">Ordenar:</span>
                  <select
                    value={filters.sortBy}
                    onChange={(e) =>
                      setFilters((f) => ({
                        ...f,
                        sortBy: e.target.value as FilterState['sortBy'],
                      }))
                    }
                    className="bg-transparent font-semibold text-slate-900 dark:text-slate-100 dark:bg-slate-900 focus:outline-hidden cursor-pointer"
                  >
                    <option value="relevance">Más vendidos</option>
                    <option value="price-asc">Menor precio</option>
                    <option value="price-desc">Mayor precio</option>
                    <option value="rating">Mejor calificados</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Active Quick-Filter Chips (1-tap clearable) */}
          {(filters.onlyFull ||
            filters.onlyFreeShipping ||
            filters.onlyInstallmentsWithoutInterest ||
            filters.onlyOffers ||
            filters.brand ||
            activeSubcategoryObj ||
            filters.minPrice != null ||
            filters.maxPrice != null ||
            showOnlyFavorites ||
            filters.searchQuery.trim() ||
            filters.category !== 'all') && (
            <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
              {filters.onlyOffers && (
                <button
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, onlyOffers: false }))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FFE600]/80 hover:bg-[#FFE600] backdrop-blur-md border border-amber-400/70 shadow-sm text-slate-950 font-bold rounded-lg transition-all cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 fill-slate-950 text-slate-950" />
                  <span>Todas las Ofertas Relámpago</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {filters.category !== 'all' && (
                <button
                  type="button"
                  onClick={() =>
                    setFilters((f) => ({
                      ...f,
                      category: 'all',
                      brand: null,
                      subcategory: null,
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 glass-btn-subtle text-[#0284C7] dark:text-sky-300 font-semibold rounded-lg cursor-pointer"
                >
                  <span>Categoría: {activeCategoryLabel}</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {activeSubcategoryObj && (
                <button
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, subcategory: null }))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 glass-btn-subtle text-[#0284C7] dark:text-sky-300 font-semibold rounded-lg cursor-pointer"
                >
                  <span>Subcategoría: {activeSubcategoryObj.label}</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {filters.brand && (
                <button
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, brand: null }))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 glass-btn-subtle text-[#0284C7] dark:text-sky-300 font-semibold rounded-lg cursor-pointer"
                >
                  <span>Marca: {filters.brand}</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {showOnlyFavorites && (
                <button
                  type="button"
                  onClick={() => setShowOnlyFavorites(false)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 glass-btn-subtle-orange text-[#EA580C] dark:text-orange-300 font-semibold rounded-lg cursor-pointer"
                >
                  <span>Solo Favoritos</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {filters.onlyFull && (
                <button
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, onlyFull: false }))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 glass-btn-subtle-orange text-[#EA580C] dark:text-orange-300 font-semibold rounded-lg cursor-pointer"
                >
                  <span>Stock CBA hoy</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {filters.onlyFreeShipping && (
                <button
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, onlyFreeShipping: false }))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 glass-btn-subtle text-[#0284C7] dark:text-sky-300 font-semibold rounded-lg cursor-pointer"
                >
                  <span>Envío gratis</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {filters.onlyInstallmentsWithoutInterest && (
                <button
                  type="button"
                  onClick={() =>
                    setFilters((f) => ({ ...f, onlyInstallmentsWithoutInterest: false }))
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 glass-btn-subtle text-[#0284C7] dark:text-sky-300 font-semibold rounded-lg cursor-pointer"
                >
                  <span>Cuotas sin interés</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {(filters.minPrice != null || filters.maxPrice != null) && (
                <button
                  type="button"
                  onClick={() =>
                    setFilters((f) => ({ ...f, minPrice: null, maxPrice: null }))
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 glass-btn-subtle text-[#0284C7] dark:text-sky-300 font-semibold rounded-lg tabular-nums cursor-pointer"
                >
                  <span>
                    Precio:{' '}
                    {filters.minPrice != null && filters.maxPrice != null
                      ? `$${filters.minPrice.toLocaleString('es-AR')} - $${filters.maxPrice.toLocaleString('es-AR')}`
                      : filters.minPrice != null
                      ? `Desde $${filters.minPrice.toLocaleString('es-AR')}`
                      : `Hasta $${(filters.maxPrice ?? 0).toLocaleString('es-AR')}`}
                  </span>
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {filters.searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, searchQuery: '' }))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 glass-btn-surface text-slate-800 dark:text-slate-200 font-semibold rounded-lg cursor-pointer"
                >
                  <span>Búsqueda: &ldquo;{filters.searchQuery}&rdquo;</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Grid Layout with Sidebar */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
            {/* Sidebar Filters (Col span 3; in category detail view, desktop toggles cleanly with Filtros button or opens when toggled) */}
            <aside
              className={`${
                showMobileFilters
                  ? 'block animate-in fade-in slide-in-from-top-1 duration-200'
                  : isCategoryDetailView
                  ? 'hidden'
                  : 'hidden lg:block'
              } lg:col-span-3 glass-sidebar-panel p-4 sm:p-5 rounded-2xl space-y-5 text-xs transition-colors`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-sky-100/80 dark:border-white/10">
                <span className="font-bold text-slate-900 dark:text-slate-100 text-sm flex items-center gap-1.5">
                  <Filter className="w-4 h-4 text-[#0284C7] dark:text-sky-400" />
                  <span>Filtros Rápidos</span>
                </span>
                {(filters.onlyFull ||
                  filters.onlyFreeShipping ||
                  filters.onlyInstallmentsWithoutInterest ||
                  filters.onlyOffers ||
                  filters.brand ||
                  filters.subcategory ||
                  filters.minPrice != null ||
                  filters.maxPrice != null ||
                  filters.category !== 'all' ||
                  showOnlyFavorites) && (
                  <button
                    onClick={() => {
                      setFilters({
                        category: 'all',
                        searchQuery: '',
                        onlyFull: false,
                        onlyFreeShipping: false,
                        onlyInstallmentsWithoutInterest: false,
                        onlyOffers: false,
                        minPrice: null,
                        maxPrice: null,
                        brand: null,
                        subcategory: null,
                        sortBy: 'relevance',
                      });
                      setShowOnlyFavorites(false);
                    }}
                    className="text-[#EA580C] dark:text-orange-400 hover:underline font-semibold"
                  >
                    Limpiar
                  </button>
                )}
              </div>

              {/* Favorites quick toggle */}
              <button
                onClick={() => setShowOnlyFavorites(!showOnlyFavorites)}
                className={`w-full py-2 px-3 rounded-lg font-semibold flex items-center justify-between cursor-pointer ${
                  showOnlyFavorites
                    ? 'glass-btn-subtle-orange text-[#EA580C] dark:text-orange-300'
                    : 'glass-btn-subtle text-slate-700 dark:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Heart
                    className={`w-3.5 h-3.5 ${
                      showOnlyFavorites ? 'fill-[#EA580C] text-[#EA580C]' : 'text-[#0284C7] dark:text-sky-400'
                    }`}
                  />
                  <span>Solo Favoritos</span>
                </span>
                <span className="font-bold tabular-nums">({favorites.length})</span>
              </button>

              {/* Shipping & Payment Toggles */}
              <div className="space-y-2.5">
                <span className="font-bold block uppercase tracking-wider text-[11px] text-slate-500 dark:text-slate-400">
                  Despacho y Pago
                </span>

                <label className="flex items-center justify-between cursor-pointer hover:bg-sky-50/75 dark:hover:bg-slate-800/60 p-1.5 rounded-xl transition-colors">
                  <span className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200">
                    <span className="inline-flex items-center text-[#EA580C] dark:text-orange-400 font-black italic">
                      <Zap className="w-3.5 h-3.5 fill-[#EA580C] dark:fill-orange-400 text-[#EA580C] dark:text-orange-400" />
                      STOCK CBA
                    </span>
                    <span>Entrega hoy</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={filters.onlyFull}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, onlyFull: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#EA580C] rounded-xs"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer hover:bg-sky-50/75 dark:hover:bg-slate-800/60 p-1.5 rounded-xl transition-colors">
                  <span className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200">
                    <Truck className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400" />
                    <span>Envío gratis</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={filters.onlyFreeShipping}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, onlyFreeShipping: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#0EA5E9] rounded-xs"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer hover:bg-sky-50/75 dark:hover:bg-slate-800/60 p-1.5 rounded-xl transition-colors">
                  <span className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200">
                    <CreditCard className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400" />
                    <span>Cuotas sin interés</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={filters.onlyInstallmentsWithoutInterest}
                    onChange={(e) =>
                      setFilters((f) => ({
                        ...f,
                        onlyInstallmentsWithoutInterest: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#0EA5E9] rounded-xs"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer hover:bg-sky-50/75 dark:hover:bg-slate-800/60 p-1.5 rounded-xl transition-colors">
                  <span className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200">
                    <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    <span>Solo Ofertas Relámpago</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(filters.onlyOffers)}
                    onChange={(e) =>
                      setFilters((f) => ({
                        ...f,
                        onlyOffers: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#EA580C] rounded-xs"
                  />
                </label>
              </div>

              {/* Price Range Slider Filter */}
              <PriceRangeFilter
                minBound={catalogPriceBounds.minBound}
                maxBound={catalogPriceBounds.maxBound}
                step={catalogPriceBounds.step}
                minPrice={filters.minPrice}
                maxPrice={filters.maxPrice}
                onChange={(nextMin, nextMax) =>
                  setFilters((f) => ({
                    ...f,
                    minPrice: nextMin,
                    maxPrice: nextMax,
                  }))
                }
              />

              {/* Wholesale info card */}
              <div className="p-3.5 glass-wholesale-callout rounded-xl space-y-1">
                <span className="font-bold text-[#EA580C] dark:text-orange-400 block text-[11px]">
                  Importación y Venta Mayorista
                </span>
                <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-tight">
                  Descuentos por bulto cerrado y compras comerciales directo desde Córdoba.
                </p>
              </div>
            </aside>

            {/* Products Grid */}
            <div
              className={`${
                isCategoryDetailView && !showMobileFilters
                  ? 'lg:col-span-12'
                  : 'lg:col-span-9'
              } space-y-6`}
            >
              {filteredProducts.length === 0 ? (
                <div
                  key={
                    showOnlyFavorites
                      ? 'empty-favorites-results'
                      : 'empty-catalog-results'
                  }
                  className="glass-sidebar-panel rounded-2xl p-10 sm:p-12 text-center space-y-3"
                >
                    {showOnlyFavorites ? (
                      <>
                        <div className="w-16 h-16 rounded-full bg-orange-50 dark:bg-orange-950/50 flex items-center justify-center mx-auto text-[#EA580C] dark:text-orange-400">
                          <Heart className="w-8 h-8" />
                        </div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                          Todavía no tenés artículos en Mis Favoritos
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                          Tocá el corazón en cualquier producto del catálogo para guardarlo acá y seguir sus ofertas.
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="w-16 h-16 rounded-full bg-sky-50 dark:bg-sky-950/60 flex items-center justify-center mx-auto text-[#0EA5E9]">
                          <ShoppingBag className="w-8 h-8" />
                        </div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                          No encontramos artículos que coincidan con tu búsqueda
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                          {isCategoryDetailView
                            ? `Probá quitando alguno de los filtros aplicados en ${activeCategoryLabel} o explorá todo el catálogo importado.`
                            : 'Probá con otra palabra clave o limpiá los filtros para ver todo nuestro catálogo importado.'}
                        </p>
                      </>
                    )}
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      {isCategoryDetailView && categoryActiveFiltersCount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setFilters((f) => ({
                              ...f,
                              onlyFull: false,
                              onlyFreeShipping: false,
                              onlyInstallmentsWithoutInterest: false,
                              onlyOffers: false,
                              minPrice: null,
                              maxPrice: null,
                              brand: null,
                              subcategory: null,
                            }))
                          }
                          className="px-4 py-2 glass-btn-subtle text-[#0284C7] dark:text-sky-300 text-xs font-semibold rounded-lg cursor-pointer"
                        >
                          Ver todo en {activeCategoryLabel}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setFilters({
                            category: 'all',
                            searchQuery: '',
                            onlyFull: false,
                            onlyFreeShipping: false,
                            onlyInstallmentsWithoutInterest: false,
                            onlyOffers: false,
                            minPrice: null,
                            maxPrice: null,
                            brand: null,
                            subcategory: null,
                            sortBy: 'relevance',
                          });
                          setShowOnlyFavorites(false);
                          setShowMobileFilters(false);
                        }}
                        className="px-5 py-2 glass-btn-primary text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        {showOnlyFavorites ? 'Explorar catálogo' : 'Ver todos los artículos'}
                      </button>
                      </div>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div
                      key={
                        showOnlyFavorites
                          ? 'favorites-results-grid'
                          : 'catalog-results-grid'
                      }
                      className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5 lg:gap-4"
                    >
                      {visibleCatalogProducts.map((product) => (
                        <div
                          key={product.id}
                          className="min-w-0 flex [&>article]:w-full"
                        >
                          <ProductCard
                            product={product}
                            isFavorite={favoritesSet.has(product.id)}
                            onToggleFavorite={handleToggleFavorite}
                            onSelectProduct={handleSelectProductStable}
                            onAddToCart={handleAddOneToCart}
                            onBuyNow={handleBuyNowOne}
                            variant={isCategoryDetailView ? 'category' : 'default'}
                            storeCardBackground={effectiveStoreCardBackground}
                            flashBannerPalette={flashBannerPalette}
                          />
                        </div>
                      ))}
                    </div>

                    {(remainingCatalogCount > 0 ||
                      filteredProducts.length > catalogBatchSize ||
                      hasMoreCloudProducts) && (
                      <div className="glass-catalog-footer rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-3.5 animate-in fade-in duration-200">
                        <div className="w-full sm:w-auto sm:min-w-[230px] space-y-2 text-center sm:text-left">
                          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                            Mostrando{' '}
                            <span className="font-bold text-slate-900 dark:text-white">
                              {visibleCatalogProducts.length}
                            </span>{' '}
                            de{' '}
                            <span className="font-bold text-slate-900 dark:text-white">
                              {filteredProducts.length}
                            </span>{' '}
                            artículos
                          </p>
                          <div className="w-full h-1.5 rounded-full glass-progress-track">
                            <div
                              className="h-full rounded-full glass-progress-fill"
                              style={{
                                transform: `scaleX(${Math.min(
                                  1,
                                  visibleCatalogProducts.length /
                                    Math.max(1, filteredProducts.length)
                                )})`,
                              }}
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 w-full sm:w-auto">
                          {remainingCatalogCount > 0 ? (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  startTransition(() =>
                                    setVisibleCatalogCount((c) => c + catalogBatchSize)
                                  )
                                }
                                className="min-h-[42px] px-5 py-2.5 glass-btn-primary rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer tabular-nums"
                              >
                                <span>
                                  Ver más (
                                  +{Math.min(catalogBatchSize, remainingCatalogCount)})
                                </span>
                                <ChevronDown className="w-4 h-4" />
                              </button>
                              {remainingCatalogCount > catalogBatchSize && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    startTransition(() =>
                                      setVisibleCatalogCount(filteredProducts.length)
                                    )
                                  }
                                  className="min-h-[42px] px-4 py-2.5 glass-btn-subtle text-[#0284C7] dark:text-sky-300 rounded-xl text-xs font-semibold cursor-pointer tabular-nums"
                                >
                                  Ver todos ({filteredProducts.length})
                                </button>
                              )}
                            </>
                          ) : (
                            <>
                              {hasMoreCloudProducts && (
                                <button
                                  type="button"
                                  disabled={isLoadingMoreProducts}
                                  onClick={() => void handleLoadMoreCloudProducts()}
                                  className="min-h-[42px] px-5 py-2.5 glass-btn-primary rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                                >
                                  {isLoadingMoreProducts ? (
                                    <>
                                      <Loader2 className="w-4 h-4 animate-spin" />
                                      <span>Cargando más...</span>
                                    </>
                                  ) : (
                                    <>
                                      <span>Cargar más del catálogo</span>
                                      <ChevronDown className="w-4 h-4" />
                                    </>
                                  )}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => scrollToCatalog()}
                                className="min-h-[40px] px-4 py-2 glass-btn-surface text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400" />
                                <span>Volver arriba</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
            </div>
          </div>
        </div>

        {/* Beneficios del comercio al pie de la categoría */}
        {isCategoryDetailView && activeCategoryObj && (
          <div className="pt-4">
            <Suspense fallback={null}>
              <BenefitsBar />
            </Suspense>
          </div>
        )}
        </div>
        )}
      </main>

      <Footer businessInfo={storeSettings.businessInfo} />

      {/* Modals & Overlays */}
      <Suspense fallback={null}>
      <ProductDetailModal
        product={selectedProduct}
        onClose={handleCloseProductModal}
        isFavorite={selectedProduct ? favoritesSet.has(selectedProduct.id) : false}
        onToggleFavorite={handleToggleFavorite}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
        postalCode={postalCode}
        allProducts={products}
        onSelectProduct={handleSelectProductStable}
        currentUserName={currentUser?.name}
        onOpenLogin={handleOpenLogin}
        onReviewsStatsChange={handleReviewsStatsChange}
        onReviewNotify={showToast}
        storeCardBackground={effectiveStoreCardBackground}
        flashBannerPalette={flashBannerPalette}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={handleCloseCart}
        cart={cart}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveFromCart}
        onCheckout={handleCheckoutFromCart}
        storeSettings={storeSettings}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={handleCloseCheckout}
        items={checkoutItems}
        onOrderCompleted={handleOrderCompleted}
        onPaymentVerified={handleVerifiedOrderPayment}
        postalCode={postalCode}
        currentUser={currentUser}
        onOpenOrderTracker={handleOpenOrderTrackerFromCheckout}
        businessInfo={storeSettings.businessInfo}
        storeSettings={storeSettings}
      />

      <PostalCodeModal
        isOpen={isPostalCodeModalOpen}
        onClose={handleClosePostalCode}
        currentPostalCode={postalCode}
        onSavePostalCode={handleSavePostalCode}
        storeSettings={storeSettings}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        initialMode={authModalMode}
        onClose={handleCloseAuthModal}
        currentUser={currentUser}
        defaultPostalCode={postalCode}
        orders={customerVisibleOrders}
        onOpenAdmin={
          authReady && isCloudAdmin && userRole === 'admin'
            ? handleOpenAdmin
            : undefined
        }
        onLogin={handleLogin}
        onUpdateProfile={handleUpdateUserProfile}
        onLogout={handleLogout}
      />

      <OrdersAndAlertsModal
        isOpen={isOrdersModalOpen}
        onClose={handleCloseOrdersModal}
        orders={customerVisibleOrders}
        highlightedOrderId={highlightedOrderId}
        hasMoreOrders={hasMoreCloudOrders}
        isLoadingMoreOrders={isLoadingMoreOrders}
        onLoadMoreOrders={() => void handleLoadMoreCloudOrders()}
        onCancelOrder={handleCancelCustomerOrder}
        onRemoveOrder={handleRemoveCustomerOrderFromView}
        onPaymentVerified={handleVerifiedOrderPayment}
      />

      <PriceAlertsModal
        isOpen={isPriceAlertsModalOpen}
        onClose={handleClosePriceAlertsModal}
        pushSupported={push.isSupported}
        pushPermission={push.permission}
        pushEnabled={push.isEnabled}
        isSubscribingPush={push.isSubscribing}
        pushError={push.lastError}
        onEnablePush={handleEnablePushNotifications}
        onDisablePush={handleDisablePushNotifications}
        newsletterEmail={currentUser?.email || guestNewsletterEmail}
        newsletterSubscribed={
          currentUser
            ? Boolean(currentUser.emailNotifications?.subscribed)
            : guestNewsletterSubscribed
        }
        isSavingNewsletter={isSavingNewsletter}
        newsletterError={newsletterError}
        onToggleNewsletter={(nextSubscribed, emailOverride) =>
          void handleToggleNewsletter(nextSubscribed, emailOverride)
        }
        notifications={push.notifications}
        onMarkAllRead={push.markAllAsRead}
        onDismissNotification={push.dismissNotification}
        onClearNotifications={push.clearNotifications}
        emailLogs={emailLogs}
        onClearEmailLogs={handleClearEmailLogs}
      />

      <AdminAuthModal
        isOpen={isAdminAuthOpen}
        onClose={handleCloseAdminAuth}
        onUnlockAdmin={handleUnlockAdminFromModal}
      />

      <VisualSearchModal
        isOpen={isVisualSearchOpen}
        products={products}
        onClose={handleCloseVisualSearch}
        onSelectProduct={handleSelectProductStable}
        onApplySearch={handleApplyVisualSearch}
      />

      {isWelcomeAlertsPromptOpen && (
        <WelcomeAlertsPrompt
          isOpen={isWelcomeAlertsPromptOpen}
          defaultEmail={currentUser?.email || ''}
          canAskPush={
            push.isSupported &&
            push.permission === 'default' &&
            !push.isEnabled
          }
          onAccept={handleAcceptWelcomeAlertsPrompt}
          onDismiss={handleDismissWelcomeAlertsPrompt}
        />
      )}

      </Suspense>

      {/* Ergonomic Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        categories={categories}
        products={products}
        selectedCategory={filters.category}
        showOnlyFavorites={showOnlyFavorites}
        isVisualCategoriesActive={showVisualCategoriesView}
        isCartOpen={isCartOpen}
        isOrdersOpen={isOrdersModalOpen}
        cartCount={cartCount}
        ordersCount={customerVisibleOrders.length}
        unreadAlertsCount={push.unreadCount}
        shareUrl={storeSettings.businessInfo?.shareUrl}
        shareTitle={storeSettings.businessInfo?.shareTitle}
        shareText={storeSettings.businessInfo?.shareText}
        onGoHome={handleGoHomeFromNav}
        onOpenVisualCategories={handleOpenVisualCategories}
        onSelectCategory={handleSelectCategoryWithScroll}
        onOpenOrders={handleOpenOrdersFromNav}
        onOpenCart={handleOpenCart}
      />

      <NotificationOverlay
        variant="store"
        onUndoFavorite={handleRestoreFavorite}
      />
    </div>
  );
}
