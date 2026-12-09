import React, { useState } from 'react';
import {
  LayoutGrid,
  TableProperties,
  Search,
  FileText,
  CheckCircle2,
  Briefcase,
  Receipt,
  CreditCard,
  Building2,
  LogOut,
  ChevronDown,
  ShieldCheck,
  Lock,
  X,
  MapPin,
  ClipboardCheck,
  Wallet,
} from 'lucide-react';
import { Logo } from '../common/Logo';
import { UserRole, UserProfile } from '../../types';
import { ROLE_PERMISSIONS } from '../../utils/rbac';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  activeNav: string;
  onNavigate: (navId: string) => void;
  currentUser: UserProfile;
  onSwitchRole: (role: UserRole) => void;
  onLogout: () => void;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeNav,
  onNavigate,
  currentUser,
  onSwitchRole,
  onLogout,
  onCloseMobile,
}) => {
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const { showToast } = useToast();
  const { assignedRole } = useAuth();
  const isSuperAdminAccount = assignedRole === 'SUPER_ADMIN';

  const permissions = ROLE_PERMISSIONS[currentUser.role];

  const navItems = [
    { id: 'dashboard', label: 'Management Dashboard', icon: LayoutGrid },
    { id: 'register', label: 'Master Register', icon: TableProperties },
    { id: 'lookup', label: 'Master ID Lifecycle Lookup', icon: Search },
    { id: 'quotations', label: 'Quotations', icon: FileText },
    { id: 'approvals', label: 'Approvals & POs', icon: CheckCircle2 },
    { id: 'payment_distribution', label: 'Payment Distribution', icon: Wallet },
    { id: 'work', label: 'Work Execution & WCR', icon: Briefcase },
    { id: 'wcr', label: 'WCR Certificates', icon: ClipboardCheck },
    { id: 'invoices', label: 'Invoices & Billing', icon: Receipt },
    { id: 'payments', label: 'Payments & Collections', icon: CreditCard },
    { id: 'clients', label: 'Clients & Branches', icon: Building2 },
    { id: 'client_docs', label: 'Client Docs (By State)', icon: MapPin },
  ];

  const rolesList: { role: UserRole; title: string; badge: string }[] = [
    { role: 'SUPER_ADMIN', title: 'Super Admin', badge: 'Full Access' },
    { role: 'OPS_MANAGER', title: 'Operations Manager', badge: 'Operations' },
    { role: 'FIELD_ENGINEER', title: 'Field Engineer', badge: 'Execution' },
    { role: 'ACCOUNTS', title: 'Accounts & Billing', badge: 'Finance' },
  ];

  const handleRoleSelect = (newRole: UserRole) => {
    onSwitchRole(newRole);
    setRoleMenuOpen(false);
    const newPerms = ROLE_PERMISSIONS[newRole];
    onNavigate(newPerms.defaultLanding);
    if (onCloseMobile) onCloseMobile();
    showToast(
      `Role Switched to ${newPerms.title}`,
      `Default landing set to ${newPerms.defaultLanding}. Permissions updated.`,
      'info'
    );
  };

  return (
    <aside className="w-64 h-full md:h-screen bg-white border-r border-[#E2E8F0] flex flex-col justify-between flex-shrink-0 z-30 select-none">
      {/* Top Section: Brand & Nav */}
      <div className="flex flex-col flex-1 overflow-y-auto">
        {/* Brand Header */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#E2E8F0]/70">
          <Logo variant="light" size="sm" />
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition md:hidden"
              title="Close Menu"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Navigation List */}
        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            const isAllowed = permissions.allowedNavs.includes(item.id);

            return (
              <button
                key={item.id}
                onClick={() => {
                  if (isAllowed) {
                    onNavigate(item.id);
                    if (onCloseMobile) onCloseMobile();
                  } else {
                    showToast(
                      'Access Restricted (RBAC)',
                      `The ${currentUser.roleTitle} role cannot access the ${item.label} module.`,
                      'error'
                    );
                  }
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-medium transition-all text-left group cursor-pointer ${
                  isActive
                    ? 'bg-[#0F172A] text-white shadow-xs font-semibold'
                    : isAllowed
                    ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                    : 'text-slate-400 opacity-60 hover:opacity-100 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3 truncate">
                  <Icon
                    className={`w-4 h-4 flex-shrink-0 transition-colors ${
                      isActive ? 'text-white' : isAllowed ? 'text-slate-400 group-hover:text-slate-700' : 'text-slate-300'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </div>

                {!isAllowed && (
                  <Lock className="w-3 h-3 text-slate-400 flex-shrink-0" />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Section: Active Role Switcher & User Profile */}
      <div className="p-3 border-t border-[#E2E8F0] bg-slate-50/50 space-y-2 relative">
        {/* Role Switcher Popover */}
        {roleMenuOpen && (
          <div className="absolute bottom-full left-3 right-3 mb-2 bg-white rounded-xl border border-slate-200 shadow-xl p-2 z-50 animate-in fade-in slide-in-from-bottom-2 duration-150">
            <div className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center justify-between border-b border-slate-100 mb-1">
              <span>Switch Active Role</span>
              <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <div className="space-y-1">
              {rolesList.map((r) => (
                <button
                  key={r.role}
                  onClick={() => handleRoleSelect(r.role)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer ${
                    currentUser.role === r.role
                      ? 'bg-slate-900 text-white font-medium'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>{r.title}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                      currentUser.role === r.role
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {r.badge}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Current Active Role Pill / Switcher Button */}
        {isSuperAdminAccount ? (
          <button
            onClick={() => setRoleMenuOpen(!roleMenuOpen)}
            className="w-full flex items-center justify-between px-3 py-2 bg-white border border-slate-200 rounded-lg hover:border-slate-300 transition text-xs shadow-2xs group cursor-pointer"
          >
            <div className="flex items-center gap-2 overflow-hidden">
              <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
              <div className="text-left truncate">
                <p className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">
                  Current Access
                </p>
                <p className="font-semibold text-slate-900 truncate">
                  {currentUser.roleTitle}
                </p>
              </div>
            </div>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-transform ${
                roleMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        ) : (
          <div className="w-full flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
            <div className="text-left truncate">
              <p className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">
                Assigned Access
              </p>
              <p className="font-semibold text-slate-900 truncate">
                {currentUser.roleTitle}
              </p>
            </div>
          </div>
        )}

        {/* User Card & Logout */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-full bg-[#0F172A] text-white flex items-center justify-center font-mono font-bold text-xs flex-shrink-0 shadow-xs">
              {currentUser.avatarText}
            </div>
            <div className="truncate">
              <p className="text-xs font-semibold text-slate-900 truncate">
                {currentUser.name}
              </p>
              <p className="text-[11px] text-slate-500 truncate font-mono">
                {currentUser.email}
              </p>
            </div>
          </div>

          <button
            onClick={onLogout}
            title="Sign out to portal"
            className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-200/60 rounded-md transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
