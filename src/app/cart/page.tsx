'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Tag } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { formatINR } from '@/lib/utils/format';
import { SAMPLE_PRODUCTS } from '@/data/products';

export default function CartPage() {
  const {
    cart,
    subtotal,
    shippingFee,
    discountAmount,
    finalTotal,
    coupon,
    updateQuantity,
    updateSize,
    removeFromCart,
    applyCoupon,
    removeCoupon,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyCoupon(couponInput);
    setCouponFeedback({ ok: res.ok, msg: res.message });
    if (res.ok) setCouponInput('');
  };

  return (
    <div className="min-h-screen bg-[#F5F1E9] py-12 lg:py-16">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="border-b border-[#E6DED1] pb-6 mb-10">
          <p className="text-[11px] tracking-[0.24em] uppercase text-[#C3A36B] font-semibold">
            Your Selection
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#44372D] mt-1">
            Shopping Bag
          </h1>
        </div>

        {cart.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#E6DED1] py-20 px-6 text-center max-w-lg mx-auto space-y-5">
            <ShoppingBag className="w-10 h-10 text-[#C3A36B] mx-auto" strokeWidth={1.3} />
            <h2 className="font-serif text-3xl text-[#44372D]">Your bag is empty</h2>
            <p className="text-sm text-[#8B8175]">
              Discover timeless shoes and slippers crafted for everyday elegance.
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.18em] uppercase font-medium hover:bg-[#C3A36B] hover:text-[#44372D] transition-colors"
            >
              Continue Shopping
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Items */}
            <div className="lg:col-span-8 space-y-4">
              {cart.map((item) => {
                const product = SAMPLE_PRODUCTS.find((p) => p.id === item.productId);
                const availableSizes =
                  product?.variants.filter((v) => v.stock > 0).map((v) => v.size) ?? [item.size];

                return (
                  <div
                    key={`${item.productId}-${item.size}`}
                    className="bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-product)] p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center"
                  >
                    <Link
                      href={`/product/${item.slug}`}
                      className="w-24 h-28 rounded-[var(--radius-image)] bg-[#EAE3D8]/40 shrink-0 overflow-hidden"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0 space-y-2">
                      <Link
                        href={`/product/${item.slug}`}
                        className="font-serif text-2xl text-[#44372D] hover:text-[#C3A36B] block"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs uppercase tracking-[0.14em] text-[#8B8175]">
                        {item.color}
                      </p>

                      <div className="flex flex-wrap items-center gap-4 pt-1">
                        <label className="text-xs text-[#8B8175] inline-flex items-center gap-2">
                          <span>Size:</span>
                          <select
                            value={item.size}
                            onChange={(e) =>
                              updateSize(item.productId, item.size, e.target.value)
                            }
                            className="border border-[#E6DED1] bg-[#F5F1E9]/60 px-2.5 py-1 text-xs text-[#44372D] focus:outline-none"
                          >
                            {availableSizes.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </label>

                        <div className="inline-flex items-center border border-[#E6DED1]">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.productId, item.size, item.quantity - 1)
                            }
                            className="p-2 text-[#44372D] hover:bg-[#F5F1E9]"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-3 text-xs font-medium">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.productId, item.size, item.quantity + 1)
                            }
                            className="p-2 text-[#44372D] hover:bg-[#F5F1E9]"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-3">
                      <span className="text-base font-medium text-[#44372D]">
                        {formatINR(item.price * item.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.size)}
                        className="inline-flex items-center gap-1 text-xs text-[#8B8175] hover:text-[#9E3B33]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}

              <Link
                href="/shop"
                className="inline-block text-xs tracking-[0.16em] uppercase text-[#44372D] hover:text-[#C3A36B] pt-2"
              >
                ← Continue Shopping
              </Link>
            </div>

            {/* Summary */}
            <aside className="lg:col-span-4 bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-product)] p-7 space-y-6">
              <h2 className="font-serif text-2xl text-[#44372D] border-b border-[#E6DED1] pb-4">
                Order Summary
              </h2>

              {/* Coupon */}
              <div className="space-y-2">
                <form onSubmit={handleCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon code (e.g. LUMISOLE10)"
                    className="flex-1 px-3 py-2.5 rounded-[var(--radius-input)] bg-[#F5F1E9]/50 border border-[#E6DED1] text-xs text-[#44372D] focus:outline-none focus:border-[#C3A36B]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-[var(--radius-button)] border border-[#44372D] text-[11px] tracking-[0.14em] uppercase text-[#44372D] hover:bg-[#44372D] hover:text-[#F5F1E9] transition-colors"
                  >
                    Apply
                  </button>
                </form>

                {coupon && (
                  <div className="flex items-center justify-between text-xs bg-[#F5F1E9] px-3 py-2 border border-[#E6DED1]">
                    <span className="inline-flex items-center gap-1.5 text-[#44372D]">
                      <Tag className="w-3 h-3 text-[#C3A36B]" />
                      <strong>{coupon.code}</strong> applied
                    </span>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-[#8B8175] hover:text-[#44372D]"
                    >
                      Remove
                    </button>
                  </div>
                )}

                {couponFeedback && (
                  <p
                    className={`text-xs ${
                      couponFeedback.ok ? 'text-[#44372D]' : 'text-[#9E3B33]'
                    }`}
                  >
                    {couponFeedback.msg}
                  </p>
                )}
              </div>

              {/* Totals */}
              <div className="space-y-2.5 text-sm border-t border-[#E6DED1] pt-4">
                <div className="flex justify-between text-[#8B8175]">
                  <span>Subtotal</span>
                  <span>{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#8B8175]">
                  <span>Shipping</span>
                  <span>{shippingFee === 0 ? 'Complimentary' : formatINR(shippingFee)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#8C6D3F]">
                    <span>Discount</span>
                    <span>-{formatINR(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-semibold text-[#44372D] pt-3 border-t border-[#E6DED1]">
                  <span>Total Payable</span>
                  <span>{formatINR(finalTotal)}</span>
                </div>
              </div>

              <Link
                href="/checkout"
                className="w-full py-4 rounded-[var(--radius-button)] bg-[#44372D] text-[#F5F1E9] text-center text-xs tracking-[0.18em] uppercase font-semibold hover:bg-[#C3A36B] hover:text-[#44372D] transition-colors active:scale-[0.985] flex items-center justify-center gap-2"
              >
                Proceed to Checkout
                <ArrowRight className="w-4 h-4" />
              </Link>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
