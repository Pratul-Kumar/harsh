import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Our Story',
  description: 'Discover the philosophy and quiet luxury aesthetic of LUMISOLE.',
};

export default function AboutPage() {
  return (
    <div className="bg-[#F5F1E9] min-h-screen">
      <section className="bg-[#EAE3D8]/50 border-b border-[#E6DED1] py-16 lg:py-24">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <p className="text-[11px] tracking-[0.26em] uppercase text-[#C3A36B] font-semibold">
            Our Story
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-[#44372D]">
            Elegance in Every Step.
          </h1>
          <p className="text-base sm:text-lg text-[#8B8175] leading-relaxed">
            LUMISOLE is built around the belief that great footwear should feel as beautiful as it looks.
          </p>
        </div>
      </section>

      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-6">
            <div className="aspect-[4/3] overflow-hidden border border-[#E6DED1] bg-[#EAE3D8]">
              <img
                src="/images/campaigns/brand-story.jpg"
                alt="LUMISOLE design atelier"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-6 space-y-6">
            <h2 className="font-serif text-3xl sm:text-4xl text-[#44372D]">
              Quiet Luxury for Everyday Movement
            </h2>
            <p className="text-base text-[#8B8175] leading-relaxed">
              We bring together timeless aesthetics, thoughtful design and everyday comfort to create footwear that moves with you—from structured loafers and minimalist sneakers to serene slides and lounge slippers.
            </p>
            <p className="text-base text-[#8B8175] leading-relaxed">
              Guided by warm ivory, espresso, and champagne-gold tones, every LUMISOLE silhouette is proportioned to pair effortlessly with modern wardrobes.
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2.5 px-7 py-4 bg-[#44372D] text-[#F5F1E9] text-[11px] tracking-[0.2em] uppercase font-medium hover:bg-[#C3A36B] hover:text-[#44372D] transition-colors"
            >
              Explore the Collection
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
