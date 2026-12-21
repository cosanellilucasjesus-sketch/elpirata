import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  X,
  Heart,
  Star,
  Truck,
  ShieldCheck,
  RotateCcw,
  Check,
  CreditCard,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  MapPin,
  Play,
} from 'lucide-react';
import { Product, ProductCardBackgroundConfig, Question, Review } from '../types';
import { SAMPLE_REVIEWS, SAMPLE_QUESTIONS } from '../data/products';
import { FullscreenGalleryLightbox } from './FullscreenGalleryLightbox';
import { RelatedProducts } from './RelatedProducts';
import { ProductReviewsSection } from './ProductReviewsSection';
import { ProductQuestionsSection } from './ProductQuestionsSection';
import { parseProductVideoSource, ParsedProductVideoSource } from '../utils/video';
import { OptimizedImage } from './OptimizedImage';
import { getShippingLabelStyle, getSolidBadgeStyle } from '../utils/badgeColors';
import type { FlashBannerResolvedPalette } from '../config/productCardCustomization';
import { useFirebase } from './FirebaseProvider';
import {
  FirestorePageMeta,
  createProductQuestionInFirestore,
  deleteProductQuestionFromFirestore,
  deleteProductReviewFromFirestore,
  fetchMoreProductQuestionsFromFirestore,
  fetchMoreProductReviewsFromFirestore,
  subscribeProductQuestions,
  subscribeProductReviews,
  upsertProductReviewInFirestore,
} from '../services/firestoreSync';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  isFavorite: boolean;
  onToggleFavorite: (product: Product) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onBuyNow: (product: Product, quantity: number) => void;
  postalCode: string;
  allProducts?: Product[];
  onSelectProduct?: (product: Product) => void;
  currentUserName?: string;
  onOpenLogin?: () => void;
  onReviewsStatsChange?: (
    productId: string,
    rating: number,
    reviewCount: number
  ) => void;
  onReviewNotify?: (message: string) => void;
  storeCardBackground?: ProductCardBackgroundConfig;
  flashBannerPalette?: FlashBannerResolvedPalette;
}

