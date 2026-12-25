'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { Check, Lock, AlertCircle, ShoppingBag, Banknote } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { formatINR } from '@/lib/utils/format';
import { checkoutSchema } from '@/lib/validations/schemas';
import { BrandLogo } from '@/components/ui/BrandLogo';
import type { Order } from '@/types/ecommerce';

export default function CheckoutPage() {
  const {
    cart,
    subtotal,
    shippingFee,
    discountAmount,
    finalTotal,
    coupon,
    clearCart,
  } = useStore();

  const [form, setForm] = useState({
    fullName: '',
    mobile: '',
    email: '',
    houseFlat: '',
    street: '',
    city: '',
    state: '',
    pinCode: '',
    paymentMethod: 'cod' as const,
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const idempotencyKeyRef = useRef<string>(
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `lum-${Date.now()}`
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const parsed = checkoutSchema.safeParse({ ...form, paymentMethod: 'cod' });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check your shipping details.');
      return;
    }

    const checkoutPayload = {
      ...parsed.data,
      paymentMethod: 'cod' as const,
      couponCode: coupon?.code,
      idempotencyKey: idempotencyKeyRef.current,
      items: cart.map((i) => ({
        productId: i.productId,
        size: i.size,
        quantity: i.quantity,
      })),
    };

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(checkoutPayload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to place order.');
        setSubmitting(false);
        return;
      }
      setConfirmedOrder(data.order);
      clearCart();
      setSubmitting(false);
    } catch {
      setError('Network error while processing checkout.');
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="min-h-[75vh] bg-[#F5F1E9] flex items-center justify-center px-4 py-16">
        <div className="bg-[#FFFFFF] border border-[#E6DED1] p-8 sm:p-12 max-w-xl w-full text-center space-y-6">
          <BrandLogo variant="header" className="justify-center" />
          <div className="w-12 h-12 rounded-full bg-[#44372D] text-[#C3A36B] flex items-center justify-center mx-auto">
            <Check className="w-6 h-6" />
          </div>
          <p className="text-[11px] tracking-[0.24em] uppercase text-[#C3A36B] font-semibold">
            Order Confirmed
          </p>
          <h1 className="font-serif text-4xl text-[#44372D]">
            Thank You, {confirmedOrder.customerName}
          </h1>
          <p className="text-sm text-[#8B8175]">
            Your order <strong className="text-[#44372D]">{confirmedOrder.orderNumber}</strong> has been placed{' '}
            {confirmedOrder.paymentMethod === 'cod'
              ? 'via Cash on Delivery.'
              : 'and payment has been verified.'}
          </p>
          <div className="bg-[#F5F1E9] border border-[#E6DED1] p-5 text-left text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-[#8B8175]">Order ID</span>
              <span className="font-semibold text-[#44372D]">{confirmedOrder.orderNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8B8175]">Total Payable</span>
              <span className="font-semibold text-[#44372D]">
                {formatINR(confirmedOrder.totalAmount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8B8175]">Status</span>
              <span className="text-[#44372D]">{confirmedOrder.orderStatus}</span>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <Link
              href="/account"
              className="px-6 py-3 bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.16em] uppercase"
            >
              View My Orders
            </Link>
            <Link
              href="/shop"
              className="px-6 py-3 border border-[#44372D] text-[#44372D] text-xs tracking-[0.16em] uppercase"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="min-h-[70vh] bg-[#F5F1E9] flex items-center justify-center px-4 py-16">
        <div className="bg-[#FFFFFF] border border-[#E6DED1] p-10 text-center max-w-md space-y-4">
          <ShoppingBag className="w-9 h-9 text-[#C3A36B] mx-auto" strokeWidth={1.4} />
          <h1 className="font-serif text-3xl text-[#44372D]">Your bag is empty</h1>
          <p className="text-sm text-[#8B8175]">
            Add footwear to your shopping bag before proceeding to checkout.
          </p>
          <Link
            href="/shop"
            className="inline-block px-6 py-3 bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.16em] uppercase"
          >
            Explore Collection
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F1E9] py-12 lg:py-16">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="border-b border-[#E6DED1] pb-6 mb-10">
          <p className="text-[11px] tracking-[0.24em] uppercase text-[#C3A36B] font-semibold">
            Secure Checkout
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#44372D] mt-1">
            Shipping &amp; Payment
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Form */}
          <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-product)] p-7 sm:p-10 space-y-7">
            <h2 className="font-serif text-2xl text-[#44372D]">Delivery Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#8B8175] mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-4 py-3 rounded-[var(--radius-input)] bg-[#F5F1E9]/40 border border-[#E6DED1] text-sm focus:outline-none focus:border-[#C3A36B]"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#8B8175] mb-1.5">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  placeholder="10-digit mobile"
                  className="w-full px-4 py-3 rounded-[var(--radius-input)] bg-[#F5F1E9]/40 border border-[#E6DED1] text-sm focus:outline-none focus:border-[#C3A36B]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#8B8175] mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-4 py-3 rounded-[var(--radius-input)] bg-[#F5F1E9]/40 border border-[#E6DED1] text-sm focus:outline-none focus:border-[#C3A36B]"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#8B8175] mb-1.5">
                  House / Flat No. *
                </label>
                <input
                  type="text"
                  required
                  value={form.houseFlat}
                  onChange={(e) => setForm({ ...form, houseFlat: e.target.value })}
                  className="w-full px-4 py-3 rounded-[var(--radius-input)] bg-[#F5F1E9]/40 border border-[#E6DED1] text-sm focus:outline-none focus:border-[#C3A36B]"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#8B8175] mb-1.5">
                  Street Address *
                </label>
                <input
                  type="text"
                  required
                  value={form.street}
                  onChange={(e) => setForm({ ...form, street: e.target.value })}
                  className="w-full px-4 py-3 rounded-[var(--radius-input)] bg-[#F5F1E9]/40 border border-[#E6DED1] text-sm focus:outline-none focus:border-[#C3A36B]"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#8B8175] mb-1.5">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full px-4 py-3 rounded-[var(--radius-input)] bg-[#F5F1E9]/40 border border-[#E6DED1] text-sm focus:outline-none focus:border-[#C3A36B]"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#8B8175] mb-1.5">
                  State *
                </label>
                <input
                  type="text"
                  required
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="w-full px-4 py-3 rounded-[var(--radius-input)] bg-[#F5F1E9]/40 border border-[#E6DED1] text-sm focus:outline-none focus:border-[#C3A36B]"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#8B8175] mb-1.5">
                  PIN Code *
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={form.pinCode}
                  onChange={(e) => setForm({ ...form, pinCode: e.target.value })}
                  className="w-full px-4 py-3 rounded-[var(--radius-input)] bg-[#F5F1E9]/40 border border-[#E6DED1] text-sm focus:outline-none focus:border-[#C3A36B]"
                />
              </div>
            </div>

            {/* Payment Option — COD Only */}
            <div className="pt-4 border-t border-[#E6DED1] space-y-3">
              <h3 className="font-serif text-2xl text-[#44372D]">Payment Method</h3>
              <div className="p-4 sm:p-5 rounded-[var(--radius-input)] border border-[#44372D] bg-[#F5F1E9]/60 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-[6px] bg-[#44372D] text-[#C3A36B] flex items-center justify-center shrink-0 mt-0.5">
                  <Banknote className="w-4 h-4" strokeWidth={1.6} />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs tracking-[0.14em] uppercase font-semibold text-[#44372D]">
                      Cash on Delivery (COD)
                    </span>
                    <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 bg-[#C3A36B]/20 text-[#44372D] rounded">
                      Active
                    </span>
                  </div>
                  <p className="text-xs text-[#8B8175] leading-relaxed">
                    Payment is collected upon delivery. Pay in cash directly to our courier partner when your LUMISOLE order arrives.
                  </p>
                </div>
              </div>
            </div>

            {error && (
              <div className="p-4 bg-[#9E3B33]/10 border border-[#9E3B33]/30 text-xs text-[#9E3B33] flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Right Summary */}
          <aside className="lg:col-span-5 bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-product)] p-7 sm:p-9 space-y-6">
            <h2 className="font-serif text-2xl text-[#44372D] border-b border-[#E6DED1] pb-4">
              Order Summary
            </h2>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div
                  key={`${item.productId}-${item.size}`}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[#44372D] truncate">{item.name}</p>
                    <p className="text-xs text-[#8B8175]">
                      {item.size} × {item.quantity}
                    </p>
                  </div>
                  <span className="font-medium text-[#44372D] shrink-0">
                    {formatINR(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2 text-sm border-t border-[#E6DED1] pt-4">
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
                <span>Final Payable</span>
                <span>{formatINR(finalTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 rounded-[var(--radius-button)] bg-[#44372D] text-[#F5F1E9] text-xs tracking-[0.18em] uppercase font-semibold hover:bg-[#C3A36B] hover:text-[#44372D] transition-colors active:scale-[0.985] inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Lock className="w-3.5 h-3.5" />
              {submitting ? 'Processing...' : 'Confirm Order'}
            </button>
          </aside>
        </form>
      </div>
    </div>
  );
}
