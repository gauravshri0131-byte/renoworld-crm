import React from 'react';

interface LogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export const Logo: React.FC<LogoProps> = ({
  variant = 'light',
  size = 'md',
  showTagline = false,
}) => {
  const isDark = variant === 'dark';

  const iconSizes = {
    sm: 'w-7 h-7',
    md: 'w-8 h-8',
    lg: 'w-10 h-10',
  };

  const textSizes = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-xl',
  };

  return (
    <div className="flex items-center gap-3">
      {/* Architectural Logo Graphic */}
      <div
        className={`${iconSizes[size]} relative flex items-center justify-center rounded-lg ${
          isDark
            ? 'bg-slate-800/80 border border-slate-700 shadow-inner'
            : 'bg-navy-900 border border-slate-800 shadow-sm'
        }`}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-5 h-5 text-white"
        >
          {/* Left tower */}
          <path
            d="M6 26V9L15 4V26H6Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-sky-400"
          />
          {/* Right tower */}
          <path
            d="M15 13L26 8V26H15"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-white"
          />
          {/* Architectural horizontal window lines */}
          <path d="M9 14H12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-sky-300" />
          <path d="M9 18H12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-sky-300" />
          <path d="M9 22H12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-sky-300" />
          <path d="M19 17H22" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-slate-300" />
          <path d="M19 21H22" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-slate-300" />
        </svg>
      </div>

      <div className="flex flex-col">
        <div className="flex items-center tracking-tight leading-none font-bold">
          <span className={`${textSizes[size]} ${isDark ? 'text-white' : 'text-slate-900'} font-extrabold tracking-wider`}>
            RENOWORLD
          </span>
          <span className={`${size === 'sm' ? 'text-[10px]' : 'text-xs'} ml-1.5 font-semibold ${isDark ? 'text-slate-400' : 'text-slate-600'} tracking-widest uppercase`}>
            ENTERPRISES
          </span>
        </div>
        {showTagline && (
          <span className="text-[10px] text-slate-400 uppercase tracking-widest font-medium mt-0.5">
            Facility & Operations CRM
          </span>
        )}
      </div>
    </div>
  );
};
