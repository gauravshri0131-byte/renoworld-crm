import React, { useState } from 'react';
import {
  FileText,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  ExternalLink,
  Edit2,
  X,
  Send,
  Lock,
  Printer,
  Mail,
  FileSpreadsheet,
  FileDown,
  Trash2,
  ChevronDown,
  ChevronUp,
  CreditCard,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import {
  JobRecord,
  QUOTATION_STATUSES,
  QuotationStatus,
  QuotationLineItem,
  QuotationTerms,
  GstType,
  WcrItemCategory,
  PAYMENT_MODES,
  PaymentMode,
  UOM_OPTIONS,
  RC_NRC_OPTIONS,
} from '../../types';
import { formatINR } from '../../utils/formatters';
import {
  DEFAULT_QUOTATION_TERMS,
  calculateQuotationBoqTotals,
  getJobGstSummary,
} from '../../data/mockData';
import {
  exportOfficialQuotationExcel,
  exportOfficialQuotationCSV,
} from '../../utils/excelEngine';
import {
  generateOfficialQuotationPDFPayload,
} from '../../utils/pdfEngine';
import { QuotationPreviewModal } from './QuotationPreviewModal';
import { EmailOutputModal } from '../outputs/EmailOutputModal';
import { WcrCatalogItemPicker, inferCatalogCategory } from '../wcr/WcrCatalogItemPicker';
import { WcrRateCardItem } from '../../data/wcrRateCardItems';

interface QuotationsModuleProps {
  onSelectJob: (job: JobRecord) => void;
  canManageQuotations?: boolean;
}

const WORK_DESCRIPTION_OPTIONS = [
  'Civil & Construction',
  'Interior & Renovation',
  'Carpentry & Furniture work',
  'HVAC & Air Conditioning',
  'Electrical Works',
  'Plumbing & Sanitary',
  'Painting & Polishing',
  'Flooring & Tiling',
  'Waterproofing',
  'False Ceiling & Partition',
  'Aluminium & Glass Work',
  'Fabrication & Welding',
  'Masonry Work',
  'Fire & Safety Systems',
  'CCTV & Surveillance',
  'IT & Networking',
  'UPS & Power Backup',
  'DG & Transformer',
  'Earthing & Lightning Protection',
  'Solar & Renewable Energy',
  'Security Services',
  'Housekeeping Services',
  'Facility Management',
  'Manpower & Staffing',
  'Pest Control',
  'Signage & Branding',
  'Repair & Maintenance',
  'AMC / CMC Services',
  'Material Supply',
  'Turnkey Projects',
  'Other Services',
] as const;

const VALIDITY_PRESETS = [
  '7 Days',
  '10 Days',
  '15 Days',
  '30 Days',
  '45 Days',
  '60 Days',
] as const;

const PAYMENT_TERM_PRESETS = [
  '100% Advance',
  '50% Adv., 50% After Completion',
  '30% Adv., 70% After Completion',
  '100% After Completion',
  'As Per PO',
  'As Per Agreement',
] as const;

const GST_PERCENT_OPTIONS = [0, 5, 12, 18, 28] as const;

function normalizeValidityMode(raw?: string): { mode: string; normalized: string } {
  const clean = (raw || '').trim();
  if (!clean || clean.toUpperCase() === 'NA') return { mode: '', normalized: '' };
  const compact = clean.toLowerCase().replace(/\s+/g, '');
  const matched = VALIDITY_PRESETS.find((p) => p.toLowerCase().replace(/\s+/g, '') === compact);
  if (matched) return { mode: matched, normalized: matched };
  return { mode: '__CUSTOM__', normalized: clean };
}

function inferPaymentTermMode(raw?: string): string {
  const clean = (raw || '').trim();
  if (!clean || clean.includes('[Start the work')) return '';
  const stripped = clean.replace(/^1\.\s*payment\s*terms:\s*/i, '').trim();
  const norm = stripped.toLowerCase().replace(/[\s,.]+/g, '');
  const matched = PAYMENT_TERM_PRESETS.find(
    (p) => p.toLowerCase().replace(/[\s,.]+/g, '') === norm
  );
  return matched || '__CUSTOM__';
}

const createEmptyLineItem = (sn: number): QuotationLineItem => ({
  id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  sn,
  description: '',
  catalogCategory: 'Carpenter',
  catalogItemCode: '',
  hsnCode: '995419',
  uom: 'Nos.',
  rcNrc: 'RC',
  qty: 1,
  unitPrice: 0,
  total: 0,
  grossValue: 0,
});

export const QuotationsModule: React.FC<QuotationsModuleProps> = ({
  onSelectJob,
  canManageQuotations = true,
}) => {
  const { jobs, addJob, saveQuotation, deleteJob, saveOutputToVault, generateNextQuotationNo, generateNextMasterId } = useData();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [previewJob, setPreviewJob] = useState<JobRecord | null>(null);
  const [emailJob, setEmailJob] = useState<JobRecord | null>(null);
  const [emailInitialIds, setEmailInitialIds] = useState<string[]>([]);
  const [selectedMasterId, setSelectedMasterId] = useState('');
  const [newClientName, setNewClientName] = useState('');

  // Form State
  const [quotationNo, setQuotationNo] = useState('');
  const [quotationDate, setQuotationDate] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [workGivenBy, setWorkGivenBy] = useState('');
  const [branchAddress, setBranchAddress] = useState('');
  const [workSummary, setWorkSummary] = useState('');
  const [quotedAmount, setQuotedAmount] = useState<number>(0);
  const [quotationStatus, setQuotationStatus] = useState<QuotationStatus>('Sent');
  const [validity, setValidity] = useState('');
  const [validityMode, setValidityMode] = useState<string>('');
  const [paymentTermsMode, setPaymentTermsMode] = useState<string>('');
  const [gstType, setGstType] = useState<GstType>('IGST');
  const [gstPercent, setGstPercent] = useState<number>(18);
  const [roundOff, setRoundOff] = useState<number>(0);
  const [boqItems, setBoqItems] = useState<QuotationLineItem[]>([]);
  const [terms, setTerms] = useState<QuotationTerms>(DEFAULT_QUOTATION_TERMS);
  const [showTermsEditor, setShowTermsEditor] = useState(false);
  const [remarks, setRemarks] = useState('');
  // Commercial payment details for Quotation
  const [advanceAmount, setAdvanceAmount] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('NEFT/RTGS');

  // Jobs that have a quotation or are active in the pipeline
  const quotedJobs = jobs.filter(
    (j) =>
      Boolean(j.quotationNo) ||
      ['New', 'Quotation Sent', 'Approval Pending', 'Approved'].includes(j.currentStatus)
  );

  const totalQuotedValue = jobs.reduce((sum, j) => sum + (j.quotationAmount || 0), 0);
  const sentQuotesCount = jobs.filter(
    (j) => j.quotationStatus === 'Sent' || j.currentStatus === 'Quotation Sent'
  ).length;
  const acceptedQuotesCount = jobs.filter(
    (j) =>
      j.quotationStatus === 'Accepted' ||
      ['Approved', 'PO Received', 'Work In Progress', 'Completed', 'Invoice Raised', 'Part Payment', 'Payment Received', 'Closed'].includes(
        j.currentStatus
      )
  ).length;

  const hydrateFromJob = (jobToQuote: JobRecord) => {
    setSelectedMasterId(jobToQuote.masterId);
    const qDate = jobToQuote.quotationDate || '';
    const autoQuoteNo = jobToQuote.quotationNo || generateNextQuotationNo(qDate || undefined);
    setQuotationNo(autoQuoteNo);
    setQuotationDate(qDate);
    setCustomerId(jobToQuote.customerId || '');
    setBranchCode(jobToQuote.branchCode || '');
    setWorkGivenBy(jobToQuote.workGivenBy || jobToQuote.clientSpoc || '');
    setBranchAddress(jobToQuote.branchAddress || `${jobToQuote.branchName}, ${jobToQuote.cityState}`);
    setWorkSummary(jobToQuote.workDescriptionSummary || jobToQuote.requirement || '');
    setQuotationStatus(jobToQuote.quotationStatus || 'Sent');
    const valInfo = normalizeValidityMode(jobToQuote.quotationValidity);
    setValidity(valInfo.normalized);
    setValidityMode(valInfo.mode);

    const stateStr = (jobToQuote.state || jobToQuote.cityState || '').toLowerCase();
    const defaultGst: GstType =
      jobToQuote.gstType || (stateStr.includes('rajasthan') ? 'CGST_SGST' : 'IGST');
    setGstType(defaultGst);
    setGstPercent(
      defaultGst === 'NONE'
        ? 0
        : jobToQuote.gstPercent !== undefined
        ? Number(jobToQuote.gstPercent)
        : 18
    );
    setRoundOff(jobToQuote.roundOff || 0);
    const loadedTerms = jobToQuote.quotationTerms || DEFAULT_QUOTATION_TERMS;
    setTerms(loadedTerms);
    setPaymentTermsMode(inferPaymentTermMode(loadedTerms.paymentTerms));
    setRemarks(jobToQuote.remarks || '');
    setAdvanceAmount(jobToQuote.advanceAmount || 0);
    setPaymentMode(jobToQuote.paymentMode || 'NEFT/RTGS');

    if (jobToQuote.quotationItems && jobToQuote.quotationItems.length > 0) {
      setBoqItems(jobToQuote.quotationItems.map((it) => ({ ...it })));
      const sub = jobToQuote.quotationItems.reduce((s, it) => s + (Number(it.grossValue) || 0), 0);
      setQuotedAmount(sub);
    } else {
      const initialAmt = jobToQuote.quotationAmount || 0;
      setBoqItems([
        {
          id: `item-${Date.now()}`,
          sn: 1,
          description: jobToQuote.workDescriptionSummary || jobToQuote.requirement || '',
          catalogCategory: 'Carpenter',
          catalogItemCode: '',
          hsnCode: '995419',
          uom: 'Nos.',
          rcNrc: 'RC',
          qty: 1,
          unitPrice: initialAmt,
          total: initialAmt,
          grossValue: initialAmt,
        },
      ]);
      setQuotedAmount(initialAmt);
    }
  };

  const resetNewQuoteForm = () => {
    setSelectedMasterId('__NEW__');
    setNewClientName('');
    setQuotationNo(generateNextQuotationNo());
    setQuotationDate('');
    setCustomerId('');
    setBranchCode('');
    setWorkGivenBy('');
    setBranchAddress('');
    setWorkSummary('');
    setQuotedAmount(0);
    setQuotationStatus('Sent');
    setValidity('');
    setValidityMode('');
    setGstType('IGST');
    setGstPercent(18);
    setRoundOff(0);
    setBoqItems([createEmptyLineItem(1)]);
    setTerms({ ...DEFAULT_QUOTATION_TERMS, paymentTerms: '' });
    setPaymentTermsMode('');
    setRemarks('');
    setAdvanceAmount(0);
    setPaymentMode('NEFT/RTGS');
    setShowTermsEditor(false);
  };

  const handleOpenCreate = (targetJob?: JobRecord) => {
    if (targetJob) {
      hydrateFromJob(targetJob);
      setShowTermsEditor(false);
    } else {
      resetNewQuoteForm();
    }
    setIsModalOpen(true);
  };

  const handleMasterIdSelect = (mId: string) => {
    if (mId === '__NEW__') {
      resetNewQuoteForm();
      return;
    }
    const matched = jobs.find((j) => j.masterId === mId);
    if (matched) {
      hydrateFromJob(matched);
    } else {
      resetNewQuoteForm();
      setSelectedMasterId(mId);
    }
  };

  const handleLineItemChange = (
    idx: number,
    field: keyof QuotationLineItem,
    value: string | number
  ) => {
    const updated = boqItems.map((it, i) => {
      if (i !== idx) return it;
      const next = { ...it, [field]: value };
      const q = Number(next.qty) || 0;
      const up = Number(next.unitPrice) || 0;
      const rowTotal = Math.round(q * up * 100) / 100;
      next.total = rowTotal;
      next.grossValue = rowTotal;
      return next;
    });
    setBoqItems(updated);
    const newSubtotal = updated.reduce((s, r) => s + (Number(r.grossValue) || 0), 0);
    setQuotedAmount(Math.round(newSubtotal * 100) / 100);
  };

  const handleBoqCategoryChange = (idx: number, category: WcrItemCategory) => {
    const updated = boqItems.map((it, i) => {
      if (i !== idx) return it;
      return {
        ...it,
        catalogCategory: category,
        catalogItemCode: '',
        ...(category === 'Add +' ? {} : { description: '' }),
      };
    });
    setBoqItems(updated);
  };

  const handleSelectBoqCatalogItem = (idx: number, catItem: WcrRateCardItem) => {
    const updated = boqItems.map((it, i) => {
      if (i !== idx) return it;
      return {
        ...it,
        catalogCategory: catItem.category,
        catalogItemCode: catItem.itemCode,
        description: catItem.description,
        uom: catItem.unit || it.uom || 'Nos.',
      };
    });
    setBoqItems(updated);
  };

  const handleAddLineItem = () => {
    setBoqItems([...boqItems, createEmptyLineItem(boqItems.length + 1)]);
  };

  const handleRemoveLineItem = (idx: number) => {
    const next = boqItems
      .filter((_, i) => i !== idx)
      .map((item, i) => ({ ...item, sn: i + 1 }));
    setBoqItems(next);
    const newSubtotal = next.reduce((s, r) => s + (Number(r.grossValue) || 0), 0);
    setQuotedAmount(Math.round(newSubtotal * 100) / 100);
  };

  const hasPopulatedBoq = boqItems.some(
    (it) => it.description.trim().length > 0 && (Number(it.grossValue) || 0) > 0
  );
  const effectiveItemsForTotals: QuotationLineItem[] = hasPopulatedBoq
    ? boqItems
    : [
        {
          id: 'lump-sum-calc',
          sn: 1,
          description: workSummary || 'Quotation',
          hsnCode: '995419',
          uom: 'LS',
          rcNrc: 'RC',
          qty: 1,
          unitPrice: Number(quotedAmount) || 0,
          total: Number(quotedAmount) || 0,
          grossValue: Number(quotedAmount) || 0,
        },
      ];
  const boqTotals = calculateQuotationBoqTotals(effectiveItemsForTotals, gstType, roundOff, gstPercent);

  const saveQuoteAndOptionallyPreview = (openPreview = false) => {
    if (!selectedMasterId) {
      showToast('Master ID Required', 'Please select a Master ID for this quotation.', 'error');
      return;
    }

    if (!quotationDate.trim()) {
      showToast(
        'Quote Date Required',
        'Please enter the mandatory Quotation Date before saving or continuing.',
        'error'
      );
      return;
    }

    const cleanItems = boqItems
      .filter((it) => it.description.trim().length > 0)
      .map((it, idx) => ({ ...it, sn: idx + 1 }));

    const finalBasicAmount =
      cleanItems.length > 0
        ? boqTotals.subtotal
        : Number(quotedAmount) || 0;

    let finalJobForPreview: JobRecord | undefined;
    let effectiveMasterId = selectedMasterId;

    if (selectedMasterId === '__NEW__') {
      if (!newClientName.trim()) {
        showToast(
          'Client / Bank Name Required',
          'Please enter the Client / Bank Name to create the new Quotation & Master ID.',
          'error'
        );
        return;
      }

      const derivedBranch =
        branchAddress.trim().slice(0, 200) ||
        branchCode.trim() ||
        'Main Branch';

      const createdJob = addJob({
        date: quotationDate,
        callReceivedDate: quotationDate,
        customerId: customerId || '',
        clientName: 'Direct',
        bankCompanyName: newClientName.trim(),
        customerName: newClientName.trim(),
        branchName: derivedBranch,
        branchCode: branchCode.trim(),
        branchAddress: branchAddress.trim(),
        cityState: branchAddress.trim().slice(0, 120),
        serviceType: 'Repair & Maintenance',
        requirement: workSummary || 'Quotation & R&M Services',
        workDescriptionSummary: workSummary || 'Quotation & R&M Services',
        priority: 'Medium',
        assignedTo: 'Operations',
        clientSpoc: workGivenBy || 'Branch Manager',
        workGivenBy: workGivenBy || 'Branch Manager',
        contactPhone: '',
        currentStatus: quotationStatus === 'Accepted' ? 'Approved' : 'Quotation Sent',
        quotationNo,
        quotationDate,
        quotationAmount: finalBasicAmount,
        quotationStatus,
        quotationValidity: validity,
        quotationItems: cleanItems,
        gstType,
        gstPercent: gstType === 'NONE' ? 0 : Number(gstPercent) || 0,
        roundOff: Number(roundOff) || 0,
        quotationTerms: terms,
        advanceAmount: Number(advanceAmount) || 0,
        receivedAmount: Number(advanceAmount) || 0,
        paymentMode,
        remarks,
      });

      effectiveMasterId = createdJob.masterId;
      finalJobForPreview = createdJob;
    } else {
      saveQuotation({
        masterId: selectedMasterId,
        quotationNo,
        quotationDate,
        quotationAmount: finalBasicAmount,
        quotationStatus,
        validity,
        customerId,
        branchCode: branchCode.trim(),
        workGivenBy,
        branchAddress,
        workDescriptionSummary: workSummary,
        description: workSummary,
        quotationItems: cleanItems,
        gstType,
        gstPercent: gstType === 'NONE' ? 0 : Number(gstPercent) || 0,
        roundOff: Number(roundOff) || 0,
        quotationTerms: terms,
        advanceAmount: Number(advanceAmount) || 0,
        paymentMode,
        remarks,
      });

      const targetJob = jobs.find((j) => j.masterId === selectedMasterId);
      if (targetJob) {
        finalJobForPreview = {
          ...targetJob,
          quotationNo,
          quotationDate,
          quotationAmount: finalBasicAmount,
          quotationStatus,
          quotationValidity: validity,
          customerId,
          branchCode: branchCode.trim() || targetJob.branchCode,
          workGivenBy,
          branchAddress,
          workDescriptionSummary: workSummary,
          requirement: workSummary || targetJob.requirement,
          quotationItems: cleanItems,
          gstType,
          gstPercent: gstType === 'NONE' ? 0 : Number(gstPercent) || 0,
          roundOff: Number(roundOff) || 0,
          quotationTerms: terms,
          advanceAmount: Number(advanceAmount) || 0,
          receivedAmount: Math.max(targetJob.receivedAmount || 0, Number(advanceAmount) || 0),
          paymentMode,
          remarks,
        };
      }
    }

    showToast(
      'Official Quotation Saved',
      `${quotationNo} (${cleanItems.length} items, Basic ${formatINR(finalBasicAmount)}, GST ${formatINR(boqTotals.gstAmount)}, Total ${formatINR(boqTotals.totalQuoteAmount)}) synced to ${effectiveMasterId}.`,
      'success'
    );

    setIsModalOpen(false);

    if (openPreview && finalJobForPreview) {
      setPreviewJob(finalJobForPreview);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveQuoteAndOptionallyPreview();
  };

  const filteredJobs = quotedJobs.filter((j) => {
    const matchesQuery =
      searchQuery.trim() === '' ||
      j.masterId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (j.quotationNo && j.quotationNo.toLowerCase().includes(searchQuery.toLowerCase())) ||
      j.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (j.clientName && j.clientName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      j.branchName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' || (j.quotationStatus || 'Draft') === statusFilter;

    return matchesQuery && matchesStatus;
  });

  const activeSelectedJob = jobs.find((j) => j.masterId === selectedMasterId);

  return (
    <div className="space-y-6">
      {/* Top Banner & Action */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <FileText className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Quotations &amp; BOQ Generator
            </h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold border border-slate-200">
              RW/QTN Official BOQ Engine
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Build line-item BOQs with HSN, UOM, RC/NRC &amp; 18% GST (IGST / CGST+SGST) and export exact Renoworld Quotations (PDF / .xlsx / .csv).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {jobs.length > 0 && (
            <button
              onClick={() => setPreviewJob(jobs[0])}
              className="flex items-center gap-1.5 px-3.5 py-2.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 rounded-lg text-xs font-semibold transition shadow-2xs cursor-pointer"
            >
              <Printer className="w-4 h-4 text-indigo-600" />
              <span>Preview Official Format</span>
            </button>
          )}

          {canManageQuotations ? (
            <button
              onClick={() => handleOpenCreate()}
              className="flex items-center gap-2 px-4 py-2.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create / Edit BOQ Quote</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 text-slate-500 rounded-lg text-xs font-medium border border-slate-200">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Quotations Restricted (RBAC)</span>
            </div>
          )}
        </div>
      </div>

      {/* KPI Metric Chips */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">Total Basic Quoted Value</span>
            <FileText className="w-4 h-4 text-blue-500" />
          </div>
          <p className="font-mono text-xl sm:text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatINR(totalQuotedValue)}
          </p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Before 18% GST across all quotes</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">Sent &amp; Pending Client Review</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="font-mono text-xl sm:text-2xl font-bold text-amber-700 mt-2 tabular-nums">
            {sentQuotesCount} Quotes
          </p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Awaiting formal verbal / mail approval</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">Accepted &amp; Won</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="font-mono text-xl sm:text-2xl font-bold text-emerald-700 mt-2 tabular-nums">
            {acceptedQuotesCount} Quotes
          </p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Converted to approved jobs</span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Quote No (RW/QTN...), Master ID, Client, Bank..."
            className="w-full pl-9 pr-4 py-2 bg-white border border-[#E2E8F0] rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 shadow-2xs font-mono"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-medium">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900"
          >
            <option value="ALL">All Quotation Statuses</option>
            {QUOTATION_STATUSES.map((qs) => (
              <option key={qs} value={qs}>
                {qs}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quotations Table */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-subtle overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600 border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4">Quotation No.</th>
                <th className="py-3.5 px-4">Master ID &amp; Date</th>
                <th className="py-3.5 px-4">Client / Bank &amp; Branch</th>
                <th className="py-3.5 px-4">BOQ Items</th>
                <th className="py-3.5 px-4">Subtotal (Basic)</th>
                <th className="py-3.5 px-4">Total Incl. GST</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Export / Print / Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredJobs.length > 0 ? (
                filteredJobs.map((j) => {
                  const itemCnt = j.quotationItems?.length || 0;
                  const gstSummary = getJobGstSummary(j);
                  const subAmt = gstSummary.basicAmount;
                  const totalInclGst = gstSummary.totalWithGst;

                  return (
                    <tr
                      key={j.masterId}
                      className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                      onClick={() => onSelectJob(j)}
                    >
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        <div className="flex items-center gap-1.5">
                          <span>{j.quotationNo || 'Draft Quote'}</span>
                          <ExternalLink className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition" />
                        </div>
                        {(j.wcrNo || j.quotationNo) && (
                          <span
                            className={`inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                              j.wcrStatus === 'Yes'
                                ? 'bg-teal-50 text-teal-800 border-teal-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            WCR: {j.wcrNo || j.quotationNo} ({j.wcrStatus === 'Yes' ? 'Done' : 'Pending'})
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono">
                        <div className="flex flex-col">
                          <span className="font-semibold text-blue-600">{j.masterId}</span>
                          <span className="text-[11px] text-slate-500">{j.quotationDate || j.date}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-900">
                            {j.clientName && j.clientName !== 'Direct'
                              ? `${j.clientName} • ${j.bankCompanyName || j.customerName}`
                              : j.customerName}
                          </span>
                          <span className="text-[11px] text-slate-500 truncate max-w-[220px]">
                            {j.branchName} ({j.branchCode})
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono text-[11px] font-semibold">
                          {itemCnt > 0 ? `${itemCnt} BOQ Items` : 'Lump-sum'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-slate-800 tabular-nums">
                        {formatINR(subAmt)}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900 tabular-nums">
                        <div className="flex flex-col">
                          <span>{formatINR(totalInclGst)}</span>
                          <span className="text-[10px] text-slate-500 font-normal">
                            {gstSummary.gstType === 'NONE' || gstSummary.gstPercent === 0
                              ? 'No GST (0%)'
                              : gstSummary.gstType === 'CGST_SGST'
                              ? `+ ${formatINR(gstSummary.gstAmount)} (${gstSummary.halfGstPercent}% CGST + ${gstSummary.halfGstPercent}% SGST)`
                              : `+ ${formatINR(gstSummary.gstAmount)} (IGST ${gstSummary.gstPercent}%)`}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${
                            j.quotationStatus === 'Accepted'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : j.quotationStatus === 'Sent'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : j.quotationStatus === 'Rejected'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {j.quotationStatus || 'Draft'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setPreviewJob(j)}
                            className="p-1.5 text-slate-800 hover:bg-slate-100 rounded-md transition cursor-pointer"
                            title="Print Preview Official Quotation"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              const payload = exportOfficialQuotationExcel(j, true);
                              saveOutputToVault({
                                title: `Quotation Excel — ${j.quotationNo || j.masterId}`,
                                fileName: payload.fileName,
                                mimeType: payload.mimeType,
                                format: 'XLSX',
                                category: 'Quotation',
                                base64: payload.base64,
                                sizeBytes: payload.sizeBytes,
                                masterId: j.masterId,
                                quotationNo: j.quotationNo,
                                clientName:
                                  j.clientName && j.clientName !== 'Direct'
                                    ? `${j.clientName} • ${j.bankCompanyName || j.customerName}`
                                    : j.bankCompanyName || j.customerName,
                              });
                              showToast(
                                'Quotation .xlsx Downloaded & Saved',
                                `Exported ${payload.fileName} and saved to Vault.`,
                                'success'
                              );
                            }}
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-md transition cursor-pointer"
                            title="Download Quotation Excel (.xlsx)"
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              const payload = exportOfficialQuotationCSV(j, true);
                              saveOutputToVault({
                                title: `Quotation CSV — ${j.quotationNo || j.masterId}`,
                                fileName: payload.fileName,
                                mimeType: payload.mimeType,
                                format: 'CSV',
                                category: 'Quotation',
                                base64: payload.base64,
                                sizeBytes: payload.sizeBytes,
                                masterId: j.masterId,
                                quotationNo: j.quotationNo,
                                clientName:
                                  j.clientName && j.clientName !== 'Direct'
                                    ? `${j.clientName} • ${j.bankCompanyName || j.customerName}`
                                    : j.bankCompanyName || j.customerName,
                              });
                              showToast(
                                'Quotation .csv Downloaded & Saved',
                                `Exported ${payload.fileName} and saved to Vault.`,
                                'success'
                              );
                            }}
                            className="p-1.5 text-sky-600 hover:bg-sky-50 rounded-md transition cursor-pointer"
                            title="Download Exact Quotation CSV"
                          >
                            <FileDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              const payload = generateOfficialQuotationPDFPayload(j);
                              const saved = saveOutputToVault({
                                title: `Quotation PDF — ${j.quotationNo || j.masterId}`,
                                fileName: payload.fileName,
                                mimeType: payload.mimeType,
                                format: 'PDF',
                                category: 'Quotation',
                                base64: payload.base64,
                                sizeBytes: payload.sizeBytes,
                                masterId: j.masterId,
                                quotationNo: j.quotationNo,
                                clientName:
                                  j.clientName && j.clientName !== 'Direct'
                                    ? `${j.clientName} • ${j.bankCompanyName || j.customerName}`
                                    : j.bankCompanyName || j.customerName,
                              });
                              setEmailInitialIds([saved.id]);
                              setEmailJob(j);
                            }}
                            className="p-1.5 text-violet-600 hover:bg-violet-50 rounded-md transition cursor-pointer"
                            title="Prepare Email with Quotation Outputs & Custom Body"
                          >
                            <Mail className="w-3.5 h-3.5" />
                          </button>
                          {canManageQuotations ? (
                            <>
                              <button
                                onClick={() => handleOpenCreate(j)}
                                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition cursor-pointer"
                                title="Edit BOQ Line Items & Quote Details"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  const label = j.quotationNo || j.masterId;
                                  if (
                                    window.confirm(
                                      `Delete Quotation ${label} (${j.customerName}) permanently from CRM & Cloud?`
                                    )
                                  ) {
                                    deleteJob(j.masterId);
                                    showToast(
                                      'Quotation Deleted',
                                      `${label} (${j.masterId}) removed from CRM & Cloud.`,
                                      'info'
                                    );
                                  }
                                }}
                                className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition cursor-pointer"
                                title="Delete Quotation Record"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <Lock className="w-3.5 h-3.5 text-slate-300" />
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="py-14 text-center text-xs text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <p className="text-sm font-semibold text-slate-700">No quotations logged yet</p>
                      <p className="text-xs text-slate-400">
                        Click &quot;Create / Edit BOQ Quote&quot; above to build an official Renoworld quotation.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Official Quotation Print Preview Modal */}
      <QuotationPreviewModal
        job={previewJob}
        isOpen={Boolean(previewJob)}
        onClose={() => setPreviewJob(null)}
      />

      {/* Prepare Email Modal */}
      <EmailOutputModal
        isOpen={Boolean(emailJob)}
        onClose={() => setEmailJob(null)}
        initialSelectedIds={emailInitialIds}
        contextJob={emailJob}
      />

      {/* Full BOQ Line-Item Quotation Builder Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div
            onClick={() => setIsModalOpen(false)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
          />

          <div className="flex min-h-full items-center justify-center p-3 sm:p-6">
            <div className="relative w-full max-w-5xl bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 sm:p-7 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Official Renoworld Quotation &amp; BOQ Builder
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Add line items with HSN, UOM, RC/NRC, QTY &amp; Unit Price. Automatically calculates Subtotal, 18% GST, and updates Master ID.
                  </p>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Row 1: Master ID & Quotation Header Metadata */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                  <div className="md:col-span-5">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                      Linked Job (Master ID) <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={selectedMasterId}
                      onChange={(e) => handleMasterIdSelect(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-800 focus:outline-none focus:border-slate-900"
                      required
                    >
                      {jobs.map((j) => (
                        <option key={j.masterId} value={j.masterId}>
                          {j.masterId} — {j.customerName} ({j.branchName})
                        </option>
                      ))}
                      <option value="__NEW__">
                        + Create New Job + Quote (Auto ID: {generateNextMasterId(quotationDate)})
                      </option>
                    </select>
                  </div>

                  {selectedMasterId === '__NEW__' && (
                    <div className="md:col-span-7">
                      <label className="block text-[11px] font-semibold text-indigo-700 mb-1">
                        New Client / Bank Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={newClientName}
                        onChange={(e) => setNewClientName(e.target.value)}
                        placeholder="e.g. CSB Bank Ltd"
                        className="w-full px-3 py-2 bg-white border border-indigo-300 rounded-lg text-xs font-semibold text-slate-900"
                        required
                      />
                    </div>
                  )}

                  <div className={selectedMasterId === '__NEW__' ? 'md:col-span-4' : 'md:col-span-3'}>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                        Quotation No <span className="text-rose-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setQuotationNo(generateNextQuotationNo(quotationDate))}
                        className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
                        title="Generate next sequential Quotation No"
                      >
                        Auto Next
                      </button>
                    </div>
                    <input
                      type="text"
                      value={quotationNo}
                      onChange={(e) => setQuotationNo(e.target.value)}
                      placeholder="RW/QTN/26-27/088"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-slate-900"
                      required
                    />
                  </div>

                  <div className={selectedMasterId === '__NEW__' ? 'md:col-span-4' : 'md:col-span-2'}>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                      Quote Date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={quotationDate}
                      onChange={(e) => setQuotationDate(e.target.value)}
                      className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:border-slate-900"
                      required
                    />
                  </div>

                  <div className={selectedMasterId === '__NEW__' ? 'md:col-span-4' : 'md:col-span-2'}>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                      Valid Until
                    </label>
                    <select
                      value={validityMode}
                      onChange={(e) => {
                        const mode = e.target.value;
                        setValidityMode(mode);
                        if (mode === '__CUSTOM__') {
                          setValidity((prev) => (/^\d{4}-\d{2}-\d{2}$/.test(prev) ? prev : ''));
                        } else {
                          setValidity(mode);
                        }
                      }}
                      className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-slate-900"
                    >
                      <option value="">-- Select Validity --</option>
                      {VALIDITY_PRESETS.map((preset) => (
                        <option key={preset} value={preset}>
                          {preset}
                        </option>
                      ))}
                      <option value="__CUSTOM__">Custom Date</option>
                    </select>
                    {validityMode === '__CUSTOM__' && (
                      <input
                        type="date"
                        value={/^\d{4}-\d{2}-\d{2}$/.test(validity) ? validity : ''}
                        onChange={(e) => setValidity(e.target.value)}
                        className="mt-1.5 w-full px-2.5 py-1.5 bg-white border border-indigo-300 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:border-indigo-500"
                      />
                    )}
                  </div>

                  {/* Row 2 inside header block: Customer ID, Branch Code, Work Given By, Summary */}
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Customer ID
                    </label>
                    <input
                      type="text"
                      value={customerId}
                      onChange={(e) => setCustomerId(e.target.value)}
                      placeholder="Optional"
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Branch Code
                    </label>
                    <input
                      type="text"
                      value={branchCode}
                      onChange={(e) => setBranchCode(e.target.value)}
                      placeholder="Editable Code"
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Work Given By
                    </label>
                    <input
                      type="text"
                      value={workGivenBy}
                      onChange={(e) => setWorkGivenBy(e.target.value)}
                      placeholder="e.g. Mr. Aditya"
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"
                    />
                  </div>

                  <div className="md:col-span-4">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Description of Work (Summary Header)
                    </label>
                    <select
                      value={workSummary}
                      onChange={(e) => setWorkSummary(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:border-slate-900"
                    >
                      <option value="">-- Select Description of Work --</option>
                      {workSummary &&
                        !WORK_DESCRIPTION_OPTIONS.includes(
                          workSummary as (typeof WORK_DESCRIPTION_OPTIONS)[number]
                        ) && <option value={workSummary}>{workSummary}</option>}
                      {WORK_DESCRIPTION_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Quotation Status
                    </label>
                    <select
                      value={quotationStatus}
                      onChange={(e) => setQuotationStatus(e.target.value as QuotationStatus)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
                    >
                      {QUOTATION_STATUSES.map((qs) => (
                        <option key={qs} value={qs}>
                          {qs}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-12">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Branch Address (Printed under CUSTOMER INFO){activeSelectedJob ? ` — ${activeSelectedJob.customerName}` : ''}
                    </label>
                    <input
                      type="text"
                      value={branchAddress}
                      onChange={(e) => setBranchAddress(e.target.value)}
                      placeholder="THE PRINCIPAL OFFICER, BRANCH ADDRESS..."
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"
                    />
                  </div>
                </div>

                {/* BOQ LINE ITEMS TABLE */}
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="bg-slate-100/80 px-4 py-2.5 flex items-center justify-between border-b border-slate-200">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      BOQ Line Items ({boqItems.length})
                    </span>
                    <button
                      type="button"
                      onClick={handleAddLineItem}
                      className="flex items-center gap-1 px-2.5 py-1 bg-[#0F172A] hover:bg-slate-800 text-white rounded-md text-[11px] font-semibold transition cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Item Row</span>
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                        <tr>
                          <th className="py-2 px-2 text-center w-10">S.N</th>
                          <th className="py-2 px-2 min-w-[320px]">Category &amp; Item (Rate Card / Custom Add +)</th>
                          <th className="py-2 px-2 w-24">HSN Code</th>
                          <th className="py-2 px-2 w-24">UOM</th>
                          <th className="py-2 px-2 w-20">RC/NRC</th>
                          <th className="py-2 px-2 w-16 text-right">QTY</th>
                          <th className="py-2 px-2 w-24 text-right">UNIT PRICE</th>
                          <th className="py-2 px-2 w-24 text-right">GROSS Value</th>
                          <th className="py-2 px-2 w-10"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {boqItems.map((item, idx) => {
                          const cat = inferCatalogCategory(item);
                          const hasCustomUom =
                            Boolean(item.uom) &&
                            !UOM_OPTIONS.includes(item.uom as (typeof UOM_OPTIONS)[number]);
                          return (
                            <tr key={item.id} className="hover:bg-slate-50/70 align-top">
                              <td className="py-2 px-2 text-center font-mono text-slate-500">
                                {idx + 1}
                              </td>
                              <td className="py-1.5 px-2 min-w-[320px]">
                                <WcrCatalogItemPicker
                                  category={cat}
                                  description={item.description}
                                  itemCode={item.catalogItemCode}
                                  onChangeCategory={(newCat) =>
                                    handleBoqCategoryChange(idx, newCat)
                                  }
                                  onSelectCatalogItem={(catItem) =>
                                    handleSelectBoqCatalogItem(idx, catItem)
                                  }
                                  onChangeCustomDescription={(desc) =>
                                    handleLineItemChange(idx, 'description', desc)
                                  }
                                />
                              </td>
                              <td className="py-1.5 px-2">
                                <input
                                  type="text"
                                  value={item.hsnCode}
                                  onChange={(e) =>
                                    handleLineItemChange(idx, 'hsnCode', e.target.value)
                                  }
                                  className="w-full px-2 py-1.5 border border-slate-200 rounded text-xs font-mono text-slate-700"
                                />
                              </td>
                              <td className="py-1.5 px-2">
                                <select
                                  value={item.uom}
                                  onChange={(e) => handleLineItemChange(idx, 'uom', e.target.value)}
                                  className="w-full px-1.5 py-1.5 border border-slate-200 rounded text-xs text-slate-800 bg-white"
                                >
                                  {hasCustomUom && (
                                    <option value={item.uom}>{item.uom}</option>
                                  )}
                                  {UOM_OPTIONS.map((u) => (
                                    <option key={u} value={u}>
                                      {u}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-1.5 px-2">
                                <select
                                  value={item.rcNrc}
                                  onChange={(e) =>
                                    handleLineItemChange(idx, 'rcNrc', e.target.value as 'RC' | 'NRC')
                                  }
                                  className="w-full px-1.5 py-1.5 border border-slate-200 rounded text-xs font-mono text-slate-800 bg-white"
                                >
                                  {RC_NRC_OPTIONS.map((rc) => (
                                    <option key={rc} value={rc}>
                                      {rc}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-1.5 px-2">
                                <input
                                  type="number"
                                  step="any"
                                  min="0"
                                  value={item.qty}
                                  onChange={(e) =>
                                    handleLineItemChange(idx, 'qty', Number(e.target.value))
                                  }
                                  className="w-full px-2 py-1.5 border border-slate-200 rounded text-xs font-mono text-right text-slate-900"
                                />
                              </td>
                              <td className="py-1.5 px-2">
                                <input
                                  type="number"
                                  step="any"
                                  min="0"
                                  value={item.unitPrice}
                                  onChange={(e) =>
                                    handleLineItemChange(idx, 'unitPrice', Number(e.target.value))
                                  }
                                  className="w-full px-2 py-1.5 border border-slate-200 rounded text-xs font-mono text-right text-slate-900"
                                />
                              </td>
                              <td className="py-2 px-2 text-right font-mono font-bold text-slate-900 tabular-nums">
                                {formatINR(item.grossValue)}
                              </td>
                              <td className="py-1.5 px-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveLineItem(idx)}
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded transition cursor-pointer"
                                  title="Remove Row"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* GST & Totals Summary Box + Remarks */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                  <div className="md:col-span-7 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-medium text-slate-700">
                            GST Regime
                          </label>
                          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={gstType !== 'NONE'}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setGstType('IGST');
                                  setGstPercent((prev) => (prev > 0 ? prev : 18));
                                } else {
                                  setGstType('NONE');
                                  setGstPercent(0);
                                }
                              }}
                              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <span>Add GST</span>
                          </label>
                        </div>
                        <select
                          value={gstType}
                          onChange={(e) => {
                            const val = e.target.value as GstType;
                            setGstType(val);
                            if (val === 'NONE') {
                              setGstPercent(0);
                            } else {
                              setGstPercent((prev) => (prev > 0 ? prev : 18));
                            }
                          }}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
                        >
                          <option value="IGST">IGST {gstType === 'IGST' ? gstPercent : 18}% (Out-of-Rajasthan)</option>
                          <option value="CGST_SGST">CGST + SGST {gstType === 'CGST_SGST' ? gstPercent : 18}% (Intra-Rajasthan)</option>
                          <option value="NONE">No GST (0%)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          GST % &amp; Round Off
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          <select
                            value={gstType === 'NONE' ? 0 : gstPercent}
                            onChange={(e) => {
                              const pct = Number(e.target.value);
                              setGstPercent(pct);
                              if (pct === 0) {
                                setGstType('NONE');
                              } else if (gstType === 'NONE') {
                                setGstType('IGST');
                              }
                            }}
                            title="GST Percentage (%)"
                            className="w-full px-2 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800"
                          >
                            {gstType !== 'NONE' &&
                              !GST_PERCENT_OPTIONS.includes(
                                gstPercent as (typeof GST_PERCENT_OPTIONS)[number]
                              ) && <option value={gstPercent}>{gstPercent}%</option>}
                            {GST_PERCENT_OPTIONS.map((rate) => (
                              <option key={rate} value={rate}>
                                {rate}%
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            step="any"
                            value={roundOff}
                            onChange={(e) => setRoundOff(Number(e.target.value))}
                            title="Round Off (₹)"
                            placeholder="Round"
                            className="w-full px-2 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Commercial Remarks
                      </label>
                      <input
                        type="text"
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        placeholder="e.g. Official BOQ Quote shared with client"
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowTermsEditor(!showTermsEditor)}
                      className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                    >
                      {showTermsEditor ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                      <span>Customize Terms &amp; Conditions (Optional)</span>
                    </button>

                    {showTermsEditor && (
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2 text-xs">
                        <input
                          type="text"
                          value={terms.paymentTerms}
                          onChange={(e) => {
                            const val = e.target.value;
                            setTerms({ ...terms, paymentTerms: val });
                            setPaymentTermsMode(inferPaymentTermMode(val));
                          }}
                          placeholder="1. Payment Terms: ..."
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded text-[11px]"
                        />
                        <input
                          type="text"
                          value={terms.validityDays}
                          onChange={(e) => setTerms({ ...terms, validityDays: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded text-[11px]"
                        />
                        <input
                          type="text"
                          value={terms.deliveryTime}
                          onChange={(e) => setTerms({ ...terms, deliveryTime: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded text-[11px]"
                        />
                        <input
                          type="text"
                          value={terms.warranty}
                          onChange={(e) => setTerms({ ...terms, warranty: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded text-[11px]"
                        />
                      </div>
                    )}
                  </div>

                  {/* Totals Card */}
                  <div className="md:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-600 font-medium">BASIC / SUBTOTAL</span>
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        {formatINR(boqTotals.subtotal)}
                      </span>
                    </div>
                    {gstType === 'CGST_SGST' ? (
                      <>
                        <div className="flex justify-between text-slate-600">
                          <span>SGST {boqTotals.halfGstPercent}%</span>
                          <span className="font-mono tabular-nums">{formatINR(boqTotals.sgstAmount)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>CGST {boqTotals.halfGstPercent}%</span>
                          <span className="font-mono tabular-nums">{formatINR(boqTotals.cgstAmount)}</span>
                        </div>
                      </>
                    ) : gstType === 'IGST' ? (
                      <div className="flex justify-between text-slate-600">
                        <span>IGST {boqTotals.gstPercent}%</span>
                        <span className="font-mono font-semibold text-slate-800 tabular-nums">
                          {formatINR(boqTotals.igstAmount)}
                        </span>
                      </div>
                    ) : null}
                    <div className="flex justify-between text-indigo-700 font-semibold">
                      <span>GST Amount Added ({boqTotals.gstPercent}%)</span>
                      <span className="font-mono tabular-nums">+{formatINR(boqTotals.gstAmount)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Round Off</span>
                      <span className="font-mono tabular-nums">{formatINR(boqTotals.roundOff)}</span>
                    </div>
                    <div className="pt-2 border-t border-slate-300 flex justify-between items-center text-sm font-extrabold text-slate-900">
                      <span>TOTAL WITH GST</span>
                      <span className="font-mono text-indigo-700 tabular-nums">
                        {formatINR(boqTotals.totalQuoteAmount)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quotation Payment Terms & Advance Section */}
                <div className="p-4 rounded-xl bg-emerald-50/40 border border-emerald-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-emerald-700" />
                      <span className="text-xs font-bold text-emerald-950 uppercase tracking-wider">
                        Payment Section &amp; Commercial Settlement Terms
                      </span>
                    </div>
                    <span className="text-[11px] text-emerald-700 font-medium">
                      Track advance received &amp; payment mode cleanly
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Advance / Token Payment (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={advanceAmount || ''}
                        onChange={(e) => setAdvanceAmount(Number(e.target.value) || 0)}
                        placeholder="0"
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Preferred Payment Mode
                      </label>
                      <select
                        value={paymentMode}
                        onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
                      >
                        {PAYMENT_MODES.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Payment Terms Line
                      </label>
                      <select
                        value={paymentTermsMode}
                        onChange={(e) => {
                          const mode = e.target.value;
                          setPaymentTermsMode(mode);
                          if (!mode) {
                            setTerms({ ...terms, paymentTerms: '' });
                          } else if (mode === '__CUSTOM__') {
                            const existingStripped = terms.paymentTerms
                              .replace(/^1\.\s*payment\s*terms:\s*/i, '')
                              .trim();
                            setTerms({
                              ...terms,
                              paymentTerms: PAYMENT_TERM_PRESETS.some(
                                (p) => p.toLowerCase() === existingStripped.toLowerCase()
                              )
                                ? ''
                                : terms.paymentTerms,
                            });
                          } else {
                            setTerms({
                              ...terms,
                              paymentTerms: `1. Payment Terms: ${mode}`,
                            });
                          }
                        }}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"
                      >
                        <option value="">-- Select Payment Terms --</option>
                        {PAYMENT_TERM_PRESETS.map((preset) => (
                          <option key={preset} value={preset}>
                            {preset}
                          </option>
                        ))}
                        <option value="__CUSTOM__">Custom Payment Terms</option>
                      </select>
                      {paymentTermsMode === '__CUSTOM__' && (
                        <input
                          type="text"
                          value={terms.paymentTerms}
                          onChange={(e) =>
                            setTerms({ ...terms, paymentTerms: e.target.value })
                          }
                          placeholder="Enter custom payment terms..."
                          className="mt-1.5 w-full px-2.5 py-1.5 bg-white border border-indigo-300 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                        />
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => saveQuoteAndOptionallyPreview(true)}
                    className="flex items-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition cursor-pointer shadow-xs"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Save &amp; Print Preview Quotation</span>
                  </button>
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 px-5 py-2.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition cursor-pointer shadow-xs"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Save BOQ &amp; Sync Master ID</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
