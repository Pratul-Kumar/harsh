import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Return & Refund Policy' };

export default function ReturnsPolicyPage() {
  return (
    <div className="bg-[#F5F1E9] min-h-screen py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 bg-[#FFFFFF] border border-[#E6DED1] p-8 sm:p-12 space-y-5">
        <p className="text-[11px] tracking-[0.24em] uppercase text-[#C3A36B] font-semibold">Client Care</p>
        <h1 className="font-serif text-4xl text-[#44372D]">Return &amp; Refund Policy</h1>
        <p className="text-sm text-[#8B8175] leading-relaxed">
          We offer a 7-day exchange or return window from the date of delivery for unworn footwear in its original packaging.
        </p>
        <p className="text-sm text-[#8B8175] leading-relaxed">
          Approved refunds are processed back to the original payment method within 5–7 business days.
        </p>
      </div>
    </div>
  );
}
