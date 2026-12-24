'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import type { Product } from '@/types/ecommerce';
import { ProductCard } from '@/components/products/ProductCard';

interface ProductCarouselProps {
  products: Product[];
}

export const ProductCarousel: React.FC<ProductCarouselProps> = ({ products }) => {
  const reduced = useReducedMotion();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);
  const dragState = useRef({ active: false, startX: 0, scrollLeft: 0 });

  const scrollByCard = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const cardWidth = Math.min(340, el.clientWidth * 0.85);
    if (dir === 1 && el.scrollLeft + el.clientWidth >= el.scrollWidth - 16) {
      el.scrollTo({ left: 0, behavior: 'smooth' });
    } else {
      el.scrollBy({ left: dir * (cardWidth + 24), behavior: 'smooth' });
    }
  };

  // Slow, restrained auto-advance (pauses on hover/touch & respects reduced motion)
  useEffect(() => {
    if (reduced || paused) return;
    const timer = setInterval(() => {
      scrollByCard(1);
    }, 4800);
    return () => clearInterval(timer);
  }, [reduced, paused]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (!el || e.pointerType !== 'mouse') return;
    dragState.current = {
      active: true,
      startX: e.pageX - el.offsetLeft,
      scrollLeft: el.scrollLeft,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (!el || !dragState.current.active) return;
    const x = e.pageX - el.offsetLeft;
    const walk = (x - dragState.current.startX) * 1.1;
    el.scrollLeft = dragState.current.scrollLeft - walk;
  };

  const endDrag = () => {
    dragState.current.active = false;
  };

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        setPaused(false);
        endDrag();
      }}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      {/* Controls */}
      <div className="flex justify-end gap-2 mb-5">
        <button
          type="button"
          onClick={() => scrollByCard(-1)}
          aria-label="Previous products"
          className="w-10 h-10 rounded-[var(--radius-button)] border border-[#E6DED1] bg-[#FFFFFF] text-[#44372D] hover:border-[#C3A36B] hover:text-[#C3A36B] transition-colors flex items-center justify-center active:scale-95"
        >
          <ChevronLeft className="w-4 h-4" strokeWidth={1.6} />
        </button>
        <button
          type="button"
          onClick={() => scrollByCard(1)}
          aria-label="Next products"
          className="w-10 h-10 rounded-[var(--radius-button)] border border-[#E6DED1] bg-[#FFFFFF] text-[#44372D] hover:border-[#C3A36B] hover:text-[#C3A36B] transition-colors flex items-center justify-center active:scale-95"
        >
          <ChevronRight className="w-4 h-4" strokeWidth={1.6} />
        </button>
      </div>

      {/* Horizontal Snap Track */}
      <div
        ref={trackRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className="flex gap-6 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-3 cursor-grab active:cursor-grabbing"
      >
        {products.map((product) => (
          <div
            key={product.id}
            className="snap-start shrink-0 w-[82%] sm:w-[46%] lg:w-[calc(25%-18px)]"
          >
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </div>
  );
};
