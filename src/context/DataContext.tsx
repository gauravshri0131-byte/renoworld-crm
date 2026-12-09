import React, { createContext, useContext, useState, useEffect, useMemo, useRef } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  COLLECTIONS,
  batchUpsertCloudDocs,
  clearCloudCollection,
  deleteCloudDoc,
  getCustomerDocId,
  sanitizeCustomerForFirestore,
  sanitizeJobForFirestore,
  sanitizePdExpenseForFirestore,
  sanitizePdTicketForFirestore,
  sanitizeSavedOutputForFirestore,
  upsertCloudDoc,
} from '../lib/firestoreSync';
import { useAuth } from './AuthContext';
import {
  JobRecord,
  CustomerBranch,
  DashboardKpis,
  CURRENT_STATUSES,
  PipelineStatus,
  QuotationStatus,
  ApprovalStatus,
  PoStatus,
  WorkStatus,
  WcrStatus,
  QuotationLineItem,
  QuotationTerms,
  GstType,
  VerbalMailStatus,
  SavedOutputRecord,
  SavedOutputFormat,
  SavedOutputCategory,
  WcrAttachment,
  LifecycleTimelineEvent,
  PaymentDistTicket,
  PaymentDistExpense,
} from '../types';
import {
  calculateJobDerivedFields,
} from '../data/mockData';

const JOBS_STORAGE_KEY = 'renoworld_crm_jobs_prod_v1';
const CUSTOMERS_STORAGE_KEY = 'renoworld_crm_customers_prod_v1';
const BLANK_MODE_KEY = 'renoworld_crm_blank_mode_prod_v1';
const SAVED_OUTPUTS_STORAGE_KEY = 'renoworld_crm_saved_outputs_prod_v1';
const PD_TICKETS_STORAGE_KEY = 'renoworld_crm_pd_tickets_v1';
const PD_EXPENSES_STORAGE_KEY = 'renoworld_crm_pd_expenses_v1';

