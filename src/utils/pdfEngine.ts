import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { JobRecord, QuotationLineItem, GstType, PaymentDistExpense, PaymentDistTicket } from '../types';
import {
  RENOWORLD_COMPANY,
  DEFAULT_QUOTATION_TERMS,
  calculateQuotationBoqTotals,
} from '../data/mockData';
import { formatNumberIN } from './formatters';
import { RW_MARK_DATA_URI } from '../data/logoAssets';

export interface GeneratedFilePayload {
  fileName: string;
  mimeType: string;
  base64: string;
  sizeBytes: number;
}

/**
 * Draws the official Renoworld Quotation onto an existing jsPDF document instance.
 */
function renderQuotationToDoc(doc: jsPDF, job: JobRecord) {

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const margin = 10;
  const contentWidth = pageWidth - margin * 2; // 190mm

  const items: QuotationLineItem[] =
    job.quotationItems && job.quotationItems.length > 0
      ? job.quotationItems
      : [
          {
            id: 'fallback-1',
            sn: 1,
            description: job.requirement || job.serviceType || 'Facility Work Execution',
            hsnCode: '995419',
            uom: 'LS',
            rcNrc: 'NRC',
            qty: 1,
            unitPrice: Number(job.quotationAmount) || Number(job.basicAmount) || 0,
            total: Number(job.quotationAmount) || Number(job.basicAmount) || 0,
            grossValue: Number(job.quotationAmount) || Number(job.basicAmount) || 0,
          },
        ];

  const stateStr = (job.state || job.cityState || '').toLowerCase();
  const effectiveGstType: GstType =
    job.gstType || (stateStr.includes('rajasthan') ? 'CGST_SGST' : 'IGST');
  const totals = calculateQuotationBoqTotals(
    items,
    effectiveGstType,
    job.roundOff || 0,
    job.gstPercent
  );
  const terms = job.quotationTerms || DEFAULT_QUOTATION_TERMS;

  const quoteNo = job.quotationNo || job.masterId;
  const quoteDate = job.quotationDate || job.date || new Date().toISOString().split('T')[0];
  const custId = job.customerId || 'NA';
  const validUntil = job.quotationValidity || 'NA';
  const bankOrCompany = job.bankCompanyName || job.customerName || '';
  const branchCode = job.branchCode || 'NA';
  const branchAddr = job.branchAddress || `${job.branchName}, ${job.cityState || ''}`;
  const workGivenBy = job.workGivenBy || job.clientSpoc || 'NA';
  const summaryDesc = job.workDescriptionSummary || job.requirement || job.serviceType || '';

  // -------------------------------------------------------------------------
  // 1. TOP HEADER: ONLY 1 LOGO TOP-LEFT + QUOTATION + RENOWORLD ENTERPRISES (PINK & BLUE)
  // -------------------------------------------------------------------------
  try {
    doc.addImage(RW_MARK_DATA_URI, 'PNG', margin, 8, 22, 10.3);
  } catch {
    // Fallback gracefully if image load fails
  }

  let y = 11;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text('Q U O T A T I O N', pageWidth / 2, y, { align: 'center' });

  y += 6;
  doc.setFontSize(15);
  const wReno = doc.getTextWidth('RENOWORLD ');
  const wEnt = doc.getTextWidth('ENTERPRISES');
  const startX = (pageWidth - (wReno + wEnt)) / 2;
  doc.setTextColor(255, 92, 109); // Brand Pink #FF5C6D
  doc.text('RENOWORLD ', startX, y);
  doc.setTextColor(62, 145, 175); // Brand Blue #3E91AF
  doc.text('ENTERPRISES', startX + wReno, y);

  y += 5;
  // Left company details + Right Metadata Box
  const leftWidth = 108;
  const rightX = margin + leftWidth + 4;
  const rightWidth = contentWidth - leftWidth - 4; // 78mm

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  const addrLines = doc.splitTextToSize(`Address: ${RENOWORLD_COMPANY.address}`, leftWidth);
  doc.text(addrLines, margin, y + 3);
  const addrHeight = addrLines.length * 3.6;
  doc.text(`Phone: ${RENOWORLD_COMPANY.phone}`, margin, y + 3 + addrHeight + 1.5);
  doc.text(`E-mail :- ${RENOWORLD_COMPANY.email}`, margin, y + 3 + addrHeight + 5.5);

  // Right Meta Table Box
  const colHalf = rightWidth / 2;
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(241, 245, 249);
  doc.rect(rightX, y, rightWidth, 5.2, 'FD');
  doc.rect(rightX, y + 10.4, rightWidth, 5.2, 'FD');
  doc.setFillColor(255, 255, 255);
  doc.rect(rightX, y + 5.2, rightWidth, 5.2, 'D');
  doc.rect(rightX, y + 15.6, rightWidth, 5.2, 'D');
  doc.line(rightX + colHalf, y, rightX + colHalf, y + 20.8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text('QUOTATION NO', rightX + 2, y + 3.6);
  doc.text('DATE', rightX + colHalf + 2, y + 3.6);
  doc.text('CUSTOMER ID', rightX + 2, y + 14);
  doc.text('VALID UNTIL', rightX + colHalf + 2, y + 14);

  doc.setFont('courier', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(quoteNo, rightX + 2, y + 8.8);
  doc.text(quoteDate, rightX + colHalf + 2, y + 8.8);
  doc.setFont('courier', 'normal');
  doc.text(custId, rightX + 2, y + 19.2);
  doc.text(validUntil, rightX + colHalf + 2, y + 19.2);

  y = Math.max(y + 22, y + 3 + addrHeight + 8) + 2;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);
  doc.setLineWidth(0.2);

  // -------------------------------------------------------------------------
  // 2. CUSTOMER INFO BOX
  // -------------------------------------------------------------------------
  y += 3.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const custAddrLines = doc.splitTextToSize(`Address:- ${branchAddr}`, contentWidth - 6);
  const custBoxBodyH = 14 + custAddrLines.length * 3.6;

  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, contentWidth, 5.5, 'FD');
  doc.setFillColor(250, 252, 255);
  doc.rect(margin, y + 5.5, contentWidth, custBoxBodyH, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  doc.text('CUSTOMER INFO', margin + 2.5, y + 3.8);

  let cy = y + 10;
  doc.setFontSize(9.5);
  doc.text(bankOrCompany, margin + 2.5, cy);
  cy += 4.2;
  doc.setFont('courier', 'normal');
  doc.setFontSize(8);
  doc.text(`Branch Code:- ${branchCode}`, margin + 2.5, cy);
  cy += 4;
  doc.setFont('helvetica', 'normal');
  doc.text(custAddrLines, margin + 2.5, cy);
  cy += custAddrLines.length * 3.6 + 1;
  doc.text(`Work Given by :- ${workGivenBy}`, margin + 2.5, cy);

  y += 5.5 + custBoxBodyH + 3;

  // -------------------------------------------------------------------------
  // 3. DESCRIPTION OF WORK BOX
  // -------------------------------------------------------------------------
  doc.setFontSize(8.5);
  const summaryLines = doc.splitTextToSize(summaryDesc, contentWidth - 6);
  const descBodyH = Math.max(6, summaryLines.length * 3.8 + 2.5);

  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, contentWidth, 5.2, 'FD');
  doc.setFillColor(255, 255, 255);
  doc.rect(margin, y + 5.2, contentWidth, descBodyH, 'D');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('DESCRIPTION OF WORK', margin + 2.5, y + 3.6);
  doc.setFontSize(8.5);
  doc.text(summaryLines, margin + 2.5, y + 9.2);

  y += 5.2 + descBodyH + 3;

  // -------------------------------------------------------------------------
  // 4. BOQ LINE ITEMS TABLE
  // -------------------------------------------------------------------------
  const tableRows = items.map((item, idx) => {
    const qty = Number(item.qty) || 0;
    const unitPrice = Number(item.unitPrice) || 0;
    const rowTotal = Math.round(qty * unitPrice * 100) / 100;
    const rowGross = Number(item.grossValue) || rowTotal;
    return [
      String(idx + 1),
      item.description,
      item.hsnCode || '995419',
      item.uom || 'Nos',
      item.rcNrc || 'NRC',
      String(qty),
      formatNumberIN(unitPrice),
      formatNumberIN(rowTotal),
      formatNumberIN(rowGross),
    ];
  });

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [
      [
        'S.N',
        'Description of Work / Material',
        'HSN Code',
        'UOM',
        'RC/NRC',
        'QTY',
        'UNIT PRICE',
        'Total',
        'GROSS Value',
      ],
    ],
    body: tableRows,
    theme: 'grid',
    styles: {
      fontSize: 7.5,
      cellPadding: 1.4,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
      valign: 'middle',
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 7,
      halign: 'center',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 9 },
      1: { halign: 'left', cellWidth: 68 },
      2: { halign: 'center', cellWidth: 16 },
      3: { halign: 'center', cellWidth: 11 },
      4: { halign: 'center', cellWidth: 13 },
      5: { halign: 'right', cellWidth: 11 },
      6: { halign: 'right', cellWidth: 20 },
      7: { halign: 'right', cellWidth: 20 },
      8: { halign: 'right', cellWidth: 22, fontStyle: 'bold' },
    },
  });

  y = ((doc as any).lastAutoTable?.finalY || y + 40) + 3.5;

  // Ensure footer doesn't overflow page bottom cleanly
  if (y > 228) {
    doc.addPage();
    y = 14;
  }

  // -------------------------------------------------------------------------
  // 5. BANK DETAILS (LEFT) + TOTALS & GST SUMMARY (RIGHT)
  // -------------------------------------------------------------------------
  const bankW = 108;
  const taxX = margin + bankW + 4;
  const taxW = contentWidth - bankW - 4; // 78mm
  const taxBoxH = 34;

  // Left: Bank Details Box
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.rect(margin, y, bankW, taxBoxH, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  doc.text('BANK DETAILS:', margin + 3, y + 5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.text(`Bank: ${RENOWORLD_COMPANY.bankName}`, margin + 3, y + 10.5);
  doc.text(
    `Account Holder: ${RENOWORLD_COMPANY.accountHolder}  |  A/c #: ${RENOWORLD_COMPANY.accountNumber}`,
    margin + 3,
    y + 15.5
  );
  doc.text(`IFSC Code: ${RENOWORLD_COMPANY.ifscCode}`, margin + 3, y + 20.5);
  doc.text(`Branch: ${RENOWORLD_COMPANY.bankBranch}`, margin + 3, y + 25.5);

  // Right: Tax Summary Box
  const sgstLabel =
    effectiveGstType === 'CGST_SGST' ? `SGST ${totals.halfGstPercent}%` : 'SGST 9%';
  const cgstLabel =
    effectiveGstType === 'CGST_SGST' ? `CGST ${totals.halfGstPercent}%` : 'CGST 9%';
  const igstLabel =
    effectiveGstType === 'IGST' ? `IGST ${totals.gstPercent}%` : 'IGST 18%';
  const taxBoxHExtended = 39;

  const taxRows: [string, string, boolean][] = [
    ['SUBTOTAL (Basic)', `Rs. ${formatNumberIN(totals.subtotal)}`, true],
    [sgstLabel, totals.sgstAmount > 0 ? `Rs. ${formatNumberIN(totals.sgstAmount)}` : 'Rs. -', false],
    [cgstLabel, totals.cgstAmount > 0 ? `Rs. ${formatNumberIN(totals.cgstAmount)}` : 'Rs. -', false],
    [igstLabel, totals.igstAmount > 0 ? `Rs. ${formatNumberIN(totals.igstAmount)}` : 'Rs. -', false],
    [`GST Added (${totals.gstPercent}%)`, totals.gstAmount > 0 ? `Rs. ${formatNumberIN(totals.gstAmount)}` : 'Rs. 0.00', true],
    ['Round Off', totals.roundOff !== 0 ? `Rs. ${formatNumberIN(totals.roundOff)}` : 'Rs. -', false],
  ];

  doc.setFillColor(255, 255, 255);
  doc.rect(taxX, y, taxW, taxBoxHExtended, 'D');
  let ty = y;
  taxRows.forEach(([label, val, bold], idx) => {
    if (idx === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(taxX, ty, taxW, 5.2, 'FD');
    } else {
      doc.line(taxX, ty, taxX + taxW, ty);
    }
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text(label, taxX + 2.5, ty + 3.7);
    doc.text(val, taxX + taxW - 2.5, ty + 3.7, { align: 'right' });
    ty += 5.2;
  });

  // Final Total Row
  doc.setFillColor(241, 245, 249);
  doc.rect(taxX, ty, taxW, 7.8, 'FD');
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(taxX, ty, taxX + taxW, ty);
  doc.setLineWidth(0.2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.text('TOTAL WITH GST', taxX + 2.5, ty + 5.1);
  doc.text(`Rs. ${formatNumberIN(totals.totalQuoteAmount)}`, taxX + taxW - 2.5, ty + 5.1, {
    align: 'right',
  });

  y += taxBoxHExtended + 4;

  // -------------------------------------------------------------------------
  // 6. DECLARATION & TERMS & CONDITIONS
  // -------------------------------------------------------------------------
  if (y > 250) {
    doc.addPage();
    y = 14;
  }

  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 3.5;

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.2);
  doc.setTextColor(71, 85, 105);
  const declLines = doc.splitTextToSize(RENOWORLD_COMPANY.declaration, contentWidth);
  doc.text(declLines, margin, y);
  y += declLines.length * 3.2 + 2.5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  doc.text('TERMS & CONDITIONS:', margin, y);
  y += 3.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(51, 65, 85);
  const termsArr = [
    terms.paymentTerms,
    terms.validityDays,
    terms.deliveryTime,
    terms.warranty,
    terms.taxesNote,
    terms.additionalCostsNote,
  ].filter((t) => Boolean(t && t.trim()));
  termsArr.forEach((line) => {
    const wrapped = doc.splitTextToSize(line, contentWidth);
    doc.text(wrapped, margin, y);
    y += wrapped.length * 3.1;
  });

  y += 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('Thanks for business with us!!!', pageWidth / 2, y, { align: 'center' });
}

/**
 * Generates an exact vector PDF of a Renoworld Official Quotation directly via jsPDF
 * without triggering any browser print-preview popup.
 */
export function generateOfficialQuotationPDFPayload(job: JobRecord): GeneratedFilePayload {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  renderQuotationToDoc(doc, job);

  const safeName = (job.quotationNo || job.masterId).replace(/[/\\:*?"<>|]/g, '-');
  const fileName = `Quotation_${safeName}.pdf`;
  const dataUri = doc.output('datauristring');
  const base64 = dataUri.split(',')[1] || '';
  const sizeBytes = Math.round((base64.length * 3) / 4);

  return {
    fileName,
    mimeType: 'application/pdf',
    base64,
    sizeBytes,
  };
}

function renderWcrToDoc(doc: jsPDF, job: JobRecord) {

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;

  try {
    doc.addImage(RW_MARK_DATA_URI, 'PNG', margin, 9, 22, 10.3);
  } catch {
    // ignore
  }

  let y = 14;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  const wReno = doc.getTextWidth('RENOWORLD ');
  const wEnt = doc.getTextWidth('ENTERPRISES');
  const brandStartX = (pageWidth - (wReno + wEnt)) / 2;
  doc.setTextColor(255, 92, 109);
  doc.text('RENOWORLD ', brandStartX, y);
  doc.setTextColor(62, 145, 175);
  doc.text('ENTERPRISES', brandStartX + wReno, y);

  y += 7;
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('R&M Work Completion Certificate (WCR)', pageWidth / 2, y, { align: 'center' });

  y += 4;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);
  doc.setLineWidth(0.2);

  y += 5;
  const branchAddr =
    job.branchAddress ||
    `${job.bankCompanyName || job.customerName} - ${job.branchName}, ${job.cityState || ''}`;
  const rawWcrDate = job.wcrDate || job.completionDate || job.quotationDate || job.date || '';
  const wcrDate = /^\d{4}-\d{2}-\d{2}$/.test(rawWcrDate)
    ? `${rawWcrDate.slice(8, 10)}/${rawWcrDate.slice(5, 7)}/${rawWcrDate.slice(0, 4)}`
    : rawWcrDate;
  const branchCode = job.branchCode || '';

  // Left: Branch Address + Branch Code | Right: Date DD/MM/YYYY
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  const leftW = 132;
  const rightX = margin + leftW + 4;
  const rightW = contentWidth - leftW - 4;
  const addrLines = doc.splitTextToSize(`Branch Address - ${branchAddr}`, leftW - 5);
  const infoH = Math.max(18, addrLines.length * 4 + 9);

  doc.rect(margin, y, leftW, infoH, 'FD');
  doc.rect(rightX, y, rightW, infoH, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(addrLines, margin + 2.5, y + 5);
  doc.setFont('courier', 'bold');
  doc.text(`Branch Code.- ${branchCode}`, margin + 2.5, y + infoH - 3);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Date DD/MM/YYYY:', rightX + 2.5, y + 5.5);
  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(wcrDate || '-', rightX + 2.5, y + 11.5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`WCR No: ${job.wcrNo || job.quotationNo || job.masterId}`, rightX + 2.5, y + infoH - 2.5);

  y += infoH + 5;

  // Build 15-row WCR Table matching uploaded CSB template
  const items: QuotationLineItem[] =
    job.quotationItems && job.quotationItems.length > 0
      ? job.quotationItems
      : [
          {
            id: 'wcr-1',
            sn: 1,
            description: job.workDescriptionSummary || job.requirement || job.serviceType || '',
            hsnCode: '995419',
            uom: 'Nos',
            rcNrc: 'NRC',
            qty: 1,
            unitPrice: 0,
            total: 0,
            grossValue: 0,
          },
        ];

  const totalSlots = Math.max(15, items.length);
  const bodyRows: string[][] = [];
  for (let i = 0; i < totalSlots; i++) {
    const it = items[i];
    if (it) {
      bodyRows.push([String(i + 1), it.description || '', it.uom || 'Nos', String(it.qty ?? '')]);
    } else {
      bodyRows.push(['', '', '', '']);
    }
  }

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['S.N', 'Items', 'OUM', 'Quantity']],
    body: bodyRows,
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 2,
      minCellHeight: 6.5,
      textColor: [15, 23, 42],
      lineColor: [148, 163, 184],
      lineWidth: 0.25,
      valign: 'middle',
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 16 },
      1: { halign: 'left', cellWidth: 118 },
      2: { halign: 'center', cellWidth: 26 },
      3: { halign: 'center', cellWidth: 26 },
    },
  });

  y = ((doc as any).lastAutoTable?.finalY || y + 110) + 6;
  if (y > 240) {
    doc.addPage();
    y = 18;
  }

  doc.setDrawColor(148, 163, 184);
  doc.rect(margin, y, contentWidth, 16, 'D');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Remarks---', margin + 2.5, y + 5.5);
  doc.setFont('helvetica', 'normal');
  const remText = job.wcrRemarks || job.remarks || '';
  if (remText) {
    doc.text(doc.splitTextToSize(remText, contentWidth - 6), margin + 2.5, y + 10.5);
  }

  y += 24;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Sign & Seal Authorized Signatory', margin, y);
  doc.text(
    `Technician Name- ${job.partnerName || job.technicianName || ''}`,
    margin + contentWidth * 0.55,
    y
  );

  y += 14;
  doc.line(margin, y - 4, margin + 68, y - 4);
  doc.text(
    `Name Of Authorized signatory${job.wcrAuthorizedSignatory ? `: ${job.wcrAuthorizedSignatory}` : ''}`,
    margin,
    y
  );
}

