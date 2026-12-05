import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  PlugZap,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useFirebase } from '../FirebaseProvider';
import {
  AdminEmailIntegrationConfig,
  deleteAdminEmailIntegrationFromFirestore,
  fetchAdminEmailIntegrationFromFirestore,
  saveAdminEmailIntegrationToFirestore,
} from '../../services/firestoreSync';
import {
  EmailProviderPreference,
  EmailServiceStatus,
  fetchEmailServiceStatus,
  getEmailProviderLabel,
  saveEmailProviderConfigToServer,
  verifyEmailProviderApi,
} from '../../services/orderEmailNotifications';
import { workerFetchJson } from '../../utils/backgroundWorker';

interface AdminEmailCredentialsPanelProps {
  emailServiceStatus?: EmailServiceStatus;
  onEmailServiceStatusChange?: (next: EmailServiceStatus) => void;
  onOpenEmailTemplates?: () => void;
  showToast: (msg: string) => void;
}

const PROVIDER_OPTIONS: Array<{
  id: EmailProviderPreference;
  title: string;
  subtitle: string;
}> = [
  {
    id: 'resend',
    title: 'Resend API',
    subtitle: 'Recomendado · Envío moderno con onboarding@resend.dev o dominio propio',
  },
  {
    id: 'sendgrid',
    title: 'SendGrid API v3',
    subtitle: 'Infraestructura Twilio SendGrid con verificación de permisos mail.send',
  },
  {
    id: 'auto',
    title: 'Automático',
    subtitle: 'Usa Resend si está disponible y toma SendGrid como respaldo',
  },
];

export const AdminEmailCredentialsPanel: React.FC<
  AdminEmailCredentialsPanelProps
