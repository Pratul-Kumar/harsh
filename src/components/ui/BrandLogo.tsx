'use client';

import React from 'react';

interface BrandLogoProps {
  variant?: 'header' | 'footer' | 'emblem';
  showTagline?: boolean;
  className?: string;
}

/**
 * Renders the EXACT uploaded watermark-free LUMISOLE brand assets:
 * - Emblem: /brand/lumisole-logo.jpg
 * - Wordmark: /brand/lumisole-wordmark.jpg
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'header',
  showTagline = false,
  className = '',
}) => {
  const isFooter = variant === 'footer';
  const isEmblemOnly = variant === 'emblem';

  if (isEmblemOnly) {
    return (
      <div
        className={`relative overflow-hidden rounded-full shrink-0 border border-[#E6DED1] bg-[#F5F1E9] w-10 h-10 ${className}`}
      >
        <img
          src="/brand/lumisole-logo.jpg"
          alt="LUMISOLE Official Emblem"
          className="w-full h-full object-cover scale-[1.52] pointer-events-none"
        />
      </div>
    );
  }

  if (isFooter) {
    return (
      <div className={`inline-flex items-center gap-3.5 select-none ${className}`}>
        <div className="relative overflow-hidden rounded-full shrink-0 border border-[#C3A36B]/50 bg-[#F5F1E9] w-11 h-11">
          <img
            src="/brand/lumisole-logo.jpg"
            alt="LUMISOLE Official Emblem"
            className="w-full h-full object-cover scale-[1.52] pointer-events-none"
          />
        </div>
        <div className="flex flex-col leading-none">
          <span className="font-serif text-[22px] font-semibold tracking-[0.24em] uppercase text-[#F5F1E9]">
            LUMISOLE
          </span>
          {showTagline && (
            <span className="text-[9px] tracking-[0.24em] uppercase mt-1.5 font-medium text-[#C3A36B]">
              Elegance in Every Step.
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* Official LS Emblem */}
      <div className="relative overflow-hidden rounded-full shrink-0 border border-[#E6DED1] bg-[#F5F1E9] w-10 h-10">
        <img
          src="/brand/lumisole-logo.jpg"
          alt="LUMISOLE Official Emblem"
          className="w-full h-full object-cover scale-[1.52] pointer-events-none"
        />
      </div>

      {/* Official LUMISOLE Wordmark (seamless blend on ivory/white) */}
      <div className="flex flex-col leading-none">
        <div className="relative h-7 sm:h-8 w-[124px] sm:w-[140px] overflow-hidden">
          <img
            src="/brand/lumisole-wordmark.jpg"
            alt="LUMISOLE"
            className="w-full h-full object-cover scale-[1.5] mix-blend-multiply pointer-events-none"
          />
        </div>
        {showTagline && (
          <span className="text-[9px] tracking-[0.24em] uppercase mt-0.5 font-medium text-[#8B8175]">
            Elegance in Every Step.
          </span>
        )}
      </div>
    </div>
  );
};
