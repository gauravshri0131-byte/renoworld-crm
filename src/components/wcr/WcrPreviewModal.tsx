import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Printer, FileSpreadsheet, FileDown, Mail } from 'lucide-react';
import { JobRecord, QuotationLineItem } from '../../types';
import { RW_MARK_DATA_URI } from '../../data/logoAssets';
import { exportWcrExcel, exportWcrCSV } from '../../utils/excelEngine';
import { generateWcrPDFPayload, downloadBase64File } from '../../utils/pdfEngine';
import { EmailOutputModal } from '../outputs/EmailOutputModal';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';

interface WcrPreviewModalProps {
  job: JobRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

export const WcrDocumentSheet: React.FC<{ job: JobRecord; isPrintPortal?: boolean }> = ({
  job,
  isPrintPortal = false,
}) => {
  const items: QuotationLineItem[] =
    job.quotationItems && job.quotationItems.length > 0
      ? job.quotationItems
      : [
          {
            id: 'wcr-fallback-1',
            sn: 1,
            description: job.workDescriptionSummary || job.requirement || job.serviceType || 'R&M Work',
            hsnCode: '995419',
            uom: 'Nos',
            rcNrc: 'NRC',
            qty: 1,
            unitPrice: 0,
            total: 0,
            grossValue: 0,
          },
        ];

  const branchAddr =
    job.branchAddress ||
    `${job.bankCompanyName || job.customerName} - ${job.branchName}${job.cityState ? `, ${job.cityState}` : ''}`;
  const rawWcrDate = job.wcrDate || job.completionDate || '';
  const wcrDate = /^\d{4}-\d{2}-\d{2}$/.test(rawWcrDate)
    ? `${rawWcrDate.slice(8, 10)}/${rawWcrDate.slice(5, 7)}/${rawWcrDate.slice(0, 4)}`
    : rawWcrDate || '-';
  const branchCode = job.branchCode || '';
  const techName = job.partnerName || job.technicianName || '';
  const wcrRemarks = job.wcrRemarks || job.remarks || '';
  const totalSlots = Math.max(15, items.length);

  return (
    <div
      className={
        isPrintPortal
          ? 'w-full bg-white text-slate-900 p-0'
          : 'w-full max-w-4xl bg-white border-x border-b border-slate-200 rounded-b-2xl p-6 sm:p-10 shadow-2xl text-slate-900'
      }
    >
      {/* Top Header with ONLY 1 Top-Left Rw Logo */}
      <div className="border-b-2 border-slate-900 pb-3 print:pb-2 mb-4 print-avoid-break">
        <div className="flex items-center justify-between gap-3">
          <img
            src={RW_MARK_DATA_URI}
            alt="Renoworld Logo"
            className="h-9 sm:h-11 print:h-9 w-auto object-contain shrink-0"
          />
          <div className="text-center flex-1">
            <p className="text-sm sm:text-base font-extrabold tracking-tight">
              <span className="text-[#FF5C6D]">RENOWORLD </span>
              <span className="text-[#3E91AF]">ENTERPRISES</span>
            </p>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 uppercase tracking-wide mt-0.5">
              R&amp;M Work Completion Certificate (WCR)
            </h2>
          </div>
          <div className="w-14 sm:w-20 shrink-0" />
        </div>
      </div>

      {/* Branch Address + Date DD/MM/YYYY + Branch Code */}
      <div className="grid grid-cols-1 sm:grid-cols-12 print:grid-cols-12 border border-slate-400 mb-4 text-xs print:text-[11px] print-avoid-break">
        <div className="sm:col-span-8 print:col-span-8 p-3 border-b sm:border-b-0 sm:border-r print:border-r border-slate-400 space-y-2 bg-slate-50/40">
          <p className="font-semibold text-slate-900 leading-snug">
            <span className="font-bold">Branch Address -</span> {branchAddr}
          </p>
          <p className="font-mono font-bold text-slate-800">
            Branch Code.- {branchCode || '—'}
          </p>
        </div>
        <div className="sm:col-span-4 print:col-span-4 p-3 flex flex-col justify-center bg-white">
          <p className="text-[11px] font-bold text-slate-600 uppercase">Date DD/MM/YYYY: -</p>
          <p className="font-mono font-bold text-sm text-slate-900 mt-1">{wcrDate}</p>
          <p className="font-mono text-[11px] font-bold text-teal-800 mt-1">
            WCR No: {job.wcrNo || job.quotationNo || job.masterId}
          </p>
        </div>
      </div>

      {/* 15-Slot WCR Table (S.N | Items | OUM | Quantity) */}
      <div className="mb-4 overflow-x-auto print:overflow-visible">
        <table className="w-full border-collapse border border-slate-400 text-xs print:text-[11px]">
          <thead>
            <tr className="bg-slate-100 text-slate-900 font-bold uppercase">
              <th className="border border-slate-400 px-2 py-2 text-center w-14">S.N</th>
              <th className="border border-slate-400 px-3 py-2 text-left">Items</th>
              <th className="border border-slate-400 px-2 py-2 text-center w-24">OUM</th>
              <th className="border border-slate-400 px-2 py-2 text-center w-24">Quantity</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: totalSlots }).map((_, idx) => {
              const item = items[idx];
              return (
                <tr key={item?.id || `slot-${idx}`} className="h-7">
                  <td className="border border-slate-400 px-2 py-1 text-center font-mono">
                    {item ? idx + 1 : ''}
                  </td>
                  <td className="border border-slate-400 px-3 py-1 font-medium text-slate-900">
                    {item ? item.description : ''}
                  </td>
                  <td className="border border-slate-400 px-2 py-1 text-center">
                    {item ? item.uom || 'Nos' : ''}
                  </td>
                  <td className="border border-slate-400 px-2 py-1 text-center font-mono tabular-nums">
                    {item ? item.qty : ''}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Remarks & Signatory Footer */}
      <div className="space-y-6 text-xs print:text-[11px] print-avoid-break">
        <div className="border border-slate-400 p-3 min-h-[60px] bg-slate-50/30">
          <span className="font-bold text-slate-900">Remarks--- </span>
          <span className="text-slate-700">{wcrRemarks}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-6 pt-4">
          <div className="space-y-8">
            <p className="font-bold text-slate-900">Sign &amp; Seal Authorized Signatory</p>
            <div className="border-t border-slate-400 pt-1.5 w-64">
              <p className="font-bold text-slate-800">
                Name Of Authorized signatory
                {job.wcrAuthorizedSignatory ? `: ${job.wcrAuthorizedSignatory}` : ''}
              </p>
            </div>
          </div>

          <div className="space-y-2 sm:text-right print:text-right">
            <p className="font-bold text-slate-900">
              Technician Name-{' '}
              <span className="font-medium underline decoration-dotted">
                {techName || '________________________'}
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const WcrPreviewModal: React.FC<WcrPreviewModalProps> = ({
  job,
  isOpen,
  onClose,
}) => {
  const { saveOutputToVault } = useData();
  const { showToast } = useToast();
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailSelectedIds, setEmailSelectedIds] = useState<string[]>([]);

  if (!isOpen || !job) return null;

  const refLabel = job.quotationNo || job.masterId;
  const resolvedClientName =
    job.clientName && job.clientName !== 'Direct'
      ? `${job.clientName} • ${job.bankCompanyName || job.customerName}`
      : job.bankCompanyName || job.customerName;

  const isElectronShell =
    typeof navigator !== 'undefined' && /Electron/i.test(navigator.userAgent);

  const handleDownloadWcrPdf = () => {
    const payload = generateWcrPDFPayload(job);
    downloadBase64File(payload.base64, payload.fileName, payload.mimeType);
    const saved = saveOutputToVault({
      title: `WCR Certificate PDF — ${refLabel}`,
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      format: 'PDF',
      category: 'WCR Certificate',
      base64: payload.base64,
      sizeBytes: payload.sizeBytes,
      masterId: job.masterId,
      quotationNo: job.quotationNo,
      clientName: resolvedClientName,
    });
    setEmailSelectedIds((prev) => Array.from(new Set([saved.id, ...prev])));
    showToast(
      'WCR Certificate PDF Saved',
      `Downloaded ${payload.fileName} and stored in Saved Outputs Vault.`,
      'success'
    );
  };

  return (
    <>
      <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/55 backdrop-blur-xs print:hidden">
        <div className="min-h-full flex flex-col items-center justify-start p-3 sm:p-6">
          <div className="w-full max-w-4xl bg-white rounded-t-2xl border border-slate-200 px-4 sm:px-6 py-3 flex flex-col gap-2.5 shadow-lg sticky top-0 z-20">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-900">
                  WCR Certificate Print Preview —{' '}
                  <span className="font-mono text-teal-700">{job.masterId}</span>
                </p>
                <p className="text-[11px] text-slate-500">
                  Standalone R&amp;M Work Completion Certificate (WCR) — Print PDF, Export .xlsx/.csv, or Email
                </p>
              </div>

              <button
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold shadow-xs transition cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
                <span>Close</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleDownloadWcrPdf}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Save WCR PDF</span>
              </button>

              {!isElectronShell && (
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg text-xs font-semibold transition cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>OS Print</span>
                </button>
              )}

              <button
                onClick={() => {
                  const payload = exportWcrExcel(job, true);
                  const saved = saveOutputToVault({
                    title: `CSB WCR Excel — ${refLabel}`,
                    fileName: payload.fileName,
                    mimeType: payload.mimeType,
                    format: 'XLSX',
                    category: 'WCR Certificate',
                    base64: payload.base64,
                    sizeBytes: payload.sizeBytes,
                    masterId: job.masterId,
                    quotationNo: job.quotationNo,
                    clientName: resolvedClientName,
                  });
                  setEmailSelectedIds((prev) => Array.from(new Set([saved.id, ...prev])));
                  showToast('WCR Excel Saved', `Saved ${payload.fileName} to Vault.`, 'success');
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-semibold transition cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span>WCR .xlsx</span>
              </button>

              <button
                onClick={() => {
                  const payload = exportWcrCSV(job, true);
                  const saved = saveOutputToVault({
                    title: `CSB WCR CSV — ${refLabel}`,
                    fileName: payload.fileName,
                    mimeType: payload.mimeType,
                    format: 'CSV',
                    category: 'WCR Certificate',
                    base64: payload.base64,
                    sizeBytes: payload.sizeBytes,
                    masterId: job.masterId,
                    quotationNo: job.quotationNo,
                    clientName: resolvedClientName,
                  });
                  setEmailSelectedIds((prev) => Array.from(new Set([saved.id, ...prev])));
                  showToast('WCR CSV Saved', `Saved ${payload.fileName} to Vault.`, 'success');
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded-lg text-xs font-semibold transition cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5 text-sky-600" />
                <span>WCR .csv</span>
              </button>

              <button
                onClick={() => setEmailModalOpen(true)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email WCR</span>
              </button>
            </div>
          </div>

          <WcrDocumentSheet job={job} />
        </div>
      </div>

      <EmailOutputModal
        isOpen={emailModalOpen}
        onClose={() => setEmailModalOpen(false)}
        initialSelectedIds={emailSelectedIds}
        contextJob={job}
      />

      {typeof document !== 'undefined' &&
        createPortal(
          <div id="print-portal-root">
            <WcrDocumentSheet job={job} isPrintPortal />
          </div>,
          document.body
        )}
    </>
  );
};
