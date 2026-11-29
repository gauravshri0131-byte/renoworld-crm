import React, { useState } from 'react';
import {
  Building2,
  Plus,
  Search,
  Edit2,
  Trash2,
  MapPin,
  Phone,
  Mail,
  FileCheck2,
  X,
  Check,
  Lock,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { CustomerBranch } from '../../types';

interface ClientsAndBranchesProps {
  canEditClients?: boolean;
  onViewClientDocs?: (clientName: string) => void;
}

export const ClientsAndBranches: React.FC<ClientsAndBranchesProps> = ({
  canEditClients = true,
  onViewClientDocs,
}) => {
  const { customers, addCustomer, updateCustomer, deleteCustomer, generateNextCustomerId } = useData();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerBranch | null>(null);

  // Form State for 12 Fields
  const [formData, setFormData] = useState<CustomerBranch>({
    customerId: 'CUST-0001',
    customerName: '',
    branchCode: '',
    branchName: '',
    address: '',
    city: '',
    state: '',
    clientSpoc: '',
    contactPhone: '',
    email: '',
    gstin: '',
    remarks: '',
  });

  const handleOpenAdd = () => {
    const autoCustId = generateNextCustomerId();
    setFormData({
      customerId: autoCustId,
      customerName: '',
      branchCode: '',
      branchName: '',
      address: '',
      city: '',
      state: '',
      clientSpoc: '',
      contactPhone: '',
      email: '',
      gstin: '',
      remarks: '',
    });
    setEditingCustomer(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (customer: CustomerBranch) => {
    setEditingCustomer(customer);
    setFormData({ ...customer });
    setIsModalOpen(true);
  };

  const handleDelete = (customer: CustomerBranch) => {
    if (
      window.confirm(
        `Are you sure you want to delete branch "${customer.branchName}" (${customer.branchCode}) for ${customer.customerName}?`
      )
    ) {
      deleteCustomer(customer.customerId, customer.branchCode);
      showToast('Branch Deleted', `Branch ${customer.branchCode} (${customer.branchName}) removed.`, 'info');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customerName.trim() || !formData.branchCode.trim()) {
      showToast('Required Fields', 'Customer Name and Branch Code are mandatory.', 'error');
      return;
    }

    if (editingCustomer) {
      updateCustomer(editingCustomer.customerId, editingCustomer.branchCode, formData);
      showToast('Branch Updated', `${formData.customerName} - ${formData.branchName} updated.`, 'success');
    } else {
      addCustomer(formData);
      showToast('New Branch Added', `${formData.customerName} - ${formData.branchName} registered.`, 'success');
    }

    setIsModalOpen(false);
  };

  const filteredCustomers = customers.filter(
    (c) =>
      c.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.branchName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.branchCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.gstin && c.gstin.toLowerCase().includes(searchQuery.toLowerCase())) ||
      c.clientSpoc.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Customer &amp; Branch Master
            </h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold border border-slate-200">
              {customers.length} Branches Registered
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Master relational directory powering automatic lookup (XLOOKUP) for Quotations, POs, and Master Register jobs.
          </p>
        </div>

        {canEditClients ? (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Branch / Client</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 text-slate-500 rounded-lg text-xs font-medium border border-slate-200">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            <span>Master Editing Restricted (RBAC)</span>
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Customer, Branch Name, Code, City, GSTIN, SPOC..."
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition shadow-2xs"
          />
        </div>
      </div>

      {/* 12-Field Data Table */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-subtle overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600 border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-medium uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4 font-semibold">Customer ID</th>
                <th className="py-3.5 px-4 font-semibold">Corporate Client</th>
                <th className="py-3.5 px-4 font-semibold">Branch Code</th>
                <th className="py-3.5 px-4 font-semibold">Branch Name</th>
                <th className="py-3.5 px-4 font-semibold">City, State</th>
                <th className="py-3.5 px-4 font-semibold">Client SPOC</th>
                <th className="py-3.5 px-4 font-semibold">Contact &amp; Email</th>
                <th className="py-3.5 px-4 font-semibold">GSTIN</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.length > 0 ? (
                filteredCustomers.map((c) => (
                  <tr
                    key={`${c.customerId}-${c.branchCode}`}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      {c.customerId}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {c.customerName}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700">
                      <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px]">
                        {c.branchCode}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">
                      {c.branchName}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span>{c.city}, {c.state}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">
                      {c.clientSpoc}
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">
                      <div className="flex flex-col gap-0.5">
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3 text-slate-400" />
                          {c.contactPhone}
                        </span>
                        {c.email && (
                          <span className="flex items-center gap-1 text-[10px] text-slate-400">
                            <Mail className="w-3 h-3 text-slate-400" />
                            {c.email}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700 text-[11px]">
                      {c.gstin ? (
                        <span className="flex items-center gap-1">
                          <FileCheck2 className="w-3 h-3 text-emerald-500" />
                          {c.gstin}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">None</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {onViewClientDocs && (
                          <button
                            onClick={() => onViewClientDocs(c.customerName)}
                            title={`Auto-serve all ${c.customerName} documents grouped by State`}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md transition cursor-pointer"
                          >
                            <MapPin className="w-3 h-3" />
                            <span>Docs</span>
                          </button>
                        )}
                        {canEditClients ? (
                          <>
                            <button
                              onClick={() => handleOpenEdit(c)}
                              title="Edit branch details"
                              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(c)}
                              title="Delete branch"
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <Lock className="w-3.5 h-3.5 text-slate-300" />
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="py-14 text-center text-xs text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <p className="text-sm font-semibold text-slate-700">No client branches registered yet</p>
                      <p className="text-xs text-slate-400">Click &quot;Add New Branch / Client&quot; above to create your customer directory.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Branch Modal (All 12 Fields) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div
            onClick={() => setIsModalOpen(false)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
          />

          <div className="flex min-h-full items-center justify-center p-4">
            <div className="relative w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {editingCustomer ? 'Edit Branch / Client Details' : 'Register New Client Branch'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Sheet 9: Customer &amp; Branch Master (12 Fields Specification)
                  </p>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Field 1: Customer ID */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      1. Customer ID <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.customerId}
                      onChange={(e) => setFormData({ ...formData, customerId: e.target.value })}
                      placeholder="e.g. CUST-0001"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                      required
                    />
                  </div>

                  {/* Field 2: Bank / Company Name & Aggregator Client */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      2. Bank / Company Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.customerName}
                      onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                      placeholder="e.g. CSB Bank Ltd, Indusind Bank"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Billing Client / Aggregator (e.g. Bluspring / Direct)
                    </label>
                    <input
                      type="text"
                      value={formData.clientName || 'Direct'}
                      onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
                      placeholder="e.g. Bluspring or Direct"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>

                  {/* Field 3: Branch Code */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      3. Branch Code <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.branchCode}
                      onChange={(e) => setFormData({ ...formData, branchCode: e.target.value })}
                      placeholder="e.g. 0001 or MUM-01"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                      required
                    />
                  </div>

                  {/* Field 4: Branch Name */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      4. Branch Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.branchName}
                      onChange={(e) => setFormData({ ...formData, branchName: e.target.value })}
                      placeholder="e.g. Mumbai Apex Hub"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                      required
                    />
                  </div>

                  {/* Field 5: Full Address */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      5. Street Address
                    </label>
                    <input
                      type="text"
                      value={formData.address || ''}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      placeholder="e.g. Bandra Kurla Complex (BKC), G-Block"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>

                  {/* Field 6: City */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      6. City <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      placeholder="e.g. Mumbai"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                      required
                    />
                  </div>

                  {/* Field 7: State */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      7. State <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                      placeholder="e.g. Maharashtra"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                      required
                    />
                  </div>

                  {/* Field 8: Client SPOC */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      8. Client SPOC (Point of Contact) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.clientSpoc}
                      onChange={(e) => setFormData({ ...formData, clientSpoc: e.target.value })}
                      placeholder="e.g. Amit Sharma"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                      required
                    />
                  </div>

                  {/* Field 9: Contact Phone */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      9. Contact Phone / Mobile <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.contactPhone}
                      onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                      placeholder="e.g. +91 98201 23456"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                      required
                    />
                  </div>

                  {/* Field 10: Email */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      10. Official Email
                    </label>
                    <input
                      type="email"
                      value={formData.email || ''}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="e.g. amit.sharma@hdfcbank.com"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>

                  {/* Field 11: GSTIN */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      11. GSTIN (15-Characters)
                    </label>
                    <input
                      type="text"
                      maxLength={15}
                      value={formData.gstin || ''}
                      onChange={(e) => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
                      placeholder="e.g. 27AAACH1234F1Z5"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 uppercase"
                    />
                  </div>

                  {/* Field 12: Remarks */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      12. Client SLA &amp; Operational Remarks
                    </label>
                    <input
                      type="text"
                      value={formData.remarks || ''}
                      onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                      placeholder="e.g. Priority corporate branch with 24x7 SLA support"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 px-4 py-2 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition cursor-pointer shadow-xs"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{editingCustomer ? 'Update Branch' : 'Register Branch'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
