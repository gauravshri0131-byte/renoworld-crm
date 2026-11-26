import React, { useState } from 'react';
import {
  Search,
  Check,
  Sparkles,
  ExternalLink,
  Save,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import {
  CURRENT_STATUSES,
  WORK_STATUSES,
  WCR_STATUSES,
  PipelineStatus,
  WorkStatus,
  WcrStatus,
  PaymentStatus,
  JobRecord,
} from '../../types';
import { formatINR } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../common/StatusBadge';
import { PriorityBadge } from '../common/PriorityBadge';
import { ServicePill } from '../common/ServicePill';

interface MasterIdLookupProps {
  onOpenDrawer?: (job: JobRecord) => void;
}

export const MasterIdLookup: React.FC<MasterIdLookupProps> = ({ onOpenDrawer }) => {
  const { jobs, updateJob } = useData();
  const { showToast } = useToast();

  const [searchId, setSearchId] = useState('');
  const [selectedJobId, setSelectedJobId] = useState('');
  const [isSavedToast, setIsSavedToast] = useState(false);

  // Auto-select first job if available and none selected
  React.useEffect(() => {
    if (jobs.length > 0 && !selectedJobId) {
      setSelectedJobId(jobs[0].masterId);
      setSearchId(jobs[0].masterId);
    }
  }, [jobs, selectedJobId]);

  // Find currently inspected job
  const activeJob = jobs.find(
    (j) => j.masterId.toLowerCase() === selectedJobId.toLowerCase()
  ) || jobs[0];

  // Editable local stage states
  const [editStatus, setEditStatus] = useState<PipelineStatus>(
    activeJob?.currentStatus || 'New'
  );
  const [editWorkStatus, setEditWorkStatus] = useState<WorkStatus>(
    activeJob?.workStatus || 'Not Started'
  );
  const [editWcrStatus, setEditWcrStatus] = useState<WcrStatus>(
    activeJob?.wcrStatus || 'No'
  );
  const [editReceivedAmount, setEditReceivedAmount] = useState<number>(
    activeJob?.receivedAmount || 0
  );
  const [editPaymentStatus, setEditPaymentStatus] = useState<PaymentStatus>(
    activeJob?.paymentStatus || 'Not Due'
  );

  // Sync edit form whenever activeJob changes
  React.useEffect(() => {
    if (activeJob) {
      setEditStatus(activeJob.currentStatus);
      setEditWorkStatus(activeJob.workStatus || 'Not Started');
      setEditWcrStatus(activeJob.wcrStatus || 'No');
      setEditReceivedAmount(activeJob.receivedAmount || 0);
      setEditPaymentStatus(activeJob.paymentStatus || 'Not Due');
    }
  }, [activeJob?.masterId]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchId.trim().toUpperCase();
    const matched = jobs.find(
      (j) =>
        j.masterId.toUpperCase() === query ||
        j.masterId.toUpperCase().includes(query)
    );
    if (matched) {
      setSelectedJobId(matched.masterId);
    } else {
      showToast('Master ID Not Found', `No record found for "${searchId}".`, 'error');
    }
  };

  const handleQuickSelect = (id: string) => {
    setSelectedJobId(id);
    setSearchId(id);
  };

  // Inline Stage Update Save Handler (Rule 6 enforced by updateJob)
  const handleSaveStageUpdates = () => {
    if (!activeJob) return;

    updateJob(activeJob.masterId, {
      currentStatus: editStatus,
      workStatus: editWorkStatus,
      wcrStatus: editWcrStatus,
      receivedAmount: editReceivedAmount,
      paymentStatus: editPaymentStatus,
      updatedOn: 'Updated Just Now',
    });

    setIsSavedToast(true);
    setTimeout(() => setIsSavedToast(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Search className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Master ID 360° Lifecycle Lookup
            </h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold border border-slate-200">
              Sheet 1: Search Dashboard
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Instant 22-field operational inspection across Client, Quotation, PO, Site Execution, and Billing reconciliations.
          </p>
        </div>

        {activeJob && onOpenDrawer && (
          <button
            onClick={() => onOpenDrawer(activeJob)}
            className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold transition cursor-pointer border border-slate-200"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open in Slide-Over Drawer</span>
          </button>
        )}
      </div>

      {/* Global Lookup Bar with Quick Suffix Buttons */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-subtle space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              placeholder="Enter Master ID (e.g. REN-26001, REN-26002...)"
              className="w-full pl-10 pr-4 py-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-sm font-mono font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition"
            />
          </div>

          <button
            type="submit"
            className="px-6 py-2.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-xl text-xs font-medium transition cursor-pointer shadow-xs flex items-center justify-center gap-2"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Inspect Master ID</span>
          </button>
        </form>

        {/* Quick Buttons for Recent IDs */}
        <div className="flex items-center gap-2 overflow-x-auto pt-1 text-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 whitespace-nowrap">
            Recent Jobs:
          </span>
          {jobs.slice(0, 6).map((j) => (
            <button
              key={j.masterId}
              onClick={() => handleQuickSelect(j.masterId)}
              className={`px-2.5 py-1 rounded-lg border font-mono text-xs transition cursor-pointer ${
                selectedJobId === j.masterId
                  ? 'bg-slate-900 text-white border-slate-900 font-bold'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {j.masterId}
            </button>
          ))}
        </div>
      </div>

      {activeJob ? (
        <div className="space-y-6">
          {/* Active Job Identity Card */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700 font-mono font-bold text-base shadow-2xs">
                {activeJob.masterId.slice(-3)}
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="font-mono text-2xl font-extrabold text-slate-900 tracking-tight">
                    {activeJob.masterId}
                  </h3>
                  <StatusBadge status={activeJob.currentStatus} variant="chevron" />
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Logged on {activeJob.date} • {activeJob.customerName} ({activeJob.branchName})
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <ServicePill service={activeJob.serviceType} />
              <PriorityBadge priority={activeJob.priority} />
            </div>
          </div>

          {/* 22 LIFECYCLE FIELDS BENTO GRID (SHEET 1 SPECIFICATION) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 1. Customer Name */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                1. Customer Name
              </span>
              <p className="text-sm font-bold text-slate-900 mt-1 truncate">
                {activeJob.customerName}
              </p>
            </div>

            {/* 2. Branch Name */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                2. Branch Name &amp; Code
              </span>
              <p className="text-sm font-medium text-slate-900 mt-1 truncate">
                {activeJob.branchName} ({activeJob.branchCode})
              </p>
            </div>

            {/* 3. Service Type */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                3. Service Type
              </span>
              <div className="mt-1">
                <ServicePill service={activeJob.serviceType} size="sm" />
              </div>
            </div>

            {/* 4. Priority */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                4. Priority
              </span>
              <div className="mt-1">
                <PriorityBadge priority={activeJob.priority} size="sm" />
              </div>
            </div>

            {/* 5. Requirement (Full Scope) */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs md:col-span-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                5. Requirement / Job Description
              </span>
              <p className="text-xs text-slate-800 mt-1 leading-relaxed">
                {activeJob.requirement}
              </p>
            </div>

            {/* 6. Assigned To */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                6. Assigned Coordinator
              </span>
              <p className="text-xs font-semibold text-slate-900 mt-1">
                {activeJob.assignedTo}
              </p>
            </div>

            {/* 7. Current Status */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                7. Current Status
              </span>
              <div className="mt-1">
                <StatusBadge status={activeJob.currentStatus} variant="pill" size="sm" />
              </div>
            </div>

            {/* 8. Quotation No. */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                8. Quotation No.
              </span>
              <p className="text-xs font-mono font-medium text-slate-900 mt-1">
                {activeJob.quotationNo || '—'}
              </p>
            </div>

            {/* 9. Quotation Amount */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                9. Quotation Amount
              </span>
              <p className="text-sm font-mono font-bold text-slate-900 mt-1 tabular-nums">
                {activeJob.quotationAmount ? formatINR(activeJob.quotationAmount) : '—'}
              </p>
            </div>

            {/* 10. Approval Status */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                10. Approval Status
              </span>
              <span className="inline-block mt-1 px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
                {activeJob.approvalStatus || 'Pending'}
              </span>
            </div>

            {/* 11. Approved Amount */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                11. Approved Amount
              </span>
              <p className="text-sm font-mono font-bold text-slate-900 mt-1 tabular-nums">
                {activeJob.approvedAmount ? formatINR(activeJob.approvedAmount) : '—'}
              </p>
            </div>

            {/* 12. PO No. */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                12. Purchase Order (PO No.)
              </span>
              <p className="text-xs font-mono font-medium text-slate-900 mt-1">
                {activeJob.poNo || '—'}
              </p>
            </div>

            {/* 13. PO Amount */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                13. PO Amount
              </span>
              <p className="text-sm font-mono font-bold text-slate-900 mt-1 tabular-nums">
                {activeJob.poAmount ? formatINR(activeJob.poAmount) : '—'}
              </p>
            </div>

            {/* 14. Work Status */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                14. Work Status
              </span>
              <span className="inline-block mt-1 px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
                {activeJob.workStatus || 'Not Started'}
              </span>
            </div>

            {/* 15. Completion Date */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                15. Completion Date
              </span>
              <p className="text-xs font-mono text-slate-800 mt-1">
                {activeJob.completionDate || '—'}
              </p>
            </div>

            {/* 16. Invoice No. */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                16. Invoice No.
              </span>
              <p className="text-xs font-mono font-medium text-slate-900 mt-1">
                {activeJob.invoiceNo || '—'}
              </p>
            </div>

            {/* 17. Invoice Amount */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                17. Invoice Amount
              </span>
              <p className="text-sm font-mono font-bold text-slate-900 mt-1 tabular-nums">
                {formatINR(activeJob.invoiceAmount || 0)}
              </p>
            </div>

            {/* 18. Received Amount */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                18. Received Amount
              </span>
              <p className="text-sm font-mono font-bold text-emerald-600 mt-1 tabular-nums">
                {formatINR(activeJob.receivedAmount || 0)}
              </p>
            </div>

            {/* 19. Payment Status */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                19. Payment Status
              </span>
              <span className="inline-block mt-1 px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
                {activeJob.paymentStatus || 'Not Due'}
              </span>
            </div>

            {/* 20. Balance Amount (Computed Formula: MAX(0, Invoice - Received)) */}
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-800 block">
                20. Balance Amount (Formula)
              </span>
              <p className="text-base font-mono font-extrabold text-amber-950 mt-1 tabular-nums">
                {formatINR(activeJob.balanceAmount || 0)}
              </p>
            </div>

            {/* 21. Closure Date */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                21. Formal Closure Date
              </span>
              <p className="text-xs font-mono text-slate-800 mt-1">
                {activeJob.closureDate || 'Open Job'}
              </p>
            </div>

            {/* 22. Final Status (Computed Formula: Open vs Closed) */}
            <div className="bg-slate-900 text-white rounded-xl p-4 shadow-2xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                22. Final Status (Formula)
              </span>
              <p className="text-base font-bold text-white mt-1">
                {activeJob.finalStatus || 'Open'}
              </p>
            </div>
          </div>

          {/* INLINE STAGE UPDATES & EDIT CONTROLS */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h4 className="text-sm font-bold text-slate-900 tracking-tight">
                  Inline Lifecycle Transition Controls
                </h4>
                <p className="text-xs text-slate-500">
                  Update execution status or record received payment; automatically synchronizes with Master Register and Dashboard.
                </p>
              </div>

              {isSavedToast && (
                <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-xs font-semibold animate-in fade-in">
                  <Check className="w-3.5 h-3.5" />
                  <span>Changes Synced to Live State!</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Current Pipeline Stage
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as PipelineStatus)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                >
                  {CURRENT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Field Work Status
                </label>
                <select
                  value={editWorkStatus}
                  onChange={(e) => setEditWorkStatus(e.target.value as WorkStatus)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                >
                  {WORK_STATUSES.map((ws) => (
                    <option key={ws} value={ws}>
                      {ws}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  WCR Status (Client Signed)
                </label>
                <select
                  value={editWcrStatus}
                  onChange={(e) => setEditWcrStatus(e.target.value as WcrStatus)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                >
                  {WCR_STATUSES.map((wcr) => (
                    <option key={wcr} value={wcr}>
                      {wcr}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Received Amount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={editReceivedAmount}
                  onChange={(e) => setEditReceivedAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handleSaveStageUpdates}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition cursor-pointer shadow-xs"
              >
                <Save className="w-4 h-4" />
                <span>Save Stage Updates (Auto Recalculate)</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-16 text-center text-slate-500 shadow-subtle">
          <div className="flex flex-col items-center justify-center gap-2 max-w-sm mx-auto">
            <Search className="w-8 h-8 text-slate-300" />
            <p className="text-sm font-semibold text-slate-700">No Master ID Selected</p>
            <p className="text-xs text-slate-400">
              {jobs.length === 0
                ? "No jobs exist yet. Create your first job in the Master Register to inspect its lifecycle."
                : "Enter a Master ID in the search field above to inspect all 22 lifecycle fields."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
