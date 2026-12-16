import React, { useState, useMemo } from 'react';
import {
  Wallet,
  LayoutDashboard,
  Ticket,
  ReceiptIndianRupee,
  FileSpreadsheet,
  Plus,
  Search,
  Printer,
  Trash2,
  Edit2,
  X,
  Check,
  FileText,
  Mail,
  Upload,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import {
  JobRecord,
  PaymentDistTicket,
  PAYMENT_MODES,
  PaymentMode,
} from '../../types';
import { getJobGstSummary } from '../../data/mockData';
import { formatINR } from '../../utils/formatters';
import { exportPaymentDistributionWorkbook } from '../../utils/excelEngine';
import { generatePaymentVoucherPDFPayload, downloadBase64File } from '../../utils/pdfEngine';
import { RW_MARK_DATA_URI } from '../../data/logoAssets';
import { EmailOutputModal } from '../outputs/EmailOutputModal';

type PdTab = 'dashboard' | 'tickets' | 'expenses' | 'voucher';

const CALL_STATUSES: PaymentDistTicket['callStatus'][] = [
  'Open',
  'In Progress',
  'Pending Approval',
  'Pending',
  'Done',
];

const EXPENSE_HEADS = [
  'Electrical',
  'Carpentry',
  'Plumbing',
  'Civil work',
  'Painting',
  'HV ac',
  'Technician',
  'Store / Materials',
  'Transporter',
  'Worker / Labour',
  'Cleaning Sanitation',
  'IT Technician',
  'Other',
];

function amountToWordsSimple(amount: number): string {
  const n = Math.round(Number(amount) || 0);
  if (n <= 0) return 'Zero only';
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = (x: number) =>
    x < 20 ? ones[x] : `${tens[Math.floor(x / 10)]}${x % 10 ? ' ' + ones[x % 10] : ''}`;
  const out: string[] = [];
  let r = n;
  if (r >= 10000000) {
    out.push(`${two(Math.floor(r / 10000000))} Crore`);
    r %= 10000000;
  }
  if (r >= 100000) {
    out.push(`${two(Math.floor(r / 100000))} Lakh`);
    r %= 100000;
  }
  if (r >= 1000) {
    out.push(`${two(Math.floor(r / 1000))} Thousand`);
    r %= 1000;
  }
  if (r >= 100) {
    out.push(`${ones[Math.floor(r / 100)]} Hundred`);
    r %= 100;
  }
  if (r > 0) out.push(two(r));
  return `${out.join(' ').trim()} only`;
}

export const PaymentDistributionModule: React.FC = () => {
  const {
    jobs,
    paymentTickets,
    paymentExpenses,
    generateNextTicketId,
    generateNextVoucherNo,
    addPaymentTicket,
    updatePaymentTicket,
    deletePaymentTicket,
    addPaymentExpense,
    deletePaymentExpense,
    saveOutputToVault,
  } = useData();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<PdTab>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVoucherId, setSelectedVoucherId] = useState<string>('');
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailInitialIds, setEmailInitialIds] = useState<string[]>([]);

  // Ticket Modal State (NO auto-filled amounts, dates start blank & mandatory, branch code editable)
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [editingTicketId, setEditingTicketId] = useState<string | null>(null);
  const [tId, setTId] = useState('');
  const [tDate, setTDate] = useState('');
  const [tClient, setTClient] = useState('');
  const [tBranchName, setTBranchName] = useState('');
  const [tBranchCode, setTBranchCode] = useState('');
  const [tBranchAddress, setTBranchAddress] = useState('');
  const [tComplaint, setTComplaint] = useState('');
  const [tApprovalAmount, setTApprovalAmount] = useState<string>(''); // Always string starting '' so never auto-filled
  const [tAddGst, setTAddGst] = useState<boolean>(false);
  const [tGstPercent, setTGstPercent] = useState<string>('18');
  const [tQuoteSearch, setTQuoteSearch] = useState<string>('');
  const [tMatchedQuoteInfo, setTMatchedQuoteInfo] = useState<string>('');
  const [tCallStatus, setTCallStatus] = useState<PaymentDistTicket['callStatus']>('Open');
  const [tClientApprovalRef, setTClientApprovalRef] = useState('');
  const [tRemarks, setTRemarks] = useState('');

  // Expense Modal State (NO auto-filled amounts, dates start blank & mandatory)
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [eTicketId, setETicketId] = useState('');
  const [eDate, setEDate] = useState('');
  const [eClient, setEClient] = useState('');
  const [eBranchName, setEBranchName] = useState('');
  const [eBranchCode, setEBranchCode] = useState('');
  const [eHead, setEHead] = useState('Electrical');
  const [eDescription, setEDescription] = useState('');
  const [ePaidTo, setEPaidTo] = useState('');
  const [eAmount, setEAmount] = useState<string>(''); // Strictly fillable, never auto-filled
  const [eAddGst, setEAddGst] = useState<boolean>(false);
  const [eGstPercent, setEGstPercent] = useState<string>('18');
  const [eMode, setEMode] = useState<PaymentMode | 'Cash'>('UPI');
  const [eRef, setERef] = useState('');
  const [eBillProofName, setEBillProofName] = useState('');
  const [eBillProofData, setEBillProofData] = useState('');
  const [ePaidBy, setEPaidBy] = useState('Renoworld');
  const [eVoucherNo, setEVoucherNo] = useState('');
  const [eStatus, setEStatus] = useState<'Paid' | 'Pending'>('Paid');
  const [eRemarks, setERemarks] = useState('');
  const [ePreparedBy, setEPreparedBy] = useState('');
  const [eApprovedBy, setEApprovedBy] = useState('');

  // Expense sums per Ticket ID
  const expenseByTicket = useMemo(() => {
    const map: Record<string, number> = {};
    paymentExpenses.forEach((e) => {
      const k = e.ticketId.trim().toLowerCase();
      map[k] = (map[k] || 0) + (Number(e.amount) || 0);
    });
    return map;
  }, [paymentExpenses]);

  // Dashboard Metrics matching Sheet 'Dashboard'
  const dashboardStats = useMemo(() => {
    const totalApproved = paymentTickets.reduce((s, t) => s + (Number(t.approvalAmount) || 0), 0);
    const totalActualExpense = paymentExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const totalSaving = totalApproved - totalActualExpense;
    const totalTickets = paymentTickets.length;
    const openTickets = paymentTickets.filter((t) =>
      ['Open', 'In Progress', 'Pending Approval', 'Pending'].includes(t.callStatus)
    ).length;
    return {
      totalApproved,
      totalActualExpense,
      totalSaving,
      totalTickets,
      openTickets,
    };
  }, [paymentTickets, paymentExpenses]);

  const findMatchingJobByQuoteOrMaster = (raw: string): JobRecord | undefined => {
    const clean = raw.trim().toLowerCase();
    if (!clean) return undefined;
    return jobs.find(
      (item) =>
        (item.quotationNo && item.quotationNo.trim().toLowerCase() === clean) ||
        item.masterId.trim().toLowerCase() === clean
    );
  };

  const applyJobToTicketForm = (j: JobRecord, overrideTicketId?: string) => {
    const qGst = getJobGstSummary(j);
    const fetchedAmount =
      qGst.gstAmount > 0
        ? qGst.totalWithGst
        : qGst.basicAmount || Number(j.approvedAmount) || Number(j.quotationAmount) || 0;

    setTId(overrideTicketId !== undefined ? overrideTicketId : j.quotationNo || j.masterId);
    setTClient(j.bankCompanyName || j.customerName || '');
    setTBranchName(j.branchName || '');
    if (j.branchCode) setTBranchCode(j.branchCode);
    setTBranchAddress(j.branchAddress || '');
    setTComplaint(j.workDescriptionSummary || j.requirement || '');
    if (fetchedAmount > 0) {
      setTApprovalAmount(String(fetchedAmount));
    }
    setTMatchedQuoteInfo(
      qGst.basicAmount > 0
        ? `Fetched from ${j.quotationNo || j.masterId}: Basic ${formatINR(qGst.basicAmount)}${
            qGst.gstAmount > 0
              ? ` + GST ${formatINR(qGst.gstAmount)} (${qGst.gstPercent}%) = ${formatINR(qGst.totalWithGst)}`
              : ' (No GST)'
          }`
        : `Linked ${j.quotationNo || j.masterId} — enter Approval Amount manually if needed.`
    );
  };

  const filteredQuotationJobs = useMemo(() => {
    const q = tQuoteSearch.trim().toLowerCase();
    if (!q) return jobs;
    return jobs.filter(
      (j) =>
        (j.quotationNo && j.quotationNo.toLowerCase().includes(q)) ||
        j.masterId.toLowerCase().includes(q) ||
        j.customerName.toLowerCase().includes(q) ||
        (j.bankCompanyName && j.bankCompanyName.toLowerCase().includes(q)) ||
        j.branchName.toLowerCase().includes(q)
    );
  }, [jobs, tQuoteSearch]);

  const openNewTicketModal = (existing?: PaymentDistTicket) => {
    setTQuoteSearch('');
    setTMatchedQuoteInfo('');
    if (existing) {
      setEditingTicketId(existing.ticketId);
      setTId(existing.ticketId);
      setTDate(existing.ticketDate || '');
      setTClient(existing.client || '');
      setTBranchName(existing.branchName || '');
      setTBranchCode(existing.branchCode || '');
      setTBranchAddress(existing.branchAddress || '');
      setTComplaint(existing.complaintDetails || '');
      setTApprovalAmount(
        existing.approvalAmount !== undefined && existing.approvalAmount !== null && existing.approvalAmount !== 0
          ? String(existing.approvalAmount)
          : ''
      );
      const hasGst = Boolean(existing.addGst) || (Number(existing.gstAmount) || 0) > 0;
      setTAddGst(hasGst);
      setTGstPercent(
        existing.gstPercent !== undefined ? String(existing.gstPercent) : hasGst ? '18' : '0'
      );
      setTCallStatus(existing.callStatus);
      setTClientApprovalRef(existing.clientApprovalRef || '');
      setTRemarks(existing.remarks || '');
    } else {
      setEditingTicketId(null);
      setTId(generateNextTicketId());
      setTDate('');
      setTClient('');
      setTBranchName('');
      setTBranchCode('');
      setTBranchAddress('');
      setTComplaint('');
      setTApprovalAmount(''); // Empty until Quotation selected or user enters manually
      setTAddGst(false);
      setTGstPercent('18');
      setTCallStatus('Open');
      setTClientApprovalRef('');
      setTRemarks('');
    }
    setTicketModalOpen(true);
  };

  const ticketBaseAmtNum = Math.max(0, Number(tApprovalAmount) || 0);
  const ticketGstPctNum = tAddGst ? Math.max(0, Number(tGstPercent) || 0) : 0;
  const ticketGstAmtNum = tAddGst
    ? Math.round(ticketBaseAmtNum * (ticketGstPctNum / 100) * 100) / 100
    : 0;
  const ticketTotalWithGstNum = Math.round((ticketBaseAmtNum + ticketGstAmtNum) * 100) / 100;

  const handleSaveTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tId.trim()) {
      showToast('Ticket ID Required', 'Please enter a Ticket ID.', 'error');
      return;
    }
    if (!tDate.trim()) {
      showToast('Ticket Date Required', 'Please enter the mandatory Ticket Date.', 'error');
      return;
    }
    if (!tClient.trim()) {
      showToast('Client Required', 'Please enter the Client name.', 'error');
      return;
    }
    const parsedAppAmt = tApprovalAmount.trim() === '' ? 0 : Number(tApprovalAmount);
    if (tApprovalAmount.trim() === '' || isNaN(parsedAppAmt) || parsedAppAmt < 0) {
      showToast('Approval Amount Required', 'Please enter the fillable Approval Amount manually.', 'error');
      return;
    }

    const payload: PaymentDistTicket = {
      ticketId: tId.trim(),
      ticketDate: tDate,
      client: tClient.trim(),
      branchName: tBranchName.trim(),
      branchCode: tBranchCode.trim(),
      branchAddress: tBranchAddress.trim(),
      complaintDetails: tComplaint.trim(),
      approvalAmount: parsedAppAmt,
      addGst: tAddGst,
      gstPercent: tAddGst ? ticketGstPctNum : 0,
      gstAmount: tAddGst ? ticketGstAmtNum : 0,
      totalWithGst: tAddGst ? ticketTotalWithGstNum : parsedAppAmt,
      callStatus: tCallStatus,
      clientApprovalRef: tClientApprovalRef.trim(),
      remarks: tRemarks.trim(),
    };

    if (editingTicketId) {
      updatePaymentTicket(editingTicketId, payload);
      showToast('Ticket Updated', `Updated ${payload.ticketId} in Ticket Master.`, 'success');
    } else {
      addPaymentTicket(payload);
      showToast('Ticket Added', `Added ${payload.ticketId} to Payment Distribution Ticket Master.`, 'success');
    }
    setTicketModalOpen(false);
  };

  const openNewExpenseModal = (presetTicket?: PaymentDistTicket) => {
    setETicketId(presetTicket?.ticketId || paymentTickets[0]?.ticketId || '');
    setEDate('');
    setEClient(presetTicket?.client || paymentTickets[0]?.client || '');
    setEBranchName(presetTicket?.branchName || paymentTickets[0]?.branchName || '');
    setEBranchCode(''); // Always manually editable, never auto-filled
    setEHead('Electrical');
    setEDescription(presetTicket?.complaintDetails || '');
    setEPaidTo('');
    setEAmount(''); // Strictly fillable, NEVER auto-filled
    setEAddGst(false);
    setEGstPercent('18');
    setEMode('UPI');
    setERef('');
    setEBillProofName('');
    setEBillProofData('');
    setEPaidBy('Renoworld');
    setEVoucherNo(generateNextVoucherNo());
    setEStatus('Paid');
    setERemarks('');
    setEPreparedBy('');
    setEApprovedBy('');
    setExpenseModalOpen(true);
  };

  const handleBillFileUpload = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast('File Too Large', 'Bill / Proof file must be under 2 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setEBillProofName(file.name);
      setEBillProofData(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eTicketId.trim()) {
      showToast('Ticket ID Required', 'Please select or enter a Ticket ID.', 'error');
      return;
    }
    if (!eDate.trim()) {
      showToast('Fund Transfer Date Required', 'Please enter the mandatory Fund Transfer Date.', 'error');
      return;
    }
    const parsedAmt = eAmount.trim() === '' ? 0 : Number(eAmount);
    if (eAmount.trim() === '' || isNaN(parsedAmt) || parsedAmt <= 0) {
      showToast('Amount Required', 'Please manually enter a valid disbursement Amount (> 0).', 'error');
      return;
    }

    const expGstPct = eAddGst ? Math.max(0, Number(eGstPercent) || 0) : 0;
    const expGstAmt = eAddGst ? Math.round(parsedAmt * (expGstPct / 100) * 100) / 100 : 0;
    const expTotalGst = Math.round((parsedAmt + expGstAmt) * 100) / 100;

    const created = addPaymentExpense({
      ticketId: eTicketId.trim(),
      fundTransferDate: eDate,
      client: eClient.trim(),
      branchName: eBranchName.trim(),
      branchCode: eBranchCode.trim(),
      expenseHead: eHead,
      description: eDescription.trim(),
      paidToVendor: ePaidTo.trim(),
      amount: parsedAmt,
      addGst: eAddGst,
      gstPercent: eAddGst ? expGstPct : 0,
      gstAmount: eAddGst ? expGstAmt : 0,
      totalWithGst: eAddGst ? expTotalGst : parsedAmt,
      paymentMode: eMode,
      paymentReference: eRef.trim(),
      billProofName: eBillProofName.trim() || undefined,
      billProofData: eBillProofData || undefined,
      paidBy: ePaidBy.trim() || 'Renoworld',
      voucherNo: eVoucherNo.trim() || generateNextVoucherNo(),
      status: eStatus,
      remarks: eRemarks.trim(),
      preparedBy: ePreparedBy.trim() || ePaidBy.trim() || 'Renoworld',
      approvedBy: eApprovedBy.trim() || 'Renoworld Enterprises',
    });

    setSelectedVoucherId(created.id);
    showToast(
      'Expense & Voucher Recorded',
      `Voucher ${created.voucherNo} (${formatINR(parsedAmt)}) saved under ${created.ticketId}.`,
      'success'
    );
    setExpenseModalOpen(false);
  };

  const handleExportWorkbook = () => {
    const payload = exportPaymentDistributionWorkbook(paymentTickets, paymentExpenses, true);
    saveOutputToVault({
      title: `Payment Distribution Workbook (${paymentTickets.length} Tickets, ${paymentExpenses.length} Expenses)`,
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      format: 'XLSX',
      category: 'Master Workbook',
      base64: payload.base64,
      sizeBytes: payload.sizeBytes,
    });
    showToast('Payment Distribution .xlsx Exported', `Saved ${payload.fileName} & added to Vault.`, 'success');
  };

  const activeVoucherExpense =
    paymentExpenses.find((e) => e.id === selectedVoucherId) || paymentExpenses[0] || null;
  const activeVoucherTicket = activeVoucherExpense
    ? paymentTickets.find(
        (t) => t.ticketId.trim().toLowerCase() === activeVoucherExpense.ticketId.trim().toLowerCase()
      )
    : undefined;

  const filteredTickets = paymentTickets.filter((t) => {
    const q = searchQuery.toLowerCase();
    return (
      !q ||
      t.ticketId.toLowerCase().includes(q) ||
      t.client.toLowerCase().includes(q) ||
      t.branchName.toLowerCase().includes(q) ||
      t.branchCode.toLowerCase().includes(q) ||
      t.complaintDetails.toLowerCase().includes(q)
    );
  });

  const filteredExpenses = paymentExpenses.filter((e) => {
    const q = searchQuery.toLowerCase();
    return (
      !q ||
      e.ticketId.toLowerCase().includes(q) ||
      e.voucherNo.toLowerCase().includes(q) ||
      e.client.toLowerCase().includes(q) ||
      e.paidToVendor.toLowerCase().includes(q) ||
      e.expenseHead.toLowerCase().includes(q) ||
      e.paymentReference.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <Wallet className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Payment Distribution (Ticket Master, Expense Register &amp; Vouchers)
            </h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold border border-slate-200">
              Manual Fillable Amounts &amp; Voucher Engine
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Track project approvals vs vendor/technician fund transfers, live saving %, and print official Renoworld Payment Vouchers. All amounts remain strictly manual/fillable.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportWorkbook}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 rounded-lg text-xs font-semibold transition cursor-pointer shadow-2xs"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Export 4-Sheet .xlsx</span>
          </button>
          <button
            type="button"
            onClick={() => openNewTicketModal()}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add Ticket</span>
          </button>
          <button
            type="button"
            onClick={() => openNewExpenseModal()}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add Expense / Voucher</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200 shadow-2xs flex-wrap gap-1">
          {[
            { id: 'dashboard', label: 'Dashboard Summary', icon: LayoutDashboard },
            { id: 'tickets', label: `Ticket Master (${paymentTickets.length})`, icon: Ticket },
            { id: 'expenses', label: `Expense Register (${paymentExpenses.length})`, icon: ReceiptIndianRupee },
            { id: 'voucher', label: 'Payment / Expense Voucher', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as PdTab)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  active ? 'bg-[#0F172A] text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {(activeTab === 'tickets' || activeTab === 'expenses') && (
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter Ticket ID, Client, Vendor, Voucher..."
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono text-slate-800"
            />
          </div>
        )}
      </div>

      {/* TAB 1: DASHBOARD SUMMARY */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-xs text-slate-500 font-medium block">Total Approved</span>
              <p className="font-mono text-xl font-bold text-slate-900 mt-1 tabular-nums">
                {formatINR(dashboardStats.totalApproved)}
              </p>
              <span className="text-[11px] text-slate-400 mt-0.5 block">Sum of Ticket Approvals</span>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-xs text-slate-500 font-medium block">Total Actual Expense</span>
              <p className="font-mono text-xl font-bold text-rose-700 mt-1 tabular-nums">
                {formatINR(dashboardStats.totalActualExpense)}
              </p>
              <span className="text-[11px] text-slate-400 mt-0.5 block">Sum of Expense Register</span>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 shadow-2xs">
              <span className="text-xs text-emerald-900 font-semibold block">Total Balance / Saving</span>
              <p className="font-mono text-xl font-extrabold text-emerald-800 mt-1 tabular-nums">
                {formatINR(dashboardStats.totalSaving)}
              </p>
              <span className="text-[11px] text-emerald-700 mt-0.5 block font-medium">
                Approved minus Actual Expense
              </span>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-xs text-slate-500 font-medium block">Total Tickets</span>
              <p className="font-mono text-xl font-bold text-indigo-700 mt-1 tabular-nums">
                {dashboardStats.totalTickets}
              </p>
              <span className="text-[11px] text-slate-400 mt-0.5 block">Tracked distribution tickets</span>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 shadow-2xs">
              <span className="text-xs text-amber-900 font-semibold block">Open / Pending Tickets</span>
              <p className="font-mono text-xl font-extrabold text-amber-900 mt-1 tabular-nums">
                {dashboardStats.openTickets}
              </p>
              <span className="text-[11px] text-amber-700 mt-0.5 block font-medium">Awaiting completion</span>
            </div>
          </div>

          {/* Quick Ticket Financial Overview Table */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-subtle">
            <h3 className="text-sm font-bold text-slate-900 mb-3">
              Ticket-Wise Fund Distribution &amp; Saving Margin
            </h3>
            {paymentTickets.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No tickets recorded yet. Click &ldquo;Add Ticket&rdquo; or &ldquo;Add Expense / Voucher&rdquo; above to begin entering fillable amounts.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700 border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                      <th className="py-2.5 px-3">Ticket ID</th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Client &amp; Branch</th>
                      <th className="py-2.5 px-3">Approval Amount</th>
                      <th className="py-2.5 px-3">Total Actual Expense</th>
                      <th className="py-2.5 px-3">Balance / Saving</th>
                      <th className="py-2.5 px-3">% Saving</th>
                      <th className="py-2.5 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paymentTickets.map((t) => {
                      const spent = expenseByTicket[t.ticketId.trim().toLowerCase()] || 0;
                      const bal = (Number(t.approvalAmount) || 0) - spent;
                      const pct =
                        Number(t.approvalAmount) > 0
                          ? ((bal / Number(t.approvalAmount)) * 100).toFixed(2)
                          : '0.00';
                      return (
                        <tr key={t.ticketId} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-mono font-bold text-indigo-700">{t.ticketId}</td>
                          <td className="py-2.5 px-3 font-mono">{t.ticketDate}</td>
                          <td className="py-2.5 px-3">
                            <span className="font-semibold text-slate-900">{t.client}</span>
                            <span className="text-slate-500 block text-[11px]">
                              {t.branchName} {t.branchCode ? `(${t.branchCode})` : ''}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-mono font-semibold">{formatINR(t.approvalAmount)}</td>
                          <td className="py-2.5 px-3 font-mono font-semibold text-rose-700">{formatINR(spent)}</td>
                          <td className={`py-2.5 px-3 font-mono font-bold ${bal >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {formatINR(bal)}
                          </td>
                          <td className="py-2.5 px-3 font-mono">{pct}%</td>
                          <td className="py-2.5 px-3">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[11px]">
                              {t.callStatus}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: TICKET MASTER */}
      {activeTab === 'tickets' && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-subtle overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600 border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#1F4E78] text-white font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-3">Ticket ID</th>
                  <th className="py-3 px-3">Ticket Date</th>
                  <th className="py-3 px-3">Client</th>
                  <th className="py-3 px-3">Branch Name &amp; Code</th>
                  <th className="py-3 px-3">Complaint / Work Details</th>
                  <th className="py-3 px-3 text-right">Approval Amt</th>
                  <th className="py-3 px-3 text-right">Actual Expense</th>
                  <th className="py-3 px-3 text-right">Balance / Saving</th>
                  <th className="py-3 px-3 text-right">%</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Client Approval Ref</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTickets.length > 0 ? (
                  filteredTickets.map((t) => {
                    const actualExp = expenseByTicket[t.ticketId.trim().toLowerCase()] || 0;
                    const bal = (Number(t.approvalAmount) || 0) - actualExp;
                    const pct =
                      Number(t.approvalAmount) > 0
                        ? ((bal / Number(t.approvalAmount)) * 100).toFixed(2)
                        : '0.00';
                    return (
                      <tr key={t.ticketId} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-3 font-mono font-bold text-slate-900">{t.ticketId}</td>
                        <td className="py-3 px-3 font-mono">{t.ticketDate}</td>
                        <td className="py-3 px-3 font-semibold text-slate-900">{t.client}</td>
                        <td className="py-3 px-3">
                          <span className="block font-medium text-slate-800">{t.branchName || '—'}</span>
                          <span className="text-[11px] font-mono text-slate-500">
                            Code: {t.branchCode || '—'}
                          </span>
                        </td>
                        <td className="py-3 px-3 max-w-[220px] truncate" title={t.complaintDetails}>
                          {t.complaintDetails || '—'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold text-slate-900">
                          <div>{formatINR(t.approvalAmount)}</div>
                          {(t.addGst || (t.gstAmount || 0) > 0) && (
                            <div className="text-[10px] text-indigo-700 font-normal">
                              + GST {t.gstPercent || 18}% ({formatINR(t.gstAmount || 0)}) ={' '}
                              <span className="font-bold">
                                {formatINR(t.totalWithGst || t.approvalAmount)}
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold text-rose-700">
                          {formatINR(actualExp)}
                        </td>
                        <td
                          className={`py-3 px-3 text-right font-mono font-bold ${
                            bal >= 0 ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {formatINR(bal)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono">{pct}%</td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded text-[11px] font-semibold border ${
                              t.callStatus === 'Done'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {t.callStatus}
                          </span>
                        </td>
                        <td className="py-3 px-3">{t.clientApprovalRef || '—'}</td>
                        <td className="py-3 px-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openNewExpenseModal(t)}
                              className="px-2 py-1 text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded hover:bg-indigo-100 cursor-pointer"
                              title="Log Expense / Payout for this Ticket"
                            >
                              + Expense
                            </button>
                            <button
                              type="button"
                              onClick={() => openNewTicketModal(t)}
                              className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                              title="Edit Ticket"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Delete Ticket ${t.ticketId}?`)) {
                                  deletePaymentTicket(t.ticketId);
                                }
                              }}
                              className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                              title="Delete Ticket"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={12} className="py-12 text-center text-xs text-slate-400">
                      No Ticket Master entries found. Click &ldquo;Add Ticket&rdquo; to log a fillable approval entry.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: EXPENSE REGISTER */}
      {activeTab === 'expenses' && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-subtle overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600 border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#548235] text-white font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-3">Voucher No.</th>
                  <th className="py-3 px-3">Ticket ID</th>
                  <th className="py-3 px-3">Transfer Date</th>
                  <th className="py-3 px-3">Client &amp; Branch</th>
                  <th className="py-3 px-3">Expense Head</th>
                  <th className="py-3 px-3">Description</th>
                  <th className="py-3 px-3">Paid To / Vendor</th>
                  <th className="py-3 px-3 text-right">Amount</th>
                  <th className="py-3 px-3">Mode / Ref</th>
                  <th className="py-3 px-3">Bill / Proof</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Voucher / Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredExpenses.length > 0 ? (
                  filteredExpenses.map((ex) => (
                    <tr key={ex.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-3 font-mono font-bold text-indigo-700">{ex.voucherNo}</td>
                      <td className="py-3 px-3 font-mono font-semibold text-slate-900">{ex.ticketId}</td>
                      <td className="py-3 px-3 font-mono">{ex.fundTransferDate}</td>
                      <td className="py-3 px-3">
                        <span className="font-semibold text-slate-900 block">{ex.client || '—'}</span>
                        <span className="text-[11px] text-slate-500">{ex.branchName || '—'}</span>
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-800">{ex.expenseHead}</td>
                      <td className="py-3 px-3 max-w-[180px] truncate" title={ex.description}>
                        {ex.description || '—'}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900">{ex.paidToVendor || '—'}</td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-rose-700">
                        <div>{formatINR(ex.amount)}</div>
                        {(ex.addGst || (ex.gstAmount || 0) > 0) && (
                          <div className="text-[10px] text-indigo-700 font-normal">
                            + GST {ex.gstPercent || 18}% ({formatINR(ex.gstAmount || 0)}) ={' '}
                            <span className="font-bold">
                              {formatINR(ex.totalWithGst || ex.amount)}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px]">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-semibold">
                          {ex.paymentMode}
                        </span>
                        <span className="block text-slate-500 mt-0.5">{ex.paymentReference || '—'}</span>
                      </td>
                      <td className="py-3 px-3 text-[11px]">
                        {ex.billProofData ? (
                          <a
                            href={ex.billProofData}
                            download={ex.billProofName || 'bill_proof'}
                            className="text-indigo-600 hover:underline font-semibold"
                          >
                            {ex.billProofName || 'View Bill'}
                          </a>
                        ) : (
                          ex.billProofName || '—'
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded text-[11px] font-semibold border ${
                            ex.status === 'Paid'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {ex.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedVoucherId(ex.id);
                              setActiveTab('voucher');
                            }}
                            className="px-2 py-1 bg-slate-900 hover:bg-slate-700 text-white rounded text-[10px] font-semibold cursor-pointer"
                            title="Open Voucher View"
                          >
                            Voucher
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const tMatch = paymentTickets.find(
                                (t) => t.ticketId.trim().toLowerCase() === ex.ticketId.trim().toLowerCase()
                              );
                              const payload = generatePaymentVoucherPDFPayload(ex, tMatch);
                              downloadBase64File(payload.base64, payload.fileName, payload.mimeType);
                              saveOutputToVault({
                                title: `Payment Voucher ${ex.voucherNo} — ${ex.ticketId}`,
                                fileName: payload.fileName,
                                mimeType: payload.mimeType,
                                format: 'PDF',
                                category: 'Voucher',
                                base64: payload.base64,
                                sizeBytes: payload.sizeBytes,
                                quotationNo: ex.ticketId,
                                clientName: ex.client,
                              });
                              showToast('Voucher PDF Downloaded', `Saved ${payload.fileName} to Vault.`, 'success');
                            }}
                            className="p-1 text-slate-600 hover:text-indigo-700 cursor-pointer"
                            title="Download Voucher PDF"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Delete expense entry ${ex.voucherNo}?`)) {
                                deletePaymentExpense(ex.id);
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Delete Expense"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={12} className="py-12 text-center text-xs text-slate-400">
                      No expense disbursements recorded yet. Click &ldquo;Add Expense / Voucher&rdquo; above.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: PAYMENT / EXPENSE VOUCHER ('vocher' sheet replica) */}
      {activeTab === 'voucher' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-[220px]">
              <label className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                Select Voucher:
              </label>
              <select
                value={activeVoucherExpense?.id || ''}
                onChange={(e) => setSelectedVoucherId(e.target.value)}
                className="flex-1 max-w-md px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-800"
              >
                {paymentExpenses.length === 0 ? (
                  <option value="">No vouchers created yet</option>
                ) : (
                  paymentExpenses.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.voucherNo} — {ex.ticketId} — {ex.paidToVendor || ex.expenseHead} ({formatINR(ex.amount)})
                    </option>
                  ))
                )}
              </select>
            </div>

            {activeVoucherExpense && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const payload = generatePaymentVoucherPDFPayload(
                      activeVoucherExpense,
                      activeVoucherTicket
                    );
                    downloadBase64File(payload.base64, payload.fileName, payload.mimeType);
                    saveOutputToVault({
                      title: `Payment Voucher ${activeVoucherExpense.voucherNo}`,
                      fileName: payload.fileName,
                      mimeType: payload.mimeType,
                      format: 'PDF',
                      category: 'Voucher',
                      base64: payload.base64,
                      sizeBytes: payload.sizeBytes,
                      quotationNo: activeVoucherExpense.ticketId,
                      clientName: activeVoucherExpense.client,
                    });
                    showToast('Voucher PDF Downloaded', `Saved ${payload.fileName}.`, 'success');
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Download Voucher PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const payload = generatePaymentVoucherPDFPayload(
                      activeVoucherExpense,
                      activeVoucherTicket
                    );
                    const saved = saveOutputToVault({
                      title: `Payment Voucher ${activeVoucherExpense.voucherNo}`,
                      fileName: payload.fileName,
                      mimeType: payload.mimeType,
                      format: 'PDF',
                      category: 'Voucher',
                      base64: payload.base64,
                      sizeBytes: payload.sizeBytes,
                      quotationNo: activeVoucherExpense.ticketId,
                      clientName: activeVoucherExpense.client,
                    });
                    setEmailInitialIds([saved.id]);
                    setEmailModalOpen(true);
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email Voucher</span>
                </button>
              </div>
            )}
          </div>

          {activeVoucherExpense ? (
            <div className="bg-white rounded-2xl border border-slate-300 shadow-lg max-w-4xl mx-auto p-6 sm:p-8 text-slate-900">
              {/* Single Top-Left Logo Only */}
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
                <img
                  src={RW_MARK_DATA_URI}
                  alt="Renoworld Enterprises"
                  className="w-16 h-auto object-contain shrink-0"
                />
                <div className="text-center flex-1 pr-12">
                  <h2 className="text-xl font-black tracking-tight">
                    <span className="text-[#FF5C6D]">RENOWORLD </span>
                    <span className="text-[#3E91AF]">ENTERPRISES</span>
                  </h2>
                  <p className="text-sm font-extrabold uppercase tracking-wider text-slate-900 mt-1">
                    PAYMENT / EXPENSE VOUCHER
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 border border-slate-300 text-xs mt-5">
                <div className="p-2.5 border-b sm:border-r border-slate-300 flex justify-between">
                  <span className="font-bold text-slate-600">Voucher No.</span>
                  <span className="font-mono font-bold text-indigo-800">{activeVoucherExpense.voucherNo}</span>
                </div>
                <div className="p-2.5 border-b border-slate-300 flex justify-between">
                  <span className="font-bold text-slate-600">Voucher Date</span>
                  <span className="font-mono font-semibold">{activeVoucherExpense.fundTransferDate}</span>
                </div>
                <div className="p-2.5 border-b sm:border-r border-slate-300 flex justify-between">
                  <span className="font-bold text-slate-600">Ticket ID</span>
                  <span className="font-mono font-semibold">{activeVoucherExpense.ticketId}</span>
                </div>
                <div className="p-2.5 border-b border-slate-300 flex justify-between">
                  <span className="font-bold text-slate-600">Client</span>
                  <span className="font-semibold">{activeVoucherExpense.client || '—'}</span>
                </div>
                <div className="p-2.5 border-b sm:border-r border-slate-300 flex justify-between">
                  <span className="font-bold text-slate-600">Branch Name</span>
                  <span>{activeVoucherExpense.branchName || '—'}</span>
                </div>
                <div className="p-2.5 border-b border-slate-300 flex justify-between">
                  <span className="font-bold text-slate-600">Branch Code</span>
                  <span className="font-mono">{activeVoucherExpense.branchCode || activeVoucherTicket?.branchCode || '—'}</span>
                </div>
                <div className="p-2.5 border-b sm:border-r border-slate-300 flex justify-between">
                  <span className="font-bold text-slate-600">Expense Head</span>
                  <span>{activeVoucherExpense.expenseHead}</span>
                </div>
                <div className="p-2.5 border-b border-slate-300 flex justify-between">
                  <span className="font-bold text-slate-600">Paid To / Vendor</span>
                  <span className="font-semibold">{activeVoucherExpense.paidToVendor || '—'}</span>
                </div>
                <div className="p-2.5 border-b sm:border-r border-slate-300 flex justify-between">
                  <span className="font-bold text-slate-600">Description</span>
                  <span>{activeVoucherExpense.description || '—'}</span>
                </div>
                <div className="p-2.5 border-b border-slate-300 flex justify-between">
                  <span className="font-bold text-slate-600">Payment Mode</span>
                  <span>{activeVoucherExpense.paymentMode}</span>
                </div>
                <div className="p-2.5 sm:border-r border-slate-300 flex justify-between">
                  <span className="font-bold text-slate-600">Payment Reference</span>
                  <span className="font-mono">{activeVoucherExpense.paymentReference || '—'}</span>
                </div>
                <div className="p-2.5 flex justify-between">
                  <span className="font-bold text-slate-600">
                    {activeVoucherExpense.addGst || (activeVoucherExpense.gstAmount || 0) > 0
                      ? 'Total With GST'
                      : 'Amount'}
                  </span>
                  <span className="font-mono font-bold text-slate-900">
                    {formatINR(
                      activeVoucherExpense.addGst || (activeVoucherExpense.gstAmount || 0) > 0
                        ? activeVoucherExpense.totalWithGst ||
                            activeVoucherExpense.amount + (activeVoucherExpense.gstAmount || 0)
                        : activeVoucherExpense.amount
                    )}
                  </span>
                </div>
              </div>

              {(() => {
                const vHasGst =
                  Boolean(activeVoucherExpense.addGst) ||
                  (Number(activeVoucherExpense.gstAmount) || 0) > 0;
                const vBase = Number(activeVoucherExpense.amount) || 0;
                const vGstPct = vHasGst ? Number(activeVoucherExpense.gstPercent) || 18 : 0;
                const vGstAmt = vHasGst
                  ? Number(activeVoucherExpense.gstAmount) ||
                    Math.round(vBase * (vGstPct / 100) * 100) / 100
                  : 0;
                const vTotal =
                  Number(activeVoucherExpense.totalWithGst) ||
                  Math.round((vBase + vGstAmt) * 100) / 100;

                return (
                  <>
                    <table className="w-full border border-slate-300 text-xs mt-5 border-collapse">
                      <thead>
                        <tr className="bg-[#1F4E78] text-white">
                          <th className="p-2.5 text-left border border-slate-300">
                            Particular (Technician / Vendor / Material / Travel)
                          </th>
                          <th className="p-2.5 text-right border border-slate-300 w-40">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="p-2.5 border border-slate-300">
                            {activeVoucherExpense.description || activeVoucherExpense.expenseHead}
                          </td>
                          <td className="p-2.5 border border-slate-300 text-right font-mono font-semibold">
                            {formatINR(vBase)}
                          </td>
                        </tr>
                        {vHasGst && (
                          <tr>
                            <td className="p-2.5 border border-slate-300 text-indigo-800 font-semibold">
                              Add: GST ({vGstPct}%)
                            </td>
                            <td className="p-2.5 border border-slate-300 text-right font-mono font-semibold text-indigo-800">
                              {formatINR(vGstAmt)}
                            </td>
                          </tr>
                        )}
                        <tr className="bg-slate-50 font-extrabold">
                          <td className="p-2.5 border border-slate-300">
                            {vHasGst ? 'TOTAL EXPENSE (WITH GST)' : 'TOTAL EXPENSE'}
                          </td>
                          <td className="p-2.5 border border-slate-300 text-right font-mono">
                            {formatINR(vTotal)}
                          </td>
                        </tr>
                      </tbody>
                    </table>

                    <p className="mt-4 text-xs font-bold text-slate-900">
                      Amount in Words:- {amountToWordsSimple(vTotal)}
                    </p>
                  </>
                );
              })()}

              <div className="mt-10 grid grid-cols-2 gap-8 text-xs text-slate-700">
                <div>
                  <p className="font-semibold">
                    Prepared By / Paid By: {activeVoucherExpense.preparedBy || activeVoucherExpense.paidBy || 'Renoworld'}
                  </p>
                  <p className="mt-8 border-t border-slate-400 pt-1 w-56">Signature</p>
                </div>
                <div className="text-right flex flex-col items-end">
                  <p className="font-semibold">
                    Approved By: {activeVoucherExpense.approvedBy || 'Renoworld Enterprises'}
                  </p>
                  <p className="mt-8 border-t border-slate-400 pt-1 w-56 text-center">Signature</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-400">
              No expense vouchers created yet. Click &ldquo;Add Expense / Voucher&rdquo; above to generate an official Payment Voucher.
            </div>
          )}
        </div>
      )}

      {/* Email Output Modal */}
      <EmailOutputModal
        isOpen={emailModalOpen}
        onClose={() => setEmailModalOpen(false)}
        initialSelectedIds={emailInitialIds}
      />

      {/* Add / Edit Ticket Master Modal */}
      {ticketModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div
            onClick={() => setTicketModalOpen(false)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
          />
          <div className="flex min-h-full items-center justify-center p-4">
            <div className="relative w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-2xl p-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <h3 className="text-base font-bold text-slate-900">
                  {editingTicketId ? `Edit Ticket (${editingTicketId})` : 'Add Payment Distribution Ticket'}
                </h3>
                <button
                  type="button"
                  onClick={() => setTicketModalOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveTicket} className="space-y-4">
                {jobs.length > 0 && (
                  <div className="p-3 rounded-xl bg-indigo-50/50 border border-indigo-200 space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <label className="block text-[11px] font-bold text-indigo-950">
                        Select Quotation / Master ID (Auto-Fetches Quotation Amount &amp; Details)
                      </label>
                      <span className="text-[10px] text-indigo-700">
                        Or type a Quotation No. below
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input
                        type="text"
                        value={tQuoteSearch}
                        onChange={(e) => setTQuoteSearch(e.target.value)}
                        placeholder="Search quote no., client, branch..."
                        className="sm:col-span-5 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"
                      />
                      <select
                        onChange={(e) => {
                          const j = jobs.find((item) => item.masterId === e.target.value);
                          if (j) applyJobToTicketForm(j);
                        }}
                        defaultValue=""
                        className="sm:col-span-7 w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900"
                      >
                        <option value="">-- Pick CRM Quotation / Job ({filteredQuotationJobs.length}) --</option>
                        {filteredQuotationJobs.map((j) => {
                          const qGst = getJobGstSummary(j);
                          const displayAmt =
                            qGst.gstAmount > 0 ? qGst.totalWithGst : qGst.basicAmount;
                          return (
                            <option key={j.masterId} value={j.masterId}>
                              {j.quotationNo || j.masterId} ({j.masterId}) — {j.customerName} ({j.branchName}) — {formatINR(displayAmt)}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                    {tMatchedQuoteInfo && (
                      <p className="text-[11px] font-semibold text-indigo-800 bg-white/80 px-2.5 py-1 rounded border border-indigo-200">
                        {tMatchedQuoteInfo}
                      </p>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Ticket ID / Quotation No. <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      list="pd-ticket-quote-lookup"
                      value={tId}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTId(val);
                        const match = findMatchingJobByQuoteOrMaster(val);
                        if (match) {
                          applyJobToTicketForm(match, val);
                        }
                      }}
                      placeholder="e.g. RW-2026-001 or RW/QTN/..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900"
                      required
                    />
                    <datalist id="pd-ticket-quote-lookup">
                      {jobs.map((j) => (
                        <option key={j.masterId} value={j.quotationNo || j.masterId}>
                          {j.masterId} — {j.customerName}
                        </option>
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Ticket Date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={tDate}
                      onChange={(e) => setTDate(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono text-slate-900"
                      required
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-slate-700">
                        Approval Amount (₹) <span className="text-rose-500">*</span>
                      </label>
                      <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={tAddGst}
                          onChange={(e) => {
                            setTAddGst(e.target.checked);
                            if (e.target.checked && (!tGstPercent || Number(tGstPercent) === 0)) {
                              setTGstPercent('18');
                            }
                          }}
                          className="rounded border-slate-300 text-indigo-600"
                        />
                        <span>Add GST</span>
                      </label>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={tApprovalAmount}
                        onChange={(e) => setTApprovalAmount(e.target.value)}
                        placeholder="Auto-fetched or manual"
                        className="flex-1 min-w-0 px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900"
                        required
                      />
                      {tAddGst && (
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="any"
                          value={tGstPercent}
                          onChange={(e) => setTGstPercent(e.target.value)}
                          placeholder="18%"
                          title="GST Percentage (%)"
                          className="w-16 px-2 py-2 border border-indigo-200 bg-indigo-50/40 rounded-lg text-xs font-mono font-bold text-indigo-900"
                        />
                      )}
                    </div>
                    {tAddGst && ticketBaseAmtNum > 0 && (
                      <div className="mt-1 px-2 py-1 rounded bg-indigo-50 border border-indigo-200 text-[10px] font-mono text-indigo-900 flex justify-between">
                        <span>+GST ({ticketGstPctNum}%): {formatINR(ticketGstAmtNum)}</span>
                        <span className="font-bold">Total: {formatINR(ticketTotalWithGstNum)}</span>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Client <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={tClient}
                      onChange={(e) => setTClient(e.target.value)}
                      placeholder="e.g. Bluspring / CSB"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Branch Name
                    </label>
                    <input
                      type="text"
                      value={tBranchName}
                      onChange={(e) => setTBranchName(e.target.value)}
                      placeholder="e.g. Greater Kailash"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Branch Code (Editable)
                    </label>
                    <input
                      type="text"
                      value={tBranchCode}
                      onChange={(e) => setTBranchCode(e.target.value)}
                      placeholder="Enter Branch Code"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono text-slate-900"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Branch Address
                    </label>
                    <input
                      type="text"
                      value={tBranchAddress}
                      onChange={(e) => setTBranchAddress(e.target.value)}
                      placeholder="Full site address"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Complaint / Work Details
                    </label>
                    <input
                      type="text"
                      value={tComplaint}
                      onChange={(e) => setTComplaint(e.target.value)}
                      placeholder="Work summary"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Call Status
                    </label>
                    <select
                      value={tCallStatus}
                      onChange={(e) => setTCallStatus(e.target.value as PaymentDistTicket['callStatus'])}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                    >
                      {CALL_STATUSES.map((cs) => (
                        <option key={cs} value={cs}>
                          {cs}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Client Approval Ref
                    </label>
                    <input
                      type="text"
                      value={tClientApprovalRef}
                      onChange={(e) => setTClientApprovalRef(e.target.value)}
                      placeholder="e.g. Mr. Aditya"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Remarks
                    </label>
                    <input
                      type="text"
                      value={tRemarks}
                      onChange={(e) => setTRemarks(e.target.value)}
                      placeholder="Approval / WCR remarks"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setTicketModalOpen(false)}
                    className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 px-5 py-2 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{editingTicketId ? 'Save Changes' : 'Save Ticket'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Add Expense & Voucher Modal */}
      {expenseModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div
            onClick={() => setExpenseModalOpen(false)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
          />
          <div className="flex min-h-full items-center justify-center p-4">
            <div className="relative w-full max-w-3xl bg-white rounded-2xl border border-slate-200 shadow-2xl p-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <h3 className="text-base font-bold text-slate-900">
                  Record Fund Transfer / Expense Distribution &amp; Voucher
                </h3>
                <button
                  type="button"
                  onClick={() => setExpenseModalOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveExpense} className="space-y-4">
                {(() => {
                  const cleanKey = eTicketId.trim().toLowerCase();
                  const linkedTicket = paymentTickets.find(
                    (t) => t.ticketId.trim().toLowerCase() === cleanKey
                  );
                  const linkedJob = findMatchingJobByQuoteOrMaster(eTicketId);
                  const linkedApproved = linkedTicket
                    ? Number(linkedTicket.approvalAmount) || 0
                    : linkedJob
                    ? getJobGstSummary(linkedJob).totalWithGst || Number(linkedJob.approvedAmount) || 0
                    : 0;
                  const alreadyDisbursed = cleanKey ? expenseByTicket[cleanKey] || 0 : 0;
                  const remainingBal = Math.max(0, Math.round((linkedApproved - alreadyDisbursed) * 100) / 100);
                  const expBaseNum = Math.max(0, Number(eAmount) || 0);
                  const expGstPctNum = eAddGst ? Math.max(0, Number(eGstPercent) || 0) : 0;
                  const expGstAmtNum = eAddGst
                    ? Math.round(expBaseNum * (expGstPctNum / 100) * 100) / 100
                    : 0;
                  const expTotalWithGstNum = Math.round((expBaseNum + expGstAmtNum) * 100) / 100;

                  return (
                    <>
                      {(linkedTicket || linkedJob) && (
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-bold text-slate-900">
                              Linked {linkedTicket ? 'Ticket' : 'Quotation'}: {eTicketId}
                            </span>
                            <span className="block text-[11px] text-slate-500">
                              Approved / Quoted: <strong className="font-mono text-slate-800">{formatINR(linkedApproved)}</strong>
                              {' • '}Disbursed: <strong className="font-mono text-rose-700">{formatINR(alreadyDisbursed)}</strong>
                              {' • '}Balance: <strong className="font-mono text-emerald-700">{formatINR(remainingBal)}</strong>
                            </span>
                          </div>
                          {remainingBal > 0 && (
                            <button
                              type="button"
                              onClick={() => setEAmount(String(remainingBal))}
                              className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-[11px] font-semibold cursor-pointer"
                            >
                              Fill Remaining ({formatINR(remainingBal)})
                            </button>
                          )}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Ticket ID / Quotation No. <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            list="pd-ticket-list"
                            value={eTicketId}
                            onChange={(e) => {
                              const val = e.target.value;
                              setETicketId(val);
                              const tMatch = paymentTickets.find(
                                (t) => t.ticketId.trim().toLowerCase() === val.trim().toLowerCase()
                              );
                              if (tMatch) {
                                setEClient(tMatch.client);
                                setEBranchName(tMatch.branchName);
                                if (tMatch.branchCode) setEBranchCode(tMatch.branchCode);
                                if (tMatch.complaintDetails) setEDescription(tMatch.complaintDetails);
                              } else {
                                const jMatch = findMatchingJobByQuoteOrMaster(val);
                                if (jMatch) {
                                  setEClient(jMatch.bankCompanyName || jMatch.customerName || '');
                                  setEBranchName(jMatch.branchName || '');
                                  if (jMatch.branchCode) setEBranchCode(jMatch.branchCode);
                                  setEDescription(jMatch.workDescriptionSummary || jMatch.requirement || '');
                                }
                              }
                            }}
                            placeholder="Ticket ID or Quotation No."
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900"
                            required
                          />
                          <datalist id="pd-ticket-list">
                            {paymentTickets.map((t) => (
                              <option key={`t-${t.ticketId}`} value={t.ticketId}>
                                {t.client} ({formatINR(t.approvalAmount)})
                              </option>
                            ))}
                            {jobs.map((j) => (
                              <option key={`j-${j.masterId}`} value={j.quotationNo || j.masterId}>
                                Quote: {j.customerName} ({formatINR(getJobGstSummary(j).totalWithGst)})
                              </option>
                            ))}
                          </datalist>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Fund Transfer Date <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="date"
                            value={eDate}
                            onChange={(e) => setEDate(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono text-slate-900"
                            required
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="block text-xs font-semibold text-slate-700">
                              Amount (₹) <span className="text-rose-500">*</span>
                            </label>
                            <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={eAddGst}
                                onChange={(e) => {
                                  setEAddGst(e.target.checked);
                                  if (e.target.checked && (!eGstPercent || Number(eGstPercent) === 0)) {
                                    setEGstPercent('18');
                                  }
                                }}
                                className="rounded border-slate-300 text-indigo-600"
                              />
                              <span>Add GST</span>
                            </label>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min="1"
                              step="any"
                              value={eAmount}
                              onChange={(e) => setEAmount(e.target.value)}
                              placeholder="Enter amount manually"
                              className="flex-1 min-w-0 px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900"
                              required
                            />
                            {eAddGst && (
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="any"
                                value={eGstPercent}
                                onChange={(e) => setEGstPercent(e.target.value)}
                                placeholder="18%"
                                title="GST Percentage (%)"
                                className="w-16 px-2 py-2 border border-indigo-200 bg-indigo-50/40 rounded-lg text-xs font-mono font-bold text-indigo-900"
                              />
                            )}
                          </div>
                          {eAddGst && expBaseNum > 0 && (
                            <div className="mt-1 px-2 py-1 rounded bg-indigo-50 border border-indigo-200 text-[10px] font-mono text-indigo-900 flex justify-between">
                              <span>+GST ({expGstPctNum}%): {formatINR(expGstAmtNum)}</span>
                              <span className="font-bold">Total: {formatINR(expTotalWithGstNum)}</span>
                            </div>
                          )}
                        </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Client</label>
                    <input
                      type="text"
                      value={eClient}
                      onChange={(e) => setEClient(e.target.value)}
                      placeholder="Client name"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Branch Name</label>
                    <input
                      type="text"
                      value={eBranchName}
                      onChange={(e) => setEBranchName(e.target.value)}
                      placeholder="Branch name"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Branch Code (Editable)
                    </label>
                    <input
                      type="text"
                      value={eBranchCode}
                      onChange={(e) => setEBranchCode(e.target.value)}
                      placeholder="Enter Branch Code"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Expense Head</label>
                    <select
                      value={eHead}
                      onChange={(e) => setEHead(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                    >
                      {EXPENSE_HEADS.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Paid To / Vendor <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={ePaidTo}
                      onChange={(e) => setEPaidTo(e.target.value)}
                      placeholder="Technician / Vendor Name"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Mode</label>
                    <select
                      value={eMode}
                      onChange={(e) => setEMode(e.target.value as PaymentMode | 'Cash')}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                    >
                      {[...PAYMENT_MODES, 'Cash'].map((pm) => (
                        <option key={pm} value={pm}>
                          {pm}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                    <input
                      type="text"
                      value={eDescription}
                      onChange={(e) => setEDescription(e.target.value)}
                      placeholder="Material / labour / advance payment details"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Payment Reference / UTR
                    </label>
                    <input
                      type="text"
                      value={eRef}
                      onChange={(e) => setERef(e.target.value)}
                      placeholder="Ref / UTR No."
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Voucher No.</label>
                    <input
                      type="text"
                      value={eVoucherNo}
                      onChange={(e) => setEVoucherNo(e.target.value)}
                      placeholder="RW-0001"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                    <select
                      value={eStatus}
                      onChange={(e) => setEStatus(e.target.value as 'Paid' | 'Pending')}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                    >
                      <option value="Paid">Paid</option>
                      <option value="Pending">Pending</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Paid By</label>
                    <input
                      type="text"
                      value={ePaidBy}
                      onChange={(e) => setEPaidBy(e.target.value)}
                      placeholder="Renoworld"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Prepared By (Voucher)
                    </label>
                    <input
                      type="text"
                      value={ePreparedBy}
                      onChange={(e) => setEPreparedBy(e.target.value)}
                      placeholder="Prepared by name"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Approved By (Voucher)
                    </label>
                    <input
                      type="text"
                      value={eApprovedBy}
                      onChange={(e) => setEApprovedBy(e.target.value)}
                      placeholder="Approved by name"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Bill / Proof (Optional Ref or Upload)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={eBillProofName}
                        onChange={(e) => setEBillProofName(e.target.value)}
                        placeholder="Bill no. or file"
                        className="flex-1 min-w-0 px-2.5 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                      />
                      <label className="px-2.5 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-700 cursor-pointer flex items-center gap-1 shrink-0">
                        <Upload className="w-3 h-3" />
                        <span>File</span>
                        <input
                          type="file"
                          accept="application/pdf,image/*"
                          onChange={handleBillFileUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Remarks</label>
                    <input
                      type="text"
                      value={eRemarks}
                      onChange={(e) => setERemarks(e.target.value)}
                      placeholder="Additional remarks"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900"
                    />
                  </div>
                      </div>
                    </>
                  );
                })()}

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setExpenseModalOpen(false)}
                    className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 px-5 py-2 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save Expense &amp; Generate Voucher</span>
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
