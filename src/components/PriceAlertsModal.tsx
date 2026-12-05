import React, { useState } from 'react';
import {
  X,
  BellRing,
  Bell,
  Check,
  Trash2,
  Clock,
  CheckCircle2,
  Mail,
  Eye,
} from 'lucide-react';
import {
  OrderNotificationItem,
  PushPermissionState,
} from '../services/pushNotifications';
import {
  OrderEmailLogItem,
  getEmailProviderLabel,
} from '../services/orderEmailNotifications';
import { EmailNotificationSettings } from './EmailNotificationSettings';

interface PriceAlertsModalProps {
  isOpen: boolean;
  onClose: () => void;
  pushSupported: boolean;
  pushPermission: PushPermissionState;
  pushEnabled: boolean;
  isSubscribingPush: boolean;
  pushError?: string | null;
  onEnablePush: () => void;
  onDisablePush: () => void;
  newsletterEmail: string;
  newsletterSubscribed: boolean;
  isSavingNewsletter: boolean;
  newsletterError?: string;
  onToggleNewsletter: (nextSubscribed: boolean, emailOverride?: string) => void;
  notifications: OrderNotificationItem[];
  onMarkAllRead: () => void;
  onDismissNotification?: (notificationId: string) => void;
  onClearNotifications: () => void;
  emailLogs?: OrderEmailLogItem[];
  onClearEmailLogs?: () => void;
}

