import { UserRole } from '../types';

export interface RolePermissions {
  role: UserRole;
  title: string;
  defaultLanding: string;
  allowedNavs: string[];
  canCreateJob: boolean;
  canEditTechnicalScope: boolean;
  canEditWorkExecution: boolean;
  canManageQuotations: boolean;
  canManageApprovalsPo: boolean;
  canIssueInvoices: boolean;
  canRecordPayments: boolean;
  canViewFinancialTotals: boolean;
  canResetData: boolean;
  canExportExcel: boolean;
}

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissions> = {
  SUPER_ADMIN: {
    role: 'SUPER_ADMIN',
    title: 'Super Admin / Director',
    defaultLanding: 'dashboard',
    allowedNavs: [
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
    ],
    canCreateJob: true,
    canEditTechnicalScope: true,
    canEditWorkExecution: true,
    canManageQuotations: true,
    canManageApprovalsPo: true,
    canIssueInvoices: true,
    canRecordPayments: true,
    canViewFinancialTotals: true,
    canResetData: true,
    canExportExcel: true,
  },
  OPS_MANAGER: {
    role: 'OPS_MANAGER',
    title: 'Operations Manager',
    defaultLanding: 'register',
    allowedNavs: [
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
    ],
    canCreateJob: true,
    canEditTechnicalScope: true,
    canEditWorkExecution: true,
    canManageQuotations: true,
    canManageApprovalsPo: true,
    canIssueInvoices: false, // View-only on billing
    canRecordPayments: false, // Cannot record payments
    canViewFinancialTotals: true,
    canResetData: false,
    canExportExcel: true,
  },
  FIELD_ENGINEER: {
    role: 'FIELD_ENGINEER',
    title: 'Field Engineer / Supervisor',
    defaultLanding: 'work',
    allowedNavs: ['work', 'wcr', 'register', 'lookup'],
    canCreateJob: false,
    canEditTechnicalScope: true,
    canEditWorkExecution: true,
    canManageQuotations: false,
    canManageApprovalsPo: false,
    canIssueInvoices: false,
    canRecordPayments: false,
    canViewFinancialTotals: false, // Financial KPIs are hidden/locked
    canResetData: false,
    canExportExcel: false,
  },
  ACCOUNTS: {
    role: 'ACCOUNTS',
    title: 'Accounts & Billing Officer',
    defaultLanding: 'invoices',
    allowedNavs: [
      'invoices',
      'payments',
      'payment_distribution',
      'outputs',
      'client_docs',
      'dashboard',
      'register',
      'lookup',
    ],
    canCreateJob: false,
    canEditTechnicalScope: false, // Cannot alter technical scope
    canEditWorkExecution: false,
    canManageQuotations: false,
    canManageApprovalsPo: false,
    canIssueInvoices: true,
    canRecordPayments: true,
    canViewFinancialTotals: true,
    canResetData: false,
    canExportExcel: true,
  },
};
