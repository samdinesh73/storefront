import { jsPDF } from 'jspdf';
import { Order, StoreSetting } from '@/types';
import { formatDate } from './format';

function pdfMoney(amount: number, symbol: string): string {
  const safeSymbol = symbol === '₹' ? 'Rs. ' : symbol;
  return `${safeSymbol}${Number(amount || 0).toFixed(2)}`;
}

export function downloadOrderInvoicePdf(order: Order, settings: StoreSetting): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;
  const sym = settings.currencySymbol || '$';

  // Top Slate Header Banner
  doc.setFillColor(44, 65, 82);
  doc.rect(0, 0, pageWidth, 88, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(settings.storeName.toUpperCase(), margin, 40);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(208, 217, 224);
  doc.text(settings.supportEmail, margin, 58);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('INVOICE', pageWidth - margin, 40, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(208, 217, 224);
  doc.text(order.orderNumber, pageWidth - margin, 58, { align: 'right' });

  // Order Metadata + Shipping Info
  let y = 118;
  doc.setTextColor(26, 26, 26);

  // Left Column: Ship To
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(102, 102, 102);
  doc.text('BILLED & SHIPPED TO', margin, y);

  doc.setTextColor(26, 26, 26);
  doc.setFontSize(10.5);
  doc.text(order.shippingName, margin, y + 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(75, 75, 75);
  const addressLines = doc.splitTextToSize(
    [
      order.shippingAddress,
      `${order.shippingCity}, ${order.shippingState} ${order.shippingPostal}`,
      order.shippingCountry,
      `Phone: ${order.shippingPhone}`,
    ].join('\n'),
    contentWidth * 0.52
  );
  doc.text(addressLines, margin, y + 32);

  // Right Column: Invoice Summary
  const rightColX = pageWidth - margin - 200;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(102, 102, 102);
  doc.text('ORDER DETAILS', rightColX, y);

  const metaRows: [string, string][] = [
    ['Invoice Date:', formatDate(order.createdAt)],
    ['Order Status:', order.status],
    ['Payment:', `${order.paymentMethod} (${order.paymentStatus})`],
    ...(order.couponCode ? [['Coupon:', order.couponCode] as [string, string]] : []),
  ];

  let metaY = y + 16;
  doc.setFontSize(9.5);
  for (const [label, val] of metaRows) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(102, 102, 102);
    doc.text(label, rightColX, metaY);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(26, 26, 26);
    doc.text(val, pageWidth - margin, metaY, { align: 'right' });
    metaY += 16;
  }

  y = Math.max(y + 32 + addressLines.length * 13, metaY) + 22;

  // Table Header
  doc.setFillColor(245, 247, 248);
  doc.rect(margin, y, contentWidth, 26, 'F');
  doc.setDrawColor(229, 229, 229);
  doc.line(margin, y, pageWidth - margin, y);
  doc.line(margin, y + 26, pageWidth - margin, y + 26);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(44, 65, 82);
  doc.text('#', margin + 8, y + 16);
  doc.text('ITEM', margin + 32, y + 16);
  doc.text('QTY', pageWidth - margin - 165, y + 16, { align: 'right' });
  doc.text('UNIT PRICE', pageWidth - margin - 88, y + 16, { align: 'right' });
  doc.text('TOTAL', pageWidth - margin - 8, y + 16, { align: 'right' });

  y += 26;

  // Table Rows
  order.items.forEach((item, idx) => {
    const title = item.variantName
      ? `${item.productName} (${item.variantName})`
      : item.productName;
    const titleLines = doc.splitTextToSize(title, contentWidth - 235);
    const rowHeight = Math.max(28, titleLines.length * 13 + 14);

    if (y + rowHeight > pageHeight - 150) {
      doc.addPage();
      y = 48;
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(102, 102, 102);
    doc.text(String(idx + 1), margin + 8, y + 18);

    doc.setTextColor(26, 26, 26);
    doc.text(titleLines, margin + 32, y + 18);

    doc.text(String(item.quantity), pageWidth - margin - 165, y + 18, { align: 'right' });
    doc.text(pdfMoney(item.unitPrice, sym), pageWidth - margin - 88, y + 18, {
      align: 'right',
    });

    doc.setFont('helvetica', 'bold');
    doc.text(pdfMoney(item.lineTotal, sym), pageWidth - margin - 8, y + 18, {
      align: 'right',
    });

    y += rowHeight;
    doc.setDrawColor(238, 238, 238);
    doc.line(margin, y, pageWidth - margin, y);
  });

  // Totals Box
  y += 20;
  const totalsX = pageWidth - margin - 210;

  const summaryRows: [string, string, boolean?][] = [
    ['Subtotal', pdfMoney(order.subtotal, sym)],
    ...(order.discountAmount > 0
      ? [
          [
            `Discount${order.couponCode ? ` (${order.couponCode})` : ''}`,
            `-${pdfMoney(order.discountAmount, sym)}`,
          ] as [string, string],
        ]
      : []),
    ['Shipping', order.shippingFee === 0 ? 'Free' : pdfMoney(order.shippingFee, sym)],
    ['Tax', pdfMoney(order.taxAmount, sym)],
  ];

  doc.setFontSize(9.5);
  for (const [label, value] of summaryRows) {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(102, 102, 102);
    doc.text(label, totalsX, y);
    doc.setTextColor(26, 26, 26);
    doc.text(value, pageWidth - margin, y, { align: 'right' });
    y += 18;
  }

  y += 4;
  doc.setDrawColor(44, 65, 82);
  doc.setLineWidth(1);
  doc.line(totalsX, y, pageWidth - margin, y);
  y += 18;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(44, 65, 82);
  doc.text('Grand Total', totalsX, y);
  doc.text(pdfMoney(order.total, sym), pageWidth - margin, y, { align: 'right' });

  // Footer Note
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(140, 140, 140);
  doc.text(
    `Thank you for shopping with ${settings.storeName}. This is a computer-generated invoice.`,
    pageWidth / 2,
    pageHeight - 36,
    { align: 'center' }
  );

  doc.save(`Invoice-${order.orderNumber}.pdf`);
}
