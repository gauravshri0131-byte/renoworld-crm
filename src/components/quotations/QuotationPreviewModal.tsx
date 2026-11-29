import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Printer, FileSpreadsheet, FileDown, Layers, Mail, ClipboardCheck, FileText } from 'lucide-react';
import { JobRecord, QuotationLineItem, GstType } from '../../types';
import {
  RENOWORLD_COMPANY,
  DEFAULT_QUOTATION_TERMS,
  calculateQuotationBoqTotals,
} from '../../data/mockData';
import { RW_MARK_DATA_URI } from '../../data/logoAssets';
import { formatNumberIN } from '../../utils/formatters';
import {
  exportOfficialQuotationExcel,
  exportOfficialQuotationCSV,
  exportCombinedQuotationAndTrackerCSV,
  exportWcrExcel,
  exportWcrCSV,
} from '../../utils/excelEngine';
import {
  generateOfficialQuotationPDFPayload,
  generateWcrPDFPayload,
  generateCombinedQuoteAndWcrPDFPayload,
  downloadBase64File,
} from '../../utils/pdfEngine';
import { EmailOutputModal } from '../outputs/EmailOutputModal';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';

export type PreviewDocumentMode = 'quotation' | 'wcr' | 'both';

interface QuotationPreviewModalProps {
  job: JobRecord | null;
  isOpen: boolean;
  onClose: () => void;
  initialMode?: PreviewDocumentMode;
}

