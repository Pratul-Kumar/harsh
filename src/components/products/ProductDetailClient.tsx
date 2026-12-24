'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Truck,
  RotateCcw,
  Check,
  AlertCircle,
} from 'lucide-react';
import type { Product } from '@/types/ecommerce';
import { formatINR } from '@/lib/utils/format';
import { useStore } from '@/context/StoreContext';
import { ProductCard } from './ProductCard';

interface ProductDetailClientProps {
  product: Product;
  relatedProducts: Product[];
}

export const ProductDetailClient: React.FC<ProductDetailClientProps> = ({
  product,
  relatedProducts,
}) => {
  const router = useRouter();
  const { addToCart, toggleWishlist, isWishlisted } = useStore();

  const [activeImage, setActiveImage] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [sizeError, setSizeError] = useState('');

  const [pinCode, setPinCode] = useState('');
  const [pinMessage, setPinMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const selectedVariant = product.variants.find((v) => v.size === selectedSize);
  const maxStock = selectedVariant?.stock ?? 0;
  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
  const wishlisted = isWishlisted(product.id);

  const handleAddToBag = (redirectCheckout = false) => {
    if (!selectedSize) {
      setSizeError('Please select a size before adding footwear to your bag.');
      return;
    }
    if (!selectedVariant || selectedVariant.stock <= 0) {
      setSizeError('Selected size is currently out of stock.');
      return;
    }
    setSizeError('');
    addToCart(product, selectedSize, quantity);
    if (redirectCheckout) {
      router.push('/checkout');
    }
  };

  const handlePinCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pinCode.trim())) {
      setPinMessage({ ok: false, text: 'Enter a valid 6-digit Indian PIN code.' });
      return;
    }
    setPinMessage({
      ok: true,
      text: `Delivery available to ${pinCode.trim()} — Estimated 3–5 business days.`,
    });
  };

  return (
    <div className="bg-[#F5F1E9] py-10 lg:py-14">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-[11px] tracking-[0.16em] uppercase text-[#8B8175] mb-8"
        >
          <Link href="/" className="hover:text-[#44372D]">
            Home
          </Link>
          <span>/</span>
          <Link href={`/${product.category}`} className="hover:text-[#44372D]">
            {product.category}
          </Link>
          <span>/</span>
          <span className="text-[#44372D] font-medium truncate">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left: Gallery with Zoom */}
          <div className="lg:col-span-7 space-y-4">
            <div
              onClick={() => setZoomed((z) => !z)}
              className="relative aspect-[4/4.4] rounded-[var(--radius-editorial)] bg-[#FFFFFF] border border-[#E6DED1] overflow-hidden cursor-zoom-in"
              title="Click to toggle zoom"
            >
              <img
                src={product.images[activeImage] ?? product.images[0]}
                alt={product.name}
                className={`w-full h-full object-cover transition-transform duration-500 ${
                  zoomed ? 'scale-125 cursor-zoom-out' : 'scale-100'
                }`}
              />
              {product.isSample && (
                <span className="absolute top-4 left-4 px-3 py-1 bg-[#F5F1E9]/95 border border-[#E6DED1] text-[10px] tracking-[0.16em] uppercase text-[#8B8175]">
                  Sample Inventory
                </span>
              )}
            </div>

            {product.images.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {product.images.map((img, i) => (
                  <button
                    key={`${img}-${i}`}
                    type="button"
                    onClick={() => {
                      setActiveImage(i);
                      setZoomed(false);
                    }}
                    className={`aspect-square rounded-[var(--radius-image)] overflow-hidden border transition-all ${
                      activeImage === i
                        ? 'border-[#C3A36B] ring-1 ring-[#C3A36B]'
                        : 'border-[#E6DED1] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt={`${product.name} ${i + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Details & Purchase */}
          <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-product)] p-7 sm:p-9 space-y-6">
            <div className="space-y-3 border-b border-[#E6DED1] pb-5">
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#C3A36B] font-semibold">
                {product.category} · {product.subcategory}
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl text-[#44372D] leading-tight">
                {product.name}
              </h1>

              <div className="flex items-baseline gap-3">
                <span className="text-2xl font-medium text-[#44372D]">
                  {formatINR(product.price)}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <>
                    <span className="text-base text-[#8B8175] line-through">
                      {formatINR(product.originalPrice)}
                    </span>
                    <span className="text-xs tracking-[0.14em] uppercase text-[#C3A36B] font-semibold">
                      Save {product.discountPercent}%
                    </span>
                  </>
                )}
              </div>

              <p className="text-xs text-[#8B8175]">
                {totalStock > 0 ? (
                  <span className="text-[#44372D]">In Stock · Ready to dispatch</span>
                ) : (
                  <span className="text-[#9E3B33]">Currently Sold Out</span>
                )}
              </p>
            </div>

            <p className="text-sm text-[#8B8175] leading-relaxed">{product.description}</p>

            {/* Colour */}
            <div className="flex items-center justify-between text-xs uppercase tracking-[0.16em]">
              <span className="text-[#8B8175] font-semibold">Colour</span>
              <span className="inline-flex items-center gap-2 text-[#44372D] font-medium">
                <span
                  className="w-3.5 h-3.5 rounded-full border border-[#44372D]/20"
                  style={{ backgroundColor: product.colorHex }}
                />
                {product.color}
              </span>
            </div>

            {/* Mandatory Size Selector */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs uppercase tracking-[0.16em]">
                <span className="text-[#8B8175] font-semibold">
                  Select Size <span className="text-[#9E3B33]">*</span>
                </span>
                {selectedVariant && (
                  <span className="text-[#44372D]">
                    {selectedVariant.stock <= 3
                      ? `Only ${selectedVariant.stock} left`
                      : `${selectedVariant.stock} available`}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {product.variants.map((v) => {
                  const unavailable = v.stock <= 0;
                  const active = selectedSize === v.size;
                  return (
                    <button
                      key={v.size}
                      type="button"
                      disabled={unavailable}
                      onClick={() => {
                        setSelectedSize(v.size);
                        setQuantity(1);
                        setSizeError('');
                      }}
                      className={`py-2.5 rounded-[var(--radius-button)] text-xs tracking-wider border transition-colors ${
                        unavailable
                          ? 'border-[#E6DED1] text-[#8B8175]/45 line-through cursor-not-allowed bg-[#F5F1E9]/40'
                          : active
                          ? 'bg-[#44372D] text-[#F5F1E9] border-[#44372D] font-semibold'
                          : 'bg-[#FFFFFF] text-[#44372D] border-[#E6DED1] hover:border-[#C3A36B]'
                      }`}
                    >
                      {v.size}
                    </button>
                  );
                })}
              </div>

              {sizeError && (
                <p className="text-xs text-[#9E3B33] flex items-center gap-1.5 pt-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {sizeError}
                </p>
              )}
            </div>

            {/* Quantity */}
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.16em] text-[#8B8175] font-semibold">
                Quantity
              </span>
              <div className="inline-flex items-center border border-[#E6DED1] rounded-[var(--radius-input)] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2.5 text-[#44372D] hover:bg-[#F5F1E9]"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-4 text-sm font-medium text-[#44372D]">{quantity}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(maxStock || 5, q + 1))
                  }
                  className="p-2.5 text-[#44372D] hover:bg-[#F5F1E9]"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Purchase Actions */}
            <div className="space-y-3 pt-1">
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => handleAddToBag(false)}
                  className="flex-1 py-4 rounded-[var(--radius-button)] bg-[#44372D] text-[#F5F1E9] text-[11px] tracking-[0.18em] uppercase font-semibold hover:bg-[#C3A36B] hover:text-[#44372D] transition-colors active:scale-[0.985] inline-flex items-center justify-center gap-2"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Add to Bag
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id, product.name)}
                  aria-label="Toggle wishlist"
                  className={`px-4 rounded-[var(--radius-button)] border flex items-center justify-center transition-colors ${
                    wishlisted
                      ? 'bg-[#44372D] border-[#44372D] text-[#C3A36B]'
                      : 'border-[#E6DED1] text-[#44372D] hover:border-[#C3A36B]'
                  }`}
                >
                  <Heart className="w-5 h-5" fill={wishlisted ? 'currentColor' : 'none'} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleAddToBag(true)}
                className="w-full py-3.5 rounded-[var(--radius-button)] border border-[#44372D] text-[#44372D] text-[11px] tracking-[0.18em] uppercase font-semibold hover:bg-[#EAE3D8] transition-colors active:scale-[0.985]"
              >
                Buy Now
              </button>
            </div>

            {/* Delivery PIN Checker */}
            <div className="pt-4 border-t border-[#E6DED1] space-y-2.5">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#8B8175] font-semibold">
                Check Delivery Availability
              </p>
              <form onSubmit={handlePinCheck} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value)}
                  placeholder="Enter 6-digit PIN code"
                  className="flex-1 px-3.5 py-2.5 rounded-[var(--radius-input)] bg-[#F5F1E9]/50 border border-[#E6DED1] text-xs text-[#44372D] focus:outline-none focus:border-[#C3A36B]"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-[var(--radius-button)] border border-[#44372D] text-[11px] tracking-[0.14em] uppercase text-[#44372D] hover:bg-[#44372D] hover:text-[#F5F1E9] transition-colors"
                >
                  Check
                </button>
              </form>
              {pinMessage && (
                <p
                  className={`text-xs flex items-center gap-1.5 ${
                    pinMessage.ok ? 'text-[#44372D]' : 'text-[#9E3B33]'
                  }`}
                >
                  {pinMessage.ok && <Check className="w-3.5 h-3.5 text-[#C3A36B]" />}
                  {pinMessage.text}
                </p>
              )}
            </div>

            {/* Specifications & Shipping */}
            <div className="pt-4 border-t border-[#E6DED1] space-y-4 text-xs text-[#8B8175]">
              <div>
                <p className="uppercase tracking-[0.14em] text-[#44372D] font-semibold mb-1.5">
                  Specifications
                </p>
                <ul className="space-y-1 list-disc list-inside">
                  {product.details.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
              <div className="flex items-start gap-2.5">
                <Truck className="w-4 h-4 text-[#C3A36B] shrink-0 mt-0.5" />
                <span>Complimentary shipping on orders above ₹999. Dispatched within 24–48 hours.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <RotateCcw className="w-4 h-4 text-[#C3A36B] shrink-0 mt-0.5" />
                <span>Easy 7-day size exchange or return on unworn footwear.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-20 pt-14 border-t border-[#E6DED1]">
            <h2 className="font-serif text-3xl text-[#44372D] mb-8">
              You May Also Like
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
              {relatedProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
