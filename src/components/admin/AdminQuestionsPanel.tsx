import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  MessageSquare,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { Product, Question } from '../../types';
import { PirataBusinessInfo } from '../../data/adminMockData';
import {
  QUESTION_ANSWER_MAX_LEN,
  answerProductQuestionInFirestore,
  deleteProductQuestionFromFirestore,
  getCustomerEmailForQuestionReply,
  toggleProductQuestionVisibilityInFirestore,
} from '../../services/firestoreSync';
import { sendQuestionAnsweredEmail } from '../../services/orderEmailNotifications';

type AdminQuestionFilter = 'pending' | 'answered' | 'hidden' | 'all';

interface AdminQuestionsPanelProps {
  questions: Question[];
  products: Product[];
  isCloudAdmin: boolean;
  isLoading: boolean;
  loadError: string | null;
  storeName?: string;
  businessInfo?: PirataBusinessInfo;
  onEmailErrorAlert?: (
    title: string,
    message: string,
    recipient: string,
    provider: string
  ) => void;
  showToast: (msg: string) => void;
  hasMoreCloud?: boolean;
  isLoadingMoreCloud?: boolean;
  onLoadMoreCloud?: () => void;
}

const ADMIN_QUESTIONS_PAGE_SIZE = 15;

const QUICK_REPLY_TEMPLATES: Array<{ label: string; text: string }> = [
  {
    label: 'Stock en Córdoba',
    text: '¡Hola! Sí, contamos con stock disponible en Córdoba para despacho inmediato o retiro por nuestro local.',
  },
  {
    label: 'Factura A y B',
    text: '¡Hola! Sí, emitimos Factura A y Factura B de forma automática con los datos cargados en tu compra.',
  },
  {
    label: 'Envíos a todo el país',
    text: '¡Hola! Realizamos envíos a todo el país. Podés calcular el costo exacto y la demora ingresando tu código postal en la publicación.',
  },
  {
    label: 'Precio mayorista',
    text: '¡Hola! Para compras mayoristas o por volumen ofrecemos descuentos escalonados. Escribinos con la cantidad que necesitás y te cotizamos.',
  },
];

