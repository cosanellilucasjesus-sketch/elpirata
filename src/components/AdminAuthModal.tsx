import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, CheckCircle2, RefreshCw, LogIn } from 'lucide-react';
import { useFirebase } from './FirebaseProvider';
import {
  checkUserIsAdmin,
  formatGoogleAuthError,
  PRIMARY_ADMIN_EMAIL,
} from '../firebase';

interface AdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUnlockAdmin: () => void;
}

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({
  isOpen,
  onClose,
  onUnlockAdmin,
}) => {
  const {
    firebaseUser,
    isCloudAdmin,
    isAuthActionPending,
    redirectAuthEvent,
    clearRedirectAuthEvent,
    signInWithGoogle,
  } = useFirebase();
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setError('');
    }
  }, [isOpen, firebaseUser?.uid, isCloudAdmin]);

  useEffect(() => {
    if (!isOpen || !redirectAuthEvent) return;
    if (redirectAuthEvent.errorMessage) {
      setError(redirectAuthEvent.errorMessage);
      clearRedirectAuthEvent();
      return;
    }
    if (redirectAuthEvent.intent === 'admin' && redirectAuthEvent.isAdmin) {
      clearRedirectAuthEvent();
      onUnlockAdmin();
      onClose();
    }
  }, [isOpen, redirectAuthEvent, clearRedirectAuthEvent, onUnlockAdmin, onClose]);

  if (!isOpen) return null;

  const handleGoogleAdminAuth = async () => {
    if (isAuthActionPending) return;
    setError('');
    try {
      const result = await signInWithGoogle('admin');
      if (result.redirected || !result.user) {
        return;
      }

      const user = result.user;
      if (!user.emailVerified) {
        setError('La cuenta de Google seleccionada no tiene el correo verificado.');
        return;
      }
      const verifiedAdmin = await checkUserIsAdmin(user);
      if (verifiedAdmin) {
        onUnlockAdmin();
        onClose();
      } else {
        setError(
          `La cuenta ${user.email || ''} no tiene permisos de administrador. Iniciá sesión con ${PRIMARY_ADMIN_EMAIL}.`
        );
      }
    } catch (err) {
      setError(formatGoogleAuthError(err));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto glass-modal-backdrop flex justify-center items-end sm:items-center p-0 sm:p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="relative glass-modal-shell w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl overflow-hidden pb-[max(0.75rem,env(safe-area-inset-bottom))] animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="glass-modal-header-brand px-5 py-3.5 flex items-center justify-between text-white">
          <div className="flex items-center gap-2 font-bold text-sm">
            <ShieldCheck className="w-4 h-4 text-white" />
            <span>Acceso Administrador</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="glass-btn-overlay min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center text-white cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-xs">
          {!isCloudAdmin ? (
            <div className="space-y-3">
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Para gestionar el catálogo, banners y pedidos sincronizados en todos tus dispositivos, iniciá sesión con la cuenta Google autorizada de administrador.
              </p>

              {firebaseUser && (
                <div className="p-2.5 rounded-xs bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-300 text-[11px]">
                  Sesión actual: <span className="font-bold">{firebaseUser.email}</span> (sin rol de administrador).
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="p-2.5 rounded-xs bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 font-semibold text-xs leading-snug"
                >
                  {error}
                </p>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="glass-btn-surface min-h-[44px] px-4 py-2.5 text-slate-700 dark:text-slate-200 font-bold rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isAuthActionPending}
                  onClick={() => void handleGoogleAdminAuth()}
                  className="glass-btn-primary flex-1 min-h-[44px] px-4 py-2.5 text-white font-bold text-xs rounded-lg disabled:opacity-60 cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4 shrink-0" />
                  <span>
                    {isAuthActionPending
                      ? 'Conectando...'
                      : firebaseUser
                      ? 'Cambiar a Google Admin'
                      : 'Ingresar con Google Admin'}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3 rounded-xs bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <span className="font-bold block">Administrador verificado</span>
                  <span className="text-[11px] opacity-90 truncate block">
                    {firebaseUser?.email}
                  </span>
                </div>
              </div>

              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Tu sesión de Google ya está autenticada como administrador. Podés abrir el panel directamente o cambiar de cuenta.
              </p>

              {error && (
                <p
                  role="alert"
                  className="p-2.5 rounded-xs bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 font-semibold text-xs leading-snug"
                >
                  {error}
                </p>
              )}

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onUnlockAdmin();
                    onClose();
                  }}
                  className="glass-btn-accent w-full min-h-[46px] px-4 py-2.5 text-white font-bold text-sm rounded-xl cursor-pointer flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Ingresar al Panel de Administrador</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isAuthActionPending}
                    onClick={() => void handleGoogleAdminAuth()}
                    className="glass-btn-subtle flex-1 min-h-[40px] px-3 py-2 text-[#0284C7] dark:text-sky-400 font-semibold rounded-lg cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                    <span>Cambiar cuenta Google</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="glass-btn-surface min-h-[40px] px-4 py-2 text-slate-700 dark:text-slate-200 font-bold rounded-lg cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