export const PriceAlertsModal: React.FC<PriceAlertsModalProps> = ({
  isOpen,
  onClose,
  pushSupported,
  pushPermission,
  pushEnabled,
  isSubscribingPush,
  pushError,
  onEnablePush,
  onDisablePush,
  newsletterEmail,
  newsletterSubscribed,
  isSavingNewsletter,
  newsletterError,
  onToggleNewsletter,
  notifications,
  onMarkAllRead,
  onDismissNotification,
  onClearNotifications,
  emailLogs = [],
  onClearEmailLogs,
}) => {
  const [previewEmailLogId, setPreviewEmailLogId] = useState<string | null>(null);

  if (!isOpen) return null;

  const isPushActive = Boolean(pushEnabled && pushPermission === 'granted');
  const isPushBlocked = pushPermission === 'denied';
  const canTogglePush = pushSupported && !isPushBlocked && !isSubscribingPush;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto glass-modal-backdrop flex justify-center items-end sm:items-center p-0 sm:p-4 animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Notificaciones"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative glass-modal-shell w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl overflow-hidden max-h-[92dvh] flex flex-col animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
      >
        {/* Modal Header */}
        <div className="glass-modal-header-brand px-5 py-3.5 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-2 font-bold text-sm">
            <BellRing className="w-4 h-4 text-white shrink-0" />
            <span>Notificaciones</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="glass-btn-overlay min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4 overflow-y-auto flex-1 text-xs">
          {/* Push Notifications Question */}
          <section
            aria-label="Notificaciones"
            className="p-3.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xs space-y-2"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {isPushActive ? (
                  <BellRing className="w-4 h-4 text-[#0284C7] dark:text-sky-400 shrink-0" />
                ) : (
                  <Bell className="w-4 h-4 text-[#EA580C] dark:text-orange-400 shrink-0" />
                )}
                <div className="min-w-0">
                  <p
                    id="bell-push-switch-label"
                    className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug"
                  >
                    ¿Querés recibir notificaciones?
                  </p>
                  {!pushSupported ? (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Tu navegador no admite notificaciones.
                    </p>
                  ) : isPushBlocked ? (
                    <p className="text-[11px] text-rose-600 dark:text-rose-400">
                      Permiso bloqueado en la configuración del navegador.
                    </p>
                  ) : null}
                </div>
              </div>

              {pushSupported && !isPushBlocked && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={isPushActive}
                  aria-labelledby="bell-push-switch-label"
                  disabled={!canTogglePush}
                  onClick={() => {
                    if (!canTogglePush) return;
                    if (isPushActive) {
                      onDisablePush();
                    } else {
                      onEnablePush();
                    }
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0EA5E9] ${
                    !canTogglePush ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                  } ${
                    isPushActive
                      ? 'bg-[#0284C7] border-[#0284C7]'
                      : 'bg-slate-300 dark:bg-slate-600 border-slate-300 dark:border-slate-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                      isPushActive ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              )}
            </div>

            {pushError && (
              <p
                role="alert"
                className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 leading-snug"
              >
                {pushError}
              </p>
            )}
          </section>

          {/* Email Newsletter Question */}
          <EmailNotificationSettings
            userEmail={newsletterEmail}
            subscribed={newsletterSubscribed}
            isSaving={isSavingNewsletter}
            error={newsletterError}
            onToggleSubscribed={onToggleNewsletter}
          />

          {/* Notification History */}
          {notifications.length > 0 ? (
            <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-800 dark:text-slate-100 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Bell className="w-4 h-4 text-[#EA580C] dark:text-orange-400" />
                  <span>Historial de notificaciones ({notifications.length})</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    <Check className="w-3 h-3" />
                    <span>Marcar leídas</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClearNotifications}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Limpiar</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto">
                {notifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`p-3 rounded-xs border text-[11px] flex items-start justify-between gap-2 ${
                      notif.read
                        ? 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        : 'bg-sky-50/70 dark:bg-sky-950/40 border-sky-200 dark:border-sky-900/60 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        {!notif.read && (
                          <span className="w-2 h-2 rounded-full bg-[#EA580C] shrink-0" />
                        )}
                        <p className="font-bold text-slate-900 dark:text-slate-100 truncate">
                          {notif.title}
                        </p>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 leading-snug">
                        {notif.body}
                      </p>
                    </div>
                    <div className="flex items-start gap-2 shrink-0">
                      <div className="text-right space-y-1">
                        <span className="text-[10px] text-slate-400 flex items-center justify-end gap-1">
                          <Clock className="w-3 h-3" />
                          {notif.createdAt}
                        </span>
                        {notif.deliveredViaSW && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            Push
                          </span>
                        )}
                      </div>
                      {onDismissNotification && (
                        <button
                          type="button"
                          onClick={() => onDismissNotification(notif.id)}
                          aria-label="Quitar notificación"
                          title="Quitar esta notificación"
                          className="glass-btn-icon p-1.5 rounded-full text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : emailLogs.length === 0 ? (
            <p className="text-center py-4 text-[11px] text-slate-500 dark:text-slate-400">
              No tenés notificaciones recientes.
            </p>
          ) : null}

          {/* Email Notification History */}
          {emailLogs.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-800 dark:text-slate-100 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Correos enviados ({emailLogs.length})</span>
                </span>
                {onClearEmailLogs && (
                  <button
                    type="button"
                    onClick={onClearEmailLogs}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Limpiar</span>
                  </button>
                )}
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto">
                {emailLogs.map((log) => {
                  const isPreviewOpen = previewEmailLogId === log.id;
                  return (
                    <div
                      key={log.id}
                      className="p-3 rounded-xs border bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 space-y-2 text-[11px]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <p className="font-bold text-slate-900 dark:text-slate-100 truncate">
                            {log.subject}
                          </p>
                          <p className="text-slate-600 dark:text-slate-300 truncate">
                            Para: <span className="font-semibold">{log.to}</span> ·{' '}
                            {getEmailProviderLabel(log.provider)}
                          </p>
                          {log.skippedReason && (
                            <p className="text-amber-600 dark:text-amber-400 font-medium">
                              {log.skippedReason}
                            </p>
                          )}
                          {log.error && (
                            <p className="text-rose-600 dark:text-rose-400 font-medium">
                              {log.error}
                            </p>
                          )}
                        </div>
                        <div className="text-right shrink-0 space-y-1">
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded-xs text-[10px] font-bold ${
                              log.ok
                                ? log.mode === 'live'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                                  : 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300'
                                : 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                            }`}
                          >
                            {log.ok
                              ? log.mode === 'live'
                                ? 'Enviado'
                                : 'Vista previa'
                              : log.mode === 'skipped'
                                ? 'Omitido'
                                : 'Error'}
                          </span>
                          {log.htmlPreview && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewEmailLogId(isPreviewOpen ? null : log.id)
                              }
                              className="block ml-auto text-[10px] font-semibold text-[#0284C7] dark:text-sky-400 hover:underline cursor-pointer"
                            >
                              <span className="inline-flex items-center gap-0.5">
                                <Eye className="w-3 h-3" />
                                <span>{isPreviewOpen ? 'Ocultar' : 'Ver email'}</span>
                              </span>
                            </button>
                          )}
                        </div>
                      </div>

                      {isPreviewOpen && log.htmlPreview && (
                        <iframe
                          title={`Vista previa ${log.subject}`}
                          srcDoc={log.htmlPreview}
                          sandbox=""
                          className="w-full h-64 rounded-xs border border-slate-200 dark:border-slate-700 bg-white"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
