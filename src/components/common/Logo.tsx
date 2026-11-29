import React from 'react';
import { RW_MARK_DATA_URI } from '../../data/logoAssets';

interface LogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  iconOnly?: boolean;
}

export const Logo: React.FC<LogoProps> = ({
  variant = 'light',
  size = 'md',
  showTagline = false,
  iconOnly = false,
}) => {
  const isDark = variant === 'dark';

  const imgHeights = {
    sm: 'h-7 w-auto',
    md: 'h-9 w-auto',
    lg: 'h-12 w-auto',
  };

  const mainTextSizes = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-lg',
  };

  const subTextSizes = {
    sm: 'text-[10px]',
    md: 'text-[11px]',
    lg: 'text-xs',
  };

  return (
    <div className="flex items-center gap-2.5 select-none">
      {/* Uploaded Brand Emblem */}
      <div
        className={`flex items-center justify-center rounded-lg px-1.5 py-1 flex-shrink-0 ${
          isDark
            ? 'bg-white/95 shadow-sm ring-1 ring-white/20'
            : 'bg-slate-50 border border-slate-200/80 shadow-2xs'
        }`}
      >
        <img
          src={RW_MARK_DATA_URI}
          alt="Renoworld Enterprises Logo"
          className={`${imgHeights[size]} object-contain`}
        />
      </div>

      {!iconOnly && (
        <div className="flex flex-col leading-none">
          <div className="flex flex-wrap items-baseline gap-1 tracking-tight">
            <span
              className={`${mainTextSizes[size]} font-extrabold tracking-wide text-[#FF5C6D]`}
            >
              RENOWORLD
            </span>
            <span
              className={`${subTextSizes[size]} font-bold tracking-wider uppercase text-[#3E91AF]`}
            >
              ENTERPRISES
            </span>
          </div>
          {showTagline && (
            <span
              className={`text-[10px] uppercase tracking-widest font-medium mt-1 ${
                isDark ? 'text-slate-300' : 'text-slate-500'
              }`}
            >
              Facility &amp; Operations CRM
            </span>
          )}
        </div>
      )}
    </div>
  );
};
