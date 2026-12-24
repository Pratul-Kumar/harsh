import React from 'react';
import Link from 'next/link';
import { BrandLogo } from '@/components/ui/BrandLogo';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] bg-[#F5F1E9] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-[#FFFFFF] border border-[#E6DED1] p-10 text-center space-y-5">
        <BrandLogo variant="emblem" className="mx-auto" />
        <p className="text-[11px] tracking-[0.24em] uppercase text-[#C3A36B] font-semibold">
          404 · Page Not Found
        </p>
        <h1 className="font-serif text-4xl text-[#44372D]">Step Back to Elegance</h1>
        <p className="text-sm text-[#8B8175]">
          The page or footwear silhouette you are looking for could not be found.
        </p>
        <Link
          href="/shop"
          className="inline-block px-7 py-3.5 bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.18em] uppercase"
        >
          Explore Collection
        </Link>
      </div>
    </div>
  );
}
