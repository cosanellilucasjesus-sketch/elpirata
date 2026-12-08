import React from 'react';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  Truck,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { CartItem } from '../types';
import { DEFAULT_STORE_SETTINGS, StoreSettings } from '../data/adminMockData';
import { OptimizedImage } from './OptimizedImage';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onCheckout: () => void;
  storeSettings?: StoreSettings;
}

const formatARS = (amount: number) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(amount);

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  cart,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
  storeSettings,
}) => {
  if (!isOpen) return null;

  const effectiveSettings = storeSettings || DEFAULT_STORE_SETTINGS;
  const freeShippingThreshold = Math.max(
    0,
    Number(effectiveSettings.freeShippingThreshold) || 0
  );
  const standardShippingCost = Math.max(
    0,
    Number(effectiveSettings.standardShippingCost) || 0
  );

  const totalAmount = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const allItemsFreeShipping =
    effectiveSettings.freeShippingForMarkedProducts !== false &&
    cart.length > 0 &&
    cart.every((item) => Boolean(item.product.freeShipping));

  const qualifiesFreeShipping =
    allItemsFreeShipping ||
    freeShippingThreshold <= 0 ||
    totalAmount >= freeShippingThreshold;

  const missingForFreeShipping = qualifiesFreeShipping
    ? 0
    : Math.max(0, freeShippingThreshold - totalAmount);

  const freeShippingProgress = qualifiesFreeShipping
    ? 100
    : freeShippingThreshold > 0
    ? Math.min(100, (totalAmount / freeShippingThreshold) * 100)
    : 100;

  const hasUnavailableItems = cart.some(
    (item) =>
      item.product.isActive === false ||
      item.product.stock <= 0 ||
      item.quantity > item.product.stock
  );

  const formattedTotal = formatARS(totalAmount);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-in fade-in duration-200">
      <div
        className="absolute inset-0 glass-modal-backdrop transition-opacity"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-6 sm:pl-10">
        <div className="w-screen max-w-md glass-drawer-shell sm:rounded-l-2xl flex flex-col h-dvh overflow-hidden animate-in slide-in-from-right duration-200">
          {/* Header */}
          <div className="px-4 py-3.5 pt-[max(0.875rem,env(safe-area-inset-top))] sm:p-5 glass-modal-header flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#0284C7] dark:text-sky-400" />
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Tu Carrito ({cart.reduce((s, i) => s + i.quantity, 0)})
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar carrito"
              className="min-w-[40px] min-h-[40px] -mr-1 flex items-center justify-center text-slate-500 dark:text-slate-300 hover:text-slate-800 dark:hover:text-white glass-btn-icon rounded-full cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free shipping progress alert */}
          <div className="bg-orange-50/70 dark:bg-orange-950/35 backdrop-blur-md px-4 py-3 border-b border-orange-200/60 dark:border-orange-900/40">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#EA580C] dark:text-orange-400">
              <Truck className="w-4 h-4 shrink-0" />
              {missingForFreeShipping === 0 ? (
                <span>¡Felicitaciones! Tenés envío gratis en tu compra</span>
              ) : (
                <span>
                  Sumá $
                  {new Intl.NumberFormat('es-AR').format(missingForFreeShipping)}{' '}
                  más para tener envío gratis
                </span>
              )}
            </div>
            <div className="w-full bg-orange-200/55 dark:bg-orange-950/70 border border-white/50 dark:border-white/10 h-2 rounded-full mt-2 overflow-hidden">
              <div
                className="bg-gradient-to-r from-[#F97316] to-[#EA580C] h-full rounded-full transition-all duration-300"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {cart.length === 0 ? (
              <div className="text-center py-16 space-y-3">
                <div className="w-16 h-16 rounded-full bg-sky-50 dark:bg-sky-950/60 flex items-center justify-center mx-auto text-[#0EA5E9]">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Tu carrito está vacío
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                  ¿No sabés qué comprar? ¡Miles de productos te esperan en El Pirata con envío gratis!
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-2 min-h-[44px] px-5 py-2 glass-btn-primary text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Descubrir ofertas
                </button>
              </div>
            ) : (
              cart.map((item) => {
                const itemPrice = item.product.price * item.quantity;
                const formattedItemPrice = formatARS(itemPrice);
                const outOfStock =
                  item.product.isActive === false || item.product.stock <= 0;
                const exceedsStock =
                  !outOfStock && item.quantity > item.product.stock;
                const atMaxStock =
                  outOfStock || item.quantity >= item.product.stock;

                return (
                  <div
                    key={item.product.id}
                    className={`glass-card-frame bg-white/75 dark:bg-slate-800/55 border rounded-xl p-3 flex gap-3.5 ${
                      outOfStock || exceedsStock
                        ? 'border-amber-400/90 dark:border-amber-500/60'
                        : 'border-sky-100/90 dark:border-white/10'
                    }`}
                  >
                    {/* Thumbnail */}
                    <div className="w-16 h-16 shrink-0 bg-white/95 dark:bg-slate-900/85 border border-white/80 dark:border-white/15 rounded-lg shadow-xs p-1 flex items-center justify-center">
                      <OptimizedImage
                        src={item.product.image}
                        alt={item.product.title}
                        imageVariant="thumb"
                        width={64}
                        height={64}
                        className="w-full h-full object-contain"
                      />
                    </div>

                    {/* Details */}
                    <div className="flex-1 space-y-1">
                      <h4 className="text-xs font-medium text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug">
                        {item.product.title}
                      </h4>

                      {(outOfStock || exceedsStock) && (
                        <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          <span>
                            {outOfStock
                              ? 'Sin stock disponible (quitalo para continuar)'
                              : `Solo quedan ${item.product.stock} u. en stock`}
                          </span>
                        </p>
                      )}

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                          {formattedItemPrice}
                        </span>

                        {/* Quantity Controls */}
                        <div className="flex items-center glass-btn-surface rounded-lg overflow-hidden">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuantity(item.product.id, item.quantity - 1)
                            }
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center hover:bg-sky-100/70 dark:hover:bg-slate-700/70 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                            title="Restar uno"
                            aria-label="Restar uno"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={atMaxStock}
                            onClick={() =>
                              onUpdateQuantity(
                                item.product.id,
                                Math.min(item.product.stock, item.quantity + 1)
                              )
                            }
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center hover:bg-sky-100/70 dark:hover:bg-slate-700/70 text-slate-600 dark:text-slate-300 disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                            title={atMaxStock ? 'Stock máximo alcanzado' : 'Sumar uno'}
                            aria-label="Sumar uno"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold leading-none ${
                            item.product.isFull
                              ? 'glass-badge-orange'
                              : 'glass-badge-sky'
                          }`}
                        >
                          {item.product.isFull ? '⚡ FULL' : 'Envío estándar'}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.product.id)}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg glass-btn-danger-outline text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 cursor-pointer"
                          title="Eliminar producto"
                          aria-label="Eliminar producto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Summary & Checkout CTA */}
          {cart.length > 0 && (
            <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-5 glass-modal-footer space-y-3">
              <div className="glass-card-frame bg-white/70 dark:bg-slate-900/55 border border-white/80 dark:border-white/10 rounded-xl p-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Productos ({cart.reduce((s, i) => s + i.quantity, 0)})</span>
                  <span className="tabular-nums font-medium">{formattedTotal}</span>
                </div>
                <div className="flex items-center justify-between text-[#0284C7] dark:text-sky-400 font-semibold">
                  <span>Envío estimado</span>
                  {qualifiesFreeShipping || standardShippingCost === 0 ? (
                    <span className="glass-badge-emerald px-2 py-0.5 rounded-md text-[10px] font-bold leading-none">
                      Gratis
                    </span>
                  ) : (
                    <span className="tabular-nums">{formatARS(standardShippingCost)}</span>
                  )}
                </div>
                <div className="flex justify-between text-base font-extrabold text-slate-900 dark:text-white pt-2 border-t border-slate-200/70 dark:border-white/10">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formattedTotal}</span>
                </div>
              </div>

              {hasUnavailableItems && (
                <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 text-center">
                  Revisá los productos sin stock o ajustá cantidades antes de continuar.
                </p>
              )}

              <button
                type="button"
                disabled={hasUnavailableItems}
                onClick={() => {
                  if (hasUnavailableItems) return;
                  onCheckout();
                  onClose();
                }}
                className="w-full min-h-[48px] py-3 glass-btn-primary disabled:opacity-50 text-sm font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Continuar compra</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400" />
                <span>Compra Protegida en El Pirata</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
