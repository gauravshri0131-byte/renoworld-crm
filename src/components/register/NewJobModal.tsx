import React, { useState, useEffect } from 'react';
import { X, Sparkles, Building2, ShieldCheck, Check } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import {
  SERVICE_TYPES,
  PRIORITIES,
  CURRENT_STATUSES,
  JobRecord,
  ServiceType,
  Priority,
  PipelineStatus,
} from '../../types';

interface NewJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJobCreated?: (newJob: JobRecord) => void;
}

export const NewJobModal: React.FC<NewJobModalProps> = ({
  isOpen,
  onClose,
  onJobCreated,
}) => {
  const { customers, generateNextMasterId, addJob } = useData();
  const { showToast } = useToast();

  const [jobDate, setJobDate] = useState('');
  const [generatedMasterId, setGeneratedMasterId] = useState('');
  const [selectedCustomerBranchKey, setSelectedCustomerBranchKey] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [clientName, setClientName] = useState('Direct');
  const [customerName, setCustomerName] = useState('');
  const [branchName, setBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [branchAddress, setBranchAddress] = useState('');
  const [cityState, setCityState] = useState('');
  const [clientSpoc, setClientSpoc] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [siteContactPerson, setSiteContactPerson] = useState('');
  const [siteContactNumber, setSiteContactNumber] = useState('');
  const [serviceType, setServiceType] = useState<ServiceType>('Electrical');
  const [requirement, setRequirement] = useState('');
  const [priority, setPriority] = useState<Priority>('High');
  const [assignedTo, setAssignedTo] = useState('');
  const [currentStatus, setCurrentStatus] = useState<PipelineStatus>('New');

  // Quotation & PO initial fields
  const [quotationNo, setQuotationNo] = useState('');
  const [quotationAmount, setQuotationAmount] = useState<number>(0);
  const [poNo, setPoNo] = useState('');
  const [poAmount, setPoAmount] = useState<number>(0);

  // Invoicing & Payment initial fields
  const [invoiceAmount, setInvoiceAmount] = useState<number>(0);
  const [receivedAmount, setReceivedAmount] = useState<number>(0);

  // Auto-generate Master ID cleanly whenever modal opens or jobDate/jobs updates (Rule 1)
  useEffect(() => {
    if (!isOpen) return;
    const nextId = generateNextMasterId(jobDate);
    setGeneratedMasterId(nextId);
  }, [isOpen, jobDate, generateNextMasterId]);

  // Reset transactional fields when opening modal freshly & prefill customer defaults if empty
  useEffect(() => {
    if (!isOpen) return;
    setRequirement('');
    setQuotationNo('');
    setQuotationAmount(0);
    setPoNo('');
    setPoAmount(0);
    setInvoiceAmount(0);
    setReceivedAmount(0);
    if (customers.length > 0 && !selectedCustomerBranchKey) {
      const first = customers[0];
      const key = `${first.customerId}__${first.branchCode}`;
      setSelectedCustomerBranchKey(key);
      setCustomerId(first.customerId);
      setClientName(first.clientName || 'Direct');
      setCustomerName(first.customerName);
      setBranchName(first.branchName);
      setBranchAddress(first.address || '');
      setCityState(`${first.city}, ${first.state}`);
      setClientSpoc(first.clientSpoc);
      setContactPhone(first.contactPhone);
      setSiteContactPerson(first.siteContactPerson || first.clientSpoc);
      setSiteContactNumber(first.siteContactNumber || first.contactPhone);
    }
  }, [isOpen, customers, selectedCustomerBranchKey]);

  // Auto-populate branch details when customer is selected (Rule 2 XLOOKUP logic; Branch Code remains manual/editable)
  const handleCustomerChange = (key: string) => {
    setSelectedCustomerBranchKey(key);
    const [cId, bCode] = key.split('__');
    const matched = customers.find((c) => c.customerId === cId && c.branchCode === bCode);
    if (matched) {
      setCustomerId(matched.customerId);
      setClientName(matched.clientName || 'Direct');
      setCustomerName(matched.customerName);
      setBranchName(matched.branchName);
      setBranchAddress(matched.address || '');
      setCityState(`${matched.city}, ${matched.state}`);
      setClientSpoc(matched.clientSpoc);
      setContactPhone(matched.contactPhone);
      setSiteContactPerson(matched.siteContactPerson || matched.clientSpoc);
      setSiteContactNumber(matched.siteContactNumber || matched.contactPhone);
    }
  };

  // Rule 6: Strictly compute Balance Amount & Final Status
  const computedBalance = Math.max(0, (invoiceAmount || 0) - (receivedAmount || 0));
  const computedFinalStatus = currentStatus === 'Closed' ? 'Closed' : 'Open';

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!jobDate.trim()) {
      showToast('Job Date Required', 'Please enter the mandatory Job Date before saving.', 'error');
      return;
    }

    if (!customerName || !branchName) {
      showToast('Customer & Branch Required', 'Please specify a valid Customer and Branch location.', 'error');
      return;
    }

    if (!requirement.trim()) {
      showToast('Requirement Scope Required', 'Please enter a job requirement / scope description.', 'error');
      return;
    }

    const region = cityState.includes(',') ? cityState.split(',')[0].trim() : cityState.trim();
    const state = cityState.includes(',') ? cityState.split(',')[1].trim() : '';

    const newJob = addJob({
      masterId: generatedMasterId,
      date: jobDate,
      callReceivedDate: jobDate,
      customerId: customerId || 'NA',
      clientName: clientName || 'Direct',
      bankCompanyName: customerName,
      customerName,
      branchName,
      branchCode,
      branchAddress: branchAddress || branchName,
      region,
      state,
      cityState,
      serviceType,
      requirement,
      workDescriptionSummary: requirement,
      priority,
      assignedTo,
      accountManager: assignedTo,
      clientSpoc,
      workGivenBy: clientSpoc,
      contactPhone,
      siteContactPerson: siteContactPerson || clientSpoc,
      siteContactNumber: siteContactNumber || contactPhone,
      currentStatus,
      quotationNo: quotationNo.trim() || undefined,
      quotationDate: quotationNo ? jobDate : undefined,
      quotationAmount: quotationAmount > 0 ? quotationAmount : undefined,
      poNo: poNo.trim() || undefined,
      poDate: poNo ? jobDate : undefined,
      poAmount: poAmount > 0 ? poAmount : undefined,
      invoiceAmount: invoiceAmount > 0 ? invoiceAmount : 0,
      receivedAmount: receivedAmount > 0 ? receivedAmount : 0,
      updatedOn: 'New',
      updatedStage: 'New',
    });

    onJobCreated?.(newJob);
    showToast(
      'New Job Created',
      `Master ID ${newJob.masterId} generated for ${customerName} (${branchName}).`,
      'success'
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
      />

      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative w-full max-w-3xl bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <h3 className="text-base font-bold text-slate-900 tracking-tight">
                  Log New Facility / Interior Job
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Automatically generates Master ID (Rule 1) and links Branch Master (Rule 2).
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Rule 1: Auto Master ID Banner */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                    Auto-Generated Master ID (Rule 1 Engine)
                  </span>
                  <span className="font-mono text-base font-extrabold text-slate-900 tracking-tight">
                    {generatedMasterId}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-slate-600 whitespace-nowrap">
                  Job Date <span className="text-rose-500">*</span>:
                </label>
                <input
                  type="date"
                  value={jobDate}
                  onChange={(e) => setJobDate(e.target.value)}
                  className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                  required
                />
              </div>
            </div>

            {/* Rule 2: Customer & Branch Selection */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {customers.length > 0 ? (
                <>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                      <span>Select Corporate Client &amp; Branch (Rule 2 Relational Spine)</span>
                      <span className="text-[11px] text-indigo-600 font-normal">
                        Auto-fills City, SPOC &amp; Phone (Branch Code editable)
                      </span>
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <select
                        value={selectedCustomerBranchKey}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === 'custom') {
                            setSelectedCustomerBranchKey('custom');
                            setCustomerName('');
                            setBranchName('');
                            setBranchCode('');
                            setCityState('');
                          } else {
                            handleCustomerChange(val);
                          }
                        }}
                        className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                        required
                      >
                        <option value="">-- Select Registered Branch --</option>
                        {customers.map((c) => (
                          <option
                            key={`${c.customerId}__${c.branchCode}`}
                            value={`${c.customerId}__${c.branchCode}`}
                          >
                            {c.customerName} — {c.branchName} ({c.city}, {c.branchCode})
                          </option>
                        ))}
                        <option value="custom">+ Enter Custom / Unregistered Branch</option>
                      </select>
                    </div>
                  </div>

                  {selectedCustomerBranchKey === 'custom' ? (
                    <>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700 mb-1">
                          Customer / Corporate Client <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="e.g. HDFC Bank Ltd"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700 mb-1">
                          Branch Name / Location <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={branchName}
                          onChange={(e) => setBranchName(e.target.value)}
                          placeholder="e.g. Gurugram Hub"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-500 mb-1">
                          Branch Code
                        </label>
                        <input
                          type="text"
                          value={branchCode}
                          onChange={(e) => setBranchCode(e.target.value)}
                          placeholder="e.g. 0001"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-500 mb-1">
                          City &amp; State
                        </label>
                        <input
                          type="text"
                          value={cityState}
                          onChange={(e) => setCityState(e.target.value)}
                          placeholder="e.g. Gurugram, Haryana"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Branch Code (Editable)
                        </label>
                        <input
                          type="text"
                          value={branchCode}
                          onChange={(e) => setBranchCode(e.target.value)}
                          placeholder="Enter Branch Code"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-500 mb-1">
                          City &amp; State (Auto)
                        </label>
                        <input
                          type="text"
                          value={cityState}
                          readOnly
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 cursor-not-allowed"
                        />
                      </div>
                    </>
                  )}
                </>
              ) : (
                <>
                  <div className="sm:col-span-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
                    <span>No pre-saved branches in directory. Type details directly below:</span>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Customer / Corporate Client <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. HDFC Bank Ltd"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Branch Name / Location <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={branchName}
                      onChange={(e) => setBranchName(e.target.value)}
                      placeholder="e.g. Gurugram Hub"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Branch Code
                    </label>
                    <input
                      type="text"
                      value={branchCode}
                      onChange={(e) => setBranchCode(e.target.value)}
                      placeholder="e.g. 0001"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      City &amp; State
                    </label>
                    <input
                      type="text"
                      value={cityState}
                      onChange={(e) => setCityState(e.target.value)}
                      placeholder="e.g. Gurugram, Haryana"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Client SPOC
                </label>
                <input
                  type="text"
                  value={clientSpoc}
                  onChange={(e) => setClientSpoc(e.target.value)}
                  placeholder="e.g. Mr. Aditya"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  SPOC Contact Phone
                </label>
                <input
                  type="text"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="e.g. 9811022341"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                />
              </div>
            </div>

            {/* Scope, Service Type & Priority */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Service Type <span className="text-rose-500">*</span>
                </label>
                <select
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value as ServiceType)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                >
                  {SERVICE_TYPES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Priority <span className="text-rose-500">*</span>
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Priority)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Assigned Coordinator / Eng.
                </label>
                <input
                  type="text"
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  placeholder="e.g. Amit Sharma"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Requirement / Scope of Work <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={2}
                  value={requirement}
                  onChange={(e) => setRequirement(e.target.value)}
                  placeholder="Detailed description of works (e.g. False ceiling replacement, LED lighting, HVAC servicing)..."
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 placeholder:text-slate-400"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Current Pipeline Status
                </label>
                <select
                  value={currentStatus}
                  onChange={(e) => setCurrentStatus(e.target.value as PipelineStatus)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                >
                  {CURRENT_STATUSES.map((cs) => (
                    <option key={cs} value={cs}>
                      {cs}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Quotation No.
                </label>
                <input
                  type="text"
                  value={quotationNo}
                  onChange={(e) => setQuotationNo(e.target.value)}
                  placeholder="e.g. QN-88210"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Quotation Amount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={quotationAmount || ''}
                  onChange={(e) => setQuotationAmount(Number(e.target.value))}
                  placeholder="e.g. 450000"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Client PO No.
                </label>
                <input
                  type="text"
                  value={poNo}
                  onChange={(e) => setPoNo(e.target.value)}
                  placeholder="e.g. PO-33421"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  PO Amount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={poAmount || ''}
                  onChange={(e) => setPoAmount(Number(e.target.value))}
                  placeholder="e.g. 450000"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Invoice Amount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={invoiceAmount || ''}
                  onChange={(e) => setInvoiceAmount(Number(e.target.value))}
                  placeholder="e.g. 450000"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Received Amount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={receivedAmount || ''}
                  onChange={(e) => setReceivedAmount(Number(e.target.value))}
                  placeholder="e.g. 450000"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                />
              </div>
            </div>

            {/* Rule 6: Protected Computed Formulas Preview */}
            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-700" />
                <span className="text-amber-900 font-medium">
                  Rule 6 System Formulas (Auto-Calculated)
                </span>
              </div>
              <div className="flex items-center gap-4 text-xs font-mono">
                <div>
                  <span className="text-amber-700 text-[11px] block">Balance Amount:</span>
                  <span className="font-bold text-amber-950">₹{computedBalance.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="text-amber-700 text-[11px] block">Final Status:</span>
                  <span className="font-bold text-amber-950">{computedFinalStatus}</span>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition cursor-pointer shadow-xs"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Log Master ID Job</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
