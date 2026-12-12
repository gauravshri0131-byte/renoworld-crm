import React, { useMemo, useState, useEffect } from 'react';
import {
  Search,
  MapPin,
  Building2,
  FileText,
  FileSpreadsheet,
  FileDown,
  Printer,
  Mail,
  CheckCircle2,
  Briefcase,
  Receipt,
  CreditCard,
  FolderArchive,
  X,
  Eye,
  Sparkles,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { CustomerBranch, JobRecord, SavedOutputRecord } from '../../types';
import { formatINR } from '../../utils/formatters';
import {
  generateOfficialQuotationPDFPayload,
  downloadBase64File,
} from '../../utils/pdfEngine';
import {
  exportOfficialQuotationExcel,
  exportOfficialQuotationCSV,
  exportCombinedQuotationAndTrackerCSV,
  export49ColTrackerExcel,
  export49ColTrackerCSV,
} from '../../utils/excelEngine';
import { QuotationPreviewModal } from '../quotations/QuotationPreviewModal';
import { WcrPreviewModal } from '../wcr/WcrPreviewModal';
import { EmailOutputModal } from './EmailOutputModal';

interface ClientDocsExplorerProps {
  initialClientQuery?: string;
  onSelectJob?: (job: JobRecord) => void;
}

interface StateDocGroup {
  stateName: string;
  branches: CustomerBranch[];
  jobs: JobRecord[];
  savedDocs: SavedOutputRecord[];
  totalQuoted: number;
  totalInvoiced: number;
}

const normalizeState = (raw?: string): string => {
  if (!raw || !raw.trim()) return 'Unspecified State';
  const cleaned = raw.trim();
  // Capitalize first letter of each word for clean grouping
  return cleaned.replace(/\b\w/g, (c) => c.toUpperCase());
};

const inferStateFromCityState = (cityState?: string): string => {
  if (!cityState || !cityState.trim()) return '';
  const parts = cityState.split(/[,/\-]/).map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return parts[parts.length - 1];
  }
  return parts[0] || '';
};

