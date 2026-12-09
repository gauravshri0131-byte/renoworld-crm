import React, { useState, useEffect, useCallback } from 'react';
import { DataProvider, useData } from './context/DataContext';
import { ToastProvider } from './context/ToastContext';
import { LoginScreen } from './components/auth/LoginScreen';
import { AppShell } from './components/layout/AppShell';
import { ManagementDashboard } from './components/dashboard/ManagementDashboard';
import { MasterRegister } from './components/register/MasterRegister';
import { MasterIdLookup } from './components/lookup/MasterIdLookup';
import { QuotationsModule } from './components/quotations/QuotationsModule';
import { WcrCertificatesModule } from './components/wcr/WcrCertificatesModule';
import { ApprovalsModule } from './components/approvals/ApprovalsModule';
import { WorkExecutionWorkspace } from './components/work/WorkExecutionWorkspace';
import { InvoicesModule } from './components/invoices/InvoicesModule';
import { PaymentsModule } from './components/payments/PaymentsModule';
import { PaymentDistributionModule } from './components/payments/PaymentDistributionModule';
import { ClientsAndBranches } from './components/clients/ClientsAndBranches';
import { SavedOutputsModule } from './components/outputs/SavedOutputsModule';
import { ClientDocsExplorer } from './components/outputs/ClientDocsExplorer';
import { MasterIdInspectorDrawer } from './components/drawer/MasterIdInspectorDrawer';
import { UserRole, JobRecord } from './types';
import { DEMO_USERS } from './data/mockData';
import { ROLE_PERMISSIONS } from './utils/rbac';
import { ShieldAlert, ArrowRight } from 'lucide-react';

const AUTH_STORAGE_KEY = 'renoworld_crm_auth_logged_in_v1';
const ROLE_STORAGE_KEY = 'renoworld_crm_auth_role_v1';
const NAV_STORAGE_KEY = 'renoworld_crm_active_nav_v1';

const VALID_NAV_IDS = new Set([
  'dashboard',
  'register',
  'lookup',
  'quotations',
  'approvals',
  'payment_distribution',
  'work',
  'wcr',
  'invoices',
  'payments',
  'clients',
  'client_docs',
  'outputs',
]);

