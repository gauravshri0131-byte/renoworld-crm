import React, { useState, useMemo } from 'react';
import {
  Users,
  Briefcase,
  CheckCircle2,
  FileText,
  CheckCheck,
  Receipt,
  Landmark,
  IndianRupee,
  Lock,
  X,
  Search,
  ExternalLink,
  ArrowRight,
} from 'lucide-react';
import { KpiCard } from './KpiCard';
import { PipelineStatusStrip } from './PipelineStatusStrip';
import { RecentJobsTable } from './RecentJobsTable';
import { JobRecord, DashboardKpis, PipelineStatus } from '../../types';
import { formatCompactINR, formatINR } from '../../utils/formatters';
import { PIPELINE_STAGE_COUNTS } from '../../data/mockData';
import { StatusBadge } from '../common/StatusBadge';
import { useToast } from '../../context/ToastContext';

interface ManagementDashboardProps {
  kpis: DashboardKpis;
  jobs: JobRecord[];
  pipelineStageCounts?: { stage: PipelineStatus; count: number }[];
  canViewFinancialTotals?: boolean;
  onSelectJob: (job: JobRecord) => void;
  onNavigateToRegister?: () => void;
}

type KpiDrilldownKey =
  | 'total_jobs'
  | 'open_jobs'
  | 'closed_jobs'
  | 'quotation_value'
  | 'approved_value'
  | 'invoice_value'
  | 'received_value'
  | 'outstanding_balance';