const QuotationDocumentSheet: React.FC<{ job: JobRecord; isPrintPortal?: boolean }> = ({
  job,
  isPrintPortal = false,
}) => {
  const items: QuotationLineItem[] =
    job.quotationItems && job.quotationItems.length > 0
      ? job.quotationItems
      : [
          {
            id: 'fallback-1',
            sn: 1,
            description: job.requirement || job.serviceType || 'Facility Work Execution',
            hsnCode: '995419',
            uom: 'LS',
            rcNrc: 'NRC',
            qty: 1,
            unitPrice: Number(job.quotationAmount) || Number(job.basicAmount) || 0,
            total: Number(job.quotationAmount) || Number(job.basicAmount) || 0,
            grossValue: Number(job.quotationAmount) || Number(job.basicAmount) || 0,
          },
        ];

  const stateStr = (job.state || job.cityState || '').toLowerCase();
  const effectiveGstType: GstType =
    job.gstType || (stateStr.includes('rajasthan') ? 'CGST_SGST' : 'IGST');
  const totals = calculateQuotationBoqTotals(items, effectiveGstType, job.roundOff || 0);
  const terms = job.quotationTerms || DEFAULT_QUOTATION_TERMS;
  const dashAmt = '₹ -';

  return (
    <div
      className={
        isPrintPortal
          ? 'w-full bg-white text-slate-900 p-0'
          : 'w-full max-w-4xl bg-white border-x border-b border-slate-200 rounded-b-2xl p-6 sm:p-10 shadow-2xl text-slate-900'
      }
    >
      {/* Title & Company Header with Top-Left & Top-Right Rw Logos */}
      <div className="border-b-2 border-slate-900 pb-3 print:pb-2 mb-3.5 print:mb-2 print-avoid-break">
        <div className="flex items-center justify-between gap-3 mb-2 print:mb-1">
          <img
            src={RW_MARK_DATA_URI}
            alt="Renoworld Logo Left"
            className="h-9 sm:h-11 print:h-9 w-auto object-contain shrink-0"
          />
          <div className="text-center flex-1">
            <p className="text-[11px] font-bold tracking-[0.25em] text-slate-500 uppercase">
              QUOTATION
            </p>
            <h1 className="text-xl sm:text-2xl print:text-xl font-extrabold tracking-tight mt-0.5">
              <span className="text-[#FF5C6D]">RENOWORLD </span>
              <span className="text-[#3E91AF]">ENTERPRISES</span>
            </h1>
          </div>
          <img
            src={RW_MARK_DATA_URI}
            alt="Renoworld Logo Right"
            className="h-9 sm:h-11 print:h-9 w-auto object-contain shrink-0"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 print:grid-cols-12 gap-4 print:gap-3 items-start text-xs print:text-[11px] pt-1.5 print:pt-0.5">
          {/* Left: Company Contact */}
          <div className="sm:col-span-7 print:col-span-7 space-y-1 print:space-y-0.5 text-slate-700 leading-relaxed print:leading-snug">
            <p>
              <span className="font-semibold text-slate-900">Address:</span>{' '}
              {RENOWORLD_COMPANY.address}
            </p>
            <p>
              <span className="font-semibold text-slate-900">Phone:</span>{' '}
              <span className="font-mono">{RENOWORLD_COMPANY.phone}</span>
            </p>
            <p>
              <span className="font-semibold text-slate-900">E-mail :-</span>{' '}
              <span className="font-mono">{RENOWORLD_COMPANY.email}</span>
            </p>
          </div>

          {/* Right: Quotation Meta Grid */}
          <div className="sm:col-span-5 print:col-span-5 border border-slate-300 rounded-lg overflow-hidden text-xs">
            <div className="grid grid-cols-2 bg-slate-100 border-b border-slate-300 font-bold text-[10px] uppercase tracking-wider text-slate-600">
              <div className="px-2.5 py-1 border-r border-slate-300">Quotation No</div>
              <div className="px-2.5 py-1">DATE</div>
            </div>
            <div className="grid grid-cols-2 border-b border-slate-300 font-mono font-bold text-slate-900">
              <div className="px-2.5 py-1 border-r border-slate-300 truncate">
                {job.quotationNo || job.masterId}
              </div>
              <div className="px-2.5 py-1">{job.quotationDate || job.date}</div>
            </div>
            <div className="grid grid-cols-2 bg-slate-100 border-b border-slate-300 font-bold text-[10px] uppercase tracking-wider text-slate-600">
              <div className="px-2.5 py-1 border-r border-slate-300">CUSTOMER ID</div>
              <div className="px-2.5 py-1">VALID UNTIL</div>
            </div>
            <div className="grid grid-cols-2 font-mono font-medium text-slate-800">
              <div className="px-2.5 py-1 border-r border-slate-300">
                {job.customerId || 'NA'}
              </div>
              <div className="px-2.5 py-1">{job.quotationValidity || 'NA'}</div>
            </div>
          </div>
        </div>
      </div>

      {/* CUSTOMER INFO */}
      <div className="mb-3 print:mb-2 border border-slate-300 rounded-lg overflow-hidden text-xs print:text-[11px] print-avoid-break">
        <div className="bg-[#0F172A] text-white print:bg-slate-100 print:text-slate-900 print:border-b print:border-slate-300 px-3 py-1 print:py-0.5 font-bold uppercase tracking-wider text-[10px]">
          CUSTOMER INFO
        </div>
        <div className="p-2.5 print:p-2 space-y-0.5 text-slate-800 bg-slate-50/40">
          <p className="font-bold text-sm print:text-xs text-slate-900">
            {job.bankCompanyName || job.customerName}
          </p>
          <p className="font-mono text-xs print:text-[11px] text-slate-700">
            <span className="font-semibold">Branch Code:-</span> {job.branchCode || 'NA'}
          </p>
          <p className="leading-snug text-slate-700">
            <span className="font-semibold">Address:-</span>{' '}
            {job.branchAddress || `${job.branchName}, ${job.cityState}`}
          </p>
          <p className="pt-0.5 text-slate-800">
            <span className="font-semibold">Work Given by :-</span>{' '}
            {job.workGivenBy || job.clientSpoc || 'NA'}
          </p>
        </div>
      </div>

      {/* DESCRIPTION OF WORK Banner */}
      <div className="mb-3 print:mb-2 border border-slate-300 rounded-lg overflow-hidden text-xs print:text-[11px] print-avoid-break">
        <div className="bg-slate-100 px-3 py-1 print:py-0.5 font-bold uppercase tracking-wider text-[10px] text-slate-700 border-b border-slate-300">
          DESCRIPTION OF WORK
        </div>
        <div className="px-3 py-1.5 print:py-1 font-semibold text-slate-900">
          {job.workDescriptionSummary || job.requirement || job.serviceType}
        </div>
      </div>

      {/* BOQ LINE ITEMS TABLE */}
      <div className="mb-3.5 print:mb-2 overflow-x-auto print:overflow-visible">
        <table className="w-full border-collapse border border-slate-300 text-[11px] print:text-[10px]">
          <thead>
            <tr className="bg-[#0F172A] text-white print:bg-slate-100 print:text-slate-950 text-[10px] print:text-[9.5px] font-bold uppercase">
              <th className="border border-slate-700 print:border-slate-300 px-1.5 py-1.5 print:py-1 text-center w-9">S.N</th>
              <th className="border border-slate-700 print:border-slate-300 px-2.5 py-1.5 print:py-1 text-left">
                Description of Work / Material
              </th>
              <th className="border border-slate-700 print:border-slate-300 px-1.5 py-1.5 print:py-1 text-center w-16">HSN Code</th>
              <th className="border border-slate-700 print:border-slate-300 px-1.5 py-1.5 print:py-1 text-center w-12">UOM</th>
              <th className="border border-slate-700 print:border-slate-300 px-1.5 py-1.5 print:py-1 text-center w-14">RC/NRC</th>
              <th className="border border-slate-700 print:border-slate-300 px-1.5 py-1.5 print:py-1 text-right w-12">QTY</th>
              <th className="border border-slate-700 print:border-slate-300 px-2 py-1.5 print:py-1 text-right w-20">
                UNIT PRICE
              </th>
              <th className="border border-slate-700 print:border-slate-300 px-2 py-1.5 print:py-1 text-right w-20">Total</th>
              <th className="border border-slate-700 print:border-slate-300 px-2 py-1.5 print:py-1 text-right w-22">
                GROSS Value
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => {
              const rowTotal =
                Math.round((Number(item.qty) || 0) * (Number(item.unitPrice) || 0) * 100) / 100;
              const rowGross = Number(item.grossValue) || rowTotal;
              return (
                <tr key={item.id || idx} className="hover:bg-slate-50">
                  <td className="border border-slate-300 px-1.5 py-1 print:py-0.5 text-center font-mono">
                    {idx + 1}
                  </td>
                  <td className="border border-slate-300 px-2.5 py-1 print:py-0.5 font-medium text-slate-900">
                    {item.description}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-1 print:py-0.5 text-center font-mono text-slate-600">
                    {item.hsnCode || '995419'}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-1 print:py-0.5 text-center">
                    {item.uom || 'Nos'}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-1 print:py-0.5 text-center font-mono text-[10px] print:text-[9px]">
                    {item.rcNrc || 'NRC'}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-1 print:py-0.5 text-right font-mono tabular-nums">
                    {item.qty}
                  </td>
                  <td className="border border-slate-300 px-2 py-1 print:py-0.5 text-right font-mono tabular-nums">
                    {formatNumberIN(item.unitPrice)}
                  </td>
                  <td className="border border-slate-300 px-2 py-1 print:py-0.5 text-right font-mono tabular-nums">
                    {formatNumberIN(rowTotal)}
                  </td>
                  <td className="border border-slate-300 px-2 py-1 print:py-0.5 text-right font-mono font-semibold tabular-nums">
                    {formatNumberIN(rowGross)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Bank Details & Tax Summary Footer */}
      <div className="grid grid-cols-1 sm:grid-cols-12 print:grid-cols-12 gap-3.5 print:gap-2.5 mb-3.5 print:mb-2 print-avoid-break">
        {/* Left: Bank Details */}
        <div className="sm:col-span-7 print:col-span-7 border border-slate-300 rounded-lg p-3 print:p-2 text-xs print:text-[10.5px] bg-slate-50/50 space-y-0.5">
          <p className="font-bold text-slate-900 uppercase tracking-wider text-[10px] mb-1">
            Bank Details:
          </p>
          <p>
            <span className="font-semibold">Bank:</span> {RENOWORLD_COMPANY.bankName}
          </p>
          <p>
            <span className="font-semibold">Account Holder:</span>{' '}
            {RENOWORLD_COMPANY.accountHolder}{' '}
            <span className="font-semibold">Account #:</span>{' '}
            <span className="font-mono font-bold">{RENOWORLD_COMPANY.accountNumber}</span>
          </p>
          <p>
            <span className="font-semibold">IFSC Code:</span>{' '}
            <span className="font-mono font-bold">{RENOWORLD_COMPANY.ifscCode}</span>
          </p>
          <p>
            <span className="font-semibold">Branch:</span> {RENOWORLD_COMPANY.bankBranch}
          </p>
        </div>

        {/* Right: Subtotal / GST / Total */}
        <div className="sm:col-span-5 print:col-span-5 border border-slate-300 rounded-lg overflow-hidden text-xs print:text-[10.5px]">
          <div className="grid grid-cols-2 border-b border-slate-200 px-2.5 py-1 bg-slate-50">
            <span className="font-bold text-slate-800">SUBTOTAL (Gross Value)</span>
            <span className="text-right font-mono font-bold tabular-nums">
              {formatNumberIN(totals.subtotal)}
            </span>
          </div>
          <div className="grid grid-cols-2 border-b border-slate-200 px-2.5 py-0.5">
            <span className="text-slate-600">SGST 9%</span>
            <span className="text-right font-mono tabular-nums">
              {totals.sgstAmount > 0 ? formatNumberIN(totals.sgstAmount) : dashAmt}
            </span>
          </div>
          <div className="grid grid-cols-2 border-b border-slate-200 px-2.5 py-0.5">
            <span className="text-slate-600">CGST 9%</span>
            <span className="text-right font-mono tabular-nums">
              {totals.cgstAmount > 0 ? formatNumberIN(totals.cgstAmount) : dashAmt}
            </span>
          </div>
          <div className="grid grid-cols-2 border-b border-slate-200 px-2.5 py-0.5">
            <span className="text-slate-600">IGST 18%</span>
            <span className="text-right font-mono font-semibold text-slate-900 tabular-nums">
              {totals.igstAmount > 0 ? formatNumberIN(totals.igstAmount) : dashAmt}
            </span>
          </div>
          <div className="grid grid-cols-2 border-b border-slate-200 px-2.5 py-0.5">
            <span className="text-slate-600">Round Off</span>
            <span className="text-right font-mono tabular-nums">
              {totals.roundOff !== 0 ? formatNumberIN(totals.roundOff) : dashAmt}
            </span>
          </div>
          <div className="grid grid-cols-2 px-2.5 py-1.5 bg-[#0F172A] text-white print:bg-slate-100 print:text-slate-950 print:border-t-2 print:border-slate-900 font-bold text-xs">
            <span>TOTAL QUOTE AMOUNT</span>
            <span className="text-right font-mono tabular-nums">
              ₹{formatNumberIN(totals.totalQuoteAmount)}
            </span>
          </div>
        </div>
      </div>

      {/* Declaration & Terms & Conditions */}
      <div className="space-y-2 print:space-y-1 text-[10.5px] print:text-[9.5px] text-slate-700 border-t border-slate-200 pt-3 print:pt-2 print-avoid-break">
        <p className="leading-relaxed print:leading-snug italic text-slate-600">{RENOWORLD_COMPANY.declaration}</p>

        <div className="space-y-0.5 print:space-y-0">
          <p className="font-bold text-slate-900 uppercase tracking-wider">
            Terms &amp; Conditions:
          </p>
          <p>{terms.paymentTerms}</p>
          <p>{terms.validityDays}</p>
          <p>{terms.deliveryTime}</p>
          <p>{terms.warranty}</p>
          <p>{terms.taxesNote}</p>
          <p>{terms.additionalCostsNote}</p>
        </div>

        <p className="pt-2 print:pt-1 text-center font-bold text-xs text-slate-900 tracking-wide">
          Thanks for business with us!!!
        </p>
      </div>
    </div>
  );
};

const WcrDocumentSheet: React.FC<{ job: JobRecord; isPrintPortal?: boolean }> = ({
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
    `${job.bankCompanyName || job.customerName} - ${job.branchName}, ${job.cityState || ''}`;
  const rawWcrDate = job.wcrDate || job.completionDate || job.quotationDate || job.date || '-';
  const wcrDate = /^\d{4}-\d{2}-\d{2}$/.test(rawWcrDate)
    ? `${rawWcrDate.slice(8, 10)}/${rawWcrDate.slice(5, 7)}/${rawWcrDate.slice(0, 4)}`
    : rawWcrDate;
  const branchCode = job.branchCode || 'NA';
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
      {/* Top Header with Left & Right Rw Logos */}
      <div className="border-b-2 border-slate-900 pb-3 print:pb-2 mb-4 print-avoid-break">
        <div className="flex items-center justify-between gap-3">
          <img
            src={RW_MARK_DATA_URI}
            alt="Renoworld Logo Left"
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
          <img
            src={RW_MARK_DATA_URI}
            alt="Renoworld Logo Right"
            className="h-9 sm:h-11 print:h-9 w-auto object-contain shrink-0"
          />
        </div>
      </div>

      {/* Branch Address + Date DD/MM/YYYY + Branch Code */}
      <div className="grid grid-cols-1 sm:grid-cols-12 print:grid-cols-12 border border-slate-400 mb-4 text-xs print:text-[11px] print-avoid-break">
        <div className="sm:col-span-8 print:col-span-8 p-3 border-b sm:border-b-0 sm:border-r print:border-r border-slate-400 space-y-2 bg-slate-50/40">
          <p className="font-semibold text-slate-900 leading-snug">
            <span className="font-bold">Branch Address -</span> {branchAddr}
          </p>
          <p className="font-mono font-bold text-slate-800">
            Branch Code.- {branchCode}
          </p>
        </div>
        <div className="sm:col-span-4 print:col-span-4 p-3 flex flex-col justify-center bg-white">
          <p className="text-[11px] font-bold text-slate-600 uppercase">Date DD/MM/YYYY: -</p>
          <p className="font-mono font-bold text-sm text-slate-900 mt-1">{wcrDate}</p>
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

export const QuotationPreviewModal: React.FC<QuotationPreviewModalProps> = ({
  job,
  isOpen,
  onClose,
  initialMode = 'quotation',
}) => {
  const { jobs, saveOutputToVault } = useData();
  const { showToast } = useToast();
  const [docMode, setDocMode] = useState<PreviewDocumentMode>(initialMode);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailSelectedIds, setEmailSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen) {
      setDocMode(initialMode);
    }
  }, [isOpen, initialMode]);

  if (!isOpen || !job) return null;

  const qRef = job.quotationNo || job.masterId;
  const isElectronShell =
    typeof navigator !== 'undefined' && /Electron/i.test(navigator.userAgent);

  const handleBrowserPrint = () => {
    window.print();
  };

  const handleDownloadActivePdf = () => {
    const payload =
      docMode === 'wcr'
        ? generateWcrPDFPayload(job)
        : docMode === 'both'
        ? generateCombinedQuoteAndWcrPDFPayload(job)
        : generateOfficialQuotationPDFPayload(job);

    downloadBase64File(payload.base64, payload.fileName, payload.mimeType);
    const saved = saveOutputToVault({
      title:
        docMode === 'wcr'
          ? `WCR Certificate PDF — ${qRef}`
          : docMode === 'both'
          ? `Combined Quote + WCR PDF — ${qRef}`
          : `Quotation PDF — ${qRef}`,
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      format: 'PDF',
      category: docMode === 'wcr' ? 'WCR Certificate' : docMode === 'both' ? 'Combined Bundle' : 'Quotation',
      base64: payload.base64,
      sizeBytes: payload.sizeBytes,
      masterId: job.masterId,
      quotationNo: job.quotationNo,
      clientName:
        job.clientName && job.clientName !== 'Direct'
          ? `${job.clientName} • ${job.bankCompanyName || job.customerName}`
          : job.bankCompanyName || job.customerName,
    });
    setEmailSelectedIds((prev) => Array.from(new Set([saved.id, ...prev])));
    showToast(
      'PDF Ready & Saved',
      `Downloaded ${payload.fileName} and stored in Saved Outputs Vault.`,
      'success'
    );
  };

  const handleDownloadWcrPdf = () => {
    const payload = generateWcrPDFPayload(job);
    downloadBase64File(payload.base64, payload.fileName, payload.mimeType);
    const saved = saveOutputToVault({
      title: `WCR Certificate PDF — ${qRef}`,
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      format: 'PDF',
      category: 'WCR Certificate',
      base64: payload.base64,
      sizeBytes: payload.sizeBytes,
      masterId: job.masterId,
      quotationNo: job.quotationNo,
      clientName:
        job.clientName && job.clientName !== 'Direct'
          ? `${job.clientName} • ${job.bankCompanyName || job.customerName}`
          : job.bankCompanyName || job.customerName,
    });
    setEmailSelectedIds((prev) => Array.from(new Set([saved.id, ...prev])));
    showToast(
      'WCR Certificate PDF Downloaded & Saved',
      `Saved ${payload.fileName} and stored in Saved Outputs Vault.`,
      'success'
    );
  };

  return (
    <>
      <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/55 backdrop-blur-xs print:hidden">
        <div className="min-h-full flex flex-col items-center justify-start p-3 sm:p-6">
          {/* Sticky Header Bar with Print Preview Controls & Top-Right Red Close Button */}
          <div className="w-full max-w-4xl bg-white rounded-t-2xl border border-slate-200 px-4 sm:px-6 py-3 flex flex-col gap-2.5 shadow-lg sticky top-0 z-20">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Print Preview —{' '}
                  <span className="font-mono text-indigo-700">{qRef}</span>{' '}
                  <span className="text-slate-500 font-normal">
                    ({docMode === 'quotation' ? 'Official Quotation' : docMode === 'wcr' ? 'CSB WCR Certificate' : 'Quotation + WCR'})
                  </span>
                </p>
                <p className="text-[11px] text-slate-500">
                  Inspect exact print layout below, switch between Quotation &amp; WCR, then Print or Export.
                </p>
              </div>

              <button
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold shadow-xs transition cursor-pointer shrink-0"
                title="Close"
              >
                <X className="w-3.5 h-3.5" />
                <span>Close</span>
              </button>
            </div>

            {/* Document Switcher Pills + Print / Export Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center bg-slate-100 rounded-lg p-0.5 text-xs border border-slate-200">
                <button
                  type="button"
                  onClick={() => setDocMode('quotation')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                    docMode === 'quotation'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Quotation</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDocMode('wcr')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                    docMode === 'wcr'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ClipboardCheck className="w-3.5 h-3.5 text-teal-600" />
                  <span>CSB WCR</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDocMode('both')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                    docMode === 'both'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 text-violet-600" />
                  <span>Quote + WCR</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={handleDownloadActivePdf}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
                  title="Directly generate & print/download this exact preview as multi-page PDF"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>
                    {docMode === 'wcr'
                      ? 'Print / Save WCR PDF'
                      : docMode === 'both'
                      ? 'Print / Save Both PDF'
                      : 'Print / Save PDF'}
                  </span>
                </button>

                {!isElectronShell && (
                  <button
                    onClick={handleBrowserPrint}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg text-xs font-semibold transition cursor-pointer"
                    title="Open browser print dialog"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>OS Print</span>
                  </button>
                )}

                {docMode === 'both' && (
                  <button
                    onClick={handleDownloadWcrPdf}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 rounded-lg text-xs font-semibold transition cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5 text-teal-600" />
                    <span>WCR Only .pdf</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    const payload =
                      docMode === 'wcr'
                        ? exportWcrExcel(job, true)
                        : exportOfficialQuotationExcel(job, true);
                    const saved = saveOutputToVault({
                      title: `${docMode === 'wcr' ? 'WCR Excel' : 'Quotation Excel'} — ${qRef}`,
                      fileName: payload.fileName,
                      mimeType: payload.mimeType,
                      format: 'XLSX',
                      category: docMode === 'wcr' ? 'WCR Certificate' : 'Quotation',
                      base64: payload.base64,
                      sizeBytes: payload.sizeBytes,
                      masterId: job.masterId,
                      quotationNo: job.quotationNo,
                      clientName:
        job.clientName && job.clientName !== 'Direct'
          ? `${job.clientName} • ${job.bankCompanyName || job.customerName}`
          : job.bankCompanyName || job.customerName,
                    });
                    setEmailSelectedIds((prev) => Array.from(new Set([saved.id, ...prev])));
                    showToast('Excel Downloaded & Saved', `Saved ${payload.fileName} to Vault.`, 'success');
                  }}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-semibold transition cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{docMode === 'wcr' ? 'WCR .xlsx' : 'Quote .xlsx'}</span>
                </button>

                <button
                  onClick={() => {
                    const payload =
                      docMode === 'wcr'
                        ? exportWcrCSV(job, true)
                        : exportOfficialQuotationCSV(job, true);
                    const saved = saveOutputToVault({
                      title: `${docMode === 'wcr' ? 'WCR CSV' : 'Quotation CSV'} — ${qRef}`,
                      fileName: payload.fileName,
                      mimeType: payload.mimeType,
                      format: 'CSV',
                      category: docMode === 'wcr' ? 'WCR Certificate' : 'Quotation',
                      base64: payload.base64,
                      sizeBytes: payload.sizeBytes,
                      masterId: job.masterId,
                      quotationNo: job.quotationNo,
                      clientName:
        job.clientName && job.clientName !== 'Direct'
          ? `${job.clientName} • ${job.bankCompanyName || job.customerName}`
          : job.bankCompanyName || job.customerName,
                    });
                    setEmailSelectedIds((prev) => Array.from(new Set([saved.id, ...prev])));
                    showToast('CSV Downloaded & Saved', `Exported ${payload.fileName} to Vault.`, 'success');
                  }}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded-lg text-xs font-semibold transition cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5 text-sky-600" />
                  <span>{docMode === 'wcr' ? 'WCR .csv' : 'Quote .csv'}</span>
                </button>

                <button
                  onClick={() => {
                    const payload = exportCombinedQuotationAndTrackerCSV(job, jobs, true);
                    const saved = saveOutputToVault({
                      title: `Combined Quote + 49-Col Tracker — ${qRef}`,
                      fileName: payload.fileName,
                      mimeType: payload.mimeType,
                      format: 'CSV',
                      category: 'Combined Bundle',
                      base64: payload.base64,
                      sizeBytes: payload.sizeBytes,
                      masterId: job.masterId,
                      quotationNo: job.quotationNo,
                      clientName:
        job.clientName && job.clientName !== 'Direct'
          ? `${job.clientName} • ${job.bankCompanyName || job.customerName}`
          : job.bankCompanyName || job.customerName,
                    });
                    setEmailSelectedIds((prev) => Array.from(new Set([saved.id, ...prev])));
                    showToast('Combined CSV Saved', `Exported ${payload.fileName} to Vault.`, 'success');
                  }}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-lg text-xs font-semibold transition cursor-pointer"
                  title="Export Quotation + 49-Col Tracker CSV"
                >
                  <Layers className="w-3.5 h-3.5 text-indigo-600" />
                  <span>+49-Col CSV</span>
                </button>

                <button
                  onClick={() => setEmailModalOpen(true)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
                  title="Prepare Email with Outputs & Custom Body"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email</span>
                </button>
              </div>
            </div>
          </div>

          {/* Screen Print Preview Sheets */}
          {docMode === 'quotation' && <QuotationDocumentSheet job={job} />}
          {docMode === 'wcr' && <WcrDocumentSheet job={job} />}
          {docMode === 'both' && (
            <div className="w-full max-w-4xl space-y-6">
              <QuotationDocumentSheet job={job} />
              <WcrDocumentSheet job={job} />
            </div>
          )}
        </div>
      </div>

      {/* Email Modal */}
      <EmailOutputModal
        isOpen={emailModalOpen}
        onClose={() => setEmailModalOpen(false)}
        initialSelectedIds={emailSelectedIds}
        contextJob={job}
      />

      {/* Dedicated Body-Level Print Portal (escapes all fixed/overflow/scroll containers) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div id="print-portal-root">
            {(docMode === 'quotation' || docMode === 'both') && (
              <QuotationDocumentSheet job={job} isPrintPortal />
            )}
            {docMode === 'both' && (
              <div style={{ pageBreakBefore: 'always', breakBefore: 'page' }} />
            )}
            {(docMode === 'wcr' || docMode === 'both') && (
              <WcrDocumentSheet job={job} isPrintPortal />
            )}
          </div>,
          document.body
        )}
    </>
  );
};
