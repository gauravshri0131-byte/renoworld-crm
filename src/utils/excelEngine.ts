import * as XLSX from 'xlsx';
import {
  JobRecord,
  CustomerBranch,
  DashboardKpis,
  CURRENT_STATUSES,
  PRIORITIES,
  SERVICE_TYPES,
  QUOTATION_STATUSES,
  APPROVAL_STATUSES,
  PO_STATUSES,
  WORK_STATUSES,
  WCR_STATUSES,
  PAYMENT_STATUSES,
  FINAL_STATUSES,
  QuotationLineItem,
  GstType,
  PipelineStatus,
  PaymentDistTicket,
  PaymentDistExpense,
} from '../types';
import {
  RENOWORLD_COMPANY,
  DEFAULT_QUOTATION_TERMS,
  calculateQuotationBoqTotals,
  calculateJobDerivedFields,
} from '../data/mockData';
import { GeneratedFilePayload, downloadBase64File } from './pdfEngine';

// ---------------------------------------------------------------------------
// 1. EXACT OFFICIAL RENOWORLD QUOTATION BUILDER (AOA / CSV / XLSX)
//    Matches RW/QTN/26-27/088 format row-by-row & cell-by-cell
// ---------------------------------------------------------------------------
export function buildOfficialQuotationRows(job: JobRecord): any[][] {
  const quoteNo = job.quotationNo || job.masterId;
  const quoteDate = job.quotationDate || job.date || new Date().toISOString().split('T')[0];
  const custId = job.customerId || 'NA';
  const validUntil = job.quotationValidity || 'NA';
  const bankOrCompany = job.bankCompanyName || job.customerName || '';
  const branchCode = job.branchCode || 'NA';
  const branchAddr = job.branchAddress || `${job.branchName}, ${job.cityState || ''}`;
  const workGivenBy = job.workGivenBy || job.clientSpoc || 'NA';
  const summaryDesc = job.workDescriptionSummary || job.requirement || job.serviceType;

  // Ensure at least 1 line item if BOQ array isn't populated yet
  const items: QuotationLineItem[] =
    job.quotationItems && job.quotationItems.length > 0
      ? job.quotationItems
      : [
          {
            id: 'default-1',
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
  const sgstHeader =
    effectiveGstType === 'CGST_SGST' ? `SGST ${totals.halfGstPercent}%` : 'SGST 9%';
  const cgstHeader =
    effectiveGstType === 'CGST_SGST' ? `CGST ${totals.halfGstPercent}%` : 'CGST 9%';
  const igstHeader =
    effectiveGstType === 'IGST' ? `IGST ${totals.gstPercent}%` : 'IGST 18%';
  const terms = job.quotationTerms || DEFAULT_QUOTATION_TERMS;

  const bankDetailsBlock = [
    'Bank Details:',
    `Bank: ${RENOWORLD_COMPANY.bankName}`,
    `Account Holder: ${RENOWORLD_COMPANY.accountHolder} Account #: ${RENOWORLD_COMPANY.accountNumber}`,
    `IFSC Code: ${RENOWORLD_COMPANY.ifscCode}`,
    `Branch: ${RENOWORLD_COMPANY.bankBranch}`,
  ].join('\n');

  const dashAmt = '₹                 -';

  const rows: any[][] = [
    ['', '', 'QUOTATION', '', '', '', '', '', '', ''],
    ['', '', RENOWORLD_COMPANY.name, '', '', '', '', '', '', ''],
    [`Address:   ${RENOWORLD_COMPANY.address}`, '', '', '', '', '', '', '', '', ''],
    [`Phone: ${RENOWORLD_COMPANY.phone}`, '', '', '', '', '', 'Quotation No', '', 'DATE', ''],
    ['', '', '', '', '', '', quoteNo, '', quoteDate, ''],
    [`E-mail :- ${RENOWORLD_COMPANY.email}`, '', '', '', '', '', 'CUSTOMER ID', '', 'VALID UNTIL', ''],
    ['', '', '', '', '', '', custId, '', validUntil, ''],
    ['CUSTOMER INFO', '', '', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', '', '', ''],
    [bankOrCompany, '', '', '', '', '', '', '', '', ''],
    [`Branch Code:- ${branchCode}`, '', '', '', '', '', '', '', '', ''],
    [`Address:- ${branchAddr}`, '', '', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', '', '', ''],
    [`Work Given by :- ${workGivenBy}`, '', '', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', '', '', ''],
    ['DESCRIPTION OF WORK', '', '', '', '', '', '', '', '', ''],
    [summaryDesc, '', '', '', '', '', '', '', '', ''],
    [
      'S.N',
      'Description of Work / Material',
      '',
      'HSN Code',
      'UOM',
      'RC/NRC',
      'QTY',
      'UNIT PRICE',
      'Total',
      'GROSS\nValue',
    ],
    ...items.map((it, idx) => [
      idx + 1,
      it.description,
      '',
      it.hsnCode || '995419',
      it.uom || 'Nos',
      it.rcNrc || 'NRC',
      Number(it.qty) || 0,
      Number(it.unitPrice) || 0,
      Math.round((Number(it.qty) || 0) * (Number(it.unitPrice) || 0) * 100) / 100,
      Math.round((Number(it.grossValue) || (Number(it.qty) || 0) * (Number(it.unitPrice) || 0)) * 100) / 100,
    ]),
    ['', '', '', '', '', '', '', '', '', ''],
    [bankDetailsBlock, '', '', '', '', '', 'SUBTOTAL', '', 'Gross Value', totals.subtotal],
    ['', '', '', '', '', '', '', '', sgstHeader, totals.sgstAmount > 0 ? totals.sgstAmount : dashAmt],
    ['', '', '', '', '', '', '', '', cgstHeader, totals.cgstAmount > 0 ? totals.cgstAmount : dashAmt],
    ['', '', '', '', '', '', '', '', igstHeader, totals.igstAmount > 0 ? totals.igstAmount : dashAmt],
    ['', '', '', '', '', '', '', '', 'Round Off', totals.roundOff !== 0 ? totals.roundOff : dashAmt],
    ['', '', '', '', '', '', 'TOTAL QUOTE AMOUNT', '', '', totals.totalQuoteAmount],
    ['', '', '', '', '', '', '', '', '', ''],
    [RENOWORLD_COMPANY.declaration, '', '', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', '', '', ''],
    [
      `Terms & Conditions:\n${terms.paymentTerms}\n${terms.validityDays}`,
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
    ],
    [terms.deliveryTime, '', '', '', '', '', '', '', '', ''],
    [terms.warranty, '', '', '', '', '', '', '', '', ''],
    [terms.taxesNote, '', '', '', '', '', '', '', '', ''],
    [terms.additionalCostsNote, '', '', '', '', '', '', '', '', ''],
    ['Thanks for business with us!!!', '', '', '', '', '', '', '', '', ''],
  ];

  return rows;
}

export function exportOfficialQuotationExcel(
  job: JobRecord,
  shouldDownload = true
): GeneratedFilePayload {
  const rows = buildOfficialQuotationRows(job);
  const ws = XLSX.utils.aoa_to_sheet(rows);

  // Set clean column widths matching the layout
  ws['!cols'] = [
    { wch: 8 },  // S.N / Labels
    { wch: 34 }, // Description of Work
    { wch: 16 }, // Merged Desc cont.
    { wch: 11 }, // HSN Code
    { wch: 8 },  // UOM
    { wch: 9 },  // RC/NRC
    { wch: 12 }, // QTY / Meta
    { wch: 13 }, // UNIT PRICE
    { wch: 14 }, // Total / Tax Label
    { wch: 16 }, // GROSS Value / Tax Amt
  ];

  // Clean header & block merges
  const itemCount =
    job.quotationItems && job.quotationItems.length > 0 ? job.quotationItems.length : 1;
  const boqStartRow = 17; // 0-indexed header row 18
  const footerStartRow = boqStartRow + 1 + itemCount + 1;

  const merges: XLSX.Range[] = [
    { s: { r: 0, c: 2 }, e: { r: 0, c: 9 } },
    { s: { r: 1, c: 2 }, e: { r: 1, c: 9 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 9 } },
    { s: { r: 11, c: 0 }, e: { r: 11, c: 9 } },
    { s: { r: 17, c: 1 }, e: { r: 17, c: 2 } },
    { s: { r: footerStartRow, c: 0 }, e: { r: footerStartRow + 4, c: 5 } },
  ];
  for (let i = 0; i < itemCount; i++) {
    merges.push({ s: { r: 18 + i, c: 1 }, e: { r: 18 + i, c: 2 } });
  }
  ws['!merges'] = merges;

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'QUOTATION');
  const safeName = (job.quotationNo || job.masterId).replace(/[/\\:*?"<>|]/g, '-');
  return emitXlsxPayload(wb, `Quotation_${safeName}.xlsx`, shouldDownload);
}

export function exportOfficialQuotationCSV(
  job: JobRecord,
  shouldDownload = true
): GeneratedFilePayload {
  const rows = buildOfficialQuotationRows(job);
  const csv = rowsToCsv(rows);
  const safeName = (job.quotationNo || job.masterId).replace(/[/\\:*?"<>|]/g, '-');
  return emitCsvPayload(csv, `Quotation_${safeName}.csv`, shouldDownload);
}

// ---------------------------------------------------------------------------
// 1B. CSB WCR (R&M Work Completion Certificate) EXACT CSV / XLSX BUILDER
//     Matches the 5-column CSB WCR layout populated from Quotation BOQ items
// ---------------------------------------------------------------------------
export function buildWcrRows(job: JobRecord): any[][] {
  const branchAddr =
    job.branchAddress ||
    `${job.bankCompanyName || job.customerName} - ${job.branchName}, ${job.cityState || ''}`;
  const rawWcrDate = job.wcrDate || job.completionDate || job.quotationDate || job.date || '';
  const wcrDate = /^\d{4}-\d{2}-\d{2}$/.test(rawWcrDate)
    ? `${rawWcrDate.split('-')[2]}/${rawWcrDate.split('-')[1]}/${rawWcrDate.split('-')[0]}`
    : rawWcrDate;
  const branchCode = job.branchCode || '';
  const techName = job.partnerName || job.technicianName || '';
  const wcrRemarks = job.wcrRemarks || job.remarks || '';
  const authSignatory = job.wcrAuthorizedSignatory || '';

  const items: QuotationLineItem[] =
    job.quotationItems && job.quotationItems.length > 0
      ? job.quotationItems
      : [
          {
            id: 'wcr-default',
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

  const itemSlots = Math.max(15, items.length);
  const itemRows: any[][] = [];
  for (let i = 0; i < itemSlots; i++) {
    const it = items[i];
    if (it) {
      itemRows.push([i + 1, it.description || '', '', it.uom || 'Nos', Number(it.qty) || '']);
    } else {
      itemRows.push(['', '', '', '', '']);
    }
  }

  return [
    ['', '', '', '', ''],
    ['R&M Work Completion Certificate (WCR)', '', '', '', ''],
    ['.', '', '', '', ''],
    [`Branch Address -${branchAddr}`, '', '', 'Date DD/MM/YYYY: -', ''],
    [`Branch Code.-${branchCode}`, `WCR No: ${job.wcrNo || job.quotationNo || job.masterId}`, '', wcrDate, ''],
    ['', '', '', '', ''],
    ['S.N', 'Items', '', 'OUM', 'Quantity'],
    ...itemRows,
    [`Remarks---${wcrRemarks ? ' ' + wcrRemarks : ''}`, '', '', '', ''],
    ['Sign & Seal Authorized Signatory', '', `Technician Name-${techName ? ' ' + techName : ''}`, '', ''],
    [`Name Of Authorized signatory${authSignatory ? `: ${authSignatory}` : ''}`, '', '', '', ''],
  ];
}

export function exportWcrExcel(
  job: JobRecord,
  shouldDownload = true
): GeneratedFilePayload {
  const rows = buildWcrRows(job);
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 8 },
    { wch: 36 },
    { wch: 20 },
    { wch: 18 },
    { wch: 14 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'WCR Certificate');
  const safeName = (job.quotationNo || job.masterId).replace(/[/\\:*?"<>|]/g, '-');
  return emitXlsxPayload(wb, `WCR_${safeName}.xlsx`, shouldDownload);
}

export function exportWcrCSV(
  job: JobRecord,
  shouldDownload = true
): GeneratedFilePayload {
  const rows = buildWcrRows(job);
  const csv = rowsToCsv(rows);
  const safeName = (job.quotationNo || job.masterId).replace(/[/\\:*?"<>|]/g, '-');
  return emitCsvPayload(csv, `WCR_${safeName}.csv`, shouldDownload);
}

// ---------------------------------------------------------------------------
// 2. EXACT 49-COLUMN RENOWORLD OPERATIONAL TRACKER EXPORT (CSV & XLSX)
//    Matches S.No .. Remark header-for-header and formula-for-formula
// ---------------------------------------------------------------------------
export const TRACKER_49_HEADERS = [
  'S.No',
  'Quote No',
  'Client Name',
  'Bank/Company Name',
  'Branch Code',
  'Branch Name',
  'Branch Address',
  'Bank/Company Name SPOC Name',
  'Bank/Company Name SPOC Number',
  'Site Contact Person',
  'Contact Number',
  'Region',
  'State',
  'Call type',
  'Description',
  'Call Received Date',
  'Quote Send Date',
  'Quote Status',
  'Ageing',
  'Quote amount',
  'Approval Amount',
  'Quote Varbal Approval Status',
  'Mail approval Status',
  'Work Status',
  'Work Complete Date',
  'WCR',
  'WCR Date',
  'Month',
  'PO Status',
  'PO Number',
  'PO received Date',
  'Basic Amount',
  '18% GST',
  'Invoice Amount',
  'EXP Amount ',
  'Net Profit',
  'Reno %',
  'Bill Status',
  'Invoice Date',
  'Invoice No',
  'Advance',
  'Received Amount',
  'Payment status',
  'Payment recvd Date',
  'Renoworld Remarks',
  'Partner Name ',
  'Partner contact No',
  'Account  manager ',
  'Remark',
];

function mapJobTo49ColRow(j: JobRecord, index: number): any[] {
  const derived = calculateJobDerivedFields(j);
  const basic = derived.basicAmount;
  const gst = derived.gstAmount;
  const invAmt = j.invoiceAmount && j.invoiceAmount > 0 ? j.invoiceAmount : basic > 0 ? Math.round((basic + gst) * 100) / 100 : 0;
  const expAmt = Number(j.actualExpense) || 0;
  const netProfit = Math.round((basic - expAmt) * 100) / 100;
  const renoPct = basic > 0 ? (netProfit / basic) * 100 : 0;

  const quoteStatusDisplay =
    j.quotationStatus === 'Sent' || j.quotationStatus === 'Accepted'
      ? 'Send'
      : j.quotationStatus || 'Draft';

  const workStatusDisplay = j.workStatus === 'Completed' ? 'Done' : j.workStatus || 'Pending';
  const wcrDisplay = j.wcrStatus === 'Yes' ? 'Done' : 'Pending';
  const billStatusDisplay = j.billStatus || (j.invoiceNo ? 'Done' : 'Pending');
  const paymentStatusDisplay =
    j.paymentStatus === 'Received' ? 'Done' : j.paymentStatus || 'Pending';

  const cityRegion = j.region || (j.cityState ? j.cityState.split(',')[0].trim() : '');
  const stateName = j.state || (j.cityState && j.cityState.includes(',') ? j.cityState.split(',')[1].trim() : '');

  return [
    index + 1,
    j.quotationNo || j.masterId,
    j.clientName || 'Direct',
    j.bankCompanyName || j.customerName || '',
    j.branchCode || 'NA',
    j.branchName || 'NA',
    j.branchAddress || j.branchName || '',
    j.clientSpoc || '',
    j.contactPhone || '',
    j.siteContactPerson || '**',
    j.siteContactNumber || '**',
    cityRegion,
    stateName,
    j.serviceType || '',
    j.workDescriptionSummary || j.requirement || '',
    j.callReceivedDate || j.date || '',
    j.quotationDate || '',
    quoteStatusDisplay,
    derived.ageing,
    j.quotationAmount || 0,
    j.approvedAmount || 0,
    j.verbalApprovalStatus || (j.approvalStatus === 'Approved' ? 'Done' : 'Pending'),
    j.mailApprovalStatus || (j.approvalStatus === 'Approved' ? 'Done' : 'Pending'),
    workStatusDisplay,
    j.completionDate || '',
    wcrDisplay,
    j.wcrDate || '',
    j.billingMonth || `${(j.date || new Date().toISOString().split('T')[0]).slice(0, 7)}-01`,
    j.poStatus === 'Received' || j.poNo ? 'PO Received' : j.poStatus || 'Pending',
    j.poNo || '',
    j.poDate || '',
    basic,
    gst,
    invAmt,
    expAmt,
    netProfit,
    Number(renoPct.toFixed(15)),
    billStatusDisplay,
    j.invoiceDate || '',
    j.invoiceNo || '',
    j.advanceAmount || '',
    j.receivedAmount || 0,
    paymentStatusDisplay,
    j.paymentDate || '',
    j.renoworldRemarks || '',
    j.partnerName || j.technicianName || '',
    j.partnerContactNo || '',
    j.accountManager || j.assignedTo || '',
    j.remarks || '',
  ];
}

export function export49ColTrackerCSV(
  jobs: JobRecord[],
  shouldDownload = true
): GeneratedFilePayload {
  const rows = [TRACKER_49_HEADERS, ...jobs.map((j, idx) => mapJobTo49ColRow(j, idx))];
  const csv = rowsToCsv(rows);
  const dateStr = new Date().toISOString().split('T')[0];
  return emitCsvPayload(csv, `Renoworld_49Col_Operational_Tracker_${dateStr}.csv`, shouldDownload);
}

export function export49ColTrackerExcel(
  jobs: JobRecord[],
  shouldDownload = true
): GeneratedFilePayload {
  const rows = [TRACKER_49_HEADERS, ...jobs.map((j, idx) => mapJobTo49ColRow(j, idx))];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Renoworld Tracker');
  const dateStr = new Date().toISOString().split('T')[0];
  return emitXlsxPayload(wb, `Renoworld_49Col_Operational_Tracker_${dateStr}.xlsx`, shouldDownload);
}

// ---------------------------------------------------------------------------
// 3. COMBINED QUOTATION + 49-COL TRACKER EXACT EXPORT (1:1 WITH PASTE)
// ---------------------------------------------------------------------------
export function exportCombinedQuotationAndTrackerCSV(
  featuredJob: JobRecord,
  allJobs: JobRecord[],
  shouldDownload = true
): GeneratedFilePayload {
  const quoteRows = buildOfficialQuotationRows(featuredJob);
  const trackerRows = [TRACKER_49_HEADERS, ...allJobs.map((j, idx) => mapJobTo49ColRow(j, idx))];
  const combinedCsv = `${rowsToCsv(quoteRows)}\r\n${rowsToCsv(trackerRows)}`;
  const safeName = (featuredJob.quotationNo || featuredJob.masterId).replace(/[/\\:*?"<>|]/g, '-');
  return emitCsvPayload(combinedCsv, `Renoworld_${safeName}_And_Tracker.csv`, shouldDownload);
}

// ---------------------------------------------------------------------------
// 4. MASTER 11-SHEET + 49-COL TRACKER WORKBOOK EXPORT
// ---------------------------------------------------------------------------
export function exportExcelWorkbook(
  jobs: JobRecord[],
  customers: CustomerBranch[],
  kpis: DashboardKpis,
  shouldDownload = true
): GeneratedFilePayload {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Search Dashboard
  const searchDashboardData = [
    ['RENOWORLD ENTERPRISES — MASTER ID 360° SEARCH DASHBOARD'],
    ['Generated On:', new Date().toLocaleString('en-IN')],
    ['Instructions:', 'Enter or inspect any Master ID below to review all 22 lifecycle fields.'],
    [],
    [
      'Master ID',
      '1. Customer Name',
      '2. Branch Name',
      '3. Service Type',
      '4. Requirement',
      '5. Priority',
      '6. Assigned To',
      '7. Current Status',
      '8. Quotation No.',
      '9. Quotation Amount',
      '10. Approval Status',
      '11. Approved Amount',
      '12. PO No.',
      '13. PO Amount',
      '14. Work Status',
      '15. Completion Date',
      '16. Invoice No.',
      '17. Invoice Amount',
      '18. Received Amount',
      '19. Payment Status',
      '20. Balance Amount (Formula)',
      '21. Closure Date',
      '22. Final Status (Formula)',
    ],
    ...jobs.map((j) => [
      j.masterId,
      j.customerName,
      j.branchName,
      j.serviceType,
      j.requirement,
      j.priority,
      j.assignedTo,
      j.currentStatus,
      j.quotationNo || '—',
      j.quotationAmount || 0,
      j.approvalStatus || 'Pending',
      j.approvedAmount || 0,
      j.poNo || '—',
      j.poAmount || 0,
      j.workStatus || 'Not Started',
      j.completionDate || '—',
      j.invoiceNo || '—',
      j.invoiceAmount || 0,
      j.receivedAmount || 0,
      j.paymentStatus || 'Not Due',
      j.balanceAmount || 0,
      j.closureDate || '—',
      j.finalStatus || 'Open',
    ]),
  ];
  const wsSearch = XLSX.utils.aoa_to_sheet(searchDashboardData);
  XLSX.utils.book_append_sheet(wb, wsSearch, 'Search Dashboard');

  // Sheet 2: Master Register (36 Columns)
  const masterRegisterHeaders = [
    'Master ID (Col A)',
    'Date (Col B)',
    'Customer (Col C)',
    'Branch (Col D)',
    'Branch Code (Col E)',
    'City/State (Col F)',
    'Service Type (Col G)',
    'Requirement / Scope (Col H)',
    'Priority (Col I)',
    'Assigned To (Col J)',
    'Client SPOC (Col K)',
    'Contact (Col L)',
    'Current Status (Col M)',
    'Quotation No. (Col N)',
    'Quotation Date (Col O)',
    'Quotation Amount (Col P)',
    'Approval Status (Col Q)',
    'Approved Amount (Col R)',
    'Approval Date (Col S)',
    'PO No. (Col T)',
    'PO Date (Col U)',
    'PO Amount (Col V)',
    'Work Status (Col W)',
    'Planned Date (Col X)',
    'Completion Date (Col Y)',
    'WCR Status (Col Z)',
    'Invoice No. (Col AA)',
    'Invoice Date (Col AB)',
    'Invoice Amount (Col AC)',
    'Received Amount (Col AD)',
    'Payment Date (Col AE)',
    'Payment Status (Col AF)',
    'Balance Amount (Formula Col AG)',
    'Closure Date (Col AH)',
    'Final Status (Formula Col AI)',
    'Remarks (Col AJ)',
  ];
  const masterRegisterRows = jobs.map((j) => [
    j.masterId,
    j.date,
    j.customerName,
    j.branchName,
    j.branchCode,
    j.cityState,
    j.serviceType,
    j.requirement,
    j.priority,
    j.assignedTo,
    j.clientSpoc,
    j.contactPhone,
    j.currentStatus,
    j.quotationNo || '',
    j.quotationDate || '',
    j.quotationAmount || 0,
    j.approvalStatus || '',
    j.approvedAmount || 0,
    j.approvalDate || '',
    j.poNo || '',
    j.poDate || '',
    j.poAmount || 0,
    j.workStatus || '',
    j.plannedDate || '',
    j.completionDate || '',
    j.wcrStatus || 'No',
    j.invoiceNo || '',
    j.invoiceDate || '',
    j.invoiceAmount || 0,
    j.receivedAmount || 0,
    j.paymentDate || '',
    j.paymentStatus || '',
    j.balanceAmount || 0,
    j.closureDate || '',
    j.finalStatus || 'Open',
    j.remarks || '',
  ]);
  const wsMaster = XLSX.utils.aoa_to_sheet([masterRegisterHeaders, ...masterRegisterRows]);
  XLSX.utils.book_append_sheet(wb, wsMaster, 'Master Register');

  // Sheet 3: Lists
  const maxRows = Math.max(
    CURRENT_STATUSES.length,
    PRIORITIES.length,
    SERVICE_TYPES.length,
    QUOTATION_STATUSES.length,
    APPROVAL_STATUSES.length,
    PO_STATUSES.length,
    WORK_STATUSES.length,
    WCR_STATUSES.length,
    PAYMENT_STATUSES.length,
    FINAL_STATUSES.length
  );
  const listsData: any[][] = [
    [
      'Current Status',
      'Priority',
      'Service Type',
      'Quotation Status',
      'Approval Status',
      'PO Status',
      'Work Status',
      'WCR Status',
      'Payment Status',
      'Final Status',
    ],
  ];
  for (let i = 0; i < maxRows; i++) {
    listsData.push([
      CURRENT_STATUSES[i] || '',
      PRIORITIES[i] || '',
      SERVICE_TYPES[i] || '',
      QUOTATION_STATUSES[i] || '',
      APPROVAL_STATUSES[i] || '',
      PO_STATUSES[i] || '',
      WORK_STATUSES[i] || '',
      WCR_STATUSES[i] || '',
      PAYMENT_STATUSES[i] || '',
      FINAL_STATUSES[i] || '',
    ]);
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(listsData), 'Lists');

  // Sheet 4: Quotation
  const quotationData = [
    [
      'Master ID',
      'Quotation No.',
      'Quotation Date',
      'Customer',
      'Branch',
      'Description',
      'Quoted Amount (INR)',
      'Quotation Status',
      'Validity',
      'Remarks',
    ],
    ...jobs
      .filter((j) => Boolean(j.quotationNo))
      .map((j) => [
        j.masterId,
        j.quotationNo,
        j.quotationDate || j.date,
        j.customerName,
        j.branchName,
        j.requirement,
        j.quotationAmount || 0,
        j.quotationStatus || 'Sent',
        j.quotationValidity || '30 Days',
        j.remarks || '',
      ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(quotationData), 'Quotation');

  // Sheet 5: Approval & PO
  const approvalData = [
    [
      'Master ID',
      'Approval Status',
      'Approved Amount (INR)',
      'Approval Date',
      'PO No.',
      'PO Date',
      'PO Amount (INR)',
      'PO Status',
      'Remarks',
    ],
    ...jobs.map((j) => [
      j.masterId,
      j.approvalStatus || 'Pending',
      j.approvedAmount || 0,
      j.approvalDate || '',
      j.poNo || '',
      j.poDate || '',
      j.poAmount || 0,
      j.poStatus || (j.poNo ? 'Received' : 'Pending'),
      j.remarks || '',
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(approvalData), 'Approval & PO');

  // Sheet 6: Work Execution
  const workData = [
    [
      'Master ID',
      'Assigned To',
      'Site Visit Date',
      'Planned Date',
      'Work Status',
      'Completion Date',
      'WCR Status',
      'Vendor / Technician',
      'Actual Expense (INR)',
      'Remarks',
    ],
    ...jobs.map((j) => [
      j.masterId,
      j.assignedTo,
      j.siteVisitDate || '',
      j.plannedDate || '',
      j.workStatus || 'Not Started',
      j.completionDate || '',
      j.wcrStatus || 'No',
      j.partnerName || j.technicianName || '',
      j.actualExpense || 0,
      j.remarks || '',
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(workData), 'Work Execution');

  // Sheet 7: Invoice
  const invoiceData = [
    [
      'Invoice No.',
      'Master ID',
      'Invoice Date',
      'Customer',
      'Branch',
      'Invoice Amount (INR)',
      'Invoice Status',
      'Consolidated Invoice?',
      'Remarks',
    ],
    ...jobs
      .filter((j) => Boolean(j.invoiceNo))
      .map((j) => [
        j.invoiceNo,
        j.masterId,
        j.invoiceDate || j.date,
        j.customerName,
        j.branchName,
        j.invoiceAmount || 0,
        j.paymentStatus || 'Pending',
        j.isConsolidated ? 'Yes' : 'No',
        j.remarks || '',
      ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(invoiceData), 'Invoice');

  // Sheet 8: Payment
  const paymentData = [
    [
      'Master ID',
      'Invoice No.',
      'Payment Date',
      'Amount Received (INR)',
      'Mode',
      'UTR / Reference',
      'Payment Status',
      'Remarks',
    ],
    ...jobs
      .filter((j) => (j.receivedAmount || 0) > 0 || Boolean(j.utrReference))
      .map((j) => [
        j.masterId,
        j.invoiceNo || '—',
        j.paymentDate || j.date,
        j.receivedAmount || 0,
        'NEFT/RTGS',
        j.utrReference || '',
        (j.balanceAmount || 0) === 0 ? 'Received' : 'Part Received',
        j.remarks || '',
      ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(paymentData), 'Payment');

  // Sheet 9: Customer Master
  const customerHeaders = [
    'Customer ID',
    'Customer Name',
    'Branch Code',
    'Branch Name',
    'Address',
    'City',
    'State',
    'Client SPOC',
    'Contact',
    'Email',
    'GSTIN',
    'Remarks',
  ];
  const customerRows = customers.map((c) => [
    c.customerId,
    c.customerName,
    c.branchCode,
    c.branchName,
    c.address || '',
    c.city,
    c.state,
    c.clientSpoc,
    c.contactPhone,
    c.email || '',
    c.gstin || '',
    c.remarks || '',
  ]);
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([customerHeaders, ...customerRows]),
    'Customer Master'
  );

  // Sheet 10: Dashboard
  const dashboardKpiData = [
    ['RENOWORLD ENTERPRISES — EXECUTIVE KPI SUMMARY'],
    ['Metric', 'Value', 'Unit / Currency'],
    ['Total Jobs', kpis.totalJobs, 'Jobs'],
    ['Open Jobs', kpis.openJobs, 'Jobs'],
    ['Closed Jobs', kpis.closedJobs, 'Jobs'],
    ['Quotation Value', kpis.quotationValue, 'INR ₹'],
    ['Approved Value', kpis.approvedValue, 'INR ₹'],
    ['Invoice Value', kpis.invoiceValue, 'INR ₹'],
    ['Received Value', kpis.receivedValue, 'INR ₹'],
    ['Outstanding Balance', kpis.outstandingBalance, 'INR ₹ (Amber Alert)'],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(dashboardKpiData), 'Dashboard');

  // Sheet 11: Instructions
  const instructionsData = [
    ['RENOWORLD ENTERPRISES CRM — OPERATIONAL ARCHITECTURE INSTRUCTIONS'],
    [],
    ['Rule 1', 'Automated Master ID Generation: Formula = "REN-"&YY&SEQ.'],
    ['Rule 2', 'Single Source of Truth: Master ID links BOQ Quotations, Approvals, POs, Work Execution, Invoices, and Payments.'],
    ['Rule 3', 'Renoworld 49-Col Tracker & BOQ Export: Fully compatible with 49-column Tracker & RW/QTN BOQ format.'],
    ['Rule 4', '360° Search: Searching any Master ID opens the full lifecycle inspector across all stages.'],
    ['Rule 5', 'Profit & Reno % Formulas: Net Profit = Basic Amount - EXP Amount; Reno % = (Net Profit / Basic Amount) * 100.'],
    ['Rule 6', 'GST Calculation: CGST 9% + SGST 9% (Rajasthan) or IGST 18% (Inter-state).'],
    ['Rule 7', 'Consolidated Invoicing: A single Invoice No. can cover multiple Master ID jobs.'],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(instructionsData), 'Instructions');

  // Sheet 12: Exact 49-Col Renoworld Tracker
  const tracker49Rows = [TRACKER_49_HEADERS, ...jobs.map((j, idx) => mapJobTo49ColRow(j, idx))];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(tracker49Rows), '49-Col Tracker');

  const dateStr = new Date().toISOString().split('T')[0];
  return emitXlsxPayload(wb, `Renoworld_CRM_Master_Workbook_${dateStr}.xlsx`, shouldDownload);
}

// ---------------------------------------------------------------------------
// 5. SMART WORKBOOK & CSV IMPORTER
//    Supports BOTH 11-sheet Master Register AND 49-Column Renoworld Tracker!
// ---------------------------------------------------------------------------
export interface ImportResult {
  importedJobs: JobRecord[];
  importedCustomers: CustomerBranch[];
}

export async function importExcelWorkbook(file: File): Promise<ImportResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });

        const importedJobs: JobRecord[] = [];
        const importedCustomers: CustomerBranch[] = [];
        const customerKeys = new Set<string>();

        // 1) Check if any sheet contains the exact 49-Column Tracker headers (`Quote No` + `Client Name` + `Bank/Company Name`)
        let imported49 = false;
        for (const sheetName of workbook.SheetNames) {
          const sheet = workbook.Sheets[sheetName];
          const rows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1 });
          const headerRowIdx = rows.findIndex(
            (r) =>
              Array.isArray(r) &&
              r.some((c) => String(c || '').trim().toLowerCase() === 'quote no') &&
              r.some((c) => String(c || '').toLowerCase().includes('bank/company'))
          );

          if (headerRowIdx !== -1) {
            imported49 = true;
            const headers = rows[headerRowIdx].map((h) => String(h || '').trim().toLowerCase());
            const col = (namePart: string) =>
              headers.findIndex((h) => h.includes(namePart.toLowerCase()));

            for (let i = headerRowIdx + 1; i < rows.length; i++) {
              const r = rows[i];
              if (!r) continue;
              const quoteNo = String(r[col('quote no')] || '').trim();
              const clientName = String(r[col('client name')] || '').trim();
              const bankCompany = String(r[col('bank/company name')] || '').trim();
              if (!quoteNo && !clientName && !bankCompany) continue;

              const idxNum = importedJobs.length + 1;
              const masterId = `REN-26${idxNum.toString().padStart(3, '0')}`;
              const callDate = String(r[col('call received date')] || new Date().toISOString().split('T')[0]).trim();
              const branchCode = String(r[col('branch code')] || 'NA').trim();
              const branchName = String(r[col('branch name')] || '').trim() || String(r[col('region')] || 'Branch').trim();
              const branchAddress = String(r[col('branch address')] || '').trim();
              const spocName = String(r[col('spoc name')] || '').trim();
              const spocNum = String(r[col('spoc number')] || '').trim();
              const sitePerson = String(r[col('site contact person')] || '').trim();
              const siteNum = String(r[col('contact number')] || '').trim();
              const region = String(r[col('region')] || '').trim();
              const state = String(r[col('state')] || '').trim();
              const callType = String(r[col('call type')] || 'Other').trim();
              const desc = String(r[col('description')] || '').trim();
              const quoteSendDate = String(r[col('quote send date')] || '').trim();
              const quoteAmt = Number(r[col('quote amount')]) || 0;
              const approvalAmt = Number(r[col('approval amount')]) || 0;
              const verbal = String(r[col('varbal')] || r[col('verbal')] || 'Pending').trim();
              const mail = String(r[col('mail approval')] || 'Pending').trim();
              const workStatRaw = String(r[col('work status')] || '').trim();
              const workComplete = String(r[col('work complete date')] || '').trim();
              const wcrRaw = String(r[col('wcr')] || '').trim();
              const wcrDate = String(r[col('wcr date')] || '').trim();
              const monthVal = String(r[col('month')] || '').trim();
              const poStatusRaw = String(r[col('po status')] || '').trim();
              const poNumber = String(r[col('po number')] || '').trim();
              const poDate = String(r[col('po received date')] || '').trim();
              const basicAmount = Number(r[col('basic amount')]) || approvalAmt || quoteAmt;
              const expAmount = Number(r[col('exp amount')]) || 0;
              const invoiceDate = String(r[col('invoice date')] || '').trim();
              const invoiceNo = String(r[col('invoice no')] || '').trim();
              const invoiceAmount = Number(r[col('invoice amount')]) || 0;
              const advanceAmount = Number(r[col('advance')]) || 0;
              const receivedAmount = Number(r[col('received amount')]) || 0;
              const paymentStatusRaw = String(r[col('payment status')] || '').trim();
              const paymentDate = String(r[col('payment recvd date')] || '').trim();
              const renoRemarks = String(r[col('renoworld remarks')] || '').trim();
              const partnerName = String(r[col('partner name')] || '').trim();
              const partnerContactNo = String(r[col('partner contact')] || '').trim();
              const accountManager = String(r[col('account')] || '').trim();
              const remark = String(r[headers.length - 1] || '').trim();

              const isWorkDone = workStatRaw.toLowerCase() === 'done' || workStatRaw.toLowerCase() === 'completed';
              const isWcrDone = wcrRaw.toLowerCase() === 'done' || wcrRaw.toLowerCase() === 'yes';
              const isPayDone = paymentStatusRaw.toLowerCase() === 'done' || paymentStatusRaw.toLowerCase() === 'received';

              let currentStatus: PipelineStatus = 'New';
              if (isPayDone && Math.max(0, invoiceAmount - receivedAmount) === 0 && invoiceAmount > 0) {
                currentStatus = 'Closed';
              } else if (receivedAmount > 0) {
                currentStatus = 'Part Payment';
              } else if (invoiceNo) {
                currentStatus = 'Invoice Raised';
              } else if (isWorkDone && isWcrDone) {
                currentStatus = 'Completed';
              } else if (poNumber) {
                currentStatus = 'PO Received';
              } else if (approvalAmt > 0 || mail.toLowerCase() === 'done') {
                currentStatus = 'Approved';
              } else if (quoteNo) {
                currentStatus = 'Quotation Sent';
              }

              const jobObj: JobRecord = {
                masterId,
                date: callDate,
                callReceivedDate: callDate,
                clientName: clientName || 'Direct',
                bankCompanyName: bankCompany || clientName,
                customerName: bankCompany || clientName,
                branchName: branchName !== 'NA' ? branchName : region || 'Main Branch',
                branchCode: branchCode || 'NA',
                branchAddress,
                region,
                state,
                cityState: [region, state].filter(Boolean).join(', '),
                serviceType: (callType as any) || 'Other',
                requirement: desc || callType,
                workDescriptionSummary: desc,
                priority: 'Medium',
                assignedTo: accountManager || 'Operations Team',
                accountManager,
                clientSpoc: spocName,
                contactPhone: spocNum,
                siteContactPerson: sitePerson,
                siteContactNumber: siteNum,
                currentStatus,
                quotationNo: quoteNo,
                quotationDate: quoteSendDate || callDate,
                quotationAmount: quoteAmt,
                quotationStatus: quoteAmt > 0 ? 'Sent' : 'Draft',
                approvalStatus: approvalAmt > 0 || mail.toLowerCase() === 'done' ? 'Approved' : 'Pending',
                verbalApprovalStatus: verbal.toLowerCase() === 'done' ? 'Done' : 'Pending',
                mailApprovalStatus: mail.toLowerCase() === 'done' ? 'Done' : 'Pending',
                approvedAmount: approvalAmt,
                poStatus: poNumber || poStatusRaw.toLowerCase().includes('received') ? 'Received' : 'Pending',
                poNo: poNumber,
                poDate,
                poAmount: approvalAmt,
                workStatus: isWorkDone ? 'Completed' : 'Not Started',
                completionDate: workComplete,
                wcrStatus: isWcrDone ? 'Yes' : 'No',
                wcrDate,
                billingMonth: monthVal,
                basicAmount,
                actualExpense: expAmount,
                invoiceNo,
                invoiceDate,
                invoiceAmount,
                billStatus: invoiceNo ? 'Done' : 'Pending',
                advanceAmount,
                receivedAmount,
                paymentDate,
                paymentStatus: isPayDone ? 'Received' : receivedAmount > 0 ? 'Part Received' : 'Pending',
                closureDate: currentStatus === 'Closed' ? paymentDate || workComplete : '',
                partnerName,
                technicianName: partnerName,
                partnerContactNo,
                renoworldRemarks: renoRemarks,
                remarks: remark,
                updatedOn: 'Imported from 49-Col Tracker',
              };

              const derived = calculateJobDerivedFields(jobObj);
              importedJobs.push({ ...jobObj, ...derived });

              const cKey = `${jobObj.customerName}__${jobObj.branchName}`;
              if (!customerKeys.has(cKey)) {
                customerKeys.add(cKey);
                importedCustomers.push({
                  customerId: `CUST-${(importedCustomers.length + 1).toString().padStart(3, '0')}`,
                  clientName: jobObj.clientName,
                  customerName: jobObj.customerName,
                  branchCode: jobObj.branchCode,
                  branchName: jobObj.branchName,
                  address: branchAddress,
                  city: region,
                  state,
                  clientSpoc: spocName,
                  contactPhone: spocNum,
                  siteContactPerson: sitePerson,
                  siteContactNumber: siteNum,
                  remarks: remark,
                });
              }
            }
          }
        }

        // 2) Fallback: Standard 11-sheet Master Register format
        if (!imported49) {
          const masterSheetName = workbook.SheetNames.find(
            (name) =>
              name.toLowerCase().includes('master register') ||
              name.toLowerCase().includes('register')
          );

          if (masterSheetName) {
            const sheet = workbook.Sheets[masterSheetName];
            const rows: any[] = XLSX.utils.sheet_to_json(sheet, { header: 1 });
            if (rows.length > 1) {
              for (let i = 1; i < rows.length; i++) {
                const r = rows[i];
                if (!r || !r[0]) continue;
                const inv = Number(r[28]) || 0;
                const rec = Number(r[29]) || 0;
                const jobObj: JobRecord = {
                  masterId: String(r[0]).trim(),
                  date: r[1] ? String(r[1]).trim() : new Date().toISOString().split('T')[0],
                  customerName: r[2] ? String(r[2]).trim() : 'Corporate Client',
                  bankCompanyName: r[2] ? String(r[2]).trim() : 'Corporate Client',
                  branchName: r[3] ? String(r[3]).trim() : 'Main Branch',
                  branchCode: r[4] ? String(r[4]).trim() : '',
                  cityState: r[5] ? String(r[5]).trim() : '',
                  serviceType: r[6] || 'Interior & Fit Out',
                  requirement: r[7] ? String(r[7]).trim() : '',
                  priority: r[8] || 'High',
                  assignedTo: r[9] ? String(r[9]).trim() : '',
                  clientSpoc: r[10] ? String(r[10]).trim() : '',
                  contactPhone: r[11] ? String(r[11]).trim() : '',
                  currentStatus: r[12] || 'New',
                  quotationNo: r[13] ? String(r[13]).trim() : undefined,
                  quotationDate: r[14] ? String(r[14]).trim() : undefined,
                  quotationAmount: r[15] ? Number(r[15]) : undefined,
                  approvalStatus: r[16] || undefined,
                  approvedAmount: r[17] ? Number(r[17]) : undefined,
                  approvalDate: r[18] ? String(r[18]).trim() : undefined,
                  poNo: r[19] ? String(r[19]).trim() : undefined,
                  poDate: r[20] ? String(r[20]).trim() : undefined,
                  poAmount: r[21] ? Number(r[21]) : undefined,
                  workStatus: r[22] || 'Not Started',
                  plannedDate: r[23] ? String(r[23]).trim() : undefined,
                  completionDate: r[24] ? String(r[24]).trim() : undefined,
                  wcrStatus: r[25] === 'Yes' ? 'Yes' : 'No',
                  invoiceNo: r[26] ? String(r[26]).trim() : undefined,
                  invoiceDate: r[27] ? String(r[27]).trim() : undefined,
                  invoiceAmount: inv,
                  receivedAmount: rec,
                  paymentDate: r[30] ? String(r[30]).trim() : undefined,
                  paymentStatus: r[31] || 'Pending',
                  closureDate: r[33] ? String(r[33]).trim() : undefined,
                  remarks: r[35] ? String(r[35]).trim() : '',
                  updatedOn: 'Imported from Excel',
                };
                const derived = calculateJobDerivedFields(jobObj);
                importedJobs.push({ ...jobObj, ...derived });
              }
            }
          }

          const customerSheetName = workbook.SheetNames.find(
            (name) =>
              name.toLowerCase().includes('customer') ||
              name.toLowerCase().includes('client')
          );

          if (customerSheetName) {
            const sheet = workbook.Sheets[customerSheetName];
            const rows: any[] = XLSX.utils.sheet_to_json(sheet, { header: 1 });
            if (rows.length > 1) {
              for (let i = 1; i < rows.length; i++) {
                const r = rows[i];
                if (!r || !r[0]) continue;
                importedCustomers.push({
                  customerId: String(r[0]).trim(),
                  customerName: r[1] ? String(r[1]).trim() : '',
                  branchCode: r[2] ? String(r[2]).trim() : '',
                  branchName: r[3] ? String(r[3]).trim() : '',
                  address: r[4] ? String(r[4]).trim() : '',
                  city: r[5] ? String(r[5]).trim() : '',
                  state: r[6] ? String(r[6]).trim() : '',
                  clientSpoc: r[7] ? String(r[7]).trim() : '',
                  contactPhone: r[8] ? String(r[8]).trim() : '',
                  email: r[9] ? String(r[9]).trim() : '',
                  gstin: r[10] ? String(r[10]).trim() : '',
                  remarks: r[11] ? String(r[11]).trim() : '',
                });
              }
            }
          }
        }

        resolve({ importedJobs, importedCustomers });
      } catch (err) {
        reject(err);
      }
    };

    reader.onerror = (err) => reject(err);
    reader.readAsArrayBuffer(file);
  });
}

// ---------------------------------------------------------------------------
// 6. RFC-4180 CSV Serializer & Browser Download Helpers
// ---------------------------------------------------------------------------
function escapeCsvCell(val: any): string {
  if (val === undefined || val === null) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function rowsToCsv(rows: any[][]): string {
  return rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

function emitXlsxPayload(
  wb: XLSX.WorkBook,
  fileName: string,
  shouldDownload: boolean
): GeneratedFilePayload {
  const mimeType =
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const base64 = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' }) as string;
  const sizeBytes = Math.round((base64.length * 3) / 4);
  if (shouldDownload) {
    downloadBase64File(base64, fileName, mimeType);
  }
  return { fileName, mimeType, base64, sizeBytes };
}

function emitCsvPayload(
  csvText: string,
  fileName: string,
  shouldDownload: boolean
): GeneratedFilePayload {
  const mimeType = 'text/csv;charset=utf-8';
  // UTF-8 safe base64 encoding
  const utf8Bytes = new TextEncoder().encode(csvText);
  let binary = '';
  for (let i = 0; i < utf8Bytes.length; i++) {
    binary += String.fromCharCode(utf8Bytes[i]);
  }
  const base64 = btoa(binary);
  const sizeBytes = utf8Bytes.length;
  if (shouldDownload) {
    downloadBase64File(base64, fileName, mimeType);
  }
  return { fileName, mimeType, base64, sizeBytes };
}

/**
 * Exports the 4-sheet Payment Distribution Workbook (Dashboard, Ticket Master, Expense Register, Voucher)
 */
export function exportPaymentDistributionWorkbook(
  tickets: PaymentDistTicket[],
  expenses: PaymentDistExpense[],
  shouldDownload = true
): GeneratedFilePayload {
  const wb = XLSX.utils.book_new();

  const totalApproved = tickets.reduce((s, t) => s + (Number(t.approvalAmount) || 0), 0);
  const totalActualExpense = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const totalSaving = totalApproved - totalActualExpense;
  const openTicketsCount = tickets.filter((t) =>
    ['Open', 'In Progress', 'Pending Approval', 'Pending'].includes(t.callStatus)
  ).length;

  // 1. Dashboard Sheet
  const dashRows = [
    ['RENOWORLD – TICKET & EXPENSE DASHBOARD'],
    [],
    ['Total Approved', totalApproved],
    ['Total Actual Expense', totalActualExpense],
    ['Total Balance / Saving', totalSaving],
    ['Total Tickets', tickets.length],
    ['Open / Pending Tickets', openTicketsCount],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(dashRows), 'Dashboard');

  // 2. Ticket Master Sheet
  const ticketHeader = [
    'Ticket ID',
    'Ticket Date',
    'Client',
    'Branch Name',
    'Branch Code',
    'Branch Address',
    'Complaint / Work Details',
    'Approval Amount',
    'Total Actual Expense',
    'Balance / Saving',
    'Percentage%',
    'Call Status',
    'Client Approval Ref',
    'Remarks',
  ];
  const ticketRows = [
    ticketHeader,
    ...tickets.map((t) => {
      const ticketExp = expenses
        .filter((e) => e.ticketId.trim().toLowerCase() === t.ticketId.trim().toLowerCase())
        .reduce((s, e) => s + (Number(e.amount) || 0), 0);
      const appAmt = Number(t.approvalAmount) || 0;
      const bal = appAmt - ticketExp;
      const pct = appAmt > 0 ? Math.round((bal / appAmt) * 10000) / 100 : 0;
      return [
        t.ticketId,
        t.ticketDate,
        t.client,
        t.branchName,
        t.branchCode,
        t.branchAddress,
        t.complaintDetails,
        appAmt,
        ticketExp,
        bal,
        pct,
        t.callStatus,
        t.clientApprovalRef,
        t.remarks,
      ];
    }),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(ticketRows), 'Ticket Master');

  // 3. Expense Register Sheet
  const expenseHeader = [
    'Ticket ID',
    'Fund Transfer Date',
    'Client',
    'Branch Name',
    'Expense Head',
    'Description',
    'Paid To / Vendor',
    'Amount',
    'Payment Mode',
    'Payment Reference',
    'Bill / Proof',
    'Paid By',
    'Voucher No.',
    'Status',
    'Remarks',
  ];
  const expenseRows = [
    expenseHeader,
    ...expenses.map((e) => [
      e.ticketId,
      e.fundTransferDate,
      e.client,
      e.branchName,
      e.expenseHead,
      e.description,
      e.paidToVendor,
      Number(e.amount) || 0,
      e.paymentMode,
      e.paymentReference,
      e.billProofName || '',
      e.paidBy,
      e.voucherNo,
      e.status,
      e.remarks,
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(expenseRows), 'Expense Register');

  // 4. Latest Voucher Sheet
  const latestExp = expenses[0];
  const vRows = latestExp
    ? [
        ['RENOWORLD ENTERPRISES'],
        ['PAYMENT / EXPENSE VOUCHER'],
        [],
        ['Voucher No.', latestExp.voucherNo, '', '', 'Voucher Date', latestExp.fundTransferDate],
        ['Ticket ID', latestExp.ticketId, '', '', 'Client', latestExp.client],
        ['Branch Name', latestExp.branchName, '', '', 'Branch Code', latestExp.branchCode || ''],
        ['Expense Head', latestExp.expenseHead, '', '', 'Paid To / Vendor', latestExp.paidToVendor],
        ['Description', latestExp.description, '', '', 'Payment Mode', latestExp.paymentMode],
        ['Payment Reference', latestExp.paymentReference, '', '', 'Amount', latestExp.amount],
      ]
    : [['RENOWORLD ENTERPRISES'], ['PAYMENT / EXPENSE VOUCHER'], ['No expenses logged yet']];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(vRows), 'Voucher');

  const dateStr = new Date().toISOString().split('T')[0];
  return emitXlsxPayload(wb, `Renoworld_Payment_Distribution_${dateStr}.xlsx`, shouldDownload);
}
