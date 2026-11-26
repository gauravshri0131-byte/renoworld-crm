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
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { JobRecord, QUOTATION_STATUSES, QuotationStatus } from '../../types';
import { formatINR } from '../../utils/formatters';

interface QuotationsModuleProps {
  onSelectJob: (job: JobRecord) => void;
  canManageQuotations?: boolean;
}

export const QuotationsModule: React.FC<QuotationsModuleProps> = ({
  onSelectJob,
  canManageQuotations = true,
}) => {
  const { jobs, saveQuotation } = useData();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedMasterId, setSelectedMasterId] = useState('');

  // Form State
  const [quotationNo, setQuotationNo] = useState('');
  const [quotationDate, setQuotationDate] = useState(new Date().toISOString().split('T')[0]);
  const [quotedAmount, setQuotedAmount] = useState<number>(0);
  const [quotationStatus, setQuotationStatus] = useState<QuotationStatus>('Sent');
  const [validity, setValidity] = useState('30 Days');
  const [description, setDescription] = useState('');
  const [remarks, setRemarks] = useState('');

  // Jobs that have a quotation or are ready for quotation
  const quotedJobs = jobs.filter(
    (j) =>
      Boolean(j.quotationNo) ||
      ['New', 'Quotation Sent', 'Approval Pending', 'Approved'].includes(j.currentStatus)
  );

  const totalQuotedValue = jobs.reduce((sum, j) => sum + (j.quotationAmount || 0), 0);
  const sentQuotesCount = jobs.filter((j) => j.quotationStatus === 'Sent' || j.currentStatus === 'Quotation Sent').length;
  const acceptedQuotesCount = jobs.filter((j) => j.quotationStatus === 'Accepted' || ['Approved', 'PO Received', 'Work In Progress', 'Completed'].includes(j.currentStatus)).length;

  const handleOpenCreate = (targetJob?: JobRecord) => {
    const jobToQuote = targetJob || (jobs.length > 0 ? jobs[0] : null);
    if (jobToQuote) {
      setSelectedMasterId(jobToQuote.masterId);
      const autoQuoteNo = jobToQuote.quotationNo || `QN-${Math.floor(10000 + Math.random() * 90000)}`;
      setQuotationNo(autoQuoteNo);
      setQuotationDate(jobToQuote.quotationDate || new Date().toISOString().split('T')[0]);
      setQuotedAmount(jobToQuote.quotationAmount || 0);
      setQuotationStatus(jobToQuote.quotationStatus || 'Sent');
      setValidity(jobToQuote.quotationValidity || '30 Days');
      setDescription(jobToQuote.requirement || '');
      setRemarks(jobToQuote.remarks || '');
    } else {
      setSelectedMasterId('');
      setQuotationNo(`QN-${Math.floor(10000 + Math.random() * 90000)}`);
      setQuotationDate(new Date().toISOString().split('T')[0]);
      setQuotedAmount(0);
      setQuotationStatus('Sent');
      setValidity('30 Days');
      setDescription('');
      setRemarks('');
    }
    setIsModalOpen(true);
  };

  const handleMasterIdSelect = (mId: string) => {
    setSelectedMasterId(mId);
    const matched = jobs.find((j) => j.masterId === mId);
    if (matched) {
      setDescription(matched.requirement);
      if (matched.quotationNo) setQuotationNo(matched.quotationNo);
      if (matched.quotationAmount) setQuotedAmount(matched.quotationAmount);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMasterId) {
      showToast('Master ID Required', 'Please select a Master ID for this quotation.', 'error');
      return;
    }

    saveQuotation({
      masterId: selectedMasterId,
      quotationNo,
      quotationDate,
      quotationAmount: Number(quotedAmount) || 0,
      quotationStatus,
      validity,
      description,
      remarks,
    });

    showToast(
      'Quotation Saved & Synced',
      `Quotation ${quotationNo} linked to ${selectedMasterId}. Current status advanced to Quotation Sent.`,
      'success'
    );

    setIsModalOpen(false);
  };

  const filteredJobs = quotedJobs.filter((j) => {
    const matchesQuery =
      searchQuery.trim() === '' ||
      j.masterId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (j.quotationNo && j.quotationNo.toLowerCase().includes(searchQuery.toLowerCase())) ||
      j.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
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
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Quotations &amp; Commercial Estimates
            </h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold border border-slate-200">
              Sheet 4: Quotation Master
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Author client estimates, manage validity periods, and auto-sync approved amounts into the Master Register.
          </p>
        </div>

        {canManageQuotations ? (
          <button
            onClick={() => handleOpenCreate()}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Official Quotation</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 text-slate-500 rounded-lg text-xs font-medium border border-slate-200">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            <span>Quotations Restricted (RBAC)</span>
          </div>
        )}
      </div>

      {/* KPI Metric Chips */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">Total Pipeline Value</span>
            <FileText className="w-4 h-4 text-blue-500" />
          </div>
          <p className="font-mono text-xl sm:text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatINR(totalQuotedValue)}
          </p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Across all active quotations</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">Sent &amp; Pending Client Review</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="font-mono text-xl sm:text-2xl font-bold text-amber-700 mt-2 tabular-nums">
            {sentQuotesCount} Quotes
          </p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Awaiting formal client PO</span>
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
            placeholder="Search by Quotation No, Master ID, Customer, Branch..."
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
                <th className="py-3.5 px-4">Linked Master ID</th>
                <th className="py-3.5 px-4">Quote Date</th>
                <th className="py-3.5 px-4">Customer &amp; Branch</th>
                <th className="py-3.5 px-4">Quoted Amount</th>
                <th className="py-3.5 px-4">Validity</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredJobs.length > 0 ? (
                filteredJobs.map((j) => (
                  <tr
                    key={j.masterId}
                    className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                    onClick={() => onSelectJob(j)}
                  >
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 flex items-center gap-1.5">
                      <span>{j.quotationNo || 'Draft Quote'}</span>
                      <ExternalLink className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition" />
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-blue-600">
                      {j.masterId}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      {j.quotationDate || j.date}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-900">{j.customerName}</span>
                        <span className="text-[11px] text-slate-500">{j.branchName}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 tabular-nums">
                      {formatINR(j.quotationAmount || 0)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {j.quotationValidity || '30 Days'}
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
                    <td className="py-3.5 px-4 text-right">
                      {canManageQuotations ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenCreate(j);
                          }}
                          className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-md transition"
                          title="Edit Quotation"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-slate-300 ml-auto" />
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-14 text-center text-xs text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <p className="text-sm font-semibold text-slate-700">No quotations logged yet</p>
                      <p className="text-xs text-slate-400">Click &quot;Create Official Quotation&quot; above to log a commercial estimate.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Quotation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div
            onClick={() => setIsModalOpen(false)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
          />

          <div className="flex min-h-full items-center justify-center p-4">
            <div className="relative w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Prepare Client Quotation (Sheet 4)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Syncs quotation amount and status directly to linked Master ID.
                  </p>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Master ID Selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Linked Job (Master ID) <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={selectedMasterId}
                    onChange={(e) => handleMasterIdSelect(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    required
                  >
                    {jobs.map((j) => (
                      <option key={j.masterId} value={j.masterId}>
                        {j.masterId} — {j.customerName} ({j.branchName}) • {j.serviceType}
                      </option>
                    ))}
                  </select>

                  {activeSelectedJob && (
                    <div className="mt-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
                      <p className="font-semibold text-slate-800">
                        {activeSelectedJob.customerName} — {activeSelectedJob.branchName}
                      </p>
                      <p className="mt-0.5 text-slate-500">{activeSelectedJob.requirement}</p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Quotation Number <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={quotationNo}
                      onChange={(e) => setQuotationNo(e.target.value)}
                      placeholder="e.g. QN-88210"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Quotation Date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={quotationDate}
                      onChange={(e) => setQuotationDate(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Quoted Amount (INR ₹) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={quotedAmount || ''}
                      onChange={(e) => setQuotedAmount(Number(e.target.value))}
                      placeholder="e.g. 450000"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Validity Period
                    </label>
                    <input
                      type="text"
                      value={validity}
                      onChange={(e) => setValidity(e.target.value)}
                      placeholder="e.g. 30 Days"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Quotation Status <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={quotationStatus}
                      onChange={(e) => setQuotationStatus(e.target.value as QuotationStatus)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    >
                      {QUOTATION_STATUSES.map((qs) => (
                        <option key={qs} value={qs}>
                          {qs}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Commercial Remarks
                    </label>
                    <input
                      type="text"
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="e.g. Inclusive of GST and freight"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Scope / Description of Work
                    </label>
                    <textarea
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Scope details included in this quotation..."
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 px-4 py-2 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition cursor-pointer shadow-xs"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Save &amp; Sync to Master ID</span>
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
