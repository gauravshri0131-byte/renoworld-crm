import React, { useState } from 'react';
import {
  Wrench,
  Kanban,
  Table as TableIcon,
  Check,
  Clock,
  TrendingUp,
  User,
  ArrowRight,
  ExternalLink,
  Edit2,
  Trash2,
  X,
  Lock,
  Paperclip,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import {
  JobRecord,
  WorkStatus,
  WcrStatus,
  WcrAttachment,
  WORK_STATUSES,
  WCR_STATUSES,
} from '../../types';
import { formatINR } from '../../utils/formatters';
import { ServicePill } from '../common/ServicePill';
import { WcrAttachmentsField } from '../wcr/WcrAttachmentsField';

interface WorkExecutionWorkspaceProps {
  onSelectJob: (job: JobRecord) => void;
  canEditWorkExecution?: boolean;
}

export const WorkExecutionWorkspace: React.FC<WorkExecutionWorkspaceProps> = ({
  onSelectJob,
  canEditWorkExecution = true,
}) => {
  const { jobs, saveWorkExecution, deleteJob } = useData();
  const { showToast } = useToast();

  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [selectedJob, setSelectedJob] = useState<JobRecord | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [assignedTo, setAssignedTo] = useState('');
  const [technicianName, setTechnicianName] = useState('');
  const [partnerContactNo, setPartnerContactNo] = useState('');
  const [siteVisitDate, setSiteVisitDate] = useState('');
  const [plannedDate, setPlannedDate] = useState('');
  const [completionDate, setCompletionDate] = useState('');
  const [wcrDate, setWcrDate] = useState('');
  const [workStatus, setWorkStatus] = useState<WorkStatus>('In Progress');
  const [wcrStatus, setWcrStatus] = useState<WcrStatus>('Yes');
  const [wcrAttachments, setWcrAttachments] = useState<WcrAttachment[]>([]);
  const [actualExpense, setActualExpense] = useState<number>(0);
  const [remarks, setRemarks] = useState('');

  // 4 Kanban Columns matching Screen D Mockup
  const columns: { id: string; label: string; filterStatuses: WorkStatus[] }[] = [
    { id: 'not_started', label: 'Not Started', filterStatuses: ['Not Started', 'On Hold'] },
    { id: 'scheduled', label: 'Scheduled', filterStatuses: ['Scheduled'] },
    { id: 'in_progress', label: 'In Progress', filterStatuses: ['In Progress'] },
    { id: 'completed', label: 'Completed (WCR Verified)', filterStatuses: ['Completed'] },
  ];

  const handleOpenEdit = (job: JobRecord) => {
    setSelectedJob(job);
    setAssignedTo(job.assignedTo || '');
    setTechnicianName(job.partnerName || job.technicianName || '');
    setPartnerContactNo(job.partnerContactNo || '');
    setSiteVisitDate(job.siteVisitDate || '');
    setPlannedDate(job.plannedDate || '');
    setCompletionDate(job.completionDate || '');
    setWcrDate(job.wcrDate || '');
    setWorkStatus(job.workStatus || 'In Progress');
    setWcrStatus(job.wcrStatus || 'No');
    setWcrAttachments(job.wcrAttachments || []);
    setActualExpense(job.actualExpense || 0);
    setRemarks(job.remarks || '');
    setIsModalOpen(true);
  };

  const handleAdvanceStatus = (job: JobRecord, nextStatus: WorkStatus, nextWcr?: WcrStatus) => {
    saveWorkExecution({
      masterId: job.masterId,
      workStatus: nextStatus,
      wcrStatus: nextWcr || job.wcrStatus || 'No',
    });
    showToast(
      'Work Status Advanced',
      `Job ${job.masterId} transitioned to ${nextStatus}${nextWcr === 'Yes' ? ' (WCR Verified)' : ''}.`,
      'success'
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;

    if (!siteVisitDate.trim() || !plannedDate.trim()) {
      showToast(
        'Execution Dates Required',
        'Please enter both Site Visit Date and Planned Target Date before saving.',
        'error'
      );
      return;
    }

    if (wcrStatus === 'Yes' && !wcrDate.trim()) {
      showToast(
        'WCR Date Required',
        'Please enter the WCR Date when marking WCR Status as Verified & Signed.',
        'error'
      );
      return;
    }

    saveWorkExecution({
      masterId: selectedJob.masterId,
      assignedTo,
      technicianName,
      partnerName: technicianName,
      partnerContactNo,
      siteVisitDate,
      plannedDate,
      completionDate,
      wcrDate,
      workStatus,
      wcrStatus,
      wcrAttachments,
      actualExpense: Number(actualExpense) || 0,
      remarks,
    });

    showToast(
      'Work Execution Updated',
      `Job ${selectedJob.masterId} set to ${workStatus} (WCR: ${wcrStatus}).`,
      'success'
    );

    setIsModalOpen(false);
  };

  // Gross Margin Calculation for active modal job
  const approvedVal = selectedJob?.approvedAmount || selectedJob?.quotationAmount || 0;
  const expenseVal = Number(actualExpense) || 0;
  const grossProfit = approvedVal - expenseVal;
  const marginPercent = approvedVal > 0 ? ((grossProfit / approvedVal) * 100).toFixed(1) : '0';

  return (
    <div className="space-y-6">
      {/* Top Header matching Mockup D */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Wrench className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Work Execution &amp; WCR Verification Workspace
            </h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold border border-slate-200">
              Screen D: Field Ops
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time technician dispatching, site visit tracking, WCR client sign-off verification, and site expense margins.
          </p>
        </div>

        {/* View Switcher Controls */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setViewMode('kanban')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              <span>Kanban</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
          </div>
        </div>
      </div>

      {/* VIEW 1: 4-COLUMN KANBAN BOARD (Matching Mockup D) */}
      {viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
          {columns.map((col) => {
            const colJobs = jobs.filter((j) =>
              col.filterStatuses.includes(j.workStatus || 'Not Started')
            );

            return (
              <div
                key={col.id}
                className="bg-slate-50/80 rounded-2xl border border-slate-200/80 p-3.5 space-y-3 min-h-[500px] flex flex-col"
              >
                {/* Column Header */}
                <div className="flex items-center justify-between px-1 pb-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        col.id === 'completed'
                          ? 'bg-emerald-500'
                          : col.id === 'in_progress'
                          ? 'bg-indigo-500'
                          : col.id === 'scheduled'
                          ? 'bg-blue-500'
                          : 'bg-slate-400'
                      }`}
                    />
                    <h3 className="text-xs font-bold text-slate-800 tracking-tight">
                      {col.label}
                    </h3>
                  </div>
                  <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-white text-slate-600 border border-slate-200 font-semibold tabular-nums">
                    {colJobs.length}
                  </span>
                </div>

                {/* Job Cards */}
                <div className="space-y-3 flex-1">
                  {colJobs.map((job) => (
                    <div
                      key={job.masterId}
                      className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs hover:shadow-md hover:border-slate-300 transition-all cursor-pointer space-y-3 group"
                      onClick={() => (canEditWorkExecution ? handleOpenEdit(job) : onSelectJob(job))}
                    >
                      {/* Top Row: Master ID + Label */}
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-sm text-slate-900 group-hover:text-blue-600 transition">
                          {job.masterId}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 font-mono text-slate-500 border border-slate-200">
                          Master ID
                        </span>
                      </div>

                      {/* Service Type Pill */}
                      <div>
                        <ServicePill service={job.serviceType} size="sm" />
                      </div>

                      {/* Technician */}
                      <div className="flex items-center gap-2 pt-1 border-t border-slate-100 text-xs">
                        <div className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center text-[10px] font-bold">
                          <User className="w-3 h-3 text-slate-500" />
                        </div>
                        <div className="truncate">
                          <span className="text-[10px] text-slate-400 block leading-none">
                            Assigned Technician
                          </span>
                          <span className="font-semibold text-slate-800 truncate block mt-0.5">
                            {job.technicianName || job.assignedTo || 'Unassigned'}
                          </span>
                        </div>
                      </div>

                      {/* Dates: Site Visit & Planned */}
                      <div className="grid grid-cols-2 gap-2 text-[11px] font-mono text-slate-600 bg-slate-50/70 p-2 rounded-lg border border-slate-100">
                        <div>
                          <span className="text-[9px] uppercase tracking-wider text-slate-400 block font-sans">
                            Site Visit
                          </span>
                          <span>{job.siteVisitDate || '—'}</span>
                        </div>
                        <div>
                          <span className="text-[9px] uppercase tracking-wider text-slate-400 block font-sans">
                            Planned
                          </span>
                          <span>{job.plannedDate || '—'}</span>
                        </div>
                      </div>

                      {/* Actual Expense & WCR Badge */}
                      <div className="flex items-center justify-between pt-1">
                        <div>
                          <span className="text-[10px] text-slate-400 block font-sans">
                            Actual Expense
                          </span>
                          <span className="font-mono font-bold text-slate-900 text-xs tabular-nums">
                            {formatINR(job.actualExpense || 0)}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {(job.wcrAttachments?.length || 0) > 0 && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                              <Paperclip className="w-2.5 h-2.5" />
                              {job.wcrAttachments?.length}
                            </span>
                          )}
                          {job.wcrStatus === 'Yes' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <Check className="w-3 h-3" />
                              Verified
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                              <Clock className="w-3 h-3" />
                              Pending WCR
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Quick Move Button to Next Column */}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectJob(job);
                            }}
                            className="text-slate-400 hover:text-slate-700 flex items-center gap-1 cursor-pointer"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>360°</span>
                          </button>

                          {canEditWorkExecution && (
                            <>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenEdit(job);
                                }}
                                className="text-indigo-600 hover:text-indigo-800 flex items-center gap-1 font-medium cursor-pointer"
                                title="Edit Work Execution & WCR"
                              >
                                <Edit2 className="w-3 h-3" />
                                <span>Edit</span>
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (
                                    window.confirm(
                                      `Delete ${job.masterId} (${job.customerName}) permanently from CRM & Cloud?`
                                    )
                                  ) {
                                    deleteJob(job.masterId);
                                    showToast('Job Deleted', `${job.masterId} removed from CRM & Cloud.`, 'info');
                                  }
                                }}
                                className="text-rose-500 hover:text-rose-700 flex items-center gap-1 font-medium cursor-pointer"
                                title="Delete Job Record"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </>
                          )}
                        </div>

                        {col.id === 'not_started' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAdvanceStatus(job, 'Scheduled');
                            }}
                            className="text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1"
                          >
                            <span>Schedule</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}

                        {col.id === 'scheduled' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAdvanceStatus(job, 'In Progress');
                            }}
                            className="text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1"
                          >
                            <span>Start Work</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}

                        {col.id === 'in_progress' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAdvanceStatus(job, 'Completed', 'Yes');
                            }}
                            className="text-emerald-600 hover:text-emerald-800 font-semibold flex items-center gap-1"
                          >
                            <span>Verify WCR</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}

                        {col.id === 'completed' && (
                          <span className="text-[10px] text-emerald-600 font-semibold">
                            Ready for Billing
                          </span>
                        )}
                      </div>
                    </div>
                  ))}

                  {colJobs.length === 0 && (
                    <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-xl text-xs text-slate-400">
                      No jobs in {col.label}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* VIEW 2: 10-COLUMN TABLE VIEW (Sheet 6 Specification) */
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-subtle overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600 border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4">Master ID</th>
                  <th className="py-3.5 px-4">Service Type</th>
                  <th className="py-3.5 px-4">Client &amp; Branch</th>
                  <th className="py-3.5 px-4">Assigned Engineer</th>
                  <th className="py-3.5 px-4">Technician / Vendor</th>
                  <th className="py-3.5 px-4">Site Visit Date</th>
                  <th className="py-3.5 px-4">Planned Date</th>
                  <th className="py-3.5 px-4">Work Status</th>
                  <th className="py-3.5 px-4">WCR Status</th>
                  <th className="py-3.5 px-4">Actual Expense</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.length > 0 ? (
                  jobs.map((j) => (
                    <tr
                      key={j.masterId}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                      onClick={() => (canEditWorkExecution ? handleOpenEdit(j) : onSelectJob(j))}
                    >
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900 group-hover:text-blue-600">
                        {j.masterId}
                      </td>
                      <td className="py-3.5 px-4">
                        <ServicePill service={j.serviceType} size="sm" />
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-900 block">{j.customerName}</span>
                        <span className="text-[11px] text-slate-500">{j.branchName}</span>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-800">
                        {j.assignedTo || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {j.technicianName || '—'}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-600">
                        {j.siteVisitDate || '—'}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-600">
                        {j.plannedDate || '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                          {j.workStatus || 'Not Started'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap items-center gap-1">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border ${
                              j.wcrStatus === 'Yes'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {j.wcrStatus === 'Yes' ? 'Verified (Yes)' : 'No'}
                          </span>
                          {(j.wcrAttachments?.length || 0) > 0 && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-mono text-[10px]">
                              <Paperclip className="w-2.5 h-2.5" />
                              {j.wcrAttachments?.length}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900 tabular-nums">
                        {formatINR(j.actualExpense || 0)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {canEditWorkExecution ? (
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenEdit(j);
                              }}
                              className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-md transition cursor-pointer"
                              title="Edit Work Execution"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (
                                  window.confirm(
                                    `Delete ${j.masterId} (${j.customerName}) permanently from CRM & Cloud?`
                                  )
                                ) {
                                  deleteJob(j.masterId);
                                  showToast('Job Deleted', `${j.masterId} removed from CRM & Cloud.`, 'info');
                                }
                              }}
                              className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition cursor-pointer"
                              title="Delete Job Record"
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
                        <p className="text-sm font-semibold text-slate-700">No jobs in work execution</p>
                        <p className="text-xs text-slate-400">Create jobs in the Master Register to schedule field work.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Site Execution & Gross Margin Drawer / Modal */}
      {isModalOpen && selectedJob && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div
            onClick={() => setIsModalOpen(false)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
          />

          <div className="flex min-h-full items-center justify-center p-4">
            <div className="relative w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-lg font-extrabold text-slate-900">
                      {selectedJob.masterId}
                    </span>
                    <span className="text-xs text-slate-500">• {selectedJob.customerName}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Sheet 6: Work Execution, WCR Verification &amp; Gross Margin Analysis
                  </p>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* LIVE GROSS MARGIN ANALYSIS BANNER */}
              <div className="p-4 rounded-xl bg-slate-900 text-white mb-5 shadow-sm space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="flex items-center gap-1.5 font-medium">
                    <TrendingUp className="w-4 h-4 text-emerald-400" />
                    <span>Real-Time Job Profitability &amp; Reno %</span>
                  </span>
                  <span className="font-mono text-emerald-400 font-bold">
                    {marginPercent}% Reno Margin
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-1 border-t border-white/10 font-mono text-xs">
                  <div>
                    <span className="text-slate-400 text-[10px] block font-sans">
                      Approved Commercial
                    </span>
                    <span className="font-bold text-white tabular-nums">
                      {formatINR(approvedVal)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block font-sans">
                      Site Actual Expense
                    </span>
                    <span className="font-bold text-rose-300 tabular-nums">
                      {formatINR(expenseVal)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block font-sans">
                      Net Project Profit
                    </span>
                    <span
                      className={`font-bold tabular-nums ${
                        grossProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {formatINR(grossProfit)}
                    </span>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Assigned Supervisor / Engineer
                    </label>
                    <input
                      type="text"
                      value={assignedTo}
                      onChange={(e) => setAssignedTo(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Partner / Site Technician Name
                    </label>
                    <input
                      type="text"
                      value={technicianName}
                      onChange={(e) => setTechnicianName(e.target.value)}
                      placeholder="e.g. Akshar / Roshan Lal Plumber"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Partner Contact No
                    </label>
                    <input
                      type="text"
                      value={partnerContactNo}
                      onChange={(e) => setPartnerContactNo(e.target.value)}
                      placeholder="e.g. +91 98150 44120"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      WCR Date
                    </label>
                    <input
                      type="date"
                      value={wcrDate}
                      onChange={(e) => setWcrDate(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Site Visit Date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={siteVisitDate}
                      onChange={(e) => setSiteVisitDate(e.target.value)}
                      required
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Planned Target Date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={plannedDate}
                      onChange={(e) => setPlannedDate(e.target.value)}
                      required
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Field Execution Status <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={workStatus}
                      onChange={(e) => setWorkStatus(e.target.value as WorkStatus)}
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
                      WCR Status (Signed Work Completion Report) <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={wcrStatus}
                      onChange={(e) => setWcrStatus(e.target.value as WcrStatus)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    >
                      {WCR_STATUSES.map((wcr) => (
                        <option key={wcr} value={wcr}>
                          {wcr === 'Yes' ? 'Yes — Verified & Signed' : 'No — Pending Signature'}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Actual Field Expense (INR ₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={actualExpense}
                      onChange={(e) => setActualExpense(Number(e.target.value) || 0)}
                      placeholder="0"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Actual Completion Date
                    </label>
                    <input
                      type="date"
                      value={completionDate}
                      onChange={(e) => setCompletionDate(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Site Observations &amp; Verification Remarks
                    </label>
                    <input
                      type="text"
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="e.g. Snags cleared, site handover signed by client SPOC"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>

                  {/* Attachable PDFs / Photos in Work Execution & WCR */}
                  <div className="sm:col-span-2">
                    <WcrAttachmentsField
                      attachments={wcrAttachments}
                      onChange={setWcrAttachments}
                      title="WCR Attachments (Site Photos & Signed WCR PDFs)"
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
                    <span>Save &amp; Update Master Register</span>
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
