import React, { useState } from 'react';
import {
  Receipt,
  Plus,
  Search,
  ExternalLink,
  X,
  Lock,
  Trash2,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { JobRecord, PAYMENT_MODES, PaymentMode } from '../../types';
import { formatINR } from '../../utils/formatters';

interface InvoicesModuleProps {
  onSelectJob: (job: JobRecord) => void;
  canIssueInvoices?: boolean;
}

export const InvoicesModule: React.FC<InvoicesModuleProps> = ({
  onSelectJob,
  canIssueInvoices = true,
}) => {
  const { jobs, createConsolidatedInvoice, deleteJob, generateNextInvoiceNo } = useData();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);

  // Consolidated Invoice Builder State (matching Mockup D Right Panel)
  const [selectedJobIds, setSelectedJobIds] = useState<string[]>([]);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState('');
  const [receivedAmount, setReceivedAmount] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('NEFT/RTGS');
  const [utrReference, setUtrReference] = useState('');
  const [remarks, setRemarks] = useState('');

  // Completed or WIP jobs eligible for invoicing
  const eligibleJobs = jobs.filter((j) =>
    ['Completed', 'Work In Progress', 'Invoice Raised', 'PO Received', 'Approved', 'Part Payment', 'Quotation Sent'].includes(j.currentStatus)
  );

  // Active billed jobs (having an invoice number)
  const billedJobs = jobs.filter((j) => Boolean(j.invoiceNo && j.invoiceNo.trim().length > 0));

  // Compute total invoice sum for selected IDs (Basic Amount + 18% GST)
  const jobAmountsMap: Record<string, number> = {};
  let totalCalculatedInvoice = 0;
  const breakdownParts: string[] = [];

  selectedJobIds.forEach((id) => {
    const matched = jobs.find((j) => j.masterId === id);
    const basicBase = matched?.basicAmount || matched?.approvedAmount || matched?.quotationAmount || 0;
    const amt =
      matched?.invoiceAmount && matched.invoiceAmount > 0
        ? matched.invoiceAmount
        : Math.round(basicBase * 1.18 * 100) / 100;
    jobAmountsMap[id] = amt;
    totalCalculatedInvoice += amt;
    breakdownParts.push(formatINR(amt));
  });

  const balanceDue = Math.max(0, Math.round((totalCalculatedInvoice - (receivedAmount || 0)) * 100) / 100);

  const handleToggleJobSelect = (id: string) => {
    if (selectedJobIds.includes(id)) {
      if (selectedJobIds.length === 1) {
        showToast('Selection Required', 'At least one Master ID must be selected for invoicing.', 'error');
        return;
      }
      setSelectedJobIds(selectedJobIds.filter((item) => item !== id));
    } else {
      setSelectedJobIds([...selectedJobIds, id]);
    }
  };

  const handleOpenBuilder = (presetJob?: JobRecord) => {
    const autoNextInv = generateNextInvoiceNo(presetJob?.invoiceDate || undefined);
    if (presetJob) {
      setSelectedJobIds([presetJob.masterId]);
      const autoNum = presetJob.invoiceNo || autoNextInv;
      setInvoiceNumber(autoNum);
      const amt = presetJob.receivedAmount || 0;
      setReceivedAmount(amt);
      setInvoiceDate(presetJob.invoiceDate || '');
      setUtrReference(presetJob.utrReference || '');
      setRemarks(presetJob.remarks || '');
    } else {
      setSelectedJobIds(eligibleJobs.length > 0 ? [eligibleJobs[0].masterId] : []);
      setInvoiceNumber(autoNextInv);
      setReceivedAmount(0);
      setInvoiceDate('');
      setUtrReference('');
      setRemarks('');
    }
    setIsBuilderOpen(true);
  };

  const handleGenerateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedJobIds.length === 0) {
      showToast('Selection Required', 'Please select at least one Master ID.', 'error');
      return;
    }

    if (!invoiceDate.trim()) {
      showToast(
        'Invoice Date Required',
        'Please enter the mandatory Invoice Date before generating the invoice.',
        'error'
      );
      return;
    }

    createConsolidatedInvoice({
      masterIds: selectedJobIds,
      invoiceNo: invoiceNumber,
      invoiceDate,
      amounts: jobAmountsMap,
      receivedAmount: Number(receivedAmount) || 0,
      paymentMode,
      utrReference: utrReference.trim() || undefined,
      remarks,
    });

    showToast(
      'Invoice Generated & Synced',
      `${selectedJobIds.length > 1 ? 'Consolidated ' : ''}Invoice ${invoiceNumber} issued for ${selectedJobIds.join(', ')}.`,
      'success'
    );

    setIsBuilderOpen(false);
  };

  const totalBilledValue = jobs.reduce((sum, j) => sum + (j.invoiceAmount || 0), 0);
  const totalReceivedValue = jobs.reduce((sum, j) => sum + (j.receivedAmount || 0), 0);
  const totalOutstanding = jobs.reduce((sum, j) => sum + (j.balanceAmount || 0), 0);

  const filteredInvoices = billedJobs.filter((j) => {
    const q = searchQuery.toLowerCase();
    return (
      j.masterId.toLowerCase().includes(q) ||
      (j.invoiceNo && j.invoiceNo.toLowerCase().includes(q)) ||
      j.customerName.toLowerCase().includes(q) ||
      j.branchName.toLowerCase().includes(q) ||
      (j.utrReference && j.utrReference.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Invoices &amp; Consolidated Billing
            </h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold border border-slate-200">
              Sheet 7 &amp; Rule 7 Engine
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Generate individual Tax Invoices or bundle multiple jobs under one shared Consolidated Invoice with instant payment recording.
          </p>
        </div>

        {canIssueInvoices ? (
          <button
            onClick={() => handleOpenBuilder()}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Consolidated Invoice (Screen D)</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 text-slate-500 rounded-lg text-xs font-medium border border-slate-200">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            <span>Invoicing Restricted (RBAC)</span>
          </div>
        )}
      </div>

      {/* KPI Chips */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <span className="text-xs text-slate-500 font-medium block">Total Billed Revenue</span>
          <p className="font-mono text-xl sm:text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatINR(totalBilledValue)}
          </p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Across all raised tax invoices</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <span className="text-xs text-slate-500 font-medium block">Realized Collections</span>
          <p className="font-mono text-xl sm:text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {formatINR(totalReceivedValue)}
          </p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Payments reconciled into bank</span>
        </div>

        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 shadow-2xs">
          <span className="text-xs text-amber-900 font-semibold block">Outstanding Receivables</span>
          <p className="font-mono text-xl sm:text-2xl font-extrabold text-amber-950 mt-1 tabular-nums">
            {formatINR(totalOutstanding)}
          </p>
          <span className="text-[11px] text-amber-700 mt-0.5 block font-medium">Pending client payment</span>
        </div>
      </div>

      {/* Filter & Search */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Invoice No, Master ID, Client, UTR..."
            className="w-full pl-9 pr-4 py-2 bg-white border border-[#E2E8F0] rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 shadow-2xs font-mono"
          />
        </div>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-subtle overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600 border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4">Invoice No.</th>
                <th className="py-3.5 px-4">Master ID</th>
                <th className="py-3.5 px-4">Invoice Date</th>
                <th className="py-3.5 px-4">Customer Name</th>
                <th className="py-3.5 px-4">Branch Location</th>
                <th className="py-3.5 px-4">Invoice Amount</th>
                <th className="py-3.5 px-4">Received Amount</th>
                <th className="py-3.5 px-4">Balance Due</th>
                <th className="py-3.5 px-4">Consolidated?</th>
                <th className="py-3.5 px-4">Payment Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInvoices.length > 0 ? (
                filteredInvoices.map((job) => (
                  <tr
                    key={job.masterId}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    onClick={() => onSelectJob(job)}
                  >
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 flex items-center gap-1.5">
                      <span>{job.invoiceNo}</span>
                      <ExternalLink className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition" />
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-blue-600">
                      {job.masterId}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      {job.invoiceDate || job.date}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      {job.customerName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {job.branchName}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 tabular-nums">
                      {formatINR(job.invoiceAmount || 0)}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-600 tabular-nums">
                      {formatINR(job.receivedAmount || 0)}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-extrabold text-amber-900 tabular-nums">
                      {formatINR(job.balanceAmount || 0)}
                    </td>
                    <td className="py-3.5 px-4">
                      {job.isConsolidated ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          Consolidated
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600">
                          Single
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${
                          (job.balanceAmount || 0) === 0
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : (job.receivedAmount || 0) > 0
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {(job.balanceAmount || 0) === 0
                          ? 'Received'
                          : (job.receivedAmount || 0) > 0
                          ? 'Part Received'
                          : 'Pending'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {canIssueInvoices ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenBuilder(job);
                            }}
                            className="text-xs text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
                          >
                            Adjust Bill
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (
                                window.confirm(
                                  `Delete Invoice ${job.invoiceNo || job.masterId} (${job.customerName}) permanently from CRM & Cloud?`
                                )
                              ) {
                                deleteJob(job.masterId);
                                showToast(
                                  'Record Deleted',
                                  `${job.invoiceNo || job.masterId} removed from CRM & Cloud.`,
                                  'info'
                                );
                              }
                            }}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition cursor-pointer"
                            title="Delete Invoice / Job Record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-slate-300 ml-auto" />
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={11} className="py-14 text-center text-xs text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <p className="text-sm font-semibold text-slate-700">No raised invoices found</p>
                      <p className="text-xs text-slate-400">Click &quot;Create Consolidated Invoice&quot; above to issue billing for completed jobs.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CONSOLIDATED INVOICE BUILDER DRAWER / MODAL (MATCHING SCREEN D RIGHT PANEL) */}
      {isBuilderOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div
            onClick={() => setIsBuilderOpen(false)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity duration-300"
          />

          <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-lg bg-slate-900 text-slate-100 shadow-2xl flex flex-col justify-between overflow-hidden animate-in slide-in-from-right duration-300 border-l border-slate-800">
              {/* Header */}
              <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
                <h3 className="text-sm font-bold text-white tracking-tight">
                  Create Consolidated Invoice &amp; Record Payment
                </h3>
                <button
                  onClick={() => setIsBuilderOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Form Body */}
              <form onSubmit={handleGenerateInvoice} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
                {/* 1. Multi-Select Tag Picker for Master IDs */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Select Job Master IDs (Consolidated Multi-Job Invoicing)
                  </label>
                  <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 min-h-[46px] flex flex-wrap gap-1.5 items-center">
                    {selectedJobIds.map((id) => {
                      const matched = jobs.find((j) => j.masterId === id);
                      return (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-700 text-white font-mono text-xs border border-slate-600"
                        >
                          <span>[{id}]</span>
                          <span className="font-sans text-[11px] text-slate-300">
                            {matched?.serviceType || 'Work'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleJobSelect(id)}
                            className="hover:text-rose-400 p-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      );
                    })}
                  </div>

                  {/* Add additional eligible jobs */}
                  <div className="mt-2 flex items-center gap-1 overflow-x-auto pb-1 text-[11px]">
                    <span className="text-slate-400 mr-1 whitespace-nowrap">Add Job:</span>
                    {eligibleJobs.map((j) => {
                      const isAlreadySelected = selectedJobIds.includes(j.masterId);
                      return (
                        <button
                          key={j.masterId}
                          type="button"
                          disabled={isAlreadySelected}
                          onClick={() => handleToggleJobSelect(j.masterId)}
                          className={`px-2 py-0.5 rounded border text-[10px] font-mono transition whitespace-nowrap ${
                            isAlreadySelected
                              ? 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
                              : 'bg-slate-800 hover:bg-slate-700 text-sky-400 border-sky-600/40 cursor-pointer'
                          }`}
                        >
                          +{j.masterId}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Invoice Number & Date */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Invoice Number <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={invoiceNumber}
                      onChange={(e) => setInvoiceNumber(e.target.value)}
                      placeholder="e.g. INV-2026-089"
                      className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-xs font-mono font-bold text-white focus:outline-none focus:border-sky-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Invoice Date <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="date"
                      value={invoiceDate}
                      onChange={(e) => setInvoiceDate(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-sky-500"
                      required
                    />
                  </div>
                </div>

                {/* 3. Total Invoice Amount Card (Sum & Breakdown) */}
                <div className="p-4 rounded-xl bg-slate-800/90 border border-slate-700 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider block">
                      Total Invoice Amount
                    </span>
                    <span className="font-mono text-2xl font-extrabold text-white tabular-nums">
                      {formatINR(totalCalculatedInvoice)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block font-mono">
                      {breakdownParts.join(' + ')}
                    </span>
                    <span className="text-[11px] text-sky-400 font-mono">
                      {selectedJobIds.length} Job{selectedJobIds.length > 1 ? 's' : ''} Bundled
                    </span>
                  </div>
                </div>

                {/* 4. Received Amount & Payment Mode */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Received Amount (INR ₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={receivedAmount || ''}
                      onChange={(e) => setReceivedAmount(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-xs font-mono font-bold text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Payment Mode
                    </label>
                    <select
                      value={paymentMode}
                      onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                      className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-sky-500"
                    >
                      {PAYMENT_MODES.map((pm) => (
                        <option key={pm} value={pm}>
                          {pm}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 5. UTR / Reference Number & Remarks */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      UTR / Reference Number
                    </label>
                    <input
                      type="text"
                      value={utrReference}
                      onChange={(e) => setUtrReference(e.target.value)}
                      placeholder="e.g. UTIB00012345678"
                      className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Billing Remarks
                    </label>
                    <input
                      type="text"
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="e.g. Consolidated monthly billing"
                      className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>

                {/* 6. Live Reconciliation Status Bar */}
                <div
                  className={`p-3 rounded-lg border flex items-center justify-between text-xs font-medium ${
                    balanceDue === 0
                      ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                      : (Number(receivedAmount) || 0) > 0
                      ? 'bg-amber-950/70 border-amber-500/50 text-amber-300'
                      : 'bg-rose-950/70 border-rose-500/50 text-rose-300'
                  }`}
                >
                  <span className="font-mono">
                    Balance Amount: {formatINR(balanceDue)}
                  </span>
                  <span className="flex items-center gap-1.5 font-semibold text-[11px]">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        balanceDue === 0
                          ? 'bg-emerald-400'
                          : (Number(receivedAmount) || 0) > 0
                          ? 'bg-amber-400'
                          : 'bg-rose-400'
                      }`}
                    />
                    <span>
                      {balanceDue === 0
                        ? 'Fully paid'
                        : (Number(receivedAmount) || 0) > 0
                        ? 'Partially paid'
                        : 'Unpaid / Due'}
                    </span>
                  </span>
                </div>

                {/* 7. Action Buttons matching Screen D */}
                <div className="pt-3 flex items-center gap-2">
                  <button
                    type="submit"
                    className="flex-1 py-2.5 px-4 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-lg text-xs transition cursor-pointer text-center"
                  >
                    Generate &amp; Record
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsBuilderOpen(false)}
                    className="py-2.5 px-4 border border-slate-700 hover:bg-slate-800 text-slate-300 rounded-lg text-xs transition cursor-pointer"
                  >
                    Cancel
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
