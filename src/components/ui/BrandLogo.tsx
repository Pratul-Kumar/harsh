'use client';

import React from 'react';
import Image from 'next/image';

interface BrandLogoProps {
  variant?: 'header' | 'footer' | 'emblem';
  showTagline?: boolean;
  className?: string;
}

/**
 * Renders the EXACT uploaded LUMISOLE brand assets with transparent backgrounds:
 * - Emblem: /brand/lumisole-logo.png (386x390 transparent PNG)
 * - Wordmark: /brand/lumisole-wordmark.png (686x178 transparent PNG)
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
      <Image
        src="/brand/lumisole-logo.png"
        alt="LUMISOLE Official Emblem"
        width={40}
        height={40}
        priority
        className={`w-10 h-10 object-contain shrink-0 pointer-events-none select-none ${className}`}
      />
    );
  }

  return (
    <div className={`inline-flex items-center gap-1.5 sm:gap-2.5 select-none ${className}`}>
      <Image
        src="/brand/lumisole-logo.png"
        alt="LUMISOLE Official Emblem"
        width={44}
        height={44}
        priority
        className={`${
          isFooter ? 'w-11 h-11' : 'w-7 h-7 sm:w-10 sm:h-10'
        } object-contain shrink-0 pointer-events-none`}
      />

      <div className="flex flex-col leading-none">
        <Image
          src="/brand/lumisole-wordmark.png"
          alt="LUMISOLE"
          width={150}
          height={39}
          priority
          className={`${
            isFooter ? 'h-8 sm:h-9 brightness-125' : 'h-5 sm:h-8'
          } w-auto object-contain object-left pointer-events-none`}
        />
        {showTagline && (
          <span
            className={`text-[9px] tracking-[0.24em] uppercase mt-1.5 font-medium ${
              isFooter ? 'text-[#C3A36B]' : 'text-[#8B8175]'
            }`}
          >
            Elegance in Every Step.
          </span>
        )}
      </div>
    </div>
  );
};
