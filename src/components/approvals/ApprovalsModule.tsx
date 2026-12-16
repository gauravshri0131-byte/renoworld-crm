import React, { useState } from 'react';
import {
  CheckCircle2,
  Plus,
  Search,
  FileCheck2,
  Clock,
  ExternalLink,
  Edit2,
  Trash2,
  X,
  ShieldCheck,
  Check,
  Lock,
  History,
  XCircle,
  AlertCircle,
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
import { getJobGstSummary } from '../../data/mockData';

interface ApprovalsModuleProps {
  onSelectJob: (job: JobRecord) => void;
  canManageApprovalsPo?: boolean;
}

export const ApprovalsModule: React.FC<ApprovalsModuleProps> = ({
  onSelectJob,
  canManageApprovalsPo = true,
}) => {
  const { jobs, saveApprovalPo, deleteJob, generateNextPoNo } = useData();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [approvalFilter, setApprovalFilter] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedMasterId, setSelectedMasterId] = useState('');
  const [timelineMasterId, setTimelineMasterId] = useState<string>('');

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
    if (jobToApprove) {
      setSelectedMasterId(jobToApprove.masterId);
      setApprovalStatus(jobToApprove.approvalStatus || 'Approved');
      setVerbalApprovalStatus(jobToApprove.verbalApprovalStatus || 'Done');
      setMailApprovalStatus(jobToApprove.mailApprovalStatus || 'Done');
      setApprovedAmount(jobToApprove.approvedAmount || 0);
      setApprovalDate(jobToApprove.approvalDate || '');
      setPoNo(jobToApprove.poNo || '');
      setPoDate(jobToApprove.poDate || '');
      setPoAmount(jobToApprove.poAmount || 0);
      setPoStatus(jobToApprove.poStatus || 'Pending');
      setRemarks(jobToApprove.remarks || '');
    } else {
      setSelectedMasterId('');
      setApprovalStatus('Approved');
      setApprovedAmount(0);
      setApprovalDate('');
      setPoNo('');
      setPoDate('');
      setPoAmount(0);
      setPoStatus('Pending');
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

    const needsPoDate =
      approvalStatus !== 'Rejected' && (poStatus === 'Received' || poNo.trim().length > 0);
    if (needsPoDate && !poDate.trim()) {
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
      approvedAmount: approvalStatus === 'Rejected' ? 0 : Number(approvedAmount) || 0,
      approvalDate,
      poNo: approvalStatus === 'Rejected' ? '' : poNo,
      poDate: approvalStatus === 'Rejected' ? '' : poDate,
      poAmount: approvalStatus === 'Rejected' ? 0 : Number(poAmount) || 0,
      poStatus: approvalStatus === 'Rejected' ? 'Pending' : poStatus,
      remarks,
    });

    showToast(
      'Approval & PO Synchronized',
      `Job ${selectedMasterId} updated (${approvalStatus === 'Rejected' ? 'Rejected' : approvalStatus === 'Approved' && poNo ? 'PO Received' : approvalStatus}).`,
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
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setTimelineMasterId(j.masterId);
                          }}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border transition cursor-pointer ${
                            timelineMasterId === j.masterId
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
                          }`}
                          title="Inspect Full Approval & Quotation Process Timeline"
                        >
                          <History className="w-3 h-3" />
                          <span>Timeline</span>
                        </button>
                        {canManageApprovalsPo ? (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenModal(j);
                              }}
                              className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-md transition cursor-pointer"
                              title="Record Approval / PO"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (
                                  window.confirm(
                                    `Delete Approval / Job ${j.masterId} (${j.customerName}) permanently from CRM & Cloud?`
                                  )
                                ) {
                                  if (timelineMasterId === j.masterId) setTimelineMasterId('');
                                  deleteJob(j.masterId);
                                  showToast(
                                    'Record Deleted',
                                    `${j.masterId} removed from Approvals & Master Register.`,
                                    'info'
                                  );
                                }
                              }}
                              className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition cursor-pointer"
                              title="Delete Approval / Job Record"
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
                  <td colSpan={11} className="py-14 text-center text-xs text-slate-400">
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

      {/* Full Quotation, Approval, Modification & Completion Process Timeline */}
      {(() => {
        const tlJob =
          jobs.find((j) => j.masterId === timelineMasterId) ||
          filteredJobs[0] ||
          null;

        const events = tlJob
          ? (tlJob.timeline && tlJob.timeline.length > 0
              ? tlJob.timeline
              : [
                  ...(tlJob.date
                    ? [{ id: 'f-job', stage: 'Job Created', date: tlJob.date, recordedAt: tlJob.date, details: tlJob.requirement }]
                    : []),
                  ...(tlJob.quotationNo
                    ? [{ id: 'f-qtn', stage: 'Quotation Created', date: tlJob.quotationDate || tlJob.date, recordedAt: tlJob.quotationDate || '', details: `Quote ${tlJob.quotationNo}`, amount: tlJob.quotationAmount }]
                    : []),
                  ...(tlJob.approvalStatus === 'Approved'
                    ? [{ id: 'f-app', stage: 'Quotation Approved', date: tlJob.approvalDate || '', recordedAt: tlJob.approvalDate || '', details: 'Approved', amount: tlJob.approvedAmount }]
                    : tlJob.approvalStatus === 'Rejected'
                    ? [{ id: 'f-rej', stage: 'Quotation Rejected', date: tlJob.approvalDate || '', recordedAt: tlJob.approvalDate || '', details: 'Rejected' }]
                    : []),
                  ...(tlJob.poNo
                    ? [{ id: 'f-po', stage: 'PO Received', date: tlJob.poDate || '', recordedAt: tlJob.poDate || '', details: `PO No: ${tlJob.poNo}`, amount: tlJob.poAmount }]
                    : []),
                  ...(tlJob.wcrStatus === 'Yes' || tlJob.workStatus === 'Completed'
                    ? [{ id: 'f-wcr', stage: 'WCR Completed', date: tlJob.wcrDate || tlJob.completionDate || '', recordedAt: tlJob.wcrDate || '', details: 'Work & WCR verified' }]
                    : []),
                ])
          : [];

        return (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-indigo-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Full Process Timeline (Quotation Approved / Rejected / Modified / Completed)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Audit every lifecycle milestone and approval decision for any Master ID.
                  </p>
                </div>
              </div>

              {jobs.length > 0 && (
                <select
                  value={tlJob?.masterId || ''}
                  onChange={(e) => setTimelineMasterId(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-800 max-w-xs"
                >
                  {jobs.map((j) => (
                    <option key={j.masterId} value={j.masterId}>
                      {j.masterId} — {j.quotationNo || j.customerName}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {!tlJob ? (
              <p className="text-xs text-slate-400 text-center py-6">
                No jobs available yet. Once a job or quotation is logged, its complete approval &amp; execution timeline appears here.
              </p>
            ) : events.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">
                No timeline events recorded yet for {tlJob.masterId}.
              </p>
            ) : (
              <div className="relative pl-6 border-l-2 border-slate-200 space-y-4">
                {events.map((ev) => {
                  const isApproved = ev.stage.includes('Approved') || ev.stage.includes('Completed') || ev.stage.includes('Closed');
                  const isRejected = ev.stage.includes('Rejected');
                  const isModified = ev.stage.includes('Modified');
                  return (
                    <div key={ev.id} className="relative">
                      <span
                        className={`absolute -left-[31px] top-1 w-4 h-4 rounded-full border-2 border-white flex items-center justify-center shadow-xs ${
                          isRejected
                            ? 'bg-rose-600'
                            : isModified
                            ? 'bg-amber-500'
                            : isApproved
                            ? 'bg-emerald-600'
                            : 'bg-indigo-600'
                        }`}
                      >
                        {isRejected ? (
                          <XCircle className="w-2.5 h-2.5 text-white" />
                        ) : isModified ? (
                          <AlertCircle className="w-2.5 h-2.5 text-white" />
                        ) : (
                          <Check className="w-2.5 h-2.5 text-white" />
                        )}
                      </span>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                                isRejected
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : isModified
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : isApproved
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                              }`}
                            >
                              {ev.stage}
                            </span>
                            <span className="font-mono text-xs font-bold text-slate-800">
                              Date: {ev.date || '—'}
                            </span>
                          </div>
                          {ev.details && (
                            <p className="text-xs text-slate-600 mt-1">{ev.details}</p>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          {ev.amount !== undefined && ev.amount > 0 && (
                            <span className="font-mono text-xs font-bold text-slate-900 block">
                              {formatINR(ev.amount)}
                            </span>
                          )}
                          {ev.recordedAt && (
                            <span className="text-[10px] font-mono text-slate-400">
                              Logged: {new Date(ev.recordedAt).toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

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

                  {activeSelectedJob && (() => {
                    const qGst = getJobGstSummary(activeSelectedJob);
                    return (
                      <div className="mt-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-center justify-between gap-2">
                        <div>
                          <span className="font-semibold text-slate-800">{activeSelectedJob.customerName}</span>
                          <span className="block text-slate-500">{activeSelectedJob.serviceType}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 uppercase block">
                            Quoted {qGst.gstAmount > 0 ? `(Incl. ${qGst.gstPercent}% GST)` : '(Basic)'}
                          </span>
                          <span className="font-mono font-bold text-slate-900">
                            {formatINR(qGst.totalWithGst)}
                          </span>
                          {qGst.gstAmount > 0 && (
                            <span className="block text-[10px] font-mono text-slate-500">
                              Basic: {formatINR(qGst.basicAmount)} + GST: {formatINR(qGst.gstAmount)}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })()}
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
                      Approved Amount (INR ₹) {approvalStatus === 'Approved' && <span className="text-rose-500">*</span>}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={approvedAmount || ''}
                      onChange={(e) => setApprovedAmount(Number(e.target.value))}
                      placeholder="Enter approved amount manually"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                      required={approvalStatus === 'Approved'}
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

                  {(() => {
                    const isPoNotRequired = poStatus === 'Not Required' || approvalStatus === 'Rejected';
                    const disabledInputClass = isPoNotRequired
                      ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-70 select-none'
                      : 'bg-white text-slate-800 border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900';

                    return (
                      <>
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label
                              className={`block text-xs font-medium ${
                                isPoNotRequired ? 'text-slate-400' : 'text-slate-700'
                              }`}
                            >
                              Official Client PO Number
                            </label>
                            <button
                              type="button"
                              disabled={isPoNotRequired}
                              onClick={() => setPoNo(generateNextPoNo())}
                              className={`text-[10px] font-bold ${
                                isPoNotRequired
                                  ? 'text-slate-300 cursor-not-allowed'
                                  : 'text-indigo-600 hover:underline cursor-pointer'
                              }`}
                            >
                              Auto Next
                            </button>
                          </div>
                          <input
                            type="text"
                            disabled={isPoNotRequired}
                            value={isPoNotRequired ? poNo || 'NA' : poNo}
                            onChange={(e) => setPoNo(e.target.value)}
                            placeholder={isPoNotRequired ? 'Not Required' : 'e.g. PO-33421'}
                            className={`w-full px-3 py-2 border rounded-lg text-xs font-mono ${disabledInputClass}`}
                          />
                        </div>

                        <div>
                          <label
                            className={`block text-xs font-medium mb-1 ${
                              isPoNotRequired ? 'text-slate-400' : 'text-slate-700'
                            }`}
                          >
                            PO Value (INR ₹)
                          </label>
                          <input
                            type="number"
                            min="0"
                            disabled={isPoNotRequired}
                            value={isPoNotRequired ? '' : poAmount || ''}
                            onChange={(e) => setPoAmount(Number(e.target.value))}
                            placeholder={isPoNotRequired ? 'Not Required' : 'Enter PO amount manually'}
                            className={`w-full px-3 py-2 border rounded-lg text-xs font-mono font-bold ${disabledInputClass}`}
                          />
                        </div>

                        <div>
                          <label
                            className={`block text-xs font-medium mb-1 ${
                              isPoNotRequired ? 'text-slate-400' : 'text-slate-700'
                            }`}
                          >
                            PO Issue Date{' '}
                            {!isPoNotRequired &&
                              (poStatus === 'Received' || poNo.trim().length > 0) && (
                                <span className="text-rose-500">*</span>
                              )}
                          </label>
                          <input
                            type="date"
                            disabled={isPoNotRequired}
                            value={isPoNotRequired ? '' : poDate}
                            onChange={(e) => setPoDate(e.target.value)}
                            required={
                              !isPoNotRequired &&
                              (poStatus === 'Received' || poNo.trim().length > 0)
                            }
                            className={`w-full px-3 py-2 border rounded-lg text-xs font-mono ${disabledInputClass}`}
                          />
                        </div>
                      </>
                    );
                  })()}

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
