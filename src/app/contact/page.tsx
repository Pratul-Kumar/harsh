import React from 'react';
import type { Metadata } from 'next';
import { Mail, MapPin, Clock } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Contact Us',
  description: 'Connect with LUMISOLE customer care and atelier support.',
};

export default function ContactPage() {
  return (
    <div className="bg-[#F5F1E9] min-h-screen py-16 lg:py-24">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
        <div className="text-center space-y-3">
          <p className="text-[11px] tracking-[0.24em] uppercase text-[#C3A36B] font-semibold">
            Client Concierge
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#44372D]">Contact LUMISOLE</h1>
          <p className="text-sm sm:text-base text-[#8B8175] max-w-xl mx-auto">
            Our client care team is available to assist with sizing, order inquiries, and styling guidance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#FFFFFF] border border-[#E6DED1] p-7 space-y-3">
            <Mail className="w-5 h-5 text-[#C3A36B]" strokeWidth={1.5} />
            <h2 className="font-serif text-2xl text-[#44372D]">Email</h2>
            <p className="text-sm text-[#8B8175]">concierge@lumisole.example</p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E6DED1] p-7 space-y-3">
            <MapPin className="w-5 h-5 text-[#C3A36B]" strokeWidth={1.5} />
            <h2 className="font-serif text-2xl text-[#44372D]">Atelier</h2>
            <p className="text-sm text-[#8B8175]">Mumbai, India (By Appointment)</p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E6DED1] p-7 space-y-3">
            <Clock className="w-5 h-5 text-[#C3A36B]" strokeWidth={1.5} />
            <h2 className="font-serif text-2xl text-[#44372D]">Hours</h2>
            <p className="text-sm text-[#8B8175]">Mon – Sat · 10:00 AM – 7:00 PM IST</p>
          </div>
        </div>
      </div>
    </div>
  );
}
