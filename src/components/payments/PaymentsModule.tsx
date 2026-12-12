import React, { useState } from 'react';
import {
  CreditCard,
  Plus,
  Search,
  X,
  Check,
  Lock,
  Printer,
  Trash2,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { JobRecord, PAYMENT_MODES, PaymentMode } from '../../types';
import { formatINR } from '../../utils/formatters';
import { generatePaymentReceiptPDFPayload, downloadBase64File } from '../../utils/pdfEngine';

interface PaymentsModuleProps {
  onSelectJob: (job: JobRecord) => void;
  canRecordPayments?: boolean;
}

export const PaymentsModule: React.FC<PaymentsModuleProps> = ({
  onSelectJob,
  canRecordPayments = true,
}) => {
  const { jobs, addJob, recordPayment, deleteJob, saveOutputToVault, generateNextMasterId } = useData();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedMasterId, setSelectedMasterId] = useState('');

  // Standalone Payment Entry Fields (usable even before jobs exist)
  const [newClientName, setNewClientName] = useState('');
  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchCode, setNewBranchCode] = useState('');
  const [newInvoiceNo, setNewInvoiceNo] = useState('');

  // Payment Receipt Form State
  const [amountReceived, setAmountReceived] = useState<number>(0);
  const [paymentDate, setPaymentDate] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('NEFT/RTGS');
  const [utrReference, setUtrReference] = useState('');
  const [markAsClosed, setMarkAsClosed] = useState(false);
  const [remarks, setRemarks] = useState('');

  const paymentsList = jobs.filter((j) => (j.receivedAmount || 0) > 0 || j.utrReference);

  const totalCollected = jobs.reduce((sum, j) => sum + (j.receivedAmount || 0), 0);
  const totalBilled = jobs.reduce((sum, j) => sum + (j.invoiceAmount || 0), 0);
  const totalOutstanding = jobs.reduce((sum, j) => sum + (j.balanceAmount || 0), 0);
  const fullyPaidCount = jobs.filter((j) => (j.invoiceAmount || 0) > 0 && (j.balanceAmount || 0) === 0).length;

  const handleOpenRecord = (targetJob?: JobRecord) => {
    const jobToPay = targetJob || jobs.find((j) => (j.balanceAmount || 0) > 0) || (jobs.length > 0 ? jobs[0] : null);
    if (jobToPay) {
      setSelectedMasterId(jobToPay.masterId);
      const remainingBal = jobToPay.balanceAmount !== undefined ? jobToPay.balanceAmount : (jobToPay.invoiceAmount || 0);
      setAmountReceived(remainingBal > 0 ? remainingBal : 0);
      setPaymentDate('');
      setPaymentMode(jobToPay.paymentMode || 'NEFT/RTGS');
      setUtrReference(jobToPay.utrReference || '');
      setMarkAsClosed(false);
      setRemarks('');
    } else {
      setSelectedMasterId('__NEW__');
      setNewClientName('');
      setNewBranchName('');
      setNewBranchCode('');
      setNewInvoiceNo('');
      setAmountReceived(0);
      setPaymentDate('');
      setPaymentMode('NEFT/RTGS');
      setUtrReference('');
      setMarkAsClosed(false);
      setRemarks('');
    }
    setIsModalOpen(true);
  };

  const handleMasterIdSelect = (mId: string) => {
    setSelectedMasterId(mId);
    if (mId === '__NEW__') {
      setNewClientName('');
      setNewBranchName('');
      setNewBranchCode('');
      setNewInvoiceNo('');
      setAmountReceived(0);
      setPaymentDate('');
      setUtrReference('');
      return;
    }
    const matched = jobs.find((j) => j.masterId === mId);
    if (matched) {
      const bal = matched.balanceAmount || 0;
      setAmountReceived(bal > 0 ? bal : matched.invoiceAmount || 0);
      setPaymentMode(matched.paymentMode || 'NEFT/RTGS');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMasterId) {
      showToast('Master ID Required', 'Please select a Master ID or create a standalone payment.', 'error');
      return;
    }

    if (!paymentDate.trim()) {
      showToast(
        'Payment Date Required',
        'Please enter the mandatory Payment Date before recording receipt.',
        'error'
      );
      return;
    }

    let effectiveMasterId = selectedMasterId;

    if (selectedMasterId === '__NEW__') {
      if (!newClientName.trim() || !newBranchName.trim()) {
        showToast(
          'Client & Branch Required',
          'Please enter Client / Bank Name and Branch Name to record a standalone payment.',
          'error'
        );
        return;
      }

      const createdJob = addJob({
        date: paymentDate,
        callReceivedDate: paymentDate,
        customerId: '',
        clientName: 'Direct',
        bankCompanyName: newClientName.trim(),
        customerName: newClientName.trim(),
        branchName: newBranchName.trim(),
        branchCode: newBranchCode.trim(),
        branchAddress: newBranchName.trim(),
        cityState: newBranchName.trim(),
        serviceType: 'Repair & Maintenance',
        requirement: remarks || 'Payment & Commercial Settlement',
        workDescriptionSummary: remarks || 'Payment & Commercial Settlement',
        priority: 'Medium',
        assignedTo: 'Accounts',
        clientSpoc: 'Accounts',
        contactPhone: '',
        currentStatus: markAsClosed ? 'Closed' : 'Payment Received',
        invoiceNo: newInvoiceNo.trim() || undefined,
        invoiceAmount: Number(amountReceived) || 0,
        receivedAmount: 0,
        paymentMode,
        utrReference,
        remarks,
      });

      effectiveMasterId = createdJob.masterId;
    }

    recordPayment({
      masterId: effectiveMasterId,
      paymentDate,
      amountReceived: Number(amountReceived) || 0,
      mode: paymentMode,
      utrReference,
      isClosed: markAsClosed,
      remarks,
    });

    showToast(
      'Payment Recorded & Ledger Updated',
      `Received ₹${Number(amountReceived).toLocaleString('en-IN')} for ${effectiveMasterId}. UTR: ${utrReference}`,
      'success'
    );

    setIsModalOpen(false);
  };

  const handleDownloadReceiptPdf = (job: JobRecord) => {
    const payload = generatePaymentReceiptPDFPayload(job);
    downloadBase64File(payload.base64, payload.fileName, payload.mimeType);
    saveOutputToVault({
      title: `Payment Receipt — ${job.masterId}`,
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      format: 'PDF',
      category: 'Payment Receipt',
      base64: payload.base64,
      sizeBytes: payload.sizeBytes,
      masterId: job.masterId,
      quotationNo: job.invoiceNo || job.quotationNo,
      clientName:
        job.clientName && job.clientName !== 'Direct'
          ? `${job.clientName} • ${job.bankCompanyName || job.customerName}`
          : job.bankCompanyName || job.customerName,
    });
    showToast('Payment Receipt Downloaded', `Generated ${payload.fileName} and saved to Vault.`, 'success');
  };

  const activeSelectedJob = jobs.find((j) => j.masterId === selectedMasterId);

  const filteredPayments = paymentsList.filter((j) => {
    const q = searchQuery.toLowerCase();
    return (
      j.masterId.toLowerCase().includes(q) ||
      (j.invoiceNo && j.invoiceNo.toLowerCase().includes(q)) ||
      (j.utrReference && j.utrReference.toLowerCase().includes(q)) ||
      j.customerName.toLowerCase().includes(q) ||
      j.branchName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Payments &amp; Collections Ledger
            </h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold border border-slate-200">
              Sheet 8: Payment Reconciliation
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time banking settlement tracking, UTR matching, automated Rule 6 balance reduction, and official job closure.
          </p>
        </div>

        {canRecordPayments ? (
          <button
            onClick={() => handleOpenRecord()}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Record Incoming Payment</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 text-slate-500 rounded-lg text-xs font-medium border border-slate-200">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            <span>Payment Recording Restricted (RBAC)</span>
          </div>
        )}
      </div>

      {/* KPI Chips */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <span className="text-xs text-slate-500 font-medium block">Total Receipts Collected</span>
          <p className="font-mono text-xl sm:text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {formatINR(totalCollected)}
          </p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Cleared banking receipts</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <span className="text-xs text-slate-500 font-medium block">Total Invoiced Amount</span>
          <p className="font-mono text-xl sm:text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatINR(totalBilled)}
          </p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Gross billing book</span>
        </div>

        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 shadow-2xs">
          <span className="text-xs text-amber-900 font-semibold block">Outstanding Receivables</span>
          <p className="font-mono text-xl sm:text-2xl font-extrabold text-amber-950 mt-1 tabular-nums">
            {formatINR(totalOutstanding)}
          </p>
          <span className="text-[11px] text-amber-700 mt-0.5 block font-medium">Under active recovery</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <span className="text-xs text-slate-500 font-medium block">Fully Reconciled Jobs</span>
          <p className="font-mono text-xl sm:text-2xl font-bold text-teal-700 mt-1 tabular-nums">
            {fullyPaidCount} Jobs
          </p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Balance = ₹0.00</span>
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
            placeholder="Search by UTR Reference, Master ID, Client, Invoice No..."
            className="w-full pl-9 pr-4 py-2 bg-white border border-[#E2E8F0] rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 shadow-2xs font-mono"
          />
        </div>
      </div>

      {/* Payment Ledger Table */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-subtle overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600 border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4">Master ID</th>
                <th className="py-3.5 px-4">Invoice No.</th>
                <th className="py-3.5 px-4">Customer &amp; Branch</th>
                <th className="py-3.5 px-4">Payment Date</th>
                <th className="py-3.5 px-4">Amount Received</th>
                <th className="py-3.5 px-4">Payment Mode</th>
                <th className="py-3.5 px-4">UTR / Bank Reference</th>
                <th className="py-3.5 px-4">Balance Left</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayments.length > 0 ? (
                filteredPayments.map((job) => (
                  <tr
                    key={job.masterId}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    onClick={() => onSelectJob(job)}
                  >
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 group-hover:text-blue-600">
                      {job.masterId}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-800">
                      {job.invoiceNo || 'INV-Pending'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-900 block">{job.customerName}</span>
                      <span className="text-[11px] text-slate-500">{job.branchName}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      {job.paymentDate || job.date}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-700 tabular-nums">
                      {formatINR(job.receivedAmount || 0)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[11px] bg-slate-100 text-slate-700 border border-slate-200">
                        {job.paymentMode || 'NEFT/RTGS'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-800">
                      {job.utrReference || '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-extrabold text-amber-950 tabular-nums">
                      {formatINR(job.balanceAmount || 0)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${
                          (job.balanceAmount || 0) === 0
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {(job.balanceAmount || 0) === 0 ? 'Fully Paid' : 'Part Received'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleDownloadReceiptPdf(job)}
                          className="p-1.5 text-slate-700 hover:text-indigo-700 hover:bg-indigo-50 rounded-md transition cursor-pointer"
                          title="Print / Download Official Payment Receipt PDF"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        {canRecordPayments ? (
                          <>
                            <button
                              onClick={() => handleOpenRecord(job)}
                              className="text-xs text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
                            >
                              + Add Receipt
                            </button>
                            <button
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `Delete Payment / Job ${job.masterId} (${job.customerName}) permanently from CRM & Cloud?`
                                  )
                                ) {
                                  deleteJob(job.masterId);
                                  showToast(
                                    'Record Deleted',
                                    `${job.masterId} removed from Payments & CRM Cloud.`,
                                    'info'
                                  );
                                }
                              }}
                              className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition cursor-pointer"
                              title="Delete Payment / Job Record"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <Lock className="w-3.5 h-3.5 text-slate-300 ml-auto" />
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={10} className="py-14 text-center text-xs text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <p className="text-sm font-semibold text-slate-700">No payment receipts recorded yet</p>
                      <p className="text-xs text-slate-400">Record incoming client RTGS, NEFT, IMPS or Cheque settlements above.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Receipt Modal */}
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
                    Record Payment Receipt (Sheet 8)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Automatically reduces Balance Amount and syncs status to Master Register.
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
                {/* Select Master ID */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Job Master ID <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={selectedMasterId}
                    onChange={(e) => handleMasterIdSelect(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    required
                  >
                    {jobs.map((j) => (
                      <option key={j.masterId} value={j.masterId}>
                        {j.masterId} — {j.customerName} (Bal: {formatINR(j.balanceAmount || 0)})
                      </option>
                    ))}
                    <option value="__NEW__">
                      + Record Standalone Payment (Auto Master ID: {generateNextMasterId(paymentDate || undefined)})
                    </option>
                  </select>

                  {selectedMasterId === '__NEW__' && (
                    <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-indigo-700 mb-1">
                          Client / Bank Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={newClientName}
                          onChange={(e) => setNewClientName(e.target.value)}
                          placeholder="e.g. CSB Bank Ltd"
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-indigo-700 mb-1">
                          Branch Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={newBranchName}
                          onChange={(e) => setNewBranchName(e.target.value)}
                          placeholder="e.g. Gurugram"
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Branch Code (Editable)
                        </label>
                        <input
                          type="text"
                          value={newBranchCode}
                          onChange={(e) => setNewBranchCode(e.target.value)}
                          placeholder="Enter Branch Code"
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Invoice Reference (Optional)
                        </label>
                        <input
                          type="text"
                          value={newInvoiceNo}
                          onChange={(e) => setNewInvoiceNo(e.target.value)}
                          placeholder="e.g. RWE/26-27/001"
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800"
                        />
                      </div>
                    </div>
                  )}

                  {activeSelectedJob && (
                    <div className="mt-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-slate-900">{activeSelectedJob.customerName}</span>
                        <span className="block text-[11px] text-slate-500">Invoice: {activeSelectedJob.invoiceNo || 'INV-Pending'}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 uppercase block">Current Balance</span>
                        <span className="font-mono font-extrabold text-amber-900">
                          {formatINR(activeSelectedJob.balanceAmount || 0)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Amount Received (INR ₹) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={amountReceived || ''}
                      onChange={(e) => setAmountReceived(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Payment Date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Payment Mode <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={paymentMode}
                      onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    >
                      {PAYMENT_MODES.map((pm) => (
                        <option key={pm} value={pm}>
                          {pm}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      UTR / Bank Reference <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={utrReference}
                      onChange={(e) => setUtrReference(e.target.value)}
                      placeholder="e.g. UTIB00012345678"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                      required
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Payment Ledger Remarks
                    </label>
                    <input
                      type="text"
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="e.g. Settled against consolidated monthly invoice"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>

                  {/* Mark as Closed Checkbox */}
                  <div className="sm:col-span-2 pt-1">
                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={markAsClosed}
                        onChange={(e) => setMarkAsClosed(e.target.checked)}
                        className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                      />
                      <span className="font-semibold">
                        Formally Close Job (Sets Final Status = Closed and registers Closure Date)
                      </span>
                    </label>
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
                    <Check className="w-3.5 h-3.5" />
                    <span>Post &amp; Reconcile Payment</span>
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
