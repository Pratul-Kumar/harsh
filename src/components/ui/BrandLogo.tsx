'use client';

import React from 'react';

interface BrandLogoProps {
  variant?: 'header' | 'footer' | 'emblem';
  showTagline?: boolean;
  className?: string;
}

/**
 * Renders the EXACT uploaded LUMISOLE LS emblem (/brand/lumisole-logo.jpg)
 * without recreating, altering, or distorting its proportions or letterforms.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'header',
  showTagline = false,
  className = '',
}) => {
  const isFooter = variant === 'footer';
  const isEmblemOnly = variant === 'emblem';

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      {/* Exact Uploaded LS Emblem */}
      <div
        className={`relative overflow-hidden rounded-full shrink-0 border ${
          isFooter
            ? 'w-11 h-11 border-[#C3A36B]/50 bg-[#F5F1E9]'
            : 'w-10 h-10 border-[#E6DED1] bg-[#F5F1E9]'
        }`}
      >
        <img
          src="/brand/lumisole-logo.jpg"
          alt="LUMISOLE Official Emblem"
          className="w-full h-full object-cover scale-[1.82] pointer-events-none"
        />
      </div>

      {!isEmblemOnly && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-serif text-[21px] sm:text-[23px] font-semibold tracking-[0.24em] uppercase ${
              isFooter ? 'text-[#F5F1E9]' : 'text-[#44372D]'
            }`}
          >
            LUMISOLE
          </span>
          {showTagline && (
            <span
              className={`text-[9px] tracking-[0.24em] uppercase mt-1 font-medium ${
                isFooter ? 'text-[#C3A36B]' : 'text-[#8B8175]'
              }`}
            >
              Elegance in Every Step.
            </span>
          )}
        </div>
      )}
    </div>
  );
};
