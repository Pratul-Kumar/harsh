import React from 'react';
import { BrandLogo } from '@/components/ui/BrandLogo';

export default function Loading() {
  return (
    <div className="min-h-[60vh] bg-[#F5F1E9] flex flex-col items-center justify-center px-4 gap-5">
      <BrandLogo variant="emblem" />
      <p className="text-[11px] tracking-[0.26em] uppercase text-[#8B8175]">
        Loading Collection...
      </p>
    </div>
  );
}
