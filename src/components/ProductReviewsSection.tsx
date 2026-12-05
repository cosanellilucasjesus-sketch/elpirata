import React, { useEffect, useMemo, useState } from 'react';
import {
  Edit3,
  Loader2,
  LogIn,
  MessageSquareText,
  Star,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { Product, Review } from '../types';
import {
  REVIEW_COMMENT_MAX_LEN,
  REVIEW_COMMENT_MIN_LEN,
  REVIEW_TITLE_MAX_LEN,
} from '../services/firestoreSync';

interface ProductReviewsSectionProps {
  product: Product;
  reviews: Review[];
  userReview: Review | null;
  displayRating: number;
  displayCount: number;
  isLoading: boolean;
  loadError: string | null;
  isAuthenticated: boolean;
  userDisplayName: string;
  onOpenLogin?: () => void;
  onSubmitReview: (payload: {
    rating: number;
    title: string;
    comment: string;
  }) => Promise<void>;
  onDeleteReview: () => Promise<void>;
  hasMoreCloud?: boolean;
  isLoadingMoreCloud?: boolean;
  onLoadMoreCloud?: () => void;
}

const REVIEWS_PAGE_SIZE = 8;

const RATING_LABELS: Record<number, string> = {
  1: 'Muy malo',
  2: 'Regular',
  3: 'Bueno',
  4: 'Muy bueno',
  5: 'Excelente',
};

export const ProductReviewsSection: React.FC<ProductReviewsSectionProps> = ({
  product,
  reviews,
  userReview,
  displayRating,
  displayCount,
  isLoading,
  loadError,
  isAuthenticated,
  userDisplayName,
  onOpenLogin,
  onSubmitReview,
  onDeleteReview,
  hasMoreCloud = false,
  isLoadingMoreCloud = false,
  onLoadMoreCloud,
}) => {
  const [selectedRating, setSelectedRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [titleInput, setTitleInput] = useState('');
  const [commentInput, setCommentInput] = useState('');
  const [isEditingOwn, setIsEditingOwn] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [helpfulVotes, setHelpfulVotes] = useState<string[]>([]);
  const [visibleReviewsCount, setVisibleReviewsCount] = useState<number>(REVIEWS_PAGE_SIZE);

  // Reset form state when switching products
  useEffect(() => {
    setSelectedRating(5);
    setHoverRating(0);
    setTitleInput('');
    setCommentInput('');
    setIsEditingOwn(false);
    setConfirmDeleteOpen(false);
    setFormError(null);
    setFormSuccess(null);
    setStarFilter(null);
    setVisibleReviewsCount(REVIEWS_PAGE_SIZE);
  }, [product.id]);

  useEffect(() => {
    setVisibleReviewsCount(REVIEWS_PAGE_SIZE);
  }, [starFilter]);

  // Populate editor when user enters edit mode on their existing review
  const startEditingOwn = () => {
    if (!userReview) return;
    setSelectedRating(userReview.rating);
    setTitleInput(userReview.title || '');
    setCommentInput(userReview.comment || '');
    setFormError(null);
    setFormSuccess(null);
    setConfirmDeleteOpen(false);
    setIsEditingOwn(true);
  };

  const cancelEditingOwn = () => {
    setIsEditingOwn(false);
    setFormError(null);
    setHoverRating(0);
  };

  const starDistribution = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of reviews) {
      const clamped = Math.min(5, Math.max(1, Math.round(r.rating)));
      counts[clamped] = (counts[clamped] || 0) + 1;
    }
    const total = reviews.length;
    return [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: counts[stars] || 0,
      percent: total > 0 ? Math.round(((counts[stars] || 0) / total) * 100) : 0,
    }));
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    if (!starFilter) return reviews;
    return reviews.filter((r) => Math.round(r.rating) === starFilter);
  }, [reviews, starFilter]);

  const visibleReviews = useMemo(
    () => filteredReviews.slice(0, visibleReviewsCount),
    [filteredReviews, visibleReviewsCount]
  );

  const remainingLocalReviews = Math.max(
    0,
    filteredReviews.length - visibleReviews.length
  );

  const toggleHelpful = (reviewId: string) => {
    setHelpfulVotes((prev) =>
      prev.includes(reviewId)
        ? prev.filter((id) => id !== reviewId)
        : [...prev, reviewId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const trimmedComment = commentInput.trim();
    if (selectedRating < 1 || selectedRating > 5) {
      setFormError('Elegí una puntuación de 1 a 5 estrellas.');
      return;
    }
    if (trimmedComment.length < REVIEW_COMMENT_MIN_LEN) {
      setFormError(
        `Escribí un comentario corto de al menos ${REVIEW_COMMENT_MIN_LEN} caracteres.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmitReview({
        rating: selectedRating,
        title: titleInput.trim(),
        comment: trimmedComment,
      });
      setFormSuccess(
        userReview
          ? 'Tu reseña se actualizó correctamente.'
          : '¡Gracias! Tu reseña ya está visible en este producto.'
      );
      setIsEditingOwn(false);
      if (!userReview) {
        setTitleInput('');
        setCommentInput('');
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'No se pudo guardar tu reseña. Intentá nuevamente.';
      setFormError(
        msg.includes('Missing or insufficient permissions')
          ? 'No pudimos guardar la reseña en este momento. Verificá tu sesión e intentá de nuevo.'
          : msg
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    setFormError(null);
    setFormSuccess(null);
    setIsDeleting(true);
    try {
      await onDeleteReview();
      setConfirmDeleteOpen(false);
      setIsEditingOwn(false);
      setSelectedRating(5);
      setTitleInput('');
      setCommentInput('');
      setFormSuccess('Tu reseña fue eliminada.');
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'No pudimos eliminar tu reseña.';
      setFormError(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const activeStarValue = hoverRating || selectedRating;
  const roundedAverageStars = Math.round(displayRating);

  return (
    <section
      aria-labelledby="product-reviews-heading"
      className="space-y-6 pt-6 border-t border-slate-200 dark:border-slate-800"
    >
      {/* Header & Aggregate Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h4
            id="product-reviews-heading"
            className="text-lg font-bold text-slate-900 dark:text-slate-100"
          >
            Opiniones del producto
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Calificaciones reales de compradores registrados en El Pirata CBA
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {displayRating.toFixed(1)}
          </span>
          <div className="space-y-0.5">
            <div className="flex items-center gap-0.5 text-[#0EA5E9]">
              {[1, 2, 3, 4, 5].map((starNum) => (
                <Star
                  key={starNum}
                  className={`w-4 h-4 ${
                    starNum <= roundedAverageStars
                      ? 'fill-current text-[#0EA5E9]'
                      : 'text-slate-300 dark:text-slate-600'
                  }`}
                />
              ))}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {displayCount} {displayCount === 1 ? 'opinión' : 'opiniones'}
            </p>
          </div>
        </div>
      </div>

      {/* Star Breakdown Distribution */}
      {reviews.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 py-3 border-y border-slate-100 dark:border-slate-800">
          {starDistribution.map((row) => {
            const isSelected = starFilter === row.stars;
            return (
              <button
                key={row.stars}
                type="button"
                onClick={() =>
                  setStarFilter((prev) => (prev === row.stars ? null : row.stars))
                }
                aria-pressed={isSelected}
                className={`flex items-center gap-2.5 py-1 px-1.5 rounded-xs text-xs transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                }`}
              >
                <span className="w-8 text-left tabular-nums shrink-0">
                  {row.stars} ★
                </span>
                <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-xs overflow-hidden">
                  <div
                    className="h-full bg-[#0EA5E9] transition-all duration-300"
                    style={{ width: `${row.percent}%` }}
                  />
                </div>
                <span className="w-8 text-right text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                  {row.count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Composer / Auth Prompt */}
      <div className="p-4 sm:p-5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xs space-y-3">
        {!isAuthenticated ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                ¿Probaste este artículo? Dejá tu puntuación
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Iniciá sesión con tu cuenta registrada para calificar de 1 a 5 estrellas y escribir un comentario corto.
              </p>
            </div>
            {onOpenLogin && (
              <button
                type="button"
                onClick={onOpenLogin}
                className="glass-btn-primary min-h-[44px] px-4 py-2.5 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-2 shrink-0 cursor-pointer"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span>Iniciar sesión para opinar</span>
              </button>
            )}
          </div>
        ) : userReview && !isEditingOwn ? (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200">
                <div className="flex items-center gap-0.5 text-[#0EA5E9]">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`w-3.5 h-3.5 ${
                        n <= userReview.rating
                          ? 'fill-current text-[#0EA5E9]'
                          : 'text-slate-300 dark:text-slate-600'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-semibold">Tu reseña publicada</span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {userReview.date}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={startEditingOwn}
                  className="glass-btn-surface min-h-[36px] px-3 py-1.5 text-xs font-semibold text-[#0284C7] dark:text-sky-400 rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Editar mi reseña</span>
                </button>
                {!confirmDeleteOpen && (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOpen(true)}
                    className="glass-btn-danger-outline min-h-[36px] px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 rounded-lg flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar</span>
                  </button>
                )}
              </div>
            </div>

            {userReview.title && (
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {userReview.title}
              </p>
            )}
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {userReview.comment}
            </p>

            {confirmDeleteOpen && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-700 dark:text-slate-300 font-medium">
                  ¿Querés eliminar tu reseña de este producto?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => setConfirmDeleteOpen(false)}
                    className="glass-btn-surface min-h-[36px] px-3 py-1.5 text-slate-600 dark:text-slate-300 font-semibold rounded-lg cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={handleConfirmDelete}
                    className="glass-btn-danger min-h-[36px] px-3 py-1.5 disabled:opacity-60 text-white font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                  >
                    {isDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Sí, eliminar</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h5 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {isEditingOwn ? 'Editá tu reseña' : 'Dejá tu calificación y comentario'}
                </h5>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Publicás como <strong className="text-slate-700 dark:text-slate-200">{userDisplayName}</strong>
                </p>
              </div>

              {/* Interactive 1-5 Star Selector */}
              <div className="flex items-center gap-2">
                <div
                  role="radiogroup"
                  aria-label="Puntuación de 1 a 5 estrellas"
                  onMouseLeave={() => setHoverRating(0)}
                  className="flex items-center gap-0.5"
                >
                  {[1, 2, 3, 4, 5].map((starValue) => {
                    const isFilled = starValue <= activeStarValue;
                    const isChecked = starValue === selectedRating;
                    return (
                      <button
                        key={starValue}
                        type="button"
                        role="radio"
                        aria-checked={isChecked}
                        aria-label={`${starValue} ${starValue === 1 ? 'estrella' : 'estrellas'} - ${RATING_LABELS[starValue]}`}
                        onMouseEnter={() => setHoverRating(starValue)}
                        onClick={() => setSelectedRating(starValue)}
                        className="w-10 h-10 flex items-center justify-center rounded-xs hover:bg-sky-100/70 dark:hover:bg-slate-700/70 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0EA5E9] transition-colors cursor-pointer"
                      >
                        <Star
                          className={`w-6 h-6 transition-transform ${
                            isFilled
                              ? 'text-[#0EA5E9] fill-[#0EA5E9] scale-105'
                              : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs font-semibold text-[#0284C7] dark:text-sky-400 min-w-[76px]">
                  {RATING_LABELS[activeStarValue]}
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              <input
                type="text"
                value={titleInput}
                maxLength={REVIEW_TITLE_MAX_LEN}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder="Resumen breve (opcional, ej: Excelente calidad)"
                className="w-full min-h-[42px] px-3.5 py-2 text-base sm:text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-xs focus:outline-hidden focus:border-[#0EA5E9] focus:ring-1 focus:ring-[#0EA5E9]"
              />

              <div className="space-y-1">
                <textarea
                  rows={3}
                  value={commentInput}
                  maxLength={REVIEW_COMMENT_MAX_LEN}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder="Contá brevemente tu experiencia con el producto..."
                  className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-xs focus:outline-hidden focus:border-[#0EA5E9] focus:ring-1 focus:ring-[#0EA5E9] resize-y"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Mínimo {REVIEW_COMMENT_MIN_LEN} caracteres</span>
                  <span className="tabular-nums">
                    {commentInput.trim().length}/{REVIEW_COMMENT_MAX_LEN}
                  </span>
                </div>
              </div>
            </div>

            {formError && (
              <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {formError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2">
              {isEditingOwn && (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={cancelEditingOwn}
                  className="glass-btn-surface min-h-[40px] px-4 py-2 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
              )}
              <button
                type="submit"
                disabled={
                  isSubmitting || commentInput.trim().length < REVIEW_COMMENT_MIN_LEN
                }
                className="glass-btn-primary min-h-[44px] px-5 py-2.5 disabled:opacity-50 disabled:pointer-events-none text-white text-xs font-bold rounded-lg flex items-center gap-2 cursor-pointer"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {isSubmitting
                    ? 'Guardando...'
                    : isEditingOwn
                    ? 'Guardar cambios'
                    : 'Publicar reseña'}
                </span>
              </button>
            </div>
          </form>
        )}

        {formSuccess && (
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {formSuccess}
          </p>
        )}
      </div>

      {/* Star Filter Tabs */}
      {reviews.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setStarFilter(null)}
            aria-pressed={starFilter === null}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
              starFilter === null
                ? 'glass-btn-primary text-white'
                : 'glass-btn-surface text-slate-600 dark:text-slate-300'
            }`}
          >
            Todas ({reviews.length})
          </button>
          {[5, 4, 3, 2, 1].map((stars) => {
            const count =
              starDistribution.find((d) => d.stars === stars)?.count || 0;
            if (count === 0) return null;
            const active = starFilter === stars;
            return (
              <button
                key={stars}
                type="button"
                onClick={() => setStarFilter(active ? null : stars)}
                aria-pressed={active}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer tabular-nums ${
                  active
                    ? 'glass-btn-primary text-white'
                    : 'glass-btn-surface text-slate-600 dark:text-slate-300'
                }`}
              >
                {stars} ★ ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Loading / Sync Notice */}
      {isLoading && (
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 py-2">
          <Loader2 className="w-4 h-4 animate-spin text-[#0EA5E9]" />
          <span>Cargando opiniones de compradores...</span>
        </div>
      )}

      {loadError && (
        <p className="text-xs text-amber-700 dark:text-amber-400">
          {loadError}
        </p>
      )}

      {/* Reviews Feed */}
      {filteredReviews.length === 0 ? (
        <div className="py-8 text-center space-y-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-xs">
          <MessageSquareText className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {starFilter
              ? `No hay reseñas con ${starFilter} ${starFilter === 1 ? 'estrella' : 'estrellas'}`
              : 'Todavía no hay reseñas para este producto'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {starFilter
              ? 'Probá quitando el filtro para ver todas las opiniones.'
              : '¡Sé el primero en compartir tu calificación y ayudar a otros compradores!'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {visibleReviews.map((rev) => {
              const isHelpfulVoted = helpfulVotes.includes(rev.id);
              const totalVotes = rev.helpfulCount + (isHelpfulVoted ? 1 : 0);
              const isOwnReview = Boolean(
                userReview && rev.id === userReview.id && rev.userId === userReview.userId
              );
              return (
                <article key={rev.id} className="py-4 first:pt-1 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-0.5 text-[#0EA5E9]">
                      {[1, 2, 3, 4, 5].map((starNum) => (
                        <Star
                          key={starNum}
                          className={`w-3.5 h-3.5 ${
                            starNum <= Math.round(rev.rating)
                              ? 'fill-current text-[#0EA5E9]'
                              : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {rev.author}
                      </span>
                      {isOwnReview && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#0284C7] dark:text-sky-400">
                            Tu reseña
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{rev.date}</span>
                    </div>
                  </div>

                  {rev.title && (
                    <h6 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                      {rev.title}
                    </h6>
                  )}

                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {rev.comment}
                  </p>

                  <div className="pt-1 flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => toggleHelpful(rev.id)}
                      className={`min-h-[32px] px-2.5 rounded-lg flex items-center gap-1.5 cursor-pointer ${
                        isHelpfulVoted
                          ? 'glass-btn-subtle text-[#0284C7] dark:text-sky-300 font-semibold'
                          : 'glass-btn-surface text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <ThumbsUp className="w-3 h-3" />
                      <span>Es útil ({totalVotes})</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {(remainingLocalReviews > 0 || (hasMoreCloud && onLoadMoreCloud)) && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                Mostrando {visibleReviews.length} de {filteredReviews.length}{' '}
                {filteredReviews.length === 1 ? 'opinión' : 'opiniones'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {remainingLocalReviews > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleReviewsCount((c) => c + REVIEWS_PAGE_SIZE)
                    }
                    className="glass-btn-surface min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-[#0284C7] dark:text-sky-300 rounded-lg cursor-pointer tabular-nums"
                  >
                    Ver más opiniones (+{Math.min(REVIEWS_PAGE_SIZE, remainingLocalReviews)})
                  </button>
                )}
                {remainingLocalReviews === 0 && hasMoreCloud && onLoadMoreCloud && (
                  <button
                    type="button"
                    disabled={isLoadingMoreCloud}
                    onClick={onLoadMoreCloud}
                    className="glass-btn-surface min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-[#0284C7] dark:text-sky-300 rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {isLoadingMoreCloud && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>
                      {isLoadingMoreCloud
                        ? 'Cargando...'
                        : 'Cargar opiniones anteriores'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
