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
  'Interior & Fit Out',
  'Repair & Maintenance',
  'Electrical',
  'AC / HVAC',
  'Civil',
  'Plumbing',
  'Carpentry',
  'Facility Management',
  'ATM Maintenance',
  'Security',
  'Other',
] as const;
export type ServiceType = typeof SERVICE_TYPES[number];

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

// Section 6.1 Customer & Branch Master (12 Fields)
export interface CustomerBranch {
  customerId: string;      // e.g. CUST-0001
  customerName: string;    // e.g. HDFC Bank Ltd
  branchCode: string;      // e.g. MUM-01 / 0001
  branchName: string;      // e.g. Mumbai Apex Hub
  address?: string;        // Full street address
  city: string;            // e.g. Mumbai
  state: string;           // e.g. Maharashtra
  clientSpoc: string;      // Single Point of Contact
  contactPhone: string;    // SPOC Phone number
  email?: string;          // Official email
  gstin?: string;          // 15-character GSTIN
  remarks?: string;        // Client notes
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
  wcrStatus?: WcrStatus;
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

  // Additional Supporting Execution & Commercial Fields
  quotationValidity?: string;
  quotationStatus?: QuotationStatus;
  poStatus?: PoStatus;
  siteVisitDate?: string;
  technicianName?: string;
  actualExpense?: number;
  isConsolidated?: boolean;
  utrReference?: string;
  updatedOn?: string;
  updatedStage?: string;
}

export type MasterRegisterColumnGroup =
  | 'all'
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
