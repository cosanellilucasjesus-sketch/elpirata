import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { Order } from '../types';
import { PirataBusinessInfo, mergePirataBusinessInfo } from '../data/adminMockData';

const formatMoney = (amount: number, currency: 'ARS' | 'USD' = 'ARS') => {
  const value = currency === 'USD' ? Math.round(amount / 1150) : amount;
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value);
};

export function buildOrderQrPayload(order: Order, storeName = 'EL PIRATA CBA'): string {
  return [
    storeName.toUpperCase(),
    `PEDIDO:${order.id}`,
    `TRACKING:${order.trackingNumber}`,
    `CP:${order.shippingAddress.postalCode}`,
    `DEST:${order.shippingAddress.fullName}`,
  ].join(' | ');
}

export async function generateQrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    width: 240,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0F172A',
      light: '#FFFFFF',
    },
  });
}

export async function generateShippingLabelPdf(
  order: Order,
  storeName = 'EL PIRATA CBA',
  businessInfo?: PirataBusinessInfo
): Promise<void> {
  const business = mergePirataBusinessInfo(businessInfo);
  const qrDataUrl = await generateQrDataUrl(buildOrderQrPayload(order, storeName));

  // Standard thermal shipping label: 100mm x 150mm
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [100, 150],
  });

  // Outer border
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.rect(3, 3, 94, 144);

  // Header band
  doc.setFillColor(2, 132, 199);
  doc.rect(3, 3, 94, 17, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(storeName.toUpperCase(), 6, 10.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('ETIQUETA DE DESPACHO · IMPORTADORA', 6, 15.8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(`#${order.id}`, 94, 10.5, { align: 'right' });
  doc.setFontSize(7.5);
  doc.text(order.carrierName || 'Despacho estándar', 94, 15.8, { align: 'right' });

  // QR & Tracking box
  doc.setTextColor(15, 23, 42);
  doc.addImage(qrDataUrl, 'PNG', 6, 23, 28, 28);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('CÓDIGO DE SEGUIMIENTO', 37, 27);
  doc.setTextColor(15, 23, 42);
  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.text(order.trackingNumber || `CBA-${order.id}`, 37, 33);

  // Large CP highlight box
  doc.setFillColor(234, 88, 12);
  doc.roundedRect(37, 36, 56, 14, 1.5, 1.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text('CÓDIGO POSTAL DESTINO', 40, 41);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(`CP ${order.shippingAddress.postalCode || '5000'}`, 40, 47.5);

  doc.setDrawColor(203, 213, 225);
  doc.line(6, 54, 94, 54);

  // Destinatario
  doc.setTextColor(2, 132, 199);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('DESTINATARIO', 6, 60);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  const nameLines = doc.splitTextToSize(
    order.shippingAddress.fullName || 'Cliente',
    86
  ) as string[];
  doc.text(nameLines, 6, 65.5);

  let y = 65.5 + nameLines.length * 4.8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const streetLines = doc.splitTextToSize(
    order.shippingAddress.street || 'Sin dirección',
    86
  ) as string[];
  doc.text(streetLines, 6, y);
  y += streetLines.length * 4.3;

  doc.setFont('helvetica', 'bold');
  doc.text(
    `${order.shippingAddress.city}, ${order.shippingAddress.state} (CP ${order.shippingAddress.postalCode})`,
    6,
    y + 1
  );
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Tel: ${order.customerPhone?.trim() || 'No informado'}`, 6, y);
  if (order.shippingZone) {
    y += 4.5;
    doc.text(`Zona: ${order.shippingZone}`, 6, y);
  }

  // Items / Package summary
  const boxY = Math.max(96, y + 4);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(6, boxY, 88, 24, 1.5, 1.5, 'FD');

  const totalUnits = order.items.reduce((sum, it) => sum + it.quantity, 0);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(
    `CONTENIDO DEL BULTO (${totalUnits} ${totalUnits === 1 ? 'unidad' : 'unidades'})`,
    9,
    boxY + 5.5
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  const summaryText = order.items
    .slice(0, 3)
    .map((it) => `• ${it.quantity}x ${it.product.title}`)
    .join('  ');
  const summaryLines = doc.splitTextToSize(
    order.items.length > 3 ? `${summaryText} (+${order.items.length - 3} más)` : summaryText,
    82
  ) as string[];
  doc.text(summaryLines.slice(0, 3), 9, boxY + 10.5);

  if (order.dispatchNotes?.trim()) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(180, 83, 9);
    doc.text(`Nota: ${order.dispatchNotes.trim().slice(0, 52)}`, 9, boxY + 21.5);
  }

  // Sender Footer
  doc.setDrawColor(203, 213, 225);
  doc.line(6, 126, 94, 126);
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('REMITENTE:', 6, 131);
  doc.setFont('helvetica', 'normal');
  doc.text(business.tradeName, 24, 131);
  doc.text(`${business.address} · ${business.cityProvince}`, 6, 136);
  doc.text(
    `Tel/WA: ${business.whatsapp || business.phone}${business.cuit ? ` · CUIT: ${business.cuit}` : ''}`,
    6,
    141
  );
  doc.setFontSize(6.5);
  doc.text(`Fecha emisión: ${order.createdAt}`, 94, 145, { align: 'right' });

  doc.save(`Etiqueta-${order.id}.pdf`);
}

export async function generatePackingSlipPdf(
  order: Order,
  storeName = 'EL PIRATA CBA',
  businessInfo?: PirataBusinessInfo,
  currency: 'ARS' | 'USD' = 'ARS'
): Promise<void> {
  const business = mergePirataBusinessInfo(businessInfo);
  const qrDataUrl = await generateQrDataUrl(buildOrderQrPayload(order, storeName));

  // A4 Packing Slip / Remito
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Top banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 34, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(storeName.toUpperCase(), 14, 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(186, 230, 253);
  doc.text(business.tradeName, 14, 21.5);
  doc.text(
    `${business.address} · ${business.cityProvince}${business.cuit ? ` · CUIT: ${business.cuit}` : ''}`,
    14,
    27
  );

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('REMITO DE ENTREGA', 196, 14, { align: 'right' });
  doc.setFontSize(10);
  doc.setTextColor(251, 146, 60);
  doc.text(`Pedido #${order.id}`, 196, 21, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(226, 232, 240);
  doc.text(`Fecha: ${order.createdAt}`, 196, 27, { align: 'right' });

  // Customer & QR Grid
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, 42, 134, 48, 2, 2, 'FD');

  doc.setTextColor(2, 132, 199);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('DATOS DEL CLIENTE Y ENTREGA', 18, 49);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  doc.text(order.shippingAddress.fullName || 'Cliente', 18, 56);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    `Dirección: ${order.shippingAddress.street}`,
    18,
    62
  );
  doc.text(
    `Localidad: ${order.shippingAddress.city}, ${order.shippingAddress.state} (CP ${order.shippingAddress.postalCode})`,
    18,
    68
  );
  doc.text(
    `Tel: ${order.customerPhone?.trim() || 'No informado'}  |  Email: ${order.customerEmail || 'No informado'}`,
    18,
    74
  );
  doc.text(
    `Pago: ${order.paymentMethod}  ·  Estado pago: ${order.paymentStatus || 'Pendiente'}`,
    18,
    80
  );
  doc.text(
    `Transporte: ${order.carrierName || 'A definir'}  ·  Tracking: ${order.trackingNumber}`,
    18,
    86
  );

  // QR Box right
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(154, 42, 42, 48, 2, 2, 'FD');
  doc.addImage(qrDataUrl, 'PNG', 158, 45, 34, 34);
  doc.setFont('courier', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(order.trackingNumber || order.id, 175, 85, { align: 'center' });

  // Table header
  let y = 100;
  doc.setFillColor(241, 245, 249);
  doc.rect(14, y, 182, 9, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text('ARTÍCULO / DESCRIPCIÓN', 17, y + 6);
  doc.text('CANT.', 132, y + 6, { align: 'right' });
  doc.text('PRECIO UNIT.', 164, y + 6, { align: 'right' });
  doc.text('SUBTOTAL', 193, y + 6, { align: 'right' });

  y += 12;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);

  const itemsSubtotal =
    typeof order.subtotal === 'number'
      ? order.subtotal
      : order.items.reduce((sum, it) => sum + it.product.price * it.quantity, 0);
  const shippingCost =
    typeof order.shippingCost === 'number'
      ? order.shippingCost
      : Math.max(0, order.total - itemsSubtotal);

  for (const item of order.items) {
    if (y > 240) {
      doc.addPage();
      y = 20;
    }
    const titleLines = doc.splitTextToSize(item.product.title, 102) as string[];
    doc.setTextColor(15, 23, 42);
    doc.text(titleLines, 17, y);
    doc.text(String(item.quantity), 132, y, { align: 'right' });
    doc.text(formatMoney(item.product.price, currency), 164, y, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(formatMoney(item.product.price * item.quantity, currency), 193, y, {
      align: 'right',
    });
    doc.setFont('helvetica', 'normal');

    const rowHeight = Math.max(7, titleLines.length * 4.5 + 3);
    doc.setDrawColor(226, 232, 240);
    doc.line(14, y + rowHeight - 2, 196, y + rowHeight - 2);
    y += rowHeight;
  }

  // Totals box
  y += 6;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(118, y, 78, 30, 2, 2, 'FD');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text('Subtotal artículos:', 123, y + 8);
  doc.text(formatMoney(itemsSubtotal, currency), 192, y + 8, { align: 'right' });

  doc.text(
    order.shippingZone ? `Envío (${order.shippingZone.slice(0, 22)}):` : 'Costo de envío:',
    123,
    y + 15
  );
  doc.text(
    shippingCost > 0 ? formatMoney(shippingCost, currency) : 'Gratis',
    192,
    y + 15,
    { align: 'right' }
  );

  doc.setDrawColor(203, 213, 225);
  doc.line(122, y + 19, 192, y + 19);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('TOTAL:', 123, y + 26);
  doc.text(formatMoney(order.total, currency), 192, y + 26, { align: 'right' });

  if (order.dispatchNotes?.trim()) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text('Observaciones de despacho:', 14, y + 8);
    doc.setFont('helvetica', 'normal');
    const noteLines = doc.splitTextToSize(order.dispatchNotes.trim(), 96) as string[];
    doc.text(noteLines, 14, y + 14);
  }

  // Conformity signature footer
  const sigY = 264;
  doc.setDrawColor(148, 163, 184);
  doc.line(14, sigY, 88, sigY);
  doc.line(118, sigY, 196, sigY);
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('Firma / Aclaración receptor y DNI', 14, sigY + 5);
  doc.text(`Despacho verificado · ${business.email}`, 196, sigY + 5, {
    align: 'right',
  });

  doc.save(`Remito-${order.id}.pdf`);
}
