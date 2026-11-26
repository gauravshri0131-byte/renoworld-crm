import React, { useState } from 'react';
import { Crown, ClipboardCheck, HardHat, Receipt, Lock, ArrowRight } from 'lucide-react';
import { Logo } from '../common/Logo';
import { UserRole } from '../../types';

interface LoginScreenProps {
  onLogin: (role: UserRole) => void;
  activeJobsCount?: number;
}

interface RoleOption {
  role: UserRole;
  title: string;
  subtitle: string;
  email: string;
  pass: string;
  icon: React.ReactNode;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin, activeJobsCount = 0 }) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>('SUPER_ADMIN');
  const [email, setEmail] = useState('admin@renoworld.in');
  const [password, setPassword] = useState('Reno@2026');

  const roleOptions: RoleOption[] = [
    {
      role: 'SUPER_ADMIN',
      title: 'Super Admin',
      subtitle: 'Full Control & Financials',
      email: 'admin@renoworld.in',
      pass: 'Reno@2026',
      icon: <Crown className="w-4 h-4 text-amber-500" />,
    },
    {
      role: 'OPS_MANAGER',
      title: 'Operations Manager',
      subtitle: 'Master Register, Quotations & POs',
      email: 'ops@renoworld.in',
      pass: 'Reno@2026',
      icon: <ClipboardCheck className="w-4 h-4 text-sky-500" />,
    },
    {
      role: 'FIELD_ENGINEER',
      title: 'Field Engineer',
      subtitle: 'Site Visits, Work Execution & WCR Upload',
      email: 'engineer@renoworld.in',
      pass: 'Reno@2026',
      icon: <HardHat className="w-4 h-4 text-orange-500" />,
    },
    {
      role: 'ACCOUNTS',
      title: 'Accounts & Billing',
      subtitle: 'Consolidated Invoices, Payments & UTR',
      email: 'accounts@renoworld.in',
      pass: 'Reno@2026',
      icon: <Receipt className="w-4 h-4 text-emerald-500" />,
    },
  ];

  const handleSelectRole = (option: RoleOption) => {
    setSelectedRole(option.role);
    setEmail(option.email);
    setPassword(option.pass);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(selectedRole);
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#F8FAFC]">
      {/* LEFT PANEL: Deep Navy (#0F172A) Architectural Branding & Telemetry */}
      <div className="w-full lg:w-1/2 bg-[#0F172A] relative overflow-hidden flex flex-col justify-between p-8 sm:p-12 lg:p-16 min-h-[460px] lg:min-h-screen">
        {/* Ambient Glows */}
        <div className="absolute top-1/4 -left-20 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Top: Logo & Architectural Headline */}
        <div className="relative z-10">
          <Logo variant="dark" size="lg" />

          <div className="mt-12 sm:mt-16 max-w-lg">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight leading-snug">
              B2B Facility Management, <br />
              <span className="text-slate-300 font-medium">Interior Fit-Out &amp; Multi-</span><br />
              Branch Operations CRM
            </h1>
            <p className="mt-4 text-sm text-slate-400 leading-relaxed">
              Standardized Master ID relational architecture powering fast site execution, vendor tracking, and verified billing reconciliation.
            </p>
          </div>
        </div>

        {/* Bottom: Frosted Glassmorphic Live Telemetry Card */}
        <div className="relative z-10 mt-12">
          <div className="relative rounded-2xl bg-white/[0.04] backdrop-blur-md border border-white/10 p-6 sm:p-7 shadow-2xl overflow-hidden max-w-md">
            {/* Background Blueprint / Architectural Isometric Wireframe */}
            <svg
              className="absolute -right-6 -bottom-6 w-52 h-52 text-white/[0.06] pointer-events-none"
              viewBox="0 0 200 200"
              fill="none"
              stroke="currentColor"
            >
              <polygon points="100,20 180,60 180,140 100,180 20,140 20,60" strokeWidth="1.5" />
              <polygon points="100,50 160,80 160,130 100,160 40,130 40,80" strokeWidth="1" strokeDasharray="4 4" />
              <line x1="100" y1="20" x2="100" y2="180" strokeWidth="1.5" />
              <line x1="20" y1="60" x2="180" y2="140" strokeWidth="1" strokeDasharray="2 4" />
              <line x1="20" y1="140" x2="180" y2="60" strokeWidth="1" strokeDasharray="2 4" />
            </svg>

            <div className="space-y-4">
              {/* Active Jobs Counter with Pulse */}
              <div className="flex items-center gap-3">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                </span>
                <div>
                  <span className="font-mono text-3xl sm:text-4xl font-extrabold text-white tracking-tight tabular-nums">
                    {activeJobsCount}
                  </span>
                  <p className="text-xs uppercase tracking-wider text-slate-300 font-medium">
                    Active Jobs
                  </p>
                </div>
              </div>

              {/* 100% WCR Traceability */}
              <div className="pt-2">
                <span className="font-mono text-2xl font-bold text-white tracking-tight tabular-nums">
                  100%
                </span>
                <p className="text-xs uppercase tracking-wider text-slate-300 font-medium">
                  WCR Traceability
                </p>
              </div>

              {/* Footer Label */}
              <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-300 font-medium">
                <span>Multi-Branch Master ID Engine</span>
                <span className="text-emerald-400 font-mono text-[11px] bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  LIVE 2026
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: Warm Canvas (#F8FAFC) & Role Access Portal */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-10 lg:p-16">
        <div className="w-full max-w-md">
          {/* Main Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-200/50 p-6 sm:p-8">
            <div className="mb-6">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Welcome Back
              </span>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
                Sign in to your workspace
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Email or Employee ID
                </label>
                <input
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email or Employee ID"
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition font-mono placeholder:text-slate-400"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-slate-700">
                    Password
                  </label>
                  <a
                    href="#forgot"
                    onClick={(e) => {
                      e.preventDefault();
                      alert('Demo credentials are pre-configured. Use the Quick Role Selector below.');
                    }}
                    className="text-xs text-slate-500 hover:text-slate-800 transition"
                  >
                    Forgot password?
                  </a>
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition font-mono placeholder:text-slate-400"
                  required
                />
              </div>

              {/* Quick Role Selector / Access Tier 2x2 Grid */}
              <div className="pt-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Quick Role Selector / Access Tier
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {roleOptions.map((opt) => {
                    const isSelected = selectedRole === opt.role;
                    return (
                      <button
                        key={opt.role}
                        type="button"
                        onClick={() => handleSelectRole(opt)}
                        className={`text-left p-3 rounded-xl border transition-all text-xs flex flex-col justify-between ${
                          isSelected
                            ? 'bg-slate-50 border-slate-900 shadow-sm ring-1 ring-slate-900'
                            : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-semibold text-slate-900">{opt.title}</span>
                          {opt.icon}
                        </div>
                        <span className="text-[11px] text-slate-500 line-clamp-2 leading-tight">
                          {opt.subtitle}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                className="w-full mt-4 flex items-center justify-center gap-2 py-3 px-4 bg-[#0F172A] hover:bg-slate-800 active:bg-slate-950 text-white rounded-lg font-medium text-sm transition shadow-sm cursor-pointer"
              >
                <span>Sign In to Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Bottom Security Pill */}
          <div className="mt-4 flex justify-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100/90 border border-slate-200 text-[11px] text-slate-600 font-medium shadow-2xs">
              <Lock className="w-3 h-3 text-slate-500" />
              <span>Role-Based Access Control (RBAC) Enforced</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
