import React from 'react';
import { PackageCheck, Truck, ShieldCheck, Globe } from 'lucide-react';

export const BenefitsBar: React.FC = React.memo(() => {
  const benefits = [
    {
      icon: Globe,
      title: 'Importación Directa de China',
      description: 'Traemos artículos de fábrica sin intermediarios para darte el mejor margen.',
      accent: 'sky',
    },
    {
      icon: PackageCheck,
      title: 'Minorista y Mayorista',
      description: 'Comprá desde 1 unidad o armá tu pedido por bulto con descuentos especiales.',
      accent: 'orange',
    },
    {
      icon: Truck,
      title: 'Envíos a Todo el País',
      description: 'Despachamos rápido desde Córdoba a cualquier provincia con seguimiento.',
      accent: 'sky',
    },
    {
      icon: ShieldCheck,
      title: 'Garantía y Facturación',
      description: 'Operación segura, garantía directa y emisión de factura A o B.',
      accent: 'orange',
    },
  ];

  return (
    <section className="perf-section-auto max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
      <div className="glass-card-frame bg-white/75 dark:bg-slate-900/75 rounded-2xl border border-sky-100/90 dark:border-white/12 p-3 sm:p-4 transition-colors">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {benefits.map((benefit, idx) => {
            const Icon = benefit.icon;
            const isOrange = benefit.accent === 'orange';
            return (
              <div
                key={idx}
                className="flex items-start gap-3 p-3 sm:p-3.5 rounded-xl bg-white/60 dark:bg-slate-800/45 border border-white/80 dark:border-white/10 hover:border-sky-200/90 dark:hover:border-sky-400/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors"
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 backdrop-blur-md ${
                    isOrange
                      ? 'bg-orange-100/75 dark:bg-orange-950/55 text-[#EA580C] dark:text-orange-300 border border-orange-200/75 dark:border-orange-500/30 shadow-[0_4px_12px_-4px_rgba(234,88,12,0.22),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                      : 'bg-sky-100/75 dark:bg-sky-950/55 text-[#0284C7] dark:text-sky-300 border border-sky-200/80 dark:border-sky-500/30 shadow-[0_4px_12px_-4px_rgba(2,132,199,0.22),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="space-y-0.5">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-tight">
                    {benefit.title}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {benefit.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
});
