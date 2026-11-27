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
} from '../types';
import {
  INITIAL_JOBS,
  INITIAL_CUSTOMERS,
  calculateJobDerivedFields,
} from '../data/mockData';

const JOBS_STORAGE_KEY = 'renoworld_crm_jobs_v4';
const CUSTOMERS_STORAGE_KEY = 'renoworld_crm_customers_v4';
const BLANK_MODE_KEY = 'renoworld_crm_blank_mode_v4';

interface DataContextType {
  jobs: JobRecord[];
  customers: CustomerBranch[];
  kpis: DashboardKpis;
  pipelineStageCounts: { stage: PipelineStatus; count: number }[];
  generateNextMasterId: (jobDate?: string) => string;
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
    quotationTerms?: QuotationTerms;
    remarks?: string;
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
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Purge any legacy demo data stored in old keys
  useEffect(() => {
    try {
      localStorage.removeItem('renoworld_crm_jobs_v1');
      localStorage.removeItem('renoworld_crm_customers_v1');
      localStorage.removeItem('renoworld_is_production_mode');
    } catch {
      // ignore
    }
  }, []);

  // Initialize jobs from localStorage or fallback to INITIAL_JOBS
  const [jobs, setJobs] = useState<JobRecord[]>(() => {
    try {
      if (localStorage.getItem(BLANK_MODE_KEY) === 'true') return [];
      const saved = localStorage.getItem(JOBS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Failed to load jobs from localStorage', e);
    }
    return INITIAL_JOBS;
  });

  // Initialize customers from localStorage or fallback to INITIAL_CUSTOMERS
  const [customers, setCustomers] = useState<CustomerBranch[]>(() => {
    try {
      if (localStorage.getItem(BLANK_MODE_KEY) === 'true') return [];
      const saved = localStorage.getItem(CUSTOMERS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Failed to load customers from localStorage', e);
    }
    return INITIAL_CUSTOMERS;
  });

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

  // Rule 1: Automated Master ID Generation based on Date (REN-YYXXX or REN-YYXXXX)
  const generateNextMasterId = (jobDate?: string): string => {
    const targetDate = jobDate ? new Date(jobDate) : new Date();
    const validDate = isNaN(targetDate.getTime()) ? new Date() : targetDate;
    const yearShort = validDate.getFullYear().toString().slice(-2); // e.g. "26"

    const prefix = `REN-${yearShort}`;

    const yearJobIds = jobs
      .map((j) => j.masterId)
      .filter((id) => id.startsWith(prefix));

    let maxSequence = 0;
    yearJobIds.forEach((id) => {
      const suffix = id.replace(prefix, '');
      const num = parseInt(suffix, 10);
      if (!isNaN(num) && num > maxSequence) {
        maxSequence = num;
      }
    });

    const nextSeq = maxSequence + 1;
    const seqStr = nextSeq.toString().padStart(3, '0');
    return `${prefix}${seqStr}`;
  };

  // Add Job with Rule 1 & Rule 6 + 49-Col Tracker formula enforcement
  const addJob = (
    jobData: Omit<JobRecord, 'masterId' | 'balanceAmount' | 'finalStatus'> & { masterId?: string }
  ): JobRecord => {
    const masterId = jobData.masterId?.trim() || generateNextMasterId(jobData.date);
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
    setJobs((prev) => [newJob, ...prev]);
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

  // 1. Quotations Module Sync Action (with BOQ Line Items & GST calculation)
  const saveQuotation = (data: {
    masterId: string;
    quotationNo: string;
    quotationDate: string;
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

  // Reset to initial clean state with 3 demo records
  const resetToDemoData = () => {
    localStorage.removeItem(BLANK_MODE_KEY);
    setJobs(INITIAL_JOBS);
    setCustomers(INITIAL_CUSTOMERS);
    setIsProductionMode(false);
    localStorage.setItem(JOBS_STORAGE_KEY, JSON.stringify(INITIAL_JOBS));
    localStorage.setItem(CUSTOMERS_STORAGE_KEY, JSON.stringify(INITIAL_CUSTOMERS));
    localStorage.removeItem('renoworld_is_production_mode');
  };

  const [isProductionMode, setIsProductionMode] = useState<boolean>(() => {
    return localStorage.getItem('renoworld_is_production_mode') === 'true';
  });

  const toggleProductionMode = () => {
    if (!isProductionMode) {
      setJobs([]);
      setCustomers([]);
      setIsProductionMode(true);
      localStorage.setItem('renoworld_is_production_mode', 'true');
    } else {
      setJobs(INITIAL_JOBS);
      setCustomers(INITIAL_CUSTOMERS);
      setIsProductionMode(false);
      localStorage.removeItem('renoworld_is_production_mode');
    }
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
        saveApprovalPo,
        saveWorkExecution,
        createConsolidatedInvoice,
        recordPayment,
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
