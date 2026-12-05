import React, { useState, useEffect } from 'react';
import { Mail } from 'lucide-react';

interface EmailNotificationSettingsProps {
  userEmail: string;
  subscribed: boolean;
  isSaving: boolean;
  error?: string;
  highlighted?: boolean;
  onToggleSubscribed: (nextSubscribed: boolean, emailOverride?: string) => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const EmailNotificationSettings: React.FC<EmailNotificationSettingsProps> = ({
  userEmail,
  subscribed,
  isSaving,
  error,
  highlighted = false,
  onToggleSubscribed,
}) => {
  const [guestEmail, setGuestEmail] = useState(userEmail);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (userEmail) {
      setGuestEmail(userEmail);
      setLocalError('');
    }
  }, [userEmail]);

  const effectiveError = error || localError;
  const hasKnownEmail = Boolean(userEmail.trim());

  const handleGuestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = guestEmail.trim();
    if (!EMAIL_REGEX.test(trimmed)) {
      setLocalError('Ingresá un correo electrónico válido.');
      return;
    }
    setLocalError('');
    onToggleSubscribed(true, trimmed);
  };

  return (
    <section
      aria-label="Novedades y ofertas por correo"
      className={`p-3.5 bg-slate-50 dark:bg-slate-800/70 border rounded-xs space-y-2.5 transition-all ${
        highlighted
          ? 'border-[#0EA5E9] ring-2 ring-[#0EA5E9]/20'
          : 'border-slate-200 dark:border-slate-700'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Mail className="w-4 h-4 text-[#0284C7] dark:text-sky-400 shrink-0" />
          <div className="min-w-0">
            <p
              id="email-pref-newsletter-label"
              className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug"
            >
              ¿Querés recibir novedades y ofertas por correo?
            </p>
            {hasKnownEmail && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {userEmail}
              </p>
            )}
          </div>
        </div>

        {hasKnownEmail && (
          <button
            type="button"
            role="switch"
            aria-checked={subscribed}
            aria-labelledby="email-pref-newsletter-label"
            disabled={isSaving}
            onClick={() => onToggleSubscribed(!subscribed)}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0EA5E9] ${
              isSaving ? 'opacity-60 cursor-wait' : 'cursor-pointer'
            } ${
              subscribed
                ? 'bg-[#0284C7] border-[#0284C7]'
                : 'bg-slate-300 dark:bg-slate-600 border-slate-300 dark:border-slate-600'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                subscribed ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        )}
      </div>

      {!hasKnownEmail && (
        <form onSubmit={handleGuestSubmit} className="flex items-center gap-2">
          <input
            type="email"
            value={guestEmail}
            onChange={(e) => {
              setGuestEmail(e.target.value);
              if (localError) setLocalError('');
            }}
            placeholder="tu@correo.com"
            aria-label="Correo electrónico"
            autoComplete="email"
            className="flex-1 min-h-[36px] px-3 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg text-xs focus:outline-hidden focus:border-[#0EA5E9]"
          />
          <button
            type="submit"
            disabled={isSaving}
            className="glass-btn-primary min-h-[36px] px-3.5 py-1.5 disabled:opacity-60 text-white text-xs font-bold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isSaving ? 'Guardando...' : 'Activar'}
          </button>
        </form>
      )}

      {effectiveError && (
        <p
          role="alert"
          className="text-[11px] font-semibold text-rose-600 dark:text-rose-400"
        >
          {effectiveError}
        </p>
      )}
    </section>
  );
};
