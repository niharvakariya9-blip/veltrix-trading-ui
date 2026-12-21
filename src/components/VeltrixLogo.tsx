import React from 'react';

interface VeltrixLogoProps {
  compact?: boolean;
  showTagline?: boolean;
}

export const VeltrixLogo: React.FC<VeltrixLogoProps> = ({
  compact = false,
  showTagline = true,
}) => {
  return (
    <div className="flex items-center gap-2.5 select-none">
      {/* Vector Mark inspired by VELTRIX logo: V-swoosh + 4 candlesticks + upward arrow */}
      <div className="w-9 h-9 rounded-lg bg-[#0B1120] border border-[#263449] p-1 shadow-xs flex items-center justify-center shrink-0">
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none">
          {/* Candlesticks */}
          <line x1="23" y1="16" x2="23" y2="27" stroke="#00C087" strokeWidth="2" strokeLinecap="round" />
          <rect x="21" y="19" width="4" height="5.5" rx="0.8" fill="#00C087" />

          <line x1="31" y1="12" x2="31" y2="24" stroke="#FF5B6E" strokeWidth="2" strokeLinecap="round" />
          <rect x="29" y="15" width="4" height="6.5" rx="0.8" fill="#FF5B6E" />

          <line x1="39" y1="9" x2="39" y2="22" stroke="#00C087" strokeWidth="2" strokeLinecap="round" />
          <rect x="37" y="12" width="4" height="7" rx="0.8" fill="#00C087" />

          <line x1="47" y1="10" x2="47" y2="24" stroke="#FF5B6E" strokeWidth="2" strokeLinecap="round" />
          <rect x="45" y="13" width="4" height="7.5" rx="0.8" fill="#FF5B6E" />

          {/* V left stroke */}
          <path
            d="M11 26L22 49L28 38"
            stroke="#F1F5F9"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Green Swoosh + Arrow */}
          <path
            d="M22 49C28 36 39 27 52 21"
            stroke="#00C087"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M45 19L53.5 20L50 28"
            stroke="#00C087"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {!compact && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-1.5">
            <span className="font-extrabold text-sm sm:text-base tracking-wider text-slate-900 dark:text-[#F1F5F9]">
              VELTRI<span className="text-[#00C087]">X</span>
            </span>
            <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#3B82F6]/15 text-[#3B82F6] border border-[#3B82F6]/30">
              INDIA
            </span>
          </div>
          {showTagline && (
            <span className="text-[9px] font-semibold tracking-[0.14em] text-slate-500 dark:text-[#94A3B8] hidden sm:block mt-0.5">
              TRADE • ANALYZE • GROW
            </span>
          )}
        </div>
      )}
    </div>
  );
};
