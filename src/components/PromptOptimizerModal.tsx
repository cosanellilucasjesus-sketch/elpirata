import React, { useState } from 'react';
import { 
  X, 
  Sparkles, 
  Copy, 
  Check, 
  Code, 
  Layers, 
  ShieldAlert, 
  ArrowRight, 
  FileText, 
  Cpu
} from 'lucide-react';
import { 
  optimizeMercadoLibrePrompt, 
  PRESET_PROMPTS, 
  PromptOptimizationResult 
} from '../utils/promptOptimizer';

interface PromptOptimizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCategoryFilter: (category: string) => void;
}

export const PromptOptimizerModal: React.FC<PromptOptimizerModalProps> = ({
  isOpen,
  onClose,
  onSelectCategoryFilter,
}) => {
  if (!isOpen) return null;

  const [inputPrompt, setInputPrompt] = useState(
    'Quiero una aplicación estilo Mercado Libre con productos tecnológicos, buscador con filtros, envío FULL gratis, reputación de vendedor MercadoLíder Platinum, carrito de compras y checkout simulado con Mercado Pago.'
  );

  const [result, setResult] = useState<PromptOptimizationResult>(() =>
    optimizeMercadoLibrePrompt(inputPrompt)
  );

  const [activeTab, setActiveTab] = useState<'prompt' | 'architecture' | 'checklist'>('prompt');
  const [copied, setCopied] = useState(false);

  const handleOptimize = (customText?: string) => {
    const textToOptimize = customText !== undefined ? customText : inputPrompt;
    const res = optimizeMercadoLibrePrompt(textToOptimize);
    setResult(res);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result.optimizedPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSelectPreset = (presetText: string) => {
    setInputPrompt(presetText);
    handleOptimize(presetText);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-2xs flex justify-center items-center p-3 sm:p-6 animate-in fade-in">
      <div className="relative bg-white w-full max-w-4xl rounded-xs shadow-2xl border border-slate-200 overflow-hidden my-4 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0369A1] via-[#0284C7] to-[#EA580C] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-white text-[#EA580C] flex items-center justify-center font-bold shadow-xs">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>Optimizador de Prompt: El Pirata / E-Commerce</span>
                <span className="text-[10px] bg-white text-[#EA580C] font-extrabold px-1.5 py-0.5 rounded-xs uppercase">
                  PRO
                </span>
              </h3>
              <p className="text-xs text-sky-100">
                Estructuración para generar aplicaciones de e-commerce de alto impacto
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-1 rounded-xs transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Preset templates selector */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-700 block">
              Elegir una plantilla de prompt base:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {PRESET_PROMPTS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => handleSelectPreset(p.rawPrompt)}
                  className="p-3 text-left border border-slate-200 hover:border-[#3E8DA0] hover:bg-blue-50/40 rounded-xs transition-all text-xs space-y-1"
                >
                  <span className="font-bold text-slate-900 block leading-tight">
                    {p.title}
                  </span>
                  <span className="text-slate-500 line-clamp-2 text-[11px] leading-tight block">
                    {p.description}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* User Input Prompt */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700">
                Tu idea o prompt inicial:
              </label>
              <button
                onClick={() => handleOptimize()}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-xs font-bold rounded-xs transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Re-optimizar ahora</span>
              </button>
            </div>

            <textarea
              rows={3}
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              placeholder="Ingresá acá tu prompt o requisitos para la aplicación estilo Mercado Libre..."
              className="w-full p-3 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xs focus:outline-hidden focus:border-[#0EA5E9] focus:ring-1 focus:ring-[#0EA5E9]"
            />
          </div>

          {/* Optimization Results Navigation Tabs */}
          <div className="border-b border-slate-200 flex items-center justify-between">
            <div className="flex gap-4 text-xs font-semibold">
              <button
                onClick={() => setActiveTab('prompt')}
                className={`pb-2.5 flex items-center gap-1.5 border-b-2 transition-colors ${
                  activeTab === 'prompt'
                    ? 'border-[#4BA2B6] text-[#0EA5E9]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>Prompt Optimizado Final</span>
              </button>

              <button
                onClick={() => setActiveTab('architecture')}
                className={`pb-2.5 flex items-center gap-1.5 border-b-2 transition-colors ${
                  activeTab === 'architecture'
                    ? 'border-[#4BA2B6] text-[#0EA5E9]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>Stack & Arquitectura</span>
              </button>

              <button
                onClick={() => setActiveTab('checklist')}
                className={`pb-2.5 flex items-center gap-1.5 border-b-2 transition-colors ${
                  activeTab === 'checklist'
                    ? 'border-[#4BA2B6] text-[#0EA5E9]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>Funcionalidades en Vivo</span>
              </button>
            </div>

            {activeTab === 'prompt' && (
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xs transition-colors mb-2"
                title="Copiar prompt al portapapeles"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? '¡Copiado!' : 'Copiar Prompt'}</span>
              </button>
            )}
          </div>

          {/* Tab 1: Optimized Prompt Display */}
          {activeTab === 'prompt' && (
            <div className="space-y-4">
              <div className="bg-slate-900 text-slate-100 p-4 sm:p-5 rounded-xs font-mono text-xs overflow-x-auto max-h-96 leading-relaxed border border-slate-800 selection:bg-[#0EA5E9] selection:text-white">
                <pre className="whitespace-pre-wrap">{result.optimizedPrompt}</pre>
              </div>

              {/* Strengths & Improvements */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xs space-y-1.5">
                  <span className="font-bold text-[#EA580C] block">
                    ✓ Mejoras aplicadas automáticamente:
                  </span>
                  <ul className="space-y-1 text-slate-700 list-disc pl-4">
                    {result.improvementsMade.map((imp, idx) => (
                      <li key={idx}>{imp}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xs space-y-1.5">
                  <span className="font-bold text-[#0EA5E9] block">
                    ★ Elementos de conversión comercial incluidos:
                  </span>
                  <ul className="space-y-1 text-slate-700 list-disc pl-4">
                    {result.strengths.map((str, idx) => (
                      <li key={idx}>{str}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Recommended Stack */}
          {activeTab === 'architecture' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 border border-slate-200 rounded-xs bg-slate-50 space-y-1">
                  <span className="text-slate-400 font-semibold block">Frontend Framework</span>
                  <span className="font-bold text-slate-900 text-sm block">
                    {result.recommendedStack.frontend}
                  </span>
                  <span className="text-slate-500">React 19, componentes modulares y hooks</span>
                </div>

                <div className="p-4 border border-slate-200 rounded-xs bg-slate-50 space-y-1">
                  <span className="text-slate-400 font-semibold block">Design System</span>
                  <span className="font-bold text-slate-900 text-sm block">
                    {result.recommendedStack.styling}
                  </span>
                  <span className="text-slate-500">Amarillo #FFE600, Azul #0EA5E9, Verde #EA580C</span>
                </div>

                <div className="p-4 border border-slate-200 rounded-xs bg-slate-50 space-y-1">
                  <span className="text-slate-400 font-semibold block">Checkout & Pagos</span>
                  <span className="font-bold text-slate-900 text-sm block">
                    {result.recommendedStack.payment}
                  </span>
                  <span className="text-slate-500">Cuotas sin interés y Compra Protegida</span>
                </div>

                <div className="p-4 border border-slate-200 rounded-xs bg-slate-50 space-y-1">
                  <span className="text-slate-400 font-semibold block">Persistencia de Datos</span>
                  <span className="font-bold text-slate-900 text-sm block">
                    {result.recommendedStack.dataStorage}
                  </span>
                  <span className="text-slate-500">Mantiene el carrito, preguntas y favoritos</span>
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Interactive Features Checklist */}
          {activeTab === 'checklist' && (
            <div className="space-y-4 text-xs">
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xs text-slate-800">
                <p className="font-bold mb-1">
                  ¡Todas estas características ya están funcionando en la aplicación que tenés enfrente!
                </p>
                <p className="text-slate-600">
                  Podés cerrar esta ventana para navegar el catálogo, filtrar por FULL, agregar productos al carrito, hacer una pregunta al vendedor o completar una compra simulada con Mercado Pago.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {result.keyFeaturesIncluded.map((feat, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-white border border-slate-200 rounded-xs flex items-center gap-2 text-slate-800"
                  >
                    <Check className="w-4 h-4 text-[#EA580C] shrink-0" />
                    <span className="font-medium">{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-100 px-6 py-3.5 border-t border-slate-200 flex items-center justify-between text-xs">
          <span className="text-slate-500">
            Podés copiar este prompt optimizado para guardarlo o usarlo en futuros proyectos.
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] font-bold rounded-xs transition-colors"
          >
            Explorar la Aplicación
          </button>
        </div>
      </div>
    </div>
  );
};
