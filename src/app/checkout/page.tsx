'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { Check, Lock, AlertCircle, ShoppingBag } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { formatINR } from '@/lib/utils/format';
import { checkoutSchema } from '@/lib/validations/schemas';
import { BrandLogo } from '@/components/ui/BrandLogo';
import type { Order, PaymentMethod } from '@/types/ecommerce';

interface RazorpayHandlerResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: {
    name: string;
    email: string;
    contact: string;
  };
  theme: { color: string };
  handler: (response: RazorpayHandlerResponse) => void;
  modal?: { ondismiss?: () => void };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (res: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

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
    paymentMethod: 'cod' as PaymentMethod,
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

    const parsed = checkoutSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check your shipping details.');
      return;
    }

    const checkoutPayload = {
      ...parsed.data,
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
      if (form.paymentMethod === 'cod') {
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
      } else {
        const res = await fetch('/api/payments/razorpay/order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(checkoutPayload),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(
            data.error ||
              'Online payment gateway is not configured yet. Please configure Razorpay environment variables or choose Cash on Delivery.'
          );
          setSubmitting(false);
          return;
        }

        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay || !data.keyId) {
          setError('Unable to load Razorpay Checkout. Please check your connection or choose Cash on Delivery.');
          setSubmitting(false);
          return;
        }

        const rzp = new window.Razorpay({
          key: data.keyId,
          amount: data.amount,
          currency: data.currency || 'INR',
          name: 'LUMISOLE',
          description: 'Luxury Footwear Order',
          order_id: data.razorpayOrderId,
          prefill: {
            name: parsed.data.fullName,
            email: parsed.data.email,
            contact: parsed.data.mobile,
          },
          theme: { color: '#44372D' },
          handler: async (response) => {
            try {
              const verifyRes = await fetch('/api/payments/razorpay/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  ...response,
                  checkout: checkoutPayload,
                }),
              });
              const verifyData = await verifyRes.json();
              if (!verifyRes.ok || !verifyData.verified || !verifyData.order) {
                setError(verifyData.error || 'Payment verification failed. Please contact support.');
                setSubmitting(false);
                return;
              }
              setConfirmedOrder(verifyData.order);
              clearCart();
            } catch {
              setError('Network error while verifying payment.');
            } finally {
              setSubmitting(false);
            }
          },
          modal: {
            ondismiss: () => {
              setSubmitting(false);
            },
          },
        });

        rzp.on('payment.failed', (failure) => {
          setError(
            failure.error?.description || 'Payment failed or was cancelled. Please try again.'
          );
          setSubmitting(false);
        });

        rzp.open();
      }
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

            {/* Payment Option */}
            <div className="pt-4 border-t border-[#E6DED1] space-y-3">
              <h3 className="font-serif text-2xl text-[#44372D]">Payment Method</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'cod', label: 'Cash on Delivery' },
                  { id: 'upi', label: 'UPI (Razorpay)' },
                  { id: 'razorpay', label: 'Cards / NetBanking' },
                ].map((opt) => (
                  <label
                    key={opt.id}
                    className={`p-3.5 border text-xs tracking-wider uppercase cursor-pointer flex items-center gap-2 ${
                      form.paymentMethod === opt.id
                        ? 'border-[#44372D] bg-[#F5F1E9] font-semibold'
                        : 'border-[#E6DED1] hover:border-[#C3A36B]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={form.paymentMethod === opt.id}
                      onChange={() =>
                        setForm({ ...form, paymentMethod: opt.id as PaymentMethod })
                      }
                      className="accent-[#44372D]"
                    />
                    {opt.label}
                  </label>
                ))}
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
