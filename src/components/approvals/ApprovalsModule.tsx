import React, { useState } from 'react';
import {
  CheckCircle2,
  Plus,
  Search,
  FileCheck2,
  Clock,
  ExternalLink,
  Edit2,
  X,
  ShieldCheck,
  Check,
  Lock,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import {
  JobRecord,
  APPROVAL_STATUSES,
  PO_STATUSES,
  VERBAL_MAIL_STATUSES,
  ApprovalStatus,
  PoStatus,
  VerbalMailStatus,
} from '../../types';
import { formatINR } from '../../utils/formatters';

interface ApprovalsModuleProps {
  onSelectJob: (job: JobRecord) => void;
  canManageApprovalsPo?: boolean;
}

export const ApprovalsModule: React.FC<ApprovalsModuleProps> = ({
  onSelectJob,
  canManageApprovalsPo = true,
}) => {
  const { jobs, saveApprovalPo, generateNextPoNo } = useData();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [approvalFilter, setApprovalFilter] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedMasterId, setSelectedMasterId] = useState('');

  // Form State
  const [approvalStatus, setApprovalStatus] = useState<ApprovalStatus>('Approved');
  const [verbalApprovalStatus, setVerbalApprovalStatus] = useState<VerbalMailStatus>('Done');
  const [mailApprovalStatus, setMailApprovalStatus] = useState<VerbalMailStatus>('Done');
  const [approvedAmount, setApprovedAmount] = useState<number>(0);
  const [approvalDate, setApprovalDate] = useState('');
  const [poNo, setPoNo] = useState('');
  const [poDate, setPoDate] = useState('');
  const [poAmount, setPoAmount] = useState<number>(0);
  const [poStatus, setPoStatus] = useState<PoStatus>('Received');
  const [remarks, setRemarks] = useState('');

  const totalApprovedValue = jobs.reduce((sum, j) => sum + (j.approvedAmount || 0), 0);
  const totalPoValue = jobs.reduce((sum, j) => sum + (j.poAmount || 0), 0);
  const posReceivedCount = jobs.filter((j) => j.poStatus === 'Received' || Boolean(j.poNo)).length;
  const approvalsPendingCount = jobs.filter((j) => j.approvalStatus === 'Pending' || j.currentStatus === 'Approval Pending').length;

  const handleOpenModal = (targetJob?: JobRecord) => {
    const jobToApprove = targetJob || (jobs.length > 0 ? jobs[0] : null);
    const nextAutoPo = generateNextPoNo();
    if (jobToApprove) {
      setSelectedMasterId(jobToApprove.masterId);
      setApprovalStatus(jobToApprove.approvalStatus || 'Approved');
      setVerbalApprovalStatus(jobToApprove.verbalApprovalStatus || 'Done');
      setMailApprovalStatus(jobToApprove.mailApprovalStatus || 'Done');
      setApprovedAmount(jobToApprove.approvedAmount || jobToApprove.quotationAmount || 0);
      setApprovalDate(jobToApprove.approvalDate || '');
      setPoNo(jobToApprove.poNo || nextAutoPo);
      setPoDate(jobToApprove.poDate || '');
      setPoAmount(jobToApprove.poAmount || jobToApprove.approvedAmount || jobToApprove.quotationAmount || 0);
      setPoStatus(jobToApprove.poStatus || 'Received');
      setRemarks(jobToApprove.remarks || '');
    } else {
      setSelectedMasterId('');
      setApprovalStatus('Approved');
      setApprovedAmount(0);
      setApprovalDate('');
      setPoNo(nextAutoPo);
      setPoDate('');
      setPoAmount(0);
      setPoStatus('Received');
      setRemarks('');
    }
    setIsModalOpen(true);
  };

  const handleMasterIdSelect = (mId: string) => {
    setSelectedMasterId(mId);
    const matched = jobs.find((j) => j.masterId === mId);
    if (matched) {
      if (matched.approvalStatus) setApprovalStatus(matched.approvalStatus);
      if (matched.approvedAmount) {
        setApprovedAmount(matched.approvedAmount);
      } else if (matched.quotationAmount) {
        setApprovedAmount(matched.quotationAmount);
      }
      setApprovalDate(matched.approvalDate || '');
      setPoDate(matched.poDate || '');
      if (matched.poNo) setPoNo(matched.poNo);
      if (matched.poAmount) {
        setPoAmount(matched.poAmount);
      } else if (matched.approvedAmount) {
        setPoAmount(matched.approvedAmount);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMasterId) {
      showToast('Master ID Required', 'Please select a Master ID for this approval / PO.', 'error');
      return;
    }

    if (!approvalDate.trim()) {
      showToast(
        'Approval Date Required',
        'Please enter the mandatory Approval Sanction Date before proceeding.',
        'error'
      );
      return;
    }

    if ((poStatus === 'Received' || poNo.trim().length > 0) && !poDate.trim()) {
      showToast(
        'PO Issue Date Required',
        'Please enter the mandatory PO Issue Date before proceeding.',
        'error'
      );
      return;
    }

    saveApprovalPo({
      masterId: selectedMasterId,
      approvalStatus,
      verbalApprovalStatus,
      mailApprovalStatus,
      approvedAmount: Number(approvedAmount) || 0,
      approvalDate,
      poNo,
      poDate,
      poAmount: Number(poAmount) || 0,
      poStatus,
      remarks,
    });

    showToast(
      'Approval & PO Synchronized',
      `Job ${selectedMasterId} updated. Status advanced to ${approvalStatus === 'Approved' && poNo ? 'PO Received' : 'Approved'}.`,
      'success'
    );

    setIsModalOpen(false);
  };

  const filteredJobs = jobs.filter((j) => {
    const matchesQuery =
      searchQuery.trim() === '' ||
      j.masterId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (j.poNo && j.poNo.toLowerCase().includes(searchQuery.toLowerCase())) ||
      j.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      j.branchName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      approvalFilter === 'ALL' || (j.approvalStatus || 'Pending') === approvalFilter;

    return matchesQuery && matchesStatus;
  });

  const activeSelectedJob = jobs.find((j) => j.masterId === selectedMasterId);

  return (
    <div className="space-y-6">
      {/* Top Banner & Primary Action */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Approvals &amp; Client Purchase Orders (POs)
            </h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold border border-slate-200">
              Sheet 5: Approvals &amp; POs
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Record corporate approvals, log official Client PO Numbers and auto-advance Master Register jobs to 'Approved' or 'PO Received'.
          </p>
        </div>

        {canManageApprovalsPo ? (
          <button
            onClick={() => handleOpenModal()}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Record Approval / PO</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 text-slate-500 rounded-lg text-xs font-medium border border-slate-200">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            <span>Approvals Restricted (RBAC)</span>
          </div>
        )}
      </div>

      {/* KPI Chips */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">Approved Value</span>
            <CheckCircle2 className="w-4 h-4 text-sky-500" />
          </div>
          <p className="font-mono text-xl sm:text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatINR(totalApprovedValue)}
          </p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Total sanctioned spend</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">Total PO Commitment</span>
            <FileCheck2 className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="font-mono text-xl sm:text-2xl font-bold text-indigo-700 mt-2 tabular-nums">
            {formatINR(totalPoValue)}
          </p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Official client work orders</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">Official POs In Hand</span>
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="font-mono text-xl sm:text-2xl font-bold text-emerald-700 mt-2 tabular-nums">
            {posReceivedCount} POs
          </p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Ready for field deployment</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">Pending Sanction</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="font-mono text-xl sm:text-2xl font-bold text-amber-700 mt-2 tabular-nums">
            {approvalsPendingCount} Jobs
          </p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Awaiting finance approval</span>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by PO No, Master ID, Client, Branch..."
            className="w-full pl-9 pr-4 py-2 bg-white border border-[#E2E8F0] rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 shadow-2xs font-mono"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-medium">Approval Status:</span>
          <select
            value={approvalFilter}
            onChange={(e) => setApprovalFilter(e.target.value)}
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900"
          >
            <option value="ALL">All Approval Statuses</option>
            {APPROVAL_STATUSES.map((as) => (
              <option key={as} value={as}>
                {as}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Approvals & PO Table */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-subtle overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600 border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4">Master ID</th>
                <th className="py-3.5 px-4">Corporate Client</th>
                <th className="py-3.5 px-4">Branch Location</th>
                <th className="py-3.5 px-4">Approval Status</th>
                <th className="py-3.5 px-4">Verbal / Mail Approval</th>
                <th className="py-3.5 px-4">Approved Amount</th>
                <th className="py-3.5 px-4">PO Number</th>
                <th className="py-3.5 px-4">PO Date</th>
                <th className="py-3.5 px-4">PO Amount</th>
                <th className="py-3.5 px-4">PO Status</th>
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
                      <span>{j.masterId}</span>
                      <ExternalLink className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition" />
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      {j.customerName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {j.branchName}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${
                          j.approvalStatus === 'Approved'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : j.approvalStatus === 'Rejected'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {j.approvalStatus || 'Pending'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px]">
                      <div className="flex items-center gap-1">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200">
                          V: {j.verbalApprovalStatus || 'Pending'}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200">
                          M: {j.mailApprovalStatus || 'Pending'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 tabular-nums">
                      {formatINR(j.approvedAmount || 0)}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-medium text-slate-800">
                      {j.poNo || '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      {j.poDate || '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 tabular-nums">
                      {j.poAmount ? formatINR(j.poAmount) : '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${
                          j.poStatus === 'Received' || Boolean(j.poNo)
                            ? 'bg-teal-50 text-teal-700 border-teal-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {j.poStatus || (j.poNo ? 'Received' : 'Pending')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {canManageApprovalsPo ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenModal(j);
                          }}
                          className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-md transition"
                          title="Record Approval / PO"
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
                  <td colSpan={10} className="py-14 text-center text-xs text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <p className="text-sm font-semibold text-slate-700">No approvals or POs recorded yet</p>
                      <p className="text-xs text-slate-400">Click &quot;Record Approval / PO&quot; above to log client authorizations.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Approval & PO Modal */}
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
                    Record Client Approval &amp; PO (Sheet 5)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Advances job status to 'Approved' or 'PO Received' in Master Register.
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
                    Select Target Master ID <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={selectedMasterId}
                    onChange={(e) => handleMasterIdSelect(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    required
                  >
                    {jobs.map((j) => (
                      <option key={j.masterId} value={j.masterId}>
                        {j.masterId} — {j.customerName} ({j.branchName})
                      </option>
                    ))}
                  </select>

                  {activeSelectedJob && (
                    <div className="mt-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-slate-800">{activeSelectedJob.customerName}</span>
                        <span className="block text-slate-500">{activeSelectedJob.serviceType}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 uppercase block">Quoted Value</span>
                        <span className="font-mono font-bold text-slate-900">
                          {formatINR(activeSelectedJob.quotationAmount || 0)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Approval Status <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={approvalStatus}
                      onChange={(e) => setApprovalStatus(e.target.value as ApprovalStatus)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    >
                      {APPROVAL_STATUSES.map((as) => (
                        <option key={as} value={as}>
                          {as}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Quote Verbal Approval Status
                    </label>
                    <select
                      value={verbalApprovalStatus}
                      onChange={(e) => setVerbalApprovalStatus(e.target.value as VerbalMailStatus)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
                    >
                      {VERBAL_MAIL_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Mail Approval Status
                    </label>
                    <select
                      value={mailApprovalStatus}
                      onChange={(e) => setMailApprovalStatus(e.target.value as VerbalMailStatus)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
                    >
                      {VERBAL_MAIL_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Approved Amount (INR ₹) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={approvedAmount || ''}
                      onChange={(e) => setApprovedAmount(Number(e.target.value))}
                      placeholder="e.g. 450000"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Approval Sanction Date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={approvalDate}
                      onChange={(e) => setApprovalDate(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Client PO Status
                    </label>
                    <select
                      value={poStatus}
                      onChange={(e) => setPoStatus(e.target.value as PoStatus)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    >
                      {PO_STATUSES.map((ps) => (
                        <option key={ps} value={ps}>
                          {ps}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Official Client PO Number
                    </label>
                    <input
                      type="text"
                      value={poNo}
                      onChange={(e) => setPoNo(e.target.value)}
                      placeholder="e.g. PO-33421"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      PO Value (INR ₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={poAmount || ''}
                      onChange={(e) => setPoAmount(Number(e.target.value))}
                      placeholder="e.g. 450000"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      PO Issue Date {(poStatus === 'Received' || poNo.trim().length > 0) && <span className="text-rose-500">*</span>}
                    </label>
                    <input
                      type="date"
                      value={poDate}
                      onChange={(e) => setPoDate(e.target.value)}
                      required={poStatus === 'Received' || poNo.trim().length > 0}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      PO Notes &amp; Clauses
                    </label>
                    <input
                      type="text"
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="e.g. 30 days credit period from invoice submission"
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
                    <Check className="w-3.5 h-3.5" />
                    <span>Authorize &amp; Advance Status</span>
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
