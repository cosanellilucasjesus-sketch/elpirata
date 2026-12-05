import React, { useSyncExternalStore } from 'react';
import { AlertTriangle, Check, X } from 'lucide-react';
import type { Product } from '../types';
import {
  dismissEmailErrorAlert,
  getNotificationSnapshot,
  subscribeNotifications,
} from '../utils/notificationBus';

interface NotificationOverlayProps {
  variant?: 'store' | 'admin';
  onUndoFavorite?: (product: Product) => void;
}

export const NotificationOverlay: React.FC<NotificationOverlayProps> = React.memo(
  ({ variant = 'store', onUndoFavorite }) => {
    const { toast, emailErrorAlert } = useSyncExternalStore(
      subscribeNotifications,
      getNotificationSnapshot,
      getNotificationSnapshot
    );

    const toastBottomClass =
      variant === 'admin'
        ? 'bottom-[max(1.25rem,env(safe-area-inset-bottom))]'
        : 'bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-5';

    return (
      <>
        {emailErrorAlert && (
          <div
            role="alert"
            className="fixed top-4 right-4 left-4 sm:left-auto sm:max-w-md z-[70] glass-alert-error text-white text-xs p-3.5 rounded-2xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2"
          >
            <div className="w-7 h-7 rounded-xl bg-rose-500/20 border border-rose-400/35 flex items-center justify-center shrink-0 mt-0.5">
              <AlertTriangle className="w-4 h-4 text-rose-300" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-bold text-rose-50">{emailErrorAlert.title}</p>
              <p className="text-rose-100/90 break-words leading-snug">
                {emailErrorAlert.message}
              </p>
              <p className="text-[11px] text-rose-200/80">
                Para: {emailErrorAlert.recipient} · {emailErrorAlert.provider}
              </p>
            </div>
            <button
              type="button"
              onClick={dismissEmailErrorAlert}
              aria-label="Cerrar alerta de error"
              className="glass-btn-overlay p-1.5 rounded-xl text-rose-200 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`fixed ${toastBottomClass} left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)] glass-toast-surface text-white text-xs font-medium px-3.5 py-2.5 rounded-2xl flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-2`}
          >
            <span className="w-5 h-5 rounded-lg bg-orange-500/20 border border-orange-400/40 flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5 text-orange-300" />
            </span>
            <span className="truncate">{toast.message}</span>
            {variant === 'store' && toast.undoFavorite && onUndoFavorite && (
              <button
                type="button"
                onClick={() => {
                  if (toast.undoFavorite) {
                    onUndoFavorite(toast.undoFavorite);
                  }
                }}
                className="ml-0.5 pl-2.5 border-l border-white/20 text-xs font-bold text-[#FFE600] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Deshacer
              </button>
            )}
          </div>
        )}
      </>
    );
  }
);

NotificationOverlay.displayName = 'NotificationOverlay';
