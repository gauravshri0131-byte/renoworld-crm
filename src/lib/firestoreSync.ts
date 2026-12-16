import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  getDocs,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  JobRecord,
  CustomerBranch,
  SavedOutputRecord,
  PaymentDistTicket,
  PaymentDistExpense,
  CURRENT_STATUSES,
} from '../types';

export const COLLECTIONS = {
  USERS: 'crm_users',
  JOBS: 'crm_jobs',
  CUSTOMERS: 'crm_customers',
  SAVED_OUTPUTS: 'crm_saved_outputs',
  PD_TICKETS: 'crm_pd_tickets',
  PD_EXPENSES: 'crm_pd_expenses',
} as const;

/** Safe max base64 length under Firestore's 1 MiB document size ceiling */
export const MAX_FIRESTORE_BASE64_LEN = 940000;

/** Firestore doc IDs cannot contain forward slashes. */
export function encodeDocId(rawId: string): string {
  const cleaned = rawId.trim().replace(/\//g, '__');
  return cleaned || `DOC-${Date.now()}`;
}

export function getCustomerDocId(customerId: string, branchCode?: string): string {
  return `${encodeDocId(customerId || 'CUST')}___${encodeDocId(branchCode || 'DEFAULT')}`;
}

/** Recursively strips undefined keys so Firestore setDoc never rejects undefined values. */
function stripUndefined<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (input && typeof input === 'object' && !(input instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return input;
}

function clampString(val: unknown, maxLen: number): string | undefined {
  if (val === undefined || val === null) return undefined;
  return String(val).slice(0, maxLen);
}

function toFiniteNumber(val: unknown): number | undefined {
  if (val === undefined || val === null || val === '') return undefined;
  const n = Number(val);
  return Number.isFinite(n) ? n : undefined;
}

const VALID_JOB_STATUS_SET = new Set<string>(CURRENT_STATUSES);

const JOB_ALLOWED_STRING_FIELDS: Array<[keyof JobRecord, number]> = [
  ['date', 64],
  ['branchCode', 64],
  ['cityState', 200],
  ['serviceType', 100],
  ['requirement', 5000],
  ['priority', 32],
  ['assignedTo', 120],
  ['clientSpoc', 120],
  ['contactPhone', 64],
  ['quotationNo', 64],
  ['quotationDate', 64],
  ['approvalStatus', 32],
  ['approvalDate', 64],
  ['poNo', 64],
  ['poDate', 64],
  ['workStatus', 32],
  ['plannedDate', 64],
  ['completionDate', 64],
  ['wcrNo', 64],
  ['wcrStatus', 16],
  ['wcrRemarks', 5000],
  ['wcrAuthorizedSignatory', 150],
  ['invoiceNo', 64],
  ['invoiceDate', 64],
  ['paymentDate', 64],
  ['paymentStatus', 32],
  ['closureDate', 64],
  ['finalStatus', 16],
  ['remarks', 5000],
  ['customerId', 64],
  ['clientName', 200],
  ['bankCompanyName', 200],
  ['branchAddress', 1000],
  ['workGivenBy', 120],
  ['siteContactPerson', 120],
  ['siteContactNumber', 64],
  ['region', 120],
  ['state', 120],
  ['callReceivedDate', 64],
  ['verbalApprovalStatus', 32],
  ['mailApprovalStatus', 32],
  ['wcrDate', 64],
  ['billingMonth', 32],
  ['billStatus', 32],
  ['renoworldRemarks', 5000],
  ['partnerName', 150],
  ['partnerContactNo', 64],
  ['accountManager', 150],
  ['workDescriptionSummary', 2000],
  ['gstType', 32],
  ['quotationValidity', 100],
  ['quotationStatus', 32],
  ['poStatus', 32],
  ['siteVisitDate', 64],
  ['technicianName', 150],
  ['paymentMode', 32],
  ['utrReference', 120],
  ['updatedOn', 120],
  ['updatedStage', 120],
];

const JOB_ALLOWED_NUMBER_FIELDS: Array<keyof JobRecord> = [
  'quotationAmount',
  'approvedAmount',
  'poAmount',
  'invoiceAmount',
  'receivedAmount',
  'balanceAmount',
  'ageing',
  'basicAmount',
  'gstAmount',
  'netProfit',
  'renoPercent',
  'advanceAmount',
  'roundOff',
  'gstPercent',
  'actualExpense',
];

/** Validates & normalizes a JobRecord to strictly conform to firestore.rules. */
export function sanitizeJobForFirestore(
  job: JobRecord,
  actorUid?: string | null
): Record<string, unknown> {
  const safeStatus = VALID_JOB_STATUS_SET.has(job.currentStatus) ? job.currentStatus : 'New';
  const docObj: Record<string, unknown> = {
    masterId: (job.masterId || '').trim().slice(0, 64) || `REN-AUTO-${Date.now()}`,
    customerName: (job.customerName || '').trim().slice(0, 200) || 'Unnamed Customer',
    branchName: (job.branchName || '').trim().slice(0, 200) || 'Main Branch',
    currentStatus: safeStatus,
    updatedAt: new Date().toISOString(),
  };

  if (actorUid) {
    docObj.updatedBy = actorUid.slice(0, 128);
  }

  for (const [key, maxLen] of JOB_ALLOWED_STRING_FIELDS) {
    const val = clampString(job[key], maxLen);
    if (val !== undefined) docObj[key as string] = val;
  }

  for (const key of JOB_ALLOWED_NUMBER_FIELDS) {
    const num = toFiniteNumber(job[key]);
    if (num !== undefined) docObj[key as string] = num;
  }

  if (typeof job.isConsolidated === 'boolean') {
    docObj.isConsolidated = job.isConsolidated;
  }
  if (Array.isArray(job.quotationItems)) {
    docObj.quotationItems = stripUndefined(job.quotationItems.slice(0, 500));
  }
  if (Array.isArray(job.wcrAttachments)) {
    // Exclude overly large inline attachment payloads if needed so doc stays < 1 MiB
    docObj.wcrAttachments = stripUndefined(job.wcrAttachments.slice(0, 30));
  }
  if (Array.isArray(job.timeline)) {
    docObj.timeline = stripUndefined(job.timeline.slice(0, 500));
  }
  if (job.quotationTerms && typeof job.quotationTerms === 'object') {
    docObj.quotationTerms = stripUndefined(job.quotationTerms);
  }

  return stripUndefined(docObj);
}

export function sanitizeCustomerForFirestore(
  cust: CustomerBranch,
  actorUid?: string | null
): Record<string, unknown> {
  const docObj: Record<string, unknown> = {
    customerId: (cust.customerId || '').trim().slice(0, 64) || `CUST-${Date.now()}`,
    customerName: (cust.customerName || '').trim().slice(0, 200) || 'Unnamed Customer',
    updatedAt: new Date().toISOString(),
  };
  if (actorUid) docObj.updatedBy = actorUid.slice(0, 128);

  const strFields: Array<[keyof CustomerBranch, number]> = [
    ['clientName', 200],
    ['branchCode', 64],
    ['branchName', 200],
    ['address', 1000],
    ['city', 120],
    ['state', 120],
    ['clientSpoc', 150],
    ['contactPhone', 64],
    ['siteContactPerson', 150],
    ['siteContactNumber', 64],
    ['email', 254],
    ['gstin', 32],
    ['remarks', 5000],
  ];
  for (const [k, max] of strFields) {
    const val = clampString(cust[k], max);
    if (val !== undefined) docObj[k as string] = val;
  }

  return stripUndefined(docObj);
}

export function sanitizeSavedOutputForFirestore(
  rec: SavedOutputRecord,
  actorUid?: string | null
): Record<string, unknown> | null {
  if (!rec.contentBase64 || rec.contentBase64.length > MAX_FIRESTORE_BASE64_LEN) {
    return null;
  }
  const docObj: Record<string, unknown> = {
    id: rec.id.slice(0, 128),
    title: (rec.title || 'Saved Output').slice(0, 300),
    fileName: (rec.fileName || 'output.pdf').slice(0, 300),
    mimeType: (rec.mimeType || 'application/octet-stream').slice(0, 128),
    format: rec.format,
    category: rec.category,
    sizeBytes: Math.max(0, Number(rec.sizeBytes) || 0),
    contentBase64: rec.contentBase64,
    createdAt: (rec.createdAt || new Date().toISOString()).slice(0, 64),
    updatedAt: new Date().toISOString(),
  };
  if (actorUid) docObj.updatedBy = actorUid.slice(0, 128);
  if (rec.masterId) docObj.masterId = rec.masterId.slice(0, 64);
  if (rec.quotationNo) docObj.quotationNo = rec.quotationNo.slice(0, 64);
  if (rec.clientName) docObj.clientName = rec.clientName.slice(0, 200);
  if (rec.recipientEmail) docObj.recipientEmail = rec.recipientEmail.slice(0, 254);

  return stripUndefined(docObj);
}

export function sanitizePdTicketForFirestore(
  ticket: PaymentDistTicket,
  actorUid?: string | null
): Record<string, unknown> {
  const validStatuses = ['Open', 'In Progress', 'Pending Approval', 'Pending', 'Done'];
  const docObj: Record<string, unknown> = {
    ticketId: (ticket.ticketId || '').trim().slice(0, 64) || `RW-${Date.now()}`,
    client: (ticket.client || '').trim().slice(0, 200) || 'Unnamed Client',
    approvalAmount: Math.max(0, Number(ticket.approvalAmount) || 0),
    callStatus: validStatuses.includes(ticket.callStatus) ? ticket.callStatus : 'Open',
    updatedAt: new Date().toISOString(),
  };
  if (typeof ticket.addGst === 'boolean') docObj.addGst = ticket.addGst;
  const tGstPct = toFiniteNumber(ticket.gstPercent);
  if (tGstPct !== undefined) docObj.gstPercent = tGstPct;
  const tGstAmt = toFiniteNumber(ticket.gstAmount);
  if (tGstAmt !== undefined) docObj.gstAmount = tGstAmt;
  const tTotalGst = toFiniteNumber(ticket.totalWithGst);
  if (tTotalGst !== undefined) docObj.totalWithGst = tTotalGst;
  if (actorUid) docObj.updatedBy = actorUid.slice(0, 128);

  const strFields: Array<[keyof PaymentDistTicket, number]> = [
    ['ticketDate', 64],
    ['branchName', 200],
    ['branchCode', 64],
    ['branchAddress', 1000],
    ['complaintDetails', 5000],
    ['clientApprovalRef', 200],
    ['remarks', 5000],
  ];
  for (const [k, max] of strFields) {
    const val = clampString(ticket[k], max);
    if (val !== undefined) docObj[k as string] = val;
  }

  return stripUndefined(docObj);
}

export function sanitizePdExpenseForFirestore(
  exp: PaymentDistExpense,
  actorUid?: string | null
): Record<string, unknown> {
  const docObj: Record<string, unknown> = {
    id: exp.id.slice(0, 128),
    ticketId: (exp.ticketId || '').trim().slice(0, 64) || 'UNASSIGNED',
    amount: Math.max(0, Number(exp.amount) || 0),
    status: exp.status === 'Paid' ? 'Paid' : 'Pending',
    updatedAt: new Date().toISOString(),
  };
  if (typeof exp.addGst === 'boolean') docObj.addGst = exp.addGst;
  const eGstPct = toFiniteNumber(exp.gstPercent);
  if (eGstPct !== undefined) docObj.gstPercent = eGstPct;
  const eGstAmt = toFiniteNumber(exp.gstAmount);
  if (eGstAmt !== undefined) docObj.gstAmount = eGstAmt;
  const eTotalGst = toFiniteNumber(exp.totalWithGst);
  if (eTotalGst !== undefined) docObj.totalWithGst = eTotalGst;
  if (actorUid) docObj.updatedBy = actorUid.slice(0, 128);

  const strFields: Array<[keyof PaymentDistExpense, number]> = [
    ['fundTransferDate', 64],
    ['client', 200],
    ['branchName', 200],
    ['branchCode', 64],
    ['expenseHead', 200],
    ['description', 5000],
    ['paidToVendor', 200],
    ['paymentMode', 32],
    ['paymentReference', 200],
    ['billProofName', 300],
    ['paidBy', 150],
    ['voucherNo', 64],
    ['remarks', 5000],
    ['preparedBy', 150],
    ['approvedBy', 150],
  ];
  for (const [k, max] of strFields) {
    const val = clampString(exp[k], max);
    if (val !== undefined) docObj[k as string] = val;
  }
  if (exp.billProofData && exp.billProofData.length <= MAX_FIRESTORE_BASE64_LEN) {
    docObj.billProofData = exp.billProofData;
  }

  return stripUndefined(docObj);
}

export async function upsertCloudDoc(
  collectionName: string,
  docId: string,
  payload: Record<string, unknown>
): Promise<void> {
  await setDoc(doc(db, collectionName, encodeDocId(docId)), payload, { merge: true });
}

export async function deleteCloudDoc(
  collectionName: string,
  docId: string
): Promise<void> {
  await deleteDoc(doc(db, collectionName, encodeDocId(docId)));
}

export async function clearCloudCollection(collectionName: string): Promise<void> {
  const snap = await getDocs(collection(db, collectionName));
  if (snap.empty) return;
  const docs = snap.docs;
  for (let i = 0; i < docs.length; i += 400) {
    const batch = writeBatch(db);
    docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
}

export async function batchUpsertCloudDocs(
  collectionName: string,
  entries: Array<{ id: string; data: Record<string, unknown> }>
): Promise<void> {
  if (entries.length === 0) return;
  for (let i = 0; i < entries.length; i += 400) {
    const batch = writeBatch(db);
    entries.slice(i, i + 400).forEach(({ id, data }) => {
      batch.set(doc(db, collectionName, encodeDocId(id)), data, { merge: true });
    });
    await batch.commit();
  }
}
