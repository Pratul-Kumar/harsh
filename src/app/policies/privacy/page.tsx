import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Privacy Policy' };

export default function PrivacyPolicyPage() {
  return (
    <div className="bg-[#F5F1E9] min-h-screen py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 bg-[#FFFFFF] border border-[#E6DED1] p-8 sm:p-12 space-y-5">
        <p className="text-[11px] tracking-[0.24em] uppercase text-[#C3A36B] font-semibold">Legal</p>
        <h1 className="font-serif text-4xl text-[#44372D]">Privacy Policy</h1>
        <p className="text-sm text-[#8B8175] leading-relaxed">
          LUMISOLE respects your privacy. Customer contact details, shipping addresses, and order records are used solely to fulfill orders and provide account services.
        </p>
        <p className="text-sm text-[#8B8175] leading-relaxed">
          Online payments are processed through Razorpay with server-side signature verification; LUMISOLE never stores card details on its servers.
        </p>
      </div>
    </div>
  );
}