function getNavFromHash(): string | null {
  if (typeof window === 'undefined') return null;
  const cleaned = window.location.hash.replace(/^#\/?/, '').trim();
  return VALID_NAV_IDS.has(cleaned) ? cleaned : null;
}

const AppContent: React.FC = () => {
  const { jobs, kpis, pipelineStageCounts } = useData();

  // Persistent Authentication & Role State (survives page refresh cleanly)
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    try {
      return localStorage.getItem(AUTH_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [currentRole, setCurrentRole] = useState<UserRole>(() => {
    try {
      const savedRole = localStorage.getItem(ROLE_STORAGE_KEY) as UserRole | null;
      if (savedRole && DEMO_USERS[savedRole]) return savedRole;
    } catch {
      // ignore
    }
    return 'SUPER_ADMIN';
  });

  // Persistent URL-Hash + LocalStorage Navigation State
  const [activeNav, setActiveNav] = useState<string>(() => {
    const hashNav = getNavFromHash();
    if (hashNav) return hashNav;
    try {
      const savedNav = localStorage.getItem(NAV_STORAGE_KEY);
      if (savedNav && VALID_NAV_IDS.has(savedNav)) return savedNav;
    } catch {
      // ignore
    }
    return 'dashboard';
  });
  const [clientDocsSearchQuery, setClientDocsSearchQuery] = useState('');

  // 360° Drawer State
  const [selectedJob, setSelectedJob] = useState<JobRecord | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Active User Profile & Permissions
  const currentUser = DEMO_USERS[currentRole] || DEMO_USERS.SUPER_ADMIN;
  const permissions = ROLE_PERMISSIONS[currentRole] || ROLE_PERMISSIONS.SUPER_ADMIN;

  // Navigate helper that records module history so browser Back steps between modules (never back to login!)
  const navigateTo = useCallback((navId: string, replace = false) => {
    if (!VALID_NAV_IDS.has(navId)) return;
    setActiveNav(navId);
    try {
      localStorage.setItem(NAV_STORAGE_KEY, navId);
    } catch {
      // ignore
    }
    const targetHash = `#/${navId}`;
    if (window.location.hash !== targetHash) {
      if (replace) {
        window.history.replaceState({ nav: navId }, '', targetHash);
      } else {
        window.history.pushState({ nav: navId }, '', targetHash);
      }
    }
  }, []);

  // Ensure initial logged-in URL hash & guard history entry on mount / refresh
  useEffect(() => {
    if (!isLoggedIn) return;
    const hashNav = getNavFromHash();
    const initialNav = hashNav || activeNav || permissions.defaultLanding || 'dashboard';
    if (!hashNav) {
      window.history.replaceState({ nav: initialNav, crmRoot: true }, '', `#/${initialNav}`);
    } else if (!window.history.state?.nav) {
      window.history.replaceState({ nav: initialNav, crmRoot: true }, '', `#/${initialNav}`);
    }
  }, [isLoggedIn]); // eslint-disable-line react-hooks/exhaustive-deps

  // Handle Browser Back / Forward ("undo arrow on the tab") without ever leaving CRM or logging out
  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      if (!isLoggedIn) return;
      const targetNav = e.state?.nav || getNavFromHash();
      if (targetNav && VALID_NAV_IDS.has(targetNav)) {
        setActiveNav(targetNav);
        try {
          localStorage.setItem(NAV_STORAGE_KEY, targetNav);
        } catch {
          // ignore
        }
      } else {
        // Reached root of history while logged in — clamp to current module instead of leaving/logging out
        const fallbackNav = activeNav || permissions.defaultLanding || 'dashboard';
        window.history.pushState({ nav: fallbackNav, crmRoot: true }, '', `#/${fallbackNav}`);
        setActiveNav(fallbackNav);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isLoggedIn, activeNav, permissions.defaultLanding]);

  const handleLogin = (role: UserRole) => {
    setCurrentRole(role);
    setIsLoggedIn(true);
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, 'true');
      localStorage.setItem(ROLE_STORAGE_KEY, role);
    } catch {
      // ignore
    }
    const landing = ROLE_PERMISSIONS[role]?.defaultLanding || 'dashboard';
    // Anchor root history + push landing so browser Back button stays inside the CRM portal
    window.history.replaceState({ nav: landing, crmRoot: true }, '', `#/${landing}`);
    window.history.pushState({ nav: landing }, '', `#/${landing}`);
    setActiveNav(landing);
    try {
      localStorage.setItem(NAV_STORAGE_KEY, landing);
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setIsDrawerOpen(false);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      localStorage.removeItem(NAV_STORAGE_KEY);
    } catch {
      // ignore
    }
    window.history.replaceState(null, '', window.location.pathname);
  };

  const handleSelectJob = (job: JobRecord) => {
    setSelectedJob(job);
    setIsDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setIsDrawerOpen(false);
  };

  // If user is not logged in, render Screen A (Role-Based Login)
  if (!isLoggedIn) {
    return <LoginScreen onLogin={handleLogin} activeJobsCount={jobs.length} />;
  }

  // Active view title mapping
  const navTitles: Record<string, string> = {
    dashboard: 'Dashboard Overview',
    register: 'Master Register (36-Column Operational Engine)',
    lookup: 'Master ID Lifecycle Lookup (360° Search)',
    quotations: 'Quotations Management',
    wcr: 'R&M Work Completion Certificates (WCR)',
    approvals: 'Approvals & Client Purchase Orders (POs)',
    payment_distribution: 'Payment Distribution (Ticket Master, Expenses & Vouchers)',
    work: 'Field Work Execution & WCR Verification',
    invoices: 'Tax Invoices & Consolidated Billing',
    payments: 'Payments, Collections & UTR Ledger',
    clients: 'Customer & Branch Master Directory',
    outputs: 'Saved Outputs Vault & Email Composer',
    client_docs: 'Client Documents Auto-Finder (Grouped by State)',
  };

  const isNavAllowed = permissions.allowedNavs.includes(activeNav);

  return (
    <>
      <AppShell
        activeNav={activeNav}
        onNavigate={(navId) => navigateTo(navId)}
        currentUser={currentUser}
        onSwitchRole={(newRole) => {
          setCurrentRole(newRole);
          try {
            localStorage.setItem(ROLE_STORAGE_KEY, newRole);
          } catch {
            // ignore
          }
          const landing = ROLE_PERMISSIONS[newRole]?.defaultLanding || 'dashboard';
          navigateTo(landing);
        }}
        onLogout={handleLogout}
        jobs={jobs}
        onSelectJob={handleSelectJob}
        pageTitle={navTitles[activeNav] || 'Dashboard Overview'}
      >
        {!isNavAllowed ? (
          <div className="bg-white rounded-2xl border border-rose-200 p-8 shadow-subtle text-center max-w-lg mx-auto my-12 space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Access Restricted (RBAC)</h3>
              <p className="text-xs text-slate-500 mt-1">
                Your active role <strong>{currentUser.roleTitle}</strong> does not have permission to access the{' '}
                <strong>{navTitles[activeNav] || activeNav}</strong> module.
              </p>
            </div>
            <button
              onClick={() => navigateTo(permissions.defaultLanding)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
            >
              <span>Return to {navTitles[permissions.defaultLanding] || permissions.defaultLanding}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <>
            {activeNav === 'dashboard' && (
              <ManagementDashboard
                kpis={kpis}
                jobs={jobs}
                pipelineStageCounts={pipelineStageCounts}
                canViewFinancialTotals={permissions.canViewFinancialTotals}
                onSelectJob={handleSelectJob}
                onNavigateToRegister={() => navigateTo('register')}
              />
            )}

            {activeNav === 'register' && (
              <MasterRegister
                onSelectJob={handleSelectJob}
                canCreateJob={permissions.canCreateJob}
              />
            )}

            {activeNav === 'lookup' && (
              <MasterIdLookup onOpenDrawer={handleSelectJob} />
            )}

            {activeNav === 'quotations' && (
              <QuotationsModule
                onSelectJob={handleSelectJob}
                canManageQuotations={permissions.canManageQuotations}
              />
            )}

            {activeNav === 'wcr' && (
              <WcrCertificatesModule
                onSelectJob={handleSelectJob}
                canManageWcr={permissions.canEditWorkExecution || permissions.canManageQuotations}
              />
            )}

            {activeNav === 'approvals' && (
              <ApprovalsModule
                onSelectJob={handleSelectJob}
                canManageApprovalsPo={permissions.canManageApprovalsPo}
              />
            )}

            {activeNav === 'work' && (
              <WorkExecutionWorkspace
                onSelectJob={handleSelectJob}
                canEditWorkExecution={permissions.canEditWorkExecution}
              />
            )}

            {activeNav === 'invoices' && (
              <InvoicesModule
                onSelectJob={handleSelectJob}
                canIssueInvoices={permissions.canIssueInvoices}
              />
            )}

            {activeNav === 'payments' && (
              <PaymentsModule
                onSelectJob={handleSelectJob}
                canRecordPayments={permissions.canRecordPayments}
              />
            )}

            {activeNav === 'payment_distribution' && <PaymentDistributionModule />}

            {activeNav === 'clients' && (
              <ClientsAndBranches
                canEditClients={currentUser.role === 'SUPER_ADMIN' || currentUser.role === 'OPS_MANAGER'}
                onViewClientDocs={(clientName) => {
                  setClientDocsSearchQuery(clientName);
                  navigateTo('client_docs');
                }}
              />
            )}
            {activeNav === 'outputs' && <SavedOutputsModule />}
            {activeNav === 'client_docs' && (
              <ClientDocsExplorer
                initialClientQuery={clientDocsSearchQuery}
                onSelectJob={handleSelectJob}
              />
            )}
          </>
        )}
      </AppShell>

      {/* Master ID 360° Lifecycle Inspector Slide-Over Drawer */}
      <MasterIdInspectorDrawer
        job={selectedJob}
        isOpen={isDrawerOpen}
        onClose={handleCloseDrawer}
      />
    </>
  );
};

export const App: React.FC = () => {
  return (
    <DataProvider>
      <ToastProvider>
        <AppContent />
      </ToastProvider>
    </DataProvider>
  );
};

export default App;
