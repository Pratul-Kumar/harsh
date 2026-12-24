import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Shipping Policy' };

export default function ShippingPolicyPage() {
  return (
    <div className="bg-[#F5F1E9] min-h-screen py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 bg-[#FFFFFF] border border-[#E6DED1] p-8 sm:p-12 space-y-5">
        <p className="text-[11px] tracking-[0.24em] uppercase text-[#C3A36B] font-semibold">Client Care</p>
        <h1 className="font-serif text-4xl text-[#44372D]">Shipping Policy</h1>
        <p className="text-sm text-[#8B8175] leading-relaxed">
          LUMISOLE offers complimentary shipping across India on all orders above ₹999. Orders under ₹999 carry a flat ₹99 shipping fee.
        </p>
        <p className="text-sm text-[#8B8175] leading-relaxed">
          Orders are typically dispatched within 24–48 business hours and delivered within 3–6 business days depending on your PIN code.
        </p>
      </div>
    </div>
  );
}
