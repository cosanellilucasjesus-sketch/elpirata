import React, { useState } from 'react';
import { X, Info, MapPin, Phone, MessageCircle, Mail, Clock, Instagram } from 'lucide-react';
import {
  DEFAULT_PIRATA_BUSINESS_INFO,
  PirataBusinessInfo,
  mergePirataBusinessInfo,
} from '../data/adminMockData';

interface FooterTopic {
  title: string;
  content: string;
}

const FOOTER_TOPICS: FooterTopic[] = [
  {
    title: 'Trabajá con nosotros',
    content:
      'En El Pirata CBA crecemos junto a revendedores, distribuidores y talento comercial en Córdoba y todo el país. Consultá por vacantes de logística y ventas mayoristas en nuestro depósito central.',
  },
  {
    title: 'Términos y condiciones',
    content:
      'Los precios publicados incluyen IVA. Emitimos Factura A o B según la condición fiscal de tu cuenta. Todas las compras cuentan con 30 días de cambio o devolución sin costo ante fallas de fábrica.',
  },
  {
    title: 'Cómo cuidamos tu privacidad',
    content:
      'Tus datos de contacto, DNI/CUIT y dirección se utilizan exclusivamente para coordinar envíos, emitir facturación y brindarte seguimiento posventa dentro de El Pirata CBA.',
  },
  {
    title: 'Accesibilidad',
    content:
      'Optimizamos nuestra plataforma para lectores de pantalla, navegación táctil en Android e iOS y alto contraste en todo el catálogo.',
  },
  {
    title: 'Información al usuario financiero',
    content:
      'Las operaciones con tarjeta de crédito, débito o saldo en cuenta cuentan con planes de cuotas transparentes informados antes de confirmar cada pedido.',
  },
  {
    title: 'Ayuda / PQR',
    content:
      '¿Necesitás asesoramiento mayorista o seguimiento de un pedido? Escribinos desde la sección de preguntas en cualquier producto o revisá el estado de tus pedidos dentro de Mi Cuenta.',
  },
  {
    title: 'Defensa del Consumidor',
    content:
      'Dirección General de Defensa del Consumidor y Lealtad Comercial de la Provincia de Córdoba · Ley 24.240 de Defensa del Consumidor.',
  },
  {
    title: 'Libro de quejas online',
    content:
      'Para registrar un reclamo formal o sugerencia de servicio, completá tu solicitud indicando el número de pedido (#PIR-...) y te responderemos dentro de las 24 horas hábiles.',
  },
];

interface FooterProps {
  businessInfo?: PirataBusinessInfo;
}

export const Footer: React.FC<FooterProps> = React.memo(({ businessInfo }) => {
  const [selectedTopic, setSelectedTopic] = useState<FooterTopic | null>(null);
  const info = mergePirataBusinessInfo(businessInfo || DEFAULT_PIRATA_BUSINESS_INFO);
  const whatsappDigits = info.whatsapp.replace(/\D+/g, '');
  const whatsappHref = whatsappDigits.length >= 8 ? `https://wa.me/${whatsappDigits}` : null;
  const instagramHandle = info.instagram.replace(/^@/, '').trim();
  const instagramHref = instagramHandle
    ? `https://instagram.com/${encodeURIComponent(instagramHandle)}`
    : null;

  return (
    <>
      <footer className="perf-section-auto relative glass-footer-shell mt-16 text-xs text-slate-600 dark:text-slate-300 transition-colors">
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-gradient-to-r from-[#0284C7]/75 via-[#38BDF8]/85 to-[#EA580C]/75"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-[max(2rem,env(safe-area-inset-bottom))] space-y-6">
          {/* Interactive Information Links (zero dead links) */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-medium text-slate-700 dark:text-slate-200">
            {FOOTER_TOPICS.map((topic) => (
              <button
                key={topic.title}
                type="button"
                onClick={() => setSelectedTopic(topic)}
                className={`min-h-[36px] text-left transition-colors underline-offset-4 hover:underline cursor-pointer ${
                  topic.title === 'Ayuda / PQR'
                    ? 'hover:text-[#EA580C] dark:hover:text-orange-400'
                    : 'hover:text-[#0284C7] dark:hover:text-sky-400'
                }`}
              >
                {topic.title}
              </button>
            ))}
          </div>

          {/* Store Physical Address & Contact Details */}
          <div className="border-t border-sky-200/70 dark:border-white/10 pt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-[11px] text-slate-600 dark:text-slate-300">
            <div className="flex items-start gap-2.5">
              <div className="glass-footer-icon w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400" />
              </div>
              <div>
                <p className="font-semibold text-slate-800 dark:text-slate-100">
                  {info.address}
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  {info.cityProvince}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="glass-footer-icon w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                <Phone className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400" />
              </div>
              <div className="space-y-0.5">
                {info.phone && (
                  <a
                    href={`tel:${info.phone.replace(/[^\d+]/g, '')}`}
                    className="block font-semibold text-slate-800 dark:text-slate-100 hover:text-[#0284C7] dark:hover:text-sky-400 tabular-nums"
                  >
                    Tel: {info.phone}
                  </a>
                )}
                {info.whatsapp && (
                  whatsappHref ? (
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 hover:underline font-medium tabular-nums"
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span>WhatsApp: {info.whatsapp}</span>
                    </a>
                  ) : (
                    <span className="block tabular-nums">WhatsApp: {info.whatsapp}</span>
                  )
                )}
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="glass-footer-icon w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                <Clock className="w-3.5 h-3.5 text-[#EA580C] dark:text-orange-400" />
              </div>
              <div>
                <p className="font-semibold text-slate-800 dark:text-slate-100">
                  Horarios de atención
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  {info.businessHours}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="glass-footer-icon w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                <Mail className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400" />
              </div>
              <div className="space-y-0.5 min-w-0">
                {info.email && (
                  <a
                    href={`mailto:${info.email}`}
                    className="block font-semibold text-slate-800 dark:text-slate-100 hover:text-[#0284C7] dark:hover:text-sky-400 truncate"
                  >
                    {info.email}
                  </a>
                )}
                {instagramHref && (
                  <a
                    href={instagramHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-[#0284C7] dark:hover:text-sky-400"
                  >
                    <Instagram className="w-3 h-3" />
                    <span>{info.instagram}</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Legal Disclaimer & Consumer Protection */}
          <div className="border-t border-sky-200/70 dark:border-white/10 pt-5 space-y-1.5 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            <p>
              Copyright © 1999-2026 {info.tradeName}. Todos los derechos reservados.
              {info.cuit ? ` · CUIT ${info.cuit}` : ''}
            </p>
            <p>
              {info.cityProvince}. Envíos minoristas y mayoristas a todo el país.
            </p>
          </div>
        </div>
      </footer>

      {selectedTopic && (
        <div
          className="fixed inset-0 z-50 glass-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in"
          onClick={() => setSelectedTopic(null)}
        >
          <div
            className="w-full sm:max-w-md glass-modal-shell rounded-t-3xl sm:rounded-2xl overflow-hidden pb-[max(1rem,env(safe-area-inset-bottom))] animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="glass-modal-header-brand px-5 py-3.5 flex items-center justify-between text-white">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Info className="w-4 h-4" />
                <span>{selectedTopic.title}</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTopic(null)}
                aria-label="Cerrar información"
                className="glass-btn-overlay min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              <p>{selectedTopic.content}</p>
              <button
                type="button"
                onClick={() => setSelectedTopic(null)}
                className="w-full min-h-[44px] py-2.5 glass-btn-primary font-bold rounded-lg cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
});
