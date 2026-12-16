import {
  JobRecord,
  UserProfile,
  CustomerBranch,
  QuotationLineItem,
  QuotationTerms,
  GstType,
} from '../types';

export const RENOWORLD_COMPANY = {
  name: 'RENOWORLD ENTERPRISES',
  address: '28/H/14, Jhelum Apartment,DWARIKAPURI CIRCLE, Pratap Nagar, Jaipur,Rajasthan, 302022',
  state: 'Rajasthan',
  phone: '9015274007',
  email: 'info@renoworld.in',
  bankName: 'Bank of Baroda',
  accountHolder: 'RENOWORLD ENTERPRISES',
  accountNumber: '35200200000697',
  ifscCode: 'BARB0PRAJAI',
  bankBranch: 'PRATAP NAGAR, JAIPUR, RAJASTHAN',
  declaration:
    'We hereby declare that the prices quoted above are accurate and final based on the current market conditions and service availability. Renoworld Enterprises guarantees the delivery of services/products as per the terms stated above, maintaining our high standards of professionalism and quality.',
};

export const DEFAULT_QUOTATION_TERMS: QuotationTerms = {
  paymentTerms: '1. Payment Terms: [Start the work , e.g., 50% advance, 50% on completion]',
  validityDays: '2. Validity: This quotation is valid for [10] days from the date of issue.',
  deliveryTime: '3. Delivery/Completion Time: [1week after approval]',
  warranty: '4. Warranty: [As per materials]',
  taxesNote: '5. Taxes: Prices are inclusive of taxes (18%).',
  additionalCostsNote:
    '6. Additional Costs: Any additional costs (e.g., transportation, setup, other materials required) will be discussed prior to service delivery.',
};

export const PIPELINE_STAGE_COUNTS: { stage: any; count: number }[] = [
  { stage: 'New', count: 0 },
  { stage: 'Quotation Sent', count: 0 },
  { stage: 'Approval Pending', count: 0 },
  { stage: 'Approved', count: 0 },
  { stage: 'PO Received', count: 0 },
  { stage: 'Work In Progress', count: 0 },
  { stage: 'Completed', count: 0 },
  { stage: 'Invoice Raised', count: 0 },
  { stage: 'Part Payment', count: 0 },
  { stage: 'Payment Received', count: 0 },
  { stage: 'Closed', count: 0 },
  { stage: 'Cancelled', count: 0 },
];

export const DEMO_USERS: Record<string, UserProfile> = {
  SUPER_ADMIN: {
    id: 'USR-001',
    name: 'Renoworld Enterprises',
    email: 'admin@renoworld.in',
    role: 'SUPER_ADMIN',
    roleTitle: 'Super Admin / Director',
    avatarText: 'REN',
  },
  OPS_MANAGER: {
    id: 'USR-002',
    name: 'Rajesh Verma',
    email: 'ops@renoworld.in',
    role: 'OPS_MANAGER',
    roleTitle: 'Operations Manager',
    avatarText: 'OPS',
  },
  FIELD_ENGINEER: {
    id: 'USR-003',
    name: 'Amit Sharma',
    email: 'engineer@renoworld.in',
    role: 'FIELD_ENGINEER',
    roleTitle: 'Field Engineer / Supervisor',
    avatarText: 'ENG',
  },
  ACCOUNTS: {
    id: 'USR-004',
    name: 'Pooja Sundaram',
    email: 'accounts@renoworld.in',
    role: 'ACCOUNTS',
    roleTitle: 'Accounts & Billing Officer',
    avatarText: 'ACC',
  },
};

