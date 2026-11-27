import React from 'react';
import { createPortal } from 'react-dom';
import { X, Printer, FileSpreadsheet, FileDown, Layers } from 'lucide-react';
import { JobRecord, QuotationLineItem, GstType } from '../../types';
import {
  RENOWORLD_COMPANY,
  DEFAULT_QUOTATION_TERMS,
  calculateQuotationBoqTotals,
} from '../../data/mockData';
import { formatNumberIN } from '../../utils/formatters';
import {
  exportOfficialQuotationExcel,
  exportOfficialQuotationCSV,
  exportCombinedQuotationAndTrackerCSV,
} from '../../utils/excelEngine';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';

interface QuotationPreviewModalProps {
  job: JobRecord | null;
  isOpen: boolean;
  onClose: () => void;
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
      {/* Title & Company Header */}
      <div className="border-b-2 border-slate-900 pb-3 print:pb-2 mb-3.5 print:mb-2 print-avoid-break">
        <div className="text-center mb-2 print:mb-1">
          <p className="text-[11px] font-bold tracking-[0.25em] text-slate-500 uppercase">
            QUOTATION
          </p>
          <h1 className="text-xl sm:text-2xl print:text-xl font-extrabold text-[#0F172A] tracking-tight mt-0.5">
            {RENOWORLD_COMPANY.name}
          </h1>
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

export const QuotationPreviewModal: React.FC<QuotationPreviewModalProps> = ({
  job,
  isOpen,
  onClose,
}) => {
  const { jobs } = useData();
  const { showToast } = useToast();

  if (!isOpen || !job) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs print:hidden">
        <div className="min-h-full flex flex-col items-center justify-start p-3 sm:p-6">
          {/* Sticky Toolbar */}
          <div className="w-full max-w-4xl bg-white rounded-t-2xl border border-slate-200 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 shadow-lg sticky top-0 z-20">
            <div>
              <p className="text-xs font-bold text-slate-900">
                Official Quotation Sheet —{' '}
                <span className="font-mono text-indigo-700">{job.quotationNo || job.masterId}</span>
              </p>
              <p className="text-[11px] text-slate-500">
                Ready for Full-Page PDF Print, Exact CSV, or Formatted Excel Download
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Save PDF</span>
              </button>

              <button
                onClick={() => {
                  exportOfficialQuotationExcel(job);
                  showToast(
                    'Quotation Excel Downloaded',
                    `Saved Quotation_${(job.quotationNo || job.masterId).replace(/\//g, '-')}.xlsx`,
                    'success'
                  );
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-semibold transition cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span>Quote .xlsx</span>
              </button>

              <button
                onClick={() => {
                  exportOfficialQuotationCSV(job);
                  showToast(
                    'Quotation CSV Downloaded',
                    'Exported exact Renoworld Quotation CSV layout.',
                    'success'
                  );
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded-lg text-xs font-semibold transition cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5 text-sky-600" />
                <span>Quote .csv</span>
              </button>

              <button
                onClick={() => {
                  exportCombinedQuotationAndTrackerCSV(job, jobs);
                  showToast(
                    'Combined Quote + 49-Col Tracker CSV Downloaded',
                    'Exported Quote sheet + 49-column Operational Tracker in 1 CSV.',
                    'success'
                  );
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-lg text-xs font-semibold transition cursor-pointer"
                title="Export exact Quotation + 49-Column Operational Tracker together"
              >
                <Layers className="w-3.5 h-3.5 text-indigo-600" />
                <span>Quote + 49-Col CSV</span>
              </button>

              <button
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                title="Close Preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Screen Preview Sheet */}
          <QuotationDocumentSheet job={job} />
        </div>
      </div>

      {/* Dedicated Body-Level Print Portal (escapes all fixed/overflow/scroll containers) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div id="print-portal-root">
            <QuotationDocumentSheet job={job} isPrintPortal />
          </div>,
          document.body
        )}
    </>
  );
};
