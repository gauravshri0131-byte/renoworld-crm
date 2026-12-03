import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FolderArchive,
  Printer,
  FileDown,
  Mail,
  Trash2,
  FileText,
  FileSpreadsheet,
  Search,
  CheckSquare,
  Square,
  HardDrive,
  Sparkles,
  Eye,
  X,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { SavedOutputRecord } from '../../types';
import {
  generateOfficialQuotationPDFPayload,
  generateWcrPDFPayload,
  downloadBase64File,
} from '../../utils/pdfEngine';
import {
  exportOfficialQuotationExcel,
  exportOfficialQuotationCSV,
  exportWcrExcel,
  exportWcrCSV,
  export49ColTrackerExcel,
  export49ColTrackerCSV,
} from '../../utils/excelEngine';
import { EmailOutputModal } from './EmailOutputModal';
import { QuotationPreviewModal } from '../quotations/QuotationPreviewModal';
import { WcrPreviewModal } from '../wcr/WcrPreviewModal';

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatDateTime = (iso: string): string => {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
};

export const SavedOutputsModule: React.FC = () => {
  const {
    savedOutputs,
    jobs,
    saveOutputToVault,
    deleteSavedOutput,
    deleteMultipleSavedOutputs,
  } = useData();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [formatFilter, setFormatFilter] = useState<'ALL' | 'PDF' | 'XLSX' | 'CSV'>('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailInitialIds, setEmailInitialIds] = useState<string[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>(jobs[0]?.masterId || '');

  // Print / Output Visual Preview Modal state
  const [previewOutput, setPreviewOutput] = useState<SavedOutputRecord | null>(null);
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string>('');
  const [previewQuoteJobId, setPreviewQuoteJobId] = useState<string | null>(null);
  const [previewWcrJobId, setPreviewWcrJobId] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!previewOutput || previewOutput.format !== 'PDF') {
      setPreviewBlobUrl('');
      return;
    }
    const binary = atob(previewOutput.contentBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    setPreviewBlobUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [previewOutput]);

  const handleOpenPrintPreview = (out: SavedOutputRecord) => {
    const matchedJob = out.masterId ? jobs.find((j) => j.masterId === out.masterId) : undefined;
    if (matchedJob && out.format === 'PDF') {
      if (out.category === 'WCR Certificate') {
        setPreviewWcrJobId(matchedJob.masterId);
        return;
      }
      if (out.category === 'Quotation') {
        setPreviewQuoteJobId(matchedJob.masterId);
        return;
      }
    }
    setPreviewOutput(out);
  };

  const filteredOutputs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return savedOutputs.filter((item) => {
      if (formatFilter !== 'ALL' && item.format !== formatFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.fileName.toLowerCase().includes(q) ||
        (item.masterId || '').toLowerCase().includes(q) ||
        (item.quotationNo || '').toLowerCase().includes(q) ||
        (item.clientName || '').toLowerCase().includes(q)
      );
    });
  }, [savedOutputs, search, formatFilter]);

  const totalBytes = useMemo(
    () => savedOutputs.reduce((sum, item) => sum + (item.sizeBytes || 0), 0),
    [savedOutputs]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    if (selectedIds.length === filteredOutputs.length && filteredOutputs.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredOutputs.map((o) => o.id));
    }
  };

  const handleDownloadOutput = (out: SavedOutputRecord) => {
    downloadBase64File(out.contentBase64, out.fileName, out.mimeType);
    showToast('Output Downloaded', `Saved ${out.fileName} to your device.`, 'success');
  };

  const handleOpenEmailFor = (ids: string[]) => {
    setEmailInitialIds(ids);
    setEmailModalOpen(true);
  };

  const handleDeleteSingle = (out: SavedOutputRecord) => {
    if (
      !window.confirm(
        `Permanently delete "${out.fileName}" from Saved Outputs Vault? This cannot be undone.`
      )
    ) {
      return;
    }
    deleteSavedOutput(out.id);
    setSelectedIds((prev) => prev.filter((id) => id !== out.id));
    showToast('Output Deleted', `Removed ${out.fileName} from local storage.`, 'info');
  };

  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    if (
      !window.confirm(
        `Permanently delete ${selectedIds.length} selected output file(s) from local storage?`
      )
    ) {
      return;
    }
    deleteMultipleSavedOutputs(selectedIds);
    showToast(
      'Deleted Selected Outputs',
      `Removed ${selectedIds.length} file(s) from Saved Outputs Vault.`,
      'info'
    );
    setSelectedIds([]);
  };

  const handleGenerateBundleToVault = () => {
    const job = jobs.find((j) => j.masterId === selectedJobId) || jobs[0];
    if (!job) {
      showToast('No Jobs Found', 'Create a job or quotation first.', 'info');
      return;
    }

    const pdf = generateOfficialQuotationPDFPayload(job);
    const wcrPdf = generateWcrPDFPayload(job);
    const xlsx = exportOfficialQuotationExcel(job, false);
    const csv = exportOfficialQuotationCSV(job, false);
    const wcrXlsx = exportWcrExcel(job, false);
    const wcrCsv = exportWcrCSV(job, false);
    const trackerXlsx = export49ColTrackerExcel(jobs, false);
    const trackerCsv = export49ColTrackerCSV(jobs, false);

    const savedPdf = saveOutputToVault({
      title: `Quotation PDF — ${job.quotationNo || job.masterId}`,
      fileName: pdf.fileName,
      mimeType: pdf.mimeType,
      format: 'PDF',
      category: 'Quotation',
      base64: pdf.base64,
      sizeBytes: pdf.sizeBytes,
      masterId: job.masterId,
      quotationNo: job.quotationNo,
      clientName:
        job.clientName && job.clientName !== 'Direct'
          ? `${job.clientName} • ${job.bankCompanyName || job.customerName}`
          : job.bankCompanyName || job.customerName,
    });
    saveOutputToVault({
      title: `WCR Certificate PDF — ${job.quotationNo || job.masterId}`,
      fileName: wcrPdf.fileName,
      mimeType: wcrPdf.mimeType,
      format: 'PDF',
      category: 'WCR Certificate',
      base64: wcrPdf.base64,
      sizeBytes: wcrPdf.sizeBytes,
      masterId: job.masterId,
      quotationNo: job.quotationNo,
      clientName:
        job.clientName && job.clientName !== 'Direct'
          ? `${job.clientName} • ${job.bankCompanyName || job.customerName}`
          : job.bankCompanyName || job.customerName,
    });
    saveOutputToVault({
      title: `Quotation Excel — ${job.quotationNo || job.masterId}`,
      fileName: xlsx.fileName,
      mimeType: xlsx.mimeType,
      format: 'XLSX',
      category: 'Quotation',
      base64: xlsx.base64,
      sizeBytes: xlsx.sizeBytes,
      masterId: job.masterId,
      quotationNo: job.quotationNo,
      clientName:
        job.clientName && job.clientName !== 'Direct'
          ? `${job.clientName} • ${job.bankCompanyName || job.customerName}`
          : job.bankCompanyName || job.customerName,
    });
    saveOutputToVault({
      title: `Quotation CSV — ${job.quotationNo || job.masterId}`,
      fileName: csv.fileName,
      mimeType: csv.mimeType,
      format: 'CSV',
      category: 'Quotation',
      base64: csv.base64,
      sizeBytes: csv.sizeBytes,
      masterId: job.masterId,
      quotationNo: job.quotationNo,
      clientName:
        job.clientName && job.clientName !== 'Direct'
          ? `${job.clientName} • ${job.bankCompanyName || job.customerName}`
          : job.bankCompanyName || job.customerName,
    });
    saveOutputToVault({
      title: `CSB WCR Excel — ${job.quotationNo || job.masterId}`,
      fileName: wcrXlsx.fileName,
      mimeType: wcrXlsx.mimeType,
      format: 'XLSX',
      category: 'WCR Certificate',
      base64: wcrXlsx.base64,
      sizeBytes: wcrXlsx.sizeBytes,
      masterId: job.masterId,
      quotationNo: job.quotationNo,
      clientName:
        job.clientName && job.clientName !== 'Direct'
          ? `${job.clientName} • ${job.bankCompanyName || job.customerName}`
          : job.bankCompanyName || job.customerName,
    });
    saveOutputToVault({
      title: `CSB WCR CSV — ${job.quotationNo || job.masterId}`,
      fileName: wcrCsv.fileName,
      mimeType: wcrCsv.mimeType,
      format: 'CSV',
      category: 'WCR Certificate',
      base64: wcrCsv.base64,
      sizeBytes: wcrCsv.sizeBytes,
      masterId: job.masterId,
      quotationNo: job.quotationNo,
      clientName:
        job.clientName && job.clientName !== 'Direct'
          ? `${job.clientName} • ${job.bankCompanyName || job.customerName}`
          : job.bankCompanyName || job.customerName,
    });
    saveOutputToVault({
      title: `49-Column Operational Tracker (${jobs.length} Jobs)`,
      fileName: trackerXlsx.fileName,
      mimeType: trackerXlsx.mimeType,
      format: 'XLSX',
      category: '49-Col Tracker',
      base64: trackerXlsx.base64,
      sizeBytes: trackerXlsx.sizeBytes,
    });
    saveOutputToVault({
      title: `49-Column Operational Tracker CSV (${jobs.length} Jobs)`,
      fileName: trackerCsv.fileName,
      mimeType: trackerCsv.mimeType,
      format: 'CSV',
      category: '49-Col Tracker',
      base64: trackerCsv.base64,
      sizeBytes: trackerCsv.sizeBytes,
    });

    setSelectedIds([savedPdf.id]);
    showToast(
      'Generated & Saved 8 Output Files',
      'Saved Quotation & CSB WCR (PDF/Excel/CSV) + 49-Col Tracker permanently to LocalStorage Vault.',
      'success'
    );
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 bg-indigo-50 border border-indigo-100 rounded-xl shrink-0">
            <FolderArchive className="w-6 h-6 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Saved Outputs Vault & Email Composer (LocalStorage Persistent)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Every exported PDF, Excel, and CSV output is permanently saved in your browser&apos;s{' '}
              <code className="bg-slate-100 px-1 py-0.5 rounded text-[11px]">localStorage</code>{' '}
              and is never erased unless you explicitly click Delete.
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-0.5 rounded-full">
                <HardDrive className="w-3 h-3 text-slate-500" />
                {savedOutputs.length} Saved File(s) • {formatBytes(totalBytes)}
              </span>
              <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full border border-emerald-200">
                Protected from Demo Reset / Blank Mode Clear
              </span>
            </div>
          </div>
        </div>

        {/* Quick Generate All Outputs Bar */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="text-xs bg-white border border-slate-300 rounded-lg px-2.5 py-2 max-w-[230px]"
          >
            {jobs.length === 0 ? (
              <option value="">No jobs available</option>
            ) : (
              jobs.map((j) => (
                <option key={j.masterId} value={j.masterId}>
                  {j.quotationNo || j.masterId} — {j.clientName}
                </option>
              ))
            )}
          </select>

          <button
            type="button"
            onClick={handleGenerateBundleToVault}
            disabled={jobs.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0F172A] hover:bg-slate-800 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Generate & Save All Outputs</span>
          </button>
        </div>
      </div>

      {/* Filters & Bulk Actions */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search file name, client, quotation..."
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg w-64 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex items-center bg-slate-100 rounded-lg p-0.5 text-xs">
              {(['ALL', 'PDF', 'XLSX', 'CSV'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormatFilter(fmt)}
                  className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                    formatFilter === fmt
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleOpenEmailFor(selectedIds)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition cursor-pointer shadow-xs"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>
                {selectedIds.length > 0
                  ? `Prepare Email w/ ${selectedIds.length} File(s)`
                  : 'Open Email Composer'}
              </span>
            </button>

            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={handleDeleteSelected}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Selected ({selectedIds.length})</span>
              </button>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                <th className="py-3 px-4 w-10">
                  <button
                    type="button"
                    onClick={handleToggleSelectAll}
                    className="text-slate-500 hover:text-indigo-600 cursor-pointer"
                    title="Select / Unselect all visible"
                  >
                    {selectedIds.length > 0 && selectedIds.length === filteredOutputs.length ? (
                      <CheckSquare className="w-4 h-4 text-indigo-600" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="py-3 px-2.5">Output File</th>
                <th className="py-3 px-2.5">Format</th>
                <th className="py-3 px-2.5">Category</th>
                <th className="py-3 px-2.5">Client / Quote Ref</th>
                <th className="py-3 px-2.5">Size</th>
                <th className="py-3 px-2.5">Saved On</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredOutputs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <FolderArchive className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p className="font-semibold text-slate-600">No saved outputs in vault yet</p>
                    <p className="text-[11px] mt-1">
                      Export any Quotation PDF / Excel / CSV or Tracker file, or click &ldquo;Generate &amp; Save All Outputs&rdquo; above.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredOutputs.map((out) => {
                  const isChecked = selectedIds.includes(out.id);
                  return (
                    <tr
                      key={out.id}
                      className={`hover:bg-slate-50/80 transition ${
                        isChecked ? 'bg-indigo-50/40' : ''
                      }`}
                    >
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelect(out.id)}
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          {out.format === 'PDF' ? (
                            <FileText className="w-4 h-4 text-rose-600 shrink-0" />
                          ) : (
                            <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                          )}
                          <div>
                            <p className="font-bold text-slate-900">{out.fileName}</p>
                            <p className="text-[11px] text-slate-500">{out.title}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded font-bold text-[10px] ${
                            out.format === 'PDF'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : out.format === 'XLSX'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-sky-50 text-sky-700 border border-sky-200'
                          }`}
                        >
                          {out.format}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-medium">{out.category}</td>
                      <td className="py-3 px-4">
                        {out.clientName ? (
                          <div>
                            <p className="font-semibold text-slate-800">{out.clientName}</p>
                            <p className="text-[10px] font-mono text-slate-500">
                              {out.quotationNo || out.masterId}
                            </p>
                          </div>
                        ) : (
                          <span className="text-slate-400">Multi-Job Export</span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600">
                        {formatBytes(out.sizeBytes)}
                      </td>
                      <td className="py-3 px-4 text-slate-500">{formatDateTime(out.createdAt)}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          {out.format === 'PDF' ? (
                            <button
                              type="button"
                              onClick={() => handleOpenPrintPreview(out)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-700 text-white rounded-lg text-[11px] font-semibold transition cursor-pointer"
                              title="Open Print Preview (shows exact PDF pages before printing)"
                            >
                              <Printer className="w-3 h-3" />
                              <span>Print Preview</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenPrintPreview(out)}
                              className="inline-flex items-center gap-1 px-2 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                              title="Preview Output"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Preview</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDownloadOutput(out)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-[11px] font-semibold transition cursor-pointer"
                            title="Download file to device"
                          >
                            <FileDown className="w-3 h-3" />
                            <span>Download</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenEmailFor([out.id])}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                            title="Email this output with custom body"
                          >
                            <Mail className="w-3 h-3" />
                            <span>Email</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteSingle(out)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                            title="Delete from LocalStorage"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <EmailOutputModal
        isOpen={emailModalOpen}
        onClose={() => setEmailModalOpen(false)}
        initialSelectedIds={emailInitialIds}
      />

      {/* Job-linked Quote Visual Print Preview */}
      <QuotationPreviewModal
        job={previewQuoteJobId ? jobs.find((j) => j.masterId === previewQuoteJobId) || null : null}
        isOpen={Boolean(previewQuoteJobId)}
        onClose={() => setPreviewQuoteJobId(null)}
      />

      {/* Job-linked Standalone WCR Print Preview */}
      <WcrPreviewModal
        job={previewWcrJobId ? jobs.find((j) => j.masterId === previewWcrJobId) || null : null}
        isOpen={Boolean(previewWcrJobId)}
        onClose={() => setPreviewWcrJobId(null)}
      />

      {/* Generic PDF / CSV Visual Print Preview Modal */}
      {previewOutput && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">
                  Print Preview — {previewOutput.fileName}
                </p>
                <p className="text-[11px] text-slate-300 truncate">
                  {previewOutput.title} ({previewOutput.format} • {formatBytes(previewOutput.sizeBytes)})
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownloadOutput(previewOutput)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{previewOutput.format === 'PDF' ? 'Print / Save PDF' : 'Download'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewOutput(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Close</span>
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-100 overflow-auto p-4">
              {previewOutput.format === 'PDF' && previewBlobUrl ? (
                <iframe
                  ref={iframeRef}
                  src={previewBlobUrl}
                  title={previewOutput.fileName}
                  className="w-full h-[70vh] rounded-lg border border-slate-300 bg-white"
                />
              ) : previewOutput.format === 'CSV' ? (
                <pre className="p-4 bg-white border border-slate-200 rounded-xl text-[11px] font-mono text-slate-800 whitespace-pre-wrap overflow-x-auto">
                  {new TextDecoder().decode(
                    Uint8Array.from(atob(previewOutput.contentBase64), (c) => c.charCodeAt(0))
                  )}
                </pre>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-600 space-y-3">
                  <FileSpreadsheet className="w-10 h-10 text-emerald-600 mx-auto" />
                  <p className="font-bold text-slate-900">{previewOutput.fileName}</p>
                  <p>Excel `.xlsx` workbook is ready. Click Download above to open it in Microsoft Excel.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
