import React, { useState } from 'react';
import {
  ClipboardCheck,
  Plus,
  Search,
  Printer,
  FileSpreadsheet,
  FileDown,
  Mail,
  Edit2,
  Trash2,
  X,
  Check,
  Lock,
  Copy,
  AlertTriangle,
  Paperclip,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import {
  JobRecord,
  QuotationLineItem,
  WcrStatus,
  WcrAttachment,
  WCR_STATUSES,
  UOM_OPTIONS,
} from '../../types';
import { exportWcrExcel, exportWcrCSV } from '../../utils/excelEngine';
import { generateWcrPDFPayload } from '../../utils/pdfEngine';
import { WcrPreviewModal } from './WcrPreviewModal';
import { WcrAttachmentsField } from './WcrAttachmentsField';
import { EmailOutputModal } from '../outputs/EmailOutputModal';

interface WcrCertificatesModuleProps {
  onSelectJob: (job: JobRecord) => void;
  canManageWcr?: boolean;
}

const createEmptyWcrItem = (sn: number): QuotationLineItem => ({
  id: `wcr-item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  sn,
  description: '',
  hsnCode: '995419',
  uom: 'Nos',
  rcNrc: 'NRC',
  qty: 1,
  unitPrice: 0,
  total: 0,
  grossValue: 0,
});

export const WcrCertificatesModule: React.FC<WcrCertificatesModuleProps> = ({
  onSelectJob,
  canManageWcr = true,
}) => {
  const {
    jobs,
    addJob,
    saveWcrCertificate,
    deleteJob,
    incompleteWcrJob,
    saveOutputToVault,
    generateNextMasterId,
    generateNextQuotationNo,
  } = useData();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Yes' | 'No'>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [previewJob, setPreviewJob] = useState<JobRecord | null>(null);
  const [emailJob, setEmailJob] = useState<JobRecord | null>(null);
  const [emailInitialIds, setEmailInitialIds] = useState<string[]>([]);

  // Form state (Date intentionally blank by default & strictly mandatory!)
  const [selectedMasterId, setSelectedMasterId] = useState('');
  const [wcrNo, setWcrNo] = useState('');
  const [newClientName, setNewClientName] = useState('');
  const [newBranchName, setNewBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [branchAddress, setBranchAddress] = useState('');
  const [wcrDate, setWcrDate] = useState('');
  const [wcrStatus, setWcrStatus] = useState<WcrStatus>('Yes');
  const [technicianName, setTechnicianName] = useState('');
  const [wcrAuthorizedSignatory, setWcrAuthorizedSignatory] = useState('');
  const [wcrRemarks, setWcrRemarks] = useState('');
  const [wcrItems, setWcrItems] = useState<QuotationLineItem[]>([]);
  const [wcrAttachments, setWcrAttachments] = useState<WcrAttachment[]>([]);

  const hydrateFromJob = (target: JobRecord) => {
    setSelectedMasterId(target.masterId);
    setWcrNo(target.wcrNo || target.quotationNo || generateNextQuotationNo());
    setBranchCode(target.branchCode || '');
    setBranchAddress(
      target.branchAddress ||
        `${target.bankCompanyName || target.customerName} - ${target.branchName}${target.cityState ? `, ${target.cityState}` : ''}`
    );
    setWcrDate(target.wcrDate || '');
    setWcrStatus(target.wcrStatus || 'No');
    setTechnicianName(target.partnerName || target.technicianName || '');
    setWcrAuthorizedSignatory(target.wcrAuthorizedSignatory || '');
    setWcrRemarks(target.wcrRemarks || '');
    setWcrAttachments(target.wcrAttachments || []);

    if (target.quotationItems && target.quotationItems.length > 0) {
      setWcrItems(target.quotationItems.map((it) => ({ ...it })));
    } else {
      setWcrItems([
        {
          ...createEmptyWcrItem(1),
          description: target.workDescriptionSummary || target.requirement || '',
        },
      ]);
    }
  };

  const handleOpenModal = (targetJob?: JobRecord) => {
    // Enforce single-active-WCR lock: if creating a new WCR (no targetJob passed) and a previous WCR is incomplete, open the pending WCR & warn
    if (!targetJob && incompleteWcrJob) {
      showToast(
        'Complete Previous WCR First',
        `WCR ${incompleteWcrJob.wcrNo || incompleteWcrJob.quotationNo || incompleteWcrJob.masterId} is still pending completion. Opening it so you can verify & complete it before creating a new WCR.`,
        'info'
      );
      hydrateFromJob(incompleteWcrJob);
      setIsModalOpen(true);
      return;
    }

    const jobToEdit = targetJob || (jobs.length > 0 ? jobs[0] : null);
    if (jobToEdit) {
      hydrateFromJob(jobToEdit);
    } else {
      setSelectedMasterId('__NEW__');
      setWcrNo(generateNextQuotationNo());
      setNewClientName('');
      setNewBranchName('');
      setBranchCode('');
      setBranchAddress('');
      setWcrDate('');
      setWcrStatus('Yes');
      setTechnicianName('');
      setWcrAuthorizedSignatory('');
      setWcrRemarks('');
      setWcrItems([createEmptyWcrItem(1)]);
      setWcrAttachments([]);
    }
    setIsModalOpen(true);
  };

  const handleJobSelect = (mId: string) => {
    if (
      incompleteWcrJob &&
      mId !== incompleteWcrJob.masterId
    ) {
      showToast(
        'Previous WCR Incomplete',
        `You cannot create another WCR until previous WCR ${incompleteWcrJob.wcrNo || incompleteWcrJob.quotationNo || incompleteWcrJob.masterId} is completed & verified (Status = Yes).`,
        'error'
      );
      return;
    }
    if (mId === '__NEW__') {
      setSelectedMasterId('__NEW__');
      setWcrNo(generateNextQuotationNo());
      setNewClientName('');
      setNewBranchName('');
      setBranchCode('');
      setBranchAddress('');
      setWcrDate('');
      setWcrStatus('Yes');
      setTechnicianName('');
      setWcrAuthorizedSignatory('');
      setWcrRemarks('');
      setWcrItems([createEmptyWcrItem(1)]);
      setWcrAttachments([]);
      return;
    }
    const matched = jobs.find((j) => j.masterId === mId);
    if (matched) hydrateFromJob(matched);
    else setSelectedMasterId(mId);
  };

  const handleLoadItemsFromJob = () => {
    const matched = jobs.find((j) => j.masterId === selectedMasterId);
    if (!matched || !matched.quotationItems || matched.quotationItems.length === 0) {
      showToast('No Job BOQ Items', 'Selected job does not have saved BOQ items yet.', 'info');
      return;
    }
    setWcrItems(matched.quotationItems.map((it) => ({ ...it })));
    showToast('Loaded Items', `Copied ${matched.quotationItems.length} item(s) into WCR form.`, 'success');
  };

  const handleItemChange = (
    idx: number,
    field: keyof QuotationLineItem,
    value: string | number
  ) => {
    setWcrItems((prev) =>
      prev.map((it, i) => (i === idx ? { ...it, [field]: value } : it))
    );
  };

  const saveWcrAndOptionallyPreview = (openPreview = false) => {
    if (incompleteWcrJob && selectedMasterId !== incompleteWcrJob.masterId) {
      showToast(
        'Complete Previous WCR First',
        `Cannot create another WCR while ${incompleteWcrJob.wcrNo || incompleteWcrJob.quotationNo || incompleteWcrJob.masterId} is incomplete.`,
        'error'
      );
      return;
    }

    if (!wcrDate.trim()) {
      showToast(
        'WCR Date Required',
        'Please enter the WCR Certificate Date before proceeding.',
        'error'
      );
      return;
    }

    const cleanItems = wcrItems
      .filter((it) => it.description.trim().length > 0)
      .map((it, idx) => ({ ...it, sn: idx + 1 }));

    let finalJobForPreview: JobRecord | undefined;

    if (selectedMasterId === '__NEW__') {
      if (!newClientName.trim() || !newBranchName.trim()) {
        showToast(
          'Client & Branch Required',
          'Please enter Client / Bank Name and Branch Location.',
          'error'
        );
        return;
      }

      const effectiveWcr = wcrNo.trim() || generateNextQuotationNo(wcrDate);
      const created = addJob({
        date: wcrDate,
        callReceivedDate: wcrDate,
        customerId: 'NA',
        clientName: 'Direct',
        bankCompanyName: newClientName.trim(),
        customerName: newClientName.trim(),
        branchName: newBranchName.trim(),
        branchCode: branchCode.trim(),
        branchAddress: branchAddress.trim() || newBranchName.trim(),
        cityState: newBranchName.trim(),
        serviceType: 'Repair & Maintenance',
        requirement: cleanItems[0]?.description || 'R&M Work Completion Certificate',
        priority: 'Medium',
        assignedTo: technicianName || 'Field Engineer',
        clientSpoc: wcrAuthorizedSignatory || 'Branch Manager',
        contactPhone: '',
        currentStatus: wcrStatus === 'Yes' ? 'Completed' : 'Work In Progress',
        workStatus: wcrStatus === 'Yes' ? 'Completed' : 'In Progress',
        wcrNo: effectiveWcr,
        quotationNo: effectiveWcr,
        wcrStatus,
        wcrDate,
        technicianName,
        partnerName: technicianName,
        wcrAuthorizedSignatory,
        wcrRemarks,
        wcrAttachments,
        quotationItems: cleanItems,
      });

      finalJobForPreview = created;
      showToast(
        'WCR Certificate Created',
        `WCR ${effectiveWcr} saved for ${created.masterId} (${newClientName.trim()}).`,
        'success'
      );
    } else {
      const effectiveWcr = wcrNo.trim() || undefined;
      saveWcrCertificate({
        masterId: selectedMasterId,
        wcrNo: effectiveWcr,
        wcrDate,
        branchCode: branchCode.trim(),
        branchAddress,
        technicianName,
        wcrAuthorizedSignatory,
        wcrStatus,
        wcrRemarks,
        wcrAttachments,
        quotationItems: cleanItems,
      });

      const target = jobs.find((j) => j.masterId === selectedMasterId);
      if (target) {
        finalJobForPreview = {
          ...target,
          wcrNo: effectiveWcr || target.wcrNo || target.quotationNo,
          wcrDate,
          branchCode: branchCode.trim(),
          branchAddress,
          technicianName,
          partnerName: technicianName,
          wcrAuthorizedSignatory,
          wcrStatus,
          wcrRemarks,
          wcrAttachments,
          quotationItems: cleanItems,
        };
      }

      showToast(
        'WCR Certificate Saved',
        `Updated WCR ${effectiveWcr || selectedMasterId}.`,
        'success'
      );
    }

    setIsModalOpen(false);
    if (openPreview && finalJobForPreview) {
      setPreviewJob(finalJobForPreview);
    }
  };

  const wcrList = jobs.filter(
    (j) =>
      Boolean(j.wcrNo) ||
      Boolean(j.quotationNo) ||
      Boolean(j.wcrDate) ||
      j.wcrStatus === 'Yes' ||
      Boolean(j.wcrRemarks) ||
      Boolean(j.wcrAuthorizedSignatory) ||
      j.workStatus === 'Completed'
  );

  const filteredList = (wcrList.length > 0 ? wcrList : jobs).filter((j) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      j.masterId.toLowerCase().includes(q) ||
      (j.wcrNo || j.quotationNo || '').toLowerCase().includes(q) ||
      j.customerName.toLowerCase().includes(q) ||
      j.branchName.toLowerCase().includes(q) ||
      (j.branchCode || '').toLowerCase().includes(q) ||
      (j.technicianName || j.partnerName || '').toLowerCase().includes(q);
    const matchesStatus =
      statusFilter === 'ALL' || (j.wcrStatus || 'No') === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const verifiedCount = jobs.filter((j) => j.wcrStatus === 'Yes').length;
  const pendingCount = jobs.filter((j) => j.wcrStatus !== 'Yes').length;

  const resolveClientName = (j: JobRecord) =>
    j.clientName && j.clientName !== 'Direct'
      ? `${j.clientName} • ${j.bankCompanyName || j.customerName}`
      : j.bankCompanyName || j.customerName;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <ClipboardCheck className="w-5 h-5 text-teal-600" />
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              WCR Certificates (Separate R&amp;M Completion Section)
            </h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 font-semibold border border-teal-200">
              CSB Format Standalone
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Create, manage, preview, and print R&amp;M Work Completion Certificates (WCR) independently from Quotations.
          </p>
        </div>

        {canManageWcr ? (
          <button
            onClick={() => handleOpenModal(incompleteWcrJob || undefined)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium transition shadow-xs cursor-pointer ${
              incompleteWcrJob
                ? 'bg-amber-600 hover:bg-amber-700 text-white'
                : 'bg-[#0F172A] hover:bg-slate-800 text-white'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>
              {incompleteWcrJob
                ? `Complete Pending WCR (${incompleteWcrJob.wcrNo || incompleteWcrJob.quotationNo || incompleteWcrJob.masterId})`
                : 'Create / Edit WCR Certificate'}
            </span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 text-slate-500 rounded-lg text-xs font-medium border border-slate-200">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            <span>WCR Editing Restricted</span>
          </div>
        )}
      </div>

      {/* Single-Active-WCR Enforcement Banner */}
      {incompleteWcrJob && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-950">
              <p className="font-bold">
                Sequential WCR Lock Active — Pending WCR:{' '}
                <span className="font-mono">{incompleteWcrJob.wcrNo || incompleteWcrJob.quotationNo || incompleteWcrJob.masterId}</span>
              </p>
              <p className="text-amber-800 mt-0.5">
                Complete and mark this WCR as &ldquo;Yes — Signed &amp; Verified&rdquo; before creating another WCR.
              </p>
            </div>
          </div>
          {canManageWcr && (
            <button
              type="button"
              onClick={() => handleOpenModal(incompleteWcrJob)}
              className="px-3.5 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-lg text-xs font-bold shrink-0 cursor-pointer"
            >
              Open &amp; Complete WCR
            </button>
          )}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <span className="text-xs text-slate-500 font-medium">Total WCR Records</span>
          <p className="font-mono text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {wcrList.length}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <span className="text-xs text-slate-500 font-medium">Signed &amp; Verified (Yes)</span>
          <p className="font-mono text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {verifiedCount}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <span className="text-xs text-slate-500 font-medium">Pending WCR</span>
          <p className="font-mono text-2xl font-bold text-amber-700 mt-1 tabular-nums">
            {pendingCount}
          </p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Master ID, Client, Branch, Code, Technician..."
            className="w-full pl-9 pr-4 py-2 bg-white border border-[#E2E8F0] rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'Yes' | 'No')}
          className="px-3 py-2 bg-white border border-[#E2E8F0] rounded-xl text-xs text-slate-700 font-medium"
        >
          <option value="ALL">All WCR Statuses</option>
          <option value="Yes">Verified (Yes)</option>
          <option value="No">Pending (No)</option>
        </select>
      </div>

      {/* WCR Table */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-subtle overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600 border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4">WCR / Quote No. &amp; Master ID</th>
                <th className="py-3.5 px-4">Client &amp; Branch</th>
                <th className="py-3.5 px-4">Branch Code</th>
                <th className="py-3.5 px-4">WCR Date</th>
                <th className="py-3.5 px-4">Items &amp; Files</th>
                <th className="py-3.5 px-4">Technician</th>
                <th className="py-3.5 px-4">WCR Status</th>
                <th className="py-3.5 px-4 text-right">Preview / Export / Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredList.length > 0 ? (
                filteredList.map((j) => (
                  <tr
                    key={j.masterId}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    onClick={() => onSelectJob(j)}
                  >
                    <td className="py-3.5 px-4 font-mono">
                      <span className="font-bold text-teal-800 block">
                        {j.wcrNo || j.quotationNo || j.masterId}
                      </span>
                      <span className="text-[11px] font-semibold text-indigo-700">{j.masterId}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-900 block">
                        {resolveClientName(j)}
                      </span>
                      <span className="text-[11px] text-slate-500">{j.branchName}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-700">
                      {j.branchCode || '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-700">
                      {j.wcrDate || '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 font-mono text-[11px] font-semibold">
                          {j.quotationItems?.length || 0} Items
                        </span>
                        {(j.wcrAttachments?.length || 0) > 0 && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-mono text-[10px] font-semibold">
                            <Paperclip className="w-2.5 h-2.5" />
                            {j.wcrAttachments?.length}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {j.partnerName || j.technicianName || '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded text-[11px] font-semibold border ${
                          j.wcrStatus === 'Yes'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {j.wcrStatus === 'Yes' ? 'Verified (Yes)' : 'Pending (No)'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setPreviewJob(j)}
                          className="p-1.5 text-slate-800 hover:bg-slate-100 rounded-md transition cursor-pointer"
                          title="Print Preview WCR Certificate"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            const payload = exportWcrExcel(j, true);
                            saveOutputToVault({
                              title: `CSB WCR Excel — ${j.masterId}`,
                              fileName: payload.fileName,
                              mimeType: payload.mimeType,
                              format: 'XLSX',
                              category: 'WCR Certificate',
                              base64: payload.base64,
                              sizeBytes: payload.sizeBytes,
                              masterId: j.masterId,
                              quotationNo: j.quotationNo,
                              clientName: resolveClientName(j),
                            });
                            showToast('WCR .xlsx Saved', `Saved ${payload.fileName}.`, 'success');
                          }}
                          className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-md transition cursor-pointer"
                          title="Download WCR Excel (.xlsx)"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            const payload = exportWcrCSV(j, true);
                            saveOutputToVault({
                              title: `CSB WCR CSV — ${j.masterId}`,
                              fileName: payload.fileName,
                              mimeType: payload.mimeType,
                              format: 'CSV',
                              category: 'WCR Certificate',
                              base64: payload.base64,
                              sizeBytes: payload.sizeBytes,
                              masterId: j.masterId,
                              quotationNo: j.quotationNo,
                              clientName: resolveClientName(j),
                            });
                            showToast('WCR .csv Saved', `Saved ${payload.fileName}.`, 'success');
                          }}
                          className="p-1.5 text-sky-600 hover:bg-sky-50 rounded-md transition cursor-pointer"
                          title="Download WCR CSV"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            const payload = generateWcrPDFPayload(j);
                            const saved = saveOutputToVault({
                              title: `WCR Certificate PDF — ${j.masterId}`,
                              fileName: payload.fileName,
                              mimeType: payload.mimeType,
                              format: 'PDF',
                              category: 'WCR Certificate',
                              base64: payload.base64,
                              sizeBytes: payload.sizeBytes,
                              masterId: j.masterId,
                              quotationNo: j.quotationNo,
                              clientName: resolveClientName(j),
                            });
                            setEmailInitialIds([saved.id]);
                            setEmailJob(j);
                          }}
                          className="p-1.5 text-violet-600 hover:bg-violet-50 rounded-md transition cursor-pointer"
                          title="Email WCR Certificate"
                        >
                          <Mail className="w-3.5 h-3.5" />
                        </button>
                        {canManageWcr && (
                          <>
                            <button
                              onClick={() => handleOpenModal(j)}
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition cursor-pointer"
                              title="Edit WCR Certificate"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                const label = j.wcrNo || j.quotationNo || j.masterId;
                                if (
                                  window.confirm(
                                    `Delete WCR Certificate ${label} (${j.customerName}) permanently from CRM & Cloud?`
                                  )
                                ) {
                                  deleteJob(j.masterId);
                                  showToast(
                                    'WCR Deleted',
                                    `WCR ${label} removed from CRM & Cloud.`,
                                    'info'
                                  );
                                }
                              }}
                              className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition cursor-pointer"
                              title="Delete WCR Certificate"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-14 text-center text-xs text-slate-400">
                    <ClipboardCheck className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p className="text-sm font-semibold text-slate-700">No WCR certificates created yet</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Click &ldquo;Create / Edit WCR Certificate&rdquo; above to fill items, UOM, quantities, and print WCR.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Separate WCR Preview Modal */}
      <WcrPreviewModal
        job={previewJob}
        isOpen={Boolean(previewJob)}
        onClose={() => setPreviewJob(null)}
      />

      {/* Email WCR Modal */}
      <EmailOutputModal
        isOpen={Boolean(emailJob)}
        onClose={() => setEmailJob(null)}
        initialSelectedIds={emailInitialIds}
        contextJob={emailJob}
      />

      {/* Create / Edit Standalone WCR Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div
            onClick={() => setIsModalOpen(false)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
          />
          <div className="flex min-h-full items-center justify-center p-3 sm:p-6">
            <div className="relative w-full max-w-4xl bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 sm:p-7">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Standalone R&amp;M Work Completion Certificate (WCR) Builder
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Independent CSB WCR form — enter Branch Code, mandatory Date, Technician, and Item/OUM/Quantity rows.
                  </p>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Close</span>
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="md:col-span-4">
                    <label className="block text-[11px] font-semibold uppercase text-slate-600 mb-1">
                      Linked Job (Master ID) <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={selectedMasterId}
                      onChange={(e) => handleJobSelect(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-800"
                    >
                      {jobs.map((j) => (
                        <option key={j.masterId} value={j.masterId}>
                          {j.masterId} — {j.customerName} ({j.branchName})
                        </option>
                      ))}
                      <option value="__NEW__">
                        + Create New Job + WCR (Auto ID: {generateNextMasterId(wcrDate || undefined)})
                      </option>
                    </select>
                  </div>

                  <div className="md:col-span-3">
                    <label className="block text-[11px] font-semibold uppercase text-slate-600 mb-1">
                      WCR No. (= Quote No.)
                    </label>
                    <input
                      type="text"
                      value={wcrNo}
                      onChange={(e) => setWcrNo(e.target.value)}
                      placeholder="Same as Quotation No."
                      className="w-full px-3 py-2 bg-teal-50/50 border border-teal-200 rounded-lg text-xs font-mono font-bold text-teal-900"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-semibold uppercase text-slate-600 mb-1">
                      Branch Code
                    </label>
                    <input
                      type="text"
                      value={branchCode}
                      onChange={(e) => setBranchCode(e.target.value)}
                      placeholder="Editable Code"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-900"
                    />
                  </div>

                  <div className="md:col-span-3">
                    <label className="block text-[11px] font-semibold uppercase text-slate-600 mb-1">
                      WCR Date <span className="text-rose-500">* Mandatory</span>
                    </label>
                    <input
                      type="date"
                      value={wcrDate}
                      onChange={(e) => setWcrDate(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:border-slate-900"
                      required
                    />
                  </div>

                  {selectedMasterId === '__NEW__' && (
                    <>
                      <div className="md:col-span-6">
                        <label className="block text-[11px] font-semibold text-indigo-700 mb-1">
                          Client / Bank Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={newClientName}
                          onChange={(e) => setNewClientName(e.target.value)}
                          placeholder="e.g. CSB Bank Ltd"
                          className="w-full px-3 py-2 bg-white border border-indigo-300 rounded-lg text-xs font-semibold text-slate-900"
                        />
                      </div>
                      <div className="md:col-span-6">
                        <label className="block text-[11px] font-semibold text-indigo-700 mb-1">
                          Branch Location <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={newBranchName}
                          onChange={(e) => setNewBranchName(e.target.value)}
                          placeholder="e.g. Paschim Vihar, Delhi"
                          className="w-full px-3 py-2 bg-white border border-indigo-300 rounded-lg text-xs font-semibold text-slate-900"
                        />
                      </div>
                    </>
                  )}

                  <div className="md:col-span-12">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Branch Address (Printed on WCR Sheet)
                    </label>
                    <input
                      type="text"
                      value={branchAddress}
                      onChange={(e) => setBranchAddress(e.target.value)}
                      placeholder="Full branch address for WCR header..."
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"
                    />
                  </div>

                  <div className="md:col-span-4">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Technician Name
                    </label>
                    <input
                      type="text"
                      value={technicianName}
                      onChange={(e) => setTechnicianName(e.target.value)}
                      placeholder="e.g. Suresh"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"
                    />
                  </div>

                  <div className="md:col-span-4">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Authorized Signatory Name
                    </label>
                    <input
                      type="text"
                      value={wcrAuthorizedSignatory}
                      onChange={(e) => setWcrAuthorizedSignatory(e.target.value)}
                      placeholder="Signatory Name"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"
                    />
                  </div>

                  <div className="md:col-span-4">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      WCR Sign-off Status
                    </label>
                    <select
                      value={wcrStatus}
                      onChange={(e) => setWcrStatus(e.target.value as WcrStatus)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
                    >
                      {WCR_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st === 'Yes' ? 'Yes — Signed & Verified' : 'No — Pending'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Items / OUM / Quantity Table */}
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="bg-slate-100/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      WCR Items, OUM &amp; Quantity ({wcrItems.length})
                    </span>
                    <div className="flex items-center gap-2">
                      {selectedMasterId !== '__NEW__' && (
                        <button
                          type="button"
                          onClick={handleLoadItemsFromJob}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 rounded-md text-[11px] font-semibold cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copy Items from Job BOQ</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setWcrItems([...wcrItems, createEmptyWcrItem(wcrItems.length + 1)])}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0F172A] hover:bg-slate-800 text-white rounded-md text-[11px] font-semibold cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add Item Row</span>
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto max-h-64 overflow-y-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500 font-bold">
                        <tr>
                          <th className="py-2 px-2 text-center w-12">S.N</th>
                          <th className="py-2 px-2">Items</th>
                          <th className="py-2 px-2 w-28">OUM</th>
                          <th className="py-2 px-2 w-24 text-right">Quantity</th>
                          <th className="py-2 px-2 w-10"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {wcrItems.map((it, idx) => (
                          <tr key={it.id}>
                            <td className="py-1.5 px-2 text-center font-mono text-slate-500">
                              {idx + 1}
                            </td>
                            <td className="py-1.5 px-2">
                              <input
                                type="text"
                                value={it.description}
                                onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                                placeholder="e.g. Ladder / Electrician visit charge..."
                                className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-xs text-slate-900"
                              />
                            </td>
                            <td className="py-1.5 px-2">
                              <select
                                value={it.uom}
                                onChange={(e) => handleItemChange(idx, 'uom', e.target.value)}
                                className="w-full px-2 py-1.5 border border-slate-200 rounded text-xs bg-white text-slate-800"
                              >
                                {UOM_OPTIONS.map((u) => (
                                  <option key={u} value={u}>
                                    {u}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-1.5 px-2">
                              <input
                                type="number"
                                min="0"
                                step="any"
                                value={it.qty}
                                onChange={(e) => handleItemChange(idx, 'qty', Number(e.target.value))}
                                className="w-full px-2 py-1.5 border border-slate-200 rounded text-xs font-mono text-right text-slate-900"
                              />
                            </td>
                            <td className="py-1.5 px-2 text-center">
                              <button
                                type="button"
                                onClick={() =>
                                  setWcrItems(wcrItems.filter((_, i) => i !== idx))
                                }
                                className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Remarks
                  </label>
                  <input
                    type="text"
                    value={wcrRemarks}
                    onChange={(e) => setWcrRemarks(e.target.value)}
                    placeholder="Site completion remarks..."
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"
                  />
                </div>

                {/* Attachable Option (Photos & Signed WCR PDFs) */}
                <WcrAttachmentsField
                  attachments={wcrAttachments}
                  onChange={setWcrAttachments}
                  title="Attach Signed WCR PDFs / Site Photos"
                />

                <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => saveWcrAndOptionallyPreview(true)}
                    className="flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Save &amp; Print Preview WCR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => saveWcrAndOptionallyPreview(false)}
                    className="flex items-center gap-1.5 px-5 py-2 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save WCR Certificate</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
