import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Mail,
  Paperclip,
  Send,
  FileDown,
  Share2,
  Copy,
  Check,
  Plus,
  ExternalLink,
  AlertCircle,
  FileText,
  FileSpreadsheet,
} from 'lucide-react';
import { JobRecord, SavedOutputRecord } from '../../types';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { calculateQuotationBoqTotals } from '../../data/mockData';
import { generateOfficialQuotationPDFPayload } from '../../utils/pdfEngine';
import {
  exportOfficialQuotationExcel,
  exportOfficialQuotationCSV,
  export49ColTrackerCSV,
  export49ColTrackerExcel,
  exportCombinedQuotationAndTrackerCSV,
} from '../../utils/excelEngine';
import {
  savedOutputToFile,
  downloadEmlDraft,
  buildMailtoUrl,
  buildGmailComposeUrl,
  buildOutlookWebComposeUrl,
  canNativeShareFiles,
} from '../../utils/emailBuilder';

interface EmailOutputModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSelectedIds?: string[];
  contextJob?: JobRecord | null;
}

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatInr = (val: number) =>
  `Rs. ${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(val || 0)}`;

export const EmailOutputModal: React.FC<EmailOutputModalProps> = ({
  isOpen,
  onClose,
  initialSelectedIds = [],
  contextJob = null,
}) => {
  const { savedOutputs, jobs, customers, saveOutputToVault } = useData();
  const { showToast } = useToast();

  const [selectedIds, setSelectedIds] = useState<string[]>(initialSelectedIds);
  const [toEmail, setToEmail] = useState('');
  const [ccEmail, setCcEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [autoDownloadOnWebmail, setAutoDownloadOnWebmail] = useState(true);
  const [copiedBody, setCopiedBody] = useState(false);

  const resolveJobEmail = (job: JobRecord | null): string => {
    if (!job) return '';
    const matched = customers.find(
      (c) =>
        (job.customerId && c.customerId === job.customerId) ||
        (c.customerName === job.customerName && c.branchCode === job.branchCode)
    );
    return matched?.email || '';
  };

  // Sync defaults when opening
  useEffect(() => {
    if (!isOpen) return;

    setSelectedIds(initialSelectedIds);

    if (contextJob) {
      const qNo = contextJob.quotationNo || contextJob.masterId;
      const clientEmail = resolveJobEmail(contextJob);
      const boqTotals = calculateQuotationBoqTotals(
        contextJob.quotationItems,
        contextJob.gstType || 'IGST',
        contextJob.roundOff || 0
      );
      const grandTotal =
        boqTotals.totalQuoteAmount > 0 ? boqTotals.totalQuoteAmount : contextJob.quotationAmount || 0;
      const clientLabel =
        contextJob.clientName && contextJob.clientName !== 'Direct'
          ? `${contextJob.clientName} (${contextJob.bankCompanyName || contextJob.customerName})`
          : contextJob.customerName;

      setToEmail(clientEmail);
      setCcEmail('');
      setSubject(
        `Quotation ${qNo} - ${clientLabel}${contextJob.cityState ? ` (${contextJob.cityState})` : ''} | Renoworld Enterprises`
      );
      setBody(
        [
          `Dear ${contextJob.clientSpoc || 'Sir/Madam'},`,
          ``,
          `Greetings from Renoworld Enterprises.`,
          ``,
          `Please find attached the quotation and related operational documents for ${clientLabel}${contextJob.branchName ? ` - ${contextJob.branchName}` : ''}:`,
          `- Quotation No: ${qNo}`,
          `- Master Job ID: ${contextJob.masterId}`,
          `- Work Description: ${contextJob.workDescriptionSummary || contextJob.requirement || 'Repairs & Maintenance Services'}`,
          `- Total Amount (Incl. GST): ${formatInr(grandTotal)}`,
          ``,
          `Kindly review and share your approval / Purchase Order (PO) at your earliest convenience.`,
          ``,
          `Warm regards,`,
          `Renoworld Enterprises`,
        ].join('\n')
      );
    } else {
      const firstSelected = savedOutputs.find((o) => initialSelectedIds.includes(o.id));
      const matchedEmail = firstSelected?.recipientEmail || '';
      setToEmail(matchedEmail);
      setCcEmail('');
      setSubject(
        firstSelected
          ? `${firstSelected.title} | Renoworld Enterprises`
          : `CRM Output Documents | Renoworld Enterprises`
      );
      setBody(
        [
          `Dear Sir/Madam,`,
          ``,
          `Greetings from Renoworld Enterprises.`,
          ``,
          `Please find attached the requested CRM output files for your review.`,
          ``,
          `Kindly let us know if you need any further details.`,
          ``,
          `Warm regards,`,
          `Renoworld Enterprises`,
        ].join('\n')
      );
    }
  }, [isOpen, contextJob, initialSelectedIds]);

  const selectedOutputs = useMemo<SavedOutputRecord[]>(
    () => savedOutputs.filter((item) => selectedIds.includes(item.id)),
    [savedOutputs, selectedIds]
  );

  const shareFiles = useMemo(
    () => selectedOutputs.map((out) => savedOutputToFile(out)),
    [selectedOutputs]
  );

  const supportsNativeShare = useMemo(
    () => shareFiles.length > 0 && canNativeShareFiles(shareFiles),
    [shareFiles]
  );

  if (!isOpen) return null;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const quickGenerateAndAttach = (
    kind: 'PDF' | 'QUOTE_XLSX' | 'QUOTE_CSV' | 'TRACKER_XLSX' | 'TRACKER_CSV' | 'COMBINED_CSV'
  ) => {
    if (kind === 'PDF' && contextJob) {
      const payload = generateOfficialQuotationPDFPayload(contextJob);
      const saved = saveOutputToVault({
        title: `Quotation PDF — ${contextJob.quotationNo || contextJob.masterId}`,
        fileName: payload.fileName,
        mimeType: payload.mimeType,
        format: 'PDF',
        category: 'Quotation',
        base64: payload.base64,
        sizeBytes: payload.sizeBytes,
        masterId: contextJob.masterId,
        quotationNo: contextJob.quotationNo,
        clientName: contextJob.clientName || contextJob.customerName,
        recipientEmail: resolveJobEmail(contextJob),
      });
      setSelectedIds((prev) => Array.from(new Set([...prev, saved.id])));
      showToast('Attached Quote PDF', `${saved.fileName} saved to Vault & attached.`, 'success');
      return;
    }

    if (kind === 'QUOTE_XLSX' && contextJob) {
      const payload = exportOfficialQuotationExcel(contextJob, false);
      const saved = saveOutputToVault({
        title: `Quotation Excel — ${contextJob.quotationNo || contextJob.masterId}`,
        fileName: payload.fileName,
        mimeType: payload.mimeType,
        format: 'XLSX',
        category: 'Quotation',
        base64: payload.base64,
        sizeBytes: payload.sizeBytes,
        masterId: contextJob.masterId,
        quotationNo: contextJob.quotationNo,
        clientName: contextJob.clientName || contextJob.customerName,
        recipientEmail: resolveJobEmail(contextJob),
      });
      setSelectedIds((prev) => Array.from(new Set([...prev, saved.id])));
      showToast('Attached Quote Excel', `${saved.fileName} saved to Vault & attached.`, 'success');
      return;
    }

    if (kind === 'QUOTE_CSV' && contextJob) {
      const payload = exportOfficialQuotationCSV(contextJob, false);
      const saved = saveOutputToVault({
        title: `Quotation CSV — ${contextJob.quotationNo || contextJob.masterId}`,
        fileName: payload.fileName,
        mimeType: payload.mimeType,
        format: 'CSV',
        category: 'Quotation',
        base64: payload.base64,
        sizeBytes: payload.sizeBytes,
        masterId: contextJob.masterId,
        quotationNo: contextJob.quotationNo,
        clientName: contextJob.clientName || contextJob.customerName,
        recipientEmail: resolveJobEmail(contextJob),
      });
      setSelectedIds((prev) => Array.from(new Set([...prev, saved.id])));
      showToast('Attached Quote CSV', `${saved.fileName} saved to Vault & attached.`, 'success');
      return;
    }

    if (kind === 'COMBINED_CSV' && contextJob) {
      const payload = exportCombinedQuotationAndTrackerCSV(contextJob, jobs, false);
      const saved = saveOutputToVault({
        title: `Combined Quote + 49-Col Tracker — ${contextJob.quotationNo || contextJob.masterId}`,
        fileName: payload.fileName,
        mimeType: payload.mimeType,
        format: 'CSV',
        category: 'Combined Bundle',
        base64: payload.base64,
        sizeBytes: payload.sizeBytes,
        masterId: contextJob.masterId,
        quotationNo: contextJob.quotationNo,
        clientName: contextJob.clientName || contextJob.customerName,
        recipientEmail: resolveJobEmail(contextJob),
      });
      setSelectedIds((prev) => Array.from(new Set([...prev, saved.id])));
      showToast('Attached Combined CSV', `${saved.fileName} saved to Vault & attached.`, 'success');
      return;
    }

    if (kind === 'TRACKER_XLSX') {
      const payload = export49ColTrackerExcel(jobs, false);
      const saved = saveOutputToVault({
        title: `49-Column Operational Tracker (${jobs.length} Jobs)`,
        fileName: payload.fileName,
        mimeType: payload.mimeType,
        format: 'XLSX',
        category: '49-Col Tracker',
        base64: payload.base64,
        sizeBytes: payload.sizeBytes,
      });
      setSelectedIds((prev) => Array.from(new Set([...prev, saved.id])));
      showToast('Attached 49-Col Tracker (.xlsx)', `${saved.fileName} saved & attached.`, 'success');
      return;
    }

    if (kind === 'TRACKER_CSV') {
      const payload = export49ColTrackerCSV(jobs, false);
      const saved = saveOutputToVault({
        title: `49-Column Operational Tracker CSV (${jobs.length} Jobs)`,
        fileName: payload.fileName,
        mimeType: payload.mimeType,
        format: 'CSV',
        category: '49-Col Tracker',
        base64: payload.base64,
        sizeBytes: payload.sizeBytes,
      });
      setSelectedIds((prev) => Array.from(new Set([...prev, saved.id])));
      showToast('Attached 49-Col Tracker (.csv)', `${saved.fileName} saved & attached.`, 'success');
    }
  };

  const handleOpenEmlDraft = () => {
    const fileName = downloadEmlDraft({
      to: toEmail.trim(),
      cc: ccEmail.trim(),
      subject: subject.trim() || 'Renoworld Enterprises Document',
      body,
      attachments: selectedOutputs,
    });
    showToast(
      'Email Draft (.eml) Ready',
      `Downloaded ${fileName} with ${selectedOutputs.length} embedded attachment(s). Double-click it to open directly in Outlook / Mail / Thunderbird!`,
      'success'
    );
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({
        title: subject.trim() || 'Renoworld Enterprises Documents',
        text: `To: ${toEmail || '(select recipient)'}\nSubject: ${subject}\n\n${body}`,
        files: shareFiles,
      });
      showToast('Shared via Email / Mail App', 'Opened system share sheet with attached files.', 'success');
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        showToast(
          'Share Not Supported Here',
          'Use "Open Draft with Attachments (.eml)" or Webmail launchers below.',
          'info'
        );
      }
    }
  };

  const triggerAttachmentDownloadsIfEnabled = () => {
    if (!autoDownloadOnWebmail || selectedOutputs.length === 0) return;
    selectedOutputs.forEach((out) => {
      const byteCharacters = atob(out.contentBase64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const blob = new Blob([new Uint8Array(byteNumbers)], { type: out.mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = out.fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });
  };

  const handleCopyBody = async () => {
    try {
      await navigator.clipboard.writeText(body);
      setCopiedBody(true);
      setTimeout(() => setCopiedBody(false), 2000);
      showToast('Copied Email Body', 'Custom email body copied to clipboard.', 'success');
    } catch {
      showToast('Copy Failed', 'Please select and copy the text manually.', 'error');
    }
  };

  const handleOpenWebmail = (provider: 'gmail' | 'outlook' | 'mailto') => {
    triggerAttachmentDownloadsIfEnabled();
    const params = {
      to: toEmail.trim(),
      cc: ccEmail.trim(),
      subject: subject.trim(),
      body,
    };
    const url =
      provider === 'gmail'
        ? buildGmailComposeUrl(params)
        : provider === 'outlook'
        ? buildOutlookWebComposeUrl(params)
        : buildMailtoUrl(params);

    if (provider === 'mailto') {
      window.location.href = url;
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }

    showToast(
      provider === 'gmail'
        ? 'Opened Gmail Compose'
        : provider === 'outlook'
        ? 'Opened Outlook Web Compose'
        : 'Opened Default Mail App',
      selectedOutputs.length > 0 && autoDownloadOnWebmail
        ? `${selectedOutputs.length} attachment(s) downloaded to your device so you can drop them straight into the compose window.`
        : 'Compose window opened with recipient, subject, and custom body pre-filled.',
      'info'
    );
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl overflow-hidden my-4">
        {/* Header with Top-Right Red Close Button */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/20 border border-indigo-400/30 rounded-lg">
              <Mail className="w-4 h-4 text-indigo-300" />
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-tight">
                Prepare Email & Open in Email App (Zero Server Needed)
              </h3>
              <p className="text-[11px] text-slate-300">
                Select saved CRM outputs, customize your email body, and launch directly into your email app with attachments.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold shadow-xs transition cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>Close</span>
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 max-h-[82vh] overflow-y-auto">
          {/* Left: Recipient, Subject, Body */}
          <div className="lg:col-span-7 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  To (Recipient Email)
                </label>
                <input
                  type="email"
                  value={toEmail}
                  onChange={(e) => setToEmail(e.target.value)}
                  placeholder="client@company.com"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  CC (Optional, comma-separated)
                </label>
                <input
                  type="text"
                  value={ccEmail}
                  onChange={(e) => setCcEmail(e.target.value)}
                  placeholder="manager@renoworld.com"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Email Subject
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Enter email subject..."
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[11px] font-bold text-slate-600 uppercase">
                  Custom Email Body
                </label>
                <button
                  type="button"
                  onClick={handleCopyBody}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                >
                  {copiedBody ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedBody ? 'Copied' : 'Copy Body'}</span>
                </button>
              </div>
              <textarea
                rows={10}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full px-3 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed font-sans"
                placeholder="Write your custom email message here..."
              />
            </div>
          </div>

          {/* Right: Attachments Checklist + Quick Generate */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Paperclip className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Attachments ({selectedOutputs.length} selected)</span>
                </span>
                {savedOutputs.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIds(
                        selectedIds.length === savedOutputs.length
                          ? []
                          : savedOutputs.map((o) => o.id)
                      )
                    }
                    className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                  >
                    {selectedIds.length === savedOutputs.length ? 'Unselect All' : 'Select All'}
                  </button>
                )}
              </div>

              {/* Quick Generate & Attach Chips */}
              <div className="mb-3 pb-2.5 border-b border-slate-200">
                <p className="text-[10px] font-semibold text-slate-500 uppercase mb-1.5">
                  Quick-Generate & Attach Fresh Output:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {contextJob && (
                    <>
                      <button
                        type="button"
                        onClick={() => quickGenerateAndAttach('PDF')}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded text-[11px] font-semibold cursor-pointer"
                      >
                        <Plus className="w-3 h-3" /> Quote .pdf
                      </button>
                      <button
                        type="button"
                        onClick={() => quickGenerateAndAttach('QUOTE_XLSX')}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-[11px] font-semibold cursor-pointer"
                      >
                        <Plus className="w-3 h-3" /> Quote .xlsx
                      </button>
                      <button
                        type="button"
                        onClick={() => quickGenerateAndAttach('QUOTE_CSV')}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-white hover:bg-sky-50 text-sky-700 border border-sky-200 rounded text-[11px] font-semibold cursor-pointer"
                      >
                        <Plus className="w-3 h-3" /> Quote .csv
                      </button>
                      <button
                        type="button"
                        onClick={() => quickGenerateAndAttach('COMBINED_CSV')}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 rounded text-[11px] font-semibold cursor-pointer"
                      >
                        <Plus className="w-3 h-3" /> Quote + Tracker
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => quickGenerateAndAttach('TRACKER_XLSX')}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-[11px] font-semibold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> 49-Col .xlsx
                  </button>
                  <button
                    type="button"
                    onClick={() => quickGenerateAndAttach('TRACKER_CSV')}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-white hover:bg-sky-50 text-sky-700 border border-sky-200 rounded text-[11px] font-semibold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> 49-Col .csv
                  </button>
                </div>
              </div>

              {/* Saved Outputs List */}
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {savedOutputs.length === 0 ? (
                  <div className="text-center py-6 text-slate-400 text-xs">
                    No outputs saved in Vault yet. Use the quick buttons above to generate & attach outputs immediately!
                  </div>
                ) : (
                  savedOutputs.map((out) => {
                    const checked = selectedIds.includes(out.id);
                    return (
                      <label
                        key={out.id}
                        className={`flex items-start gap-2 p-2 rounded-lg border cursor-pointer transition ${
                          checked
                            ? 'bg-indigo-50/70 border-indigo-300'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelect(out.id)}
                          className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            {out.format === 'PDF' ? (
                              <FileText className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                            ) : (
                              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            )}
                            <span className="text-xs font-semibold text-slate-800 truncate">
                              {out.fileName}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500 truncate">
                            {out.category} • {formatBytes(out.sizeBytes)}
                          </p>
                        </div>
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            {/* Info Box */}
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-[11px] text-amber-900 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">How Attachments Work Without an Email Server:</p>
                <p className="mt-0.5 leading-relaxed">
                  <strong>.eml Draft</strong> embeds all checked files directly inside one email draft that opens straight in Outlook, Thunderbird, or Apple Mail with attachments ready. On phones, <strong>Share via Mail App</strong> attaches files directly. For <strong>Gmail / Outlook Web</strong>, checked files download automatically so you can drop them into the compose window.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Action Bar */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={autoDownloadOnWebmail}
              onChange={(e) => setAutoDownloadOnWebmail(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Auto-download checked attachments when opening Gmail / Outlook Web</span>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleOpenEmlDraft}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-xs transition cursor-pointer"
              title="Downloads a ready-to-send .eml email file with all attachments embedded inside"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Open Draft w/ Attachments (.eml)</span>
            </button>

            {supportsNativeShare && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-xs transition cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share via Mail App</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleOpenWebmail('gmail')}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold transition cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open in Gmail</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenWebmail('outlook')}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-sky-50 text-sky-700 border border-sky-200 rounded-lg text-xs font-semibold transition cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Outlook Web</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenWebmail('mailto')}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Default Mail App</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