export const AdminQuestionsPanel: React.FC<AdminQuestionsPanelProps> = ({
  questions,
  products,
  isCloudAdmin,
  isLoading,
  loadError,
  storeName,
  businessInfo,
  onEmailErrorAlert,
  showToast,
  hasMoreCloud = false,
  isLoadingMoreCloud = false,
  onLoadMoreCloud,
}) => {
  const [filter, setFilter] = useState<AdminQuestionFilter>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [questionsPage, setQuestionsPage] = useState(1);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    setQuestionsPage(1);
  }, [filter, searchQuery]);

  const productsMap = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of products) {
      map.set(p.id, p);
    }
    return map;
  }, [products]);

  const counts = useMemo(() => {
    let pending = 0;
    let answered = 0;
    let hidden = 0;
    for (const q of questions) {
      if (q.isPublic === false) hidden += 1;
      if (q.answer && q.answer.trim()) {
        answered += 1;
      } else {
        pending += 1;
      }
    }
    return {
      total: questions.length,
      pending,
      answered,
      hidden,
    };
  }, [questions]);

  const filteredQuestions = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    return questions.filter((q) => {
      const hasAnswer = Boolean(q.answer && q.answer.trim());
      if (filter === 'pending' && hasAnswer) return false;
      if (filter === 'answered' && !hasAnswer) return false;
      if (filter === 'hidden' && q.isPublic !== false) return false;

      if (!term) return true;
      const product = productsMap.get(q.productId);
      const productTitle = (product?.title || q.productTitle || '').toLowerCase();
      return (
        q.question.toLowerCase().includes(term) ||
        (q.answer || '').toLowerCase().includes(term) ||
        (q.askerName || '').toLowerCase().includes(term) ||
        productTitle.includes(term) ||
        q.productId.toLowerCase().includes(term)
      );
    });
  }, [questions, filter, searchQuery, productsMap]);

  const totalQuestionsPages = Math.max(
    1,
    Math.ceil(filteredQuestions.length / ADMIN_QUESTIONS_PAGE_SIZE)
  );
  const safeQuestionsPage = Math.min(questionsPage, totalQuestionsPages);
  const questionsStartIdx = (safeQuestionsPage - 1) * ADMIN_QUESTIONS_PAGE_SIZE;
  const paginatedQuestions = useMemo(
    () =>
      filteredQuestions.slice(
        questionsStartIdx,
        questionsStartIdx + ADMIN_QUESTIONS_PAGE_SIZE
      ),
    [filteredQuestions, questionsStartIdx]
  );

  const getDraftValue = (q: Question): string => {
    if (Object.prototype.hasOwnProperty.call(drafts, q.id)) {
      return drafts[q.id];
    }
    return editingId === q.id ? q.answer || '' : '';
  };

  const handleApplyTemplate = (questionId: string, templateText: string) => {
    setDrafts((prev) => ({
      ...prev,
      [questionId]: templateText,
    }));
  };

  const handleSubmitAnswer = async (q: Question) => {
    const rawAnswer = getDraftValue(q).trim();
    if (!rawAnswer) {
      showToast('Escribí una respuesta antes de publicar');
      return;
    }

    const linkedProduct = productsMap.get(q.productId);
    const effectiveProductTitle =
      linkedProduct?.title || q.productTitle || 'Producto El Pirata CBA';
    const effectiveResponder = storeName
      ? `${storeName} · Vendedor`
      : 'El Pirata CBA · Vendedor';

    setSubmittingId(q.id);
    try {
      const wasUnanswered = !q.answer || !q.answer.trim();
      await answerProductQuestionInFirestore({
        questionId: q.id,
        answer: rawAnswer,
        answeredByName: effectiveResponder,
        productTitle: effectiveProductTitle,
      });

      setDrafts((prev) => {
        const next = { ...prev };
        delete next[q.id];
        return next;
      });
      setEditingId(null);

      // Dispatch email notification when buyer opted in and question is newly answered
      if (wasUnanswered && q.notifyByEmail !== false && q.userId) {
        const customer = await getCustomerEmailForQuestionReply(q.userId);
        if (customer?.email && customer.subscribed) {
          const emailRes = await sendQuestionAnsweredEmail({
            to: customer.email,
            customerName: customer.name || q.askerName,
            productId: q.productId,
            productTitle: effectiveProductTitle,
            question: q.question,
            answer: rawAnswer,
            answeredByName: effectiveResponder,
            storeName,
            businessInfo,
          });

          if (emailRes.ok && emailRes.mode === 'live') {
            showToast(`Respuesta publicada y aviso enviado a ${customer.email}`);
          } else if (emailRes.ok && emailRes.mode === 'sandbox') {
            showToast('Respuesta publicada (email generado en modo vista previa)');
          } else if (emailRes.mode === 'skipped') {
            showToast('Respuesta publicada correctamente');
          } else {
            onEmailErrorAlert?.(
              'Falló el aviso por email al comprador',
              emailRes.error ||
                'La respuesta quedó publicada en la tienda, pero el proveedor de correo rechazó el envío.',
              customer.email,
              emailRes.provider
            );
            showToast('Respuesta publicada, pero falló el envío del email');
          }
          return;
        }
      }

      showToast(
        wasUnanswered
          ? 'Respuesta publicada en el producto'
          : 'Respuesta actualizada correctamente'
      );
    } catch (err) {
      showToast(
        err instanceof Error && err.message
          ? err.message
          : 'No se pudo guardar la respuesta'
      );
    } finally {
      setSubmittingId(null);
    }
  };

  const handleToggleVisibility = async (q: Question) => {
    const nextPublic = q.isPublic === false;
    setTogglingId(q.id);
    try {
      await toggleProductQuestionVisibilityInFirestore(q.id, nextPublic);
      showToast(
        nextPublic
          ? 'Pregunta visible nuevamente en la tienda'
          : 'Pregunta ocultada de la tienda pública'
      );
    } catch (err) {
      showToast(
        err instanceof Error && err.message
          ? err.message
          : 'No se pudo cambiar la visibilidad'
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    setDeletingId(questionId);
    try {
      await deleteProductQuestionFromFirestore(questionId);
      setConfirmDeleteId(null);
      showToast('Pregunta eliminada definitivamente');
    } catch (err) {
      showToast(
        err instanceof Error && err.message
          ? err.message
          : 'No se pudo eliminar la pregunta'
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Preguntas y Respuestas de Productos
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Respondé consultas en tiempo real, moderá visibilidad y notificá automáticamente por email a los compradores.
          </p>
        </div>
      </div>

      {!isCloudAdmin && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-800 dark:text-amber-200">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <div className="space-y-1">
            <p className="font-bold">Sincronización en la nube pendiente de autenticación</p>
            <p className="leading-relaxed">
              Ingresaste en modo local sin sesión Firebase de administrador. Iniciá sesión con tu cuenta de administrador para recibir y responder preguntas reales de los clientes en tiempo real.
            </p>
          </div>
        </div>
      )}

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Sin responder
          </p>
          <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
            {counts.pending}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Respondidas
          </p>
          <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            {counts.answered}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Ocultas en tienda
          </p>
          <p className="text-2xl font-extrabold text-slate-700 dark:text-slate-200 mt-1 tabular-nums">
            {counts.hidden}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Total registradas
          </p>
          <p className="text-2xl font-extrabold text-[#0EA5E9] mt-1 tabular-nums">
            {counts.total}
          </p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap" role="tablist">
          {(
            [
              { id: 'pending', label: `Pendientes (${counts.pending})` },
              { id: 'answered', label: `Respondidas (${counts.answered})` },
              { id: 'hidden', label: `Ocultas (${counts.hidden})` },
              { id: 'all', label: `Todas (${counts.total})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors tabular-nums cursor-pointer whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por producto, SKU, consulta o cliente..."
            className="w-full min-h-[40px] pl-9 pr-9 py-2 text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-hidden focus:border-[#0EA5E9]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {loadError && (
        <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl p-4 text-xs text-rose-700 dark:text-rose-300">
          {loadError}
        </div>
      )}

      {/* Questions List */}
      {isLoading && questions.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 flex items-center justify-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin text-[#0EA5E9]" />
          <span>Cargando consultas de clientes...</span>
        </div>
      ) : filteredQuestions.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
          <MessageSquare className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
            {searchQuery
              ? 'No hay preguntas que coincidan con tu búsqueda'
              : filter === 'pending'
              ? '¡Excelente! No tenés preguntas pendientes de respuesta.'
              : filter === 'hidden'
              ? 'No hay preguntas ocultadas.'
              : 'Todavía no se registraron preguntas de compradores.'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Cuando un usuario registrado envíe una consulta desde la ficha de un producto aparecerá acá al instante.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {paginatedQuestions.map((q) => {
            const product = productsMap.get(q.productId);
            const productTitle = product?.title || q.productTitle || 'Producto del catálogo';
            const hasAnswer = Boolean(q.answer && q.answer.trim());
            const isEditing = editingId === q.id;
            const showComposer = !hasAnswer || isEditing;
            const draftValue = getDraftValue(q);
            const isSubmittingThis = submittingId === q.id;
            const isTogglingThis = togglingId === q.id;
            const isConfirmingDelete = confirmDeleteId === q.id;
            const isDeletingThis = deletingId === q.id;
            const isHidden = q.isPublic === false;

            return (
              <div
                key={q.id}
                className={`bg-white dark:bg-slate-900 border rounded-xl p-5 space-y-4 transition-colors ${
                  !hasAnswer
                    ? 'border-amber-200 dark:border-amber-900/60'
                    : isHidden
                    ? 'border-slate-300 dark:border-slate-700 opacity-90'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                {/* Top Product & Status Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-3 min-w-0">
                    {product?.image ? (
                      <img
                        src={product.image}
                        alt={productTitle}
                        className="w-11 h-11 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                        <MessageSquare className="w-4 h-4 text-slate-400" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {productTitle}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-1.5">
                        <span className="font-mono">{q.productId}</span>
                        <span>·</span>
                        <span>{q.askerName || 'Comprador'}</span>
                        <span>·</span>
                        <span>{q.date}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    {q.notifyByEmail !== false ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-700 dark:text-sky-300">
                        <Bell className="w-3.5 h-3.5" />
                        <span>Avisar por email</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                        <BellOff className="w-3.5 h-3.5" />
                        <span>Sin aviso</span>
                      </span>
                    )}

                    <span className="text-slate-300 dark:text-slate-700">·</span>

                    {hasAnswer ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Respondida</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Pendiente</span>
                      </span>
                    )}

                    {isHidden && (
                      <>
                        <span className="text-slate-300 dark:text-slate-700">·</span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Oculta en tienda</span>
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Buyer Question */}
                <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-lg p-3.5 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    Consulta del cliente
                  </p>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 whitespace-pre-line break-words">
                    {q.question}
                  </p>
                </div>

                {/* Published Answer View (when not editing) */}
                {hasAnswer && !isEditing && (
                  <div className="bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/60 rounded-lg p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-bold text-[#0284C7] dark:text-sky-300">
                        {q.answeredByName || 'El Pirata CBA · Vendedor'} · {q.answerDate}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(q.id);
                          setDrafts((prev) => ({
                            ...prev,
                            [q.id]: q.answer || '',
                          }));
                        }}
                        className="text-xs font-semibold text-[#0284C7] dark:text-sky-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Editar respuesta</span>
                      </button>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line break-words leading-relaxed">
                      {q.answer}
                    </p>
                  </div>
                )}

                {/* Answer Composer */}
                {showComposer && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">
                        <Sparkles className="w-3.5 h-3.5 text-[#0EA5E9]" />
                        <span>Plantillas rápidas:</span>
                      </span>
                      {QUICK_REPLY_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.label}
                          type="button"
                          onClick={() => handleApplyTemplate(q.id, tpl.text)}
                          className="min-h-[30px] px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-sky-50 dark:hover:bg-sky-950/50 border border-slate-200 dark:border-slate-700 hover:border-[#3E8DA0] text-[11px] font-semibold text-slate-700 dark:text-slate-300 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {tpl.label}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>Tu respuesta pública para este producto</span>
                        <span className="tabular-nums">
                          {draftValue.length}/{QUESTION_ANSWER_MAX_LEN}
                        </span>
                      </div>
                      <textarea
                        rows={3}
                        maxLength={QUESTION_ANSWER_MAX_LEN}
                        value={draftValue}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [q.id]: e.target.value,
                          }))
                        }
                        placeholder="Escribí una respuesta clara y amable..."
                        className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-hidden focus:border-[#0EA5E9] focus:ring-1 focus:ring-[#0EA5E9] resize-y"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        {!hasAnswer && q.notifyByEmail !== false && (
                          <>
                            <Mail className="w-3.5 h-3.5 text-[#0EA5E9]" />
                            <span>Se enviará aviso por email al comprador al responder.</span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {isEditing && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setDrafts((prev) => {
                                const next = { ...prev };
                                delete next[q.id];
                                return next;
                              });
                            }}
                            className="min-h-[38px] px-3.5 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg cursor-pointer"
                          >
                            Cancelar
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isSubmittingThis || !draftValue.trim()}
                          onClick={() => void handleSubmitAnswer(q)}
                          className="min-h-[38px] px-4 py-2 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-[#4BA2B6] text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                        >
                          {isSubmittingThis ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Send className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {isSubmittingThis
                              ? 'Publicando...'
                              : isEditing
                              ? 'Guardar cambios'
                              : q.notifyByEmail !== false
                              ? 'Responder y notificar'
                              : 'Publicar respuesta'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Moderation Actions Footer */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={isTogglingThis}
                    onClick={() => void handleToggleVisibility(q)}
                    className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                  >
                    {isTogglingThis ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isHidden ? (
                      <Eye className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    <span>{isHidden ? 'Mostrar en tienda' : 'Ocultar en tienda'}</span>
                  </button>

                  {!isConfirmingDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(q.id)}
                      className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Eliminar</span>
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 max-w-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 px-3 py-1.5 rounded-lg">
                      <span className="text-xs font-semibold text-rose-700 dark:text-rose-200">
                        ¿Eliminar definitiva?
                      </span>
                      <button
                        type="button"
                        disabled={isDeletingThis}
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[30px] px-2.5 py-1 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium rounded-md cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={isDeletingThis}
                        onClick={() => void handleDeleteQuestion(q.id)}
                        className="min-h-[30px] px-2.5 py-1 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-xs font-semibold rounded-md inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                      >
                        {isDeletingThis && <Loader2 className="w-3 h-3 animate-spin" />}
                        <span>Confirmar</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {(totalQuestionsPages > 1 || (hasMoreCloud && onLoadMoreCloud)) && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 text-xs">
              <span className="text-slate-600 dark:text-slate-300 tabular-nums">
                Mostrando{' '}
                <strong className="text-slate-900 dark:text-slate-100">
                  {questionsStartIdx + 1}–
                  {Math.min(
                    questionsStartIdx + ADMIN_QUESTIONS_PAGE_SIZE,
                    filteredQuestions.length
                  )}
                </strong>{' '}
                de{' '}
                <strong className="text-slate-900 dark:text-slate-100">
                  {filteredQuestions.length}
                </strong>{' '}
                preguntas
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {totalQuestionsPages > 1 && (
                  <>
                    <button
                      type="button"
                      disabled={safeQuestionsPage <= 1}
                      onClick={() => setQuestionsPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Anterior</span>
                    </button>
                    <span className="px-2.5 py-1 font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                      {safeQuestionsPage} / {totalQuestionsPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeQuestionsPage >= totalQuestionsPages}
                      onClick={() =>
                        setQuestionsPage((p) => Math.min(totalQuestionsPages, p + 1))
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <span>Siguiente</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                {hasMoreCloud &&
                  onLoadMoreCloud &&
                  safeQuestionsPage >= totalQuestionsPages && (
                    <button
                      type="button"
                      disabled={isLoadingMoreCloud}
                      onClick={onLoadMoreCloud}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-[#0284C7] dark:text-sky-300 font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {isLoadingMoreCloud && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      )}
                      <span>
                        {isLoadingMoreCloud ? 'Cargando...' : 'Cargar más de la nube'}
                      </span>
                    </button>
                  )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
