import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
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
} from '../types';
import {
  calculateJobDerivedFields,
} from '../data/mockData';

const JOBS_STORAGE_KEY = 'renoworld_crm_jobs_prod_v1';
const CUSTOMERS_STORAGE_KEY = 'renoworld_crm_customers_prod_v1';
const BLANK_MODE_KEY = 'renoworld_crm_blank_mode_prod_v1';
const SAVED_OUTPUTS_STORAGE_KEY = 'renoworld_crm_saved_outputs_prod_v1';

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
    wcrDate: string;
    branchCode?: string;
    branchAddress?: string;
    technicianName?: string;
    wcrAuthorizedSignatory?: string;
    wcrStatus: WcrStatus;
    wcrRemarks?: string;
    quotationItems?: QuotationLineItem[];
  }) => void;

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
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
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

    setSavedOutputs((prev) => [newRec, ...prev]);
    return newRec;
  };

  const deleteSavedOutput = (id: string) => {
    setSavedOutputs((prev) => prev.filter((item) => item.id !== id));
  };

  const deleteMultipleSavedOutputs = (ids: string[]) => {
    const setIds = new Set(ids);
    setSavedOutputs((prev) => prev.filter((item) => !setIds.has(item.id)));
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
    const requested = jobData.masterId?.trim();
    const alreadyExists =
      requested && jobs.some((j) => j.masterId.trim().toUpperCase() === requested.toUpperCase());
    const masterId =
      requested && !alreadyExists
        ? requested
        : computeNextMasterIdFromJobs(jobs, jobData.date);

    const derived = calculateJobDerivedFields(jobData);

    const newJob: JobRecord = {
      ...jobData,
      masterId,
      clientName: jobData.clientName || 'Direct',
      bankCompanyName: jobData.bankCompanyName || jobData.customerName,
      callReceivedDate: jobData.callReceivedDate || jobData.date,
      billingMonth: jobData.billingMonth || `${(jobData.date || new Date().toISOString().split('T')[0]).slice(0, 7)}-01`,
      accountManager: jobData.accountManager || jobData.assignedTo,
      partnerName: jobData.partnerName || jobData.technicianName,
      ...derived,
    };

    localStorage.removeItem(BLANK_MODE_KEY);
    setJobs((prev) => {
      const dup = prev.some((j) => j.masterId.trim().toUpperCase() === newJob.masterId.toUpperCase());
      const finalId = dup ? computeNextMasterIdFromJobs(prev, jobData.date) : newJob.masterId;
      return [{ ...newJob, masterId: finalId }, ...prev];
    });
    return newJob;
  };

  // Update Job with Rule 6 + 49-Col Tracker formula enforcement
  const updateJob = (masterId: string, updates: Partial<JobRecord>) => {
    setJobs((prev) =>
      prev.map((job) => {
        if (job.masterId !== masterId) return job;

        const merged: JobRecord = { ...job, ...updates };
        const derived = calculateJobDerivedFields(merged);

        return {
          ...merged,
          ...derived,
        };
      })
    );
  };

  // Delete Job
  const deleteJob = (masterId: string) => {
    setJobs((prev) => prev.filter((j) => j.masterId !== masterId));
  };

  // Add Customer / Branch
  const addCustomer = (customer: CustomerBranch) => {
    setCustomers((prev) => [customer, ...prev]);
  };

  // Update Customer / Branch
  const updateCustomer = (
    customerId: string,
    branchCode: string,
    updates: Partial<CustomerBranch>
  ) => {
    setCustomers((prev) =>
      prev.map((c) => {
        if (c.customerId === customerId && c.branchCode === branchCode) {
          return { ...c, ...updates };
        }
        return c;
      })
    );
  };

  // Delete Customer / Branch
  const deleteCustomer = (customerId: string, branchCode: string) => {
    setCustomers((prev) =>
      prev.filter((c) => !(c.customerId === customerId && c.branchCode === branchCode))
    );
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
    setJobs((prev) =>
      prev.map((job) => {
        if (job.masterId !== data.masterId) return job;

        let nextStatus: PipelineStatus = job.currentStatus;
        if (data.quotationStatus === 'Sent' && job.currentStatus === 'New') {
          nextStatus = 'Quotation Sent';
        } else if (
          data.quotationStatus === 'Accepted' &&
          (job.currentStatus === 'New' || job.currentStatus === 'Quotation Sent')
        ) {
          nextStatus = 'Approved';
        }

        const merged: JobRecord = {
          ...job,
          quotationNo: data.quotationNo,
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
          updatedOn: 'Quotation Updated',
        };

        const derived = calculateJobDerivedFields(merged);
        return { ...merged, ...derived };
      })
    );
  };

  // 1B. Dedicated WCR Certificates Sync Action
  const saveWcrCertificate = (data: {
    masterId: string;
    wcrDate: string;
    branchCode?: string;
    branchAddress?: string;
    technicianName?: string;
    wcrAuthorizedSignatory?: string;
    wcrStatus: WcrStatus;
    wcrRemarks?: string;
    quotationItems?: QuotationLineItem[];
  }) => {
    setJobs((prev) =>
      prev.map((job) => {
        if (job.masterId !== data.masterId) return job;

        const nextStatus: PipelineStatus =
          data.wcrStatus === 'Yes' &&
          ['New', 'Quotation Sent', 'Approval Pending', 'Approved', 'PO Received', 'Work In Progress'].includes(
            job.currentStatus
          )
            ? 'Completed'
            : job.currentStatus;

        const merged: JobRecord = {
          ...job,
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
          quotationItems: data.quotationItems !== undefined ? data.quotationItems : job.quotationItems,
          currentStatus: nextStatus,
          updatedOn: 'WCR Certificate Updated',
        };

        const derived = calculateJobDerivedFields(merged);
        return { ...merged, ...derived };
      })
    );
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
    setJobs((prev) =>
      prev.map((job) => {
        if (job.masterId !== data.masterId) return job;

        let nextStatus: PipelineStatus = job.currentStatus;
        if (data.poStatus === 'Received' || Boolean(data.poNo && data.poNo.trim())) {
          nextStatus = 'PO Received';
        } else if (data.approvalStatus === 'Approved') {
          nextStatus = 'Approved';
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
          updatedOn: 'PO/Approval Synced',
        };

        const derived = calculateJobDerivedFields(merged);
        return { ...merged, ...derived };
      })
    );
  };

  // 3. Work Execution & WCR Module Sync Action (with Partner & WCR Date)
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
    actualExpense?: number;
    remarks?: string;
  }) => {
    setJobs((prev) =>
      prev.map((job) => {
        if (job.masterId !== data.masterId) return job;

        let nextStatus: PipelineStatus = job.currentStatus;
        if (data.workStatus === 'Completed' && data.wcrStatus === 'Yes') {
          nextStatus = 'Completed';
        } else if (data.workStatus === 'In Progress') {
          nextStatus = 'Work In Progress';
        }

        const partner = data.partnerName || data.technicianName || job.partnerName || job.technicianName;

        const merged: JobRecord = {
          ...job,
          assignedTo: data.assignedTo || job.assignedTo,
          accountManager: data.assignedTo || job.accountManager || job.assignedTo,
          technicianName: partner,
          partnerName: partner,
          partnerContactNo: data.partnerContactNo !== undefined ? data.partnerContactNo : job.partnerContactNo,
          siteVisitDate: data.siteVisitDate || job.siteVisitDate,
          plannedDate: data.plannedDate || job.plannedDate,
          completionDate: data.completionDate || job.completionDate,
          wcrDate: data.wcrDate || (data.wcrStatus === 'Yes' && !job.wcrDate ? data.completionDate || new Date().toISOString().split('T')[0] : job.wcrDate),
          workStatus: data.workStatus,
          wcrStatus: data.wcrStatus,
          actualExpense: data.actualExpense !== undefined ? data.actualExpense : job.actualExpense,
          currentStatus: nextStatus,
          remarks: data.remarks || job.remarks,
          updatedOn: 'Work Execution Updated',
        };

        const derived = calculateJobDerivedFields(merged);
        return { ...merged, ...derived };
      })
    );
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

    setJobs((prev) =>
      prev.map((job) => {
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
          updatedOn: 'Invoice Raised',
        };

        const derived = calculateJobDerivedFields(merged);
        return { ...merged, ...derived };
      })
    );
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
    setJobs((prev) =>
      prev.map((job) => {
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
          updatedOn: 'Payment Recorded',
        };

        const derived = calculateJobDerivedFields(merged);
        return { ...merged, ...derived };
      })
    );
  };

  // Clear all data to empty slate
  const clearAllData = () => {
    setJobs([]);
    setCustomers([]);
    localStorage.setItem(BLANK_MODE_KEY, 'true');
    localStorage.removeItem(JOBS_STORAGE_KEY);
    localStorage.removeItem(CUSTOMERS_STORAGE_KEY);
  };

  // Reset helper (kept for interface compatibility)
  const resetToDemoData = () => {
    clearAllData();
  };

  const [isProductionMode, setIsProductionMode] = useState<boolean>(true);

  const toggleProductionMode = () => {
    setIsProductionMode(true);
  };

  const importData = (newJobs: JobRecord[], newCustomers: CustomerBranch[]) => {
    if (newJobs.length > 0) setJobs(newJobs);
    if (newCustomers.length > 0) setCustomers(newCustomers);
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
        saveApprovalPo,
        saveWorkExecution,
        createConsolidatedInvoice,
        recordPayment,
        savedOutputs,
        saveOutputToVault,
        deleteSavedOutput,
        deleteMultipleSavedOutputs,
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