export function calculateQuotationBoqTotals(
  items: QuotationLineItem[] = [],
  gstType: GstType = 'IGST',
  roundOff = 0,
  gstPercent?: number
) {
  const subtotal = items.reduce((sum, item) => sum + (Number(item.grossValue) || 0), 0);
  const roundedSubtotal = Math.round(subtotal * 100) / 100;
  const effectivePercent =
    gstType === 'NONE'
      ? 0
      : gstPercent !== undefined && !isNaN(Number(gstPercent))
      ? Math.max(0, Number(gstPercent))
      : 18;
  const totalTax = Math.round(roundedSubtotal * (effectivePercent / 100) * 100) / 100;
  const sgstAmount =
    gstType === 'CGST_SGST' ? Math.round((totalTax / 2) * 100) / 100 : 0;
  const cgstAmount =
    gstType === 'CGST_SGST' ? Math.round((totalTax - sgstAmount) * 100) / 100 : 0;
  const igstAmount = gstType === 'IGST' ? totalTax : 0;
  const gstAmount = Math.round((sgstAmount + cgstAmount + igstAmount) * 100) / 100;
  const halfGstPercent = Math.round((effectivePercent / 2) * 100) / 100;
  const totalQuoteAmount =
    Math.round((roundedSubtotal + gstAmount + (Number(roundOff) || 0)) * 100) / 100;

  return {
    subtotal: roundedSubtotal,
    sgstAmount,
    cgstAmount,
    igstAmount,
    gstAmount,
    gstPercent: effectivePercent,
    halfGstPercent,
    roundOff: Number(roundOff) || 0,
    totalQuoteAmount,
  };
}

export function getJobGstSummary(job: Partial<JobRecord>) {
  const boqSubtotal =
    job.quotationItems && job.quotationItems.length > 0
      ? job.quotationItems.reduce((s, it) => s + (Number(it.grossValue) || 0), 0)
      : 0;
  const basicAmount =
    boqSubtotal > 0
      ? Math.round(boqSubtotal * 100) / 100
      : Number(job.quotationAmount) ||
        Number(job.approvedAmount) ||
        Number(job.basicAmount) ||
        0;
  const stateStr = (job.state || job.cityState || '').toLowerCase();
  const effectiveGstType: GstType =
    job.gstType || (stateStr.includes('rajasthan') ? 'CGST_SGST' : 'IGST');
  const totals = calculateQuotationBoqTotals(
    [
      {
        id: 'summary',
        sn: 1,
        description: '',
        hsnCode: '',
        uom: 'LS',
        rcNrc: 'NRC',
        qty: 1,
        unitPrice: basicAmount,
        total: basicAmount,
        grossValue: basicAmount,
      },
    ],
    effectiveGstType,
    job.roundOff || 0,
    job.gstPercent
  );

  return {
    basicAmount: totals.subtotal,
    gstType: effectiveGstType,
    gstPercent: totals.gstPercent,
    halfGstPercent: totals.halfGstPercent,
    sgstAmount: totals.sgstAmount,
    cgstAmount: totals.cgstAmount,
    igstAmount: totals.igstAmount,
    gstAmount: totals.gstAmount,
    roundOff: totals.roundOff,
    totalWithGst: totals.totalQuoteAmount,
  };
}

/**
 * Helper to strictly enforce Rule 6 + Renoworld 49-Col Tracker formulas:
 * - Basic Amount = explicit basicAmount or approvedAmount or quotationAmount
 * - 18% GST = ROUND(Basic Amount * 0.18, 2)
 * - Net Profit = Basic Amount - EXP Amount
 * - Reno % = Basic Amount > 0 ? (Net Profit / Basic Amount) * 100 : 0
 * - Balance Amount = MAX(0, Invoice Amount - Received Amount)
 * - Final Status = Closed | Open
 */
