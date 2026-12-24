'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { BrandLogo } from '@/components/ui/BrandLogo';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('LUMISOLE runtime error:', error);
  }, [error]);

  return (
    <div className="min-h-[70vh] bg-[#F5F1E9] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-[#FFFFFF] border border-[#E6DED1] p-10 text-center space-y-5">
        <BrandLogo variant="emblem" className="mx-auto" />
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#C3A36B] font-semibold">
          Temporary Interruption
        </p>
        <h1 className="font-serif text-3xl text-[#44372D]">Something Went Wrong</h1>
        <p className="text-sm text-[#8B8175]">
          We encountered an unexpected issue loading this view. Please try again.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={reset}
            className="px-6 py-3 bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.16em] uppercase"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="px-6 py-3 border border-[#44372D] text-[#44372D] text-xs tracking-[0.16em] uppercase"
          >
            Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
