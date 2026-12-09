import React from 'react';
import { ChevronDown } from 'lucide-react';

interface KpiCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  iconBgColor?: string;
  isAmberHighlight?: boolean;
  isActive?: boolean;
  onClick?: () => void;
  hasDropdown?: boolean;
  onDropdownClick?: () => void;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  icon,
  iconBgColor = 'bg-slate-100',
  isAmberHighlight = false,
  isActive = false,
  onClick,
  hasDropdown = false,
  onDropdownClick,
}) => {
  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`rounded-2xl p-5 border transition-all duration-200 ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md' : ''
      } ${
        isAmberHighlight
          ? `bg-[#FEF3C7] border-[#F59E0B] shadow-sm ${isActive ? 'ring-2 ring-amber-600' : ''}`
          : `bg-white border-[#E2E8F0] shadow-subtle hover:border-slate-300 ${
              isActive ? 'ring-2 ring-slate-900 border-slate-900' : ''
            }`
      }`}
    >
      <div className="flex items-center justify-between">
        {/* Metric Icon */}
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center ${
            isAmberHighlight ? 'bg-amber-200/70 text-amber-800' : iconBgColor
          }`}
        >
          {icon}
        </div>

        {/* Optional View All / Dropdown */}
        {hasDropdown && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onDropdownClick) onDropdownClick();
              else if (onClick) onClick();
            }}
            className="flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900 transition cursor-pointer"
          >
            <span>view all</span>
            <ChevronDown className="w-3 h-3" />
          </button>
        )}
      </div>

      <div className="mt-4">
        <p
          className={`text-xs font-medium tracking-tight ${
            isAmberHighlight ? 'text-amber-900 font-semibold' : 'text-slate-500'
          }`}
        >
          {label}
        </p>
        <p
          className={`font-mono text-2xl sm:text-3xl font-bold tracking-tight mt-1 tabular-nums ${
            isAmberHighlight ? 'text-amber-950 font-extrabold' : 'text-slate-900'
          }`}
        >
          {value}
        </p>
        {onClick && (
          <p
            className={`text-[10px] mt-1.5 font-medium ${
              isAmberHighlight ? 'text-amber-800/80' : 'text-slate-400'
            }`}
          >
            Click to view full details →
          </p>
        )}
      </div>
    </div>
  );
};
