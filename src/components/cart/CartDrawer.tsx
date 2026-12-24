'use client';

import React from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Minus, Plus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { formatINR, FREE_SHIPPING_THRESHOLD } from '@/lib/utils/format';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateQuantity,
    removeFromCart,
    subtotal,
    shippingFee,
    discountAmount,
    finalTotal,
  } = useStore();

  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  return (
    <AnimatePresence>
      {cartDrawerOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            onClick={() => setCartDrawerOpen(false)}
            className="fixed inset-0 z-[70] bg-[#44372D]/45 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-0 right-0 bottom-0 z-[80] w-full max-w-md bg-[#F5F1E9] border-l border-[#E6DED1] sm:rounded-l-[var(--radius-drawer)] overflow-hidden flex flex-col shadow-2xl"
            aria-label="Shopping Bag"
          >
            {/* Header */}
            <div className="px-6 py-5 bg-[#FFFFFF] border-b border-[#E6DED1] flex items-center justify-between">
              <div>
                <p className="text-[10px] tracking-[0.22em] uppercase text-[#C3A36B] font-semibold">
                  LUMISOLE Bag
                </p>
                <h2 className="font-serif text-2xl text-[#44372D]">
                  Shopping Bag ({cart.reduce((s, i) => s + i.quantity, 0)})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCartDrawerOpen(false)}
                className="p-2 rounded-[var(--radius-button)] text-[#8B8175] hover:text-[#44372D] transition-colors"
                aria-label="Close shopping bag"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            {cart.length > 0 && (
              <div className="px-6 py-3 bg-[#EAE3D8]/70 border-b border-[#E6DED1] text-xs text-[#44372D] space-y-2">
                {remainingForFreeShipping === 0 ? (
                  <p className="tracking-wide">
                    You have unlocked <strong className="font-semibold">Complimentary Shipping</strong>.
                  </p>
                ) : (
                  <p className="tracking-wide">
                    Add <strong>{formatINR(remainingForFreeShipping)}</strong> more for complimentary shipping.
                  </p>
                )}
                <div className="w-full h-1.5 bg-[#FFFFFF]/80 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#C3A36B] rounded-full transition-all duration-500 ease-out"
                    style={{
                      width: `${Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Animated Items */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-3.5">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
                  <ShoppingBag className="w-10 h-10 text-[#C3A36B]" strokeWidth={1.25} />
                  <h3 className="font-serif text-2xl text-[#44372D]">Your bag is empty</h3>
                  <p className="text-sm text-[#8B8175] max-w-xs">
                    Explore our handcrafted shoes and slippers to find your next signature pair.
                  </p>
                  <Link
                    href="/shop"
                    onClick={() => setCartDrawerOpen(false)}
                    className="px-6 py-3 rounded-[var(--radius-button)] bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.18em] uppercase font-medium hover:bg-[#C3A36B] hover:text-[#44372D] transition-colors active:scale-[0.98]"
                  >
                    Continue Shopping
                  </Link>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {cart.map((item) => (
                    <motion.div
                      key={`${item.productId}-${item.size}`}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 24 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-product)] p-3.5 flex gap-4"
                    >
                      <Link
                        href={`/product/${item.slug}`}
                        onClick={() => setCartDrawerOpen(false)}
                        className="w-20 h-24 rounded-[var(--radius-image)] bg-[#EAE3D8]/50 shrink-0 overflow-hidden"
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </Link>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              href={`/product/${item.slug}`}
                              onClick={() => setCartDrawerOpen(false)}
                              className="font-serif text-lg text-[#44372D] hover:text-[#C3A36B] truncate"
                            >
                              {item.name}
                            </Link>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.productId, item.size)}
                              className="text-[#8B8175] hover:text-[#44372D] p-1"
                              aria-label={`Remove ${item.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-[11px] uppercase tracking-[0.12em] text-[#8B8175] mt-0.5">
                            {item.color} · {item.size}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-2">
                          <div className="inline-flex items-center border border-[#E6DED1] rounded-[var(--radius-input)] overflow-hidden">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.productId, item.size, item.quantity - 1)
                              }
                              className="p-1.5 text-[#44372D] hover:bg-[#F5F1E9]"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-3 text-xs font-medium text-[#44372D]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.productId, item.size, item.quantity + 1)
                              }
                              className="p-1.5 text-[#44372D] hover:bg-[#F5F1E9]"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <span className="text-sm font-medium text-[#44372D]">
                            {formatINR(item.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-6 bg-[#FFFFFF] border-t border-[#E6DED1] space-y-4">
                <div className="space-y-1.5 text-sm">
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
                  <motion.div
                    key={finalTotal}
                    initial={{ opacity: 0.7 }}
                    animate={{ opacity: 1 }}
                    className="flex justify-between font-medium text-[#44372D] pt-2 border-t border-[#E6DED1] text-base"
                  >
                    <span>Total</span>
                    <span>{formatINR(finalTotal)}</span>
                  </motion.div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Link
                    href="/cart"
                    onClick={() => setCartDrawerOpen(false)}
                    className="py-3.5 rounded-[var(--radius-button)] border border-[#44372D] text-[#44372D] text-center text-[11px] tracking-[0.16em] uppercase font-medium hover:bg-[#F5F1E9] transition-colors active:scale-[0.98]"
                  >
                    View Bag
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={() => setCartDrawerOpen(false)}
                    className="group py-3.5 rounded-[var(--radius-button)] bg-[#44372D] text-[#F5F1E9] text-center text-[11px] tracking-[0.16em] uppercase font-semibold hover:bg-[#C3A36B] hover:text-[#44372D] transition-colors active:scale-[0.98] inline-flex items-center justify-center gap-1.5"
                  >
                    Checkout
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
