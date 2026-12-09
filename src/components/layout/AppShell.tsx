import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { JobRecord, UserProfile, UserRole } from '../../types';

interface AppShellProps {
  children: React.ReactNode;
  activeNav: string;
  onNavigate: (navId: string) => void;
  currentUser: UserProfile;
  onSwitchRole: (role: UserRole) => void;
  onLogout: () => void;
  jobs: JobRecord[];
  onSelectJob: (job: JobRecord) => void;
  pageTitle?: string;
}

export const AppShell: React.FC<AppShellProps> = ({
  children,
  activeNav,
  onNavigate,
  currentUser,
  onSwitchRole,
  onLogout,
  jobs,
  onSelectJob,
  pageTitle = 'Dashboard Overview',
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#F8FAFC]">
      {/* Desktop Fixed Left Sidebar (hidden on mobile, visible md+) */}
      <div className="hidden md:flex h-full flex-shrink-0">
        <Sidebar
          activeNav={activeNav}
          onNavigate={onNavigate}
          currentUser={currentUser}
          onSwitchRole={onSwitchRole}
          onLogout={onLogout}
        />
      </div>

      {/* Mobile Drawer (visible on small screens when mobileMenuOpen is true) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          {/* Slide-over Drawer */}
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            <Sidebar
              activeNav={activeNav}
              onNavigate={(navId) => {
                onNavigate(navId);
                setMobileMenuOpen(false);
              }}
              currentUser={currentUser}
              onSwitchRole={onSwitchRole}
              onLogout={onLogout}
              onCloseMobile={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex flex-col flex-1 min-w-0 h-screen overflow-hidden">
        {/* Sticky Top Header */}
        <Header
          title={pageTitle}
          currentUser={currentUser}
          jobs={jobs}
          onSelectJob={onSelectJob}
          onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
          onOpenOutputs={() => onNavigate('outputs')}
        />

        {/* Scrollable Page Body */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
