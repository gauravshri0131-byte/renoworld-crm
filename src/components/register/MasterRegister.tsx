import React, { useState } from 'react';
import {
  TableProperties,
  Plus,
  Search,
  ArrowUpDown,
  X,
  FileSpreadsheet,
  Lock,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import {
  JobRecord,
  MasterRegisterColumnGroup,
  CURRENT_STATUSES,
  PRIORITIES,
  SERVICE_TYPES,
} from '../../types';
import { StatusBadge } from '../common/StatusBadge';
import { PriorityBadge } from '../common/PriorityBadge';
import { ServicePill } from '../common/ServicePill';
import { formatINR } from '../../utils/formatters';
import { NewJobModal } from './NewJobModal';

interface MasterRegisterProps {
  onSelectJob: (job: JobRecord) => void;
  canCreateJob?: boolean;
}

export const MasterRegister: React.FC<MasterRegisterProps> = ({
  onSelectJob,
  canCreateJob = true,
}) => {
  const { jobs } = useData();

  const [searchQuery, setSearchQuery] = useState('');
  const [columnGroup, setColumnGroup] = useState<MasterRegisterColumnGroup>('all');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [serviceFilter, setServiceFilter] = useState<string>('ALL');
  const [isNewJobModalOpen, setIsNewJobModalOpen] = useState(false);
  const [sortField, setSortField] = useState<keyof JobRecord>('masterId');
  const [sortAsc, setSortAsc] = useState(false);

  const columnTabs: { id: MasterRegisterColumnGroup; label: string; count: string }[] = [
    { id: 'all', label: 'All 36 Columns', count: 'Cols 1-36' },
    { id: 'client_site', label: 'Client & Site', count: 'Cols 1-12' },
    { id: 'quotation_po', label: 'Quotation & PO', count: 'Cols 13-22' },
    { id: 'work_wcr', label: 'Work & WCR', count: 'Cols 23-26' },
    { id: 'invoice_payment', label: 'Invoice & Payment', count: 'Cols 27-36' },
  ];

  // Filtering
  const filteredJobs = jobs.filter((job) => {
    const matchesSearch =
      searchQuery.trim() === '' ||
      job.masterId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.branchName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.requirement.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.clientSpoc.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (job.poNo && job.poNo.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (job.invoiceNo && job.invoiceNo.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus = statusFilter === 'ALL' || job.currentStatus === statusFilter;
    const matchesPriority = priorityFilter === 'ALL' || job.priority === priorityFilter;
    const matchesService = serviceFilter === 'ALL' || job.serviceType === serviceFilter;

    return matchesSearch && matchesStatus && matchesPriority && matchesService;
  });

  // Sorting
  const sortedJobs = [...filteredJobs].sort((a, b) => {
    const valA = a[sortField] ?? '';
    const valB = b[sortField] ?? '';
    if (valA < valB) return sortAsc ? -1 : 1;
    if (valA > valB) return sortAsc ? 1 : -1;
    return 0;
  });

  const toggleSort = (field: keyof JobRecord) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const hasActiveFilters =
    statusFilter !== 'ALL' || priorityFilter !== 'ALL' || serviceFilter !== 'ALL' || searchQuery !== '';

  const clearAllFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setPriorityFilter('ALL');
    setServiceFilter('ALL');
  };

  return (
    <div className="space-y-5">
      {/* Top Banner & Primary Controls */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <TableProperties className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Master Register
            </h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold border border-slate-200">
              {jobs.length} Active Records
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Sheet 2: Central 36-Column Operational Engine with Sticky Master ID and Reactive Formula Evaluation.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {canCreateJob ? (
            <button
              onClick={() => setIsNewJobModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Log New Job (Auto ID)</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 text-slate-500 rounded-lg text-xs font-medium border border-slate-200" title="Your active role has read-only access to job logging">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Job Logging Restricted (RBAC)</span>
            </div>
          )}
        </div>
      </div>

      {/* Column Group Filter Tabs */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-2.5 shadow-subtle flex items-center justify-between overflow-x-auto gap-2">
        <div className="flex items-center gap-1.5 flex-nowrap">
          {columnTabs.map((tab) => {
            const isActive = columnGroup === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setColumnGroup(tab.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-2xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400 font-mono pl-3 border-l border-slate-200">
          <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
          <span>Sheet 2 Structure</span>
        </div>
      </div>

      {/* Search & Multi-Select Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 shadow-subtle flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[260px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Master ID, Customer, Branch, SPOC, PO, Invoice..."
            className="w-full pl-9 pr-4 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition font-mono"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Status Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900"
            >
              <option value="ALL">All 12 Stages</option>
              {CURRENT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {/* Priority Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500">Priority:</span>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900"
            >
              <option value="ALL">All Priorities</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          {/* Service Type Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500">Service:</span>
            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900 max-w-[140px]"
            >
              <option value="ALL">All Services</option>
              {SERVICE_TYPES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters && (
            <button
              onClick={clearAllFilters}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* 36-COLUMN FILTERABLE DATA TABLE WITH STICKY MASTER ID */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-subtle overflow-hidden">
        <div className="overflow-x-auto max-h-[70vh] relative">
          <table className="w-full text-left text-xs text-slate-600 border-collapse whitespace-nowrap">
            <thead className="sticky top-0 z-20 bg-slate-50/95 backdrop-blur-xs border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                {/* COL 1: STICKY MASTER ID (Col A) */}
                <th
                  onClick={() => toggleSort('masterId')}
                  className="sticky left-0 z-30 bg-slate-100 py-3.5 px-4 cursor-pointer hover:bg-slate-200 transition border-r border-slate-200 shadow-xs"
                >
                  <div className="flex items-center gap-1.5 font-bold text-slate-900">
                    <span>1. Master ID</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>

                {/* COLS 2-12: CLIENT & SITE */}
                {(columnGroup === 'all' || columnGroup === 'client_site') && (
                  <>
                    <th className="py-3.5 px-3">2. Date</th>
                    <th className="py-3.5 px-3">3. Customer</th>
                    <th className="py-3.5 px-3">4. Branch</th>
                    <th className="py-3.5 px-3">5. Branch Code</th>
                    <th className="py-3.5 px-3">6. City/State</th>
                    <th className="py-3.5 px-3">7. Service Type</th>
                    <th className="py-3.5 px-3 min-w-[200px]">8. Requirement</th>
                    <th className="py-3.5 px-3">9. Priority</th>
                    <th className="py-3.5 px-3">10. Assigned To</th>
                    <th className="py-3.5 px-3">11. Client SPOC</th>
                    <th className="py-3.5 px-3">12. Contact</th>
                  </>
                )}

                {/* COLS 13-22: QUOTATION & PO */}
                {(columnGroup === 'all' || columnGroup === 'quotation_po') && (
                  <>
                    <th className="py-3.5 px-3">13. Current Status</th>
                    <th className="py-3.5 px-3">14. Quotation No.</th>
                    <th className="py-3.5 px-3">15. Quotation Date</th>
                    <th className="py-3.5 px-3">16. Quoted Amount</th>
                    <th className="py-3.5 px-3">17. Approval Status</th>
                    <th className="py-3.5 px-3">18. Approved Amount</th>
                    <th className="py-3.5 px-3">19. Approval Date</th>
                    <th className="py-3.5 px-3">20. PO No.</th>
                    <th className="py-3.5 px-3">21. PO Date</th>
                    <th className="py-3.5 px-3">22. PO Amount</th>
                  </>
                )}

                {/* COLS 23-26: WORK & WCR */}
                {(columnGroup === 'all' || columnGroup === 'work_wcr') && (
                  <>
                    <th className="py-3.5 px-3">23. Work Status</th>
                    <th className="py-3.5 px-3">24. Planned Date</th>
                    <th className="py-3.5 px-3">25. Completion Date</th>
                    <th className="py-3.5 px-3">26. WCR Status</th>
                  </>
                )}

                {/* COLS 27-36: INVOICE & PAYMENT & FORMULAS */}
                {(columnGroup === 'all' || columnGroup === 'invoice_payment') && (
                  <>
                    <th className="py-3.5 px-3">27. Invoice No.</th>
                    <th className="py-3.5 px-3">28. Invoice Date</th>
                    <th className="py-3.5 px-3">29. Invoice Amount</th>
                    <th className="py-3.5 px-3">30. Received Amount</th>
                    <th className="py-3.5 px-3">31. Payment Date</th>
                    <th className="py-3.5 px-3">32. Payment Status</th>
                    <th className="py-3.5 px-3 bg-amber-50 text-amber-900 border-l border-amber-200">
                      33. Balance Amount (Formula)
                    </th>
                    <th className="py-3.5 px-3">34. Closure Date</th>
                    <th className="py-3.5 px-3 bg-slate-100 text-slate-900">
                      35. Final Status (Formula)
                    </th>
                    <th className="py-3.5 px-3">36. Remarks</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedJobs.length > 0 ? (
                sortedJobs.map((job) => (
                  <tr
                    key={job.masterId}
                    onClick={() => onSelectJob(job)}
                    className="hover:bg-slate-50/90 transition-colors cursor-pointer group"
                  >
                    {/* COL 1: STICKY MASTER ID */}
                    <td className="sticky left-0 z-10 bg-white group-hover:bg-slate-50 py-3.5 px-4 font-mono font-bold text-slate-900 group-hover:text-blue-600 transition border-r border-slate-200 shadow-xs">
                      {job.masterId}
                    </td>

                    {/* COLS 2-12: CLIENT & SITE */}
                    {(columnGroup === 'all' || columnGroup === 'client_site') && (
                      <>
                        <td className="py-3.5 px-3 font-mono text-slate-700">{job.date}</td>
                        <td className="py-3.5 px-3 font-semibold text-slate-900">{job.customerName}</td>
                        <td className="py-3.5 px-3 font-medium text-slate-800">{job.branchName}</td>
                        <td className="py-3.5 px-3 font-mono text-slate-600">{job.branchCode}</td>
                        <td className="py-3.5 px-3 text-slate-600">{job.cityState}</td>
                        <td className="py-3.5 px-3">
                          <ServicePill service={job.serviceType} size="sm" />
                        </td>
                        <td className="py-3.5 px-3 max-w-[280px] truncate text-slate-700" title={job.requirement}>
                          {job.requirement}
                        </td>
                        <td className="py-3.5 px-3">
                          <PriorityBadge priority={job.priority} size="sm" />
                        </td>
                        <td className="py-3.5 px-3 font-medium text-slate-800">{job.assignedTo}</td>
                        <td className="py-3.5 px-3 text-slate-700">{job.clientSpoc}</td>
                        <td className="py-3.5 px-3 font-mono text-[11px] text-slate-600">{job.contactPhone}</td>
                      </>
                    )}

                    {/* COLS 13-22: QUOTATION & PO */}
                    {(columnGroup === 'all' || columnGroup === 'quotation_po') && (
                      <>
                        <td className="py-3.5 px-3">
                          <StatusBadge status={job.currentStatus} variant="chevron" />
                        </td>
                        <td className="py-3.5 px-3 font-mono text-slate-800">{job.quotationNo || '—'}</td>
                        <td className="py-3.5 px-3 font-mono text-slate-600">{job.quotationDate || '—'}</td>
                        <td className="py-3.5 px-3 font-mono font-semibold text-slate-900 tabular-nums">
                          {job.quotationAmount ? formatINR(job.quotationAmount) : '—'}
                        </td>
                        <td className="py-3.5 px-3">
                          <span className="px-2 py-0.5 rounded text-[11px] bg-slate-100 border border-slate-200 text-slate-700">
                            {job.approvalStatus || 'Pending'}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 font-mono text-slate-800 tabular-nums">
                          {job.approvedAmount ? formatINR(job.approvedAmount) : '—'}
                        </td>
                        <td className="py-3.5 px-3 font-mono text-slate-600">{job.approvalDate || '—'}</td>
                        <td className="py-3.5 px-3 font-mono text-slate-800">{job.poNo || '—'}</td>
                        <td className="py-3.5 px-3 font-mono text-slate-600">{job.poDate || '—'}</td>
                        <td className="py-3.5 px-3 font-mono text-slate-800 tabular-nums">
                          {job.poAmount ? formatINR(job.poAmount) : '—'}
                        </td>
                      </>
                    )}

                    {/* COLS 23-26: WORK & WCR */}
                    {(columnGroup === 'all' || columnGroup === 'work_wcr') && (
                      <>
                        <td className="py-3.5 px-3">
                          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
                            {job.workStatus || 'Not Started'}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 font-mono text-slate-600">{job.plannedDate || '—'}</td>
                        <td className="py-3.5 px-3 font-mono text-slate-600">{job.completionDate || '—'}</td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              job.wcrStatus === 'Yes'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {job.wcrStatus || 'No'}
                          </span>
                        </td>
                      </>
                    )}

                    {/* COLS 27-36: INVOICE & PAYMENT & FORMULAS */}
                    {(columnGroup === 'all' || columnGroup === 'invoice_payment') && (
                      <>
                        <td className="py-3.5 px-3 font-mono text-slate-800">{job.invoiceNo || '—'}</td>
                        <td className="py-3.5 px-3 font-mono text-slate-600">{job.invoiceDate || '—'}</td>
                        <td className="py-3.5 px-3 font-mono font-bold text-slate-900 tabular-nums">
                          {formatINR(job.invoiceAmount || 0)}
                        </td>
                        <td className="py-3.5 px-3 font-mono font-bold text-emerald-600 tabular-nums">
                          {formatINR(job.receivedAmount || 0)}
                        </td>
                        <td className="py-3.5 px-3 font-mono text-slate-600">{job.paymentDate || '—'}</td>
                        <td className="py-3.5 px-3">
                          <span className="px-2 py-0.5 rounded text-[11px] bg-slate-100 text-slate-700">
                            {job.paymentStatus || 'Not Due'}
                          </span>
                        </td>
                        {/* COL 33: BALANCE AMOUNT (COMPUTED FORMULA) */}
                        <td className="py-3.5 px-3 bg-amber-50/50 border-l border-amber-200 font-mono font-extrabold text-amber-950 tabular-nums">
                          {formatINR(job.balanceAmount || 0)}
                        </td>
                        <td className="py-3.5 px-3 font-mono text-slate-600">{job.closureDate || '—'}</td>
                        {/* COL 35: FINAL STATUS (COMPUTED FORMULA) */}
                        <td className="py-3.5 px-3 bg-slate-50 font-bold">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] ${
                              job.finalStatus === 'Closed'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-blue-100 text-blue-800'
                            }`}
                          >
                            {job.finalStatus || 'Open'}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 max-w-[200px] truncate text-slate-500" title={job.remarks}>
                          {job.remarks || '—'}
                        </td>
                      </>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={36} className="py-14 text-center text-xs text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <p className="text-sm font-semibold text-slate-700">No jobs registered in the Master Register</p>
                      <p className="text-xs text-slate-400">Click &quot;Log New Job (Auto ID)&quot; above to log your first job.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Job Modal (Enforces Rule 1, Rule 2, Rule 6) */}
      <NewJobModal
        isOpen={isNewJobModalOpen}
        onClose={() => setIsNewJobModalOpen(false)}
        onJobCreated={(newJob) => onSelectJob(newJob)}
      />
    </div>
  );
};
