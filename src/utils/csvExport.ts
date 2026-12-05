import { Order, Product } from '../types';
import {
  isBackgroundWorkerSupported,
  workerBuildCsvBuffer,
} from './backgroundWorker';

function escapeCsvCell(raw: string | number | boolean | null | undefined): string {
  if (raw === null || raw === undefined) return '';
  const str = String(raw).replace(/\r?\n|\r/g, ' ');
  if (/[;"\n\r,]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): string {
  const delimiter = ';';
  const headerLine = headers.map((h) => escapeCsvCell(h)).join(delimiter);
  const bodyLines = rows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(delimiter));
  return '\uFEFF' + [headerLine, ...bodyLines].join('\r\n');
}

function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(filename, blob);
}

function triggerCsvDownloadInWorker(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): void {
  if (isBackgroundWorkerSupported()) {
    void workerBuildCsvBuffer(headers, rows)
      .then((buffer) => {
        const blob = new Blob([buffer], { type: 'text/csv;charset=utf-8;' });
        downloadBlob(filename, blob);
      })
      .catch(() => {
        const csv = buildCsvContent(headers, rows);
        triggerCsvDownload(filename, csv);
      });
    return;
  }
  const csv = buildCsvContent(headers, rows);
  triggerCsvDownload(filename, csv);
}

function getTodayIsoStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function exportProductsCatalogToCsv(
  products: Product[],
  filenameTag = 'completo'
): number {
  const headers = [
    'SKU / ID',
    'Producto',
    'Categoría ID',
    'Categoría',
    'Estado',
    'Moneda',
    'Precio Venta',
    'Precio Original',
    'Descuento (%)',
    'Stock Actual',
    'Valorización Stock',
    'Unidades Vendidas',
    'Ingresos Estimados',
    'Cuotas',
    'Valor Cuota',
    'Envío Gratis',
    'Stock CBA Hoy',
    'Nota Mayorista',
  ];

  const rows = products.map((p) => {
    const hasDiscount = typeof p.originalPrice === 'number' && p.originalPrice > p.price;
    const discountPct = hasDiscount && p.originalPrice
      ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
      : 0;
    const stockValuation = Math.max(0, p.price * (p.stock || 0));
    const estimatedRevenue = Math.max(0, p.price * (p.soldQuantity || 0));

    return [
      p.id,
      p.title,
      p.category,
      p.categoryLabel,
      p.isActive === false ? 'Pausado' : 'Activo',
      p.currency || '$',
      p.price,
      hasDiscount ? p.originalPrice : '',
      discountPct > 0 ? discountPct : 0,
      p.stock,
      stockValuation,
      p.soldQuantity,
      estimatedRevenue,
      p.installments?.quantity ?? 1,
      p.installments?.amount ?? p.price,
      p.freeShipping ? 'Sí' : 'No',
      p.isFull ? 'Sí' : 'No',
      p.wholesaleNote || '',
    ];
  });

  triggerCsvDownloadInWorker(
    `catalogo_el_pirata_cba_${filenameTag}_${getTodayIsoStamp()}.csv`,
    headers,
    rows
  );
  return products.length;
}

export function exportOrdersHistoryToCsv(
  orders: Order[],
  currency: 'ARS' | 'USD' = 'ARS',
  filenameTag = 'historial'
): number {
  const headers = [
    'ID Pedido',
    'Fecha',
    'Estado',
    'Cliente',
    'Email Cliente',
    'Teléfono',
    'Dirección',
    'Localidad',
    'Provincia',
    'Código Postal',
    'Medio de Pago',
    'Tracking',
    'Cantidad Ítems',
    'Unidades Totales',
    'Detalle Artículos',
    `Total (${currency})`,
  ];

  const rows = orders.map((order) => {
    const totalUnits = order.items.reduce((sum, item) => sum + item.quantity, 0);
    const itemsDetail = order.items
      .map((item) => `${item.quantity}x ${item.product.title} ($${item.product.price})`)
      .join(' | ');
    const normalizedTotal =
      currency === 'USD' ? Math.round(order.total / 1150) : order.total;

    return [
      order.id,
      order.createdAt,
      order.status,
      order.shippingAddress.fullName,
      order.customerEmail || '',
      order.customerPhone || '',
      order.shippingAddress.street,
      order.shippingAddress.city,
      order.shippingAddress.state,
      order.shippingAddress.postalCode,
      order.paymentMethod,
      order.trackingNumber,
      order.items.length,
      totalUnits,
      itemsDetail,
      normalizedTotal,
    ];
  });

  triggerCsvDownloadInWorker(
    `pedidos_el_pirata_cba_${filenameTag}_${getTodayIsoStamp()}.csv`,
    headers,
    rows
  );
  return orders.length;
}
