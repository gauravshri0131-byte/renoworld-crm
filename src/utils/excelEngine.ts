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
} from '../types';

/**
 * Generates and downloads a complete 11-sheet Excel workbook
 * strictly matching Renoworld_Blank_Excel_CRM_Template.xlsx
 */
export function exportExcelWorkbook(
  jobs: JobRecord[],
  customers: CustomerBranch[],
  kpis: DashboardKpis
) {
  const wb = XLSX.utils.book_new();

  // -------------------------------------------------------------
  // Sheet 1: Search Dashboard
  // -------------------------------------------------------------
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

  // -------------------------------------------------------------
  // Sheet 2: Master Register (All 36 Columns A-AJ)
  // -------------------------------------------------------------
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

  // -------------------------------------------------------------
  // Sheet 3: Lists (All 9 Enumerations from Section 5)
  // -------------------------------------------------------------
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
  const wsLists = XLSX.utils.aoa_to_sheet(listsData);
  XLSX.utils.book_append_sheet(wb, wsLists, 'Lists');

  // -------------------------------------------------------------
  // Sheet 4: Quotation (Sheet 4 Specification)
  // -------------------------------------------------------------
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
  const wsQuotation = XLSX.utils.aoa_to_sheet(quotationData);
  XLSX.utils.book_append_sheet(wb, wsQuotation, 'Quotation');

  // -------------------------------------------------------------
  // Sheet 5: Approval & PO (Sheet 5 Specification)
  // -------------------------------------------------------------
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
  const wsApproval = XLSX.utils.aoa_to_sheet(approvalData);
  XLSX.utils.book_append_sheet(wb, wsApproval, 'Approval & PO');

  // -------------------------------------------------------------
  // Sheet 6: Work Execution (Sheet 6 Specification)
  // -------------------------------------------------------------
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
      j.technicianName || '',
      j.actualExpense || 0,
      j.remarks || '',
    ]),
  ];
  const wsWork = XLSX.utils.aoa_to_sheet(workData);
  XLSX.utils.book_append_sheet(wb, wsWork, 'Work Execution');

  // -------------------------------------------------------------
  // Sheet 7: Invoice (Sheet 7 Specification)
  // -------------------------------------------------------------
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
  const wsInvoice = XLSX.utils.aoa_to_sheet(invoiceData);
  XLSX.utils.book_append_sheet(wb, wsInvoice, 'Invoice');

  // -------------------------------------------------------------
  // Sheet 8: Payment (Sheet 8 Specification)
  // -------------------------------------------------------------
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
  const wsPayment = XLSX.utils.aoa_to_sheet(paymentData);
  XLSX.utils.book_append_sheet(wb, wsPayment, 'Payment');

  // -------------------------------------------------------------
  // Sheet 9: Customer Master (12 Fields Specification)
  // -------------------------------------------------------------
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
  const wsCustomer = XLSX.utils.aoa_to_sheet([customerHeaders, ...customerRows]);
  XLSX.utils.book_append_sheet(wb, wsCustomer, 'Customer Master');

  // -------------------------------------------------------------
  // Sheet 10: Dashboard (Executive KPI Summary)
  // -------------------------------------------------------------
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
  const wsDashboard = XLSX.utils.aoa_to_sheet(dashboardKpiData);
  XLSX.utils.book_append_sheet(wb, wsDashboard, 'Dashboard');

  // -------------------------------------------------------------
  // Sheet 11: Instructions (Standard Operational Rules)
  // -------------------------------------------------------------
  const instructionsData = [
    ['RENOWORLD ENTERPRISES CRM — OPERATIONAL ARCHITECTURE INSTRUCTIONS'],
    [],
    ['Rule 1', 'Automated Master ID Generation: Formula = "REN-"&YY&COUNTIF. Sequence increments sequentially within that calendar year.'],
    ['Rule 2', 'Single Source of Truth: The Master ID links Quotations, Approvals, POs, Work Execution, Invoices, and Payments.'],
    ['Rule 3', 'Document Numbers: Official Quotation No., PO No., and Invoice No. remain distinct business identifiers.'],
    ['Rule 4', '360° Search: Searching any Master ID opens the full 22-field summary across all stages.'],
    ['Rule 5', 'Executive Dashboard: Aggregates real-time financial pipeline totals and 12 lifecycle stages.'],
    ['Rule 6', 'Protected Formulas: Balance Amount = MAX(0, Invoice Amount - Received Amount). Final Status = Closed if closure date or status is Closed.'],
    ['Rule 7', 'Consolidated Invoicing: A single Invoice No. can cover multiple Master ID jobs with Consolidated Invoice? = Yes.'],
    ['Rule 8', 'Sync & Excel Import/Export: Fully compatible with the 11-sheet master workbook specification.'],
  ];
  const wsInstructions = XLSX.utils.aoa_to_sheet(instructionsData);
  XLSX.utils.book_append_sheet(wb, wsInstructions, 'Instructions');

  // Export file
  const dateStr = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `Renoworld_Blank_Excel_CRM_Template_${dateStr}.xlsx`);
}

export interface ImportResult {
  importedJobs: JobRecord[];
  importedCustomers: CustomerBranch[];
}

/**
 * Parses an uploaded .xlsx workbook and extracts jobs and customer branches
 */
export async function importExcelWorkbook(file: File): Promise<ImportResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });

        const importedJobs: JobRecord[] = [];
        const importedCustomers: CustomerBranch[] = [];

        // Check if Master Register sheet exists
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
              const inv = Number(r[29]) || 0;
              const rec = Number(r[30]) || 0;
              const bal = Math.max(0, inv - rec);
              const isClosed = r[12] === 'Closed' || Boolean(r[33]);

              importedJobs.push({
                masterId: String(r[0]).trim(),
                date: r[1] ? String(r[1]).trim() : new Date().toISOString().split('T')[0],
                customerName: r[2] ? String(r[2]).trim() : 'Corporate Client',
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
                approvalStatus: r[18] || undefined,
                approvedAmount: r[19] ? Number(r[19]) : undefined,
                approvalDate: r[20] ? String(r[20]).trim() : undefined,
                poNo: r[21] ? String(r[21]).trim() : undefined,
                poAmount: r[22] ? Number(r[22]) : undefined,
                workStatus: r[23] || 'Not Started',
                wcrStatus: r[24] === 'Yes' ? 'Yes' : 'No',
                actualExpense: r[25] ? Number(r[25]) : 0,
                invoiceNo: r[27] ? String(r[27]).trim() : undefined,
                invoiceDate: r[28] ? String(r[28]).trim() : undefined,
                invoiceAmount: inv,
                receivedAmount: rec,
                paymentStatus: r[31] || 'Pending',
                balanceAmount: bal,
                closureDate: r[33] ? String(r[33]).trim() : undefined,
                finalStatus: isClosed ? 'Closed' : 'Open',
                remarks: r[35] ? String(r[35]).trim() : '',
                updatedOn: 'Imported from Excel',
              });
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

        resolve({ importedJobs, importedCustomers });
      } catch (err) {
        reject(err);
      }
    };

    reader.onerror = (err) => reject(err);
    reader.readAsArrayBuffer(file);
  });
}
