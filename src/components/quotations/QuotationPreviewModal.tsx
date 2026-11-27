import React from 'react';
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

export const QuotationPreviewModal: React.FC<QuotationPreviewModalProps> = ({
  job,
  isOpen,
  onClose,
}) => {
  const { jobs } = useData();
  const { showToast } = useToast();

  if (!isOpen || !job) return null;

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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs">
      <div className="min-h-full flex flex-col items-center justify-start p-3 sm:p-6">
        {/* Sticky Toolbar (hidden on print) */}
        <div className="w-full max-w-4xl bg-white rounded-t-2xl border border-slate-200 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 shadow-lg sticky top-0 z-20">
          <div>
            <p className="text-xs font-bold text-slate-900">
              Official Quotation Sheet —{' '}
              <span className="font-mono text-indigo-700">{job.quotationNo || job.masterId}</span>
            </p>
            <p className="text-[11px] text-slate-500">
              Ready for PDF Print, Exact CSV, or Formatted Excel Download
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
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

        {/* Printable Sheet Container */}
        <div
          id="printable-quotation-sheet"
          className="w-full max-w-4xl bg-white border-x border-b border-slate-200 rounded-b-2xl p-6 sm:p-10 shadow-2xl text-slate-900"
        >
          {/* Title & Company Header */}
          <div className="border-b-2 border-slate-900 pb-4 mb-4">
            <div className="text-center mb-3">
              <p className="text-xs font-bold tracking-[0.25em] text-slate-500 uppercase">
                QUOTATION
              </p>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tracking-tight mt-0.5">
                {RENOWORLD_COMPANY.name}
              </h1>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start text-xs pt-2">
              {/* Left: Company Contact */}
              <div className="sm:col-span-7 space-y-1 text-slate-700 leading-relaxed">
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
              <div className="sm:col-span-5 border border-slate-300 rounded-lg overflow-hidden text-xs">
                <div className="grid grid-cols-2 bg-slate-100 border-b border-slate-300 font-bold text-[11px] uppercase tracking-wider text-slate-600">
                  <div className="px-2.5 py-1.5 border-r border-slate-300">Quotation No</div>
                  <div className="px-2.5 py-1.5">DATE</div>
                </div>
                <div className="grid grid-cols-2 border-b border-slate-300 font-mono font-bold text-slate-900">
                  <div className="px-2.5 py-1.5 border-r border-slate-300 truncate">
                    {job.quotationNo || job.masterId}
                  </div>
                  <div className="px-2.5 py-1.5">{job.quotationDate || job.date}</div>
                </div>
                <div className="grid grid-cols-2 bg-slate-100 border-b border-slate-300 font-bold text-[11px] uppercase tracking-wider text-slate-600">
                  <div className="px-2.5 py-1.5 border-r border-slate-300">CUSTOMER ID</div>
                  <div className="px-2.5 py-1.5">VALID UNTIL</div>
                </div>
                <div className="grid grid-cols-2 font-mono font-medium text-slate-800">
                  <div className="px-2.5 py-1.5 border-r border-slate-300">
                    {job.customerId || 'NA'}
                  </div>
                  <div className="px-2.5 py-1.5">{job.quotationValidity || 'NA'}</div>
                </div>
              </div>
            </div>
          </div>

          {/* CUSTOMER INFO */}
          <div className="mb-4 border border-slate-300 rounded-lg overflow-hidden text-xs">
            <div className="bg-[#0F172A] text-white px-3 py-1.5 font-bold uppercase tracking-wider text-[11px]">
              CUSTOMER INFO
            </div>
            <div className="p-3 space-y-1 text-slate-800 bg-slate-50/40">
              <p className="font-bold text-sm text-slate-900">
                {job.bankCompanyName || job.customerName}
              </p>
              <p className="font-mono text-xs text-slate-700">
                <span className="font-semibold">Branch Code:-</span> {job.branchCode || 'NA'}
              </p>
              <p className="leading-relaxed text-slate-700">
                <span className="font-semibold">Address:-</span>{' '}
                {job.branchAddress || `${job.branchName}, ${job.cityState}`}
              </p>
              <p className="pt-1 text-slate-800">
                <span className="font-semibold">Work Given by :-</span>{' '}
                {job.workGivenBy || job.clientSpoc || 'NA'}
              </p>
            </div>
          </div>

          {/* DESCRIPTION OF WORK Banner */}
          <div className="mb-4 border border-slate-300 rounded-lg overflow-hidden text-xs">
            <div className="bg-slate-100 px-3 py-1.5 font-bold uppercase tracking-wider text-[11px] text-slate-700 border-b border-slate-300">
              DESCRIPTION OF WORK
            </div>
            <div className="px-3 py-2 font-semibold text-slate-900">
              {job.workDescriptionSummary || job.requirement || job.serviceType}
            </div>
          </div>

          {/* BOQ LINE ITEMS TABLE */}
          <div className="mb-5 overflow-x-auto">
            <table className="w-full border-collapse border border-slate-300 text-xs">
              <thead>
                <tr className="bg-[#0F172A] text-white text-[11px] font-bold uppercase">
                  <th className="border border-slate-700 px-2 py-2 text-center w-10">S.N</th>
                  <th className="border border-slate-700 px-3 py-2 text-left">
                    Description of Work / Material
                  </th>
                  <th className="border border-slate-700 px-2 py-2 text-center w-20">HSN Code</th>
                  <th className="border border-slate-700 px-2 py-2 text-center w-14">UOM</th>
                  <th className="border border-slate-700 px-2 py-2 text-center w-16">RC/NRC</th>
                  <th className="border border-slate-700 px-2 py-2 text-right w-14">QTY</th>
                  <th className="border border-slate-700 px-2.5 py-2 text-right w-24">
                    UNIT PRICE
                  </th>
                  <th className="border border-slate-700 px-2.5 py-2 text-right w-24">Total</th>
                  <th className="border border-slate-700 px-2.5 py-2 text-right w-24">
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
                      <td className="border border-slate-300 px-2 py-1.5 text-center font-mono">
                        {idx + 1}
                      </td>
                      <td className="border border-slate-300 px-3 py-1.5 font-medium text-slate-900">
                        {item.description}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-center font-mono text-slate-600">
                        {item.hsnCode || '995419'}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-center">
                        {item.uom || 'Nos'}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-center font-mono text-[11px]">
                        {item.rcNrc || 'NRC'}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-right font-mono tabular-nums">
                        {item.qty}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-right font-mono tabular-nums">
                        {formatNumberIN(item.unitPrice)}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-right font-mono tabular-nums">
                        {formatNumberIN(rowTotal)}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-right font-mono font-semibold tabular-nums">
                        {formatNumberIN(rowGross)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Bank Details & Tax Summary Footer */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 mb-5">
            {/* Left: Bank Details */}
            <div className="sm:col-span-7 border border-slate-300 rounded-lg p-3.5 text-xs bg-slate-50/50 space-y-1">
              <p className="font-bold text-slate-900 uppercase tracking-wider text-[11px] mb-1.5">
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
            <div className="sm:col-span-5 border border-slate-300 rounded-lg overflow-hidden text-xs">
              <div className="grid grid-cols-2 border-b border-slate-200 px-3 py-1.5 bg-slate-50">
                <span className="font-bold text-slate-800">SUBTOTAL (Gross Value)</span>
                <span className="text-right font-mono font-bold tabular-nums">
                  {formatNumberIN(totals.subtotal)}
                </span>
              </div>
              <div className="grid grid-cols-2 border-b border-slate-200 px-3 py-1">
                <span className="text-slate-600">SGST 9%</span>
                <span className="text-right font-mono tabular-nums">
                  {totals.sgstAmount > 0 ? formatNumberIN(totals.sgstAmount) : dashAmt}
                </span>
              </div>
              <div className="grid grid-cols-2 border-b border-slate-200 px-3 py-1">
                <span className="text-slate-600">CGST 9%</span>
                <span className="text-right font-mono tabular-nums">
                  {totals.cgstAmount > 0 ? formatNumberIN(totals.cgstAmount) : dashAmt}
                </span>
              </div>
              <div className="grid grid-cols-2 border-b border-slate-200 px-3 py-1">
                <span className="text-slate-600">IGST 18%</span>
                <span className="text-right font-mono font-semibold text-slate-900 tabular-nums">
                  {totals.igstAmount > 0 ? formatNumberIN(totals.igstAmount) : dashAmt}
                </span>
              </div>
              <div className="grid grid-cols-2 border-b border-slate-200 px-3 py-1">
                <span className="text-slate-600">Round Off</span>
                <span className="text-right font-mono tabular-nums">
                  {totals.roundOff !== 0 ? formatNumberIN(totals.roundOff) : dashAmt}
                </span>
              </div>
              <div className="grid grid-cols-2 px-3 py-2 bg-[#0F172A] text-white font-bold text-sm">
                <span>TOTAL QUOTE AMOUNT</span>
                <span className="text-right font-mono tabular-nums">
                  ₹{formatNumberIN(totals.totalQuoteAmount)}
                </span>
              </div>
            </div>
          </div>

          {/* Declaration & Terms & Conditions */}
          <div className="space-y-3 text-[11px] text-slate-700 border-t border-slate-200 pt-4">
            <p className="leading-relaxed italic text-slate-600">{RENOWORLD_COMPANY.declaration}</p>

            <div className="space-y-0.5">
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

            <p className="pt-3 text-center font-bold text-sm text-slate-900 tracking-wide">
              Thanks for business with us!!!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