/**
 * Generates CSB-format R&M Work Completion Certificate (WCR) PDF directly
 * populated from the Quotation BOQ line items (S.N, Items, OUM, Quantity).
 */
export function generateWcrPDFPayload(job: JobRecord): GeneratedFilePayload {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  renderWcrToDoc(doc, job);

  const safeName = (job.quotationNo || job.masterId).replace(/[/\\:*?"<>|]/g, '-');
  const fileName = `WCR_${safeName}.pdf`;
  const dataUri = doc.output('datauristring');
  const base64 = dataUri.split(',')[1] || '';
  const sizeBytes = Math.round((base64.length * 3) / 4);

  return {
    fileName,
    mimeType: 'application/pdf',
    base64,
    sizeBytes,
  };
}

/**
 * Generates a Payment Receipt PDF with 1 top-left logo.
 */
export function generatePaymentReceiptPDFPayload(job: JobRecord): GeneratedFilePayload {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  try {
    doc.addImage(RW_MARK_DATA_URI, 'PNG', margin, 9, 22, 10.3);
  } catch {
    // ignore
  }

  let y = 14;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  const wReno = doc.getTextWidth('RENOWORLD ');
  const wEnt = doc.getTextWidth('ENTERPRISES');
  const startX = (pageWidth - (wReno + wEnt)) / 2;
  doc.setTextColor(255, 92, 109);
  doc.text('RENOWORLD ', startX, y);
  doc.setTextColor(62, 145, 175);
  doc.text('ENTERPRISES', startX + wReno, y);

  y += 7;
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('PAYMENT RECEIPT & SETTLEMENT ACKNOWLEDGEMENT', pageWidth / 2, y, {
    align: 'center',
  });

  y += 5;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);
  doc.setLineWidth(0.2);

  y += 7;
  const rows = [
    ['Master ID', job.masterId],
    ['Client / Bank', job.bankCompanyName || job.customerName],
    ['Branch & Code', `${job.branchName || ''}${job.branchCode ? ` (${job.branchCode})` : ''}`],
    ['Invoice No.', job.invoiceNo || 'Direct / Advance Payment'],
    ['Payment Date', job.paymentDate || '-'],
    ['Payment Mode', job.paymentMode || 'NEFT/RTGS'],
    ['UTR / Bank Reference', job.utrReference || '-'],
    ['Total Invoice Amount', `Rs. ${formatNumberIN(job.invoiceAmount || 0)}`],
    ['Amount Received', `Rs. ${formatNumberIN(job.receivedAmount || 0)}`],
    ['Balance Remaining', `Rs. ${formatNumberIN(job.balanceAmount || 0)}`],
    ['Payment Status', job.paymentStatus || 'Received'],
  ];

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    body: rows,
    theme: 'grid',
    styles: {
      fontSize: 9.5,
      cellPadding: 3,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
    },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 62 },
      1: { cellWidth: contentWidth - 62 },
    },
  });

  const safeName = (job.masterId || 'RECEIPT').replace(/[/\\:*?"<>|]/g, '-');
  const fileName = `Payment_Receipt_${safeName}.pdf`;
  const dataUri = doc.output('datauristring');
  const base64 = dataUri.split(',')[1] || '';
  const sizeBytes = Math.round((base64.length * 3) / 4);

  return { fileName, mimeType: 'application/pdf', base64, sizeBytes };
}

function amountToWordsINR(amount: number): string {
  const n = Math.round(Number(amount) || 0);
  if (n <= 0) return 'Zero only';
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const convertTwo = (x: number): string =>
    x < 20 ? ones[x] : `${tens[Math.floor(x / 10)]}${x % 10 ? ' ' + ones[x % 10] : ''}`;
  const parts: string[] = [];
  let rem = n;
  if (rem >= 10000000) {
    parts.push(`${convertTwo(Math.floor(rem / 10000000))} Crore`);
    rem %= 10000000;
  }
  if (rem >= 100000) {
    parts.push(`${convertTwo(Math.floor(rem / 100000))} Lakh`);
    rem %= 100000;
  }
  if (rem >= 1000) {
    parts.push(`${convertTwo(Math.floor(rem / 1000))} Thousand`);
    rem %= 1000;
  }
  if (rem >= 100) {
    parts.push(`${ones[Math.floor(rem / 100)]} Hundred`);
    rem %= 100;
  }
  if (rem > 0) {
    parts.push(convertTwo(rem));
  }
  return `${parts.join(' ').trim()} only`;
}

/**
 * Generates an Expense / Payment Distribution Voucher PDF matching the 'vocher' sheet layout
 * with ONLY 1 top-left Renoworld logo.
 */
export function generatePaymentVoucherPDFPayload(
  expense: PaymentDistExpense,
  ticket?: PaymentDistTicket
): GeneratedFilePayload {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  try {
    doc.addImage(RW_MARK_DATA_URI, 'PNG', margin, 9, 22, 10.3);
  } catch {
    // ignore
  }

  let y = 14;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  const wReno = doc.getTextWidth('RENOWORLD ');
  const wEnt = doc.getTextWidth('ENTERPRISES');
  const startX = (pageWidth - (wReno + wEnt)) / 2;
  doc.setTextColor(255, 92, 109);
  doc.text('RENOWORLD ', startX, y);
  doc.setTextColor(62, 145, 175);
  doc.text('ENTERPRISES', startX + wReno, y);

  y += 7;
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('PAYMENT / EXPENSE VOUCHER', pageWidth / 2, y, { align: 'center' });

  y += 4.5;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);
  doc.setLineWidth(0.2);

  y += 6;
  const fmtDate = /^\d{4}-\d{2}-\d{2}$/.test(expense.fundTransferDate)
    ? `${expense.fundTransferDate.slice(8, 10)}/${expense.fundTransferDate.slice(5, 7)}/${expense.fundTransferDate.slice(0, 4)}`
    : expense.fundTransferDate || '-';

  const hasExpGst = Boolean(expense.addGst) || (Number(expense.gstAmount) || 0) > 0;
  const expBaseAmt = Number(expense.amount) || 0;
  const expGstPct = hasExpGst ? Number(expense.gstPercent) || 18 : 0;
  const expGstAmt = hasExpGst
    ? Number(expense.gstAmount) || Math.round(expBaseAmt * (expGstPct / 100) * 100) / 100
    : 0;
  const expTotalWithGst = Number(expense.totalWithGst) || Math.round((expBaseAmt + expGstAmt) * 100) / 100;

  const metaRows = [
    ['Voucher No.', expense.voucherNo || '-', 'Voucher Date', fmtDate],
    ['Ticket ID', expense.ticketId || '-', 'Client', expense.client || ticket?.client || '-'],
    ['Branch Name', expense.branchName || ticket?.branchName || '-', 'Branch Code', expense.branchCode ?? ticket?.branchCode ?? ''],
    ['Expense Head', expense.expenseHead || '-', 'Paid To / Vendor', expense.paidToVendor || '-'],
    ['Description', expense.description || '-', 'Payment Mode', expense.paymentMode || 'UPI'],
    [
      'Payment Reference',
      expense.paymentReference || '-',
      hasExpGst ? 'Total (Incl. GST)' : 'Amount',
      `Rs. ${formatNumberIN(expTotalWithGst)}`,
    ],
  ];

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    body: metaRows,
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
    },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 34 },
      1: { cellWidth: contentWidth / 2 - 34 },
      2: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 34 },
      3: { cellWidth: contentWidth / 2 - 34 },
    },
  });

  y = ((doc as any).lastAutoTable?.finalY || y + 40) + 6;

  const voucherBody: [string, string][] = [
    [expense.description || expense.expenseHead || '-', `Rs. ${formatNumberIN(expBaseAmt)}`],
  ];
  if (hasExpGst) {
    voucherBody.push([`Add: GST (${expGstPct}%)`, `Rs. ${formatNumberIN(expGstAmt)}`]);
    voucherBody.push(['TOTAL EXPENSE (WITH GST)', `Rs. ${formatNumberIN(expTotalWithGst)}`]);
  } else {
    voucherBody.push(['', '']);
    voucherBody.push(['TOTAL EXPENSE', `Rs. ${formatNumberIN(expBaseAmt)}`]);
  }

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Particular (Technician / Vendor / Material / Travel)', 'Amount (INR)']],
    body: voucherBody,
    theme: 'grid',
    headStyles: {
      fillColor: [31, 78, 120],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    styles: {
      fontSize: 9,
      cellPadding: 3,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
    },
    columnStyles: {
      0: { cellWidth: contentWidth - 46 },
      1: { cellWidth: 46, halign: 'right', fontStyle: 'bold' },
    },
  });

  y = ((doc as any).lastAutoTable?.finalY || y + 30) + 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Amount in Words :- ${amountToWordsINR(expTotalWithGst)}`, margin, y);

  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Prepared By / Paid By: ${expense.preparedBy || expense.paidBy || 'Renoworld'}`, margin, y);
  doc.text(`Approved By: ${expense.approvedBy || 'Renoworld Enterprises'}`, pageWidth - margin, y, { align: 'right' });

  y += 16;
  doc.text('Signature: ________________________', margin, y);
  doc.text('Signature: ________________________', pageWidth - margin, y, { align: 'right' });

  const safeVoucher = (expense.voucherNo || 'VOUCHER').replace(/[/\\:*?"<>|]/g, '-');
  const fileName = `Voucher_${safeVoucher}.pdf`;
  const dataUri = doc.output('datauristring');
  const base64 = dataUri.split(',')[1] || '';
  const sizeBytes = Math.round((base64.length * 3) / 4);

  return { fileName, mimeType: 'application/pdf', base64, sizeBytes };
}

/**
 * Downloads any base64 file directly without opening any print-preview dialog.
 */
export function downloadBase64File(base64: string, fileName: string, mimeType: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
