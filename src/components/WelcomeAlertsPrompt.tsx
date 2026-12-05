import React, { useState, useEffect } from 'react';
import { Mail, X } from 'lucide-react';

interface WelcomeAlertsPromptProps {
  isOpen: boolean;
  defaultEmail?: string;
  canAskPush: boolean;
  onAccept: (email: string, enablePush: boolean) => Promise<void> | void;
  onDismiss: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const WelcomeAlertsPrompt: React.FC<WelcomeAlertsPromptProps> = ({
  isOpen,
  defaultEmail = '',
  canAskPush,
  onAccept,
  onDismiss,
}) => {
  const [email, setEmail] = useState(defaultEmail);
  const [alsoEnablePush, setAlsoEnablePush] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (defaultEmail && !email) {
      setEmail(defaultEmail);
    }
  }, [defaultEmail, email]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!EMAIL_REGEX.test(trimmed)) {
      setError('Ingresá un correo electrónico válido.');
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      await onAccept(trimmed, canAskPush && alsoEnablePush);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <aside
      role="dialog"
      aria-label="Novedades y ofertas por correo"
      className="fixed bottom-20 sm:bottom-5 left-3 right-3 sm:left-auto sm:right-5 sm:w-[380px] z-40 glass-modal-shell rounded-2xl p-4 shadow-xl border border-white/40 dark:border-white/15 animate-in fade-in slide-in-from-bottom-4 duration-200"
    >
      <div className="flex items-start justify-between gap-2.5 mb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#0284C7]/15 dark:bg-sky-500/20 text-[#0284C7] dark:text-sky-300 flex items-center justify-center shrink-0">
            <Mail className="w-4 h-4" />
          </div>
          <p className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug">
            ¿Querés recibir novedades y ofertas por correo?
          </p>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar"
          className="glass-btn-icon p-1.5 rounded-full text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-2.5">
        <input
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError('');
          }}
          placeholder="tu@correo.com"
          aria-label="Correo electrónico"
          autoComplete="email"
          className="w-full min-h-[38px] px-3 py-1.5 bg-white/85 dark:bg-slate-900/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300/80 dark:border-slate-700 rounded-lg text-xs focus:outline-hidden focus:border-[#0EA5E9]"
        />

        {canAskPush && (
          <label className="flex items-center gap-2 text-[11px] font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={alsoEnablePush}
              onChange={(e) => setAlsoEnablePush(e.target.checked)}
              className="h-4 w-4 rounded-xs border-slate-300 dark:border-slate-600 text-[#0284C7] focus:ring-[#0EA5E9]"
            />
            <span>También recibir notificaciones</span>
          </label>
        )}

        {error && (
          <p role="alert" className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-0.5">
          <button
            type="button"
            onClick={onDismiss}
            className="glass-btn-surface min-h-[36px] px-3 py-1.5 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg cursor-pointer"
          >
            Ahora no
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="glass-btn-primary min-h-[36px] px-4 py-1.5 disabled:opacity-60 text-white text-xs font-bold rounded-lg cursor-pointer"
          >
            {isSubmitting ? 'Guardando...' : 'Suscribirme'}
          </button>
        </div>
      </form>
    </aside>
  );
};
