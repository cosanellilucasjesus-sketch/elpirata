import React from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { FirebaseProvider } from './components/FirebaseProvider.tsx';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    registerSW({
      immediate: true,
      onOfflineReady() {
        // App cached for offline use
      },
    });
  } else {
    // Clean up any stale dev-sw.js or workbox cache from earlier builds, then register /sw-push-dev.js (no fetch cache)
    const activeScript = navigator.serviceWorker.controller?.scriptURL || '';
    const hadStaleWorkbox = activeScript.includes('dev-sw.js');

    navigator.serviceWorker
      .getRegistrations()
      .then(async (registrations) => {
        const staleRegs = registrations.filter((reg) => {
          const url = reg.active?.scriptURL || reg.installing?.scriptURL || reg.waiting?.scriptURL || '';
          return url && !url.endsWith('/sw-push-dev.js');
        });
        await Promise.all(staleRegs.map((reg) => reg.unregister()));

        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }

        if (hadStaleWorkbox) {
          window.location.reload();
          return;
        }

        const hasPushSw = registrations.some((reg) => {
          const url = reg.active?.scriptURL || reg.installing?.scriptURL || reg.waiting?.scriptURL || '';
          return url.endsWith('/sw-push-dev.js');
        });

        if (!hasPushSw) {
          await navigator.serviceWorker.register('/sw-push-dev.js', { scope: '/' });
        }
      })
      .catch(() => {});
  }
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : String(error),
    };
  }

  render() {
    if (this.state.hasError) {
      const isQuotaError =
        this.state.errorMessage.includes('Quota exceeded') ||
        this.state.errorMessage.includes('resource-exhausted');

      return (
        <div className="min-h-screen bg-[#F4F8FB] flex items-center justify-center p-6 font-sans">
          <div className="max-w-md w-full bg-white border border-sky-200 rounded-xl p-6 text-center space-y-4 shadow-lg">
            <h1 className="text-lg font-extrabold text-slate-900">
              EL PIRATA CBA
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isQuotaError
                ? 'Se alcanzó el límite diario gratuito de lecturas/escrituras de la base de datos. La cuota se restablece mañana.'
                : 'Ocurrió un inconveniente al sincronizar o cargar los datos de la tienda.'}
            </p>
            {this.state.errorMessage && !isQuotaError && (
              <p className="text-[11px] font-mono text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2 break-words text-left">
                {this.state.errorMessage.slice(0, 240)}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2.5 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-xs font-bold rounded-lg cursor-pointer"
              >
                Reintentar
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    Object.keys(localStorage)
                      .filter((k) => k.startsWith('pirata_'))
                      .forEach((k) => localStorage.removeItem(k));
                  } catch {}
                  window.location.reload();
                }}
                className="px-4 py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
              >
                Limpiar caché local
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <FirebaseProvider>
      <App />
    </FirebaseProvider>
  </AppErrorBoundary>
);