function appendTimelineEvents(
  existing: LifecycleTimelineEvent[] | undefined,
  newEvents: Omit<LifecycleTimelineEvent, 'id' | 'recordedAt'>[]
): LifecycleTimelineEvent[] {
  const base = [...(existing || [])];
  const nowIso = new Date().toISOString();
  newEvents.forEach((ev, idx) => {
    base.push({
      id: `TL-${Date.now().toString(36)}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      stage: ev.stage,
      date: ev.date || nowIso.split('T')[0],
      recordedAt: nowIso,
      details: ev.details,
      amount: ev.amount,
    });
  });
  return base;
}

interface DataContextType {
  jobs: JobRecord[];
  customers: CustomerBranch[];
  kpis: DashboardKpis;
  pipelineStageCounts: { stage: PipelineStatus; count: number }[];
  generateNextMasterId: (jobDate?: string) => string;
  generateNextQuotationNo: (quoteDate?: string) => string;
  generateNextInvoiceNo: (invDate?: string) => string;
  generateNextPoNo: () => string;
  generateNextCustomerId: () => string;
  addJob: (jobData: Omit<JobRecord, 'masterId' | 'balanceAmount' | 'finalStatus'> & { masterId?: string }) => JobRecord;
  updateJob: (masterId: string, updates: Partial<JobRecord>) => void;
  deleteJob: (masterId: string) => void;
  addCustomer: (customer: CustomerBranch) => void;
  updateCustomer: (customerId: string, branchCode: string, updates: Partial<CustomerBranch>) => void;
  deleteCustomer: (customerId: string, branchCode: string) => void;
  resetToDemoData: () => void;
  clearAllData: () => void;
  isProductionMode: boolean;
  toggleProductionMode: () => void;
  importData: (newJobs: JobRecord[], newCustomers: CustomerBranch[]) => void;

  // Phase 3 & Renoworld Operational Lifecycle Modules Sync Actions
  saveQuotation: (data: {
    masterId: string;
    quotationNo: string;
    quotationDate: string;
    branchCode?: string;
    description?: string;
    workDescriptionSummary?: string;
    workGivenBy?: string;
    customerId?: string;
    branchAddress?: string;
    quotationAmount: number;
    quotationStatus: QuotationStatus;
    validity: string;
    quotationItems?: QuotationLineItem[];
    gstType?: GstType;
    roundOff?: number;
    advanceAmount?: number;
    paymentMode?: string;
    quotationTerms?: QuotationTerms;
    remarks?: string;
  }) => void;

  saveWcrCertificate: (data: {
    masterId: string;
    wcrNo?: string;
    wcrDate: string;
    branchCode?: string;
    branchAddress?: string;
    technicianName?: string;
    wcrAuthorizedSignatory?: string;
    wcrStatus: WcrStatus;
    wcrRemarks?: string;
    wcrAttachments?: WcrAttachment[];
    quotationItems?: QuotationLineItem[];
  }) => void;

  incompleteWcrJob: JobRecord | null;

  saveApprovalPo: (data: {
    masterId: string;
    approvalStatus: ApprovalStatus;
    verbalApprovalStatus?: VerbalMailStatus;
    mailApprovalStatus?: VerbalMailStatus;
    approvedAmount: number;
    approvalDate: string;
    poNo: string;
    poDate: string;
    poAmount: number;
    poStatus: PoStatus;
    remarks?: string;
  }) => void;

  saveWorkExecution: (data: {
    masterId: string;
    assignedTo?: string;
    technicianName?: string;
    partnerName?: string;
    partnerContactNo?: string;
    siteVisitDate?: string;
    plannedDate?: string;
    completionDate?: string;
    wcrDate?: string;
    workStatus: WorkStatus;
    wcrStatus: WcrStatus;
    wcrAttachments?: WcrAttachment[];
    actualExpense?: number;
    remarks?: string;
  }) => void;

  createConsolidatedInvoice: (data: {
    masterIds: string[];
    invoiceNo: string;
    invoiceDate: string;
    amounts: Record<string, number>;
    receivedAmount?: number;
    paymentMode?: string;
    utrReference?: string;
    remarks?: string;
  }) => void;

  recordPayment: (data: {
    masterId: string;
    invoiceNo?: string;
    paymentDate: string;
    amountReceived: number;
    mode: string;
    utrReference: string;
    isClosed?: boolean;
    remarks?: string;
  }) => void;

  // Persistent Saved Outputs Vault (stored in localStorage; deleted ONLY on explicit consent)
  savedOutputs: SavedOutputRecord[];
  saveOutputToVault: (input: {
    title: string;
    fileName: string;
    mimeType: string;
    format: SavedOutputFormat;
    category: SavedOutputCategory;
    base64: string;
    sizeBytes: number;
    masterId?: string;
    quotationNo?: string;
    clientName?: string;
    recipientEmail?: string;
  }) => SavedOutputRecord;
  deleteSavedOutput: (id: string) => void;
  deleteMultipleSavedOutputs: (ids: string[]) => void;

  // Payment Distribution Module (Ticket Master, Expense Register & Vouchers)
  paymentTickets: PaymentDistTicket[];
  paymentExpenses: PaymentDistExpense[];
  generateNextTicketId: () => string;
  generateNextVoucherNo: () => string;
  addPaymentTicket: (ticket: PaymentDistTicket) => void;
  updatePaymentTicket: (ticketId: string, updates: Partial<PaymentDistTicket>) => void;
  deletePaymentTicket: (ticketId: string) => void;
  addPaymentExpense: (
    expense: Omit<PaymentDistExpense, 'id' | 'voucherNo'> & { voucherNo?: string }
  ) => PaymentDistExpense;
  updatePaymentExpense: (id: string, updates: Partial<PaymentDistExpense>) => void;
  deletePaymentExpense: (id: string) => void;

  // Cloud Firestore real-time sync status
  cloudSyncStatus: 'idle' | 'connecting' | 'synced' | 'error';
  cloudSyncError: string | null;
  lastSyncedAt: string | null;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { firebaseUser } = useAuth();
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'idle' | 'connecting' | 'synced' | 'error'>('idle');
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  // Purge all legacy demo/test localStorage keys so client handover starts completely clean
  useEffect(() => {
    try {
      [
        'renoworld_crm_jobs_v1',
        'renoworld_crm_customers_v1',
        'renoworld_crm_jobs_v5',
        'renoworld_crm_customers_v5',
        'renoworld_crm_blank_mode_v5',
        'renoworld_crm_saved_outputs_v1',
        'renoworld_is_production_mode',
      ].forEach((k) => localStorage.removeItem(k));
    } catch {
      // ignore
    }
  }, []);

  // Initialize jobs from localStorage (clean blank [] for client handover)
  const [jobs, setJobs] = useState<JobRecord[]>(() => {
    try {
      const saved = localStorage.getItem(JOBS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Failed to load jobs from localStorage', e);
    }
    return [];
  });

  // Initialize customers from localStorage (clean blank [] for client handover)
  const [customers, setCustomers] = useState<CustomerBranch[]>(() => {
    try {
      const saved = localStorage.getItem(CUSTOMERS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Failed to load customers from localStorage', e);
    }
    return [];
  });

  // Initialize saved outputs permanently from localStorage (never cleared automatically)
  const [savedOutputs, setSavedOutputs] = useState<SavedOutputRecord[]>(() => {
    try {
      const saved = localStorage.getItem(SAVED_OUTPUTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.error('Failed to load savedOutputs from localStorage', e);
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_OUTPUTS_STORAGE_KEY, JSON.stringify(savedOutputs));
    } catch (e) {
      console.error('Failed to save outputs to localStorage (quota check)', e);
    }
  }, [savedOutputs]);

  // Payment Distribution state (strictly empty until entered by user; no auto-filled amounts)
  const [paymentTickets, setPaymentTickets] = useState<PaymentDistTicket[]>(() => {
    try {
      const saved = localStorage.getItem(PD_TICKETS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [paymentExpenses, setPaymentExpenses] = useState<PaymentDistExpense[]>(() => {
    try {
      const saved = localStorage.getItem(PD_EXPENSES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(PD_TICKETS_STORAGE_KEY, JSON.stringify(paymentTickets));
    } catch {
      // ignore
    }
  }, [paymentTickets]);

  useEffect(() => {
    try {
      localStorage.setItem(PD_EXPENSES_STORAGE_KEY, JSON.stringify(paymentExpenses));
    } catch {
      // ignore
    }
  }, [paymentExpenses]);

  // Latest state refs so synchronous CRUD handlers can compute & push atomic Firestore updates cleanly
  const jobsRef = useRef<JobRecord[]>(jobs);
  jobsRef.current = jobs;
  const customersRef = useRef<CustomerBranch[]>(customers);
  customersRef.current = customers;
  const savedOutputsRef = useRef<SavedOutputRecord[]>(savedOutputs);
  savedOutputsRef.current = savedOutputs;
  const paymentTicketsRef = useRef<PaymentDistTicket[]>(paymentTickets);
  paymentTicketsRef.current = paymentTickets;
  const paymentExpensesRef = useRef<PaymentDistExpense[]>(paymentExpenses);
  paymentExpensesRef.current = paymentExpenses;

  const actorUid = firebaseUser?.uid || null;

  const trackCloudOp = (op: Promise<unknown>, label: string) => {
    if (!firebaseUser) return;
    op.then(() => {
      setCloudSyncStatus('synced');
      setCloudSyncError(null);
      setLastSyncedAt(new Date().toISOString());
    }).catch((err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`Firestore sync error (${label}):`, err);
      setCloudSyncStatus('error');
      setCloudSyncError(`${label}: ${msg}`);
    });
  };

  // Real-time Firestore subscriptions across all shared CRM collections
  useEffect(() => {
    if (!firebaseUser) {
      setCloudSyncStatus('idle');
      setCloudSyncError(null);
      return;
    }

    setCloudSyncStatus('connecting');
    setCloudSyncError(null);

    const initializedCollections = new Set<string>();
    const markSynced = (name: string) => {
      initializedCollections.add(name);
      setCloudSyncStatus('synced');
      setLastSyncedAt(new Date().toISOString());
    };
    const handleSnapshotError = (name: string, err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`Firestore listener error (${name}):`, err);
      setCloudSyncStatus('error');
      setCloudSyncError(`${name}: ${msg}`);
    };

    const isBlankMode = (() => {
      try {
        return localStorage.getItem(BLANK_MODE_KEY) === 'true';
      } catch {
        return false;
      }
    })();

    const unsubJobs = onSnapshot(
      collection(db, COLLECTIONS.JOBS),
      (snap) => {
        if (snap.empty && !initializedCollections.has('jobs') && !isBlankMode && jobsRef.current.length > 0) {
          initializedCollections.add('jobs');
          const batch = jobsRef.current.map((j) => ({
            id: j.masterId,
            data: sanitizeJobForFirestore(j, firebaseUser.uid),
          }));
          trackCloudOp(batchUpsertCloudDocs(COLLECTIONS.JOBS, batch), 'Initial Jobs Sync');
          return;
        }
        const docs = snap.docs
          .map((d) => d.data() as JobRecord)
          .sort((a, b) =>
            (b.masterId || '').localeCompare(a.masterId || '', undefined, { numeric: true })
          );
        jobsRef.current = docs;
        setJobs(docs);
        markSynced('jobs');
      },
      (err) => handleSnapshotError('crm_jobs', err)
    );

    const unsubCustomers = onSnapshot(
      collection(db, COLLECTIONS.CUSTOMERS),
      (snap) => {
        if (snap.empty && !initializedCollections.has('customers') && !isBlankMode && customersRef.current.length > 0) {
          initializedCollections.add('customers');
          const batch = customersRef.current.map((c) => ({
            id: getCustomerDocId(c.customerId, c.branchCode),
            data: sanitizeCustomerForFirestore(c, firebaseUser.uid),
          }));
          trackCloudOp(batchUpsertCloudDocs(COLLECTIONS.CUSTOMERS, batch), 'Initial Customers Sync');
          return;
        }
        const docs = snap.docs
          .map((d) => d.data() as CustomerBranch)
          .sort((a, b) =>
            (b.customerId || '').localeCompare(a.customerId || '', undefined, { numeric: true })
          );
        customersRef.current = docs;
        setCustomers(docs);
        markSynced('customers');
      },
      (err) => handleSnapshotError('crm_customers', err)
    );

    const unsubOutputs = onSnapshot(
      collection(db, COLLECTIONS.SAVED_OUTPUTS),
      (snap) => {
        if (snap.empty && !initializedCollections.has('outputs') && savedOutputsRef.current.length > 0) {
          initializedCollections.add('outputs');
          const batch = savedOutputsRef.current
            .map((o) => {
              const sanitized = sanitizeSavedOutputForFirestore(o, firebaseUser.uid);
              return sanitized ? { id: o.id, data: sanitized } : null;
            })
            .filter((x): x is { id: string; data: Record<string, unknown> } => x !== null);
          if (batch.length > 0) {
            trackCloudOp(batchUpsertCloudDocs(COLLECTIONS.SAVED_OUTPUTS, batch), 'Initial Outputs Sync');
          }
          return;
        }
        const docs = snap.docs
          .map((d) => d.data() as SavedOutputRecord)
          .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        savedOutputsRef.current = docs;
        setSavedOutputs(docs);
        markSynced('outputs');
      },
      (err) => handleSnapshotError('crm_saved_outputs', err)
    );

    const unsubTickets = onSnapshot(
      collection(db, COLLECTIONS.PD_TICKETS),
      (snap) => {
        if (snap.empty && !initializedCollections.has('tickets') && !isBlankMode && paymentTicketsRef.current.length > 0) {
          initializedCollections.add('tickets');
          const batch = paymentTicketsRef.current.map((t) => ({
            id: t.ticketId,
            data: sanitizePdTicketForFirestore(t, firebaseUser.uid),
          }));
          trackCloudOp(batchUpsertCloudDocs(COLLECTIONS.PD_TICKETS, batch), 'Initial Tickets Sync');
          return;
        }
        const docs = snap.docs
          .map((d) => d.data() as PaymentDistTicket)
          .sort((a, b) =>
            (b.ticketId || '').localeCompare(a.ticketId || '', undefined, { numeric: true })
          );
        paymentTicketsRef.current = docs;
        setPaymentTickets(docs);
        markSynced('tickets');
      },
      (err) => handleSnapshotError('crm_pd_tickets', err)
    );

    const unsubExpenses = onSnapshot(
      collection(db, COLLECTIONS.PD_EXPENSES),
      (snap) => {
        if (snap.empty && !initializedCollections.has('expenses') && !isBlankMode && paymentExpensesRef.current.length > 0) {
          initializedCollections.add('expenses');
          const batch = paymentExpensesRef.current.map((e) => ({
            id: e.id,
            data: sanitizePdExpenseForFirestore(e, firebaseUser.uid),
          }));
          trackCloudOp(batchUpsertCloudDocs(COLLECTIONS.PD_EXPENSES, batch), 'Initial Expenses Sync');
          return;
        }
        const docs = snap.docs
          .map((d) => d.data() as PaymentDistExpense)
          .sort((a, b) =>
            (b.voucherNo || b.id || '').localeCompare(a.voucherNo || a.id || '', undefined, { numeric: true })
          );
        paymentExpensesRef.current = docs;
        setPaymentExpenses(docs);
        markSynced('expenses');
      },
      (err) => handleSnapshotError('crm_pd_expenses', err)
    );

    return () => {
      unsubJobs();
      unsubCustomers();
      unsubOutputs();
      unsubTickets();
      unsubExpenses();
    };
  }, [firebaseUser]);

  const saveOutputToVault = (input: {
    title: string;
    fileName: string;
    mimeType: string;
    format: SavedOutputFormat;
    category: SavedOutputCategory;
    base64: string;
    sizeBytes: number;
    masterId?: string;
    quotationNo?: string;
    clientName?: string;
    recipientEmail?: string;
  }): SavedOutputRecord => {
    const newRec: SavedOutputRecord = {
      id: `OUT-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      title: input.title,
      fileName: input.fileName,
      mimeType: input.mimeType,
      format: input.format,
      category: input.category,
      masterId: input.masterId,
      quotationNo: input.quotationNo,
      clientName: input.clientName,
      recipientEmail: input.recipientEmail,
      createdAt: new Date().toISOString(),
      sizeBytes: input.sizeBytes,
      contentBase64: input.base64,
    };

    const nextOutputs = [newRec, ...savedOutputsRef.current];
    savedOutputsRef.current = nextOutputs;
    setSavedOutputs(nextOutputs);

    const cloudPayload = sanitizeSavedOutputForFirestore(newRec, actorUid);
    if (cloudPayload) {
      trackCloudOp(upsertCloudDoc(COLLECTIONS.SAVED_OUTPUTS, newRec.id, cloudPayload), 'Save Output');
    }
    return newRec;
  };

  const deleteSavedOutput = (id: string) => {
    const nextOutputs = savedOutputsRef.current.filter((item) => item.id !== id);
    savedOutputsRef.current = nextOutputs;
    setSavedOutputs(nextOutputs);
    trackCloudOp(deleteCloudDoc(COLLECTIONS.SAVED_OUTPUTS, id), 'Delete Output');
  };

  const deleteMultipleSavedOutputs = (ids: string[]) => {
    const setIds = new Set(ids);
    const nextOutputs = savedOutputsRef.current.filter((item) => !setIds.has(item.id));
    savedOutputsRef.current = nextOutputs;
    setSavedOutputs(nextOutputs);
    ids.forEach((id) => {
      trackCloudOp(deleteCloudDoc(COLLECTIONS.SAVED_OUTPUTS, id), 'Delete Output');
    });
  };

  // Persist jobs to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem(JOBS_STORAGE_KEY, JSON.stringify(jobs));
    } catch (e) {
      console.error('Failed to save jobs to localStorage', e);
    }
  }, [jobs]);

  // Persist customers to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem(CUSTOMERS_STORAGE_KEY, JSON.stringify(customers));
    } catch (e) {
      console.error('Failed to save customers to localStorage', e);
    }
  }, [customers]);

  // Helpers for Financial Year & Sequential Auto-Generation across all modules
  const getFinancialYearTag = (dateStr?: string): string => {
    const targetDate = dateStr ? new Date(dateStr) : new Date();
    const valid = isNaN(targetDate.getTime()) ? new Date() : targetDate;
    const month = valid.getMonth(); // 0 = Jan, 3 = Apr
    const fullYear = valid.getFullYear();
    const startYear = month >= 3 ? fullYear : fullYear - 1;
    const s = String(startYear).slice(-2);
    const e = String(startYear + 1).slice(-2);
    return `${s}-${e}`;
  };

  const computeNextMasterIdFromJobs = (jobList: JobRecord[], jobDate?: string): string => {
    const targetDate = jobDate ? new Date(jobDate) : new Date();
    const validDate = isNaN(targetDate.getTime()) ? new Date() : targetDate;
    const yearShort = validDate.getFullYear().toString().slice(-2); // e.g. "26"
    const prefix = `REN-${yearShort}`;

    let maxSequence = 0;
    let width = 3;

    jobList.forEach((j) => {
      const cleanId = (j.masterId || '').trim().toUpperCase();
      const match = cleanId.match(/^REN-?(\d{2})-?(\d+)$/);
      if (match && match[1] === yearShort) {
        const num = parseInt(match[2], 10);
        if (!isNaN(num) && num > maxSequence) {
          maxSequence = num;
        }
        if (match[2].length > width) {
          width = match[2].length;
        }
      } else if (cleanId.startsWith(prefix)) {
        const suffix = cleanId.slice(prefix.length).replace(/\D/g, '');
        const num = parseInt(suffix, 10);
        if (!isNaN(num) && num > maxSequence) {
          maxSequence = num;
        }
        if (suffix.length > width) {
          width = suffix.length;
        }
      }
    });

    const nextSeq = maxSequence + 1;
    return `${prefix}${nextSeq.toString().padStart(width, '0')}`;
  };

  // Rule 1: Automated Master ID Generation based on Date (REN-YYXXX or REN-YYXXXX)
  const generateNextMasterId = (jobDate?: string): string => {
    return computeNextMasterIdFromJobs(jobs, jobDate);
  };

  const generateNextQuotationNo = (quoteDate?: string): string => {
    const fy = getFinancialYearTag(quoteDate);
    let maxSeq = 0;
    let width = 3;
    jobs.forEach((j) => {
      const qNo = (j.quotationNo || '').trim().toUpperCase();
      const m = qNo.match(/^RW\/QTN\/(\d{2}-\d{2})\/(\d+)$/);
      if (m && m[1] === fy) {
        const num = parseInt(m[2], 10);
        if (!isNaN(num) && num > maxSeq) maxSeq = num;
        if (m[2].length > width) width = m[2].length;
      } else if (qNo.startsWith('RW/QTN/')) {
        const tail = qNo.match(/(\d+)$/);
        if (tail) {
          const num = parseInt(tail[1], 10);
          if (!isNaN(num) && num > maxSeq) maxSeq = num;
          if (tail[1].length > width) width = tail[1].length;
        }
      }
    });
    return `RW/QTN/${fy}/${String(maxSeq + 1).padStart(width, '0')}`;
  };

  const generateNextInvoiceNo = (invDate?: string): string => {
    const fy = getFinancialYearTag(invDate);
    let maxSeq = 0;
    let width = 3;
    jobs.forEach((j) => {
      const inv = (j.invoiceNo || '').trim().toUpperCase();
      const m = inv.match(/^RWE\/(?:\d{2}-\d{2})\/(\d+)$/);
      if (m) {
        const num = parseInt(m[1], 10);
        if (!isNaN(num) && num > maxSeq) maxSeq = num;
        if (m[1].length > width) width = m[1].length;
      }
    });
    return `RWE/${fy}/${String(maxSeq + 1).padStart(width, '0')}`;
  };

  const generateNextPoNo = (): string => {
    let maxSeq = 0;
    let width = 4;
    jobs.forEach((j) => {
      const po = (j.poNo || '').trim().toUpperCase();
      const m = po.match(/^PO-?(\d+)$/);
      if (m) {
        const num = parseInt(m[1], 10);
        if (!isNaN(num) && num > maxSeq) maxSeq = num;
        if (m[1].length > width) width = m[1].length;
      }
    });
    return `PO-${String(maxSeq + 1).padStart(width, '0')}`;
  };

  const generateNextCustomerId = (): string => {
    let maxSeq = 0;
    let width = 4;
    const scanId = (raw?: string) => {
      const clean = (raw || '').trim().toUpperCase();
      const m = clean.match(/^CUST-(\d+)$/);
      if (m) {
        const num = parseInt(m[1], 10);
        if (!isNaN(num) && num > maxSeq) maxSeq = num;
        if (m[1].length >= 4) width = Math.max(width, m[1].length);
        else if (m[1].length === 3 && maxSeq >= 100) width = 3;
      }
    };
    customers.forEach((c) => scanId(c.customerId));
    jobs.forEach((j) => scanId(j.customerId));
    return `CUST-${String(maxSeq + 1).padStart(width, '0')}`;
  };

  // Add Job with Rule 1 & Rule 6 + 49-Col Tracker formula enforcement
  const addJob = (
    jobData: Omit<JobRecord, 'masterId' | 'balanceAmount' | 'finalStatus'> & { masterId?: string }
  ): JobRecord => {
    const currentList = jobsRef.current;
    const requested = jobData.masterId?.trim();
    const alreadyExists =
      requested && currentList.some((j) => j.masterId.trim().toUpperCase() === requested.toUpperCase());
    const masterId =
      requested && !alreadyExists
        ? requested
        : computeNextMasterIdFromJobs(currentList, jobData.date);

    const derived = calculateJobDerivedFields(jobData);

    const initialTimeline: Omit<LifecycleTimelineEvent, 'id' | 'recordedAt'>[] = [
      {
        stage: 'Job Created',
        date: jobData.date,
        details: `Master ID ${masterId} logged (${jobData.customerName} — ${jobData.branchName})`,
      },
    ];
    if (jobData.quotationNo) {
      initialTimeline.push({
        stage: 'Quotation Created',
        date: jobData.quotationDate || jobData.date,
        details: `Quote & WCR No. ${jobData.quotationNo} auto-generated`,
        amount: jobData.quotationAmount,
      });
    }

    const newJob: JobRecord = {
      ...jobData,
      masterId,
      wcrNo: jobData.wcrNo || (jobData.quotationNo ? jobData.quotationNo : undefined),
      wcrStatus: jobData.wcrStatus || 'No',
      timeline: appendTimelineEvents(jobData.timeline, initialTimeline),
      clientName: jobData.clientName || 'Direct',
      bankCompanyName: jobData.bankCompanyName || jobData.customerName,
      callReceivedDate: jobData.callReceivedDate || jobData.date,
      billingMonth: jobData.billingMonth || `${(jobData.date || new Date().toISOString().split('T')[0]).slice(0, 7)}-01`,
      accountManager: jobData.accountManager || jobData.assignedTo,
      partnerName: jobData.partnerName || jobData.technicianName,
      ...derived,
    };

    localStorage.removeItem(BLANK_MODE_KEY);
    const nextJobs = [newJob, ...currentList];
    jobsRef.current = nextJobs;
    setJobs(nextJobs);
    trackCloudOp(
      upsertCloudDoc(COLLECTIONS.JOBS, newJob.masterId, sanitizeJobForFirestore(newJob, actorUid)),
      'Add Job'
    );
    return newJob;
  };

  // Update Job with Rule 6 + 49-Col Tracker formula enforcement
  const updateJob = (masterId: string, updates: Partial<JobRecord>) => {
    const nextJobs = jobsRef.current.map((job) => {
      if (job.masterId !== masterId) return job;

      const merged: JobRecord = { ...job, ...updates };
      const derived = calculateJobDerivedFields(merged);
      return { ...merged, ...derived };
    });
    jobsRef.current = nextJobs;
    setJobs(nextJobs);
    const updatedJob = nextJobs.find((j) => j.masterId === masterId);
    if (updatedJob) {
      trackCloudOp(
        upsertCloudDoc(COLLECTIONS.JOBS, updatedJob.masterId, sanitizeJobForFirestore(updatedJob, actorUid)),
        'Update Job'
      );
    }
  };

  // Delete Job
  const deleteJob = (masterId: string) => {
    const nextJobs = jobsRef.current.filter((j) => j.masterId !== masterId);
    jobsRef.current = nextJobs;
    setJobs(nextJobs);
    trackCloudOp(deleteCloudDoc(COLLECTIONS.JOBS, masterId), 'Delete Job');
  };

  // Add Customer / Branch
  const addCustomer = (customer: CustomerBranch) => {
    const nextCustomers = [customer, ...customersRef.current];
    customersRef.current = nextCustomers;
    setCustomers(nextCustomers);
    trackCloudOp(
      upsertCloudDoc(
        COLLECTIONS.CUSTOMERS,
        getCustomerDocId(customer.customerId, customer.branchCode),
        sanitizeCustomerForFirestore(customer, actorUid)
      ),
      'Add Customer'
    );
  };

  // Update Customer / Branch
  const updateCustomer = (
    customerId: string,
    branchCode: string,
    updates: Partial<CustomerBranch>
  ) => {
    let updatedCust: CustomerBranch | null = null;
    const nextCustomers = customersRef.current.map((c) => {
      if (c.customerId === customerId && c.branchCode === branchCode) {
        updatedCust = { ...c, ...updates };
        return updatedCust;
      }
      return c;
    });
    customersRef.current = nextCustomers;
    setCustomers(nextCustomers);
    if (updatedCust) {
      const oldDocId = getCustomerDocId(customerId, branchCode);
      const newDocId = getCustomerDocId((updatedCust as CustomerBranch).customerId, (updatedCust as CustomerBranch).branchCode);
      if (oldDocId !== newDocId) {
        trackCloudOp(deleteCloudDoc(COLLECTIONS.CUSTOMERS, oldDocId), 'Rename Customer Branch');
      }
      trackCloudOp(
        upsertCloudDoc(COLLECTIONS.CUSTOMERS, newDocId, sanitizeCustomerForFirestore(updatedCust, actorUid)),
        'Update Customer'
      );
    }
  };

  // Delete Customer / Branch
  const deleteCustomer = (customerId: string, branchCode: string) => {
    const nextCustomers = customersRef.current.filter(
      (c) => !(c.customerId === customerId && c.branchCode === branchCode)
    );
    customersRef.current = nextCustomers;
    setCustomers(nextCustomers);
    trackCloudOp(deleteCloudDoc(COLLECTIONS.CUSTOMERS, getCustomerDocId(customerId, branchCode)), 'Delete Customer');
  };

  // 1. Quotations Module Sync Action (with BOQ Line Items, Branch Code & Payment/GST calculation — detached from WCR)
  const saveQuotation = (data: {
    masterId: string;
    quotationNo: string;
    quotationDate: string;
    branchCode?: string;
    description?: string;
    workDescriptionSummary?: string;
    workGivenBy?: string;
    customerId?: string;
    branchAddress?: string;
    quotationAmount: number;
    quotationStatus: QuotationStatus;
    validity: string;
    quotationItems?: QuotationLineItem[];
    gstType?: GstType;
    roundOff?: number;
    advanceAmount?: number;
    paymentMode?: string;
    quotationTerms?: QuotationTerms;
    remarks?: string;
  }) => {
    const nextJobs = jobsRef.current.map((job) => {
      if (job.masterId !== data.masterId) return job;

      let nextStatus: PipelineStatus = job.currentStatus;
      if (data.quotationStatus === 'Sent' && job.currentStatus === 'New') {
        nextStatus = 'Quotation Sent';
      } else if (
        data.quotationStatus === 'Accepted' &&
        (job.currentStatus === 'New' || job.currentStatus === 'Quotation Sent')
      ) {
        nextStatus = 'Approved';
      } else if (data.quotationStatus === 'Rejected') {
        nextStatus = 'Cancelled';
      }

      const isModifyingExisting = Boolean(job.quotationNo && job.quotationNo.trim().length > 0);
      const tlEvents: Omit<LifecycleTimelineEvent, 'id' | 'recordedAt'>[] = [
        {
          stage: isModifyingExisting ? 'Quotation Modified' : 'Quotation Created',
          date: data.quotationDate,
          details: `${isModifyingExisting ? 'Updated' : 'Created'} Quote & WCR ${data.quotationNo} (Status: ${data.quotationStatus})`,
          amount: data.quotationAmount,
        },
      ];
      if (data.quotationStatus === 'Accepted' && job.quotationStatus !== 'Accepted') {
        tlEvents.push({
          stage: 'Quotation Approved',
          date: data.quotationDate,
          details: `Quotation ${data.quotationNo} accepted`,
          amount: data.quotationAmount,
        });
      } else if (data.quotationStatus === 'Rejected' && job.quotationStatus !== 'Rejected') {
        tlEvents.push({
          stage: 'Quotation Rejected',
          date: data.quotationDate,
          details: data.remarks || `Quotation ${data.quotationNo} rejected`,
        });
      }

      const merged: JobRecord = {
        ...job,
        quotationNo: data.quotationNo,
        wcrNo: data.quotationNo,
        quotationDate: data.quotationDate,
        branchCode: data.branchCode !== undefined ? data.branchCode : job.branchCode,
        quotationAmount: data.quotationAmount,
        quotationStatus: data.quotationStatus,
        quotationValidity: data.validity,
        requirement: data.description || job.requirement,
        workDescriptionSummary: data.workDescriptionSummary || job.workDescriptionSummary,
        workGivenBy: data.workGivenBy || job.workGivenBy,
        customerId: data.customerId !== undefined ? data.customerId : job.customerId,
        branchAddress: data.branchAddress !== undefined ? data.branchAddress : job.branchAddress,
        quotationItems: data.quotationItems !== undefined ? data.quotationItems : job.quotationItems,
        gstType: data.gstType !== undefined ? data.gstType : job.gstType,
        roundOff: data.roundOff !== undefined ? data.roundOff : job.roundOff,
        advanceAmount: data.advanceAmount !== undefined ? data.advanceAmount : job.advanceAmount,
        paymentMode: (data.paymentMode as any) || job.paymentMode,
        quotationTerms: data.quotationTerms || job.quotationTerms,
        currentStatus: nextStatus,
        remarks: data.remarks || job.remarks,
        timeline: appendTimelineEvents(job.timeline, tlEvents),
        updatedOn: 'Quotation Updated',
      };

      const derived = calculateJobDerivedFields(merged);
      return { ...merged, ...derived };
    });
    jobsRef.current = nextJobs;
    setJobs(nextJobs);
    const updatedJob = nextJobs.find((j) => j.masterId === data.masterId);
    if (updatedJob) {
      trackCloudOp(
        upsertCloudDoc(COLLECTIONS.JOBS, updatedJob.masterId, sanitizeJobForFirestore(updatedJob, actorUid)),
        'Save Quotation'
      );
    }
  };

  // 1B. Dedicated WCR Certificates Sync Action
  const saveWcrCertificate = (data: {
    masterId: string;
    wcrNo?: string;
    wcrDate: string;
    branchCode?: string;
    branchAddress?: string;
    technicianName?: string;
    wcrAuthorizedSignatory?: string;
    wcrStatus: WcrStatus;
    wcrRemarks?: string;
    wcrAttachments?: WcrAttachment[];
    quotationItems?: QuotationLineItem[];
  }) => {
    const nextJobs = jobsRef.current.map((job) => {
      if (job.masterId !== data.masterId) return job;

      const nextStatus: PipelineStatus =
        data.wcrStatus === 'Yes' &&
        ['New', 'Quotation Sent', 'Approval Pending', 'Approved', 'PO Received', 'Work In Progress'].includes(
          job.currentStatus
        )
          ? 'Completed'
          : job.currentStatus;

      const effectiveWcrNo = data.wcrNo || job.wcrNo || job.quotationNo || job.masterId;
      const tlEvents: Omit<LifecycleTimelineEvent, 'id' | 'recordedAt'>[] = [];
      if (data.wcrStatus === 'Yes' && job.wcrStatus !== 'Yes') {
        tlEvents.push({
          stage: 'WCR Completed',
          date: data.wcrDate,
          details: `WCR ${effectiveWcrNo} verified & completed (${data.wcrAttachments?.length || job.wcrAttachments?.length || 0} attachments)`,
        });
      }

      const merged: JobRecord = {
        ...job,
        wcrNo: effectiveWcrNo,
        wcrDate: data.wcrDate,
        branchCode: data.branchCode !== undefined ? data.branchCode : job.branchCode,
        branchAddress: data.branchAddress !== undefined ? data.branchAddress : job.branchAddress,
        technicianName: data.technicianName !== undefined ? data.technicianName : job.technicianName,
        partnerName: data.technicianName !== undefined ? data.technicianName : job.partnerName,
        wcrAuthorizedSignatory:
          data.wcrAuthorizedSignatory !== undefined
            ? data.wcrAuthorizedSignatory
            : job.wcrAuthorizedSignatory,
        wcrStatus: data.wcrStatus,
        workStatus: data.wcrStatus === 'Yes' ? 'Completed' : job.workStatus,
        wcrRemarks: data.wcrRemarks !== undefined ? data.wcrRemarks : job.wcrRemarks,
        wcrAttachments: data.wcrAttachments !== undefined ? data.wcrAttachments : job.wcrAttachments,
        quotationItems: data.quotationItems !== undefined ? data.quotationItems : job.quotationItems,
        currentStatus: nextStatus,
        timeline: tlEvents.length > 0 ? appendTimelineEvents(job.timeline, tlEvents) : job.timeline,
        updatedOn: 'WCR Certificate Updated',
      };

      const derived = calculateJobDerivedFields(merged);
      return { ...merged, ...derived };
    });
    jobsRef.current = nextJobs;
    setJobs(nextJobs);
    const updatedJob = nextJobs.find((j) => j.masterId === data.masterId);
    if (updatedJob) {
      trackCloudOp(
        upsertCloudDoc(COLLECTIONS.JOBS, updatedJob.masterId, sanitizeJobForFirestore(updatedJob, actorUid)),
        'Save WCR'
      );
    }
  };

  // 2. Approvals & POs Module Sync Action (with Verbal & Mail Approval)
  const saveApprovalPo = (data: {
    masterId: string;
    approvalStatus: ApprovalStatus;
    verbalApprovalStatus?: VerbalMailStatus;
    mailApprovalStatus?: VerbalMailStatus;
    approvedAmount: number;
    approvalDate: string;
    poNo: string;
    poDate: string;
    poAmount: number;
    poStatus: PoStatus;
    remarks?: string;
  }) => {
    const nextJobs = jobsRef.current.map((job) => {
      if (job.masterId !== data.masterId) return job;

      let nextStatus: PipelineStatus = job.currentStatus;
      if (data.approvalStatus === 'Rejected') {
        nextStatus = 'Cancelled';
      } else if (data.poStatus === 'Received' || Boolean(data.poNo && data.poNo.trim())) {
        nextStatus = 'PO Received';
      } else if (data.approvalStatus === 'Approved') {
        nextStatus = 'Approved';
      } else if (data.approvalStatus === 'Pending') {
        nextStatus = 'Approval Pending';
      }

      const tlEvents: Omit<LifecycleTimelineEvent, 'id' | 'recordedAt'>[] = [];
      if (data.approvalStatus === 'Approved') {
        tlEvents.push({
          stage: 'Quotation Approved',
          date: data.approvalDate,
          amount: data.approvedAmount,
          details: `Approved (Verbal: ${data.verbalApprovalStatus || 'NA'}, Mail: ${data.mailApprovalStatus || 'NA'})${data.remarks ? ` — ${data.remarks}` : ''}`,
        });
      } else if (data.approvalStatus === 'Rejected') {
        tlEvents.push({
          stage: 'Quotation Rejected',
          date: data.approvalDate,
          details: data.remarks || 'Quotation marked Rejected',
        });
      } else if (data.approvalStatus === 'Pending') {
        tlEvents.push({
          stage: 'Quotation Modified',
          date: data.approvalDate,
          amount: data.approvedAmount,
          details: `Approval status pending / modified${data.remarks ? ` — ${data.remarks}` : ''}`,
        });
      }
      if (data.approvalStatus !== 'Rejected' && (data.poStatus === 'Received' || Boolean(data.poNo && data.poNo.trim()))) {
        tlEvents.push({
          stage: 'PO Received',
          date: data.poDate || data.approvalDate,
          amount: data.poAmount,
          details: `PO No: ${data.poNo || 'Received'}`,
        });
      }

      const merged: JobRecord = {
        ...job,
        approvalStatus: data.approvalStatus,
        verbalApprovalStatus: data.verbalApprovalStatus || job.verbalApprovalStatus,
        mailApprovalStatus: data.mailApprovalStatus || job.mailApprovalStatus,
        approvedAmount: data.approvedAmount,
        basicAmount: data.approvedAmount > 0 ? data.approvedAmount : job.basicAmount,
        approvalDate: data.approvalDate,
        poNo: data.poNo,
        poDate: data.poDate,
        poAmount: data.poAmount,
        poStatus: data.poStatus,
        currentStatus: nextStatus,
        remarks: data.remarks || job.remarks,
        timeline: appendTimelineEvents(job.timeline, tlEvents),
        updatedOn: 'PO/Approval Synced',
      };

      const derived = calculateJobDerivedFields(merged);
      return { ...merged, ...derived };
    });
    jobsRef.current = nextJobs;
    setJobs(nextJobs);
    const updatedJob = nextJobs.find((j) => j.masterId === data.masterId);
    if (updatedJob) {
      trackCloudOp(
        upsertCloudDoc(COLLECTIONS.JOBS, updatedJob.masterId, sanitizeJobForFirestore(updatedJob, actorUid)),
        'Save Approval/PO'
      );
    }
  };

  // 3. Work Execution & WCR Module Sync Action (with Partner, WCR Date & Attachments)
  const saveWorkExecution = (data: {
    masterId: string;
    assignedTo?: string;
    technicianName?: string;
    partnerName?: string;
    partnerContactNo?: string;
    siteVisitDate?: string;
    plannedDate?: string;
    completionDate?: string;
    wcrDate?: string;
    workStatus: WorkStatus;
    wcrStatus: WcrStatus;
    wcrAttachments?: WcrAttachment[];
    actualExpense?: number;
    remarks?: string;
  }) => {
    const nextJobs = jobsRef.current.map((job) => {
      if (job.masterId !== data.masterId) return job;

      let nextStatus: PipelineStatus = job.currentStatus;
      if (data.workStatus === 'Completed' && data.wcrStatus === 'Yes') {
        nextStatus = 'Completed';
      } else if (data.workStatus === 'In Progress') {
        nextStatus = 'Work In Progress';
      }

      const partner = data.partnerName || data.technicianName || job.partnerName || job.technicianName;
      const effectiveWcrDate = data.wcrDate || job.wcrDate;
      const tlEvents: Omit<LifecycleTimelineEvent, 'id' | 'recordedAt'>[] = [];

      if (data.workStatus === 'In Progress' && job.workStatus !== 'In Progress') {
        tlEvents.push({
          stage: 'Work In Progress',
          date: data.siteVisitDate || data.plannedDate || '',
          details: `Work started (${partner || 'Field Team'})`,
        });
      }
      if (data.workStatus === 'Completed' && job.workStatus !== 'Completed') {
        tlEvents.push({
          stage: 'Work Completed',
          date: data.completionDate || effectiveWcrDate || '',
          details: `Field execution completed${data.remarks ? ` — ${data.remarks}` : ''}`,
        });
      }
      if (data.wcrStatus === 'Yes' && job.wcrStatus !== 'Yes') {
        tlEvents.push({
          stage: 'WCR Completed',
          date: effectiveWcrDate || data.completionDate || '',
          details: `WCR ${job.wcrNo || job.quotationNo || job.masterId} completed & signed`,
        });
      }

      const merged: JobRecord = {
        ...job,
        wcrNo: job.wcrNo || job.quotationNo,
        assignedTo: data.assignedTo || job.assignedTo,
        accountManager: data.assignedTo || job.accountManager || job.assignedTo,
        technicianName: partner,
        partnerName: partner,
        partnerContactNo: data.partnerContactNo !== undefined ? data.partnerContactNo : job.partnerContactNo,
        siteVisitDate: data.siteVisitDate || job.siteVisitDate,
        plannedDate: data.plannedDate || job.plannedDate,
        completionDate: data.completionDate || job.completionDate,
        wcrDate: effectiveWcrDate,
        workStatus: data.workStatus,
        wcrStatus: data.wcrStatus,
        wcrAttachments: data.wcrAttachments !== undefined ? data.wcrAttachments : job.wcrAttachments,
        actualExpense: data.actualExpense !== undefined ? data.actualExpense : job.actualExpense,
        currentStatus: nextStatus,
        remarks: data.remarks || job.remarks,
        timeline: tlEvents.length > 0 ? appendTimelineEvents(job.timeline, tlEvents) : job.timeline,
        updatedOn: 'Work Execution Updated',
      };

      const derived = calculateJobDerivedFields(merged);
      return { ...merged, ...derived };
    });
    jobsRef.current = nextJobs;
    setJobs(nextJobs);
    const updatedJob = nextJobs.find((j) => j.masterId === data.masterId);
    if (updatedJob) {
      trackCloudOp(
        upsertCloudDoc(COLLECTIONS.JOBS, updatedJob.masterId, sanitizeJobForFirestore(updatedJob, actorUid)),
        'Save Work Execution'
      );
    }
  };

  // 4. Consolidated Multi-Job Invoicing Builder Sync Action (Rule 7)
  const createConsolidatedInvoice = (data: {
    masterIds: string[];
    invoiceNo: string;
    invoiceDate: string;
    amounts: Record<string, number>;
    receivedAmount?: number;
    paymentMode?: string;
    utrReference?: string;
    remarks?: string;
  }) => {
    const isMultiJob = data.masterIds.length > 1;
    const totalInvoiceAmount = Object.values(data.amounts).reduce((a, b) => a + b, 0);
    const totalRec = data.receivedAmount || 0;

    const changedJobs: JobRecord[] = [];
    const nextJobs = jobsRef.current.map((job) => {
      if (!data.masterIds.includes(job.masterId)) return job;

      const allocatedInv = data.amounts[job.masterId] || job.invoiceAmount || 0;
      let allocatedRec = 0;
      if (totalInvoiceAmount > 0 && totalRec > 0) {
        if (totalRec >= totalInvoiceAmount) {
          allocatedRec = allocatedInv;
        } else {
          allocatedRec = Math.round(((allocatedInv / totalInvoiceAmount) * totalRec) * 100) / 100;
        }
      }

      let nextStatus: PipelineStatus = 'Invoice Raised';
      if (allocatedRec >= allocatedInv && allocatedInv > 0) {
        nextStatus = 'Payment Received';
      } else if (allocatedRec > 0) {
        nextStatus = 'Part Payment';
      }

      const merged: JobRecord = {
        ...job,
        invoiceNo: data.invoiceNo,
        invoiceDate: data.invoiceDate,
        invoiceAmount: allocatedInv,
        billStatus: 'Done',
        receivedAmount: allocatedRec,
        isConsolidated: isMultiJob,
        paymentMode: (data.paymentMode as any) || job.paymentMode,
        paymentDate: allocatedRec > 0 ? data.invoiceDate : job.paymentDate,
        paymentStatus:
          allocatedRec >= allocatedInv && allocatedInv > 0
            ? 'Received'
            : allocatedRec > 0
            ? 'Part Received'
            : 'Pending',
        utrReference: data.utrReference || job.utrReference,
        currentStatus: nextStatus,
        remarks: data.remarks ? `${job.remarks ? job.remarks + ' | ' : ''}${data.remarks}` : job.remarks,
        timeline: appendTimelineEvents(job.timeline, [
          {
            stage: 'Invoice Raised',
            date: data.invoiceDate,
            amount: allocatedInv,
            details: `Invoice ${data.invoiceNo} issued`,
          },
        ]),
        updatedOn: 'Invoice Raised',
      };

      const derived = calculateJobDerivedFields(merged);
      const updated = { ...merged, ...derived };
      changedJobs.push(updated);
      return updated;
    });
    jobsRef.current = nextJobs;
    setJobs(nextJobs);
    if (changedJobs.length > 0) {
      trackCloudOp(
        batchUpsertCloudDocs(
          COLLECTIONS.JOBS,
          changedJobs.map((j) => ({ id: j.masterId, data: sanitizeJobForFirestore(j, actorUid) }))
        ),
        'Create Invoice'
      );
    }
  };

  // 5. Payments & Collections Ledger Sync Action
  const recordPayment = (data: {
    masterId: string;
    invoiceNo?: string;
    paymentDate: string;
    amountReceived: number;
    mode: string;
    utrReference: string;
    isClosed?: boolean;
    remarks?: string;
  }) => {
    const nextJobs = jobsRef.current.map((job) => {
      if (job.masterId !== data.masterId) return job;

      const prevRec = job.receivedAmount || 0;
      const newRec = Math.round((prevRec + data.amountReceived) * 100) / 100;
      const inv = job.invoiceAmount || 0;
      const bal = Math.max(0, Math.round((inv - newRec) * 100) / 100);

      let nextStatus: PipelineStatus = job.currentStatus;
      if (bal === 0 && inv > 0) {
        nextStatus = data.isClosed ? 'Closed' : 'Payment Received';
      } else if (newRec > 0) {
        nextStatus = 'Part Payment';
      }

      const tlEvents: Omit<LifecycleTimelineEvent, 'id' | 'recordedAt'>[] = [
        {
          stage: 'Payment Received',
          date: data.paymentDate,
          amount: data.amountReceived,
          details: `Mode: ${data.mode}${data.utrReference ? ` • Ref: ${data.utrReference}` : ''}`,
        },
      ];
      if (data.isClosed) {
        tlEvents.push({
          stage: 'Closed',
          date: data.paymentDate,
          details: 'Job formally closed after settlement',
        });
      }

      const merged: JobRecord = {
        ...job,
        receivedAmount: newRec,
        paymentDate: data.paymentDate,
        paymentMode: (data.mode as any) || job.paymentMode,
        utrReference: data.utrReference,
        paymentStatus: bal === 0 && inv > 0 ? 'Received' : 'Part Received',
        currentStatus: nextStatus,
        closureDate: data.isClosed ? data.paymentDate : job.closureDate,
        remarks: data.remarks ? `${job.remarks ? job.remarks + ' | ' : ''}${data.remarks}` : job.remarks,
        timeline: appendTimelineEvents(job.timeline, tlEvents),
        updatedOn: 'Payment Recorded',
      };

      const derived = calculateJobDerivedFields(merged);
      return { ...merged, ...derived };
    });
    jobsRef.current = nextJobs;
    setJobs(nextJobs);
    const updatedJob = nextJobs.find((j) => j.masterId === data.masterId);
    if (updatedJob) {
      trackCloudOp(
        upsertCloudDoc(COLLECTIONS.JOBS, updatedJob.masterId, sanitizeJobForFirestore(updatedJob, actorUid)),
        'Record Payment'
      );
    }
  };

  // Clear all data to empty slate
  const clearAllData = () => {
    jobsRef.current = [];
    customersRef.current = [];
    paymentTicketsRef.current = [];
    paymentExpensesRef.current = [];
    setJobs([]);
    setCustomers([]);
    setPaymentTickets([]);
    setPaymentExpenses([]);
    localStorage.setItem(BLANK_MODE_KEY, 'true');
    localStorage.removeItem(JOBS_STORAGE_KEY);
    localStorage.removeItem(CUSTOMERS_STORAGE_KEY);
    localStorage.removeItem(PD_TICKETS_STORAGE_KEY);
    localStorage.removeItem(PD_EXPENSES_STORAGE_KEY);

    trackCloudOp(
      Promise.all([
        clearCloudCollection(COLLECTIONS.JOBS),
        clearCloudCollection(COLLECTIONS.CUSTOMERS),
        clearCloudCollection(COLLECTIONS.PD_TICKETS),
        clearCloudCollection(COLLECTIONS.PD_EXPENSES),
      ]),
      'Clear All Cloud Data'
    );
  };

  // Payment Distribution CRUD & ID Helpers
  const generateNextTicketId = (): string => {
    const year = new Date().getFullYear();
    let maxSeq = 0;
    const scan = (id?: string) => {
      const m = (id || '').trim().toUpperCase().match(/^RW-(\d{4})-(\d+)$/);
      if (m) {
        const n = parseInt(m[2], 10);
        if (n > maxSeq) maxSeq = n;
      }
    };
    paymentTickets.forEach((t) => scan(t.ticketId));
    paymentExpenses.forEach((e) => scan(e.ticketId));
    return `RW-${year}-${String(maxSeq + 1).padStart(3, '0')}`;
  };

  const generateNextVoucherNo = (): string => {
    let maxSeq = 0;
    paymentExpenses.forEach((e) => {
      const m = (e.voucherNo || '').trim().toUpperCase().match(/^RW-(\d+)$/);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxSeq) maxSeq = n;
      }
    });
    return `RW-${String(maxSeq + 1).padStart(4, '0')}`;
  };

  const addPaymentTicket = (ticket: PaymentDistTicket) => {
    const prev = paymentTicketsRef.current;
    const idx = prev.findIndex(
      (t) => t.ticketId.trim().toUpperCase() === ticket.ticketId.trim().toUpperCase()
    );
    let next: PaymentDistTicket[];
    if (idx >= 0) {
      next = [...prev];
      next[idx] = ticket;
    } else {
      next = [ticket, ...prev];
    }
    paymentTicketsRef.current = next;
    setPaymentTickets(next);
    trackCloudOp(
      upsertCloudDoc(
        COLLECTIONS.PD_TICKETS,
        ticket.ticketId,
        sanitizePdTicketForFirestore(ticket, actorUid)
      ),
      'Save Ticket'
    );
  };

  const updatePaymentTicket = (ticketId: string, updates: Partial<PaymentDistTicket>) => {
    const next = paymentTicketsRef.current.map((t) =>
      t.ticketId === ticketId ? { ...t, ...updates } : t
    );
    paymentTicketsRef.current = next;
    setPaymentTickets(next);
    const updatedTicket = next.find((t) => t.ticketId === ticketId);
    if (updatedTicket) {
      trackCloudOp(
        upsertCloudDoc(
          COLLECTIONS.PD_TICKETS,
          updatedTicket.ticketId,
          sanitizePdTicketForFirestore(updatedTicket, actorUid)
        ),
        'Update Ticket'
      );
    }
  };

  const deletePaymentTicket = (ticketId: string) => {
    const next = paymentTicketsRef.current.filter((t) => t.ticketId !== ticketId);
    paymentTicketsRef.current = next;
    setPaymentTickets(next);
    trackCloudOp(deleteCloudDoc(COLLECTIONS.PD_TICKETS, ticketId), 'Delete Ticket');
  };

  const addPaymentExpense = (
    expense: Omit<PaymentDistExpense, 'id' | 'voucherNo'> & { voucherNo?: string }
  ): PaymentDistExpense => {
    const voucherNo = expense.voucherNo?.trim() || generateNextVoucherNo();
    const record: PaymentDistExpense = {
      ...expense,
      id: `EXP-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      voucherNo,
    };
    const next = [record, ...paymentExpensesRef.current];
    paymentExpensesRef.current = next;
    setPaymentExpenses(next);
    trackCloudOp(
      upsertCloudDoc(
        COLLECTIONS.PD_EXPENSES,
        record.id,
        sanitizePdExpenseForFirestore(record, actorUid)
      ),
      'Add Expense'
    );
    return record;
  };

  const updatePaymentExpense = (id: string, updates: Partial<PaymentDistExpense>) => {
    const next = paymentExpensesRef.current.map((e) =>
      e.id === id ? { ...e, ...updates } : e
    );
    paymentExpensesRef.current = next;
    setPaymentExpenses(next);
    const updatedExp = next.find((e) => e.id === id);
    if (updatedExp) {
      trackCloudOp(
        upsertCloudDoc(
          COLLECTIONS.PD_EXPENSES,
          updatedExp.id,
          sanitizePdExpenseForFirestore(updatedExp, actorUid)
        ),
        'Update Expense'
      );
    }
  };

  const deletePaymentExpense = (id: string) => {
    const next = paymentExpensesRef.current.filter((e) => e.id !== id);
    paymentExpensesRef.current = next;
    setPaymentExpenses(next);
    trackCloudOp(deleteCloudDoc(COLLECTIONS.PD_EXPENSES, id), 'Delete Expense');
  };

  // Single-active-WCR lock helper: returns any job whose WCR has started/generated and is NOT yet completed ('Yes')
  const incompleteWcrJob = useMemo(
    () =>
      jobs.find(
        (j) =>
          Boolean((j.wcrNo && j.wcrNo.trim()) || (j.quotationNo && j.quotationNo.trim()) || (j.wcrDate && j.wcrDate.trim())) &&
          j.wcrStatus !== 'Yes'
      ) || null,
    [jobs]
  );

  // Reset helper (kept for interface compatibility)
  const resetToDemoData = () => {
    clearAllData();
  };

  const [isProductionMode, setIsProductionMode] = useState<boolean>(true);

  const toggleProductionMode = () => {
    setIsProductionMode(true);
  };

  const importData = (newJobs: JobRecord[], newCustomers: CustomerBranch[]) => {
    localStorage.removeItem(BLANK_MODE_KEY);
    if (newJobs.length > 0) {
      jobsRef.current = newJobs;
      setJobs(newJobs);
      trackCloudOp(
        batchUpsertCloudDocs(
          COLLECTIONS.JOBS,
          newJobs.map((j) => ({ id: j.masterId, data: sanitizeJobForFirestore(j, actorUid) }))
        ),
        'Import Jobs'
      );
    }
    if (newCustomers.length > 0) {
      customersRef.current = newCustomers;
      setCustomers(newCustomers);
      trackCloudOp(
        batchUpsertCloudDocs(
          COLLECTIONS.CUSTOMERS,
          newCustomers.map((c) => ({
            id: getCustomerDocId(c.customerId, c.branchCode),
            data: sanitizeCustomerForFirestore(c, actorUid),
          }))
        ),
        'Import Customers'
      );
    }
  };

  // Reactively calculate KPIs from the live jobs list
  const kpis: DashboardKpis = useMemo(() => {
    let quotationValue = 0;
    let approvedValue = 0;
    let invoiceValue = 0;
    let receivedValue = 0;
    let outstandingBalance = 0;
    let openJobs = 0;
    let closedJobs = 0;

    jobs.forEach((j) => {
      quotationValue += Number(j.quotationAmount) || 0;
      approvedValue += Number(j.approvedAmount) || 0;
      invoiceValue += Number(j.invoiceAmount) || 0;
      receivedValue += Number(j.receivedAmount) || 0;
      outstandingBalance += Number(j.balanceAmount) || 0;

      if (j.finalStatus === 'Closed') {
        closedJobs += 1;
      } else {
        openJobs += 1;
      }
    });

    return {
      totalJobs: jobs.length,
      openJobs,
      closedJobs,
      quotationValue,
      approvedValue,
      invoiceValue,
      receivedValue,
      outstandingBalance,
    };
  }, [jobs]);

  // Reactively calculate 12-stage pipeline counts
  const pipelineStageCounts = useMemo(() => {
    const countsMap: Record<string, number> = {};
    CURRENT_STATUSES.forEach((st) => {
      countsMap[st] = 0;
    });

    jobs.forEach((j) => {
      if (countsMap[j.currentStatus] !== undefined) {
        countsMap[j.currentStatus] += 1;
      }
    });

    return CURRENT_STATUSES.map((stage) => ({
      stage,
      count: countsMap[stage] || 0,
    }));
  }, [jobs]);

  return (
    <DataContext.Provider
      value={{
        jobs,
        customers,
        kpis,
        pipelineStageCounts,
        generateNextMasterId,
        generateNextQuotationNo,
        generateNextInvoiceNo,
        generateNextPoNo,
        generateNextCustomerId,
        addJob,
        updateJob,
        deleteJob,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        resetToDemoData,
        clearAllData,
        isProductionMode,
        toggleProductionMode,
        importData,
        saveQuotation,
        saveWcrCertificate,
        incompleteWcrJob,
        saveApprovalPo,
        saveWorkExecution,
        createConsolidatedInvoice,
        recordPayment,
        savedOutputs,
        saveOutputToVault,
        deleteSavedOutput,
        deleteMultipleSavedOutputs,
        paymentTickets,
        paymentExpenses,
        generateNextTicketId,
        generateNextVoucherNo,
        addPaymentTicket,
        updatePaymentTicket,
        deletePaymentTicket,
        addPaymentExpense,
        updatePaymentExpense,
        deletePaymentExpense,
        cloudSyncStatus,
        cloudSyncError,
        lastSyncedAt,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};
