import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Check,
  Code2,
  ExternalLink,
  Eye,
  Mail,
  Plus,
  RotateCcw,
  Send,
  Loader2,
  Power,
  FileText,
  KeyRound,
} from 'lucide-react';
import { Order } from '../../types';
import {
  PirataBusinessInfo,
  mergePirataBusinessInfo,
} from '../../data/adminMockData';
import {
  DEFAULT_ORDER_EMAIL_TEMPLATES,
  EMAIL_TEMPLATE_VARIABLES,
  ORDER_EMAIL_TEMPLATE_STATUSES,
  OrderEmailTemplate,
  OrderEmailTemplateStatus,
  OrderEmailTemplatesMap,
  cloneDefaultOrderEmailTemplates,
  mergeOrderEmailTemplates,
  renderOrderEmailPreview,
} from '../../utils/emailTemplates';
import {
  EmailServiceStatus,
  OrderEmailLogItem,
  getEmailProviderLabel,
} from '../../services/orderEmailNotifications';
import { ColorAlphaPicker } from './ColorAlphaPicker';
import { composeHexWithAlpha, splitColorAndAlpha } from '../../utils/badgeColors';

interface AdminEmailTemplatesEditorProps {
  templates?: OrderEmailTemplatesMap;
  storeName: string;
  businessInfo?: PirataBusinessInfo;
  orders: Order[];
  emailServiceStatus?: EmailServiceStatus;
  onSaveTemplates: (next: OrderEmailTemplatesMap) => void;
  onSendTestEmail?: (
    targetEmail: string,
    sampleOrder: Order,
    customTemplate: OrderEmailTemplate,
    statusOverride: OrderEmailTemplateStatus
  ) => Promise<OrderEmailLogItem | void>;
  onOpenBusinessInfo?: () => void;
  onOpenEmailCredentials?: () => void;
  showToast: (msg: string) => void;
}

type EditableField = 'subject' | 'headline' | 'body' | 'ctaLabel';

const FIELD_LABELS: Record<EditableField, string> = {
  subject: 'Asunto',
  headline: 'Encabezado',
  body: 'Cuerpo del mensaje',
  ctaLabel: 'Botón CTA',
};

const ACCENT_SWATCHES = [
  { color: '#D97706', label: 'Ámbar (Pendiente)' },
  { color: '#0284C7', label: 'Celeste (Preparación)' },
  { color: '#4F46E5', label: 'Índigo (Enviado)' },
  { color: '#059669', label: 'Esmeralda (Entregado)' },
  { color: '#E11D48', label: 'Carmesí (Cancelado)' },
  { color: '#EA580C', label: 'Naranja Marca' },
];

const FALLBACK_SAMPLE_ORDER: Order = {
  id: 'PIR-842910',
  items: [
    {
      product: {
        id: 'PIR-1001',
        title: 'Auriculares Bluetooth TWS Pro',
        price: 34900,
        currency: 'ARS',
        installments: { quantity: 6, amount: 5816, hasInterest: false },
        image: '',
        category: 'electronica',
        categoryLabel: 'Electrónica',
        condition: 'Nuevo',
        soldQuantity: 10,
        rating: 4.9,
        reviewCount: 42,
        isFull: true,
        freeShipping: true,
        shippingEstimation: 'Despacho desde Córdoba',
        stock: 25,
        seller: {
          name: 'EL PIRATA CBA',
          level: 'Importador Directo',
          reputationScore: 5,
          salesLast60Days: 120,
          goodAttention: true,
          dispatchOnTime: true,
        },
        specs: [],
        description: '',
      },
      quantity: 2,
    },
  ],
  total: 69800,
  shippingAddress: {
    fullName: 'Valentina Morales',
    street: 'Av. Colón 1480, Piso 4B',
    city: 'Córdoba Capital',
    postalCode: '5000',
    state: 'Córdoba',
  },
  customerEmail: 'valentina.morales@gmail.com',
  customerPhone: '+54 9 351 642-1190',
  paymentMethod: 'Mercado Pago (Dinero en cuenta)',
  createdAt: 'Hoy · 14:22',
  status: 'En preparación',
  trackingNumber: 'CBA-98410234',
};

