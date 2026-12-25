'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, ShoppingBag, X } from 'lucide-react';
import type { Product } from '@/types/ecommerce';
import { formatINR } from '@/lib/utils/format';
import { useStore } from '@/context/StoreContext';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart, toggleWishlist, isWishlisted } = useStore();
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const wishlisted = isWishlisted(product.id);
  const primaryImage = product.images[0];
  const secondaryImage = product.images[1];
  const availableSizes = product.variants.filter((v) => v.stock > 0);

  return (
    <article
      className="group bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-product)] p-2.5 flex flex-col transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[5px] hover:border-[#C3A36B] hover:shadow-[0_18px_38px_rgba(68,55,45,0.09)]"
      onMouseLeave={() => setQuickAddOpen(false)}
    >
      {/* Image Container — Soft 8px radius */}
      <div className="relative aspect-[4/5] rounded-[var(--radius-image)] overflow-hidden bg-[#EAE3D8]/40">
        <Link href={`/product/${product.slug}`} className="block w-full h-full relative">
          <Image
            src={primaryImage}
            alt={product.name}
            fill
            loading="lazy"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={`object-cover transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.045] ${
              secondaryImage ? 'group-hover:opacity-0' : ''
            }`}
          />
          {secondaryImage && (
            <Image
              src={secondaryImage}
              alt={`${product.name} alternate view`}
              fill
              loading="lazy"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover opacity-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100 group-hover:scale-[1.045]"
            />
          )}
        </Link>

        {/* Top-left Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5 pointer-events-none">
          {product.isNewArrival && (
            <span className="px-2.5 py-1 rounded-[5px] bg-[#44372D] text-[#C3A36B] text-[10px] tracking-[0.16em] uppercase font-medium">
              New
            </span>
          )}
          {product.discountPercent > 0 && (
            <span className="px-2.5 py-1 rounded-[5px] bg-[#F5F1E9]/95 text-[#44372D] text-[10px] tracking-[0.14em] uppercase font-medium border border-[#E6DED1]">
              -{product.discountPercent}%
            </span>
          )}
        </div>

        {/* Animated Wishlist Button */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.85 }}
          whileHover={{ scale: 1.06 }}
          transition={{ duration: 0.2 }}
          onClick={() => toggleWishlist(product.id, product.name)}
          aria-label={
            wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`
          }
          className={`absolute top-2.5 right-2.5 w-9 h-9 rounded-[var(--radius-button)] flex items-center justify-center border transition-colors duration-300 ${
            wishlisted
              ? 'bg-[#44372D] border-[#44372D] text-[#C3A36B]'
              : 'bg-[#F5F1E9]/92 border-[#E6DED1] text-[#44372D] hover:border-[#C3A36B]'
          }`}
        >
          <Heart
            className="w-4 h-4"
            strokeWidth={1.6}
            fill={wishlisted ? 'currentColor' : 'none'}
          />
        </motion.button>

        {/* Animated Quick Add Size Picker */}
        <AnimatePresence>
          {quickAddOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-x-2 bottom-2 bg-[#FFFFFF]/96 backdrop-blur-sm border border-[#E6DED1] rounded-[var(--radius-image)] p-3 space-y-2 shadow-lg"
            >
              <div className="flex items-center justify-between">
                <p className="text-[10px] tracking-[0.16em] uppercase text-[#8B8175] font-semibold">
                  Select Size
                </p>
                <button
                  type="button"
                  onClick={() => setQuickAddOpen(false)}
                  aria-label="Close size picker"
                  className="text-[#8B8175] hover:text-[#44372D] p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {product.variants.map((variant) => {
                  const disabled = variant.stock <= 0;
                  return (
                    <button
                      key={variant.size}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        addToCart(product, variant.size, 1);
                        setQuickAddOpen(false);
                      }}
                      className={`min-h-[34px] py-1.5 rounded-[5px] text-[11px] border transition-colors ${
                        disabled
                          ? 'border-[#E6DED1]/60 text-[#8B8175]/45 line-through cursor-not-allowed'
                          : 'border-[#E6DED1] text-[#44372D] hover:bg-[#44372D] hover:text-[#F5F1E9] hover:border-[#44372D]'
                      }`}
                    >
                      {variant.size.replace('UK ', '')}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Product Metadata */}
      <div className="px-2.5 pt-4 pb-2 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[10px] tracking-[0.16em] uppercase text-[#8B8175]">
            <span className="truncate">{product.subcategory}</span>
            <span className="capitalize shrink-0">{product.gender}</span>
          </div>

          <Link href={`/product/${product.slug}`} className="block">
            <h3 className="font-serif text-[20px] sm:text-[21px] font-medium text-[#44372D] group-hover:text-[#C3A36B] transition-colors leading-snug">
              {product.name}
            </h3>
          </Link>

          <div className="flex items-baseline gap-2.5 flex-wrap">
            <span className="text-sm font-semibold text-[#44372D]">
              {formatINR(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-xs text-[#8B8175] line-through">
                {formatINR(product.originalPrice)}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1 pt-1">
            {availableSizes.slice(0, 5).map((v) => (
              <span
                key={v.size}
                className="text-[10px] px-1.5 py-0.5 rounded-[4px] bg-[#F5F1E9] text-[#44372D] border border-[#E6DED1]"
              >
                {v.size.replace('UK ', '')}
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setQuickAddOpen((prev) => !prev)}
          disabled={availableSizes.length === 0}
          className="w-full min-h-[42px] py-2.5 rounded-[var(--radius-button)] border border-[#44372D] text-[#44372D] text-[11px] tracking-[0.16em] uppercase font-medium hover:bg-[#44372D] hover:text-[#F5F1E9] transition-colors duration-300 active:scale-[0.985] inline-flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.5} />
          {availableSizes.length === 0 ? 'Out of Stock' : 'Quick Add to Bag'}
        </button>
      </div>
    </article>
  );
};
