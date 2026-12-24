import React from 'react';

export default function Loading() {
  return (
    <div
      className="min-h-[75vh] bg-[#F5F1E9] py-12 lg:py-16"
      aria-busy="true"
      aria-label="Loading page content"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
        {/* Header / Hero Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-5">
            <div className="skeleton h-3 w-40 rounded-[6px]" />
            <div className="skeleton h-12 w-4/5 rounded-[8px]" />
            <div className="skeleton h-12 w-3/5 rounded-[8px]" />
            <div className="skeleton h-4 w-full rounded-[6px]" />
            <div className="skeleton h-4 w-2/3 rounded-[6px]" />
            <div className="flex gap-3 pt-2">
              <div className="skeleton h-12 w-40 rounded-[var(--radius-button)]" />
              <div className="skeleton h-12 w-36 rounded-[var(--radius-button)]" />
            </div>
          </div>
          <div className="lg:col-span-7">
            <div className="skeleton aspect-[4/3] sm:aspect-[16/10] w-full rounded-[var(--radius-editorial)] border border-[#E6DED1]" />
          </div>
        </div>

        {/* Product Grid Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-product)] p-2.5 space-y-4"
            >
              <div className="skeleton aspect-[4/5] w-full rounded-[var(--radius-image)]" />
              <div className="px-2 pb-2 space-y-2.5">
                <div className="skeleton h-2.5 w-20 rounded-[4px]" />
                <div className="skeleton h-5 w-3/4 rounded-[5px]" />
                <div className="skeleton h-4 w-24 rounded-[5px]" />
                <div className="skeleton h-10 w-full rounded-[var(--radius-button)] mt-2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
