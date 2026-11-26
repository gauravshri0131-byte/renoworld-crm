import React, { useState } from 'react';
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
} from 'lucide-react';
import { KpiCard } from './KpiCard';
import { PipelineStatusStrip } from './PipelineStatusStrip';
import { RecentJobsTable } from './RecentJobsTable';
import { JobRecord, DashboardKpis, PipelineStatus } from '../../types';
import { formatCompactINR } from '../../utils/formatters';
import { PIPELINE_STAGE_COUNTS } from '../../data/mockData';
import { useToast } from '../../context/ToastContext';

interface ManagementDashboardProps {
  kpis: DashboardKpis;
  jobs: JobRecord[];
  pipelineStageCounts?: { stage: PipelineStatus; count: number }[];
  canViewFinancialTotals?: boolean;
  onSelectJob: (job: JobRecord) => void;
  onNavigateToRegister?: () => void;
}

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

  // Filter jobs by selected pipeline stage if any
  const filteredJobs = selectedPipelineStage
    ? jobs.filter((j) => j.currentStatus === selectedPipelineStage)
    : jobs;

  return (
    <div className="space-y-6">
      {/* 8 KPI CARDS IN 2x4 GRID (Matching Mockup B) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* ROW 1 */}
        {/* 1. Total Jobs */}
        <KpiCard
          label="Total Jobs"
          value={kpis.totalJobs}
          icon={<Users className="w-5 h-5 text-indigo-600" />}
          iconBgColor="bg-indigo-50"
        />

        {/* 2. Open Jobs */}
        <KpiCard
          label="Open Jobs"
          value={kpis.openJobs}
          icon={<Briefcase className="w-5 h-5 text-purple-600" />}
          iconBgColor="bg-purple-50"
        />

        {/* 3. Closed Jobs */}
        <KpiCard
          label="Closed Jobs"
          value={kpis.closedJobs}
          icon={<CheckCircle2 className="w-5 h-5 text-emerald-600" />}
          iconBgColor="bg-emerald-50"
        />

        {/* 4. Quotation Value */}
        <KpiCard
          label="Quotation Value"
          value={canViewFinancialTotals ? formatCompactINR(kpis.quotationValue) : '••••••'}
          icon={canViewFinancialTotals ? <FileText className="w-5 h-5 text-blue-600" /> : <Lock className="w-5 h-5 text-slate-400" />}
          iconBgColor="bg-blue-50"
          hasDropdown={canViewFinancialTotals && kpis.quotationValue > 0}
          onDropdownClick={() => showToast('Quotation Total', `Total commercial estimates: ₹${kpis.quotationValue.toLocaleString('en-IN')}`, 'info')}
        />

        {/* ROW 2 */}
        {/* 5. Approved Value */}
        <KpiCard
          label="Approved Value"
          value={canViewFinancialTotals ? formatCompactINR(kpis.approvedValue) : '••••••'}
          icon={canViewFinancialTotals ? <CheckCheck className="w-5 h-5 text-sky-600" /> : <Lock className="w-5 h-5 text-slate-400" />}
          iconBgColor="bg-sky-50"
        />

        {/* 6. Invoice Value */}
        <KpiCard
          label="Invoice Value"
          value={canViewFinancialTotals ? formatCompactINR(kpis.invoiceValue) : '••••••'}
          icon={canViewFinancialTotals ? <Receipt className="w-5 h-5 text-indigo-600" /> : <Lock className="w-5 h-5 text-slate-400" />}
          iconBgColor="bg-indigo-50"
        />

        {/* 7. Received Value */}
        <KpiCard
          label="Received Value"
          value={canViewFinancialTotals ? formatCompactINR(kpis.receivedValue) : '••••••'}
          icon={canViewFinancialTotals ? <Landmark className="w-5 h-5 text-teal-600" /> : <Lock className="w-5 h-5 text-slate-400" />}
          iconBgColor="bg-teal-50"
        />

        {/* 8. Outstanding Balance (Warm Amber Highlight: #FEF3C7 / #F59E0B) */}
        <KpiCard
          label="Outstanding Balance"
          value={canViewFinancialTotals ? formatCompactINR(kpis.outstandingBalance) : 'Restricted (RBAC)'}
          icon={canViewFinancialTotals ? <IndianRupee className="w-5 h-5 text-amber-900" /> : <Lock className="w-5 h-5 text-amber-900" />}
          isAmberHighlight={true}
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
    </div>
  );
};
