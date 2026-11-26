import React from 'react';
import { Priority } from '../../types';

interface PriorityBadgeProps {
  priority: Priority;
  size?: 'sm' | 'md';
}

export const PriorityBadge: React.FC<PriorityBadgeProps> = ({ priority, size = 'md' }) => {
  let style = 'bg-slate-100 text-slate-700 border-slate-200';

  switch (priority) {
    case 'Critical':
    case 'Urgent':
      style = 'bg-rose-100 text-rose-800 border-rose-200 font-semibold';
      break;
    case 'High':
      style = 'bg-rose-50 text-rose-700 border-rose-200';
      break;
    case 'Medium':
      style = 'bg-amber-50 text-amber-800 border-amber-200';
      break;
    case 'Low':
      style = 'bg-slate-100 text-slate-600 border-slate-200';
      break;
  }

  return (
    <span
      className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style} ${
        size === 'sm' ? 'text-[11px] px-2' : ''
      }`}
    >
      {priority}
    </span>
  );
};