export function calculateJobDerivedFields(job: Partial<JobRecord>): {
  balanceAmount: number;
  finalStatus: 'Open' | 'Closed';
  basicAmount: number;
  gstAmount: number;
  netProfit: number;
  renoPercent: number;
  ageing: number;
} {
  const boqSubtotal =
    job.quotationItems && job.quotationItems.length > 0
      ? job.quotationItems.reduce((s, it) => s + (Number(it.grossValue) || 0), 0)
      : 0;

  const basicAmount =
    job.basicAmount !== undefined && job.basicAmount > 0
      ? Number(job.basicAmount)
      : job.approvedAmount && job.approvedAmount > 0
      ? Number(job.approvedAmount)
      : boqSubtotal > 0
      ? Math.round(boqSubtotal * 100) / 100
      : Number(job.quotationAmount) || 0;

  const stateStr = (job.state || job.cityState || '').toLowerCase();
  const effectiveGstType: GstType =
    job.gstType || (stateStr.includes('rajasthan') ? 'CGST_SGST' : 'IGST');
  const effectiveGstPercent =
    effectiveGstType === 'NONE'
      ? 0
      : job.gstPercent !== undefined && !isNaN(Number(job.gstPercent))
      ? Math.max(0, Number(job.gstPercent))
      : 18;
  const gstAmount =
    basicAmount > 0
      ? Math.round(basicAmount * (effectiveGstPercent / 100) * 100) / 100
      : 0;
  const inv = Number(job.invoiceAmount) || 0;
  const rec = Number(job.receivedAmount) || 0;
  const balanceAmount = Math.max(0, Math.round((inv - rec) * 100) / 100);

  const exp = Number(job.actualExpense) || 0;
  const netProfit = Math.round((basicAmount - exp) * 100) / 100;
  const renoPercent = basicAmount > 0 ? (netProfit / basicAmount) * 100 : 0;

  // Ageing calculation in days from Call Received Date / Job Date to Work Complete Date or Today
  let ageing = Number(job.ageing) || 0;
  const startDateStr = job.callReceivedDate || job.date;
  if (startDateStr) {
    const startMs = new Date(startDateStr).getTime();
    const endMs = job.completionDate ? new Date(job.completionDate).getTime() : Date.now();
    if (!isNaN(startMs) && !isNaN(endMs)) {
      ageing = Math.max(0, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)));
    }
  }

  const isClosed =
    job.currentStatus === 'Closed' ||
    Boolean(job.closureDate && job.closureDate.trim().length > 0);

  const finalStatus: 'Open' | 'Closed' = isClosed ? 'Closed' : 'Open';

  return {
    balanceAmount,
    finalStatus,
    basicAmount,
    gstAmount,
    netProfit,
    renoPercent,
    ageing,
  };
}

// Exactly 3 authentic Customer/Branch entries aligned with Renoworld records
export const INITIAL_CUSTOMERS: CustomerBranch[] = [
  {
    customerId: 'CUST-631',
    clientName: 'Direct',
    customerName: 'CSB Bank Ltd',
    branchCode: '631',
    branchName: 'Bhajanpura - New Delhi Branch',
    address:
      'THE PRINCIPAL OFFICER, BHAJANPURA - NEW DELHI BRANCH, CSB BANK LTD, GROUND FLOOR, 520, KHASRA NO.341, MAIN MARKET, BHAJANPURA, NEW DELHI',
    city: 'New Delhi',
    state: 'Delhi',
    clientSpoc: 'Mr. Aditya',
    contactPhone: '+91 98110 22341',
    siteContactPerson: 'Mr. Aditya',
    siteContactNumber: '+91 98110 22341',
    email: 'aditya.bhajanpura@csb.co.in',
    gstin: '07AAACC4001B1Z2',
    remarks: 'Electrical, Carpentry & Plumbing works branch',
  },
  {
    customerId: 'CUST-BSH',
    clientName: 'Bluspring',
    customerName: 'BSH',
    branchCode: 'BSH-MOH',
    branchName: 'Mohali Bestech Business Tower',
    address:
      'BSH Household Appliances Manufacturing Pvt Ltd, A-506, Bestech Business Tower, Sector 66, Mohali 160062 Punjab',
    city: 'Mohali',
    state: 'Punjab',
    clientSpoc: 'Mr.Alok Dubey',
    contactPhone: '7678579633',
    siteContactPerson: 'Sonu',
    siteContactNumber: '9872589602',
    email: 'alok.dubey@bluspring.in',
    gstin: '03AAACB1234M1Z5',
    remarks: 'Bluspring corporate client - BSH Mohali site',
  },
  {
    customerId: 'CUST-IND-01',
    clientName: 'Bluspring',
    customerName: 'Indusind Bank',
    branchCode: 'IND-ASS',
    branchName: 'Assandh Karnal Branch',
    address: 'IndusInd Bank Opp. to Grain Market, Karnal Road, Assandh, Dist: Karnal 132039, Haryana',
    city: 'Assandh',
    state: 'Haryana',
    clientSpoc: 'Mr.Perminder',
    contactPhone: '6284714735',
    siteContactPerson: 'Branch Manager',
    siteContactNumber: '6284714735',
    email: 'perminder.ops@bluspring.in',
    gstin: '06AAACI1314G1Z9',
    remarks: 'Bluspring managed IndusInd Bank Haryana cluster',
  },
];