const resolveJobState = (job: JobRecord, customers: CustomerBranch[]): string => {
  if (job.state && job.state.trim()) return normalizeState(job.state);

  const matchedBranch = customers.find(
    (c) =>
      (job.customerId && c.customerId === job.customerId) ||
      (c.customerName.toLowerCase() === job.customerName.toLowerCase() &&
        c.branchCode.toLowerCase() === job.branchCode.toLowerCase()) ||
      c.branchName.toLowerCase() === job.branchName.toLowerCase()
  );
  if (matchedBranch?.state?.trim()) return normalizeState(matchedBranch.state);

  const inferred = inferStateFromCityState(job.cityState);
  if (inferred) return normalizeState(inferred);

  return 'Unspecified State';
};

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const ClientDocsExplorer: React.FC<ClientDocsExplorerProps> = ({
  initialClientQuery = '',
  onSelectJob,
}) => {
  const { jobs, customers, savedOutputs, saveOutputToVault, deleteJob, deleteSavedOutput } = useData();
  const { showToast } = useToast();

  const [clientQuery, setClientQuery] = useState(initialClientQuery);
  const [previewJob, setPreviewJob] = useState<JobRecord | null>(null);
  const [wcrPreviewJob, setWcrPreviewJob] = useState<JobRecord | null>(null);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailInitialIds, setEmailInitialIds] = useState<string[]>([]);
  const [emailContextJob, setEmailContextJob] = useState<JobRecord | null>(null);

  useEffect(() => {
    if (initialClientQuery) {
      setClientQuery(initialClientQuery);
    }
  }, [initialClientQuery]);

  // Distinct client pills from customers & jobs so user can pick in 1 click
  const quickClients = useMemo(() => {
    const names = new Set<string>();
    customers.forEach((c) => {
      if (c.customerName?.trim()) names.add(c.customerName.trim());
      if (c.clientName?.trim() && c.clientName.trim().toLowerCase() !== 'direct') {
        names.add(c.clientName.trim());
      }
    });
    jobs.forEach((j) => {
      if (j.customerName?.trim()) names.add(j.customerName.trim());
      if (j.bankCompanyName?.trim()) names.add(j.bankCompanyName.trim());
      if (j.clientName?.trim() && j.clientName.trim().toLowerCase() !== 'direct') {
        names.add(j.clientName.trim());
      }
    });
    return Array.from(names).sort();
  }, [customers, jobs]);

  const queryNormalized = clientQuery.trim().toLowerCase();

  // Filter matching branches & jobs; if query is empty, show all grouped by State
  const matchedBranches = useMemo(() => {
    if (!queryNormalized) return customers;
    return customers.filter((c) => {
      const hay = [
        c.customerName,
        c.clientName,
        c.branchName,
        c.branchCode,
        c.customerId,
        c.clientSpoc,
        c.city,
        c.state,
        c.gstin,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(queryNormalized);
    });
  }, [customers, queryNormalized]);

  const matchedJobs = useMemo(() => {
    if (!queryNormalized) return jobs;
    return jobs.filter((j) => {
      const hay = [
        j.customerName,
        j.clientName,
        j.bankCompanyName,
        j.branchName,
        j.branchCode,
        j.customerId,
        j.clientSpoc,
        j.masterId,
        j.quotationNo,
        j.invoiceNo,
        j.poNo,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(queryNormalized);
    });
  }, [jobs, queryNormalized]);

  const matchedJobIds = useMemo(
    () => new Set(matchedJobs.map((j) => j.masterId)),
    [matchedJobs]
  );

  const matchedSavedOutputs = useMemo(() => {
    if (!queryNormalized) return savedOutputs;
    return savedOutputs.filter((out) => {
      if (out.masterId && matchedJobIds.has(out.masterId)) return true;
      const hay = [out.clientName, out.title, out.fileName, out.quotationNo, out.masterId]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(queryNormalized);
    });
  }, [savedOutputs, queryNormalized, matchedJobIds]);

  // Group branches, jobs, and saved outputs by Customer Location {State}
  const stateGroups = useMemo<StateDocGroup[]>(() => {
    const map = new Map<string, StateDocGroup>();

    const ensureGroup = (stateName: string): StateDocGroup => {
      const existing = map.get(stateName);
      if (existing) return existing;
      const created: StateDocGroup = {
        stateName,
        branches: [],
        jobs: [],
        savedDocs: [],
        totalQuoted: 0,
        totalInvoiced: 0,
      };
      map.set(stateName, created);
      return created;
    };

    matchedBranches.forEach((branch) => {
      const stateName = normalizeState(branch.state);
      ensureGroup(stateName).branches.push(branch);
    });

    const jobStateByMasterId = new Map<string, string>();
    matchedJobs.forEach((job) => {
      const stateName = resolveJobState(job, customers);
      jobStateByMasterId.set(job.masterId, stateName);
      const grp = ensureGroup(stateName);
      grp.jobs.push(job);
      grp.totalQuoted += Number(job.quotationAmount) || 0;
      grp.totalInvoiced += Number(job.invoiceAmount) || 0;
    });

    matchedSavedOutputs.forEach((out) => {
      let stateName = '';
      if (out.masterId && jobStateByMasterId.has(out.masterId)) {
        stateName = jobStateByMasterId.get(out.masterId) || '';
      } else if (out.clientName) {
        const b = customers.find(
          (c) =>
            c.customerName.toLowerCase() === out.clientName?.toLowerCase() ||
            (c.clientName || '').toLowerCase() === out.clientName?.toLowerCase()
        );
        if (b?.state) stateName = normalizeState(b.state);
      }
      if (!stateName) {
        stateName = 'General / Multi-State Outputs';
      }
      ensureGroup(stateName).savedDocs.push(out);
    });

    return Array.from(map.values()).sort((a, b) => {
      if (a.stateName === 'General / Multi-State Outputs') return 1;
      if (b.stateName === 'General / Multi-State Outputs') return -1;
      return b.jobs.length - a.jobs.length || a.stateName.localeCompare(b.stateName);
    });
  }, [matchedBranches, matchedJobs, matchedSavedOutputs, customers]);

  const resolveRecipientEmailForJob = (job: JobRecord): string | undefined => {
    const matched = customers.find(
      (c) =>
        (job.customerId && c.customerId === job.customerId) ||
        (c.customerName.toLowerCase() === job.customerName.toLowerCase() &&
          c.branchCode.toLowerCase() === job.branchCode.toLowerCase())
    );
    return matched?.email;
  };

  const handlePrintJobPdfDirect = (job: JobRecord) => {
    const payload = generateOfficialQuotationPDFPayload(job);
    downloadBase64File(payload.base64, payload.fileName, payload.mimeType);
    saveOutputToVault({
      title: `Quotation PDF — ${job.quotationNo || job.masterId}`,
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      format: 'PDF',
      category: 'Quotation',
      base64: payload.base64,
      sizeBytes: payload.sizeBytes,
      masterId: job.masterId,
      quotationNo: job.quotationNo,
      clientName: job.clientName && job.clientName !== 'Direct' ? job.clientName : job.customerName,
      recipientEmail: resolveRecipientEmailForJob(job),
    });
    showToast(
      'Quotation PDF Printed (No Preview)',
      `Saved ${payload.fileName} directly and stored in Vault.`,
      'success'
    );
  };

  const handleExportJobExcel = (job: JobRecord) => {
    const payload = exportOfficialQuotationExcel(job, true);
    saveOutputToVault({
      title: `Quotation Excel — ${job.quotationNo || job.masterId}`,
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      format: 'XLSX',
      category: 'Quotation',
      base64: payload.base64,
      sizeBytes: payload.sizeBytes,
      masterId: job.masterId,
      quotationNo: job.quotationNo,
      clientName: job.customerName,
      recipientEmail: resolveRecipientEmailForJob(job),
    });
    showToast('Quotation .xlsx Downloaded', `${payload.fileName} saved to Vault.`, 'success');
  };

  const handleExportJobCsv = (job: JobRecord) => {
    const payload = exportOfficialQuotationCSV(job, true);
    saveOutputToVault({
      title: `Quotation CSV — ${job.quotationNo || job.masterId}`,
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      format: 'CSV',
      category: 'Quotation',
      base64: payload.base64,
      sizeBytes: payload.sizeBytes,
      masterId: job.masterId,
      quotationNo: job.quotationNo,
      clientName: job.customerName,
      recipientEmail: resolveRecipientEmailForJob(job),
    });
    showToast('Quotation .csv Downloaded', `${payload.fileName} saved to Vault.`, 'success');
  };

  const handleExportStateTracker = (group: StateDocGroup, format: 'XLSX' | 'CSV') => {
    if (group.jobs.length === 0) {
      showToast('No Jobs in State', `No job records exist in ${group.stateName} yet.`, 'info');
      return;
    }
    const labelPrefix = clientQuery.trim() ? `${clientQuery.trim()} (${group.stateName})` : group.stateName;
    if (format === 'XLSX') {
      const payload = export49ColTrackerExcel(group.jobs, true);
      saveOutputToVault({
        title: `49-Col Tracker — ${labelPrefix}`,
        fileName: payload.fileName,
        mimeType: payload.mimeType,
        format: 'XLSX',
        category: '49-Col Tracker',
        base64: payload.base64,
        sizeBytes: payload.sizeBytes,
        clientName: clientQuery.trim() || group.jobs[0]?.customerName,
        recipientEmail: group.branches.find((b) => b.email)?.email,
      });
      showToast('State Tracker Excel Saved', `Exported ${group.jobs.length} job(s) for ${group.stateName}.`, 'success');
    } else {
      const payload = export49ColTrackerCSV(group.jobs, true);
      saveOutputToVault({
        title: `49-Col Tracker CSV — ${labelPrefix}`,
        fileName: payload.fileName,
        mimeType: payload.mimeType,
        format: 'CSV',
        category: '49-Col Tracker',
        base64: payload.base64,
        sizeBytes: payload.sizeBytes,
        clientName: clientQuery.trim() || group.jobs[0]?.customerName,
        recipientEmail: group.branches.find((b) => b.email)?.email,
      });
      showToast('State Tracker CSV Saved', `Exported ${group.jobs.length} job(s) for ${group.stateName}.`, 'success');
    }
  };

  const handleEmailStateBundle = (group: StateDocGroup) => {
    const generatedIds: string[] = [];
    const recipientEmail = group.branches.find((b) => b.email)?.email;

    group.jobs.forEach((job) => {
      const pdf = generateOfficialQuotationPDFPayload(job);
      const savedPdf = saveOutputToVault({
        title: `Quotation PDF — ${job.quotationNo || job.masterId} (${group.stateName})`,
        fileName: pdf.fileName,
        mimeType: pdf.mimeType,
        format: 'PDF',
        category: 'Quotation',
        base64: pdf.base64,
        sizeBytes: pdf.sizeBytes,
        masterId: job.masterId,
        quotationNo: job.quotationNo,
        clientName: job.customerName,
        recipientEmail: resolveRecipientEmailForJob(job) || recipientEmail,
      });
      generatedIds.push(savedPdf.id);
    });

    if (group.jobs.length > 0) {
      const tracker = export49ColTrackerExcel(group.jobs, false);
      const savedTracker = saveOutputToVault({
        title: `State 49-Col Tracker — ${group.stateName} (${group.jobs.length} Jobs)`,
        fileName: tracker.fileName,
        mimeType: tracker.mimeType,
        format: 'XLSX',
        category: '49-Col Tracker',
        base64: tracker.base64,
        sizeBytes: tracker.sizeBytes,
        clientName: clientQuery.trim() || group.jobs[0]?.customerName,
        recipientEmail,
      });
      generatedIds.push(savedTracker.id);
    }

    group.savedDocs.forEach((doc) => {
      if (!generatedIds.includes(doc.id)) generatedIds.push(doc.id);
    });

    setEmailContextJob(group.jobs[0] || null);
    setEmailInitialIds(generatedIds);
    setEmailModalOpen(true);
    showToast(
      `Prepared ${group.stateName} Bundle`,
      `Attached ${generatedIds.length} document(s) ready for email.`,
      'info'
    );
  };

  const handleEmailAllClientDocs = () => {
    if (matchedJobs.length === 0 && matchedSavedOutputs.length === 0) {
      showToast('No Docs Found', 'Try searching a client with active jobs or saved outputs.', 'info');
      return;
    }

    const ids: string[] = [];
    matchedJobs.forEach((job) => {
      const pdf = generateOfficialQuotationPDFPayload(job);
      const saved = saveOutputToVault({
        title: `Quotation PDF — ${job.quotationNo || job.masterId}`,
        fileName: pdf.fileName,
        mimeType: pdf.mimeType,
        format: 'PDF',
        category: 'Quotation',
        base64: pdf.base64,
        sizeBytes: pdf.sizeBytes,
        masterId: job.masterId,
        quotationNo: job.quotationNo,
        clientName: job.customerName,
        recipientEmail: resolveRecipientEmailForJob(job),
      });
      ids.push(saved.id);
    });

    if (matchedJobs.length > 0) {
      const tracker = export49ColTrackerExcel(matchedJobs, false);
      const savedTracker = saveOutputToVault({
        title: `${clientQuery.trim() || 'Client'} 49-Col Tracker (${matchedJobs.length} Jobs)`,
        fileName: tracker.fileName,
        mimeType: tracker.mimeType,
        format: 'XLSX',
        category: '49-Col Tracker',
        base64: tracker.base64,
        sizeBytes: tracker.sizeBytes,
        clientName: clientQuery.trim() || matchedJobs[0]?.customerName,
        recipientEmail: matchedBranches.find((b) => b.email)?.email,
      });
      ids.push(savedTracker.id);
    }

    matchedSavedOutputs.forEach((d) => {
      if (!ids.includes(d.id)) ids.push(d.id);
    });

    setEmailContextJob(matchedJobs[0] || null);
    setEmailInitialIds(ids);
    setEmailModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Search Header Card */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 shadow-subtle space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-indigo-50 border border-indigo-100 rounded-xl shrink-0">
              <MapPin className="w-6 h-6 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                Client Documents Auto-Finder (Grouped by Customer Location / State)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Search any specific client, bank, branch, GSTIN, or SPOC to immediately serve all related Quotations, POs, WCRs, Invoices, Trackers &amp; Saved Outputs grouped automatically by State.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleEmailAllClientDocs}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition cursor-pointer shrink-0"
          >
            <Mail className="w-4 h-4" />
            <span>
              {queryNormalized
                ? `Email All "${clientQuery.trim()}" Docs`
                : 'Email Filtered Client Docs'}
            </span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={clientQuery}
            onChange={(e) => setClientQuery(e.target.value)}
            placeholder="Search specific client (e.g. CSB Bank Ltd, BSH, Bluspring, Indusind Bank, branch code, GSTIN)..."
            className="w-full pl-10 pr-10 py-3 bg-[#F8FAFC] border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
          />
          {clientQuery && (
            <button
              type="button"
              onClick={() => setClientQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              title="Clear client search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Quick Client Selector Pills */}
        {quickClients.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-500 uppercase mr-1 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-indigo-500" /> Quick Clients:
            </span>
            <button
              type="button"
              onClick={() => setClientQuery('')}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                !queryNormalized
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              All Clients ({jobs.length} Jobs)
            </button>
            {quickClients.map((name) => {
              const active = queryNormalized === name.toLowerCase();
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => setClientQuery(name)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:text-indigo-700'
                  }`}
                >
                  {name}
                </button>
              );
            })}
          </div>
        )}

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
            <p className="text-[10px] font-bold uppercase text-slate-500">Customer States</p>
            <p className="text-lg font-bold text-slate-900 tabular-nums">{stateGroups.length}</p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
            <p className="text-[10px] font-bold uppercase text-slate-500">Matched Branches</p>
            <p className="text-lg font-bold text-slate-900 tabular-nums">{matchedBranches.length}</p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
            <p className="text-[10px] font-bold uppercase text-slate-500">Served Job Records</p>
            <p className="text-lg font-bold text-indigo-700 tabular-nums">{matchedJobs.length}</p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
            <p className="text-[10px] font-bold uppercase text-slate-500">Saved Vault Files</p>
            <p className="text-lg font-bold text-emerald-700 tabular-nums">{matchedSavedOutputs.length}</p>
          </div>
        </div>
      </div>

      {/* State-Grouped Document Sections */}
      {stateGroups.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-12 text-center shadow-subtle">
          <Building2 className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-bold text-slate-800">
            No matching client records or documents found for &ldquo;{clientQuery}&rdquo;
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Try searching another client name, bank, branch code, or click &ldquo;All Clients&rdquo; above.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {stateGroups.map((group) => (
            <section
              key={group.stateName}
              className="bg-white rounded-2xl border border-[#E2E8F0] shadow-subtle overflow-hidden"
            >
              {/* State Group Header */}
              <div className="px-5 py-4 bg-gradient-to-r from-slate-900 to-slate-800 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-500/25 border border-indigo-400/40 rounded-full text-xs font-bold text-indigo-100">
                    <MapPin className="w-3.5 h-3.5 text-indigo-300" />
                    <span>{group.stateName}</span>
                  </span>
                  <span className="text-xs text-slate-300 font-medium">
                    {group.branches.length} Branch(es) • {group.jobs.length} Job Record(s) •{' '}
                    {group.savedDocs.length} Vault File(s)
                  </span>
                  {group.totalQuoted > 0 && (
                    <span className="text-[11px] font-mono bg-white/10 px-2 py-0.5 rounded text-emerald-300 font-semibold">
                      Quoted: {formatINR(group.totalQuoted)}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {group.jobs.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleExportStateTracker(group, 'XLSX')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-100 rounded-lg text-xs font-semibold transition cursor-pointer"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>{group.stateName} .xlsx</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportStateTracker(group, 'CSV')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-100 rounded-lg text-xs font-semibold transition cursor-pointer"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        <span>{group.stateName} .csv</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => handleEmailStateBundle(group)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email {group.stateName} Docs</span>
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-5">
                {/* Customer Branch Directory in this State */}
                {group.branches.length > 0 && (
                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-400" />
                      <span>Registered Branches in {group.stateName}</span>
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {group.branches.map((branch) => (
                        <div
                          key={`${branch.customerId}-${branch.branchCode}`}
                          className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col gap-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-slate-900">
                              {branch.customerName} — {branch.branchName}
                            </p>
                            <span className="font-mono text-[10px] font-semibold px-2 py-0.5 bg-white border border-slate-200 rounded text-slate-700">
                              {branch.branchCode}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 line-clamp-2">
                            {branch.address || `${branch.city}, ${branch.state}`}
                          </p>
                          <div className="flex flex-wrap items-center gap-3 pt-1 text-[10px] text-slate-500 font-medium">
                            {branch.gstin && (
                              <span className="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-700">
                                GSTIN: {branch.gstin}
                              </span>
                            )}
                            <span>SPOC: {branch.clientSpoc}</span>
                            {branch.email && <span>{branch.email}</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Auto-Served Job & Lifecycle Documents in this State */}
                {group.jobs.length > 0 && (
                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Auto-Served Quotations, POs, WCRs &amp; Invoices ({group.jobs.length})</span>
                    </h4>

                    <div className="space-y-3">
                      {group.jobs.map((job) => (
                        <div
                          key={job.masterId}
                          className="rounded-xl border border-slate-200 p-4 hover:border-indigo-200 transition bg-white"
                        >
                          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                            {/* Job Metadata */}
                            <div className="space-y-1.5 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => onSelectJob && onSelectJob(job)}
                                  className="inline-flex items-center gap-1 font-mono text-xs font-bold text-indigo-700 hover:underline cursor-pointer"
                                  title="Open 360° Lifecycle Inspector"
                                >
                                  <span>{job.masterId}</span>
                                  <ExternalLink className="w-3 h-3" />
                                </button>
                                <span className="text-xs font-bold text-slate-900">
                                  {job.clientName && job.clientName !== 'Direct'
                                    ? `${job.clientName} • ${job.bankCompanyName || job.customerName}`
                                    : job.customerName}
                                </span>
                                <span className="text-[11px] text-slate-500">
                                  ({job.branchName} • {job.cityState})
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                                  {job.currentStatus}
                                </span>
                              </div>

                              <p className="text-xs text-slate-600 line-clamp-1">
                                {job.workDescriptionSummary || job.requirement}
                              </p>

                              {/* Lifecycle Document Badges */}
                              <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 font-mono font-semibold">
                                  <FileText className="w-3 h-3" />
                                  Quote: {job.quotationNo || 'Draft'} ({formatINR(job.quotationAmount || 0)})
                                </span>

                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-semibold ${
                                    job.poNo || job.approvalStatus === 'Approved'
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                      : 'bg-slate-50 text-slate-500 border-slate-200'
                                  }`}
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  PO: {job.poNo || job.approvalStatus || 'Pending'}
                                </span>

                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-semibold ${
                                    job.wcrStatus === 'Yes'
                                      ? 'bg-teal-50 text-teal-800 border-teal-200'
                                      : 'bg-slate-50 text-slate-500 border-slate-200'
                                  }`}
                                >
                                  <Briefcase className="w-3 h-3" />
                                  WCR: {job.wcrStatus === 'Yes' ? `Yes (${job.wcrDate || job.completionDate || 'Done'})` : 'Pending'}
                                </span>

                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-mono font-semibold ${
                                    job.invoiceNo
                                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                                      : 'bg-slate-50 text-slate-500 border-slate-200'
                                  }`}
                                >
                                  <Receipt className="w-3 h-3" />
                                  Invoice: {job.invoiceNo || 'Not Billed'}
                                </span>

                                {job.utrReference && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-green-50 text-green-800 border border-green-200 font-mono font-semibold">
                                    <CreditCard className="w-3 h-3" />
                                    UTR: {job.utrReference}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* One-Click Auto-Served Output Actions */}
                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => setPreviewJob(job)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-700 text-white rounded-lg text-[11px] font-semibold transition cursor-pointer"
                                title="Open Official Quotation Print Preview"
                              >
                                <Printer className="w-3 h-3" />
                                <span>Print Preview</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setWcrPreviewJob(job)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                                title="Preview & Print Standalone CSB R&M WCR Certificate"
                              >
                                <Eye className="w-3 h-3" />
                                <span>WCR</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handlePrintJobPdfDirect(job)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                                title="Download Official Quotation PDF to Vault"
                              >
                                <FileDown className="w-3 h-3" />
                                <span>.pdf</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleExportJobExcel(job)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                              >
                                <FileSpreadsheet className="w-3 h-3" />
                                <span>.xlsx</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleExportJobCsv(job)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                              >
                                <FileDown className="w-3 h-3" />
                                <span>.csv</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  const payload = exportCombinedQuotationAndTrackerCSV(job, [job], true);
                                  saveOutputToVault({
                                    title: `Quote + Tracker CSV — ${job.quotationNo || job.masterId}`,
                                    fileName: payload.fileName,
                                    mimeType: payload.mimeType,
                                    format: 'CSV',
                                    category: 'Combined Bundle',
                                    base64: payload.base64,
                                    sizeBytes: payload.sizeBytes,
                                    masterId: job.masterId,
                                    quotationNo: job.quotationNo,
                                    clientName: job.customerName,
                                    recipientEmail: resolveRecipientEmailForJob(job),
                                  });
                                  showToast('Combined CSV Saved', `${payload.fileName} downloaded & saved.`, 'success');
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                                title="Download Quotation + 49-Col CSV"
                              >
                                <FileDown className="w-3 h-3" />
                                <span>Bundle</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  const pdf = generateOfficialQuotationPDFPayload(job);
                                  const saved = saveOutputToVault({
                                    title: `Quotation PDF — ${job.quotationNo || job.masterId}`,
                                    fileName: pdf.fileName,
                                    mimeType: pdf.mimeType,
                                    format: 'PDF',
                                    category: 'Quotation',
                                    base64: pdf.base64,
                                    sizeBytes: pdf.sizeBytes,
                                    masterId: job.masterId,
                                    quotationNo: job.quotationNo,
                                    clientName: job.customerName,
                                    recipientEmail: resolveRecipientEmailForJob(job),
                                  });
                                  setEmailContextJob(job);
                                  setEmailInitialIds([saved.id]);
                                  setEmailModalOpen(true);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-[11px] font-semibold transition cursor-pointer"
                              >
                                <Mail className="w-3 h-3" />
                                <span>Email</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `Delete ${job.masterId} (${job.customerName}) and its linked records permanently from CRM & Cloud?`
                                    )
                                  ) {
                                    deleteJob(job.masterId);
                                    showToast(
                                      'Client Record Deleted',
                                      `${job.masterId} removed from Client Docs & Master Register.`,
                                      'info'
                                    );
                                  }
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                                title="Delete this Master ID record permanently"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Previously Saved Outputs in Vault for this State */}
                {group.savedDocs.length > 0 && (
                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                      <FolderArchive className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Stored Vault Outputs for {group.stateName} ({group.savedDocs.length})</span>
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {group.savedDocs.map((doc) => (
                        <div
                          key={doc.id}
                          className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-800 truncate">{doc.fileName}</p>
                            <p className="text-[10px] text-slate-500">
                              {doc.format} • {doc.category} • {formatBytes(doc.sizeBytes)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                const linkedJob = group.jobs.find((j) => j.masterId === doc.masterId);
                                if (doc.format === 'PDF' && linkedJob) {
                                  if (doc.category === 'WCR Certificate') {
                                    setWcrPreviewJob(linkedJob);
                                  } else {
                                    setPreviewJob(linkedJob);
                                  }
                                  return;
                                }
                                downloadBase64File(doc.contentBase64, doc.fileName, doc.mimeType);
                                showToast('Output Downloaded', `Saved ${doc.fileName}.`, 'success');
                              }}
                              className="px-2.5 py-1 bg-slate-900 hover:bg-slate-700 text-white rounded text-[11px] font-semibold cursor-pointer"
                            >
                              {doc.format === 'PDF' ? 'Print Preview' : 'Download'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEmailContextJob(
                                  group.jobs.find((j) => j.masterId === doc.masterId) || group.jobs[0] || null
                                );
                                setEmailInitialIds([doc.id]);
                                setEmailModalOpen(true);
                              }}
                              className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded text-[11px] font-semibold cursor-pointer"
                            >
                              Email
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Delete saved document "${doc.fileName}" permanently?`)) {
                                  deleteSavedOutput(doc.id);
                                  showToast('Document Deleted', `${doc.fileName} removed from Vault & Cloud.`, 'info');
                                }
                              }}
                              className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded transition cursor-pointer"
                              title="Delete saved output file"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          ))}
        </div>
      )}

      <QuotationPreviewModal
        job={previewJob}
        isOpen={Boolean(previewJob)}
        onClose={() => setPreviewJob(null)}
      />

      <WcrPreviewModal
        job={wcrPreviewJob}
        isOpen={Boolean(wcrPreviewJob)}
        onClose={() => setWcrPreviewJob(null)}
      />

      <EmailOutputModal
        isOpen={emailModalOpen}
        onClose={() => setEmailModalOpen(false)}
        initialSelectedIds={emailInitialIds}
        contextJob={emailContextJob}
      />
    </div>
  );
};