export const ManagementDashboard: React.FC<ManagementDashboardProps> = ({
  kpis,
  jobs,
  pipelineStageCounts = PIPELINE_STAGE_COUNTS,
  canViewFinancialTotals = true,
  onSelectJob,
  onNavigateToRegister,
}) => {
  const { showToast } = useToast();
  const [selectedPipelineStage, setSelectedPipelineStage] = useState<string | null>(null);
  const [activeKpiModal, setActiveKpiModal] = useState<KpiDrilldownKey | null>(null);
  const [modalSearch, setModalSearch] = useState('');

  // Filter jobs by selected pipeline stage if any
  const filteredJobs = selectedPipelineStage
    ? jobs.filter((j) => j.currentStatus === selectedPipelineStage)
    : jobs;

  const openDrilldown = (key: KpiDrilldownKey, isFinancial = false) => {
    if (isFinancial && !canViewFinancialTotals) {
      showToast('Access Restricted (RBAC)', 'Financial breakdowns are restricted for your active role.', 'error');
      return;
    }
    setModalSearch('');
    setActiveKpiModal(key);
  };

  const drilldownConfig = useMemo(() => {
    if (!activeKpiModal) return null;

    const configs: Record<
      KpiDrilldownKey,
      {
        title: string;
        subtitle: string;
        summaryLabel: string;
        summaryValue: string;
        metricColHeader: string;
        getMetricValue: (j: JobRecord) => string;
        rows: JobRecord[];
      }
    > = {
      total_jobs: {
        title: 'Total Jobs Registered',
        subtitle: 'Complete list of all Master IDs logged in Renoworld CRM',
        summaryLabel: 'Total Jobs',
        summaryValue: `${kpis.totalJobs} Job${kpis.totalJobs === 1 ? '' : 's'}`,
        metricColHeader: 'Estimated / Quote',
        getMetricValue: (j) => formatINR(j.quotationAmount || 0),
        rows: jobs,
      },
      open_jobs: {
        title: 'Open / Active Jobs',
        subtitle: 'Jobs currently progressing through Quotation, Approval, Execution, or Billing',
        summaryLabel: 'Open Jobs',
        summaryValue: `${kpis.openJobs} Open`,
        metricColHeader: 'Current Balance',
        getMetricValue: (j) => formatINR(j.balanceAmount || 0),
        rows: jobs.filter((j) => j.finalStatus !== 'Closed'),
      },
      closed_jobs: {
        title: 'Closed & Completed Jobs',
        subtitle: 'Jobs formally closed after full work execution and settlement',
        summaryLabel: 'Closed Jobs',
        summaryValue: `${kpis.closedJobs} Closed`,
        metricColHeader: 'Closure Date',
        getMetricValue: (j) => j.closureDate || j.paymentDate || '—',
        rows: jobs.filter((j) => j.finalStatus === 'Closed'),
      },
      quotation_value: {
        title: 'Quotation Value Breakdown',
        subtitle: 'All Master IDs with commercial quotations issued',
        summaryLabel: 'Total Quotation Value',
        summaryValue: formatINR(kpis.quotationValue),
        metricColHeader: 'Quoted Amount (Basic)',
        getMetricValue: (j) => formatINR(j.quotationAmount || 0),
        rows: jobs.filter((j) => (j.quotationAmount || 0) > 0 || Boolean(j.quotationNo)),
      },
      approved_value: {
        title: 'Approved Value Breakdown',
        subtitle: 'Jobs with sanctioned corporate approvals & client POs',
        summaryLabel: 'Total Approved Value',
        summaryValue: formatINR(kpis.approvedValue),
        metricColHeader: 'Approved Amount',
        getMetricValue: (j) => formatINR(j.approvedAmount || 0),
        rows: jobs.filter((j) => (j.approvedAmount || 0) > 0 || j.approvalStatus === 'Approved'),
      },
      invoice_value: {
        title: 'Invoice Value Breakdown',
        subtitle: 'Billed jobs with tax invoices raised',
        summaryLabel: 'Total Invoiced Value',
        summaryValue: formatINR(kpis.invoiceValue),
        metricColHeader: 'Invoice Amount',
        getMetricValue: (j) => formatINR(j.invoiceAmount || 0),
        rows: jobs.filter((j) => (j.invoiceAmount || 0) > 0 || Boolean(j.invoiceNo)),
      },
      received_value: {
        title: 'Received Value Breakdown',
        subtitle: 'Cleared payments, advances, and UTR settlements collected',
        summaryLabel: 'Total Received Value',
        summaryValue: formatINR(kpis.receivedValue),
        metricColHeader: 'Received Amount',
        getMetricValue: (j) => formatINR(j.receivedAmount || 0),
        rows: jobs.filter((j) => (j.receivedAmount || 0) > 0),
      },
      outstanding_balance: {
        title: 'Outstanding Balance Receivables',
        subtitle: 'Jobs with pending balance due for recovery',
        summaryLabel: 'Total Outstanding Balance',
        summaryValue: formatINR(kpis.outstandingBalance),
        metricColHeader: 'Balance Due',
        getMetricValue: (j) => formatINR(j.balanceAmount || 0),
        rows: jobs.filter((j) => (j.balanceAmount || 0) > 0),
      },
    };

    const cfg = configs[activeKpiModal];
    const q = modalSearch.trim().toLowerCase();
    const searchedRows = q
      ? cfg.rows.filter(
          (j) =>
            j.masterId.toLowerCase().includes(q) ||
            (j.quotationNo || '').toLowerCase().includes(q) ||
            (j.invoiceNo || '').toLowerCase().includes(q) ||
            (j.poNo || '').toLowerCase().includes(q) ||
            j.customerName.toLowerCase().includes(q) ||
            j.branchName.toLowerCase().includes(q) ||
            (j.branchCode || '').toLowerCase().includes(q)
        )
      : cfg.rows;

    return { ...cfg, searchedRows };
  }, [activeKpiModal, jobs, kpis, modalSearch]);

  return (
    <div className="space-y-6">
      {/* 8 KPI CARDS IN 2x4 GRID (Every card is clickable & opens full drilldown) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* ROW 1 */}
        {/* 1. Total Jobs */}
        <KpiCard
          label="Total Jobs"
          value={kpis.totalJobs}
          icon={<Users className="w-5 h-5 text-indigo-600" />}
          iconBgColor="bg-indigo-50"
          isActive={activeKpiModal === 'total_jobs'}
          onClick={() => openDrilldown('total_jobs')}
          hasDropdown={true}
          onDropdownClick={() => openDrilldown('total_jobs')}
        />

        {/* 2. Open Jobs */}
        <KpiCard
          label="Open Jobs"
          value={kpis.openJobs}
          icon={<Briefcase className="w-5 h-5 text-purple-600" />}
          iconBgColor="bg-purple-50"
          isActive={activeKpiModal === 'open_jobs'}
          onClick={() => openDrilldown('open_jobs')}
          hasDropdown={true}
          onDropdownClick={() => openDrilldown('open_jobs')}
        />

        {/* 3. Closed Jobs */}
        <KpiCard
          label="Closed Jobs"
          value={kpis.closedJobs}
          icon={<CheckCircle2 className="w-5 h-5 text-emerald-600" />}
          iconBgColor="bg-emerald-50"
          isActive={activeKpiModal === 'closed_jobs'}
          onClick={() => openDrilldown('closed_jobs')}
          hasDropdown={true}
          onDropdownClick={() => openDrilldown('closed_jobs')}
        />

        {/* 4. Quotation Value */}
        <KpiCard
          label="Quotation Value"
          value={canViewFinancialTotals ? formatCompactINR(kpis.quotationValue) : '••••••'}
          icon={canViewFinancialTotals ? <FileText className="w-5 h-5 text-blue-600" /> : <Lock className="w-5 h-5 text-slate-400" />}
          iconBgColor="bg-blue-50"
          isActive={activeKpiModal === 'quotation_value'}
          onClick={() => openDrilldown('quotation_value', true)}
          hasDropdown={canViewFinancialTotals}
          onDropdownClick={() => openDrilldown('quotation_value', true)}
        />

        {/* ROW 2 */}
        {/* 5. Approved Value */}
        <KpiCard
          label="Approved Value"
          value={canViewFinancialTotals ? formatCompactINR(kpis.approvedValue) : '••••••'}
          icon={canViewFinancialTotals ? <CheckCheck className="w-5 h-5 text-sky-600" /> : <Lock className="w-5 h-5 text-slate-400" />}
          iconBgColor="bg-sky-50"
          isActive={activeKpiModal === 'approved_value'}
          onClick={() => openDrilldown('approved_value', true)}
          hasDropdown={canViewFinancialTotals}
          onDropdownClick={() => openDrilldown('approved_value', true)}
        />

        {/* 6. Invoice Value */}
        <KpiCard
          label="Invoice Value"
          value={canViewFinancialTotals ? formatCompactINR(kpis.invoiceValue) : '••••••'}
          icon={canViewFinancialTotals ? <Receipt className="w-5 h-5 text-indigo-600" /> : <Lock className="w-5 h-5 text-slate-400" />}
          iconBgColor="bg-indigo-50"
          isActive={activeKpiModal === 'invoice_value'}
          onClick={() => openDrilldown('invoice_value', true)}
          hasDropdown={canViewFinancialTotals}
          onDropdownClick={() => openDrilldown('invoice_value', true)}
        />

        {/* 7. Received Value */}
        <KpiCard
          label="Received Value"
          value={canViewFinancialTotals ? formatCompactINR(kpis.receivedValue) : '••••••'}
          icon={canViewFinancialTotals ? <Landmark className="w-5 h-5 text-teal-600" /> : <Lock className="w-5 h-5 text-slate-400" />}
          iconBgColor="bg-teal-50"
          isActive={activeKpiModal === 'received_value'}
          onClick={() => openDrilldown('received_value', true)}
          hasDropdown={canViewFinancialTotals}
          onDropdownClick={() => openDrilldown('received_value', true)}
        />

        {/* 8. Outstanding Balance (Warm Amber Highlight: #FEF3C7 / #F59E0B) */}
        <KpiCard
          label="Outstanding Balance"
          value={canViewFinancialTotals ? formatCompactINR(kpis.outstandingBalance) : 'Restricted (RBAC)'}
          icon={canViewFinancialTotals ? <IndianRupee className="w-5 h-5 text-amber-900" /> : <Lock className="w-5 h-5 text-amber-900" />}
          isAmberHighlight={true}
          isActive={activeKpiModal === 'outstanding_balance'}
          onClick={() => openDrilldown('outstanding_balance', true)}
          hasDropdown={canViewFinancialTotals}
          onDropdownClick={() => openDrilldown('outstanding_balance', true)}
        />
      </div>

      {/* 12-STAGE PIPELINE STATUS BREAKDOWN STRIP */}
      <PipelineStatusStrip
        stages={pipelineStageCounts}
        selectedStage={selectedPipelineStage}
        onSelectStage={setSelectedPipelineStage}
      />

      {/* RECENT ACTIVE JOBS TABLE */}
      <RecentJobsTable
        jobs={filteredJobs}
        onSelectJob={onSelectJob}
        onViewAll={onNavigateToRegister}
      />

      {/* Full KPI Box Drilldown Modal */}
      {drilldownConfig && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div
            onClick={() => setActiveKpiModal(null)}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
          />
          <div className="flex min-h-full items-center justify-center p-3 sm:p-6">
            <div className="relative w-full max-w-5xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
              {/* Header */}
              <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold tracking-tight">{drilldownConfig.title}</h3>
                  <p className="text-xs text-slate-300 mt-0.5">{drilldownConfig.subtitle}</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="hidden sm:block text-right pr-3 border-r border-slate-700">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                      {drilldownConfig.summaryLabel}
                    </span>
                    <span className="font-mono text-sm font-extrabold text-emerald-400">
                      {drilldownConfig.summaryValue}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveKpiModal(null)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Close</span>
                  </button>
                </div>
              </div>

              {/* Search & Count Strip */}
              <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[220px] max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={modalSearch}
                    onChange={(e) => setModalSearch(e.target.value)}
                    placeholder="Filter by Master ID, Quote/PO/Invoice No, Client, Branch..."
                    className="w-full pl-9 pr-4 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-slate-600">
                    Showing {drilldownConfig.searchedRows.length} Record
                    {drilldownConfig.searchedRows.length === 1 ? '' : 's'}
                  </span>
                  {onNavigateToRegister && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveKpiModal(null);
                        onNavigateToRegister();
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      <span>Open Master Register</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Drilldown Table */}
              <div className="flex-1 overflow-auto">
                {drilldownConfig.searchedRows.length > 0 ? (
                  <table className="w-full text-left text-xs text-slate-700 border-collapse">
                    <thead className="sticky top-0 bg-slate-100 border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                      <tr>
                        <th className="py-3 px-4">Master ID &amp; Date</th>
                        <th className="py-3 px-4">Client &amp; Branch</th>
                        <th className="py-3 px-4">Quote / PO / Invoice</th>
                        <th className="py-3 px-4">Scope / Requirement</th>
                        <th className="py-3 px-4">Pipeline Status</th>
                        <th className="py-3 px-4 text-right">{drilldownConfig.metricColHeader}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {drilldownConfig.searchedRows.map((job) => (
                        <tr
                          key={job.masterId}
                          onClick={() => {
                            setActiveKpiModal(null);
                            onSelectJob(job);
                          }}
                          className="hover:bg-slate-50 transition-colors cursor-pointer group"
                        >
                          <td className="py-3 px-4 font-mono">
                            <div className="flex items-center gap-1 font-bold text-slate-900 group-hover:text-blue-600">
                              <span>{job.masterId}</span>
                              <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                            <span className="text-[11px] text-slate-500">{job.date || '—'}</span>
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-semibold text-slate-900 block">
                              {job.bankCompanyName || job.customerName}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {job.branchName}
                              {job.branchCode ? ` (${job.branchCode})` : ''}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] space-y-0.5">
                            {job.quotationNo && <span className="block text-indigo-700">QTN: {job.quotationNo}</span>}
                            {job.poNo && <span className="block text-teal-700">PO: {job.poNo}</span>}
                            {job.invoiceNo && <span className="block text-slate-800">INV: {job.invoiceNo}</span>}
                            {!job.quotationNo && !job.poNo && !job.invoiceNo && (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-3 px-4 max-w-[240px] truncate" title={job.requirement}>
                            {job.workDescriptionSummary || job.requirement || '—'}
                          </td>
                          <td className="py-3 px-4">
                            <StatusBadge status={job.currentStatus} variant="chevron" />
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 tabular-nums">
                            {drilldownConfig.getMetricValue(job)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="py-14 text-center text-xs text-slate-400">
                    <p className="text-sm font-semibold text-slate-700">
                      No matching records found for {drilldownConfig.title}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Once jobs or transactions are created in this category, they will appear here automatically.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
