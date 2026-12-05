import React, { useState } from 'react';
import { Download, Share, PlusSquare, X, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  fullWidth?: boolean;
  onAction?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  fullWidth = false,
  onAction,
}) => {
  const {
    canInstallNatively,
    isIOS,
    isStandalone,
    shouldShowInstallUI,
    promptInstall,
  } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isStandalone || !shouldShowInstallUI) {
    return null;
  }

  const handleClick = async () => {
    if (canInstallNatively) {
      await promptInstall();
      onAction?.();
      return;
    }
    if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-0 px-3 py-2 glass-btn-dark text-xs font-bold rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
          fullWidth ? 'w-full' : ''
        }`}
        title={isIOS ? 'Cómo instalar en iPhone / iPad' : 'Instalar aplicación'}
      >
        {isIOS ? (
          <Smartphone className="w-3.5 h-3.5 text-orange-300 shrink-0" />
        ) : (
          <Download className="w-3.5 h-3.5 text-orange-300 shrink-0" />
        )}
        <span>{compact ? 'Instalar' : 'Instalar App'}</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 glass-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full sm:max-w-sm glass-modal-shell rounded-t-3xl sm:rounded-2xl overflow-hidden pb-[max(1rem,env(safe-area-inset-bottom))] animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="glass-modal-header-brand px-5 py-3.5 flex items-center justify-between text-white">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Smartphone className="w-4 h-4" />
                <span>Instalar en iPhone / iPad</span>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="glass-btn-overlay min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center text-white cursor-pointer"
                aria-label="Cerrar guía"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm text-slate-700 dark:text-slate-300">
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Agregá <strong className="text-slate-900 dark:text-slate-100">El Pirata CBA</strong> a tu pantalla de inicio en iOS para abrir la tienda a pantalla completa y navegar más rápido:
              </p>

              <ol className="space-y-3 text-xs">
                <li className="flex items-start gap-3 p-3 bg-sky-50/80 dark:bg-sky-950/45 backdrop-blur-xs border border-sky-200/75 dark:border-sky-500/25 rounded-xl">
                  <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <div className="space-y-1">
                    <p className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                      <span>Tocá el botón Compartir</span>
                      <Share className="w-4 h-4 text-[#0284C7] dark:text-sky-400" />
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      Está en la barra inferior de Safari (ícono cuadrado con flecha hacia arriba).
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3 p-3 bg-orange-50/80 dark:bg-orange-950/45 backdrop-blur-xs border border-orange-200/75 dark:border-orange-500/25 rounded-xl">
                  <span className="w-6 h-6 rounded-full bg-[#EA580C] text-white font-bold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <div className="space-y-1">
                    <p className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                      <span>Elegí &ldquo;Agregar a inicio&rdquo;</span>
                      <PlusSquare className="w-4 h-4 text-[#EA580C] dark:text-orange-400" />
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      Deslizá hacia abajo en el menú y confirmá tocando <strong>Agregar</strong>.
                    </p>
                  </div>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] py-2.5 glass-btn-primary text-sm font-bold rounded-lg cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
