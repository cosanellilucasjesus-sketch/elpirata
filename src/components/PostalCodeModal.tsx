import React, { useState, useEffect, useMemo } from 'react';
import { X, MapPin, Truck } from 'lucide-react';
import { StoreSettings } from '../data/adminMockData';
import {
  inferProvinceFromPostalCode,
  resolveShippingZone,
} from '../utils/shippingCalculator';

interface PostalCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPostalCode: string;
  onSavePostalCode: (cp: string) => void;
  storeSettings?: StoreSettings;
}

export const PostalCodeModal: React.FC<PostalCodeModalProps> = ({
  isOpen,
  onClose,
  currentPostalCode,
  onSavePostalCode,
  storeSettings,
}) => {
  const [cp, setCp] = useState(currentPostalCode);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setCp(currentPostalCode);
      setError('');
    }
  }, [isOpen, currentPostalCode]);

  const livePreview = useMemo(() => {
    const clean = cp.trim();
    if (clean.length < 4) return null;
    const province = inferProvinceFromPostalCode(clean);
    const zone = resolveShippingZone(clean, province, storeSettings);
    return { province, zone };
  }, [cp, storeSettings]);

  if (!isOpen) return null;

  const quickLocations = [
    { name: 'Córdoba Capital', code: '5000', note: 'Retiro o entrega en el día' },
    { name: 'Capital Federal (CABA)', code: '1425', note: 'Llega en 24/48 hs con FULL' },
    { name: 'Rosario (Santa Fe)', code: '2000', note: 'Llega en 24 a 48 hs' },
    { name: 'Mendoza Capital', code: '5500', note: 'Llega en 48 a 72 hs' },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = cp.trim();
    if (!cleaned || cleaned.length < 4) {
      setError('Ingresá un código postal válido (al menos 4 caracteres).');
      return;
    }
    onSavePostalCode(cleaned);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto glass-modal-backdrop flex justify-center items-end sm:items-center p-0 sm:p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="relative glass-modal-shell w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl overflow-hidden pb-[max(0.75rem,env(safe-area-inset-bottom))] animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="glass-modal-header-brand px-5 py-3.5 flex items-center justify-between text-white">
          <div className="flex items-center gap-2 font-bold text-sm">
            <MapPin className="w-4 h-4 text-white" />
            <span>Elegí dónde recibir tus compras</span>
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

        {/* Form Body */}
        <div className="p-5 space-y-4 text-xs">
          <p className="text-slate-600 dark:text-slate-300">
            Podrás ver costos de envío y plazos estimados según tu zona en todo el catálogo y checkout.
          </p>

          <form onSubmit={handleSubmit} className="space-y-2.5">
            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                Ingresá tu código postal:
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={8}
                  value={cp}
                  onChange={(e) => {
                    setCp(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Ej: 5000"
                  className="flex-1 min-h-[44px] px-3 py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xs text-base sm:text-sm font-semibold focus:outline-hidden focus:border-[#0EA5E9]"
                />
                <button
                  type="submit"
                  className="glass-btn-primary min-h-[44px] px-5 py-2 text-white font-bold rounded-lg cursor-pointer"
                >
                  Usar
                </button>
              </div>
              {error && <p className="text-red-600 dark:text-red-400 font-semibold mt-1">{error}</p>}
            </div>

            {livePreview && (
              <div className="p-3 rounded-xs bg-sky-50/80 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-900/60 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {livePreview.zone.name} · {livePreview.province}
                  </span>
                  <span className="font-extrabold text-[#EA580C] dark:text-orange-400 tabular-nums">
                    {livePreview.zone.cost > 0
                      ? `$${new Intl.NumberFormat('es-AR').format(livePreview.zone.cost)}`
                      : 'Gratis'}
                  </span>
                </div>
                <p className="text-[11px] text-[#0284C7] dark:text-sky-300 font-medium">
                  Plazo estimado: {livePreview.zone.estimatedDays}
                  {storeSettings?.freeShippingThreshold && storeSettings.freeShippingThreshold > 0
                    ? ` · Gratis desde $${new Intl.NumberFormat('es-AR').format(
                        storeSettings.freeShippingThreshold
                      )}`
                    : ''}
                </p>
              </div>
            )}
          </form>

          {/* Quick choices */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              Ubicaciones frecuentes:
            </span>
            <div className="space-y-1.5">
              {quickLocations.map((loc) => (
                <button
                  key={loc.code}
                  type="button"
                  onClick={() => {
                    onSavePostalCode(loc.code);
                    onClose();
                  }}
                  className={`w-full min-h-[48px] p-3 rounded-xl text-left flex items-center justify-between cursor-pointer ${
                    cp === loc.code
                      ? 'glass-btn-subtle text-[#0284C7] dark:text-sky-300'
                      : 'glass-btn-surface text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <div>
                    <span className="font-bold block">{loc.name}</span>
                    <span className="text-[11px] text-[#EA580C] dark:text-orange-400 flex items-center gap-1 mt-0.5">
                      <Truck className="w-3 h-3" />
                      <span>{loc.note}</span>
                    </span>
                  </div>
                  <span className="font-mono text-slate-400 dark:text-slate-500 font-medium">CP {loc.code}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