> = ({
  emailServiceStatus,
  onEmailServiceStatusChange,
  onOpenEmailTemplates,
  showToast,
}) => {
  const { firebaseUser, isCloudAdmin } = useFirebase();

  const [status, setStatus] = useState<EmailServiceStatus>(
    emailServiceStatus || {
      configured: false,
      provider: 'preview',
      providerPreference: 'auto',
      fromAddress: 'onboarding@resend.dev',
    }
  );
  const [providerPreference, setProviderPreference] =
    useState<EmailProviderPreference>(
      emailServiceStatus?.providerPreference || 'auto'
    );
  const [resendApiKeyInput, setResendApiKeyInput] = useState('');
  const [sendgridApiKeyInput, setSendgridApiKeyInput] = useState('');
  const [showResendKey, setShowResendKey] = useState(false);
  const [showSendgridKey, setShowSendgridKey] = useState(false);
  const [fromAddress, setFromAddress] = useState(
    emailServiceStatus?.fromAddress || ''
  );
  const [replyTo, setReplyTo] = useState(emailServiceStatus?.replyTo || '');

  const [savedDbConfig, setSavedDbConfig] =
    useState<AdminEmailIntegrationConfig | null>(null);
  const [isLoadingInitial, setIsLoadingInitial] = useState(true);
  const [verifyingProvider, setVerifyingProvider] = useState<
    'resend' | 'sendgrid' | null
  >(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const [verifyFeedback, setVerifyFeedback] = useState<{
    ok: boolean;
    provider?: 'resend' | 'sendgrid';
    message: string;
    domains?: string[];
  } | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [quickTestTo, setQuickTestTo] = useState(
    firebaseUser?.email || ''
  );
  const [isSendingQuickTest, setIsSendingQuickTest] = useState(false);
  const [quickTestResult, setQuickTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (emailServiceStatus) {
      setStatus(emailServiceStatus);
    }
  }, [emailServiceStatus]);

  useEffect(() => {
    let active = true;

    const loadInitial = async () => {
      setIsLoadingInitial(true);
      try {
        const [serverStatus, dbConfig] = await Promise.all([
          fetchEmailServiceStatus(),
          isCloudAdmin
            ? fetchAdminEmailIntegrationFromFirestore().catch(() => null)
            : Promise.resolve(null),
        ]);

        if (!active) return;

        setStatus(serverStatus);
        onEmailServiceStatusChange?.(serverStatus);

        if (dbConfig) {
          setSavedDbConfig(dbConfig);
          setProviderPreference(dbConfig.providerPreference);
          setFromAddress(dbConfig.fromAddress || serverStatus.fromAddress || '');
          setReplyTo(dbConfig.replyTo || serverStatus.replyTo || '');

          // If server restarted and lacks runtime keys stored in DB, hydrate server silently
          const needsHydration =
            (!serverStatus.hasResendKey && Boolean(dbConfig.resendApiKey)) ||
            (!serverStatus.hasSendgridKey && Boolean(dbConfig.sendgridApiKey));

          if (needsHydration) {
            const synced = await saveEmailProviderConfigToServer({
              providerPreference: dbConfig.providerPreference,
              resendApiKey: dbConfig.resendApiKey || undefined,
              sendgridApiKey: dbConfig.sendgridApiKey || undefined,
              fromAddress: dbConfig.fromAddress,
              replyTo: dbConfig.replyTo,
              verifyBeforeSave: false,
            });
            if (active && synced.ok && synced.status) {
              setStatus(synced.status);
              onEmailServiceStatusChange?.(synced.status);
            }
          }
        } else {
          setProviderPreference(serverStatus.providerPreference || 'auto');
          setFromAddress(
            serverStatus.fromAddress === 'onboarding@resend.dev'
              ? ''
              : serverStatus.fromAddress || ''
          );
          setReplyTo(serverStatus.replyTo || '');
        }
      } finally {
        if (active) setIsLoadingInitial(false);
      }
    };

    void loadInitial();
    return () => {
      active = false;
    };
  }, [isCloudAdmin]);

  const handleVerifyProvider = async (target: 'resend' | 'sendgrid') => {
    setVerifyFeedback(null);
    setSaveFeedback(null);
    setVerifyingProvider(target);

    try {
      const typedKey =
        target === 'resend'
          ? resendApiKeyInput.trim()
          : sendgridApiKeyInput.trim();
      const dbFallbackKey =
        target === 'resend'
          ? (savedDbConfig?.resendApiKey || '').trim()
          : (savedDbConfig?.sendgridApiKey || '').trim();
      const effectiveKey = typedKey || dbFallbackKey;

      const res = await verifyEmailProviderApi({
        provider: target,
        apiKey: effectiveKey || undefined,
      });

      if (!res.ok) {
        setVerifyFeedback({
          ok: false,
          provider: target,
          message:
            res.error ||
            `No se pudo verificar la conexión con ${
              target === 'resend' ? 'Resend' : 'SendGrid'
            }.`,
        });
        return;
      }

      setVerifyFeedback({
        ok: true,
        provider: target,
        message:
          res.detail ||
          `Conectividad verificada con ${
            target === 'resend' ? 'Resend' : 'SendGrid'
          }.`,
        domains: res.domains,
      });
      showToast(
        `Conexión verificada con ${target === 'resend' ? 'Resend' : 'SendGrid'}`
      );
    } finally {
      setVerifyingProvider(null);
    }
  };

  const handleSaveAndPersist = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveFeedback(null);
    setVerifyFeedback(null);
    setIsSaving(true);

    try {
      const effectiveResendKey =
        resendApiKeyInput.trim() || (savedDbConfig?.resendApiKey || '').trim();
      const effectiveSendgridKey =
        sendgridApiKeyInput.trim() ||
        (savedDbConfig?.sendgridApiKey || '').trim();

      const serverResult = await saveEmailProviderConfigToServer({
        providerPreference,
        resendApiKey: effectiveResendKey || undefined,
        sendgridApiKey: effectiveSendgridKey || undefined,
        fromAddress: fromAddress.trim(),
        replyTo: replyTo.trim(),
        verifyBeforeSave: true,
      });

      if (!serverResult.ok || !serverResult.status) {
        setSaveFeedback({
          ok: false,
          message:
            serverResult.error ||
            'La API del proveedor rechazó la validación. No se guardaron los cambios.',
        });
        return;
      }

      const nextStatus = serverResult.status;
      setStatus(nextStatus);
      onEmailServiceStatusChange?.(nextStatus);

      let persistedInDb = false;
      if (isCloudAdmin && firebaseUser) {
        const dbPayload: AdminEmailIntegrationConfig = {
          id: 'email',
          providerPreference,
          resendApiKey: effectiveResendKey,
          sendgridApiKey: effectiveSendgridKey,
          fromAddress: fromAddress.trim() || nextStatus.fromAddress,
          replyTo: replyTo.trim(),
          lastVerifiedAt:
            nextStatus.lastVerifiedAt || new Date().toISOString(),
          lastVerifiedProvider: nextStatus.provider,
          lastVerifiedDetail: nextStatus.lastVerifiedDetail || '',
        };
        await saveAdminEmailIntegrationToFirestore(dbPayload, firebaseUser.uid);
        setSavedDbConfig(dbPayload);
        persistedInDb = true;
      }

      setResendApiKeyInput('');
      setSendgridApiKeyInput('');
      setSaveFeedback({
        ok: true,
        message: persistedInDb
          ? `Conectividad verificada y configuración guardada en la base de datos (${getEmailProviderLabel(
              nextStatus.provider
            )}).`
          : `Conectividad verificada y aplicada en el servidor (${getEmailProviderLabel(
              nextStatus.provider
            )}).`,
      });
      showToast(
        persistedInDb
          ? 'Credenciales de email verificadas y guardadas en la base de datos'
          : 'Credenciales de email verificadas y activadas en el servidor'
      );
    } catch (err) {
      setSaveFeedback({
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'Error al guardar la configuración en la base de datos.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearSingleProviderKey = async (
    target: 'resend' | 'sendgrid'
  ) => {
    setSaveFeedback(null);
    setVerifyFeedback(null);
    setIsSaving(true);
    try {
      const serverRes = await saveEmailProviderConfigToServer({
        clearProvider: target,
      });
      if (!serverRes.ok || !serverRes.status) {
        setSaveFeedback({
          ok: false,
          message: serverRes.error || 'No se pudo limpiar la clave en el servidor.',
        });
        return;
      }
      setStatus(serverRes.status);
      onEmailServiceStatusChange?.(serverRes.status);

      if (target === 'resend') setResendApiKeyInput('');
      else setSendgridApiKeyInput('');

      if (isCloudAdmin && firebaseUser && savedDbConfig) {
        const updatedDb: AdminEmailIntegrationConfig = {
          ...savedDbConfig,
          providerPreference:
            serverRes.status.providerPreference || providerPreference,
          resendApiKey: target === 'resend' ? '' : savedDbConfig.resendApiKey || '',
          sendgridApiKey:
            target === 'sendgrid' ? '' : savedDbConfig.sendgridApiKey || '',
          lastVerifiedProvider: serverRes.status.provider,
        };
        await saveAdminEmailIntegrationToFirestore(updatedDb, firebaseUser.uid);
        setSavedDbConfig(updatedDb);
        setProviderPreference(updatedDb.providerPreference);
      }

      showToast(
        `Clave de ${target === 'resend' ? 'Resend' : 'SendGrid'} eliminada`
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearAllCredentials = async () => {
    setIsClearing(true);
    setSaveFeedback(null);
    setVerifyFeedback(null);
    try {
      const res = await saveEmailProviderConfigToServer({
        clearProvider: 'all',
      });
      if (res.status) {
        setStatus(res.status);
        onEmailServiceStatusChange?.(res.status);
      }
      if (isCloudAdmin) {
        await deleteAdminEmailIntegrationFromFirestore().catch(() => {});
      }
      setSavedDbConfig(null);
      setResendApiKeyInput('');
      setSendgridApiKeyInput('');
      setFromAddress('');
      setReplyTo('');
      setProviderPreference('auto');
      setConfirmClearOpen(false);
      showToast('Configuración de proveedores de email restablecida');
    } finally {
      setIsClearing(false);
    }
  };

  const quickTestAbortRef = useRef<AbortController | null>(null);
  const isEmailPanelMountedRef = useRef(true);

  useEffect(() => {
    isEmailPanelMountedRef.current = true;
    return () => {
      isEmailPanelMountedRef.current = false;
      if (quickTestAbortRef.current) {
        quickTestAbortRef.current.abort();
        quickTestAbortRef.current = null;
      }
    };
  }, []);

  const handleSendQuickTestEmail = async () => {
    setQuickTestResult(null);
    const targetEmail = quickTestTo.trim();
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setQuickTestResult({
        ok: false,
        message: 'Ingresá un correo electrónico de destino válido.',
      });
      return;
    }

    if (quickTestAbortRef.current) {
      quickTestAbortRef.current.abort();
    }
    const controller = new AbortController();
    quickTestAbortRef.current = controller;
    setIsSendingQuickTest(true);
    try {
      const response = await workerFetchJson<{
        ok?: boolean;
        provider?: string;
        mode?: string;
        messageId?: string;
        error?: string;
      }>('/api/email/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: targetEmail,
          statusOverride: 'En preparación',
        }),
        signal: controller.signal,
      });
      if (controller.signal.aborted || !isEmailPanelMountedRef.current) return;
      const data = response.data || {};
      if (!response.ok || data.ok === false) {
        setQuickTestResult({
          ok: false,
          message:
            data.error ||
            `El proveedor rechazó el envío de prueba (HTTP ${response.status}).`,
        });
        return;
      }
      setQuickTestResult({
        ok: true,
        message:
          data.mode === 'live'
            ? `Correo enviado vía ${
                data.provider === 'sendgrid' ? 'SendGrid' : 'Resend'
              } (ID: ${data.messageId || 'ok'}).`
            : 'Prueba ejecutada en modo vista previa (sin API Key activa).',
      });
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof DOMException && err.name === 'AbortError')
      ) {
        return;
      }
      if (isEmailPanelMountedRef.current) {
        setQuickTestResult({
          ok: false,
          message:
            err instanceof Error
              ? err.message
              : 'Error de red enviando correo de prueba.',
        });
      }
    } finally {
      if (isEmailPanelMountedRef.current) {
        setIsSendingQuickTest(false);
      }
    }
  };

  const effectiveHasResend =
    Boolean(status.hasResendKey) || Boolean(savedDbConfig?.resendApiKey);
  const effectiveHasSendgrid =
    Boolean(status.hasSendgridKey) || Boolean(savedDbConfig?.sendgridApiKey);

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Proveedores de Email (Resend / SendGrid)
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Configurá credenciales de API, verificá conectividad real y guardá los ajustes de correo en la base de datos.
          </p>
        </div>

        {onOpenEmailTemplates && (
          <button
            type="button"
            onClick={onOpenEmailTemplates}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0284C7] dark:text-sky-400 rounded-lg transition-colors cursor-pointer self-start sm:self-auto"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Ir a Plantillas de Email</span>
          </button>
        )}
      </div>

      {/* Live Status Summary */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {isLoadingInitial ? (
              <Loader2 className="w-5 h-5 animate-spin text-[#0EA5E9]" />
            ) : status.configured ? (
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
            ) : (
              <AlertCircle className="w-5 h-5 text-amber-500" />
            )}
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {isLoadingInitial
                  ? 'Consultando estado del servicio de correo...'
                  : status.configured
                  ? `Servicio activo: ${getEmailProviderLabel(status.provider)}`
                  : 'Servicio en modo Vista Previa (sin credenciales activas)'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Remitente: <span className="font-mono text-slate-700 dark:text-slate-200">{status.fromAddress}</span>
                {status.replyTo ? ` · Responder a: ${status.replyTo}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            {savedDbConfig && (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 font-semibold">
                <Database className="w-3.5 h-3.5" />
                <span>Guardado en BD</span>
              </span>
            )}
            <button
              type="button"
              onClick={async () => {
                const next = await fetchEmailServiceStatus();
                setStatus(next);
                onEmailServiceStatusChange?.(next);
                showToast('Estado del servicio de email actualizado');
              }}
              className="p-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
              title="Actualizar estado"
              aria-label="Actualizar estado"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {(status.lastVerifiedDetail || savedDbConfig?.lastVerifiedDetail) && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2">
            <span>
              Última verificación:{' '}
              <strong className="text-slate-800 dark:text-slate-100">
                {status.lastVerifiedDetail || savedDbConfig?.lastVerifiedDetail}
              </strong>
            </span>
            {(status.lastVerifiedAt || savedDbConfig?.lastVerifiedAt) && (
              <span className="text-[11px] text-slate-400 tabular-nums">
                {new Date(
                  status.lastVerifiedAt || savedDbConfig?.lastVerifiedAt || ''
                ).toLocaleString('es-AR')}
              </span>
            )}
          </div>
        )}
      </section>

      {/* Main Config Form */}
      <form onSubmit={handleSaveAndPersist} className="space-y-5">
        {/* Provider Preference */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <PlugZap className="w-4 h-4 text-[#0EA5E9]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              1. Proveedor Activo de Envío
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {PROVIDER_OPTIONS.map((opt) => {
              const selected = providerPreference === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setProviderPreference(opt.id)}
                  aria-pressed={selected}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
                    selected
                      ? 'border-[#0EA5E9] bg-sky-50/70 dark:bg-sky-950/40 ring-1 ring-[#0EA5E9]'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {opt.title}
                    </span>
                    {selected && (
                      <Check className="w-4 h-4 text-[#0EA5E9] shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {opt.subtitle}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Credentials Inputs + Connectivity Test */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5 text-xs">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <KeyRound className="w-4 h-4 text-[#EA580C]" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                2. Credenciales de API (Resend y SendGrid)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Solo accesibles para cuentas administradoras verificadas. Podés probar conectividad antes de guardar.
              </p>
            </div>
          </div>

          {/* Resend Card */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Resend API Key
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {effectiveHasResend
                    ? `Clave configurada (${
                        status.maskedResendKey || 'guardada en base de datos'
                      }) — dejá vacío para conservarla o pegá una nueva.`
                    : 'Obtenela en resend.com/api-keys (formato re_...).'}
                </p>
              </div>
              {effectiveHasResend && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleClearSingleProviderKey('resend')}
                  className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Quitar clave
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <input
                  type={showResendKey ? 'text' : 'password'}
                  value={resendApiKeyInput}
                  onChange={(e) => setResendApiKeyInput(e.target.value)}
                  placeholder={
                    effectiveHasResend
                      ? '•••••••••••••••• (clave guardada activa)'
                      : 're_xxxxxxxxxxxxxxxxxxxxxxxxxx'
                  }
                  autoComplete="off"
                  className="w-full pr-10 pl-3 py-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus:outline-hidden focus:border-[#0EA5E9]"
                />
                <button
                  type="button"
                  onClick={() => setShowResendKey((prev) => !prev)}
                  aria-label={showResendKey ? 'Ocultar clave Resend' : 'Mostrar clave Resend'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showResendKey ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>

              <button
                type="button"
                disabled={
                  verifyingProvider !== null ||
                  (!resendApiKeyInput.trim() && !effectiveHasResend)
                }
                onClick={() => void handleVerifyProvider('resend')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white dark:bg-slate-900 hover:bg-sky-50 dark:hover:bg-slate-800 disabled:opacity-50 border border-slate-300 dark:border-slate-700 text-[#0284C7] dark:text-sky-400 font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
              >
                {verifyingProvider === 'resend' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>Verificar conexión</span>
              </button>
            </div>
          </div>

          {/* SendGrid Card */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  SendGrid API Key
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {effectiveHasSendgrid
                    ? `Clave configurada (${
                        status.maskedSendgridKey || 'guardada en base de datos'
                      }) — dejá vacío para conservarla o pegá una nueva.`
                    : 'Creala en app.sendgrid.com > Settings > API Keys (formato SG....).'}
                </p>
              </div>
              {effectiveHasSendgrid && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleClearSingleProviderKey('sendgrid')}
                  className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Quitar clave
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <input
                  type={showSendgridKey ? 'text' : 'password'}
                  value={sendgridApiKeyInput}
                  onChange={(e) => setSendgridApiKeyInput(e.target.value)}
                  placeholder={
                    effectiveHasSendgrid
                      ? '•••••••••••••••• (clave guardada activa)'
                      : 'SG.xxxxxxxxxxxxxxxxxxxxxxxxxx'
                  }
                  autoComplete="off"
                  className="w-full pr-10 pl-3 py-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus:outline-hidden focus:border-[#0EA5E9]"
                />
                <button
                  type="button"
                  onClick={() => setShowSendgridKey((prev) => !prev)}
                  aria-label={
                    showSendgridKey ? 'Ocultar clave SendGrid' : 'Mostrar clave SendGrid'
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showSendgridKey ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>

              <button
                type="button"
                disabled={
                  verifyingProvider !== null ||
                  (!sendgridApiKeyInput.trim() && !effectiveHasSendgrid)
                }
                onClick={() => void handleVerifyProvider('sendgrid')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white dark:bg-slate-900 hover:bg-sky-50 dark:hover:bg-slate-800 disabled:opacity-50 border border-slate-300 dark:border-slate-700 text-[#0284C7] dark:text-sky-400 font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
              >
                {verifyingProvider === 'sendgrid' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>Verificar conexión</span>
              </button>
            </div>
          </div>

          {/* Sender From & Reply-To */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="space-y-1.5">
              <label
                htmlFor="email-cred-from"
                className="font-semibold text-slate-700 dark:text-slate-300 block"
              >
                Remitente configurado (From)
              </label>
              <input
                id="email-cred-from"
                type="text"
                value={fromAddress}
                onChange={(e) => setFromAddress(e.target.value)}
                placeholder="onboarding@resend.dev o El Pirata CBA <ventas@tudominio.com>"
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:border-[#0EA5E9]"
              />
              <p className="text-[11px] text-slate-400">
                En Resend podés dejar vacío para usar <span className="font-mono">onboarding@resend.dev</span> en pruebas.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="email-cred-replyto"
                className="font-semibold text-slate-700 dark:text-slate-300 block"
              >
                Correo de respuesta (Reply-To, opcional)
              </label>
              <input
                id="email-cred-replyto"
                type="email"
                value={replyTo}
                onChange={(e) => setReplyTo(e.target.value)}
                placeholder="consultas@elpiratacba.com"
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:border-[#0EA5E9]"
              />
              <p className="text-[11px] text-slate-400">
                A dónde llegan las respuestas cuando un cliente contesta un correo de pedido.
              </p>
            </div>
          </div>

          {verifyFeedback && (
            <div
              role={verifyFeedback.ok ? 'status' : 'alert'}
              className={`p-3.5 rounded-lg border space-y-1 ${
                verifyFeedback.ok
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              }`}
            >
              <div className="flex items-start gap-2">
                {verifyFeedback.ok ? (
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span className="font-semibold">{verifyFeedback.message}</span>
              </div>
              {verifyFeedback.domains && verifyFeedback.domains.length > 0 && (
                <p className="text-[11px] pl-6 opacity-90">
                  Dominios registrados: {verifyFeedback.domains.join(' · ')}
                </p>
              )}
            </div>
          )}

          {saveFeedback && (
            <div
              role={saveFeedback.ok ? 'status' : 'alert'}
              className={`p-3.5 rounded-lg border flex items-start gap-2 ${
                saveFeedback.ok
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              }`}
            >
              {saveFeedback.ok ? (
                <Check className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span className="font-semibold">{saveFeedback.message}</span>
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800">
            <div>
              {(effectiveHasResend || effectiveHasSendgrid || savedDbConfig) && (
                <>
                  {!confirmClearOpen ? (
                    <button
                      type="button"
                      onClick={() => setConfirmClearOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Restablecer credenciales</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-600 dark:text-slate-300">
                        ¿Borrar credenciales guardadas?
                      </span>
                      <button
                        type="button"
                        onClick={() => setConfirmClearOpen(false)}
                        className="px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-md text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={isClearing}
                        onClick={() => void handleClearAllCredentials()}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-md text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
                      >
                        {isClearing && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        )}
                        <span>Sí, borrar</span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-50 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Database className="w-4 h-4" />
              )}
              <span>
                {isSaving
                  ? 'Validando y guardando...'
                  : 'Verificar conexión y guardar en BD'}
              </span>
            </button>
          </div>
        </section>
      </form>

      {/* Quick End-to-End Email Delivery Test */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 text-xs">
        <div className="flex items-center gap-2">
          <Send className="w-4 h-4 text-[#0EA5E9]" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              3. Probar envío real de correo
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Dispará un correo de prueba con la configuración actualmente conectada para validar la entrega en bandeja.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="email"
            value={quickTestTo}
            onChange={(e) => setQuickTestTo(e.target.value)}
            placeholder="tucorreo@ejemplo.com"
            className="flex-1 px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:border-[#0EA5E9]"
          />
          <button
            type="button"
            disabled={isSendingQuickTest}
            onClick={() => void handleSendQuickTestEmail()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#0EA5E9] hover:bg-[#0284C7] disabled:opacity-50 text-white font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
          >
            {isSendingQuickTest ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>Enviar correo de prueba</span>
          </button>
        </div>

        {quickTestResult && (
          <p
            role={quickTestResult.ok ? 'status' : 'alert'}
            className={`font-semibold ${
              quickTestResult.ok
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {quickTestResult.message}
          </p>
        )}
      </section>
    </div>
  );
};
