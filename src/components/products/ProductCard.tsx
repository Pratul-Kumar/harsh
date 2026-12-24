'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Heart, ShoppingBag } from 'lucide-react';
import type { Product } from '@/types/ecommerce';
import { formatINR } from '@/lib/utils/format';
import { useStore } from '@/context/StoreContext';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart, toggleWishlist, isWishlisted } = useStore();
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [hovered, setHovered] = useState(false);

  const wishlisted = isWishlisted(product.id);
  const primaryImage = product.images[0];
  const secondaryImage = product.images[1] ?? product.images[0];
  const availableSizes = product.variants.filter((v) => v.stock > 0);

  return (
    <article
      className="group bg-[#FFFFFF] border border-[#E6DED1] flex flex-col transition-all duration-500 hover:border-[#C3A36B]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setQuickAddOpen(false);
      }}
    >
      {/* Image Container */}
      <div className="relative aspect-[4/5] overflow-hidden bg-[#EAE3D8]/40">
        <Link href={`/product/${product.slug}`} className="block w-full h-full">
          <img
            src={hovered ? secondaryImage : primaryImage}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        </Link>

        {/* Top-left Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 pointer-events-none">
          {product.isNewArrival && (
            <span className="px-2.5 py-1 bg-[#44372D] text-[#C3A36B] text-[10px] tracking-[0.16em] uppercase font-medium">
              New
            </span>
          )}
          {product.discountPercent > 0 && (
            <span className="px-2.5 py-1 bg-[#F5F1E9]/95 text-[#44372D] text-[10px] tracking-[0.14em] uppercase font-medium border border-[#E6DED1]">
              -{product.discountPercent}%
            </span>
          )}
        </div>

        {/* Wishlist Button */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id, product.name)}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute top-3 right-3 w-9 h-9 flex items-center justify-center border transition-all duration-300 ${
            wishlisted
              ? 'bg-[#44372D] border-[#44372D] text-[#C3A36B]'
              : 'bg-[#F5F1E9]/90 border-[#E6DED1] text-[#44372D] hover:border-[#C3A36B]'
          }`}
        >
          <Heart
            className="w-4 h-4"
            strokeWidth={1.6}
            fill={wishlisted ? 'currentColor' : 'none'}
          />
        </button>

        {/* Quick Add-to-Bag Overlay */}
        {quickAddOpen && (
          <div className="absolute inset-x-3 bottom-3 bg-[#FFFFFF]/95 backdrop-blur-sm border border-[#E6DED1] p-3 space-y-2 shadow-lg">
            <p className="text-[10px] tracking-[0.16em] uppercase text-[#8B8175] font-semibold">
              Select Size to Add
            </p>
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
                    className={`py-1.5 text-[11px] border transition-colors ${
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
          </div>
        )}
      </div>

      {/* Product Metadata */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-[10px] tracking-[0.16em] uppercase text-[#8B8175]">
            <span>{product.subcategory}</span>
            {product.isSample && <span>Sample</span>}
          </div>

          <Link href={`/product/${product.slug}`} className="block">
            <h3 className="font-serif text-xl font-medium text-[#44372D] group-hover:text-[#C3A36B] transition-colors leading-snug">
              {product.name}
            </h3>
          </Link>

          {/* Pricing */}
          <div className="flex items-baseline gap-2.5">
            <span className="text-sm font-semibold text-[#44372D]">
              {formatINR(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-xs text-[#8B8175] line-through">
                {formatINR(product.originalPrice)}
              </span>
            )}
          </div>

          {/* Available Sizes */}
          <div className="flex flex-wrap items-center gap-1 pt-1">
            {availableSizes.slice(0, 5).map((v) => (
              <span
                key={v.size}
                className="text-[10px] px-1.5 py-0.5 bg-[#F5F1E9] text-[#44372D] border border-[#E6DED1]"
              >
                {v.size.replace('UK ', '')}
              </span>
            ))}
          </div>
        </div>

        {/* Quick Add Button */}
        <button
          type="button"
          onClick={() => setQuickAddOpen((prev) => !prev)}
          disabled={availableSizes.length === 0}
          className="w-full py-2.5 border border-[#44372D] text-[#44372D] text-[11px] tracking-[0.16em] uppercase font-medium hover:bg-[#44372D] hover:text-[#F5F1E9] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.5} />
          {availableSizes.length === 0 ? 'Out of Stock' : 'Quick Add to Bag'}
        </button>
      </div>
    </article>
  );
};
