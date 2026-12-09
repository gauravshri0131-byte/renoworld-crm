import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Bell,
  X,
  ChevronRight,
  Download,
  Upload,
  Trash2,
  Menu,
  FolderArchive,
  Cloud,
  CloudOff,
  Loader2,
  Users,
} from 'lucide-react';
import { JobRecord, UserProfile } from '../../types';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { exportExcelWorkbook, importExcelWorkbook } from '../../utils/excelEngine';
import { ROLE_PERMISSIONS } from '../../utils/rbac';
import { TeamAccessModal } from '../auth/TeamAccessModal';

interface HeaderProps {
  title: string;
  currentUser: UserProfile;
  jobs: JobRecord[];
  onSelectJob: (job: JobRecord) => void;
  onToggleMobileMenu?: () => void;
  onOpenOutputs?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  currentUser,
  jobs,
  onSelectJob,
  onToggleMobileMenu,
  onOpenOutputs,
}) => {
  const { customers, kpis, clearAllData, importData, saveOutputToVault, cloudSyncStatus, cloudSyncError } = useData();
  const { teamMembers } = useAuth();
  const { showToast } = useToast();
  const [teamModalOpen, setTeamModalOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const permissions = ROLE_PERMISSIONS[currentUser.role];

  // Global Cmd+K / Ctrl+K keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setIsSearchOpen(true);
      }
      if (e.key === 'Escape') {
        setIsSearchOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close search suggestions on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredJobs = searchQuery.trim()
    ? jobs.filter(
        (j) =>
          j.masterId.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (j.quotationNo && j.quotationNo.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (j.clientName && j.clientName.toLowerCase().includes(searchQuery.toLowerCase())) ||
          j.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          j.branchName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          j.serviceType.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  const handleExport = () => {
    try {
      const payload = exportExcelWorkbook(jobs, customers, kpis, true);
      saveOutputToVault({
        title: `12-Sheet Master CRM Workbook (${jobs.length} Jobs)`,
        fileName: payload.fileName,
        mimeType: payload.mimeType,
        format: 'XLSX',
        category: 'Master Workbook',
        base64: payload.base64,
        sizeBytes: payload.sizeBytes,
      });
      showToast('Master Workbook Exported & Saved', 'Downloaded 12-sheet Excel workbook & saved to Vault.', 'success');
    } catch (e) {
      showToast('Export Failed', 'An error occurred during Excel generation.', 'error');
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const result = await importExcelWorkbook(file);
      importData(result.importedJobs, result.importedCustomers);
      showToast(
        'Excel Imported Successfully',
        `Imported ${result.importedJobs.length} jobs and ${result.importedCustomers.length} customer branches.`,
        'success'
      );
    } catch (err) {
      showToast('Import Error', 'Failed to parse Excel workbook. Please verify the format.', 'error');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleClearAll = () => {
    if (
      window.confirm(
        'Clear all jobs and customer records? This will reset the workspace to a blank slate.'
      )
    ) {
      clearAllData();
      showToast('All Records Cleared', 'Workspace reset to a clean blank slate.', 'info');
    }
  };

  return (
    <header className="h-16 px-6 bg-white border-b border-[#E2E8F0] flex items-center justify-between sticky top-0 z-20">
      {/* Hidden File Input for Excel Import */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Page Title & Mobile Menu Trigger */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-1.5 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition cursor-pointer shrink-0"
            title="Open Navigation Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <h1 className="text-xs sm:text-lg font-bold text-slate-900 tracking-tight truncate">
          {title}
        </h1>
      </div>

      {/* Center/Right: Global Search & Actions */}
      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        {/* Global Master ID Search Bar */}
        <div ref={searchContainerRef} className="relative w-28 sm:w-64 md:w-80 lg:w-96">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setIsSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsSearchOpen(true);
              }}
              placeholder="Search Master ID e.g. REN-26001..."
              className="w-full pl-9 pr-14 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition font-mono"
            />
            {searchQuery ? (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <div className="absolute right-2.5 flex items-center gap-1">
                <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-slate-500 bg-white border border-slate-200 rounded shadow-2xs">
                  ⌘K
                </kbd>
              </div>
            )}
          </div>

          {/* Predictive Search Dropdown */}
          {isSearchOpen && searchQuery.trim() && (
            <div className="absolute top-full mt-1.5 left-0 right-0 bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden z-50 animate-in fade-in duration-100 max-h-80 overflow-y-auto">
              <div className="p-2 border-b border-slate-100 bg-slate-50 flex items-center justify-between text-[11px] text-slate-500">
                <span>Matching Master IDs ({filteredJobs.length})</span>
                <span className="text-[10px] text-slate-400">Click to inspect 360°</span>
              </div>

              {filteredJobs.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {filteredJobs.map((job) => (
                    <button
                      key={job.masterId}
                      onClick={() => {
                        onSelectJob(job);
                        setIsSearchOpen(false);
                        setSearchQuery('');
                      }}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-slate-50 transition group cursor-pointer"
                    >
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-xs text-slate-900 group-hover:text-blue-600 transition">
                            {job.masterId}
                          </span>
                          <span className="text-[11px] text-slate-500 truncate max-w-[160px]">
                            {job.customerName}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 mt-0.5">
                          {job.branchName} • {job.serviceType}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-medium">
                          {job.currentStatus}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-600" />
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-4 text-center text-xs text-slate-500">
                  No matching jobs found for "{searchQuery}"
                </div>
              )}
            </div>
          )}
        </div>

        {/* Saved Outputs & Email Quick Access */}
        {onOpenOutputs && permissions.allowedNavs.includes('outputs') && (
          <button
            onClick={onOpenOutputs}
            title="Open Saved Outputs Vault & Email Composer"
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition cursor-pointer shadow-2xs"
          >
            <FolderArchive className="w-3.5 h-3.5 text-sky-400" />
            <span>Outputs &amp; Email</span>
          </button>
        )}

        {/* 1-Click Excel Export & Import Engine (SheetJS) */}
        {permissions.canExportExcel && (
          <div className="hidden xl:flex items-center gap-1.5 pl-1 border-l border-slate-200">
            <button
              onClick={handleExport}
              title="Download 11-Sheet Excel (.xlsx) CRM Template"
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold transition cursor-pointer shadow-2xs"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span>Export .xlsx</span>
            </button>

            <button
              onClick={handleImportClick}
              title="Import .xlsx or .csv Workbook"
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold transition cursor-pointer shadow-2xs"
            >
              <Upload className="w-3.5 h-3.5 text-sky-600" />
              <span>Import</span>
            </button>
          </div>
        )}

        {/* Clear Workspace Action (only shown when records exist) */}
        {permissions.canResetData && (jobs.length > 0 || customers.length > 0) && (
          <div className="hidden lg:flex items-center gap-1.5 pl-1 border-l border-slate-200">
            <button
              onClick={handleClearAll}
              title="Clear all jobs and customer records"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer border shadow-2xs bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
              <span>Clear Data</span>
            </button>
          </div>
        )}

        {/* Cloud Real-Time Sync Status & Team Roster Trigger */}
        <button
          onClick={() => setTeamModalOpen(true)}
          title={cloudSyncError || 'Live Firebase Cloud Sync — Click to view team access & roles'}
          className={`hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
            cloudSyncStatus === 'error'
              ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
              : cloudSyncStatus === 'connecting'
              ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
              : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
          }`}
        >
          {cloudSyncStatus === 'error' ? (
            <CloudOff className="w-3.5 h-3.5 text-rose-600" />
          ) : cloudSyncStatus === 'connecting' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />
          ) : (
            <Cloud className="w-3.5 h-3.5 text-emerald-600" />
          )}
          <span>
            {cloudSyncStatus === 'error'
              ? 'Sync Issue'
              : cloudSyncStatus === 'connecting'
              ? 'Syncing...'
              : 'Cloud Live'}
          </span>
          <span className="inline-flex items-center gap-0.5 pl-1 border-l border-current/20 text-[10px]">
            <Users className="w-3 h-3" />
            {teamMembers.length || 1}
          </span>
        </button>

        {/* Notification Bell (Only 1 logo across CRM kept in top-left Sidebar) */}
        <button
          title="Notifications"
          onClick={() => showToast('No New Alerts', 'All active branches and jobs are running normally.', 'info')}
          className="relative p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
        </button>
      </div>
      <TeamAccessModal isOpen={teamModalOpen} onClose={() => setTeamModalOpen(false)} />
    </header>
  );
};
