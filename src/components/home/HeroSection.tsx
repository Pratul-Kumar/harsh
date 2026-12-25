'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

interface HeroSectionProps {
  eyebrow?: string;
  headline?: string;
  subheadline?: string;
  heroImage?: string;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  eyebrow = 'Indian Footwear House',
  headline = 'Step Into Your Style.',
  subheadline = 'Where timeless design meets everyday comfort. Discover footwear thoughtfully designed for every step.',
  heroImage = '/images/campaigns/hero-footwear.jpg',
}) => {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const imageY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [0, 36]);

  return (
    <section
      ref={sectionRef}
      className="relative bg-[#F5F1E9] border-b border-[#E6DED1] overflow-hidden"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Staggered Editorial Copy */}
          <div className="lg:col-span-5 space-y-7">
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center gap-3 text-[11px] tracking-[0.26em] uppercase text-[#8B8175] font-medium"
            >
              <span className="w-8 h-[1px] bg-[#C3A36B]" />
              {eyebrow}
            </motion.div>

            <motion.h1
              initial={reduced ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="font-serif text-4xl sm:text-6xl lg:text-[72px] font-medium text-[#44372D] leading-[1.02] tracking-tight"
            >
              {headline}
            </motion.h1>

            <motion.p
              initial={reduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="text-base sm:text-lg text-[#8B8175] leading-relaxed max-w-md"
            >
              {subheadline}
            </motion.p>

            <motion.div
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-wrap items-center gap-4 pt-2"
            >
              <Link
                href="/shop"
                className="group inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-[var(--radius-button)] bg-[#44372D] text-[#F5F1E9] text-[11px] tracking-[0.2em] uppercase font-medium hover:bg-[#C3A36B] hover:text-[#44372D] transition-colors duration-300 active:scale-[0.985]"
              >
                Explore the Collection
                <ArrowRight
                  className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
                  strokeWidth={1.5}
                />
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center justify-center px-7 py-4 rounded-[var(--radius-button)] border border-[#44372D] text-[#44372D] text-[11px] tracking-[0.2em] uppercase font-medium hover:bg-[#EAE3D8] transition-colors duration-300 active:scale-[0.985]"
              >
                Discover Our Story
              </Link>
            </motion.div>
          </div>

          {/* Cinematic Hero Photography with subtle reveal + parallax */}
          <div className="lg:col-span-7">
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="relative aspect-[4/3] sm:aspect-[16/11] lg:aspect-[5/4] overflow-hidden rounded-[var(--radius-editorial)] bg-[#EAE3D8] border border-[#E6DED1] shadow-[0_20px_50px_rgba(68,55,45,0.08)]"
            >
              <motion.div
                style={{ y: imageY }}
                initial={reduced ? false : { scale: 1.05 }}
                animate={{ scale: 1.01 }}
                transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
                className="relative w-full h-full will-change-transform"
              >
                <Image
                  src={heroImage || '/images/campaigns/hero-footwear.jpg'}
                  alt="LUMISOLE editorial footwear campaign on travertine stone"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover"
                />
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
};
