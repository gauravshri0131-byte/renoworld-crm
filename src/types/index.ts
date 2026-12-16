export type UserRole = 'SUPER_ADMIN' | 'OPS_MANAGER' | 'FIELD_ENGINEER' | 'ACCOUNTS';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roleTitle: string;
  avatarText: string;
}

// Section 5 Exact Lists & Enumerations
export const CURRENT_STATUSES = [
  'New',
  'Quotation Sent',
  'Approval Pending',
  'Approved',
  'PO Received',
  'Work In Progress',
  'Completed',
  'Invoice Raised',
  'Part Payment',
  'Payment Received',
  'Closed',
  'Cancelled',
] as const;
export type PipelineStatus = typeof CURRENT_STATUSES[number];

export const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'] as const;
export type Priority = typeof PRIORITIES[number] | 'Critical';

export const SERVICE_TYPES = [
  'Electrical',
  'Carpentry',
  'Plumbing',
  'AC / HVAC',
  'Carpet Cleaning',
  'Shutter',
  'Interior & Fit Out',
  'Repair & Maintenance',
  'Civil',
  'Facility Management',
  'ATM Maintenance',
  'Security',
  'Other',
] as const;
export type ServiceType = typeof SERVICE_TYPES[number];

export const UOM_OPTIONS = [
  'Nos',
  'Nos.',
  'Pair',
  'Sqft',
  'SQFT',
  'Rft',
  'RFT',
  'Mtr',
  'MTR',
  'Box',
  'Lsum',
  'LS',
  'Set',
  'Kg',
  'Ltr',
  'Bag',
  'Pkt',
  'Roll',
  'Cubic Ft',
  'Per Day',
  'Length (7 Feet)',
  'Hours',
  'Days',
] as const;
export const RC_NRC_OPTIONS = ['RC', 'NRC'] as const;
export const VERBAL_MAIL_STATUSES = ['Pending', 'Done', 'NA'] as const;
export type VerbalMailStatus = typeof VERBAL_MAIL_STATUSES[number];
export type GstType = 'IGST' | 'CGST_SGST' | 'NONE';
export type WcrItemCategory = 'Carpenter' | 'Electrical' | 'Civil' | 'Plumber' | 'Add +';

export interface QuotationLineItem {
  id: string;
  sn: number;
  description: string;
  hsnCode: string;
  uom: string;
  rcNrc: 'RC' | 'NRC';
  qty: number;
  unitPrice: number;
  total: number;
  grossValue: number;
  catalogCategory?: WcrItemCategory;
  catalogItemCode?: string;
}

export interface QuotationTerms {
  paymentTerms: string;
  validityDays: string;
  deliveryTime: string;
  warranty: string;
  taxesNote: string;
  additionalCostsNote: string;
}

export const QUOTATION_STATUSES = [
  'Draft',
  'Sent',
  'Revised',
  'Accepted',
  'Rejected',
  'Expired',
] as const;
export type QuotationStatus = typeof QUOTATION_STATUSES[number];

export const APPROVAL_STATUSES = [
  'Pending',
  'Approved',
  'Rejected',
  'Not Required',
] as const;
export type ApprovalStatus = typeof APPROVAL_STATUSES[number];

export const PO_STATUSES = ['Pending', 'Received', 'Not Required'] as const;
export type PoStatus = typeof PO_STATUSES[number];

export interface WcrAttachment {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataBase64: string;
  uploadedAt: string;
}

export type LifecycleTimelineEventType =
  | 'Job Created'
  | 'Quotation Created'
  | 'Quotation Modified'
  | 'Quotation Sent'
  | 'Quotation Approved'
  | 'Quotation Rejected'
  | 'PO Received'
  | 'Work In Progress'
  | 'Work Completed'
  | 'WCR Completed'
  | 'Invoice Raised'
  | 'Payment Received'
  | 'Closed';

export interface LifecycleTimelineEvent {
  id: string;
  stage: LifecycleTimelineEventType | string;
  date: string;
  recordedAt: string;
  details?: string;
  amount?: number;
}

export interface PaymentDistTicket {
  ticketId: string;
  ticketDate: string;
  client: string;
  branchName: string;
  branchCode: string;
  branchAddress: string;
  complaintDetails: string;
  approvalAmount: number; // Manually fillable — never auto-filled (can be auto-fetched from Quotation)
  addGst?: boolean;
  gstPercent?: number;
  gstAmount?: number;
  totalWithGst?: number;
  callStatus: 'Open' | 'In Progress' | 'Pending Approval' | 'Pending' | 'Done';
  clientApprovalRef: string;
  remarks: string;
}