export const AdminEmailTemplatesEditor: React.FC<AdminEmailTemplatesEditorProps> = ({
  templates,
  storeName,
  businessInfo,
  orders,
  emailServiceStatus,
  onSaveTemplates,
  onSendTestEmail,
  onOpenBusinessInfo,
  onOpenEmailCredentials,
  showToast,
}) => {
  const initialMerged = useMemo(() => mergeOrderEmailTemplates(templates), [templates]);
  const resolvedBusinessInfo = useMemo(
    () => mergePirataBusinessInfo(businessInfo),
    [businessInfo]
  );
  const [draft, setDraft] = useState<OrderEmailTemplatesMap>(initialMerged);
  const [selectedStatus, setSelectedStatus] =
    useState<OrderEmailTemplateStatus>('En preparación');
  const [activeField, setActiveField] = useState<EditableField>('body');
  const [previewMode, setPreviewMode] = useState<'html' | 'text'>('html');
  const [sampleOrderId, setSampleOrderId] = useState<string>(
    orders[0]?.id || FALLBACK_SAMPLE_ORDER.id
  );
  const [testEmail, setTestEmail] = useState<string>('');
  const [isSendingTest, setIsSendingTest] = useState(false);

  const subjectInputRef = useRef<HTMLInputElement>(null);
  const headlineInputRef = useRef<HTMLInputElement>(null);
  const bodyTextareaRef = useRef<HTMLTextAreaElement>(null);
  const ctaInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(mergeOrderEmailTemplates(templates));
  }, [templates]);

  useEffect(() => {
    if (orders.length > 0 && !orders.some((o) => o.id === sampleOrderId)) {
      setSampleOrderId(orders[0].id);
    }
  }, [orders, sampleOrderId]);

  const hasUnsavedChanges = useMemo(() => {
    return JSON.stringify(draft) !== JSON.stringify(initialMerged);
  }, [draft, initialMerged]);

  const activeTemplate = draft[selectedStatus];

  const availableSampleOrders = useMemo(() => {
    return orders.length > 0 ? orders.slice(0, 12) : [FALLBACK_SAMPLE_ORDER];
  }, [orders]);

  const activeSampleOrder = useMemo(() => {
    return (
      availableSampleOrders.find((o) => o.id === sampleOrderId) ||
      availableSampleOrders[0] ||
      FALLBACK_SAMPLE_ORDER
    );
  }, [availableSampleOrders, sampleOrderId]);

  const previousStatusForPreview = useMemo(() => {
    if (selectedStatus === 'Pendiente') return undefined;
    if (selectedStatus === 'En preparación') return 'Pendiente';
    if (selectedStatus === 'Enviado') return 'En preparación';
    if (selectedStatus === 'Entregado') return 'Enviado';
    return 'Pendiente';
  }, [selectedStatus]);

  const renderedPreview = useMemo(() => {
    return renderOrderEmailPreview({
      template: activeTemplate,
      order: activeSampleOrder,
      newStatus: selectedStatus,
      previousStatus: previousStatusForPreview,
      storeName,
      businessInfo: resolvedBusinessInfo,
      appBaseUrl: typeof window !== 'undefined' ? window.location.origin : '',
    });
  }, [
    activeTemplate,
    activeSampleOrder,
    selectedStatus,
    previousStatusForPreview,
    storeName,
    resolvedBusinessInfo,
  ]);

  const updateCurrentTemplate = (patch: Partial<OrderEmailTemplate>) => {
    setDraft((prev) => ({
      ...prev,
      [selectedStatus]: {
        ...prev[selectedStatus],
        ...patch,
      },
    }));
  };

  const getFieldElement = (
    field: EditableField
  ): HTMLInputElement | HTMLTextAreaElement | null => {
    if (field === 'subject') return subjectInputRef.current;
    if (field === 'headline') return headlineInputRef.current;
    if (field === 'ctaLabel') return ctaInputRef.current;
    return bodyTextareaRef.current;
  };

  const handleInsertVariable = (token: string) => {
    const field = activeField;
    const el = getFieldElement(field);
    const currentValue = String(activeTemplate[field] || '');

    if (el && typeof el.selectionStart === 'number' && typeof el.selectionEnd === 'number') {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const nextValue =
        currentValue.slice(0, start) + token + currentValue.slice(end);
      updateCurrentTemplate({ [field]: nextValue } as Partial<OrderEmailTemplate>);

      window.requestAnimationFrame(() => {
        const refreshed = getFieldElement(field);
        if (refreshed) {
          refreshed.focus();
          const cursorPos = start + token.length;
          refreshed.setSelectionRange(cursorPos, cursorPos);
        }
      });
    } else {
      const separator =
        currentValue.length > 0 && !currentValue.endsWith(' ') && !currentValue.endsWith('\n')
          ? ' '
          : '';
      updateCurrentTemplate({
        [field]: `${currentValue}${separator}${token}`,
      } as Partial<OrderEmailTemplate>);
    }
  };

  const handleResetStatusTemplate = () => {
    setDraft((prev) => ({
      ...prev,
      [selectedStatus]: { ...DEFAULT_ORDER_EMAIL_TEMPLATES[selectedStatus] },
    }));
    showToast(`Plantilla "${selectedStatus}" restaurada a valores originales`);
  };

  const handleResetAllTemplates = () => {
    setDraft(cloneDefaultOrderEmailTemplates());
    showToast('Todas las plantillas de email restauradas a valores predeterminados');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = mergeOrderEmailTemplates(draft);
    onSaveTemplates(cleaned);
    showToast('Plantillas de email guardadas y sincronizadas');
  };

  const handleTriggerTestEmail = async () => {
    if (!onSendTestEmail) return;
    const target = testEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      showToast('Ingresá un correo electrónico válido para enviar la prueba');
      return;
    }
    setIsSendingTest(true);
    try {
      await onSendTestEmail(target, activeSampleOrder, activeTemplate, selectedStatus);
    } finally {
      setIsSendingTest(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Plantillas de Email por Estado
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Personalizá asunto, encabezado y cuerpo para cada estado de pedido usando variables dinámicas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          {hasUnsavedChanges && (
            <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 mr-1">
              Cambios sin guardar
            </span>
          )}
          <button
            type="button"
            onClick={handleResetAllTemplates}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restaurar todas</span>
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Guardar Plantillas</span>
          </button>
        </div>
      </div>

      {/* Synced Business Info Banner */}
      <div className="bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/60 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <Building2 className="w-4 h-4 text-[#0284C7] dark:text-sky-400 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-700 dark:text-slate-300 min-w-0">
            <p className="font-bold text-slate-900 dark:text-slate-100">
              Datos del Pirata sincronizados en cada correo:{' '}
              <span className="text-[#0284C7] dark:text-sky-400">
                {resolvedBusinessInfo.tradeName}
              </span>
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 break-words">
              Respuesta (Reply-To):{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {resolvedBusinessInfo.email || 'No definido'}
              </strong>
              {' · '}WhatsApp:{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {resolvedBusinessInfo.whatsapp || resolvedBusinessInfo.phone || 'No definido'}
              </strong>
              {' · '}Dirección:{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {resolvedBusinessInfo.address}
              </strong>
            </p>
          </div>
        </div>
        {onOpenBusinessInfo && (
          <button
            type="button"
            onClick={onOpenBusinessInfo}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-800 text-[#0284C7] dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/40 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
          >
            <span>Editar Datos del Pirata</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Order Status Selector Tabs */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2 flex items-center gap-1.5 overflow-x-auto">
        {ORDER_EMAIL_TEMPLATE_STATUSES.map((status) => {
          const isActive = selectedStatus === status;
          const tpl = draft[status];
          return (
            <button
              key={status}
              type="button"
              onClick={() => setSelectedStatus(status)}
              className={`min-h-[38px] px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 cursor-pointer ${
                isActive
                  ? 'bg-transparent border border-[#4BA2B6] text-[#4BA2B6]'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{
                  backgroundColor: isActive ? '#ffffff' : tpl.accentColor,
                }}
              />
              <span>{status}</span>
              {!tpl.enabled && (
                <span
                  className={`text-[10px] font-bold ${
                    isActive
                      ? 'text-white/85'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  (Pausado)
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Split Workspace: Editor (Left) + Live Preview (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Editor & Variable Chips */}
        <div className="xl:col-span-7 min-w-0 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
            {/* Status Active Toggle + Reset single */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={activeTemplate.enabled}
                  onClick={() =>
                    updateCurrentTemplate({ enabled: !activeTemplate.enabled })
                  }
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer shrink-0 ${
                    activeTemplate.enabled
                      ? 'bg-[#4BA2B6]'
                      : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      activeTemplate.enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <Power className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      Envío automático para &ldquo;{selectedStatus}&rdquo;:{' '}
                      {activeTemplate.enabled ? 'Activo' : 'Pausado'}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {activeTemplate.enabled
                      ? 'Se enviará automáticamente cuando un pedido cambie a este estado.'
                      : 'No se enviará automáticamente en cambios de estado (podés seguir probándolo manualmente).'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleResetStatusTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restaurar estado</span>
              </button>
            </div>

            {/* Interactive Dynamic Variables Bar */}
            <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-lg p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5 text-[#0EA5E9]" />
                  <span>Variables disponibles (clic para insertar)</span>
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  Insertando en:{' '}
                  <strong className="text-[#0284C7] dark:text-sky-400">
                    {FIELD_LABELS[activeField]}
                  </strong>
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {EMAIL_TEMPLATE_VARIABLES.map((v) => (
                  <button
                    key={v.key}
                    type="button"
                    onClick={() => handleInsertVariable(v.token)}
                    title={`${v.label} · Ej: ${v.example}`}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-[#3E8DA0] hover:text-[#0284C7] dark:hover:text-sky-300 text-[11px] font-mono text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3 h-3 text-[#0EA5E9]" />
                    <span>{v.token}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Subject Field */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="email-tpl-subject"
                  className="text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  Asunto del correo (Subject)
                </label>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {activeTemplate.subject.length}/300
                </span>
              </div>
              <input
                ref={subjectInputRef}
                id="email-tpl-subject"
                type="text"
                maxLength={300}
                required
                value={activeTemplate.subject}
                onFocus={() => setActiveField('subject')}
                onChange={(e) => updateCurrentTemplate({ subject: e.target.value })}
                placeholder="Ej: Estamos preparando tu pedido #{{numero_pedido}} — {{tienda_nombre}}"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
              />
            </div>

            {/* Headline Field */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="email-tpl-headline"
                  className="text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  Título / Encabezado del mensaje
                </label>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {activeTemplate.headline.length}/240
                </span>
              </div>
              <input
                ref={headlineInputRef}
                id="email-tpl-headline"
                type="text"
                maxLength={240}
                required
                value={activeTemplate.headline}
                onFocus={() => setActiveField('headline')}
                onChange={(e) => updateCurrentTemplate({ headline: e.target.value })}
                placeholder="Ej: Tu pedido está en preparación"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
              />
            </div>

            {/* Body Field */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="email-tpl-body"
                  className="text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  Cuerpo del mensaje
                </label>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {activeTemplate.body.length}/3000
                </span>
              </div>
              <textarea
                ref={bodyTextareaRef}
                id="email-tpl-body"
                rows={7}
                maxLength={3000}
                required
                value={activeTemplate.body}
                onFocus={() => setActiveField('body')}
                onChange={(e) => updateCurrentTemplate({ body: e.target.value })}
                placeholder="Hola {{cliente_nombre}}, ..."
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs sm:text-sm leading-relaxed text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9] resize-y"
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Los saltos de línea se conservan automáticamente en el correo HTML y en texto plano. Debajo del cuerpo se adjuntará el resumen del pedido y los artículos.
              </p>
            </div>

            {/* CTA Label + Accent Color */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-1.5">
                <label
                  htmlFor="email-tpl-cta"
                  className="text-xs font-bold text-slate-800 dark:text-slate-200 block"
                >
                  Texto del botón de seguimiento
                </label>
                <input
                  ref={ctaInputRef}
                  id="email-tpl-cta"
                  type="text"
                  maxLength={120}
                  value={activeTemplate.ctaLabel}
                  onFocus={() => setActiveField('ctaLabel')}
                  onChange={(e) => updateCurrentTemplate({ ctaLabel: e.target.value })}
                  placeholder="Ver seguimiento del pedido"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
                />
              </div>

              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                  Color de etiqueta de estado
                </span>
                {(() => {
                  const { hex: currentHex, opacity: currentOpacity } =
                    splitColorAndAlpha(activeTemplate.accentColor, '#0284C7');
                  return (
                    <>
                      <div className="flex items-center gap-2 pt-1">
                        {ACCENT_SWATCHES.map((swatch) => {
                          const selected =
                            currentHex.toLowerCase() === swatch.color.toLowerCase();
                          return (
                            <button
                              key={swatch.color}
                              type="button"
                              title={swatch.label}
                              onClick={() =>
                                updateCurrentTemplate({
                                  accentColor: composeHexWithAlpha(
                                    swatch.color,
                                    currentOpacity
                                  ),
                                })
                              }
                              className={`w-7 h-7 rounded-md border-2 transition-transform cursor-pointer ${
                                selected
                                  ? 'border-slate-900 dark:border-white scale-110'
                                  : 'border-transparent hover:scale-105'
                              }`}
                              style={{ backgroundColor: swatch.color }}
                            />
                          );
                        })}
                      </div>
                      <ColorAlphaPicker
                        compact
                        label="Color y transparencia personalizados"
                        value={activeTemplate.accentColor}
                        defaultHex="#0284C7"
                        onChange={(next) =>
                          updateCurrentTemplate({ accentColor: next })
                        }
                      />
                    </>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* Send Test Email Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#0EA5E9]" />
                <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Enviar prueba con esta plantilla
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Proveedor:{' '}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {getEmailProviderLabel(emailServiceStatus?.provider || 'preview')}
                  </strong>
                </span>
                {onOpenEmailCredentials && (
                  <button
                    type="button"
                    onClick={onOpenEmailCredentials}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <KeyRound className="w-3 h-3 text-[#0EA5E9]" />
                    <span>Configurar API</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="tucorreo@ejemplo.com"
                className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:border-[#0EA5E9]"
              />
              <button
                type="button"
                disabled={isSendingTest || !onSendTestEmail}
                onClick={() => void handleTriggerTestEmail()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 disabled:opacity-50 text-[#4BA2B6] text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
              >
                {isSendingTest ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Enviar prueba ({selectedStatus})</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Real-Time Preview */}
        <div className="xl:col-span-5 min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3 xl:sticky xl:top-20">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#0EA5E9]" />
              <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Vista previa en tiempo real
              </h3>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
              <button
                type="button"
                onClick={() => setPreviewMode('html')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                  previewMode === 'html'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                HTML
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('text')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1 ${
                  previewMode === 'text'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <FileText className="w-3 h-3" />
                <span>Texto</span>
              </button>
            </div>
          </div>

          {/* Sample Order Selector */}
          <div className="flex items-center gap-2">
            <label
              htmlFor="preview-sample-order"
              className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0"
            >
              Datos de prueba:
            </label>
            <select
              id="preview-sample-order"
              value={activeSampleOrder.id}
              onChange={(e) => setSampleOrderId(e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-[#0EA5E9]"
            >
              {availableSampleOrders.map((ord) => (
                <option key={ord.id} value={ord.id}>
                  #{ord.id} — {ord.shippingAddress.fullName}
                </option>
              ))}
            </select>
          </div>

          {/* Interpolated Subject Line */}
          <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 space-y-0.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Asunto renderizado
            </span>
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 break-words">
              {renderedPreview.subject}
            </p>
          </div>

          {previewMode === 'html' ? (
            <iframe
              title={`Vista previa de correo para estado ${selectedStatus}`}
              srcDoc={renderedPreview.html}
              sandbox=""
              className="w-full h-[540px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100"
            />
          ) : (
            <pre className="w-full h-[540px] overflow-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3.5 text-xs font-mono leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words">
              {renderedPreview.text}
            </pre>
          )}
        </div>
      </div>
    </form>
  );
};