// Full 15-item BOQ from official Renoworld quotation RW/QTN/26-27/088
export const CSB_BOQ_ITEMS: QuotationLineItem[] = [
  { id: 'item-1', sn: 1, description: 'SITC OF 2FTX2FT 40 W LED REC LUM INARE', hsnCode: '995419', uom: 'Nos', rcNrc: 'RC', qty: 3, unitPrice: 2948, total: 8844, grossValue: 8844 },
  { id: 'item-2', sn: 2, description: 'P&F Floor Spring 90KG', hsnCode: '995419', uom: 'Nos', rcNrc: 'RC', qty: 1, unitPrice: 9500, total: 9500, grossValue: 9500 },
  { id: 'item-3', sn: 3, description: 'P&F Drawer Handle 4"', hsnCode: '995419', uom: 'Nos', rcNrc: 'NRC', qty: 1, unitPrice: 850, total: 850, grossValue: 850 },
  { id: 'item-4', sn: 4, description: 'P&F Cupboard Wooden 2*3', hsnCode: '995419', uom: 'Sqft', rcNrc: 'NRC', qty: 6, unitPrice: 1250, total: 7500, grossValue: 7500 },
  { id: 'item-5', sn: 5, description: 'P&F Ceiling Tile 2*2', hsnCode: '995419', uom: 'Sqft', rcNrc: 'NRC', qty: 48, unitPrice: 160, total: 7680, grossValue: 7680 },
  { id: 'item-6', sn: 6, description: 'SITC OF SQ. DOWNLIGHTER,20W', hsnCode: '995419', uom: 'Nos', rcNrc: 'RC', qty: 3, unitPrice: 1148, total: 3444, grossValue: 3444 },
  { id: 'item-7', sn: 7, description: 'P&F Door Stopper', hsnCode: '995419', uom: 'Nos', rcNrc: 'NRC', qty: 1, unitPrice: 840, total: 840, grossValue: 840 },
  { id: 'item-8', sn: 8, description: 'P&F Door Lock Handle Set', hsnCode: '995419', uom: 'Nos', rcNrc: 'NRC', qty: 1, unitPrice: 3500, total: 3500, grossValue: 3500 },
  { id: 'item-9', sn: 9, description: 'P&F PVC Batten', hsnCode: '995419', uom: 'Nos', rcNrc: 'NRC', qty: 4, unitPrice: 550, total: 2200, grossValue: 2200 },
  { id: 'item-10', sn: 10, description: 'P&F MCB Box (Wooden)', hsnCode: '995419', uom: 'Nos', rcNrc: 'NRC', qty: 1, unitPrice: 2500, total: 2500, grossValue: 2500 },
  { id: 'item-11', sn: 11, description: 'P&F Hand Wash Stand', hsnCode: '995419', uom: 'Nos', rcNrc: 'NRC', qty: 3, unitPrice: 1050, total: 3150, grossValue: 3150 },
  { id: 'item-12', sn: 12, description: 'P&F Waste Pipe', hsnCode: '995419', uom: 'Nos', rcNrc: 'NRC', qty: 3, unitPrice: 880, total: 2640, grossValue: 2640 },
  { id: 'item-13', sn: 13, description: 'P&F Pigeon/Bird Spike', hsnCode: '995419', uom: 'Sqft', rcNrc: 'NRC', qty: 70, unitPrice: 130, total: 9100, grossValue: 9100 },
  { id: 'item-14', sn: 14, description: 'P&F Elbow Pipe', hsnCode: '995419', uom: 'Nos', rcNrc: 'NRC', qty: 1, unitPrice: 1250, total: 1250, grossValue: 1250 },
  { id: 'item-15', sn: 15, description: 'Technician Visit Charge', hsnCode: '995419', uom: 'Nos', rcNrc: 'RC', qty: 1, unitPrice: 1600, total: 1600, grossValue: 1600 },
];

