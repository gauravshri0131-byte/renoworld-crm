import React from 'react';
import { PipelineStatus } from '../../types';

interface StatusBadgeProps {
  status: PipelineStatus | string;
  variant?: 'chevron' | 'pill';
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  variant = 'pill',
  size = 'md',
}) => {
  // Chevron style matching Mockup B Recent Active Jobs table
  if (variant === 'chevron') {
    let colors = 'bg-slate-100 text-slate-700 border-slate-200';
    let accentDot = 'bg-slate-400';

    switch (status) {
      case 'Work In Progress':
        colors = 'bg-indigo-50/90 text-indigo-700 border-indigo-200 hover:bg-indigo-100/80';
        accentDot = 'bg-indigo-500';
        break;
      case 'Completed':
        colors = 'bg-amber-50/90 text-amber-800 border-amber-200 hover:bg-amber-100/80';
        accentDot = 'bg-amber-500';
        break;
      case 'Invoice Raised':
        colors = 'bg-purple-50/90 text-purple-700 border-purple-200 hover:bg-purple-100/80';
        accentDot = 'bg-purple-500';
        break;
      case 'Payment Received':
      case 'Closed':
        colors = 'bg-emerald-50/90 text-emerald-700 border-emerald-200 hover:bg-emerald-100/80';
        accentDot = 'bg-emerald-500';
        break;
      case 'Quotation Sent':
      case 'PO Received':
        colors = 'bg-sky-50/90 text-sky-700 border-sky-200 hover:bg-sky-100/80';
        accentDot = 'bg-sky-500';
        break;
      case 'Approval Pending':
      case 'Part Payment':
        colors = 'bg-amber-50 text-amber-800 border-amber-200';
        accentDot = 'bg-amber-500';
        break;
      case 'Cancelled':
        colors = 'bg-rose-50 text-rose-700 border-rose-200';
        accentDot = 'bg-rose-500';
        break;
      default:
        colors = 'bg-slate-100 text-slate-700 border-slate-200';
        accentDot = 'bg-slate-400';
    }

    return (
      <div
        className={`inline-flex items-center gap-2 px-3 py-1 text-xs font-medium rounded-full border shadow-2xs transition-colors ${colors}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${accentDot}`} />
        <span>{status}</span>
        <svg
          className="w-3 h-3 opacity-50 ml-0.5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </div>
    );
  }

  // Regular rounded pill badge
  let style = 'bg-slate-100 text-slate-700 border-slate-200';
  switch (status) {
    case 'New':
      style = 'bg-slate-100 text-slate-700 border-slate-200';
      break;
    case 'Quotation Sent':
      style = 'bg-sky-50 text-sky-700 border-sky-200';
      break;
    case 'Approval Pending':
      style = 'bg-amber-50 text-amber-800 border-amber-200';
      break;
    case 'Approved':
      style = 'bg-teal-50 text-teal-700 border-teal-200';
      break;
    case 'PO Received':
      style = 'bg-blue-50 text-blue-700 border-blue-200';
      break;
    case 'Work In Progress':
      style = 'bg-indigo-50 text-indigo-700 border-indigo-200';
      break;
    case 'Completed':
      style = 'bg-teal-50 text-teal-800 border-teal-200';
      break;
    case 'Invoice Raised':
      style = 'bg-purple-50 text-purple-700 border-purple-200';
      break;
    case 'Part Payment':
      style = 'bg-amber-50 text-amber-800 border-amber-200';
      break;
    case 'Payment Received':
    case 'Closed':
      style = 'bg-emerald-50 text-emerald-700 border-emerald-200';
      break;
    case 'Cancelled':
      style = 'bg-rose-50 text-rose-700 border-rose-200';
      break;
    default:
      style = 'bg-slate-100 text-slate-700 border-slate-200';
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border ${style} ${
        size === 'sm' ? 'text-[11px] px-2 py-0.2' : ''
      }`}
    >
      {status}
    </span>
  );
};
