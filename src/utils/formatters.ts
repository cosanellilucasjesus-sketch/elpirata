const arsFormatter = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatNumberAR(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return arsFormatter.format(safe);
}

export function formatARS(value: number, prefix = '$'): string {
  return `${prefix}${formatNumberAR(value)}`;
}

export function formatARSSpaced(value: number): string {
  return `$ ${formatNumberAR(value)}`;
}

export function computeDiscountPct(
  price: number,
  originalPrice?: number | null
): number {
  if (!originalPrice || originalPrice <= price || originalPrice <= 0) {
    return 0;
  }
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}