// Exactly 3 authentic jobs showcasing Renoworld BOQ Quotation, Bluspring/BSH, and Consolidated IndusInd Billing
export const INITIAL_JOBS: JobRecord[] = [
  {
    masterId: 'REN-26001',
    date: '2026-11-24',
    callReceivedDate: '2026-11-24',
    customerId: 'NA',
    clientName: 'Direct',
    bankCompanyName: 'CSB Bank Ltd',
    customerName: 'CSB Bank Ltd',
    branchName: 'Bhajanpura - New Delhi Branch',
    branchCode: '631',
    branchAddress:
      'THE PRINCIPAL OFFICER, BHAJANPURA - NEW DELHI BRANCH, CSB BANK LTD, GROUND FLOOR, 520, KHASRA NO.341, MAIN MARKET, BHAJANPURA, NEW DELHI',
    region: 'New Delhi',
    state: 'Delhi',
    cityState: 'New Delhi, Delhi',
    serviceType: 'Electrical',
    workDescriptionSummary: 'Electrical, Carpentry and Plumber Work',
    requirement: 'Electrical, Carpentry and Plumber Work (15 BOQ Items — LED, Floor Spring, Cupboard, Ceiling Tile, Plumbing)',
    priority: 'High',
    assignedTo: 'Renoworld Enterprises',
    accountManager: 'Renoworld Enterprises',
    clientSpoc: 'Mr. Aditya',
    workGivenBy: 'Mr. Aditya',
    contactPhone: '+91 98110 22341',
    siteContactPerson: 'Mr. Aditya',
    siteContactNumber: '+91 98110 22341',
    currentStatus: 'Quotation Sent',
    quotationNo: 'RW/QTN/26-27/088',
    quotationDate: '2026-11-24',
    quotationAmount: 64598,
    quotationStatus: 'Sent',
    quotationValidity: 'NA',
    quotationItems: CSB_BOQ_ITEMS,
    gstType: 'IGST',
    roundOff: 0,
    quotationTerms: DEFAULT_QUOTATION_TERMS,
    approvalStatus: 'Pending',
    verbalApprovalStatus: 'Pending',
    mailApprovalStatus: 'Pending',
    approvedAmount: 0,
    approvalDate: '',
    poNo: '',
    poDate: '',
    poAmount: 0,
    poStatus: 'Pending',
    workStatus: 'Not Started',
    plannedDate: '2026-11-28',
    completionDate: '',
    wcrStatus: 'No',
    wcrDate: '',
    billingMonth: '2026-11-01',
    basicAmount: 0,
    gstAmount: 0,
    invoiceNo: '',
    invoiceDate: '',
    invoiceAmount: 0,
    billStatus: 'Pending',
    actualExpense: 0,
    netProfit: 0,
    renoPercent: 0,
    advanceAmount: 0,
    receivedAmount: 0,
    paymentDate: '',
    paymentStatus: 'Pending',
    balanceAmount: 0,
    finalStatus: 'Open',
    partnerName: '',
    partnerContactNo: '',
    renoworldRemarks: 'Official 15-line BOQ issued (Subtotal ₹64,598 + IGST 18% ₹11,627.64 = ₹76,225.64)',
    remarks: 'Official BOQ Quote RW/QTN/26-27/088 shared with Mr. Aditya.',
    updatedOn: 'Quotation Sent',
  },
  {
    masterId: 'REN-26002',
    date: '2026-04-23',
    callReceivedDate: '2026-04-23',
    customerId: 'CUST-BSH',
    clientName: 'Bluspring',
    bankCompanyName: 'BSH',
    customerName: 'BSH',
    branchName: 'Mohali Sector 66 Tower',
    branchCode: 'NA',
    branchAddress:
      'BSH Household Appliances Manufacturing Pvt Ltd, A-506, Bestech Business Tower, Sector 66, Mohali 160062 Punjab',
    region: 'Mohali',
    state: 'Punjab',
    cityState: 'Mohali, Punjab',
    serviceType: 'Carpet Cleaning',
    workDescriptionSummary: '2500sqft carpet cleaning',
    requirement: '2500sqft carpet cleaning',
    priority: 'Medium',
    assignedTo: 'Rajesh Verma',
    accountManager: 'Rajesh Verma',
    clientSpoc: 'Mr.Alok Dubey',
    workGivenBy: 'Mr.Alok Dubey',
    contactPhone: '7678579633',
    siteContactPerson: 'Sonu',
    siteContactNumber: '9872589602',
    currentStatus: 'Part Payment',
    quotationNo: 'QT-RE/26-27/-004',
    quotationDate: '2026-04-24',
    quotationAmount: 7500,
    quotationStatus: 'Accepted',
    quotationValidity: '30 Days',
    gstType: 'IGST',
    approvalStatus: 'Approved',
    verbalApprovalStatus: 'Done',
    mailApprovalStatus: 'Done',
    approvedAmount: 7500,
    approvalDate: '2026-04-28',
    poNo: '4200016779',
    poDate: '2026-07-16',
    poAmount: 7500,
    poStatus: 'Received',
    workStatus: 'Completed',
    plannedDate: '2026-05-01',
    completionDate: '2026-05-04',
    wcrStatus: 'Yes',
    wcrDate: '2026-05-02',
    billingMonth: '2026-05-01',
    basicAmount: 7500,
    gstAmount: 1350,
    invoiceNo: 'RWE/26-27/056',
    invoiceDate: '2026-07-17',
    invoiceAmount: 8850,
    billStatus: 'Done',
    actualExpense: 6875,
    netProfit: 625,
    renoPercent: 8.333333333333332,
    advanceAmount: 0,
    receivedAmount: 8775,
    paymentDate: '2026-08-18',
    paymentStatus: 'Part Received',
    balanceAmount: 75,
    finalStatus: 'Open',
    utrReference: 'NEFT-BLUSPRING-056',
    partnerName: 'Akshar',
    technicianName: 'Akshar',
    partnerContactNo: '+91 98150 44120',
    renoworldRemarks: 'TDS deducted ₹75 by client on ₹8,850 invoice',
    remarks: 'Work/ Approval & WCR Done',
    updatedOn: 'Payment Recorded',
  },
  {
    masterId: 'REN-26003',
    date: '2026-05-13',
    callReceivedDate: '2026-05-13',
    customerId: 'CUST-IND-01',
    clientName: 'Bluspring',
    bankCompanyName: 'Indusind Bank',
    customerName: 'Indusind Bank',
    branchName: 'Assandh Karnal Branch',
    branchCode: 'NA',
    branchAddress:
      'IndusInd Bank Opp. to Grain Market, Karnal Road, Assandh, Dist: Karnal 132039, Haryana',
    region: 'Assandh',
    state: 'Haryana',
    cityState: 'Assandh, Haryana',
    serviceType: 'Plumbing',
    workDescriptionSummary: 'Plumber work',
    requirement: 'Plumber work',
    priority: 'High',
    assignedTo: 'Amit Sharma',
    accountManager: 'Amit Sharma',
    clientSpoc: 'Mr.Perminder',
    workGivenBy: 'Mr.Perminder',
    contactPhone: '6284714735',
    siteContactPerson: '**',
    siteContactNumber: '**',
    currentStatus: 'Closed',
    quotationNo: 'QT-RE/26-27/-008',
    quotationDate: '2026-05-13',
    quotationAmount: 3930,
    quotationStatus: 'Accepted',
    quotationValidity: '30 Days',
    gstType: 'IGST',
    approvalStatus: 'Approved',
    verbalApprovalStatus: 'Done',
    mailApprovalStatus: 'Done',
    approvedAmount: 3530,
    approvalDate: '2026-05-13',
    poNo: '4200015295',
    poDate: '2026-06-15',
    poAmount: 3530,
    poStatus: 'Received',
    workStatus: 'Completed',
    plannedDate: '2026-05-13',
    completionDate: '2026-05-13',
    wcrStatus: 'Yes',
    wcrDate: '2026-05-13',
    billingMonth: '2026-05-01',
    basicAmount: 3530,
    gstAmount: 635.4,
    invoiceNo: 'RWE/26-27/037',
    invoiceDate: '2026-06-25',
    invoiceAmount: 4165.4,
    billStatus: 'Done',
    isConsolidated: true,
    actualExpense: 2160,
    netProfit: 1370,
    renoPercent: 38.81019830028329,
    advanceAmount: 0,
    receivedAmount: 4165.4,
    paymentDate: '2026-07-28',
    paymentStatus: 'Received',
    balanceAmount: 0,
    closureDate: '2026-07-28',
    finalStatus: 'Closed',
    utrReference: 'NEFT-BLUSPRING-037',
    partnerName: 'Roshan Lal Plumber',
    technicianName: 'Roshan Lal Plumber',
    partnerContactNo: '+91 94162 88301',
    renoworldRemarks: 'Billed under consolidated Haryana cluster invoice RWE/26-27/037',
    remarks: 'Work/ Approval & WCR Done',
    updatedOn: 'Closed',
  },
];
