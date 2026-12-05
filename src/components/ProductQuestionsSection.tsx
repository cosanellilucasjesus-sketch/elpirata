import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  Loader2,
  LogIn,
  MessageSquare,
  Search,
  Send,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { Product, Question } from '../types';
import {
  QUESTION_MAX_LEN,
  QUESTION_MIN_LEN,
} from '../services/firestoreSync';

type QuestionFilter = 'all' | 'answered' | 'pending';

interface ProductQuestionsSectionProps {
  product: Product;
  questions: Question[];
  isLoading: boolean;
  loadError: string | null;
  isAuthenticated: boolean;
  currentUserId?: string;
  userDisplayName: string;
  onOpenLogin?: () => void;
  onAskQuestion: (payload: {
    question: string;
    notifyByEmail: boolean;
  }) => Promise<void>;
  onDeleteQuestion: (questionId: string) => Promise<void>;
  hasMoreCloud?: boolean;
  isLoadingMoreCloud?: boolean;
  onLoadMoreCloud?: () => void;
}

const QUESTIONS_PAGE_SIZE = 8;

export const ProductQuestionsSection: React.FC<ProductQuestionsSectionProps> = ({
  product,
  questions,
  isLoading,
  loadError,
  isAuthenticated,
  currentUserId,
  userDisplayName,
  onOpenLogin,
  onAskQuestion,
  onDeleteQuestion,
  hasMoreCloud = false,
  isLoadingMoreCloud = false,
  onLoadMoreCloud,
}) => {
  const [questionInput, setQuestionInput] = useState('');
  const [notifyByEmail, setNotifyByEmail] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<QuestionFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleQuestionsCount, setVisibleQuestionsCount] = useState<number>(
    QUESTIONS_PAGE_SIZE
  );

  useEffect(() => {
    setQuestionInput('');
    setNotifyByEmail(true);
    setConfirmDeleteId(null);
    setDeletingId(null);
    setFormError(null);
    setFormSuccess(null);
    setFilterMode('all');
    setSearchQuery('');
    setVisibleQuestionsCount(QUESTIONS_PAGE_SIZE);
  }, [product.id]);

  useEffect(() => {
    setVisibleQuestionsCount(QUESTIONS_PAGE_SIZE);
  }, [filterMode, searchQuery]);

  const stats = useMemo(() => {
    const answered = questions.filter((q) => Boolean(q.answer && q.answer.trim())).length;
    const pending = questions.length - answered;
    return { total: questions.length, answered, pending };
  }, [questions]);

  const filteredQuestions = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();
    return questions.filter((q) => {
      const hasAnswer = Boolean(q.answer && q.answer.trim());
      if (filterMode === 'answered' && !hasAnswer) return false;
      if (filterMode === 'pending' && hasAnswer) return false;

      if (!normalizedSearch) return true;
      return (
        q.question.toLowerCase().includes(normalizedSearch) ||
        (q.answer || '').toLowerCase().includes(normalizedSearch) ||
        (q.askerName || '').toLowerCase().includes(normalizedSearch)
      );
    });
  }, [questions, filterMode, searchQuery]);

  const visibleQuestions = useMemo(
    () => filteredQuestions.slice(0, visibleQuestionsCount),
    [filteredQuestions, visibleQuestionsCount]
  );

  const remainingLocalQuestions = Math.max(
    0,
    filteredQuestions.length - visibleQuestions.length
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const trimmed = questionInput.trim();
    if (trimmed.length < QUESTION_MIN_LEN) {
      setFormError(
        `Tu consulta debe tener al menos ${QUESTION_MIN_LEN} caracteres.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await onAskQuestion({
        question: trimmed,
        notifyByEmail,
      });
      setQuestionInput('');
      setFormSuccess(
        notifyByEmail
          ? '¡Tu consulta fue enviada! Te avisaremos por email cuando el vendedor responda.'
          : '¡Tu consulta fue enviada al vendedor!'
      );
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'No pudimos enviar tu pregunta. Intentá nuevamente.';
      setFormError(
        msg.includes('Missing or insufficient permissions')
          ? 'Verificá tu sesión iniciada e intentá enviar la consulta nuevamente.'
          : msg
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async (questionId: string) => {
    setFormError(null);
    setFormSuccess(null);
    setDeletingId(questionId);
    try {
      await onDeleteQuestion(questionId);
      setConfirmDeleteId(null);
      setFormSuccess('Tu pregunta sin responder fue eliminada.');
    } catch (err) {
      setFormError(
        err instanceof Error && err.message
          ? err.message
          : 'No se pudo eliminar tu pregunta.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section
      aria-label="Preguntas y respuestas sobre el producto"
      className="space-y-5 pt-6 border-t border-slate-200 dark:border-slate-800"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h4 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Preguntas y respuestas
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            ¿Qué querés saber sobre este producto? Respondemos rápido desde Córdoba.
          </p>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
          {stats.total} {stats.total === 1 ? 'consulta' : 'consultas'} ·{' '}
          {stats.answered} {stats.answered === 1 ? 'respondida' : 'respondidas'}
        </p>
      </div>

      {/* Question Composer */}
      {isAuthenticated ? (
        <form
          onSubmit={handleSubmit}
          className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-xs p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
            <span>
              Consultando como{' '}
              <strong className="text-slate-900 dark:text-slate-100">
                {userDisplayName}
              </strong>
            </span>
            <span className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
              {questionInput.length}/{QUESTION_MAX_LEN}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <textarea
              rows={2}
              maxLength={QUESTION_MAX_LEN}
              placeholder="Escribí tu pregunta sobre stock, talle, garantía, compatibilidad o envío..."
              value={questionInput}
              onChange={(e) => {
                setQuestionInput(e.target.value);
                if (formError) setFormError(null);
              }}
              aria-label="Escribí tu pregunta para el vendedor"
              className="flex-1 min-h-[54px] px-3.5 py-2.5 text-base sm:text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-xs focus:outline-hidden focus:border-[#0EA5E9] focus:ring-1 focus:ring-[#0EA5E9] resize-y"
            />
            <button
              type="submit"
              disabled={isSubmitting || questionInput.trim().length < QUESTION_MIN_LEN}
              className="glass-btn-primary min-h-[44px] sm:self-stretch px-5 py-2.5 text-white text-xs sm:text-sm font-semibold rounded-lg flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>{isSubmitting ? 'Enviando...' : 'Preguntar'}</span>
            </button>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={notifyByEmail}
              onChange={(e) => setNotifyByEmail(e.target.checked)}
              className="w-4 h-4 rounded-xs border-slate-300 dark:border-slate-600 text-[#0EA5E9] focus:ring-[#0EA5E9]"
            />
            <Bell className="w-3.5 h-3.5 text-[#0EA5E9] shrink-0" />
            <span>Avisarme por email cuando el vendedor responda</span>
          </label>

          {formError && (
            <p
              role="alert"
              className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 px-3 py-2 rounded-xs"
            >
              {formError}
            </p>
          )}

          {formSuccess && (
            <p
              role="status"
              className="text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 px-3 py-2 rounded-xs flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{formSuccess}</span>
            </p>
          )}
        </form>
      ) : (
        <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-xs p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              ¿Tenés alguna duda antes de comprar?
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Iniciá sesión para hacer una pregunta pública y recibir la respuesta por email.
            </p>
          </div>
          {onOpenLogin && (
            <button
              type="button"
              onClick={onOpenLogin}
              className="glass-btn-primary min-h-[44px] px-4 py-2 text-white text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Iniciar sesión para preguntar</span>
            </button>
          )}
        </div>
      )}

      {/* Filter & Search Bar */}
      {(stats.total > 0 || searchQuery) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
          <div className="flex items-center gap-1.5 flex-wrap" role="tablist" aria-label="Filtrar preguntas">
            <button
              type="button"
              role="tab"
              aria-selected={filterMode === 'all'}
              onClick={() => setFilterMode('all')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums cursor-pointer whitespace-nowrap ${
                filterMode === 'all'
                  ? 'glass-btn-dark text-white'
                  : 'glass-btn-surface text-slate-600 dark:text-slate-300'
              }`}
            >
              Todas ({stats.total})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filterMode === 'answered'}
              onClick={() => setFilterMode('answered')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums cursor-pointer whitespace-nowrap ${
                filterMode === 'answered'
                  ? 'glass-btn-dark text-white'
                  : 'glass-btn-surface text-slate-600 dark:text-slate-300'
              }`}
            >
              Respondidas ({stats.answered})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filterMode === 'pending'}
              onClick={() => setFilterMode('pending')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums cursor-pointer whitespace-nowrap ${
                filterMode === 'pending'
                  ? 'glass-btn-dark text-white'
                  : 'glass-btn-surface text-slate-600 dark:text-slate-300'
              }`}
            >
              Sin responder ({stats.pending})
            </button>
          </div>

          {questions.length > 2 && (
            <div className="relative w-full sm:w-60">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar en preguntas..."
                aria-label="Buscar en preguntas"
                className="w-full min-h-[36px] pl-8 pr-8 py-1.5 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xs focus:outline-hidden focus:border-[#0EA5E9]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Load Error */}
      {loadError && (
        <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 px-3 py-2 rounded-xs">
          {loadError}
        </p>
      )}

      {/* Questions Feed */}
      {isLoading && questions.length === 0 ? (
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 py-4">
          <Loader2 className="w-4 h-4 animate-spin text-[#0EA5E9]" />
          <span>Cargando preguntas del producto...</span>
        </div>
      ) : filteredQuestions.length === 0 ? (
        <div className="py-6 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xs space-y-1">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            {searchQuery
              ? `No encontramos preguntas con "${searchQuery.trim()}".`
              : filterMode === 'pending'
              ? 'Todas las consultas ya fueron respondidas.'
              : filterMode === 'answered'
              ? 'Todavía no hay preguntas respondidas en este producto.'
              : 'Sé el primero en consultar sobre este producto.'}
          </p>
          {(searchQuery || filterMode !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFilterMode('all');
              }}
              className="text-xs text-[#0EA5E9] hover:underline font-medium cursor-pointer"
            >
              Ver todas las consultas
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {visibleQuestions.map((q) => {
            const isOwnQuestion = Boolean(currentUserId && q.userId === currentUserId);
            const hasAnswer = Boolean(q.answer && q.answer.trim());
            const canBuyerDelete = isOwnQuestion && !hasAnswer;
            const isConfirmingDelete = confirmDeleteId === q.id;
            const isDeletingThis = deletingId === q.id;

            return (
              <article
                key={q.id}
                className="pb-4 border-b border-slate-100 dark:border-slate-800 last:border-b-0 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <MessageSquare className="w-4 h-4 text-slate-400 dark:text-slate-500 mt-0.5 shrink-0" />
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-snug break-words whitespace-pre-line">
                        {q.question}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span className="font-medium text-slate-600 dark:text-slate-300">
                          {q.askerName || 'Comprador'}
                        </span>
                        <span>·</span>
                        <span>{q.date}</span>
                        {isOwnQuestion && (
                          <>
                            <span>·</span>
                            <span className="text-[#0284C7] dark:text-sky-400 font-semibold">
                              Tu consulta
                            </span>
                          </>
                        )}
                        {isOwnQuestion && !hasAnswer && q.notifyByEmail && (
                          <>
                            <span>·</span>
                            <span className="text-emerald-700 dark:text-emerald-400">
                              Con aviso por email
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  {canBuyerDelete && !isConfirmingDelete && (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(q.id)}
                      className="glass-btn-danger-outline min-h-[34px] px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg inline-flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap"
                      title="Eliminar tu consulta sin responder"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Eliminar</span>
                    </button>
                  )}
                </div>

                {canBuyerDelete && isConfirmingDelete && (
                  <div className="ml-6 p-2.5 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-rose-800 dark:text-rose-200 font-medium">
                      ¿Eliminar esta pregunta?
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isDeletingThis}
                        onClick={() => setConfirmDeleteId(null)}
                        className="glass-btn-surface min-h-[34px] px-3 py-1 text-slate-700 dark:text-slate-200 rounded-lg font-medium cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={isDeletingThis}
                        onClick={() => void handleConfirmDelete(q.id)}
                        className="glass-btn-danger min-h-[34px] px-3 py-1 text-white rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                      >
                        {isDeletingThis && <Loader2 className="w-3 h-3 animate-spin" />}
                        <span>Confirmar</span>
                      </button>
                    </div>
                  </div>
                )}

                {hasAnswer ? (
                  <div className="ml-6 p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xs space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                      <Store className="w-3.5 h-3.5 text-[#0EA5E9] shrink-0" />
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {q.answeredByName || 'El Pirata CBA · Vendedor'}
                      </span>
                      {q.answerDate && (
                        <>
                          <span>·</span>
                          <span>{q.answerDate}</span>
                        </>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line break-words">
                      {q.answer}
                    </p>
                  </div>
                ) : (
                  <div className="ml-6 inline-flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>Esperando respuesta del vendedor...</span>
                  </div>
                )}
              </article>
            );
          })}

          {(remainingLocalQuestions > 0 || (hasMoreCloud && onLoadMoreCloud)) && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                Mostrando {visibleQuestions.length} de {filteredQuestions.length}{' '}
                {filteredQuestions.length === 1 ? 'consulta' : 'consultas'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {remainingLocalQuestions > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleQuestionsCount((c) => c + QUESTIONS_PAGE_SIZE)
                    }
                    className="glass-btn-surface min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-[#0284C7] dark:text-sky-300 rounded-lg cursor-pointer tabular-nums"
                  >
                    Ver más preguntas (+{Math.min(QUESTIONS_PAGE_SIZE, remainingLocalQuestions)})
                  </button>
                )}
                {remainingLocalQuestions === 0 && hasMoreCloud && onLoadMoreCloud && (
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
                        : 'Cargar consultas anteriores'}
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
