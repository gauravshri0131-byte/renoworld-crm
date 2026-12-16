import React, { useState, useEffect } from 'react';
import {
  X,
  ChevronLeft,
  Building2,
  FileText,
  CheckCircle2,
  Wrench,
  Receipt,
  ArrowRight,
  ShieldCheck,
  Check,
  Printer,
  Trash2,
} from 'lucide-react';
import { JobRecord, CURRENT_STATUSES, PipelineStatus } from '../../types';
import { formatINR } from '../../utils/formatters';
import { getJobGstSummary } from '../../data/mockData';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { QuotationPreviewModal } from '../quotations/QuotationPreviewModal';

interface MasterIdInspectorDrawerProps {
  job: JobRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

export const MasterIdInspectorDrawer: React.FC<MasterIdInspectorDrawerProps> = ({
  job: initialJob,
  isOpen,
  onClose,
}) => {
  const { jobs, updateJob, deleteJob } = useData();
  const { showToast } = useToast();

  // Keep drawer synchronized with live job from context
  const job = initialJob
    ? jobs.find((j) => j.masterId === initialJob.masterId) || initialJob
    : null;

  const [isConsolidated, setIsConsolidated] = useState(false);
  const [isQuotePreviewOpen, setIsQuotePreviewOpen] = useState(false);

  useEffect(() => {
    if (job) {
      setIsConsolidated(Boolean(job.isConsolidated));
    }
  }, [job?.masterId, job?.isConsolidated]);

  if (!isOpen || !job) return null;

  const handleToggleConsolidated = () => {
    const nextVal = !isConsolidated;
    setIsConsolidated(nextVal);
    updateJob(job.masterId, { isConsolidated: nextVal });
    showToast(
      'Consolidated Billing Tagged',
      `${job.masterId} tagged as ${nextVal ? 'Consolidated Multi-Job' : 'Standard Individual'} invoice.`,
      'info'
    );
  };

  const handleStageChange = (newStatus: PipelineStatus) => {
    updateJob(job.masterId, { currentStatus: newStatus });
    showToast(
      'Stage Transition Updated',
      `${job.masterId} status advanced to ${newStatus}.`,
      'info'
    );
  };

  // Determine active step index based on job.currentStatus
  const getStepStatus = (stepIndex: number) => {
    let currentStep = 0;
    switch (job.currentStatus) {
      case 'New':
        currentStep = 0;
        break;
      case 'Quotation Sent':
        currentStep = 1;
        break;
      case 'Approval Pending':
      case 'Approved':
      case 'PO Received':
        currentStep = 2;
        break;
      case 'Work In Progress':
      case 'Completed':
        currentStep = 3;
        break;
      case 'Invoice Raised':
        currentStep = 4;
        break;
      case 'Part Payment':
      case 'Payment Received':
      case 'Closed':
        currentStep = 5;
        break;
      default:
        currentStep = 3;
    }

    if (stepIndex < currentStep) return 'completed';
    if (stepIndex === currentStep) return 'active';
    return 'upcoming';
  };

  const steps = [
    { title: '1. Job Logged', label: 'Completed' },
    { title: '2. Quotation Sent', label: 'Completed' },
    { title: '3. Approved & PO', label: 'Completed' },
    { title: '4. Work & WCR', label: 'Completed' },
    { title: '5. Invoice Raised', label: 'Active' },
    { title: '6. Payment & Closure', label: 'Pending' },
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity duration-300 animate-in fade-in"
      />

      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-2xl sm:max-w-3xl bg-white border-l border-slate-200 shadow-2xl flex flex-col justify-between overflow-hidden animate-in slide-in-from-right duration-300">
          {/* Drawer Header */}
          <div className="px-6 py-4 border-b border-slate-200 bg-white sticky top-0 z-10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-500 transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-mono text-xl font-extrabold text-slate-900 tracking-tight">
                    {job.masterId}
                  </h2>
                  <select
                    value={job.currentStatus}
                    onChange={(e) => handleStageChange(e.target.value as PipelineStatus)}
                    className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-200 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  >
                    {CURRENT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {job.cityState || `${job.branchName}, India`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsQuotePreviewOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-semibold transition cursor-pointer"
                title="Open Printable Official Quotation & CSV/Excel Export"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Official Quote</span>
              </button>
              <button
                onClick={() => {
                  if (
                    window.confirm(
                      `Delete ${job.masterId} (${job.customerName}) permanently from CRM & Cloud?`
                    )
                  ) {
                    deleteJob(job.masterId);
                    onClose();
                    showToast('Record Deleted', `${job.masterId} removed from CRM & Cloud.`, 'info');
                  }
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold transition cursor-pointer"
                title="Delete this Master ID record permanently"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Delete</span>
              </button>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Drawer Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/40">
            {/* 6-Stage Progress Stepper (Matching Mockup C) */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-3">
                Lifecycle Progression
              </p>
              <div className="grid grid-cols-6 gap-1.5 items-center">
                {steps.map((s, idx) => {
                  const status = getStepStatus(idx);
                  let bgStyle = 'bg-slate-100 text-slate-500 border-slate-200';
                  let badgeText = 'Pending';

                  if (status === 'completed') {
                    bgStyle = 'bg-[#5B8C6E] text-white border-[#4D785E] shadow-2xs';
                    badgeText = 'Completed';
                  } else if (status === 'active') {
                    bgStyle = 'bg-[#0F172A] text-white border-slate-900 shadow-sm';
                    badgeText = 'Active';
                  }

                  return (
                    <div key={s.title} className="flex items-center gap-1">
                      <div
                        className={`w-full p-2 rounded-lg border text-center transition-all ${bgStyle}`}
                      >
                        <p className="text-[10px] font-semibold truncate leading-tight">
                          {s.title}
                        </p>
                        <p className="text-[9px] opacity-80 mt-0.5 font-mono">
                          {badgeText}
                        </p>
                      </div>
                      {idx < steps.length - 1 && (
                        <ArrowRight className="w-3 h-3 text-slate-300 flex-shrink-0 -mr-1 hidden sm:block" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 5 MODULAR BENTO CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* CARD 1: Client & Branch Info */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 border-b border-slate-100 pb-2">
                  <Building2 className="w-4 h-4 text-sky-600" />
                  <span>Client &amp; Branch Info</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[11px]">Client</span>
                    <span className="font-semibold text-slate-800">{job.customerName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Branch Location</span>
                    <span className="font-medium text-slate-800">{job.branchName} ({job.cityState})</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Branch Code</span>
                      <span className="font-mono text-slate-800">{job.branchCode}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Client SPOC</span>
                      <span className="font-medium text-slate-800">{job.clientSpoc}</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Contact Phone</span>
                    <span className="font-mono text-slate-700">{job.contactPhone}</span>
                  </div>
                </div>
              </div>

              {/* CARD 2: Quotation Details */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 border-b border-slate-100 pb-2">
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span>Quotation Details</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Quotation No.</span>
                      <span className="font-mono font-medium text-slate-800">
                        {job.quotationNo || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Validity</span>
                      <span className="text-slate-800">{job.quotationValidity || 'NA'}</span>
                    </div>
                  </div>
                  {(() => {
                    const qGst = getJobGstSummary(job);
                    return (
                      <div className="space-y-1.5">
                        <div>
                          <span className="text-slate-400 block text-[11px]">Quoted Amount (Basic)</span>
                          <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                            {qGst.basicAmount ? formatINR(qGst.basicAmount) : '—'}
                          </span>
                        </div>
                        {qGst.basicAmount > 0 && (
                          <div className="flex items-center justify-between text-[11px] bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
                            <span className="text-slate-600">
                              GST Added ({qGst.gstPercent}%):{' '}
                              <strong className="font-mono text-indigo-700">
                                {formatINR(qGst.gstAmount)}
                              </strong>
                            </span>
                            <span className="text-slate-900 font-bold font-mono">
                              Total: {formatINR(qGst.totalWithGst)}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  <div>
                    <span className="text-slate-400 block text-[11px]">Quotation Status</span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {job.quotationStatus || 'Draft'}
                    </span>
                  </div>
                </div>
              </div>

              {/* CARD 3: Approval & PO Details */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 border-b border-slate-100 pb-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Approval &amp; PO Details</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-slate-400 block text-[11px]">PO No.</span>
                      <span className="font-mono font-medium text-slate-800">
                        {job.poNo || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Approval (Verbal / Mail)</span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-teal-50 text-teal-700 border border-teal-200">
                        {job.approvalStatus || 'Pending'} ({job.verbalApprovalStatus || 'Pending'}/{job.mailApprovalStatus || 'Pending'})
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Approved Amount</span>
                      <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                        {job.approvedAmount ? formatINR(job.approvedAmount) : '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">PO Amount</span>
                      <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                        {job.poAmount ? formatINR(job.poAmount) : '—'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* CARD 4: Work Execution */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 border-b border-slate-100 pb-2">
                  <Wrench className="w-4 h-4 text-orange-600" />
                  <span>Work Execution &amp; Profit</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Account Manager</span>
                      <span className="font-medium text-slate-800">{job.accountManager || job.assignedTo || '—'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Partner / Technician</span>
                      <span className="font-medium text-slate-800">{job.partnerName || job.technicianName || 'Unassigned'}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                    <div>
                      <span className="text-slate-400 block">WCR Date</span>
                      <span className="font-mono text-slate-700">{job.wcrDate || '—'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Planned</span>
                      <span className="font-mono text-slate-700">{job.plannedDate || '—'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Completion</span>
                      <span className="font-mono text-slate-700">{job.completionDate || '—'}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div>
                      <span className="text-slate-400 block text-[11px]">WCR Status</span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <Check className="w-3 h-3" />
                        {job.wcrStatus === 'Yes' ? 'Done' : 'Pending'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">EXP Amount</span>
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        {formatINR(job.actualExpense || 0)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Net Profit (Reno %)</span>
                      <span className="font-mono font-bold text-emerald-700 tabular-nums">
                        {formatINR(job.netProfit || 0)} ({(job.renoPercent || 0).toFixed(1)}%)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* CARD 5: Billing & Collection Summary (Full Width Bento Card) */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <Receipt className="w-4 h-4 text-purple-600" />
                  <span>Billing &amp; Collection Summary</span>
                </div>

                {/* Consolidated Invoice Toggle Switch */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 font-medium">Consolidated Invoice</span>
                  <button
                    type="button"
                    onClick={handleToggleConsolidated}
                    className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      isConsolidated ? 'bg-indigo-600' : 'bg-slate-200'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ease-in-out ${
                        isConsolidated ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px]">Invoice No.</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {job.invoiceNo || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Invoice Amount</span>
                  <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                    {formatINR(job.invoiceAmount || 0)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Received Amount</span>
                  <span className="font-mono text-sm font-bold text-emerald-600 tabular-nums">
                    {formatINR(job.receivedAmount || 0)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">UTR / Reference</span>
                  <span className="font-mono text-xs text-slate-700 truncate block">
                    {job.utrReference || '—'}
                  </span>
                </div>
              </div>

              {/* Highlighted Bottom Banner: Rule 6 Balance Amount */}
              <div
                className={`mt-3 p-3.5 rounded-lg border flex items-center justify-between ${
                  (job.balanceAmount || 0) === 0
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-amber-50 border-amber-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    className={`w-5 h-5 ${
                      (job.balanceAmount || 0) === 0 ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  />
                  <div>
                    <span
                      className={`text-xs font-semibold block ${
                        (job.balanceAmount || 0) === 0 ? 'text-emerald-900' : 'text-amber-900'
                      }`}
                    >
                      {(job.balanceAmount || 0) === 0
                        ? 'Payment Reconciled (Fully Paid)'
                        : 'Outstanding Balance Pending'}
                    </span>
                    <span
                      className={`text-[11px] ${
                        (job.balanceAmount || 0) === 0 ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      Rule 6: MAX(0, Invoice Amount - Received Amount)
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span
                    className={`text-[11px] uppercase tracking-wider block font-medium ${
                      (job.balanceAmount || 0) === 0 ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    Balance Amount
                  </span>
                  <span
                    className={`font-mono text-lg font-extrabold tabular-nums ${
                      (job.balanceAmount || 0) === 0 ? 'text-emerald-900' : 'text-amber-950'
                    }`}
                  >
                    {formatINR(job.balanceAmount || 0)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Drawer Footer Actions */}
          <div className="px-6 py-4 border-t border-slate-200 bg-white flex items-center justify-between">
            <span className="text-xs text-slate-500 font-mono">
              Live State Synchronized
            </span>
            <div className="flex items-center gap-3">
              <button
                onClick={onClose}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium transition cursor-pointer"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Printable Official Quotation Modal */}
      <QuotationPreviewModal
        job={job}
        isOpen={isQuotePreviewOpen}
        onClose={() => setIsQuotePreviewOpen(false)}
      />
    </div>
  );
};
