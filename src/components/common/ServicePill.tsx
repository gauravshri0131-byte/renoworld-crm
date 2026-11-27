import React from 'react';
import { ServiceType } from '../../types';

interface ServicePillProps {
  service: ServiceType | string;
  size?: 'sm' | 'md';
}

export const ServicePill: React.FC<ServicePillProps> = ({ service, size = 'md' }) => {
  let style = 'bg-slate-100 text-slate-700 border-slate-200';

  switch (service) {
    case 'Interior & Fit Out':
      style = 'bg-sky-50 text-sky-700 border-sky-200';
      break;
    case 'AC / HVAC':
      style = 'bg-teal-50 text-teal-700 border-teal-200';
      break;
    case 'Electrical':
      style = 'bg-purple-50 text-purple-700 border-purple-200';
      break;
    case 'ATM Maintenance':
      style = 'bg-emerald-50 text-emerald-700 border-emerald-200';
      break;
    case 'Facility Management':
      style = 'bg-indigo-50 text-indigo-700 border-indigo-200';
      break;
    case 'Repair & Maintenance':
      style = 'bg-amber-50 text-amber-800 border-amber-200';
      break;
    case 'Civil':
      style = 'bg-orange-50 text-orange-800 border-orange-200';
      break;
    case 'Plumbing':
      style = 'bg-cyan-50 text-cyan-700 border-cyan-200';
      break;
    case 'Carpentry':
      style = 'bg-yellow-50 text-yellow-800 border-yellow-200';
      break;
    case 'Carpet Cleaning':
      style = 'bg-emerald-50 text-emerald-700 border-emerald-200';
      break;
    case 'Shutter':
      style = 'bg-rose-50 text-rose-700 border-rose-200';
      break;
    case 'Security':
      style = 'bg-slate-100 text-slate-800 border-slate-300';
      break;
    default:
      style = 'bg-slate-100 text-slate-700 border-slate-200';
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style} ${
        size === 'sm' ? 'text-[11px] px-2' : ''
      }`}
    >
      {service}
    </span>
  );
};