export interface PaymentDistExpense {
  id: string;
  ticketId: string;
  fundTransferDate: string;
  client: string;
  branchName: string;
  branchCode?: string;
  expenseHead: string;
  description: string;
  paidToVendor: string;
  amount: number; // Manually fillable — never auto-filled
  addGst?: boolean;
  gstPercent?: number;
  gstAmount?: number;
  totalWithGst?: number;
  paymentMode: PaymentMode | 'Cash';
  paymentReference: string;
  billProofName?: string;
  billProofData?: string;
  paidBy: string;
  voucherNo: string;
  status: 'Paid' | 'Pending';
  remarks: string;
  preparedBy?: string;
  approvedBy?: string;
}

export const WORK_STATUSES = [
  'Not Started',
  'Scheduled',
  'In Progress',
  'Completed',
  'On Hold',
  'Cancelled',
] as const;
export type WorkStatus = typeof WORK_STATUSES[number];

export const WCR_STATUSES = ['Yes', 'No'] as const;
export type WcrStatus = typeof WCR_STATUSES[number];

export const PAYMENT_STATUSES = [
  'Not Due',
  'Pending',
  'Part Received',
  'Received',
  'Overdue',
] as const;
export type PaymentStatus = typeof PAYMENT_STATUSES[number];

export const PAYMENT_MODES = ['NEFT/RTGS', 'IMPS', 'UPI', 'Cheque'] as const;
export type PaymentMode = typeof PAYMENT_MODES[number];

export const FINAL_STATUSES = ['Open', 'Closed'] as const;
export type FinalStatus = typeof FINAL_STATUSES[number];

// Section 6.1 Customer & Branch Master (Extended with Aggregator / End-Bank & Site Contact)
export interface CustomerBranch {
  customerId: string;        // e.g. CUST-0001 or NA
  clientName?: string;       // e.g. Bluspring or Direct
  customerName: string;      // Bank/Company Name e.g. CSB Bank Ltd, Indusind Bank, BSH
  branchCode: string;        // e.g. 631, MUM-01, NA
  branchName: string;        // e.g. Bhajanpura - New Delhi Branch
  address?: string;          // Full street address
  city: string;              // Region / City e.g. New Delhi, Mohali
  state: string;             // e.g. Delhi, Punjab, Haryana, Rajasthan
  clientSpoc: string;        // Bank/Company SPOC Name
  contactPhone: string;      // Bank/Company SPOC Number
  siteContactPerson?: string;// Site Contact Person
  siteContactNumber?: string;// Site Contact Number
  email?: string;            // Official email
  gstin?: string;            // 15-character GSTIN
  remarks?: string;          // Client notes
}

// Section 6.2 Master Register (All 36 Columns)
export interface JobRecord {
  // Col 1: Master ID (Auto-generated: REN-YYXXXX)
  masterId: string;
  // Col 2: Date
  date: string;
  // Col 3: Customer
  customerName: string;
  // Col 4: Branch
  branchName: string;
  // Col 5: Branch Code
  branchCode: string;
  // Col 6: City/State
  cityState: string;
  // Col 7: Service Type
  serviceType: ServiceType;
  // Col 8: Requirement / Job Description
  requirement: string;
  // Col 9: Priority
  priority: Priority;
  // Col 10: Assigned To
  assignedTo: string;
  // Col 11: Client SPOC
  clientSpoc: string;
  // Col 12: Contact
  contactPhone: string;
  // Col 13: Current Status
  currentStatus: PipelineStatus;
  // Col 14: Quotation No.
  quotationNo?: string;
  // Col 15: Quotation Date
  quotationDate?: string;
  // Col 16: Quotation Amount
  quotationAmount?: number;
  // Col 17: Approval Status
  approvalStatus?: ApprovalStatus;
  // Col 18: Approved Amount
  approvedAmount?: number;
  // Col 19: Approval Date
  approvalDate?: string;
  // Col 20: PO No.
  poNo?: string;
  // Col 21: PO Date
  poDate?: string;
  // Col 22: PO Amount
  poAmount?: number;
  // Col 23: Work Status
  workStatus?: WorkStatus;
  // Col 24: Planned Date
  plannedDate?: string;
  // Col 25: Completion Date
  completionDate?: string;
  // Col 26: WCR Status
  wcrNo?: string;
  wcrStatus?: WcrStatus;
  wcrRemarks?: string;
  wcrAuthorizedSignatory?: string;
  wcrAttachments?: WcrAttachment[];
  timeline?: LifecycleTimelineEvent[];
  // Col 27: Invoice No.
  invoiceNo?: string;
  // Col 28: Invoice Date
  invoiceDate?: string;
  // Col 29: Invoice Amount
  invoiceAmount?: number;
  // Col 30: Received Amount
  receivedAmount?: number;
  // Col 31: Payment Date
  paymentDate?: string;
  // Col 32: Payment Status
  paymentStatus?: PaymentStatus;
  // Col 33: Balance Amount (Computed Formula: MAX(0, invoiceAmount - receivedAmount))
  balanceAmount?: number;
  // Col 34: Closure Date
  closureDate?: string;
  // Col 35: Final Status (Computed Formula: 'Closed' if closureDate || currentStatus === 'Closed' else 'Open')
  finalStatus?: FinalStatus;
  // Col 36: Remarks
  remarks?: string;