const getDefaultQuestions = (productId: string): Question[] =>
  SAMPLE_QUESTIONS[productId] || [
    {
      id: `q-default-1-${productId}`,
      productId,
      question: '¿Tenés stock disponible para envío inmediato?',
      answer:
        '¡Hola! Sí, contamos con stock disponible para despacho inmediato desde Córdoba. ¡Esperamos tu compra!',
      date: 'Hace 1 día',
      answerDate: 'Hace 1 día',
    },
    {
      id: `q-default-2-${productId}`,
      productId,
      question: '¿Hacen factura A?',
      answer:
        '¡Hola! Sí, emitimos factura A y B de manera automática con los datos cargados en tu cuenta.',
      date: 'Hace 3 días',
      answerDate: 'Hace 3 días',
    },
  ];

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  isFavorite,
  onToggleFavorite,
  onAddToCart,
  onBuyNow,
  postalCode,
  allProducts = [],
  onSelectProduct,
  currentUserName,
  onOpenLogin,
  onReviewsStatsChange,
  onReviewNotify,
  storeCardBackground,
  flashBannerPalette,
}) => {
  const { firebaseUser } = useFirebase();
  const [selectedQuantity, setSelectedQuantity] = useState(1);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [cloudQuestions, setCloudQuestions] = useState<Question[]>([]);
  const [extraCloudQuestions, setExtraCloudQuestions] = useState<Question[]>([]);
  const [hasMoreCloudQuestions, setHasMoreCloudQuestions] = useState(false);
  const [isLoadingMoreQuestions, setIsLoadingMoreQuestions] = useState(false);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [questionsLoadError, setQuestionsLoadError] = useState<string | null>(null);
  const [showPaymentMethods, setShowPaymentMethods] = useState(false);
  const [showSellerDetails, setShowSellerDetails] = useState(false);
  const [cloudReviews, setCloudReviews] = useState<Review[]>([]);
  const [extraCloudReviews, setExtraCloudReviews] = useState<Review[]>([]);
  const [hasMoreCloudReviews, setHasMoreCloudReviews] = useState(false);
  const [isLoadingMoreReviews, setIsLoadingMoreReviews] = useState(false);
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);
  const [reviewsLoadError, setReviewsLoadError] = useState<string | null>(null);

  const carouselTrackRef = useRef<HTMLDivElement>(null);
  const modalBodyRef = useRef<HTMLDivElement>(null);
  const productVideoRef = useRef<HTMLVideoElement | null>(null);
  const reviewsSectionRef = useRef<HTMLDivElement | null>(null);
  const questionsSectionRef = useRef<HTMLDivElement | null>(null);
  const reviewsMetaRef = useRef<FirestorePageMeta | null>(null);
  const questionsMetaRef = useRef<FirestorePageMeta | null>(null);
  const extraCloudReviewsCountRef = useRef(0);
  const extraCloudQuestionsCountRef = useRef(0);
  const activeProductIdRef = useRef<string | null>(null);
  const isModalMountedRef = useRef(true);

  extraCloudReviewsCountRef.current = extraCloudReviews.length;
  extraCloudQuestionsCountRef.current = extraCloudQuestions.length;

  useEffect(() => {
    isModalMountedRef.current = true;
    return () => {
      isModalMountedRef.current = false;
    };
  }, []);

  const imagesList = useMemo(() => {
    if (!product) return [];
    const merged = [product.image, ...(product.additionalImages || [])].filter(
      (src): src is string => Boolean(src && src.trim())
    );
    return Array.from(new Set(merged));
  }, [product]);

  const [useRawProductVideo, setUseRawProductVideo] = useState(false);

  useEffect(() => {
    setUseRawProductVideo(false);
  }, [product?.id, product?.videoUrl]);

  const parsedVideo = useMemo(
    () => parseProductVideoSource(product?.videoUrl),
    [product?.videoUrl]
  );

  const mediaItems = useMemo<
    Array<
      | { kind: 'image'; src: string }
      | { kind: 'video'; source: NonNullable<ParsedProductVideoSource> }
    >
  >(() => {
    const items: Array<
      | { kind: 'image'; src: string }
      | { kind: 'video'; source: NonNullable<ParsedProductVideoSource> }
    > = imagesList.map((src) => ({ kind: 'image', src }));
    if (parsedVideo) {
      items.push({ kind: 'video', source: parsedVideo });
    }
    return items;
  }, [imagesList, parsedVideo]);

  const goToSlide = useCallback(
    (index: number, smooth = true) => {
      if (mediaItems.length === 0) return;
      const clamped = Math.max(0, Math.min(index, mediaItems.length - 1));
      setActiveImageIndex(clamped);

      if (mediaItems[clamped]?.kind !== 'video') {
        productVideoRef.current?.pause();
      }

      const track = carouselTrackRef.current;
      if (track) {
        track.scrollTo({
          left: clamped * track.clientWidth,
          behavior: smooth ? 'smooth' : 'auto',
        });
      }
    },
    [mediaItems]
  );

  useEffect(() => {
    if (product) {
      setSelectedQuantity(1);
      setActiveImageIndex(0);
      setIsLightboxOpen(false);
      setShowPaymentMethods(false);
      setShowSellerDetails(false);
      productVideoRef.current?.pause();
      if (carouselTrackRef.current) {
        carouselTrackRef.current.scrollTo({ left: 0, behavior: 'auto' });
      }
      if (modalBodyRef.current) {
        modalBodyRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }, [product]);

  useEffect(() => {
    activeProductIdRef.current = product?.id ?? null;
    reviewsMetaRef.current = null;
    questionsMetaRef.current = null;
    setExtraCloudReviews([]);
    setHasMoreCloudReviews(false);
    setIsLoadingMoreReviews(false);
    setExtraCloudQuestions([]);
    setHasMoreCloudQuestions(false);
    setIsLoadingMoreQuestions(false);

    if (!product?.id) {
      setCloudReviews([]);
      setIsLoadingReviews(false);
      setReviewsLoadError(null);
      setCloudQuestions([]);
      setIsLoadingQuestions(false);
      setQuestionsLoadError(null);
      return;
    }
    setCloudReviews([]);
    setIsLoadingReviews(true);
    setReviewsLoadError(null);
    setCloudQuestions([]);
    setIsLoadingQuestions(true);
    setQuestionsLoadError(null);

    const unsubReviews = subscribeProductReviews(
      product.id,
      (list) => {
        setCloudReviews(list);
        setIsLoadingReviews(false);
        setReviewsLoadError(null);
      },
      () => {
        setIsLoadingReviews(false);
        setReviewsLoadError('No pudimos cargar las reseñas en línea en este momento.');
      },
      (meta) => {
        if (!reviewsMetaRef.current || extraCloudReviewsCountRef.current === 0) {
          reviewsMetaRef.current = meta;
          setHasMoreCloudReviews(meta.hasMore);
        }
      }
    );

    const unsubQuestions = subscribeProductQuestions(
      product.id,
      (list) => {
        setCloudQuestions(list);
        setIsLoadingQuestions(false);
        setQuestionsLoadError(null);
      },
      () => {
        setIsLoadingQuestions(false);
        setQuestionsLoadError('No pudimos cargar las preguntas en línea en este momento.');
      },
      (meta) => {
        if (!questionsMetaRef.current || extraCloudQuestionsCountRef.current === 0) {
          questionsMetaRef.current = meta;
          setHasMoreCloudQuestions(meta.hasMore);
        }
      }
    );

    return () => {
      unsubReviews();
      unsubQuestions();
    };
  }, [product?.id]);

  useEffect(() => {
    if (!product || mediaItems.length <= 1 || isLightboxOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToSlide(activeImageIndex > 0 ? activeImageIndex - 1 : mediaItems.length - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToSlide(activeImageIndex < mediaItems.length - 1 ? activeImageIndex + 1 : 0);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product, mediaItems.length, activeImageIndex, isLightboxOpen, goToSlide]);

  if (!product) return null;

  const mergedCloudQuestions: Question[] = (() => {
    if (extraCloudQuestions.length === 0) return cloudQuestions;
    const seen = new Set<string>();
    const out: Question[] = [];
    for (const q of cloudQuestions) {
      if (!seen.has(q.id)) {
        seen.add(q.id);
        out.push(q);
      }
    }
    for (const q of extraCloudQuestions) {
      if (!seen.has(q.id)) {
        seen.add(q.id);
        out.push(q);
      }
    }
    return out;
  })();

  const sampleQuestions: Question[] = getDefaultQuestions(product.id);
  const combinedQuestions: Question[] = (() => {
    const seen = new Set<string>();
    const merged: Question[] = [];
    for (const q of mergedCloudQuestions) {
      if (!seen.has(q.id)) {
        seen.add(q.id);
        merged.push(q);
      }
    }
    for (const q of sampleQuestions) {
      if (!seen.has(q.id)) {
        seen.add(q.id);
        merged.push(q);
      }
    }
    return merged;
  })();

  const mergedCloudReviews: Review[] = (() => {
    if (extraCloudReviews.length === 0) return cloudReviews;
    const seen = new Set<string>();
    const out: Review[] = [];
    for (const r of cloudReviews) {
      if (!seen.has(r.id)) {
        seen.add(r.id);
        out.push(r);
      }
    }
    for (const r of extraCloudReviews) {
      if (!seen.has(r.id)) {
        seen.add(r.id);
        out.push(r);
      }
    }
    return out;
  })();

  const sampleReviews: Review[] = SAMPLE_REVIEWS[product.id] || [];
  const combinedReviews: Review[] = (() => {
    const seen = new Set<string>();
    const merged: Review[] = [];
    for (const r of mergedCloudReviews) {
      if (!seen.has(r.id)) {
        seen.add(r.id);
        merged.push(r);
      }
    }
    for (const r of sampleReviews) {
      if (!seen.has(r.id)) {
        seen.add(r.id);
        merged.push(r);
      }
    }
    return merged;
  })();

  const handleLoadMoreCloudReviews = async () => {
    const targetProductId = product.id;
    const cursor = reviewsMetaRef.current?.lastDoc;
    if (!cursor || isLoadingMoreReviews) return;
    setIsLoadingMoreReviews(true);
    try {
      const res = await fetchMoreProductReviewsFromFirestore(targetProductId, cursor);
      if (!isModalMountedRef.current || activeProductIdRef.current !== targetProductId) {
        return;
      }
      reviewsMetaRef.current = res.meta;
      setHasMoreCloudReviews(res.meta.hasMore);
      if (res.reviews.length > 0) {
        setExtraCloudReviews((prev) => {
          const seen = new Set(prev.map((r) => r.id));
          return [...prev, ...res.reviews.filter((r) => !seen.has(r.id))];
        });
      }
    } catch {
      if (isModalMountedRef.current && activeProductIdRef.current === targetProductId) {
        setReviewsLoadError('No pudimos cargar más opiniones en este momento.');
      }
    } finally {
      if (isModalMountedRef.current && activeProductIdRef.current === targetProductId) {
        setIsLoadingMoreReviews(false);
      }
    }
  };

  const handleLoadMoreCloudQuestions = async () => {
    const targetProductId = product.id;
    const cursor = questionsMetaRef.current?.lastDoc;
    if (!cursor || isLoadingMoreQuestions) return;
    setIsLoadingMoreQuestions(true);
    try {
      const res = await fetchMoreProductQuestionsFromFirestore(targetProductId, cursor);
      if (!isModalMountedRef.current || activeProductIdRef.current !== targetProductId) {
        return;
      }
      questionsMetaRef.current = res.meta;
      setHasMoreCloudQuestions(res.meta.hasMore);
      if (res.questions.length > 0) {
        setExtraCloudQuestions((prev) => {
          const seen = new Set(prev.map((q) => q.id));
          return [...prev, ...res.questions.filter((q) => !seen.has(q.id))];
        });
      }
    } catch {
      if (isModalMountedRef.current && activeProductIdRef.current === targetProductId) {
        setQuestionsLoadError('No pudimos cargar más consultas en este momento.');
      }
    } finally {
      if (isModalMountedRef.current && activeProductIdRef.current === targetProductId) {
        setIsLoadingMoreQuestions(false);
      }
    }
  };

  const userReview: Review | null = firebaseUser
    ? mergedCloudReviews.find(
        (r) => r.userId === firebaseUser.uid || r.id === firebaseUser.uid
      ) || null
    : null;

  const displayRating: number =
    cloudReviews.length > 0 && combinedReviews.length > 0
      ? Math.round(
          (combinedReviews.reduce((acc, r) => acc + r.rating, 0) /
            combinedReviews.length) *
            10
        ) / 10
      : product.rating;

  const displayReviewCount: number =
    cloudReviews.length > 0
      ? combinedReviews.length
      : Math.max(product.reviewCount, sampleReviews.length);

  const userDisplayName = (
    currentUserName ||
    firebaseUser?.displayName ||
    firebaseUser?.email?.split('@')[0] ||
    'Cliente El Pirata'
  ).trim();

  const formattedPrice = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(product.price);

  const formattedOriginalPrice = product.originalPrice
    ? new Intl.NumberFormat('es-AR', {
        style: 'currency',
        currency: 'ARS',
        maximumFractionDigits: 0,
      }).format(product.originalPrice)
    : null;

  const formattedInstallment = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(product.installments.amount);

  const discountPercent = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const handleAskQuestion = async (payload: {
    question: string;
    notifyByEmail: boolean;
  }) => {
    if (!firebaseUser) {
      throw new Error('Debés iniciar sesión para hacer una consulta.');
    }
    const created = await createProductQuestionInFirestore({
      productId: product.id,
      productTitle: product.title,
      userId: firebaseUser.uid,
      askerName: userDisplayName,
      question: payload.question,
      notifyByEmail: payload.notifyByEmail,
    });
    setCloudQuestions((prev) =>
      prev.some((q) => q.id === created.id) ? prev : [created, ...prev]
    );
    onReviewNotify?.('Tu consulta fue enviada al vendedor');
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!firebaseUser) return;
    await deleteProductQuestionFromFirestore(questionId);
    setCloudQuestions((prev) => prev.filter((q) => q.id !== questionId));
    onReviewNotify?.('Tu pregunta fue eliminada');
  };

  const handleSubmitReview = async (payload: {
    rating: number;
    title: string;
    comment: string;
  }) => {
    if (!firebaseUser) {
      throw new Error('Debés iniciar sesión para publicar una reseña.');
    }
    const isUpdate = Boolean(userReview);
    await upsertProductReviewInFirestore({
      productId: product.id,
      userId: firebaseUser.uid,
      author: userDisplayName,
      rating: payload.rating,
      title: payload.title,
      comment: payload.comment,
    });

    const nextCloudList: Review[] = isUpdate
      ? cloudReviews.map((r) =>
          r.userId === firebaseUser.uid || r.id === firebaseUser.uid
            ? { ...r, rating: payload.rating, title: payload.title, comment: payload.comment }
            : r
        )
      : [
          {
            id: firebaseUser.uid,
            productId: product.id,
            userId: firebaseUser.uid,
            author: userDisplayName,
            rating: payload.rating,
            date: 'Recién',
            title: payload.title,
            comment: payload.comment,
            helpfulCount: 0,
          },
          ...cloudReviews,
        ];
    const nextCombined = [...nextCloudList, ...sampleReviews];
    const nextAvg =
      nextCombined.length > 0
        ? Math.round(
            (nextCombined.reduce((acc, r) => acc + r.rating, 0) / nextCombined.length) *
              10
          ) / 10
        : product.rating;
    onReviewsStatsChange?.(product.id, nextAvg, nextCombined.length);
    onReviewNotify?.(
      isUpdate
        ? 'Tu reseña se actualizó correctamente'
        : '¡Gracias por publicar tu reseña!'
    );
  };

  const handleDeleteReview = async () => {
    if (!firebaseUser) return;
    await deleteProductReviewFromFirestore(product.id, firebaseUser.uid);

    const remainingCloud = cloudReviews.filter(
      (r) => r.userId !== firebaseUser.uid && r.id !== firebaseUser.uid
    );
    const nextCombined = [...remainingCloud, ...sampleReviews];
    const nextAvg =
      nextCombined.length > 0
        ? Math.round(
            (nextCombined.reduce((acc, r) => acc + r.rating, 0) / nextCombined.length) *
              10
          ) / 10
        : product.rating;
    onReviewsStatsChange?.(product.id, nextAvg, nextCombined.length);
    onReviewNotify?.('Tu reseña fue eliminada');
  };

  const handleCarouselScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (!el.clientWidth) return;
    const nextIndex = Math.round(el.scrollLeft / el.clientWidth);
    if (
      nextIndex >= 0 &&
      nextIndex < mediaItems.length &&
      nextIndex !== activeImageIndex
    ) {
      if (mediaItems[nextIndex]?.kind !== 'video') {
        productVideoRef.current?.pause();
      }
      setActiveImageIndex(nextIndex);
    }
  };

  const maxSelectQty = Math.max(1, Math.min(product.stock, 20));
  const outOfStock = product.stock <= 0;
  const hasMultipleMedia = mediaItems.length > 1;
  const isOnVideoSlide = mediaItems[activeImageIndex]?.kind === 'video';

  const purchaseModuleCard = (
    <div className="glass-card-frame border border-sky-100/90 dark:border-white/12 rounded-2xl p-5 bg-white/80 dark:bg-slate-900/75 space-y-4">
      {/* Condition & Sold quantity */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>{product.condition} | +{product.soldQuantity} vendidos</span>
        <button
          type="button"
          onClick={() => onToggleFavorite(product)}
          className="glass-btn-icon min-w-[42px] min-h-[42px] rounded-full flex items-center justify-center text-slate-500 dark:text-slate-300 hover:text-[#EA580C] cursor-pointer"
          title={isFavorite ? 'En tus favoritos' : 'Agregar a favoritos'}
          aria-label={isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}
        >
          <Heart className={`w-5 h-5 ${isFavorite ? 'text-[#EA580C] fill-[#EA580C]' : ''}`} />
        </button>
      </div>

      {/* Product Title */}
      <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 leading-snug">
        {product.title}
      </h2>

      {/* Rating & Q&A jump links */}
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
        <button
          type="button"
          onClick={() =>
            reviewsSectionRef.current?.scrollIntoView({
              behavior: 'smooth',
              block: 'start',
            })
          }
          className="flex items-center gap-2 hover:underline cursor-pointer"
        >
          <div className="flex text-[#0EA5E9]">
            {[1, 2, 3, 4, 5].map((starNum) => (
              <Star
                key={starNum}
                className={`w-3.5 h-3.5 ${
                  starNum <= Math.round(displayRating)
                    ? 'fill-current text-[#0EA5E9]'
                    : 'text-slate-300 dark:text-slate-600'
                }`}
              />
            ))}
          </div>
          <span className="text-[#0EA5E9] font-medium tabular-nums">
            {displayRating.toFixed(1)} ({displayReviewCount}{' '}
            {displayReviewCount === 1 ? 'opinión' : 'opiniones'})
          </span>
        </button>
        <span className="text-slate-300 dark:text-slate-700">·</span>
        <button
          type="button"
          onClick={() =>
            questionsSectionRef.current?.scrollIntoView({
              behavior: 'smooth',
              block: 'start',
            })
          }
          className="text-slate-600 dark:text-slate-300 hover:text-[#0EA5E9] dark:hover:text-[#0EA5E9] hover:underline font-medium tabular-nums cursor-pointer"
        >
          {combinedQuestions.length}{' '}
          {combinedQuestions.length === 1 ? 'pregunta' : 'preguntas'}
        </button>
      </div>

      {/* Price block */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
        {formattedOriginalPrice && (
          <div className="flex items-center gap-2 text-slate-400 dark:text-slate-500 text-sm line-through tabular-nums">
            {formattedOriginalPrice}
          </div>
        )}

        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {formattedPrice}
          </span>
          {discountPercent > 0 && (() => {
            const customOfferStyle = getSolidBadgeStyle(product.offerBadgeColor);
            return customOfferStyle ? (
              <span
                style={customOfferStyle}
                className="glass-badge-custom inline-flex items-center px-2 py-0.5 rounded-md border text-xs font-extrabold tabular-nums"
              >
                {discountPercent}% OFF
              </span>
            ) : (
              <span className="glass-badge-amber inline-flex items-center px-2 py-0.5 rounded-md text-xs font-extrabold tabular-nums">
                {discountPercent}% OFF
              </span>
            );
          })()}
        </div>

        <p className="text-sm text-[#EA580C] dark:text-orange-400 font-medium">
          en {product.installments.quantity}x {formattedInstallment}{' '}
          {!product.installments.hasInterest && 'sin interés'}
        </p>

        {product.wholesaleNote && (
          <p className="glass-badge-sky text-xs font-bold px-3 py-1.5 rounded-xl mt-1">
            {product.wholesaleNote}
          </p>
        )}

        <button
          type="button"
          onClick={() => setShowPaymentMethods((prev) => !prev)}
          className="min-h-[36px] inline-flex items-center gap-1 text-xs text-[#0EA5E9] hover:underline font-semibold pt-1 cursor-pointer"
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>{showPaymentMethods ? 'Ocultar medios de pago' : 'Ver los medios de pago'}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${
              showPaymentMethods ? 'rotate-180' : ''
            }`}
          />
        </button>

        {showPaymentMethods && (
          <div className="mt-2 p-3 glass-card-frame bg-white/75 dark:bg-slate-800/60 border border-sky-100/80 dark:border-white/10 rounded-xl space-y-1.5 text-xs text-slate-700 dark:text-slate-300 animate-in fade-in">
            <p className="font-bold text-slate-900 dark:text-slate-100">Medios aceptados en El Pirata CBA:</p>
            <p>• Tarjetas de crédito (Visa, Mastercard, Amex, Cabal) hasta {product.installments.quantity} cuotas sin interés.</p>
            <p>• Mercado Pago, dinero en cuenta y tarjetas de débito con acreditación al instante.</p>
            <p>• Transferencia bancaria / Efectivo en sucursal Córdoba (Factura A o B).</p>
          </div>
        )}
      </div>

      {/* Shipping & Delivery Box */}
      {(() => {
        const customShipping = product.freeShipping
          ? getShippingLabelStyle(product.freeShippingBadgeColor)
          : { style: undefined, isLightPill: false };
        const shippingTextColorStyle =
          customShipping.style && !customShipping.isLightPill
            ? customShipping.style
            : undefined;
        return (
          <div className="glass-card-frame bg-sky-50/65 dark:bg-sky-950/35 border border-sky-200/75 dark:border-sky-800/50 rounded-xl p-3.5 space-y-2">
            <div className="flex items-start gap-2.5">
              <Truck
                style={shippingTextColorStyle}
                className={`w-4 h-4 mt-0.5 shrink-0 ${
                  shippingTextColorStyle ? '' : 'text-[#0284C7] dark:text-sky-400'
                }`}
              />
              <div className="text-xs">
                <p className="font-semibold flex items-center gap-1.5 flex-wrap">
                  <span
                    style={customShipping.style}
                    className={
                      customShipping.isLightPill
                        ? 'glass-badge-custom px-2 py-0.5 rounded-md border leading-none'
                        : customShipping.style
                          ? 'glass-badge-neutral px-2 py-0.5 rounded-md leading-none'
                          : product.freeShipping
                            ? 'glass-badge-sky px-2 py-0.5 rounded-md leading-none font-bold'
                            : 'glass-badge-neutral px-2 py-0.5 rounded-md leading-none font-bold text-[#0284C7] dark:text-sky-300'
                    }
                  >
                    {product.freeShipping ? 'Envío gratis a domicilio' : 'Envío rápido asegurado'}
                  </span>
                  {product.isFull && (
                    <span className="glass-badge-orange px-2 py-0.5 rounded-md italic font-black text-[10px] leading-none">
                      ⚡ STOCK CBA
                    </span>
                  )}
                </p>
                <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                  {product.shippingEstimation}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Destino seleccionado: Código Postal {postalCode}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 pt-1 border-t border-sky-200/60 dark:border-sky-900/60">
              <RotateCcw className="w-4 h-4 text-[#EA580C] dark:text-orange-400 mt-0.5 shrink-0" />
              <div className="text-xs text-slate-700 dark:text-slate-300">
                <span className="font-semibold text-slate-900 dark:text-slate-100">Devolución gratis.</span> Tenés 30 días desde que lo recibís.
              </div>
            </div>
          </div>
        );
      })()}

      {/* Stock Selector */}
      <div className="space-y-2 pt-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-900 dark:text-slate-100">Stock disponible:</span>
          <span className={outOfStock ? 'text-red-600 dark:text-red-400 font-bold' : 'text-slate-500 dark:text-slate-400'}>
            {outOfStock ? 'Sin stock momentáneo' : `${product.stock} unidades`}
          </span>
        </div>

        {!outOfStock && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-700 dark:text-slate-300 font-medium">Cantidad:</span>
            <select
              value={selectedQuantity}
              onChange={(e) => setSelectedQuantity(Number(e.target.value))}
              className="min-h-[40px] px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xs text-base sm:text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
            >
              {[...Array(maxSelectQty)].map((_, idx) => (
                <option key={idx + 1} value={idx + 1}>
                  {idx + 1} {idx === 0 ? 'unidad' : 'unidades'}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Call To Action Buttons */}
      <div className="space-y-2.5 pt-3">
        <button
          type="button"
          disabled={outOfStock}
          onClick={() => {
            onBuyNow(product, selectedQuantity);
            onClose();
          }}
          className="glass-btn-primary w-full min-h-[48px] py-3 disabled:opacity-50 disabled:pointer-events-none text-white text-sm font-bold rounded-xl active:scale-[0.98] cursor-pointer"
        >
          {outOfStock ? 'Sin stock' : 'Comprar ahora'}
        </button>

        <button
          type="button"
          disabled={outOfStock}
          onClick={() => {
            onAddToCart(product, selectedQuantity);
            onClose();
          }}
          className="glass-btn-subtle w-full min-h-[48px] py-3 disabled:opacity-50 disabled:pointer-events-none text-[#0284C7] dark:text-sky-300 text-sm font-bold rounded-xl cursor-pointer"
        >
          Agregar al carrito
        </button>
      </div>

      {/* Buyer Protection Guarantee */}
      <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
        <ShieldCheck className="w-4 h-4 text-[#0EA5E9] shrink-0" />
        <span>
          <strong className="text-slate-900 dark:text-slate-100">Compra Protegida:</strong> recibí el producto que esperabas o te devolvemos tu dinero.
        </span>
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto glass-modal-backdrop flex justify-center items-end sm:items-start p-0 sm:p-4 md:p-6 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative glass-modal-shell w-full sm:max-w-6xl rounded-t-3xl sm:rounded-2xl my-0 sm:my-4 overflow-hidden max-h-[94dvh] sm:max-h-none flex flex-col animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Close & Breadcrumb */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 glass-modal-header shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-hidden">
            <span className="font-medium text-slate-700 dark:text-slate-200">Inicio</span>
            <span>/</span>
            <span className="shrink-0">{product.categoryLabel}</span>
            <span>/</span>
            <span className="truncate max-w-[140px] sm:max-w-xs">{product.title}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="glass-btn-icon min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-600 dark:text-slate-300 rounded-full shrink-0 cursor-pointer"
            title="Cerrar detalle"
            aria-label="Cerrar detalle"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* PDP Main Content Grid */}
        <div
          ref={modalBodyRef}
          className="p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6 lg:p-8 overflow-y-auto"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Column: Gallery & Descriptions (Col span 7) */}
            <div className="lg:col-span-7 space-y-8">
              {/* Swipeable Image & Video Gallery Carousel */}
              <div className="flex flex-col-reverse sm:flex-row gap-3 sm:gap-4 items-stretch sm:items-start">
                {hasMultipleMedia && (
                  <div
                    aria-label="Miniaturas de fotos y video del producto"
                    className="flex sm:flex-col gap-2 shrink-0 overflow-x-auto sm:overflow-y-auto sm:max-h-[380px] pb-1 sm:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  >
                    {mediaItems.map((media, idx) => {
                      const isActive = idx === activeImageIndex;
                      if (media.kind === 'video') {
                        return (
                          <button
                            key={`video-thumb-${idx}`}
                            type="button"
                            onClick={() => goToSlide(idx)}
                            aria-label="Ver video del producto"
                            aria-current={isActive ? 'true' : 'false'}
                            className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl border-2 overflow-hidden transition-all shrink-0 bg-slate-900 cursor-pointer flex items-center justify-center ${
                              isActive
                                ? 'border-[#4BA2B6] ring-2 ring-[#EA580C]/25'
                                : 'border-slate-300 hover:border-slate-500 opacity-85 hover:opacity-100'
                            }`}
                          >
                            <OptimizedImage
                              src={product.image}
                              alt={`${product.title} - video`}
                              imageVariant="thumb"
                              width={64}
                              height={64}
                              className="w-full h-full object-cover opacity-45"
                            />
                            <span className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 text-white">
                              <Play className="w-4 h-4 fill-white" />
                              <span className="text-[9px] font-bold uppercase tracking-wide">
                                Video
                              </span>
                            </span>
                          </button>
                        );
                      }
                      return (
                        <button
                          key={`${media.src}-${idx}`}
                          type="button"
                          onClick={() => goToSlide(idx)}
                          aria-label={`Ver foto ${idx + 1} de ${imagesList.length}`}
                          aria-current={isActive ? 'true' : 'false'}
                          className={`w-14 h-14 sm:w-16 sm:h-16 rounded-xl border-2 p-1 overflow-hidden transition-all shrink-0 bg-white/95 dark:bg-slate-800/80 cursor-pointer ${
                            isActive
                              ? 'border-[#4BA2B6] ring-2 ring-[#0EA5E9]/25 shadow-xs'
                              : 'border-slate-200/90 dark:border-white/10 hover:border-slate-400 opacity-75 hover:opacity-100'
                          }`}
                        >
                          <OptimizedImage
                            src={media.src}
                            alt={`${product.title} - vista ${idx + 1}`}
                            imageVariant="thumb"
                            width={64}
                            height={64}
                            className="w-full h-full object-contain"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Main Swipeable Horizontal Carousel Viewport */}
                <div className="flex-1 min-w-0 space-y-2.5">
                  <div className="aspect-4/3 w-full bg-white/95 dark:bg-slate-950/60 border border-sky-100/80 dark:border-white/10 rounded-2xl shadow-xs relative group overflow-hidden">
                    <div
                      ref={carouselTrackRef}
                      onScroll={handleCarouselScroll}
                      role="region"
                      aria-roledescription="carrusel"
                      aria-label="Galería de fotos y video del producto"
                      className="w-full h-full flex overflow-x-auto overflow-y-hidden snap-x snap-mandatory scroll-smooth [touch-action:pan-x_pan-y] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    >
                      {mediaItems.map((media, idx) =>
                        media.kind === 'video' ? (
                          <div
                            key={`video-slide-${idx}`}
                            className="w-full h-full shrink-0 snap-center flex items-center justify-center bg-slate-950 p-1 sm:p-2"
                          >
                            {media.source.type === 'iframe' ? (
                              <iframe
                                src={media.source.src}
                                title={`Video de ${product.title}`}
                                className="w-full h-full rounded-xs bg-black"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                              />
                            ) : (
                              (() => {
                                const rawProductVideo = (product?.videoUrl || '').trim();
                                const activeProductVideoSrc =
                                  useRawProductVideo &&
                                  rawProductVideo &&
                                  !/player\.cloudinary\.com\/embed/i.test(rawProductVideo)
                                    ? rawProductVideo
                                    : media.source.src;
                                return (
                                  <video
                                    key={activeProductVideoSrc}
                                    ref={productVideoRef}
                                    src={activeProductVideoSrc}
                                    poster={product.image}
                                    controls
                                    playsInline
                                    preload="metadata"
                                    onError={() => {
                                      if (
                                        !useRawProductVideo &&
                                        rawProductVideo &&
                                        rawProductVideo !== media.source.src &&
                                        !/player\.cloudinary\.com\/embed/i.test(rawProductVideo)
                                      ) {
                                        setUseRawProductVideo(true);
                                      }
                                    }}
                                    className="w-full h-full max-h-[360px] object-contain bg-black rounded-xs"
                                  />
                                );
                              })()
                            )}
                          </div>
                        ) : (
                          <div
                            key={`${media.src}-slide-${idx}`}
                            className="w-full h-full shrink-0 snap-center flex items-center justify-center p-3 sm:p-5 select-none"
                          >
                            <OptimizedImage
                              src={media.src}
                              alt={`${product.title} - foto ${idx + 1}`}
                              priority={idx === 0}
                              onClick={() => setIsLightboxOpen(true)}
                              className="max-h-[360px] w-full h-full object-contain cursor-zoom-in transition-transform duration-300 sm:group-hover:scale-[1.03]"
                              draggable={false}
                            />
                          </div>
                        )
                      )}
                    </div>

                    {/* Best seller tag */}
                    {product.isBestSeller && !isOnVideoSlide && (
                      <span className="absolute top-3 left-3 glass-badge-orange text-[11px] font-bold px-2.5 py-1 rounded-md tracking-wider uppercase leading-none pointer-events-none">
                        MÁS VENDIDO
                      </span>
                    )}

                    {/* Top-right Counter & Fullscreen Zoom Trigger */}
                    <div className="absolute top-3 right-3 flex items-center gap-1.5">
                      {hasMultipleMedia && (
                        <span className="px-2.5 py-1 bg-slate-900/60 backdrop-blur-md border border-white/25 text-white text-[11px] font-semibold rounded-full tabular-nums shadow-xs pointer-events-none">
                          {activeImageIndex + 1} / {mediaItems.length}
                        </span>
                      )}
                      {!isOnVideoSlide && (
                        <button
                          type="button"
                          onClick={() => setIsLightboxOpen(true)}
                          aria-label="Ampliar imagen"
                          title="Ampliar imagen"
                          className="glass-btn-icon w-8 h-8 rounded-lg text-slate-700 flex items-center justify-center cursor-pointer"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Prev / Next Carousel Buttons */}
                    {hasMultipleMedia && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            goToSlide(
                              activeImageIndex > 0
                                ? activeImageIndex - 1
                                : mediaItems.length - 1
                            )
                          }
                          aria-label="Elemento anterior"
                          className="glass-btn-icon absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full text-slate-800 flex items-center justify-center sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 cursor-pointer"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            goToSlide(
                              activeImageIndex < mediaItems.length - 1
                                ? activeImageIndex + 1
                                : 0
                            )
                          }
                          aria-label="Siguiente elemento"
                          className="glass-btn-icon absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full text-slate-800 flex items-center justify-center sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 cursor-pointer"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </>
                    )}
                  </div>

                  {/* Pagination Dots */}
                  {hasMultipleMedia && (
                    <div className="flex items-center justify-center gap-2 pt-0.5">
                      {mediaItems.map((media, idx) => {
                        const isActive = idx === activeImageIndex;
                        return (
                          <button
                            key={`dot-${idx}`}
                            type="button"
                            onClick={() => goToSlide(idx)}
                            aria-label={
                              media.kind === 'video'
                                ? 'Ir al video del producto'
                                : `Ir a foto ${idx + 1}`
                            }
                            className={`h-2 rounded-full transition-all cursor-pointer ${
                              isActive
                                ? media.kind === 'video'
                                  ? 'w-6 bg-transparent border border-[#4BA2B6]'
                                  : 'w-6 bg-transparent border border-[#4BA2B6]'
                                : 'w-2 bg-slate-300 dark:bg-slate-600 hover:bg-slate-400'
                            }`}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Mobile Full Purchase Module directly below images */}
              <div className="lg:hidden">
                {purchaseModuleCard}
              </div>

              {/* Product Full Description */}
              <div className="glass-card-frame border border-sky-100/90 dark:border-white/12 rounded-2xl p-4 sm:p-5 bg-white/80 dark:bg-slate-900/75 space-y-2">
                <h4 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                  Descripción
                </h4>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {product.description}
                </p>
              </div>

              {/* Characteristics & Technical Specifications */}
              <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                <h4 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Características principales
                </h4>

                <div className="glass-card-frame border border-sky-100/80 dark:border-white/10 bg-white/75 dark:bg-slate-900/70 rounded-xl overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {product.specs.map((spec, i) => (
                        <tr
                          key={i}
                          className={
                            i % 2 === 0
                              ? 'bg-slate-50 dark:bg-slate-800/60'
                              : 'bg-white dark:bg-slate-900'
                          }
                        >
                          <td className="py-2.5 px-4 font-semibold text-slate-700 dark:text-slate-300 w-1/3">
                            {spec.name}
                          </td>
                          <td className="py-2.5 px-4 text-slate-900 dark:text-slate-100">
                            {spec.value}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Interactive Marketplace Q&A Section */}
              <div ref={questionsSectionRef}>
                <ProductQuestionsSection
                  product={product}
                  questions={combinedQuestions}
                  isLoading={isLoadingQuestions}
                  loadError={questionsLoadError}
                  isAuthenticated={Boolean(firebaseUser)}
                  currentUserId={firebaseUser?.uid}
                  userDisplayName={userDisplayName}
                  onOpenLogin={onOpenLogin}
                  onAskQuestion={handleAskQuestion}
                  onDeleteQuestion={handleDeleteQuestion}
                  hasMoreCloud={hasMoreCloudQuestions}
                  isLoadingMoreCloud={isLoadingMoreQuestions}
                  onLoadMoreCloud={() => void handleLoadMoreCloudQuestions()}
                />
              </div>

              {/* Customer Reviews Section */}
              <div ref={reviewsSectionRef}>
                <ProductReviewsSection
                  product={product}
                  reviews={combinedReviews}
                  userReview={userReview}
                  displayRating={displayRating}
                  displayCount={displayReviewCount}
                  isLoading={isLoadingReviews}
                  loadError={reviewsLoadError}
                  isAuthenticated={Boolean(firebaseUser)}
                  userDisplayName={userDisplayName}
                  onOpenLogin={onOpenLogin}
                  onSubmitReview={handleSubmitReview}
                  onDeleteReview={handleDeleteReview}
                  hasMoreCloud={hasMoreCloudReviews}
                  isLoadingMoreCloud={isLoadingMoreReviews}
                  onLoadMoreCloud={() => void handleLoadMoreCloudReviews()}
                />
              </div>
            </div>

            {/* Right Column: Purchase Module & Seller Reputation (Col span 5) */}
            <div className="lg:col-span-5 space-y-5">
              {/* Contiguous Purchase Module (Desktop) */}
              <div className="hidden lg:block">
                {purchaseModuleCard}
              </div>

              {/* Seller Reputation Box */}
              <div className="glass-card-frame border border-sky-100/90 dark:border-white/12 rounded-2xl p-5 bg-white/80 dark:bg-slate-900/75 space-y-4">
                <div>
                  <h5 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Información sobre el vendedor
                  </h5>
                  <h4 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-1">
                    {product.seller.name}
                  </h4>
                  <div className="inline-flex items-center gap-1.5 mt-1.5 px-2.5 py-0.5 rounded-full glass-badge-orange text-[11px] font-bold">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                    <span>{product.seller.level}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                    Importador directo de China con base en Córdoba Capital.
                  </p>
                </div>

                {/* Reputation Thermometer Bar */}
                <div className="space-y-1">
                  <div className="grid grid-cols-5 gap-1 h-2 rounded-xs overflow-hidden">
                    <div className="bg-orange-200 h-full" />
                    <div className="bg-orange-300 h-full" />
                    <div className="bg-sky-200 h-full" />
                    <div className="bg-sky-400 h-full" />
                    <div className="bg-[#0284C7] h-full shadow-xs" />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Regular</span>
                    <span className="font-bold text-[#0284C7] dark:text-sky-400">Excelente</span>
                  </div>
                </div>

                {/* 3 Seller Metrics */}
                <div className="grid grid-cols-3 gap-2 text-center pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="space-y-0.5">
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100 block tabular-nums">
                      +{product.seller.salesLast60Days}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block leading-tight">
                      Ventas últimos 60 días
                    </span>
                  </div>

                  <div className="space-y-0.5 border-x border-slate-100 dark:border-slate-800 px-1">
                    <span className="text-sm font-bold text-[#EA580C] dark:text-orange-400 block">
                      ✓ Sí
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block leading-tight">
                      Brinda buena atención
                    </span>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-sm font-bold text-[#EA580C] dark:text-orange-400 block">
                      ✓ A tiempo
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block leading-tight">
                      Despacha sin demora
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowSellerDetails((prev) => !prev)}
                  className="min-h-[36px] text-xs text-[#0EA5E9] hover:underline flex items-center justify-center gap-1 w-full pt-1 font-medium"
                >
                  <span>{showSellerDetails ? 'Ocultar datos del importador' : 'Ver más datos de este vendedor'}</span>
                </button>

                {showSellerDetails && (
                  <div className="glass-card-frame p-3 bg-sky-50/65 dark:bg-sky-950/35 border border-sky-200/75 dark:border-sky-800/50 rounded-xl text-xs text-slate-700 dark:text-slate-300 space-y-1 animate-in fade-in">
                    <p className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
                      <MapPin className="w-3.5 h-3.5 text-[#EA580C] dark:text-orange-400" />
                      <span>Depósito Central: Córdoba Capital (CP 5000)</span>
                    </p>
                    <p>• Despachos diarios a todo el país por correo y expreso mayorista.</p>
                    <p>• Emisión automática de Factura A y B.</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {allProducts.length > 0 && onSelectProduct && (
            <RelatedProducts
              currentProduct={product}
              allProducts={allProducts}
              onSelectProduct={onSelectProduct}
              storeCardBackground={storeCardBackground}
              flashBannerPalette={flashBannerPalette}
            />
          )}
        </div>
      </div>

      {/* Fullscreen Touch-Zoom Gallery Lightbox */}
      <FullscreenGalleryLightbox
        isOpen={isLightboxOpen}
        images={imagesList}
        title={product.title}
        initialIndex={Math.min(activeImageIndex, Math.max(0, imagesList.length - 1))}
        onIndexChange={(idx) => goToSlide(idx, false)}
        onClose={() => setIsLightboxOpen(false)}
      />
    </div>
  );
};