  // Additional Supporting Execution, Commercial & 49-Col Renoworld Tracker Fields
  customerId?: string;
  clientName?: string;           // Aggregator / Client Name (e.g. Bluspring, Direct)
  bankCompanyName?: string;      // End Bank / Company (e.g. CSB Bank Ltd, Indusind Bank, BSH)
  branchAddress?: string;        // Full Branch Address
  workGivenBy?: string;          // e.g. Mr. Aditya
  siteContactPerson?: string;    // On-site contact name
  siteContactNumber?: string;    // On-site contact number
  region?: string;               // City / Region e.g. Mohali, New Delhi
  state?: string;                // State e.g. Delhi, Punjab, Haryana, Rajasthan
  callReceivedDate?: string;     // Call Received Date
  ageing?: number;               // Computed ageing in days
  verbalApprovalStatus?: VerbalMailStatus; // Quote Verbal Approval Status (Pending / Done / NA)
  mailApprovalStatus?: VerbalMailStatus;   // Mail Approval Status (Pending / Done / NA)
  wcrDate?: string;              // WCR completion date
  billingMonth?: string;         // Month e.g. 2026-05-01
  basicAmount?: number;          // Basic taxable amount before GST
  gstAmount?: number;            // 18% GST computed (Basic * 0.18)
  netProfit?: number;            // Computed Basic Amount - EXP Amount
  renoPercent?: number;          // Computed (Net Profit / Basic Amount) * 100
  billStatus?: 'Pending' | 'Done'; // Bill Status
  advanceAmount?: number;        // Advance paid if any
  renoworldRemarks?: string;     // Internal Renoworld Remarks
  partnerName?: string;          // Partner / Technician / Vendor Name
  partnerContactNo?: string;     // Partner contact number
  accountManager?: string;       // Account Manager name

  // Official Line-Item BOQ Quotation Support
  workDescriptionSummary?: string; // Overall work summary e.g. "Electrical, Carpentry and Plumber Work"
  quotationItems?: QuotationLineItem[];
  gstType?: GstType;             // IGST vs CGST_SGST vs NONE
  gstPercent?: number;           // Explicit / custom GST rate % (default 18 when GST enabled, 0 when NONE)
  roundOff?: number;
  quotationTerms?: QuotationTerms;

  // Legacy / Workflow flags
  quotationValidity?: string;
  quotationStatus?: QuotationStatus;
  poStatus?: PoStatus;
  siteVisitDate?: string;
  technicianName?: string;
  actualExpense?: number;
  isConsolidated?: boolean;
  paymentMode?: PaymentMode;
  utrReference?: string;
  updatedOn?: string;
  updatedStage?: string;
}

export type MasterRegisterColumnGroup =
  | 'all'
  | 'tracker_49'
  | 'client_site'
  | 'quotation_po'
  | 'work_wcr'
  | 'invoice_payment';

export interface DashboardKpis {
  totalJobs: number;
  openJobs: number;
  closedJobs: number;
  quotationValue: number;
  approvedValue: number;
  invoiceValue: number;
  receivedValue: number;
  outstandingBalance: number;
}

export type SavedOutputFormat = 'PDF' | 'XLSX' | 'CSV';
export type SavedOutputCategory =
  | 'Quotation'
  | 'WCR Certificate'
  | 'Payment Receipt'
  | 'Voucher'
  | '49-Col Tracker'
  | 'Combined Bundle'
  | 'Master Workbook';

export interface SavedOutputRecord {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  format: SavedOutputFormat;
  category: SavedOutputCategory;
  masterId?: string;
  quotationNo?: string;
  clientName?: string;
  recipientEmail?: string;
  createdAt: string;
  sizeBytes: number;
  contentBase64: string;
}
